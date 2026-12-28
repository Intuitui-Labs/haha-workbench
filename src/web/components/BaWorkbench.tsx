import { useMemo, useState } from 'react';
import {
  PROCESS_PRESETS,
  buildRequirementRtm,
  createStarterDecisionTable,
  evaluateDecisionTable,
  lintEarsCriteria,
  parseProcessFlow,
  type DecisionTableSpec,
  type RequirementItem,
} from '../../cartridges/placid-sdlc/index.js';
import { DrawView } from '../DrawView.js';
import { Button, Pill } from './ui.js';

export type BaSubTab = 'spec' | 'decision' | 'process' | 'wireframe' | 'rtm';

const tabBtn = (active: boolean): React.CSSProperties => ({
  border: 'none',
  borderBottom: active ? '2px solid var(--accent, #1d5b93)' : '2px solid transparent',
  background: 'transparent',
  padding: '0.45rem 0.7rem',
  fontSize: '0.8rem',
  fontWeight: active ? 600 : 500,
  opacity: active ? 1 : 0.68,
  cursor: 'pointer',
  color: active ? 'var(--accent, #1d5b93)' : 'inherit',
  whiteSpace: 'nowrap',
});

const cellInput: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '4px 7px',
  borderRadius: '5px',
  border: '1px solid rgba(15, 23, 42, 0.14)',
  background: 'var(--bg-elevated, #ffffff)',
  color: 'inherit',
  fontSize: '0.78rem',
  fontFamily: 'inherit',
};

const fieldBox: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '0.55rem 0.7rem',
  borderRadius: '7px',
  border: '1px solid rgba(15, 23, 42, 0.14)',
  background: 'rgba(15, 23, 42, 0.015)',
  color: 'inherit',
  fontFamily: 'inherit',
  fontSize: '0.84rem',
  lineHeight: 1.5,
};

function toLines(v: unknown): string {
  return Array.isArray(v) ? v.join('\n') : '';
}

function fromLines(raw: string): string[] {
  return raw
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

function readTable(raw: unknown, title: string): DecisionTableSpec {
  if (
    raw &&
    typeof raw === 'object' &&
    Array.isArray((raw as DecisionTableSpec).inputColumns) &&
    Array.isArray((raw as DecisionTableSpec).outputColumns) &&
    Array.isArray((raw as DecisionTableSpec).rules)
  ) {
    return raw as DecisionTableSpec;
  }
  return createStarterDecisionTable(`${title} Rules`);
}

function SimpleFlowSvg({ source }: { source: string }) {
  const { nodes, edges } = useMemo(() => parseProcessFlow(source), [source]);
  if (nodes.length === 0) {
    return (
      <div className="ui-muted" style={{ fontSize: '0.8rem', padding: '0.85rem' }}>
        Add edges like <code>Start[User Request] --&gt; Review[BA Review]</code> to render the diagram.
      </div>
    );
  }

  const colWidth = 172;
  const nodeW = 132;
  const nodeH = 40;
  const padX = 20;
  const padY = 30;
  const width = Math.max(460, padX * 2 + nodes.length * colWidth - (colWidth - nodeW));
  const height = 130;

  const pos = new Map<string, { x: number; y: number }>();
  nodes.forEach((n, i) => {
    pos.set(n.id, { x: padX + i * colWidth, y: padY + 18 });
  });

  return (
    <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid rgba(15, 23, 42, 0.08)', background: 'var(--bg-elevated, #ffffff)', padding: '0.5rem' }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Process flowchart">
        <defs>
          <marker id="ba-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#475569" />
          </marker>
        </defs>
        {edges.map((e, idx) => {
          const p1 = pos.get(e.from);
          const p2 = pos.get(e.to);
          if (!p1 || !p2) return null;
          const forward = p2.x >= p1.x;
          if (forward && p2.x - p1.x <= colWidth) {
            const x1 = p1.x + nodeW;
            const y1 = p1.y + nodeH / 2;
            const x2 = p2.x;
            const y2 = p2.y + nodeH / 2;
            return (
              <g key={`${e.from}-${e.to}-${idx}`}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#475569" strokeWidth={1.5} markerEnd="url(#ba-arrow)" />
                {e.label && (
                  <text x={(x1 + x2) / 2} y={y1 - 7} textAnchor="middle" fontSize={10} fill="#334155">
                    {e.label}
                  </text>
                )}
              </g>
            );
          }
          const x1 = p1.x + nodeW / 2;
          const x2 = p2.x + nodeW / 2;
          const yBase = forward ? p1.y : p1.y + nodeH;
          const cy = forward ? 8 : height - 10;
          const mx = (x1 + x2) / 2;
          return (
            <g key={`${e.from}-${e.to}-${idx}`}>
              <path
                d={`M ${x1} ${yBase} Q ${mx} ${cy} ${x2} ${yBase}`}
                fill="none"
                stroke={forward ? '#64748b' : '#b45309'}
                strokeWidth={1.3}
                strokeDasharray={forward ? undefined : '4 3'}
                markerEnd="url(#ba-arrow)"
              />
              {e.label && (
                <text x={mx} y={forward ? 14 : height - 12} textAnchor="middle" fontSize={10} fill={forward ? '#334155' : '#92400e'}>
                  {e.label}
                </text>
              )}
            </g>
          );
        })}
        {nodes.map((n) => {
          const p = pos.get(n.id)!;
          return (
            <g key={n.id}>
              <rect x={p.x} y={p.y} width={nodeW} height={nodeH} rx={8} fill="#f8fafc" stroke="#1d5b93" strokeWidth={1.2} />
              <text x={p.x + nodeW / 2} y={p.y + nodeH / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={600} fill="#0f172a">
                {n.label.length > 18 ? `${n.label.slice(0, 17)}…` : n.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Full-canvas tabbed Business Analyst (BA) workspace scoped to one `req:*` node.
 * Every tab owns the entire center pane — no textareas permanently stacked above
 * Decision Table, Process Flow, Wireframe, or RTM.
 */
export function BaWorkbench({
  req,
  acceptanceCriteria,
  businessRules,
  canMutate,
  onChangeAcceptanceCriteria,
  onChangeBusinessRules,
  onSaveDecisionTable,
  onSaveProcessFlow,
}: {
  req: RequirementItem;
  acceptanceCriteria: string[];
  businessRules: string[];
  canMutate: boolean;
  onChangeAcceptanceCriteria: (next: string[]) => void;
  onChangeBusinessRules: (next: string[]) => void;
  onSaveDecisionTable: (table: DecisionTableSpec) => void;
  onSaveProcessFlow: (source: string) => void;
}) {
  const [tab, setTab] = useState<BaSubTab>('spec');
  const [table, setTable] = useState<DecisionTableSpec>(() =>
    readTable(req.data.decisionTable, req.data.title)
  );
  const [testInputs, setTestInputs] = useState<Record<string, string>>({
    priority: req.data.priority || 'p0',
    hasTests: req.data.qaPassed ? 'true' : 'false',
  });
  const [flowSource, setFlowSource] = useState<string>(
    () => req.data.processFlow ?? PROCESS_PRESETS['as-is-to-be']!.source
  );

  const earsItems = useMemo(() => lintEarsCriteria(acceptanceCriteria), [acceptanceCriteria]);
  const evalResult = useMemo(() => evaluateDecisionTable(table, testInputs), [table, testInputs]);
  const hasWireframe = useMemo(() => {
    try {
      const raw = localStorage.getItem(`haha.draw.${req.id}:wireframe`);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as { elements?: unknown[] };
      return Array.isArray(parsed.elements) && parsed.elements.length > 0;
    } catch {
      return false;
    }
  }, [req.id, tab]);

  const rtm = useMemo(
    () =>
      buildRequirementRtm(
        { ...req.data, acceptanceCriteria, businessRules },
        {
          decisionTable: (req.data.decisionTable as DecisionTableSpec | undefined) ?? table,
          processFlow: req.data.processFlow ?? flowSource,
          hasWireframe,
        }
      ),
    [req.data, acceptanceCriteria, businessRules, table, flowSource, hasWireframe]
  );

  const updateCell = (rowIndex: number, kind: 'inputs' | 'outputs', col: string, value: string) => {
    setTable((prev) => {
      const rules = prev.rules.map((r, idx) =>
        idx === rowIndex ? { ...r, [kind]: { ...r[kind], [col]: value } } : r
      );
      return { ...prev, rules };
    });
  };

  const addRuleRow = () => {
    setTable((prev) => ({
      ...prev,
      rules: [
        ...prev.rules,
        {
          id: `r${prev.rules.length + 1}`,
          inputs: Object.fromEntries(prev.inputColumns.map((c) => [c, '*'])),
          outputs: Object.fromEntries(prev.outputColumns.map((c) => [c, ''])),
        },
      ],
    }));
  };

  const removeRuleRow = (rowIndex: number) => {
    setTable((prev) => ({ ...prev, rules: prev.rules.filter((_, i) => i !== rowIndex) }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      {/* Clean underline tab bar */}
      <div style={{ display: 'flex', gap: '0.15rem', borderBottom: '1px solid rgba(15, 23, 42, 0.08)', marginBottom: '0.75rem', overflowX: 'auto', flexShrink: 0 }}>
        <button type="button" style={{ ...tabBtn(tab === 'spec'), fontSize: '0.77rem', padding: '0.4rem 0.5rem', whiteSpace: 'nowrap' }} onClick={() => setTab('spec')}>
          Spec {earsItems.length > 0 ? `(${earsItems.filter((i) => i.ok).length}/${earsItems.length})` : ''}
        </button>
        <button type="button" style={{ ...tabBtn(tab === 'decision'), fontSize: '0.77rem', padding: '0.4rem 0.5rem', whiteSpace: 'nowrap' }} onClick={() => setTab('decision')}>
          Decisions ({table.rules.length})
        </button>
        <button type="button" style={{ ...tabBtn(tab === 'process'), fontSize: '0.77rem', padding: '0.4rem 0.5rem', whiteSpace: 'nowrap' }} onClick={() => setTab('process')}>
          Flow
        </button>
        <button type="button" style={{ ...tabBtn(tab === 'wireframe'), fontSize: '0.77rem', padding: '0.4rem 0.5rem', whiteSpace: 'nowrap' }} onClick={() => setTab('wireframe')}>
          Wireframe
        </button>
        <button type="button" style={{ ...tabBtn(tab === 'rtm'), fontSize: '0.77rem', padding: '0.4rem 0.5rem', whiteSpace: 'nowrap' }} onClick={() => setTab('rtm')}>
          RTM ({rtm.pct}%)
        </button>
      </div>

      {/* Tab body — owns entire center canvas */}
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {tab === 'spec' && (
          <>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              <span className="ui-muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                Acceptance Criteria <span style={{ fontWeight: 400 }}>(one per line — EARS lint runs live below)</span>
              </span>
              <textarea
                rows={4}
                disabled={!canMutate}
                placeholder={'WHEN a user exports offline, THE system SHALL emit a SHA-256 receipt.\nIF required fields are empty THEN THE system SHALL block advancing.'}
                value={toLines(acceptanceCriteria)}
                onChange={(e) => onChangeAcceptanceCriteria(fromLines(e.target.value))}
                style={fieldBox}
              />
            </label>

            {earsItems.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                {earsItems.map((item) => (
                  <div
                    key={item.index}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      flexWrap: 'wrap',
                      padding: '0.35rem 0.55rem',
                      borderRadius: '6px',
                      background: item.ok ? 'rgba(21,128,61,0.06)' : 'rgba(180,83,9,0.06)',
                      fontSize: '0.75rem',
                    }}
                  >
                    <Pill tone={item.ok ? 'success' : 'warning'}>{item.ok ? item.pattern : 'needs EARS'}</Pill>
                    <span className="ui-muted">{item.hint}</span>
                  </div>
                ))}
              </div>
            )}

            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              <span className="ui-muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                Business Rules &amp; Edge Cases <span style={{ fontWeight: 400 }}>(one per line)</span>
              </span>
              <textarea
                rows={4}
                disabled={!canMutate}
                placeholder={'Receipts must be reproducible without network access.\nDuplicate exports keep deterministic hashes.'}
                value={toLines(businessRules)}
                onChange={(e) => onChangeBusinessRules(fromLines(e.target.value))}
                style={fieldBox}
              />
            </label>
          </>
        )}

        {tab === 'decision' && (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', fontSize: '0.78rem', padding: '0.5rem 0.7rem', borderRadius: '8px', background: 'rgba(15, 23, 42, 0.03)' }}>
              <span className="ui-muted" style={{ fontWeight: 600 }}>Simulate</span>
              {table.inputColumns.map((col) => (
                <label key={col} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <span className="ui-muted">{col}</span>
                  <input
                    type="text"
                    value={testInputs[col] ?? ''}
                    onChange={(e) => setTestInputs((prev) => ({ ...prev, [col]: e.target.value }))}
                    style={{ ...cellInput, width: '92px' }}
                  />
                </label>
              ))}
              <span style={{ flex: 1 }} />
              {evalResult.matchedRuleId ? (
                <Pill tone="success">
                  {evalResult.matchedRuleId} → {Object.entries(evalResult.outputs).map(([k, v]) => `${k}=${v}`).join(', ')}
                </Pill>
              ) : (
                <Pill tone="warning">No match</Pill>
              )}
            </div>

            <div style={{ overflowX: 'auto', border: '1px solid rgba(15,23,42,0.08)', borderRadius: '8px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', background: 'var(--bg-elevated, #ffffff)' }}>
                <thead>
                  <tr style={{ background: 'rgba(15,23,42,0.035)', textAlign: 'left' }}>
                    <th style={{ padding: '7px 8px', whiteSpace: 'nowrap' }}>Rule</th>
                    {table.inputColumns.map((c) => (
                      <th key={`in-${c}`} style={{ padding: '7px 8px' }}>IF {c}</th>
                    ))}
                    {table.outputColumns.map((c) => (
                      <th key={`out-${c}`} style={{ padding: '7px 8px' }}>THEN {c}</th>
                    ))}
                    <th style={{ padding: '7px 8px', width: '36px' }} />
                  </tr>
                </thead>
                <tbody>
                  {table.rules.map((row, idx) => {
                    const matched = evalResult.matchedRuleId === row.id;
                    return (
                      <tr
                        key={row.id}
                        style={{
                          borderTop: '1px solid rgba(15,23,42,0.07)',
                          background: matched ? 'rgba(21, 128, 61, 0.08)' : 'transparent',
                        }}
                      >
                        <td style={{ padding: '5px 8px', fontWeight: matched ? 700 : 500, whiteSpace: 'nowrap' }}>
                          {matched ? `▶ ${row.id}` : row.id}
                        </td>
                        {table.inputColumns.map((c) => (
                          <td key={`${row.id}-in-${c}`} style={{ padding: '5px 6px' }}>
                            <input
                              type="text"
                              disabled={!canMutate}
                              value={row.inputs[c] ?? ''}
                              onChange={(e) => updateCell(idx, 'inputs', c, e.target.value)}
                              style={cellInput}
                            />
                          </td>
                        ))}
                        {table.outputColumns.map((c) => (
                          <td key={`${row.id}-out-${c}`} style={{ padding: '5px 6px' }}>
                            <input
                              type="text"
                              disabled={!canMutate}
                              value={row.outputs[c] ?? ''}
                              onChange={(e) => updateCell(idx, 'outputs', c, e.target.value)}
                              style={cellInput}
                            />
                          </td>
                        ))}
                        <td style={{ padding: '5px 6px', textAlign: 'right' }}>
                          {canMutate && (
                            <button
                              type="button"
                              onClick={() => removeRuleRow(idx)}
                              title="Remove rule"
                              style={{ border: 'none', background: 'transparent', cursor: 'pointer', opacity: 0.6 }}
                            >
                              ×
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <Button disabled={!canMutate} onClick={addRuleRow}>+ Add Rule</Button>
              <Button variant="primary" disabled={!canMutate} onClick={() => onSaveDecisionTable(table)}>
                Save Table
              </Button>
            </div>
          </>
        )}

        {tab === 'process' && (
          <>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="ui-muted" style={{ fontSize: '0.76rem' }}>Templates</span>
              {Object.entries(PROCESS_PRESETS).map(([key, preset]) => (
                <Button key={key} onClick={() => setFlowSource(preset.source)}>
                  {preset.label}
                </Button>
              ))}
              <span style={{ flex: 1 }} />
              <Button variant="primary" disabled={!canMutate} onClick={() => onSaveProcessFlow(flowSource)}>
                Save Diagram
              </Button>
            </div>
            <SimpleFlowSvg source={flowSource} />
            <textarea
              rows={7}
              disabled={!canMutate}
              value={flowSource}
              onChange={(e) => setFlowSource(e.target.value)}
              style={{ ...fieldBox, fontFamily: 'ui-monospace, SFMono-Regular, monospace', fontSize: '0.78rem' }}
            />
          </>
        )}

        {tab === 'wireframe' && (
          <div style={{ flex: 1, minHeight: '420px', borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(15,23,42,0.1)', background: '#fff' }}>
            <DrawView artifactId={`${req.id}:wireframe`} theme="light" />
          </div>
        )}

        {tab === 'rtm' && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.84rem' }}>
              <strong>Traceability Coverage: {rtm.covered}/{rtm.total} ({rtm.pct}%)</strong>
              {rtm.gaps.length > 0 && <Pill tone="warning">{rtm.gaps.length} gap(s)</Pill>}
            </div>
            <div style={{ height: '7px', borderRadius: '999px', background: 'rgba(15,23,42,0.08)', overflow: 'hidden', flexShrink: 0 }}>
              <div style={{ height: '100%', width: `${rtm.pct}%`, background: rtm.pct >= 75 ? '#15803d' : '#1d5b93' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.5rem' }}>
              {rtm.rows.map((row) => (
                <div
                  key={`${row.stage}-${row.label}`}
                  style={{
                    padding: '0.6rem 0.75rem',
                    borderRadius: '8px',
                    background: 'var(--bg-elevated, #ffffff)',
                    border: `1px solid ${row.status === 'complete' ? 'rgba(21,128,61,0.3)' : 'rgba(180,83,9,0.28)'}`,
                    fontSize: '0.79rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 600 }}>
                    <span>{row.stage} · {row.label}</span>
                    <span>{row.status === 'complete' ? '✓' : '○'}</span>
                  </div>
                  <div className="ui-muted" style={{ fontSize: '0.73rem', marginTop: '3px' }}>{row.detail}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
