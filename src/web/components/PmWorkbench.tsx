import { useMemo, useState } from 'react';
import {
  KPI_PRESETS,
  computeRiceScore,
  normalizePriority,
  normalizeRiceScore,
  validatePmScope,
  type PmPriority,
  type RequirementItem,
  type RiceScoreInput,
} from '../../cartridges/placid-sdlc/index.js';
import { Button, Pill, Select } from './ui.js';

type PmTab = 'brief' | 'kpis' | 'priority';

const fieldBox: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '0.5rem 0.6rem',
  borderRadius: '7px',
  border: '1px solid rgba(15, 23, 42, 0.14)',
  background: 'var(--bg-elevated, #ffffff)',
  color: 'inherit',
  fontSize: '0.82rem',
  fontFamily: 'inherit',
  lineHeight: 1.45,
};

const cardStyle: React.CSSProperties = {
  background: 'rgba(15, 23, 42, 0.025)',
  border: '1px solid rgba(15, 23, 42, 0.08)',
  borderRadius: '8px',
  padding: '0.7rem 0.85rem',
};

const tabBtn = (active: boolean): React.CSSProperties => ({
  border: 'none',
  borderBottom: active ? '2px solid var(--accent, #1d5b93)' : '2px solid transparent',
  background: 'transparent',
  padding: '0.4rem 0.55rem',
  fontSize: '0.78rem',
  fontWeight: active ? 700 : 500,
  cursor: 'pointer',
  color: active ? 'var(--accent, #1d5b93)' : 'inherit',
  opacity: active ? 1 : 0.72,
  whiteSpace: 'nowrap',
  transition: 'all 120ms ease',
});

function toLines(v: string[]): string {
  return v.join('\n');
}

function fromLines(v: string): string[] {
  return v.split('\n').map((s) => s.trim()).filter(Boolean);
}

/**
 * Full-canvas tabbed Product / Project Manager workspace scoped to one `req:*` node.
 * Covers Brief (with Round N+1 feedback seed), KPIs, and live RICE prioritization.
 */
export function PmWorkbench({
  req,
  goal,
  kpis,
  priority,
  scopeApproved,
  canMutate,
  onChangeGoal,
  onChangeKpis,
  onChangePriority,
  onChangeScopeApproved,
  onSavePriority,
}: {
  req: RequirementItem;
  goal: string;
  kpis: string[];
  priority: string;
  scopeApproved: boolean;
  canMutate: boolean;
  onChangeGoal: (next: string) => void;
  onChangeKpis: (next: string[]) => void;
  onChangePriority: (next: PmPriority) => void;
  onChangeScopeApproved: (next: boolean) => void;
  onSavePriority: (rice: RiceScoreInput, priority: PmPriority) => void;
}) {
  const [tab, setTab] = useState<PmTab>('brief');
  const [rice, setRice] = useState<RiceScoreInput>(() => normalizeRiceScore(req.data.rice));

  const riceResult = useMemo(() => computeRiceScore(rice), [rice]);
  const validation = useMemo(
    () => validatePmScope({ goal, kpis, priority, scopeApproved }),
    [goal, kpis, priority, scopeApproved]
  );

  const addKpiPreset = (preset: string) => {
    if (!canMutate || kpis.includes(preset)) return;
    onChangeKpis([...kpis, preset]);
  };

  const applyRoundFeedback = () => {
    if (!canMutate || !req.data.feedback.trim()) return;
    const prefix = goal.trim() ? `${goal.trim()}\n\n` : '';
    onChangeGoal(`${prefix}Round ${req.data.round} feedback: ${req.data.feedback.trim()}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      {/* Clean single-line underline tab bar */}
      <div style={{ display: 'flex', gap: '0.15rem', borderBottom: '1px solid rgba(15, 23, 42, 0.08)', marginBottom: '0.75rem', flexShrink: 0 }}>
        <button type="button" style={tabBtn(tab === 'brief')} onClick={() => setTab('brief')}>
          Brief
        </button>
        <button type="button" style={tabBtn(tab === 'kpis')} onClick={() => setTab('kpis')}>
          KPIs ({kpis.length})
        </button>
        <button type="button" style={tabBtn(tab === 'priority')} onClick={() => setTab('priority')}>
          Priority ({normalizePriority(priority)} · {riceResult.score})
        </button>
      </div>

      {/* Tab body — owns entire center canvas */}
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {tab === 'brief' && (
          <>
            {!validation.ok && (
              <div
                style={{
                  ...cardStyle,
                  background: 'rgba(180, 83, 9, 0.08)',
                  borderColor: 'rgba(180, 83, 9, 0.28)',
                  fontSize: '0.77rem',
                  color: '#92400e',
                }}
              >
                <strong>Scope check:</strong> {validation.warnings.join(' ')}
              </div>
            )}

            {req.data.feedback.trim() && (
              <div
                style={{
                  ...cardStyle,
                  background: 'rgba(29, 91, 147, 0.06)',
                  borderColor: 'rgba(29, 91, 147, 0.22)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.6rem',
                  flexWrap: 'wrap',
                  fontSize: '0.77rem',
                }}
              >
                <div>
                  <strong>Round {req.data.round} feedback seed:</strong> {req.data.feedback}
                </div>
                {canMutate && (
                  <Button onClick={applyRoundFeedback}>Append to Goal</Button>
                )}
              </div>
            )}

            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              <span className="ui-muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                Goal / Problem Statement
              </span>
              <textarea
                rows={5}
                disabled={!canMutate}
                placeholder="What user problem are we solving and why now?"
                value={goal}
                onChange={(e) => onChangeGoal(e.target.value)}
                style={fieldBox}
              />
            </label>

            <label style={{ ...cardStyle, display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.82rem', fontWeight: 600, cursor: canMutate ? 'pointer' : 'default' }}>
              <input
                type="checkbox"
                checked={scopeApproved}
                disabled={!canMutate}
                onChange={(e) => onChangeScopeApproved(e.target.checked)}
              />
              <span>Scope Approved (ready for BA)</span>
              {scopeApproved && validation.ok && <Pill tone="success">Ready</Pill>}
            </label>
          </>
        )}

        {tab === 'kpis' && (
          <>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              <span className="ui-muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                Success KPIs <span style={{ fontWeight: 400 }}>(one measurable metric per line)</span>
              </span>
              <textarea
                rows={5}
                disabled={!canMutate}
                placeholder="100% of active reqs have >= 1 measurable KPI"
                value={toLines(kpis)}
                onChange={(e) => onChangeKpis(fromLines(e.target.value))}
                style={fieldBox}
              />
            </label>

            <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <span className="ui-muted" style={{ fontSize: '0.74rem', fontWeight: 600 }}>
                Starter KPI Chips
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {KPI_PRESETS.map((preset) => {
                  const added = kpis.includes(preset);
                  return (
                    <button
                      key={preset}
                      type="button"
                      disabled={!canMutate || added}
                      onClick={() => addKpiPreset(preset)}
                      style={{
                        border: '1px solid rgba(15, 23, 42, 0.14)',
                        background: added ? 'rgba(21, 128, 61, 0.08)' : 'var(--bg-elevated, #ffffff)',
                        color: added ? '#15803d' : 'inherit',
                        borderRadius: '999px',
                        padding: '3px 9px',
                        fontSize: '0.73rem',
                        cursor: canMutate && !added ? 'pointer' : 'default',
                      }}
                    >
                      {added ? '✓ ' : '+ '}
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {tab === 'priority' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            {/* Live RICE score summary */}
            <div
              style={{
                ...cardStyle,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                flexWrap: 'wrap',
                background: 'rgba(29, 91, 147, 0.06)',
                borderColor: 'rgba(29, 91, 147, 0.22)',
              }}
            >
              <div>
                <div style={{ fontSize: '0.92rem', fontWeight: 700 }}>
                  RICE Score: {riceResult.score}
                </div>
                <div className="ui-muted" style={{ fontSize: '0.73rem', fontFamily: 'monospace' }}>
                  {riceResult.formula}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Pill tone={riceResult.suggestedPriority === 'p0' ? 'danger' : riceResult.suggestedPriority === 'p1' ? 'accent' : 'neutral'}>
                  Suggested: {riceResult.suggestedPriority}
                </Pill>
                {canMutate && normalizePriority(priority) !== riceResult.suggestedPriority && (
                  <Button onClick={() => onChangePriority(riceResult.suggestedPriority)}>
                    Apply {riceResult.suggestedPriority}
                  </Button>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.6rem' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <span className="ui-muted" style={{ fontSize: '0.75rem', fontWeight: 600 }}>Reach (users / cycle)</span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  disabled={!canMutate}
                  value={rice.reach}
                  onChange={(e) => setRice((prev) => ({ ...prev, reach: Number(e.target.value) || 0 }))}
                  style={fieldBox}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <span className="ui-muted" style={{ fontSize: '0.75rem', fontWeight: 600 }}>Impact (0.25 – 3)</span>
                <Select
                  disabled={!canMutate}
                  value={String(rice.impact)}
                  onChange={(e) => setRice((prev) => ({ ...prev, impact: Number(e.target.value) }))}
                >
                  <option value="0.25">0.25 — Minimal</option>
                  <option value="0.5">0.5 — Low</option>
                  <option value="1">1 — Medium</option>
                  <option value="2">2 — High</option>
                  <option value="3">3 — Massive</option>
                </Select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <span className="ui-muted" style={{ fontSize: '0.75rem', fontWeight: 600 }}>Confidence (%)</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={10}
                  disabled={!canMutate}
                  value={rice.confidence}
                  onChange={(e) => setRice((prev) => ({ ...prev, confidence: Number(e.target.value) || 0 }))}
                  style={fieldBox}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <span className="ui-muted" style={{ fontSize: '0.75rem', fontWeight: 600 }}>Effort (weeks ≥ 0.5)</span>
                <input
                  type="number"
                  min={0.5}
                  step={0.5}
                  disabled={!canMutate}
                  value={rice.effort}
                  onChange={(e) => setRice((prev) => ({ ...prev, effort: Math.max(0.5, Number(e.target.value) || 0.5) }))}
                  style={fieldBox}
                />
              </label>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', fontWeight: 600 }}>
                <span className="ui-muted">Priority</span>
                <Select
                  disabled={!canMutate}
                  value={normalizePriority(priority)}
                  onChange={(e) => onChangePriority(e.target.value as PmPriority)}
                >
                  <option value="p0">p0 — Critical</option>
                  <option value="p1">p1 — Standard</option>
                  <option value="p2">p2 — Low</option>
                </Select>
              </label>
              <Button
                variant="primary"
                disabled={!canMutate}
                onClick={() => onSavePriority(rice, normalizePriority(priority))}
              >
                Save Priority
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
