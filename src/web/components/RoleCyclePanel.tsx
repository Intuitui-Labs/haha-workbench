import { useEffect, useMemo, useState } from 'react';
import {
  CYCLE_ROLE_DEFS,
  CYCLE_ROLE_ORDER,
  advanceRequirementOps,
  buildRoleAgentPrompt,
  countRequirementsByRole,
  createRequirementOps,
  evaluateRoleGate,
  listRequirements,
  listToolsForRole,
  reworkRequirementOps,
  startNextRoundOps,
  updateRequirementOps,
  type CycleRoleId,
  type RequirementData,
} from '../../cartridges/placid-sdlc/index.js';
import type { PatchOp } from '../../core/patch.js';
import type { GraphPayload } from '../../core/payloads.js';
import { ArchWorkbench } from './ArchWorkbench.js';
import { BaWorkbench } from './BaWorkbench.js';
import { PmWorkbench } from './PmWorkbench.js';
import { QaWorkbench } from './QaWorkbench.js';
import type { ActiveStageView } from './TopBar.js';
import { Button, Pill, Select } from './ui.js';

function toLines(v: unknown): string {
  return Array.isArray(v) ? v.join('\n') : '';
}

function fromLines(raw: string): string[] {
  return raw
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

const fieldInputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '0.5rem 0.65rem',
  borderRadius: '7px',
  border: '1px solid rgba(15, 23, 42, 0.14)',
  background: 'rgba(15, 23, 42, 0.015)',
  color: 'inherit',
  fontFamily: 'inherit',
  fontSize: '0.84rem',
  lineHeight: 1.45,
};

const railSection: React.CSSProperties = {
  padding: '0.7rem 0.85rem',
  borderBottom: '1px solid rgba(15, 23, 42, 0.08)',
  display: 'flex',
  flexDirection: 'column',
  gap: '0.45rem',
};

const railHeading: React.CSSProperties = {
  fontSize: '0.69rem',
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  opacity: 0.62,
};

function renderCarryOverContext(data: RequirementData, role: CycleRoleId): Array<{ label: string; value: string }> {
  const items: Array<{ label: string; value: string }> = [];
  if (role !== 'pm' && data.goal.trim()) items.push({ label: 'Goal', value: data.goal });
  if (role === 'ba' && data.kpis.length > 0) items.push({ label: 'KPIs', value: data.kpis.join(' · ') });
  if ((role === 'architect' || role === 'dev' || role === 'qa') && data.acceptanceCriteria.length > 0) {
    items.push({ label: 'Criteria', value: data.acceptanceCriteria.join(' · ') });
  }
  if ((role === 'dev' || role === 'qa') && data.impactedModules.length > 0) {
    items.push({ label: 'Modules', value: data.impactedModules.join(', ') });
  }
  if (role === 'qa' && data.changedFiles.length > 0) {
    items.push({ label: 'Files', value: data.changedFiles.join(', ') });
  }
  if (role === 'ops' && data.verificationEvidence.length > 0) {
    items.push({ label: 'Evidence', value: data.verificationEvidence.join(' · ') });
  }
  if (data.feedback.trim() && data.round > 1) {
    items.push({ label: `R${data.round} Feedback`, value: data.feedback });
  }
  return items;
}

/**
 * Full-height 3-pane cyclical SDLC role workspace:
 *   - Left rail:   compact requirements queue + intake
 *   - Center pane: slim title/stepper header + focused active role workspace
 *   - Right rail:  contextual Exit Gate, Carry-Over Context, Tools, Rework & History
 */
export function RoleCyclePanel({
  graph,
  selectedIds,
  onSelect,
  onApplyOps,
  onChangeView,
}: {
  graph: GraphPayload;
  selectedIds: string[];
  onSelect: (ids: string[], type: 'node' | 'edge' | 'row' | 'entity') => void;
  onApplyOps?: (ops: PatchOp[], note: string) => void;
  onChangeView?: (view: ActiveStageView) => void;
}) {
  const [activeRole, setActiveRole] = useState<CycleRoleId>('pm');
  const [showIntake, setShowIntake] = useState(false);
  const [showInspector, setShowInspector] = useState(true);
  const [inspectorTab, setInspectorTab] = useState<'context' | 'tools' | 'history'>('context');
  const [runningToolId, setRunningToolId] = useState<string | null>(null);
  const [toolReceipt, setToolReceipt] = useState<{
    ok: boolean;
    toolId: string;
    label: string;
    summary: string;
    outputTail: string;
  } | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newGoal, setNewGoal] = useState('');
  const [newStartRole, setNewStartRole] = useState<CycleRoleId>('pm');
  const [reworkTarget, setReworkTarget] = useState<CycleRoleId>('ba');
  const [reworkReason, setReworkReason] = useState('');
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, unknown>>({});

  const roleTools = useMemo(() => listToolsForRole(activeRole), [activeRole]);
  const runnableToolIds = useMemo(
    () => new Set(['dev:tsc-check', 'qa:vitest', 'arch:depcruise-archunit', 'dev:placid-scip']),
    []
  );

  const requirements = useMemo(() => listRequirements(graph), [graph]);
  const counts = useMemo(() => countRequirementsByRole(graph), [graph]);
  const roleQueue = useMemo(
    () => requirements.filter((r) => r.data.activeRole === activeRole && r.data.status !== 'released'),
    [requirements, activeRole]
  );

  const activeReq = useMemo(() => {
    const sel = selectedIds[0];
    if (sel) {
      const hit = requirements.find((r) => r.id === sel);
      if (hit) return hit;
    }
    return roleQueue[0] ?? requirements[0] ?? null;
  }, [requirements, roleQueue, selectedIds]);

  useEffect(() => {
    if (!activeReq) {
      setDraft({});
      return;
    }
    setDraft({ ...activeReq.data });
    setReworkTarget(CYCLE_ROLE_DEFS[activeRole].defaultReworkRole);
  }, [activeReq?.id, activeReq?.data.round, activeReq?.data.history.length, activeRole]);

  const roleDef = CYCLE_ROLE_DEFS[activeRole];
  const gate = useMemo(
    () => (activeReq ? evaluateRoleGate(activeReq, activeRole) : null),
    [activeReq, activeRole]
  );
  const carryOver = useMemo(
    () => (activeReq ? renderCarryOverContext(activeReq.data, activeRole) : []),
    [activeReq, activeRole]
  );

  const canMutate = Boolean(onApplyOps);
  const reqStageIndex = activeReq ? CYCLE_ROLE_ORDER.indexOf(activeReq.data.activeRole) : -1;

  const handleCreate = () => {
    if (!newTitle.trim() || !onApplyOps) return;
    const { id, ops } = createRequirementOps(graph, {
      title: newTitle.trim(),
      goal: newGoal.trim(),
      initialRole: newStartRole,
      actor: 'human:dev',
    });
    onApplyOps(ops, `Created ${id} (${CYCLE_ROLE_DEFS[newStartRole].shortLabel})`);
    setActiveRole(newStartRole);
    onSelect([id], 'node');
    setNewTitle('');
    setNewGoal('');
    setShowIntake(false);
    setStatusNote(`Created in ${CYCLE_ROLE_DEFS[newStartRole].shortLabel}`);
  };

  const buildPatchFromDraft = (): Partial<Omit<RequirementData, 'history'>> => {
    const patch: Record<string, unknown> = {};
    for (const f of roleDef.ownedFields) {
      patch[f.key] = draft[f.key];
    }
    return patch as Partial<Omit<RequirementData, 'history'>>;
  };

  const handleSave = () => {
    if (!activeReq || !onApplyOps) return;
    const ops = updateRequirementOps(activeReq, buildPatchFromDraft(), {
      role: activeRole,
      actor: 'human:dev',
    });
    onApplyOps(ops, `Updated ${activeReq.id} (${roleDef.shortLabel})`);
    setStatusNote(`Saved ${roleDef.shortLabel}`);
  };

  const handleAdvance = () => {
    if (!activeReq || !onApplyOps) return;
    const patchedReq = {
      ...activeReq,
      data: { ...activeReq.data, ...buildPatchFromDraft() },
    };
    const res = advanceRequirementOps(patchedReq, { actor: 'human:dev' });
    if (!res.ok) {
      setStatusNote(res.reason ?? 'Complete exit gates first.');
      setInspectorTab('context');
      setShowInspector(true);
      return;
    }
    onApplyOps(res.ops, `Advanced ${activeReq.id} → ${res.toRole}`);
    setActiveRole(res.toRole);
    setStatusNote(roleDef.nextRole ? `Moved to ${CYCLE_ROLE_DEFS[res.toRole].shortLabel}` : 'Released');
  };

  const handleRework = () => {
    if (!activeReq || !onApplyOps) return;
    const ops = reworkRequirementOps(activeReq, reworkTarget, {
      actor: 'human:dev',
      reason: reworkReason || `Rework requested by ${roleDef.shortLabel}`,
    });
    onApplyOps(ops, `Rework ${activeReq.id} → ${reworkTarget}`);
    setActiveRole(reworkTarget);
    setReworkReason('');
    setStatusNote(`Sent back to ${CYCLE_ROLE_DEFS[reworkTarget].shortLabel}`);
  };

  const handleNextRound = () => {
    if (!activeReq || !onApplyOps) return;
    const ops = startNextRoundOps(activeReq, {
      actor: 'human:dev',
      startRole: 'pm',
      feedback: typeof draft.feedback === 'string' ? draft.feedback : activeReq.data.feedback,
    });
    onApplyOps(ops, `Started Round ${activeReq.data.round + 1} for ${activeReq.id}`);
    setActiveRole('pm');
    setStatusNote(`Round ${activeReq.data.round + 1} started`);
  };

  const handleCopyPrompt = async () => {
    if (!activeReq) return;
    const prompt = buildRoleAgentPrompt(activeReq, activeRole);
    try {
      await navigator.clipboard.writeText(prompt);
      setStatusNote(`Copied ${roleDef.shortLabel} prompt`);
    } catch {
      setStatusNote(prompt);
    }
  };

  const handleRunTool = async (toolId: string, label: string) => {
    setRunningToolId(toolId);
    setToolReceipt(null);
    try {
      const res = await fetch(`/api/haha/placid/run-tool?toolId=${encodeURIComponent(toolId)}`);
      const ct = res.headers.get('content-type') ?? '';
      if (!ct.includes('application/json')) {
        setStatusNote('Runner requires "pnpm run dev" or "pnpm run preview".');
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        toolId?: string;
        label?: string;
        summary?: string;
        outputTail?: string;
        error?: string;
      };
      if (!res.ok) {
        setStatusNote(data.error || `HTTP ${res.status}`);
        return;
      }
      setToolReceipt({
        ok: Boolean(data.ok),
        toolId: data.toolId ?? toolId,
        label: data.label ?? label,
        summary: data.summary ?? (data.ok ? 'Passed' : 'Failed'),
        outputTail: data.outputTail ?? '',
      });
      setStatusNote(data.summary ?? null);
    } catch (err) {
      setStatusNote(err instanceof Error ? err.message : String(err));
    } finally {
      setRunningToolId(null);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flex: 1,
        minHeight: 0,
        border: '1px solid rgba(15, 23, 42, 0.09)',
        borderRadius: '10px',
        background: 'var(--bg-elevated, #ffffff)',
        overflow: 'hidden',
      }}
    >
      {/* Pane 1: Left Queue Rail */}
      <aside
        style={{
          width: '190px',
          flexShrink: 0,
          borderRight: '1px solid rgba(15, 23, 42, 0.08)',
          background: 'rgba(15, 23, 42, 0.015)',
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 0.7rem', borderBottom: '1px solid rgba(15, 23, 42, 0.07)' }}>
          <span style={railHeading}>Items ({requirements.length})</span>
          <button
            type="button"
            disabled={!canMutate}
            onClick={() => setShowIntake((v) => !v)}
            style={{
              border: '1px solid rgba(15, 23, 42, 0.14)',
              background: 'var(--bg-elevated, #ffffff)',
              borderRadius: '5px',
              padding: '2px 7px',
              fontSize: '0.73rem',
              fontWeight: 600,
              cursor: canMutate ? 'pointer' : 'not-allowed',
              opacity: canMutate ? 1 : 0.5,
              color: 'inherit',
            }}
          >
            {showIntake ? 'Cancel' : '+ New'}
          </button>
        </div>

        {showIntake && (
          <div style={{ padding: '0.6rem 0.65rem', borderBottom: '1px solid rgba(15, 23, 42, 0.08)', display: 'flex', flexDirection: 'column', gap: '0.4rem', background: 'var(--bg-elevated, #ffffff)' }}>
            <input
              type="text"
              placeholder="Title…"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              style={{ ...fieldInputStyle, padding: '0.35rem 0.5rem', fontSize: '0.78rem' }}
            />
            <textarea
              rows={2}
              placeholder="Goal / context…"
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              style={{ ...fieldInputStyle, padding: '0.35rem 0.5rem', fontSize: '0.78rem' }}
            />
            <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
              <Select
                value={newStartRole}
                onChange={(e) => setNewStartRole(e.target.value as CycleRoleId)}
              >
                {CYCLE_ROLE_ORDER.map((r) => (
                  <option key={r} value={r}>{CYCLE_ROLE_DEFS[r].shortLabel}</option>
                ))}
              </Select>
              <Button variant="primary" disabled={!newTitle.trim() || !canMutate} onClick={handleCreate}>
                Add
              </Button>
            </div>
          </div>
        )}

        <div style={{ flex: 1, overflowY: 'auto', padding: '0.4rem' }}>
          {requirements.length === 0 ? (
            <div className="ui-muted" style={{ fontSize: '0.76rem', padding: '0.45rem', lineHeight: 1.45 }}>
              {canMutate
                ? 'Click + New to add a requirement.'
                : 'Pick Active Doc or Open as Workspace to add items.'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {requirements.map((r) => {
                const isSel = activeReq?.id === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onSelect([r.id], 'node')}
                    style={{
                      textAlign: 'left',
                      padding: '0.45rem 0.55rem',
                      borderRadius: '6px',
                      border: 'none',
                      borderLeft: isSel ? '2px solid var(--accent, #1d5b93)' : '2px solid transparent',
                      background: isSel ? 'rgba(29, 91, 147, 0.09)' : 'transparent',
                      cursor: 'pointer',
                      color: 'inherit',
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: '0.8rem', lineHeight: 1.3 }}>{r.data.title}</div>
                    <div className="ui-muted" style={{ fontSize: '0.7rem', marginTop: '2px' }}>
                      R{r.data.round} · {r.data.status === 'released' ? 'Released' : CYCLE_ROLE_DEFS[r.data.activeRole].shortLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Pane 2: Center Focus Canvas */}
      <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {activeReq && gate ? (
          <>
            {/* Slim single-line canvas header */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                padding: '0.6rem 1rem',
                borderBottom: '1px solid rgba(15, 23, 42, 0.08)',
                flexShrink: 0,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', letterSpacing: '-0.01em' }}>
                  {activeReq.data.title}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.15rem', marginTop: '2px' }}>
                  {CYCLE_ROLE_ORDER.map((r, idx) => {
                    const isSel = activeRole === r;
                    const isPassed = activeReq.data.status === 'released' || idx < reqStageIndex;
                    return (
                      <span key={r} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.15rem' }}>
                        <button
                          type="button"
                          onClick={() => setActiveRole(r)}
                          style={{
                            border: 'none',
                            background: isSel ? 'rgba(29, 91, 147, 0.12)' : 'transparent',
                            color: isSel ? 'var(--accent, #1d5b93)' : isPassed ? '#15803d' : 'inherit',
                            fontWeight: isSel ? 700 : 500,
                            fontSize: '0.72rem',
                            padding: '2px 6px',
                            borderRadius: '999px',
                            cursor: 'pointer',
                            opacity: isSel || isPassed ? 1 : 0.6,
                          }}
                        >
                          {isPassed ? '● ' : isSel ? '◉ ' : ''}{CYCLE_ROLE_DEFS[r].shortLabel}
                          {counts[r] > 0 ? ` ${counts[r]}` : ''}
                        </button>
                        {idx < CYCLE_ROLE_ORDER.length - 1 && (
                          <span style={{ fontSize: '0.65rem', opacity: 0.28 }}>→</span>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                {statusNote && (
                  <span style={{ fontSize: '0.72rem', color: 'var(--accent, #1d5b93)', fontWeight: 500, maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={statusNote}>
                    {statusNote}
                  </span>
                )}
                <Button disabled={!canMutate} onClick={handleSave}>Save</Button>
                <Button variant="primary" disabled={!canMutate || activeReq.data.activeRole !== activeRole} onClick={handleAdvance}>
                  {roleDef.nextRole ? `Advance → ${CYCLE_ROLE_DEFS[roleDef.nextRole].shortLabel}` : 'Release'}
                </Button>
                <button
                  type="button"
                  onClick={() => setShowInspector((v) => !v)}
                  title={showInspector ? 'Hide details rail' : 'Show details rail'}
                  style={{
                    border: '1px solid rgba(15,23,42,0.12)',
                    background: 'transparent',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    fontSize: '0.74rem',
                    cursor: 'pointer',
                    color: 'inherit',
                  }}
                >
                  {showInspector ? 'Rail ▸' : '◂ Rail'}
                </button>
              </div>
            </div>

            {/* Active role full-canvas body */}
            <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '0.85rem 1rem', display: 'flex', flexDirection: 'column' }}>
              {activeRole === 'ba' ? (
                <BaWorkbench
                  req={activeReq}
                  acceptanceCriteria={Array.isArray(draft.acceptanceCriteria) ? (draft.acceptanceCriteria as string[]) : activeReq.data.acceptanceCriteria}
                  businessRules={Array.isArray(draft.businessRules) ? (draft.businessRules as string[]) : activeReq.data.businessRules}
                  canMutate={canMutate}
                  onChangeAcceptanceCriteria={(next) => setDraft((prev) => ({ ...prev, acceptanceCriteria: next }))}
                  onChangeBusinessRules={(next) => setDraft((prev) => ({ ...prev, businessRules: next }))}
                  onSaveDecisionTable={(table) => {
                    if (!onApplyOps) return;
                    const ops = updateRequirementOps(
                      activeReq,
                      { decisionTable: table },
                      { role: 'ba', actor: 'human:ba', note: `Saved decision table (${table.rules.length} rules)` }
                    );
                    onApplyOps(ops, `Saved decision table on ${activeReq.id}`);
                    setStatusNote(`Saved ${table.rules.length} rules`);
                  }}
                  onSaveProcessFlow={(source) => {
                    if (!onApplyOps) return;
                    const ops = updateRequirementOps(
                      activeReq,
                      { processFlow: source },
                      { role: 'ba', actor: 'human:ba', note: 'Saved process flow diagram' }
                    );
                    onApplyOps(ops, `Saved process diagram on ${activeReq.id}`);
                    setStatusNote('Saved process diagram');
                  }}
                />
              ) : activeRole === 'architect' ? (
                <ArchWorkbench
                  key={activeReq.id}
                  req={activeReq}
                  graph={graph}
                  impactedModules={Array.isArray(draft.impactedModules) ? (draft.impactedModules as string[]) : []}
                  invariants={Array.isArray(draft.invariants) ? (draft.invariants as string[]) : []}
                  canMutate={canMutate}
                  onChangeImpactedModules={(next) =>
                    setDraft((prev) => ({ ...prev, impactedModules: next }))
                  }
                  onChangeInvariants={(next) =>
                    setDraft((prev) => ({ ...prev, invariants: next }))
                  }
                  onSaveAdr={(adr) => {
                    if (!onApplyOps) return;
                    const ops = updateRequirementOps(
                      activeReq,
                      { ...buildPatchFromDraft(), adr },
                      { role: 'architect', actor: 'human:architect', note: `Saved ADR (${adr.status})` }
                    );
                    onApplyOps(ops, `Saved ADR on ${activeReq.id}`);
                    setStatusNote(`Saved ADR (${adr.status})`);
                  }}
                  onAttachReceipt={(receiptLine) => {
                    if (!onApplyOps) return;
                    const nextEvidence = [...activeReq.data.verificationEvidence, receiptLine];
                    const ops = updateRequirementOps(
                      activeReq,
                      { ...buildPatchFromDraft(), verificationEvidence: nextEvidence },
                      { role: 'architect', actor: 'human:architect', note: `Attached arch receipt` }
                    );
                    onApplyOps(ops, `Attached arch receipt on ${activeReq.id}`);
                    setStatusNote('Attached receipt');
                  }}
                />
              ) : activeRole === 'qa' ? (
                <QaWorkbench
                  key={activeReq.id}
                  req={activeReq}
                  verificationEvidence={Array.isArray(draft.verificationEvidence) ? (draft.verificationEvidence as string[]) : []}
                  qaPassed={Boolean(draft.qaPassed)}
                  canMutate={canMutate}
                  onChangeEvidence={(next) =>
                    setDraft((prev) => ({ ...prev, verificationEvidence: next }))
                  }
                  onChangeQaPassed={(next) =>
                    setDraft((prev) => ({ ...prev, qaPassed: next }))
                  }
                  onSaveMatrix={(cases) => {
                    if (!onApplyOps) return;
                    const ops = updateRequirementOps(
                      activeReq,
                      { ...buildPatchFromDraft(), qaCases: cases },
                      { role: 'qa', actor: 'human:qa', note: `Saved QA matrix (${cases.length} cases)` }
                    );
                    onApplyOps(ops, `Saved QA matrix on ${activeReq.id}`);
                    setStatusNote(`Saved ${cases.length} test cases`);
                  }}
                  onAttachReceipt={(receiptLine, ok) => {
                    if (!onApplyOps) return;
                    const currentEvidence = Array.isArray(draft.verificationEvidence)
                      ? (draft.verificationEvidence as string[])
                      : activeReq.data.verificationEvidence;
                    const nextEvidence = [...currentEvidence, receiptLine];
                    const nextQaPassed = ok ? Boolean(draft.qaPassed) : false;
                    const ops = updateRequirementOps(
                      activeReq,
                      { ...buildPatchFromDraft(), verificationEvidence: nextEvidence, qaPassed: nextQaPassed },
                      { role: 'qa', actor: 'human:qa', note: ok ? 'Attached passing receipt' : 'Attached failing receipt (cleared qaPassed)' }
                    );
                    onApplyOps(ops, `Attached QA receipt on ${activeReq.id}`);
                    setStatusNote(ok ? 'Attached receipt' : 'FAIL receipt — cleared qaPassed');
                  }}
                  onReworkToDev={(reason) => {
                    if (!onApplyOps) return;
                    const ops = reworkRequirementOps(activeReq, 'dev', {
                      actor: 'human:qa',
                      reason,
                    });
                    onApplyOps(ops, `Rework ${activeReq.id} → dev`);
                    setActiveRole('dev');
                    setStatusNote('Sent back to Dev');
                  }}
                />
              ) : activeRole === 'pm' ? (
                <PmWorkbench
                  key={activeReq.id}
                  req={activeReq}
                  goal={typeof draft.goal === 'string' ? draft.goal : ''}
                  kpis={Array.isArray(draft.kpis) ? (draft.kpis as string[]) : []}
                  priority={typeof draft.priority === 'string' ? draft.priority : 'p1'}
                  scopeApproved={Boolean(draft.scopeApproved)}
                  canMutate={canMutate}
                  onChangeGoal={(next) => setDraft((prev) => ({ ...prev, goal: next }))}
                  onChangeKpis={(next) => setDraft((prev) => ({ ...prev, kpis: next }))}
                  onChangePriority={(next) => setDraft((prev) => ({ ...prev, priority: next }))}
                  onChangeScopeApproved={(next) => setDraft((prev) => ({ ...prev, scopeApproved: next }))}
                  onSavePriority={(rice, nextPriority) => {
                    if (!onApplyOps) return;
                    const ops = updateRequirementOps(
                      activeReq,
                      { ...buildPatchFromDraft(), rice, priority: nextPriority },
                      { role: 'pm', actor: 'human:pm', note: `Saved priority (${nextPriority})` }
                    );
                    onApplyOps(ops, `Saved priority on ${activeReq.id}`);
                    setStatusNote(`Saved ${nextPriority}`);
                  }}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', maxWidth: '720px' }}>
                  <div className="ui-muted" style={{ fontSize: '0.8rem' }}>
                    <strong>{roleDef.label}</strong> — {roleDef.summary}
                  </div>
                  {roleDef.ownedFields.map((field) => {
                    if (field.kind === 'boolean') {
                      return (
                        <label key={field.key} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: '0.84rem', fontWeight: 500 }}>
                          <input
                            type="checkbox"
                            checked={Boolean(draft[field.key])}
                            disabled={!canMutate}
                            onChange={(e) => setDraft((prev) => ({ ...prev, [field.key]: e.target.checked }))}
                          />
                          <span>{field.label}</span>
                        </label>
                      );
                    }
                    if (field.kind === 'list') {
                      return (
                        <label key={field.key} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                          <span className="ui-muted" style={{ fontSize: '0.77rem', fontWeight: 600 }}>{field.label}</span>
                          <textarea
                            rows={4}
                            disabled={!canMutate}
                            value={toLines(draft[field.key])}
                            onChange={(e) => setDraft((prev) => ({ ...prev, [field.key]: fromLines(e.target.value) }))}
                            style={fieldInputStyle}
                          />
                        </label>
                      );
                    }
                    if (field.kind === 'textarea') {
                      return (
                        <label key={field.key} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                          <span className="ui-muted" style={{ fontSize: '0.77rem', fontWeight: 600 }}>{field.label}</span>
                          <textarea
                            rows={3}
                            disabled={!canMutate}
                            value={typeof draft[field.key] === 'string' ? (draft[field.key] as string) : ''}
                            onChange={(e) => setDraft((prev) => ({ ...prev, [field.key]: e.target.value }))}
                            style={fieldInputStyle}
                          />
                        </label>
                      );
                    }
                    return (
                      <label key={field.key} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <span className="ui-muted" style={{ fontSize: '0.77rem', fontWeight: 600 }}>{field.label}</span>
                        <input
                          type="text"
                          disabled={!canMutate}
                          value={typeof draft[field.key] === 'string' ? (draft[field.key] as string) : ''}
                          onChange={(e) => setDraft((prev) => ({ ...prev, [field.key]: e.target.value }))}
                          style={fieldInputStyle}
                        />
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        ) : (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }} className="ui-muted">
            <div style={{ textAlign: 'center', fontSize: '0.86rem' }}>
              Select a requirement from the left rail, or click <strong>+ New</strong> to start a PM → BA → Architect → Dev → QA → Ops cycle.
            </div>
          </div>
        )}
      </main>

      {/* Pane 3: Contextual Right Rail */}
      {showInspector && activeReq && gate && (
        <aside
          style={{
            width: '225px',
            flexShrink: 0,
            borderLeft: '1px solid rgba(15, 23, 42, 0.08)',
            background: 'rgba(15, 23, 42, 0.015)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}
        >
          {/* Compact rail tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid rgba(15, 23, 42, 0.08)', flexShrink: 0 }}>
            {(
              [
                ['context', 'Gate'],
                ['tools', `Tools (${roleTools.length})`],
                ['history', `Log (${activeReq.data.history.length})`],
              ] as Array<['context' | 'tools' | 'history', string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setInspectorTab(id)}
                style={{
                  flex: 1,
                  border: 'none',
                  borderBottom: inspectorTab === id ? '2px solid var(--accent, #1d5b93)' : '2px solid transparent',
                  background: 'transparent',
                  padding: '0.5rem 0.2rem',
                  fontSize: '0.73rem',
                  fontWeight: inspectorTab === id ? 700 : 500,
                  cursor: 'pointer',
                  color: inspectorTab === id ? 'var(--accent, #1d5b93)' : 'inherit',
                  opacity: inspectorTab === id ? 1 : 0.7,
                  whiteSpace: 'nowrap',
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }}>
            {inspectorTab === 'context' && (
              <>
                <div style={railSection}>
                  <span style={railHeading}>Exit Gate ({roleDef.shortLabel})</span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.28rem' }}>
                    {gate.checks.map((c) => (
                      <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.77rem' }}>
                        <span style={{ color: c.passed ? '#15803d' : '#b45309', fontWeight: 700 }}>
                          {c.passed ? '✓' : '○'}
                        </span>
                        <span>{c.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {carryOver.length > 0 && (
                  <div style={railSection}>
                    <span style={railHeading}>Context</span>
                    {carryOver.map((item) => (
                      <div key={item.label} style={{ fontSize: '0.76rem', lineHeight: 1.4 }}>
                        <div className="ui-muted" style={{ fontWeight: 600, fontSize: '0.7rem' }}>{item.label}</div>
                        <div>{item.value}</div>
                      </div>
                    ))}
                  </div>
                )}

                <div style={railSection}>
                  <span style={railHeading}>Agent &amp; Cycle</span>
                  <Button onClick={() => void handleCopyPrompt()}>Copy Agent Prompt</Button>
                  <Button disabled={!canMutate} onClick={handleNextRound}>
                    Start Round {activeReq.data.round + 1}
                  </Button>
                </div>

                <div style={railSection}>
                  <span style={railHeading}>Send Back (Rework)</span>
                  <Select
                    value={reworkTarget}
                    onChange={(e) => setReworkTarget(e.target.value as CycleRoleId)}
                  >
                    {CYCLE_ROLE_ORDER.map((r) => (
                      <option key={r} value={r}>{CYCLE_ROLE_DEFS[r].label}</option>
                    ))}
                  </Select>
                  <input
                    type="text"
                    placeholder="Reason…"
                    value={reworkReason}
                    onChange={(e) => setReworkReason(e.target.value)}
                    style={{ ...fieldInputStyle, padding: '0.35rem 0.5rem', fontSize: '0.78rem' }}
                  />
                  <Button disabled={!canMutate} onClick={handleRework}>Send Back</Button>
                </div>
              </>
            )}

            {inspectorTab === 'tools' && (
              <div style={{ padding: '0.65rem 0.7rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {roleTools.map((tool) => (
                  <div
                    key={tool.id}
                    style={{
                      padding: '0.5rem 0.55rem',
                      borderRadius: '7px',
                      background: 'var(--bg-elevated, #ffffff)',
                      border: '1px solid rgba(15, 23, 42, 0.08)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.3rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.3rem' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>{tool.label}</span>
                      <Pill tone={tool.mode === 'inline' ? 'success' : tool.mode === 'embed' ? 'accent' : 'neutral'}>
                        {tool.mode}
                      </Pill>
                    </div>
                    <div className="ui-muted" style={{ fontSize: '0.71rem', lineHeight: 1.35 }}>
                      {tool.summary}
                    </div>
                    <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                      {runnableToolIds.has(tool.id) && (
                        <Button
                          variant="primary"
                          disabled={runningToolId !== null}
                          onClick={() => void handleRunTool(tool.id, tool.label)}
                        >
                          {runningToolId === tool.id ? 'Running…' : 'Run'}
                        </Button>
                      )}
                      {tool.viewId && onChangeView && (
                        <Button onClick={() => onChangeView(tool.viewId!)}>Open</Button>
                      )}
                      {tool.command && (
                        <Button
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(tool.command!);
                              setStatusNote(`Copied: ${tool.command}`);
                            } catch {
                              setStatusNote(tool.command!);
                            }
                          }}
                        >
                          Copy
                        </Button>
                      )}
                    </div>
                  </div>
                ))}

                {toolReceipt && (
                  <div
                    style={{
                      padding: '0.5rem',
                      borderRadius: '7px',
                      background: 'var(--bg-elevated, #ffffff)',
                      border: `1px solid ${toolReceipt.ok ? 'rgba(21,128,61,0.35)' : 'rgba(185,28,28,0.35)'}`,
                      fontSize: '0.72rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.3rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Pill tone={toolReceipt.ok ? 'success' : 'danger'}>
                        {toolReceipt.ok ? 'PASS' : 'FAIL'}
                      </Pill>
                      <strong>{toolReceipt.label}</strong>
                    </div>
                    <div className="ui-muted">{toolReceipt.summary}</div>
                    {canMutate && (
                      <Button
                        onClick={() => {
                          const line = `[${toolReceipt.ok ? 'PASS' : 'FAIL'}] ${toolReceipt.summary} (${toolReceipt.toolId})`;
                          const ops = updateRequirementOps(
                            activeReq,
                            {
                              verificationEvidence: [...activeReq.data.verificationEvidence, line],
                              ...(toolReceipt.toolId === 'qa:vitest' && toolReceipt.ok ? { qaPassed: true } : {}),
                            },
                            { role: activeRole, actor: `tool:${toolReceipt.toolId}`, note: toolReceipt.summary }
                          );
                          onApplyOps?.(ops, `Attached ${toolReceipt.toolId} receipt`);
                          setStatusNote('Receipt attached');
                        }}
                      >
                        Attach Receipt
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}

            {inspectorTab === 'history' && (
              <div style={{ padding: '0.65rem 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.74rem' }}>
                {activeReq.data.history.length === 0 ? (
                  <div className="ui-muted">No activity yet.</div>
                ) : (
                  [...activeReq.data.history].reverse().slice(0, 20).map((h, idx) => (
                    <div key={`${h.at}-${idx}`} style={{ paddingBottom: '0.35rem', borderBottom: '1px solid rgba(15,23,42,0.06)' }}>
                      <div style={{ fontWeight: 600 }}>R{h.round} · {CYCLE_ROLE_DEFS[h.role].shortLabel} ({h.action})</div>
                      <div className="ui-muted">{h.note || h.actor}</div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
