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
import type { ActiveStageView } from './TopBar.js';
import { BaWorkbench } from './BaWorkbench.js';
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

const surface: React.CSSProperties = {
  background: 'var(--bg-elevated, #ffffff)',
  border: '1px solid rgba(15, 23, 42, 0.09)',
  borderRadius: '10px',
  padding: '0.95rem 1.05rem',
  boxShadow: '0 1px 2px rgba(15, 23, 42, 0.03)',
};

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

function renderCarryOverContext(data: RequirementData, role: CycleRoleId): Array<{ label: string; value: string }> {
  const items: Array<{ label: string; value: string }> = [];
  if (role !== 'pm' && data.goal.trim()) items.push({ label: 'Goal', value: data.goal });
  if (role === 'ba' && data.kpis.length > 0) items.push({ label: 'KPIs', value: data.kpis.join(' · ') });
  if ((role === 'architect' || role === 'dev' || role === 'qa') && data.acceptanceCriteria.length > 0) {
    items.push({ label: 'Acceptance Criteria', value: data.acceptanceCriteria.join(' · ') });
  }
  if ((role === 'dev' || role === 'qa') && data.impactedModules.length > 0) {
    items.push({ label: 'Impacted Modules', value: data.impactedModules.join(', ') });
  }
  if (role === 'qa' && data.changedFiles.length > 0) {
    items.push({ label: 'Changed Files', value: data.changedFiles.join(', ') });
  }
  if (role === 'ops' && data.verificationEvidence.length > 0) {
    items.push({ label: 'Verification', value: data.verificationEvidence.join(' · ') });
  }
  if (data.feedback.trim() && data.round > 1) {
    items.push({ label: `Round ${data.round} Feedback`, value: data.feedback });
  }
  return items;
}

/**
 * Focused cyclical SDLC role workspace over the shared HAHA GraphPayload + PatchOp substrate.
 * Uses a connected stage stepper, carry-over context strip, and calm action hierarchy.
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
  const [showMoreActions, setShowMoreActions] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showTools, setShowTools] = useState(false);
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
    setStatusNote(`Saved ${roleDef.shortLabel} draft`);
  };

  const handleAdvance = () => {
    if (!activeReq || !onApplyOps) return;
    const patchedReq = {
      ...activeReq,
      data: { ...activeReq.data, ...buildPatchFromDraft() },
    };
    const res = advanceRequirementOps(patchedReq, { actor: 'human:dev' });
    if (!res.ok) {
      setStatusNote(res.reason ?? 'Complete exit gates before advancing.');
      return;
    }
    onApplyOps(res.ops, `Advanced ${activeReq.id} → ${res.toRole}`);
    setActiveRole(res.toRole);
    setStatusNote(
      roleDef.nextRole
        ? `Moved to ${CYCLE_ROLE_DEFS[res.toRole].shortLabel}`
        : 'Released'
    );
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
    setShowMoreActions(false);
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
    setShowMoreActions(false);
    setStatusNote(`Started Round ${activeReq.data.round + 1}`);
  };

  const handleCopyPrompt = async () => {
    if (!activeReq) return;
    const prompt = buildRoleAgentPrompt(activeReq, activeRole);
    try {
      await navigator.clipboard.writeText(prompt);
      setStatusNote(`Copied ${roleDef.shortLabel} agent prompt`);
    } catch {
      setStatusNote(prompt);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      {/* Connected Role Pipeline Stepper */}
      <div
        style={{
          ...surface,
          padding: '0.6rem 0.85rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.6rem',
        }}
      >
        <nav aria-label="SDLC Role Cycle" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.2rem' }}>
          {CYCLE_ROLE_ORDER.map((r, idx) => {
            const isSelected = activeRole === r;
            const isPassed = activeReq ? (activeReq.data.status === 'released' || idx < reqStageIndex) : false;
            const count = counts[r];
            return (
              <div key={r} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                <button
                  type="button"
                  onClick={() => setActiveRole(r)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '5px 10px',
                    borderRadius: '999px',
                    border: isSelected ? '1px solid var(--accent, #1d5b93)' : '1px solid transparent',
                    background: isSelected ? 'rgba(29, 91, 147, 0.1)' : 'transparent',
                    color: isSelected ? 'var(--accent, #1d5b93)' : 'inherit',
                    fontSize: '0.8rem',
                    fontWeight: isSelected ? 700 : 500,
                    cursor: 'pointer',
                  }}
                >
                  <span
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '999px',
                      background: isPassed
                        ? '#15803d'
                        : isSelected
                          ? 'var(--accent, #1d5b93)'
                          : 'rgba(15, 23, 42, 0.2)',
                    }}
                  />
                  {CYCLE_ROLE_DEFS[r].shortLabel}
                  {count > 0 && (
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        padding: '0 5px',
                        borderRadius: '999px',
                        background: isSelected ? 'var(--accent, #1d5b93)' : 'rgba(15, 23, 42, 0.08)',
                        color: isSelected ? '#fff' : 'inherit',
                      }}
                    >
                      {count}
                    </span>
                  )}
                </button>
                {idx < CYCLE_ROLE_ORDER.length - 1 && (
                  <span style={{ opacity: 0.25, fontSize: '0.78rem', userSelect: 'none' }}>→</span>
                )}
              </div>
            );
          })}
        </nav>

        <Button
          variant="primary"
          disabled={!canMutate}
          onClick={() => setShowIntake((v) => !v)}
        >
          {showIntake ? 'Close' : '+ New Requirement'}
        </Button>
      </div>

      {/* Inline Intake Sheet */}
      {showIntake && (
        <div style={{ ...surface, display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>New Requirement</div>
          <input
            type="text"
            placeholder="Title (e.g. Support offline export receipts)"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            style={fieldInputStyle}
          />
          <textarea
            rows={2}
            placeholder="Goal or user context…"
            value={newGoal}
            onChange={(e) => setNewGoal(e.target.value)}
            style={fieldInputStyle}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', justifyContent: 'space-between' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem' }}>
              <span className="ui-muted">Enter at</span>
              <Select
                value={newStartRole}
                onChange={(e) => setNewStartRole(e.target.value as CycleRoleId)}
              >
                {CYCLE_ROLE_ORDER.map((r) => (
                  <option key={r} value={r}>{CYCLE_ROLE_DEFS[r].label}</option>
                ))}
              </Select>
            </label>
            <Button variant="primary" disabled={!newTitle.trim() || !canMutate} onClick={handleCreate}>
              Create
            </Button>
          </div>
        </div>
      )}

      {/* Main Split Workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(210px, 260px) minmax(0, 1fr)', gap: '0.85rem', alignItems: 'start' }}>
        {/* Left Queue */}
        <div style={{ ...surface, padding: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', padding: '0 0.25rem' }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', opacity: 0.7 }}>
              Items
            </span>
            <span className="ui-muted" style={{ fontSize: '0.74rem' }}>{requirements.length}</span>
          </div>
          {requirements.length === 0 ? (
            <div className="ui-muted" style={{ fontSize: '0.8rem', padding: '0.35rem 0.25rem', lineHeight: 1.45 }}>
              {canMutate
                ? 'No requirements yet. Start one with + New Requirement.'
                : 'Switch source to Active Doc or click Open as Workspace to start adding requirements.'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
              {requirements.map((r) => {
                const isSel = activeReq?.id === r.id;
                const inRole = r.data.activeRole === activeRole && r.data.status !== 'released';
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onSelect([r.id], 'node')}
                    style={{
                      textAlign: 'left',
                      padding: '0.5rem 0.6rem',
                      borderRadius: '7px',
                      border: 'none',
                      borderLeft: isSel ? '2px solid var(--accent, #1d5b93)' : '2px solid transparent',
                      background: isSel ? 'rgba(29, 91, 147, 0.08)' : 'transparent',
                      cursor: 'pointer',
                      color: 'inherit',
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: '0.83rem', lineHeight: 1.3 }}>{r.data.title}</div>
                    <div className="ui-muted" style={{ fontSize: '0.72rem', marginTop: '2px' }}>
                      R{r.data.round} · {r.data.status === 'released' ? 'Released' : CYCLE_ROLE_DEFS[r.data.activeRole].shortLabel}
                      {inRole ? ' · active' : ''}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Focused Role Editor */}
        {activeReq && gate ? (
          <div style={{ ...surface, display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {/* Header */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem', paddingBottom: '0.65rem', borderBottom: '1px solid rgba(15, 23, 42, 0.07)' }}>
              <div>
                <div style={{ fontSize: '1rem', fontWeight: 700, letterSpacing: '-0.01em' }}>{activeReq.data.title}</div>
                <div className="ui-muted" style={{ fontSize: '0.78rem', marginTop: '2px' }}>
                  <code>{activeReq.id}</code> · Round {activeReq.data.round} · Editing as <strong>{roleDef.label}</strong>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                {statusNote && (
                  <span style={{ fontSize: '0.74rem', color: 'var(--accent, #1d5b93)', fontWeight: 500 }}>
                    {statusNote}
                  </span>
                )}
                <Pill tone={activeReq.data.status === 'released' ? 'success' : 'accent'}>
                  {activeReq.data.status === 'released' ? 'Released' : CYCLE_ROLE_DEFS[activeReq.data.activeRole].shortLabel}
                </Pill>
              </div>
            </div>

            {/* Carry-over Context from Earlier Roles */}
            {carryOver.length > 0 && (
              <div
                style={{
                  background: 'rgba(15, 23, 42, 0.025)',
                  borderRadius: '8px',
                  padding: '0.6rem 0.75rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.28rem',
                  fontSize: '0.79rem',
                }}
              >
                {carryOver.map((item) => (
                  <div key={item.label} style={{ lineHeight: 1.4 }}>
                    <span className="ui-muted" style={{ fontWeight: 600 }}>{item.label}: </span>
                    <span>{item.value}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Exit Gate Checklist */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
              <span className="ui-muted" style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', marginRight: '0.15rem' }}>
                Exit gate
              </span>
              {gate.checks.map((c) => (
                <Pill key={c.id} tone={c.passed ? 'success' : 'warning'}>
                  {c.passed ? '✓' : '○'} {c.label}
                </Pill>
              ))}
            </div>

            {/* Role-Owned Fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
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
                        rows={3}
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
                        rows={2}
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

            {/* Interactive BA Mini-Workbench */}
            {activeRole === 'ba' && (
              <BaWorkbench
                req={activeReq}
                acceptanceCriteria={Array.isArray(draft.acceptanceCriteria) ? (draft.acceptanceCriteria as string[]) : activeReq.data.acceptanceCriteria}
                canMutate={canMutate}
                onSaveDecisionTable={(table) => {
                  if (!onApplyOps) return;
                  const ops = updateRequirementOps(
                    activeReq,
                    { decisionTable: table },
                    { role: 'ba', actor: 'human:ba', note: `Saved decision table (${table.rules.length} rules)` }
                  );
                  onApplyOps(ops, `Saved decision table on ${activeReq.id}`);
                  setStatusNote(`Saved ${table.rules.length} decision rules`);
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
            )}

            {/* Calm Action Bar */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center', paddingTop: '0.65rem', borderTop: '1px solid rgba(15, 23, 42, 0.07)' }}>
              <Button variant="primary" disabled={!canMutate || activeReq.data.activeRole !== activeRole} onClick={handleAdvance}>
                {roleDef.nextRole ? `Advance → ${CYCLE_ROLE_DEFS[roleDef.nextRole].shortLabel}` : 'Mark Released'}
              </Button>
              <Button disabled={!canMutate} onClick={handleSave}>Save</Button>
              <Button onClick={() => void handleCopyPrompt()}>Agent Prompt</Button>
              <span style={{ flex: 1 }} />
              <button
                type="button"
                onClick={() => setShowTools((v) => !v)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'inherit', fontSize: '0.78rem', fontWeight: 500, opacity: 0.72 }}
              >
                Tools ({roleTools.length})
              </button>
              <button
                type="button"
                onClick={() => setShowMoreActions((v) => !v)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'inherit', fontSize: '0.78rem', fontWeight: 500, opacity: 0.72 }}
              >
                {showMoreActions ? 'Hide Rework / Round' : 'Rework / Next Round ▾'}
              </button>
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'inherit', fontSize: '0.78rem', fontWeight: 500, opacity: 0.72 }}
              >
                History ({activeReq.data.history.length})
              </button>
            </div>

            {/* Collapsible Role Tool Stack */}
            {showTools && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', padding: '0.65rem 0.75rem', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.025)' }}>
                <div className="ui-muted" style={{ fontSize: '0.71rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {roleDef.shortLabel} Tool Stack ({roleTools.length})
                </div>
                {roleTools.map((tool) => (
                  <div
                    key={tool.id}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.45rem',
                      padding: '0.4rem 0.5rem',
                      borderRadius: '6px',
                      background: 'var(--bg-elevated, #ffffff)',
                      border: '1px solid rgba(15, 23, 42, 0.06)',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: '180px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem', fontWeight: 600 }}>
                        <span>{tool.label}</span>
                        <Pill tone={tool.mode === 'inline' ? 'success' : tool.mode === 'embed' ? 'accent' : 'neutral'}>
                          {tool.mode}
                        </Pill>
                      </div>
                      <div className="ui-muted" style={{ fontSize: '0.73rem', marginTop: '2px' }}>
                        {tool.summary} · emits <code>{tool.emits}</code>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.3rem' }}>
                      {runnableToolIds.has(tool.id) && (
                        <Button
                          variant="primary"
                          disabled={runningToolId !== null}
                          onClick={async () => {
                            setRunningToolId(tool.id);
                            setToolReceipt(null);
                            try {
                              const res = await fetch(`/api/haha/placid/run-tool?toolId=${encodeURIComponent(tool.id)}`);
                              const ct = res.headers.get('content-type') ?? '';
                              if (!ct.includes('application/json')) {
                                setStatusNote('Live tool runner requires "pnpm run dev" or "pnpm run preview".');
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
                                toolId: data.toolId ?? tool.id,
                                label: data.label ?? tool.label,
                                summary: data.summary ?? (data.ok ? 'Passed' : 'Failed'),
                                outputTail: data.outputTail ?? '',
                              });
                              setStatusNote(data.summary ?? null);
                            } catch (err) {
                              setStatusNote(err instanceof Error ? err.message : String(err));
                            } finally {
                              setRunningToolId(null);
                            }
                          }}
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
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem',
                      padding: '0.5rem 0.65rem',
                      borderRadius: '6px',
                      background: 'var(--bg-elevated, #ffffff)',
                      border: `1px solid ${toolReceipt.ok ? 'rgba(21, 128, 61, 0.35)' : 'rgba(185, 28, 28, 0.35)'}`,
                      fontSize: '0.75rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Pill tone={toolReceipt.ok ? 'success' : 'danger'}>
                          {toolReceipt.ok ? 'PASS' : 'FAIL'}
                        </Pill>
                        <strong>{toolReceipt.summary}</strong>
                      </div>
                      {canMutate && activeReq && (
                        <Button
                          onClick={() => {
                            const line = `[${toolReceipt.ok ? 'PASS' : 'FAIL'}] ${toolReceipt.summary} (${toolReceipt.toolId})`;
                            const nextEvidence = [...activeReq.data.verificationEvidence, line];
                            const ops = updateRequirementOps(
                              activeReq,
                              { verificationEvidence: nextEvidence, ...(toolReceipt.toolId === 'qa:vitest' && toolReceipt.ok ? { qaPassed: true } : {}) },
                              { role: activeRole, actor: `tool:${toolReceipt.toolId}`, note: `Attached receipt: ${toolReceipt.summary}` }
                            );
                            onApplyOps?.(ops, `Attached ${toolReceipt.toolId} receipt to ${activeReq.id}`);
                            setStatusNote(`Attached receipt to ${activeReq.id}`);
                          }}
                        >
                          Attach Receipt
                        </Button>
                      )}
                    </div>
                    {toolReceipt.outputTail && (
                      <pre
                        style={{
                          margin: 0,
                          padding: '0.4rem 0.5rem',
                          borderRadius: '5px',
                          background: 'rgba(15, 23, 42, 0.04)',
                          overflowX: 'auto',
                          maxHeight: '140px',
                          fontSize: '0.7rem',
                          lineHeight: 1.35,
                        }}
                      >
                        {toolReceipt.outputTail}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Collapsible Rework & Round N+1 */}
            {showMoreActions && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center', padding: '0.6rem 0.75rem', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.025)' }}>
                <span className="ui-muted" style={{ fontSize: '0.78rem' }}>Send back to</span>
                <Select
                  value={reworkTarget}
                  onChange={(e) => setReworkTarget(e.target.value as CycleRoleId)}
                >
                  {CYCLE_ROLE_ORDER.map((r) => (
                    <option key={r} value={r}>{CYCLE_ROLE_DEFS[r].shortLabel}</option>
                  ))}
                </Select>
                <input
                  type="text"
                  placeholder="Reason…"
                  value={reworkReason}
                  onChange={(e) => setReworkReason(e.target.value)}
                  style={{ ...fieldInputStyle, flex: 1, minWidth: '140px', padding: '0.32rem 0.5rem' }}
                />
                <Button disabled={!canMutate} onClick={handleRework}>Send Back</Button>
                <Button disabled={!canMutate} onClick={handleNextRound}>
                  Start Round {activeReq.data.round + 1}
                </Button>
              </div>
            )}

            {/* Collapsible History */}
            {showHistory && activeReq.data.history.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', padding: '0.55rem 0.75rem', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.025)', fontSize: '0.75rem' }}>
                {[...activeReq.data.history].reverse().slice(0, 15).map((h, idx) => (
                  <div key={`${h.at}-${idx}`} className="ui-muted">
                    <strong>R{h.round} · {CYCLE_ROLE_DEFS[h.role].shortLabel}</strong> ({h.action}) — {h.note || h.actor}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div style={{ ...surface, fontSize: '0.84rem' }} className="ui-muted">
            Select a requirement on the left, or click <strong>+ New Requirement</strong> to begin a cycle.
          </div>
        )}
      </div>
    </div>
  );
}
