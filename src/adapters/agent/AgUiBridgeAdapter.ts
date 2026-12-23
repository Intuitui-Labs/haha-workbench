/**
 * AG-UI 1.0 Protocol Adapter implementing `IAgentBridgePort`.
 * Lives strictly in `src/adapters/agent/` so `src/core` and `src/ports` stay zero-dep.
 *
 * Design rule:
 *   - Keeps HAHA's reversible `PatchOp[]` + `inverseOps` + `PatchReceipt` canonical internally.
 *   - Translates patches to/from AG-UI 1.0 `STATE_DELTA` (RFC 6902 JSON Patch) at this seam only.
 *   - Surfaces human-escalation gates (`needs_human_review`, grouped-vs-single splits) as
 *     explicit `RUN_FINISHED` interrupt / resume events instead of auto-applying ambiguous edits.
 */
import type { NudgeDoc } from '../../core/nudges.js';
import { applyPatchBatch, type PatchOp, type PatchReceipt } from '../../core/patch.js';
import type { AnyHahaDoc } from '../../core/payloads.js';
import type { IAgentBridgePort } from '../../ports/IAgentBridgePort.js';

export interface Rfc6902Op {
  op: 'add' | 'remove' | 'replace';
  path: string;
  value?: unknown;
}

export type AgUiEvent =
  | { type: 'RUN_STARTED'; threadId: string; runId: string; timestamp: string }
  | { type: 'STEP_STARTED'; stepName: string; timestamp: string }
  | { type: 'STEP_FINISHED'; stepName: string; timestamp: string }
  | { type: 'TOOL_CALL_START'; toolCallId: string; toolCallName: string; timestamp: string }
  | { type: 'TOOL_CALL_RESULT'; toolCallId: string; content: string; timestamp: string }
  | { type: 'STATE_SNAPSHOT'; snapshot: AnyHahaDoc; timestamp: string }
  | { type: 'STATE_DELTA'; delta: Rfc6902Op[]; patchReceipt?: PatchReceipt; timestamp: string }
  | {
      type: 'INTERRUPT';
      interruptId: string;
      reason: 'needs_human_review' | 'grouped_vs_single' | 'normative_choice';
      subjectId: string;
      summary: string;
      options: string[];
      timestamp: string;
    }
  | { type: 'RUN_FINISHED'; threadId: string; runId: string; timestamp: string }
  | { type: 'RUN_ERROR'; message: string; timestamp: string };

export interface AgUiInterruptDecision {
  interruptId: string;
  chosenOption: string;
  decidedBy: 'human';
  note?: string;
}

/**
 * Projects HAHA canonical PatchOps into RFC 6902 JSON Patch ops for AG-UI `STATE_DELTA` streaming.
 */
export function patchOpsToRfc6902(ops: PatchOp[], beforeDoc: AnyHahaDoc): Rfc6902Op[] {
  const out: Rfc6902Op[] = [];
  for (const op of ops) {
    if (beforeDoc.payload.kind === 'graph') {
      if (op.op === 'add_node') {
        out.push({ op: 'add', path: '/payload/nodes/-', value: op.node });
      } else if (op.op === 'update_node') {
        const idx = beforeDoc.payload.nodes.findIndex((n) => n.id === op.id);
        if (idx !== -1) {
          for (const [k, v] of Object.entries(op.changes)) {
            out.push({ op: 'replace', path: `/payload/nodes/${idx}/${k}`, value: v });
          }
        }
      } else if (op.op === 'remove_node') {
        const idx = beforeDoc.payload.nodes.findIndex((n) => n.id === op.id);
        if (idx !== -1) out.push({ op: 'remove', path: `/payload/nodes/${idx}` });
      } else if (op.op === 'add_edge') {
        out.push({ op: 'add', path: '/payload/edges/-', value: op.edge });
      } else if (op.op === 'remove_edge') {
        const idx = beforeDoc.payload.edges.findIndex((e) => e.id === op.id);
        if (idx !== -1) out.push({ op: 'remove', path: `/payload/edges/${idx}` });
      }
    }
    if (op.op === 'set_meta') {
      out.push({ op: 'replace', path: `/envelope/meta/${op.key}`, value: op.value });
    } else if (op.op === 'set_envelope') {
      for (const [k, v] of Object.entries(op.changes)) {
        out.push({ op: 'replace', path: `/envelope/${k}`, value: v });
      }
    }
  }
  return out;
}

export interface AgUiBridgeStore {
  get(artifactId: string): { doc: AnyHahaDoc; nudges: NudgeDoc } | undefined;
  set(artifactId: string, state: { doc: AnyHahaDoc; nudges: NudgeDoc }): void;
}

export class AgUiBridgeAdapter implements IAgentBridgePort {
  readonly name = 'ag-ui-1.0-bridge';
  private readonly store: AgUiBridgeStore;
  private readonly emitEvent: (event: AgUiEvent) => void;
  private readonly pendingInterrupts = new Map<string, { artifactId: string; onResolve?: (d: AgUiInterruptDecision) => void }>();

  constructor(
    store: AgUiBridgeStore,
    emitEvent: (event: AgUiEvent) => void = () => {}
  ) {
    this.store = store;
    this.emitEvent = emitEvent;
  }

  private now(): string {
    return new Date().toISOString();
  }

  async readState(artifactId: string): Promise<{ doc: AnyHahaDoc; nudges: NudgeDoc }> {
    const entry = this.store.get(artifactId);
    if (!entry) throw new Error(`Artifact "${artifactId}" not found in AG-UI bridge store.`);
    this.emitEvent({ type: 'STATE_SNAPSHOT', snapshot: entry.doc, timestamp: this.now() });
    return entry;
  }

  async applyPatch(artifactId: string, ops: PatchOp[], author: string, note?: string): Promise<PatchReceipt> {
    const entry = this.store.get(artifactId);
    if (!entry) throw new Error(`Artifact "${artifactId}" not found in AG-UI bridge store.`);

    const runId = `run_${Date.now().toString(36)}`;
    const toolCallId = `tc_${ops.length}_${runId}`;
    const ts = this.now();

    this.emitEvent({ type: 'RUN_STARTED', threadId: artifactId, runId, timestamp: ts });
    this.emitEvent({ type: 'TOOL_CALL_START', toolCallId, toolCallName: 'haha_apply_patch', timestamp: ts });

    try {
      const delta = patchOpsToRfc6902(ops, entry.doc);
      const res = applyPatchBatch(entry.doc, ops, { author, note, now: ts });
      this.store.set(artifactId, { doc: res.nextDoc, nudges: entry.nudges });

      this.emitEvent({ type: 'STATE_DELTA', delta, patchReceipt: res.receipt, timestamp: ts });
      this.emitEvent({ type: 'TOOL_CALL_RESULT', toolCallId, content: JSON.stringify(res.receipt), timestamp: ts });
      this.emitEvent({ type: 'RUN_FINISHED', threadId: artifactId, runId, timestamp: ts });
      return res.receipt;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.emitEvent({ type: 'RUN_ERROR', message: msg, timestamp: this.now() });
      throw err;
    }
  }

  async publishNudgeBundle(bundle: {
    artifactId: string;
    selectionRef: string;
    openCount: number;
    items: unknown[];
  }): Promise<void> {
    const ts = this.now();
    this.emitEvent({
      type: 'TOOL_CALL_START',
      toolCallId: `nudge_${Date.now().toString(36)}`,
      toolCallName: 'haha_publish_nudge_bundle',
      timestamp: ts,
    });
    this.emitEvent({
      type: 'TOOL_CALL_RESULT',
      toolCallId: `nudge_${Date.now().toString(36)}`,
      content: JSON.stringify({ artifactId: bundle.artifactId, selectionRef: bundle.selectionRef, openCount: bundle.openCount }),
      timestamp: ts,
    });
  }

  requestHumanReview(params: {
    artifactId: string;
    subjectId: string;
    reason: 'needs_human_review' | 'grouped_vs_single' | 'normative_choice';
    summary: string;
    options: string[];
    onResolve?: (decision: AgUiInterruptDecision) => void;
  }): string {
    const interruptId = `int_${params.subjectId}_${Date.now().toString(36)}`;
    this.pendingInterrupts.set(interruptId, { artifactId: params.artifactId, onResolve: params.onResolve });
    this.emitEvent({
      type: 'INTERRUPT',
      interruptId,
      reason: params.reason,
      subjectId: params.subjectId,
      summary: params.summary,
      options: params.options,
      timestamp: this.now(),
    });
    return interruptId;
  }

  resolveInterrupt(decision: AgUiInterruptDecision): void {
    const pending = this.pendingInterrupts.get(decision.interruptId);
    if (!pending) throw new Error(`Unknown interruptId "${decision.interruptId}"`);
    this.pendingInterrupts.delete(decision.interruptId);
    pending.onResolve?.(decision);
    this.emitEvent({
      type: 'STEP_FINISHED',
      stepName: `human_review:${decision.interruptId}:${decision.chosenOption}`,
      timestamp: this.now(),
    });
  }

  getPendingInterruptIds(): string[] {
    return [...this.pendingInterrupts.keys()];
  }
}

export function createInMemoryAgUiStore(initial: Array<{ doc: AnyHahaDoc; nudges: NudgeDoc }>): AgUiBridgeStore {
  const map = new Map<string, { doc: AnyHahaDoc; nudges: NudgeDoc }>();
  for (const item of initial) map.set(item.doc.envelope.id, item);
  return {
    get: (id) => map.get(id),
    set: (id, state) => { map.set(id, state); },
  };
}
