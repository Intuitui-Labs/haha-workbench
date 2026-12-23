import { describe, expect, it } from 'vitest';
import {
  AgUiBridgeAdapter,
  createInMemoryAgUiStore,
  patchOpsToRfc6902,
  type AgUiEvent,
} from '../src/adapters/agent/AgUiBridgeAdapter.js';
import { createEmptyNudges } from '../src/core/nudges.js';
import type { AnyHahaDoc } from '../src/core/payloads.js';

function makeDoc(): AnyHahaDoc {
  return {
    envelope: {
      schemaVersion: '0.1',
      id: 'test:agui-graph',
      title: 'AG-UI Seam Test Graph',
      kind: 'graph',
      evidence: [],
      meta: {},
    },
    payload: {
      kind: 'graph',
      nodes: [{ id: 'n1', kind: 'stock', archetype: 'stock', label: 'Start' }],
      edges: [],
    },
  };
}

describe('AG-UI 1.0 Bridge Adapter (zero-dep core seam)', () => {
  it('translates HAHA PatchOps to RFC 6902 STATE_DELTA ops while emitting lifecycle events', async () => {
    const doc = makeDoc();
    const events: AgUiEvent[] = [];
    const store = createInMemoryAgUiStore([{ doc, nudges: createEmptyNudges(doc.envelope.id) }]);
    const adapter = new AgUiBridgeAdapter(store, (ev) => events.push(ev));

    const rfc = patchOpsToRfc6902([{ op: 'update_node', id: 'n1', changes: { label: 'Updated' } }], doc);
    expect(rfc).toEqual([{ op: 'replace', path: '/payload/nodes/0/label', value: 'Updated' }]);

    const receipt = await adapter.applyPatch(
      doc.envelope.id,
      [
        { op: 'update_node', id: 'n1', changes: { label: 'Updated' } },
        { op: 'add_node', node: { id: 'n2', kind: 'rule', archetype: 'rule', label: 'Gate' } },
      ],
      'agent:test',
      'rename and add gate'
    );

    expect(receipt.opCount).toBe(2);
    expect(events.map((e) => e.type)).toEqual([
      'RUN_STARTED',
      'TOOL_CALL_START',
      'STATE_DELTA',
      'TOOL_CALL_RESULT',
      'RUN_FINISHED',
    ]);
    const state = await adapter.readState(doc.envelope.id);
    expect(state.doc.payload.kind === 'graph' && state.doc.payload.nodes.length).toBe(2);
  });

  it('queues and resolves human-in-the-loop interrupts without auto-resolving ambiguous splits', () => {
    const doc = makeDoc();
    const events: AgUiEvent[] = [];
    const store = createInMemoryAgUiStore([{ doc, nudges: createEmptyNudges(doc.envelope.id) }]);
    const adapter = new AgUiBridgeAdapter(store, (ev) => events.push(ev));

    let chosen = '';
    const intId = adapter.requestHumanReview({
      artifactId: doc.envelope.id,
      subjectId: 'mod:brightway25',
      reason: 'grouped_vs_single',
      summary: 'Split brightway25 and bw2calc?',
      options: ['split_entry', 'keep_grouped'],
      onResolve: (d) => { chosen = d.chosenOption; },
    });

    expect(adapter.getPendingInterruptIds()).toEqual([intId]);
    adapter.resolveInterrupt({ interruptId: intId, chosenOption: 'split_entry', decidedBy: 'human' });
    expect(adapter.getPendingInterruptIds()).toEqual([]);
    expect(chosen).toBe('split_entry');
    expect(events.some((e) => e.type === 'INTERRUPT')).toBe(true);
    expect(events.some((e) => e.type === 'STEP_FINISHED')).toBe(true);
  });
});
