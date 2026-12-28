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
  reworkRequirementOps,
  startNextRoundOps,
  updateRequirementOps,
  type CycleRoleId,
  type RequirementData,
} from '../../cartridges/placid-sdlc/index.js';
import type { PatchOp } from '../../core/patch.js';
import type { GraphPayload } from '../../core/payloads.js';
import { Button, Card, Pill, SectionHeading, Select } from './ui.js';

function toLines(v: unknown): string {
  return Array.isArray(v) ? v.join('\n') : '';
}

function fromLines(raw: string): string[] {
  return raw
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Interactive Role Switcher & cyclical requirement workspace over the shared
 * HAHA GraphPayload + PatchOp substrate.
 *
 * Humans (via UI) and agents (via CLI / MCP `placid_role_patch`) operate on
 * the exact same `req:*` nodes through PM -> BA -> Architect -> Dev -> QA -> Ops
 * and back via rework or Round N+1 feedback.
 */
export function RoleCyclePanel({
  graph,
  selectedIds,
  onSelect,
  onApplyOps,
}: {
  graph: GraphPayload;
  selectedIds: string[];
  onSelect: (ids: string[], type: 'node' | 'edge' | 'row' | 'entity') => void;
  onApplyOps?: (ops: PatchOp[], note: string) => void;
}) {
  const [activeRole, setActiveRole] = useState<CycleRoleId>('pm');
  const [showIntake, setShowIntake] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newGoal, setNewGoal] = useState('');
  const [newStartRole, setNewStartRole] = useState<CycleRoleId>('pm');
  const [reworkTarget, setReworkTarget] = useState<CycleRoleId>('ba');
  const [reworkReason, setReworkReason] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, unknown>>({});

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

  const canMutate = Boolean(onApplyOps);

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
    setFeedbackMsg(`Created ${id} in ${CYCLE_ROLE_DEFS[newStartRole].shortLabel} queue.`);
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
    setFeedbackMsg(`Saved ${roleDef.shortLabel} changes on ${activeReq.id}.`);
  };

  const handleAdvance = () => {
    if (!activeReq || !onApplyOps) return;
    const patchedReq = {
      ...activeReq,
      data: { ...activeReq.data, ...buildPatchFromDraft() },
    };
    const res = advanceRequirementOps(patchedReq, { actor: 'human:dev' });
    if (!res.ok) {
      setFeedbackMsg(res.reason ?? 'Exit gate not yet satisfied.');
      return;
    }
    onApplyOps(res.ops, `Advanced ${activeReq.id} → ${res.toRole}`);
    setActiveRole(res.toRole);
    setFeedbackMsg(
      roleDef.nextRole
        ? `Handed off ${activeReq.id} to ${CYCLE_ROLE_DEFS[res.toRole].shortLabel}.`
        : `Marked ${activeReq.id} as Released.`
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
    setFeedbackMsg(`Routed ${activeReq.id} back to ${CYCLE_ROLE_DEFS[reworkTarget].shortLabel}.`);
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
    setFeedbackMsg(`Started Round ${activeReq.data.round + 1} for ${activeReq.id} at PM.`);
  };

  const handleCopyPrompt = async () => {
    if (!activeReq) return;
    const prompt = buildRoleAgentPrompt(activeReq, activeRole);
    try {
      await navigator.clipboard.writeText(prompt);
      setFeedbackMsg(`Copied ${roleDef.shortLabel} agent handoff prompt for ${activeReq.id}.`);
    } catch {
      setFeedbackMsg(prompt);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
      {/* Role Switcher Bar */}
      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
            <Pill tone="accent">Role</Pill>
            {CYCLE_ROLE_ORDER.map((r) => (
              <Button
                key={r}
                active={activeRole === r}
                onClick={() => setActiveRole(r)}
              >
                {CYCLE_ROLE_DEFS[r].shortLabel} ({counts[r]})
              </Button>
            ))}
          </div>
          <Button
            variant="primary"
            disabled={!canMutate}
            onClick={() => setShowIntake((v) => !v)}
          >
            {showIntake ? 'Close Intake' : '+ New Requirement'}
          </Button>
        </div>
        <div className="ui-muted" style={{ marginTop: '0.4rem', fontSize: '0.8rem' }}>
          <strong>{roleDef.label}</strong> ({roleDef.authority}) — {roleDef.summary}
        </div>
        {!canMutate && (
          <div className="ui-muted" style={{ marginTop: '0.3rem', fontSize: '0.78rem' }}>
            Tip: Click <strong>Open as Workspace</strong> above to create/edit/advance requirements with full PatchReceipt &amp; Undo.
          </div>
        )}
      </Card>

      {feedbackMsg && (
        <Card>
          <div style={{ fontSize: '0.8rem', whiteSpace: 'pre-wrap' }}>{feedbackMsg}</div>
        </Card>
      )}

      {/* Requirement Intake Form */}
      {showIntake && (
        <Card>
          <SectionHeading>New Requirement Intake</SectionHeading>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <input
              type="text"
              placeholder="Requirement title (e.g. Support offline export receipts)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              style={{ padding: '0.4rem 0.55rem', borderRadius: '6px', border: '1px solid var(--border, #d1d5db)', background: 'transparent', color: 'inherit' }}
            />
            <textarea
              rows={2}
              placeholder="Goal / user requirement context..."
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              style={{ padding: '0.4rem 0.55rem', borderRadius: '6px', border: '1px solid var(--border, #d1d5db)', background: 'transparent', color: 'inherit' }}
            />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
              <span className="ui-muted">Start at:</span>
              <Select
                value={newStartRole}
                onChange={(e) => setNewStartRole(e.target.value as CycleRoleId)}
              >
                {CYCLE_ROLE_ORDER.map((r) => (
                  <option key={r} value={r}>{CYCLE_ROLE_DEFS[r].label}</option>
                ))}
              </Select>
              <Button variant="primary" disabled={!newTitle.trim() || !canMutate} onClick={handleCreate}>
                Create Requirement
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Queue + Active Role Workbench */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 1fr) minmax(300px, 2fr)', gap: '0.65rem', alignItems: 'start' }}>
        <Card>
          <SectionHeading aside={<Pill tone="neutral">{requirements.length}</Pill>}>
            Requirements
          </SectionHeading>
          {requirements.length === 0 ? (
            <div className="ui-muted" style={{ fontSize: '0.8rem' }}>
              No requirements in this workspace yet. Click <strong>+ New Requirement</strong> to start a full PM → BA → Architect → Dev → QA → Ops cycle.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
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
                      padding: '0.45rem 0.55rem',
                      borderRadius: '6px',
                      border: isSel ? '1px solid var(--accent, #2563eb)' : '1px solid var(--border, #d1d5db)',
                      background: isSel ? 'var(--accent-soft, rgba(37,99,235,0.08))' : 'transparent',
                      cursor: 'pointer',
                      color: 'inherit',
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: '0.82rem' }}>{r.data.title}</div>
                    <div className="ui-muted" style={{ fontSize: '0.72rem', marginTop: '0.15rem' }}>
                      R{r.data.round} · {r.data.status === 'released' ? 'Released' : CYCLE_ROLE_DEFS[r.data.activeRole].shortLabel}
                      {inRole ? ' · waiting on you' : ''}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {activeReq && gate ? (
          <Card>
            <SectionHeading
              aside={
                <div style={{ display: 'flex', gap: '0.25rem' }}>
                  <Pill tone="neutral">R{activeReq.data.round}</Pill>
                  <Pill tone={activeReq.data.status === 'released' ? 'success' : 'accent'}>
                    {activeReq.data.status === 'released' ? 'Released' : `Queue: ${CYCLE_ROLE_DEFS[activeReq.data.activeRole].shortLabel}`}
                  </Pill>
                </div>
              }
            >
              {activeReq.data.title}
            </SectionHeading>

            {/* Exit Gate Checklist */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginBottom: '0.6rem' }}>
              {gate.checks.map((c) => (
                <Pill key={c.id} tone={c.passed ? 'success' : 'warning'}>
                  {c.passed ? '✓' : '○'} {c.label}
                </Pill>
              ))}
            </div>

            {/* Role-Owned Fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {roleDef.ownedFields.map((field) => {
                if (field.kind === 'boolean') {
                  return (
                    <label key={field.key} style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', fontSize: '0.84rem' }}>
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
                    <label key={field.key} style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.82rem' }}>
                      <span className="ui-muted">{field.label}</span>
                      <textarea
                        rows={3}
                        disabled={!canMutate}
                        value={toLines(draft[field.key])}
                        onChange={(e) => setDraft((prev) => ({ ...prev, [field.key]: fromLines(e.target.value) }))}
                        style={{ padding: '0.4rem 0.55rem', borderRadius: '6px', border: '1px solid var(--border, #d1d5db)', background: 'transparent', color: 'inherit' }}
                      />
                    </label>
                  );
                }
                if (field.kind === 'textarea') {
                  return (
                    <label key={field.key} style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.82rem' }}>
                      <span className="ui-muted">{field.label}</span>
                      <textarea
                        rows={2}
                        disabled={!canMutate}
                        value={typeof draft[field.key] === 'string' ? (draft[field.key] as string) : ''}
                        onChange={(e) => setDraft((prev) => ({ ...prev, [field.key]: e.target.value }))}
                        style={{ padding: '0.4rem 0.55rem', borderRadius: '6px', border: '1px solid var(--border, #d1d5db)', background: 'transparent', color: 'inherit' }}
                      />
                    </label>
                  );
                }
                return (
                  <label key={field.key} style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.82rem' }}>
                    <span className="ui-muted">{field.label}</span>
                    <input
                      type="text"
                      disabled={!canMutate}
                      value={typeof draft[field.key] === 'string' ? (draft[field.key] as string) : ''}
                      onChange={(e) => setDraft((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      style={{ padding: '0.4rem 0.55rem', borderRadius: '6px', border: '1px solid var(--border, #d1d5db)', background: 'transparent', color: 'inherit' }}
                    />
                  </label>
                );
              })}
            </div>

            {/* Primary Actions */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.7rem' }}>
              <Button disabled={!canMutate} onClick={handleSave}>Save Draft</Button>
              <Button variant="primary" disabled={!canMutate || activeReq.data.activeRole !== activeRole} onClick={handleAdvance}>
                {roleDef.nextRole ? `Advance → ${CYCLE_ROLE_DEFS[roleDef.nextRole].shortLabel}` : 'Mark Released'}
              </Button>
              <Button onClick={() => void handleCopyPrompt()}>Copy Agent Prompt</Button>
              <Button disabled={!canMutate} onClick={handleNextRound}>
                Start Round {activeReq.data.round + 1}
              </Button>
            </div>

            {/* Rework Routing */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', marginTop: '0.6rem', paddingTop: '0.55rem', borderTop: '1px solid var(--border, #e5e7eb)' }}>
              <span className="ui-muted" style={{ fontSize: '0.78rem' }}>Rework →</span>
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
                placeholder="Reason..."
                value={reworkReason}
                onChange={(e) => setReworkReason(e.target.value)}
                style={{ flex: 1, minWidth: '140px', padding: '0.3rem 0.5rem', borderRadius: '6px', border: '1px solid var(--border, #d1d5db)', background: 'transparent', color: 'inherit', fontSize: '0.8rem' }}
              />
              <Button disabled={!canMutate} onClick={handleRework}>Send Back</Button>
            </div>

            {/* Compact History Trail */}
            {activeReq.data.history.length > 0 && (
              <div style={{ marginTop: '0.65rem', paddingTop: '0.55rem', borderTop: '1px solid var(--border, #e5e7eb)' }}>
                <div className="ui-muted" style={{ fontWeight: 600, fontSize: '0.76rem', marginBottom: '0.25rem' }}>
                  Cycle History ({activeReq.data.history.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', maxHeight: '130px', overflowY: 'auto', fontSize: '0.74rem' }}>
                  {[...activeReq.data.history].reverse().slice(0, 12).map((h, idx) => (
                    <div key={`${h.at}-${idx}`} className="ui-muted">
                      <strong>R{h.round} · {CYCLE_ROLE_DEFS[h.role].shortLabel}</strong> ({h.action}) — {h.note || h.actor}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        ) : (
          <Card>
            <div className="ui-muted" style={{ fontSize: '0.82rem' }}>
              Select a requirement from the queue or create a new one to inspect its role checklist and actions.
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
