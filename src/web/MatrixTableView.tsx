import { useMemo, useState } from 'react';
import { qcaSetsRuntime } from '../cartridges/qca-sets/index.js';
import { isGraphDoc, isTableDoc, type AnyHahaDoc } from '../core/payloads.js';
import { Button, Card, Pill, SectionHeading } from './components/ui.js';

const DSM_NODE_CAP = 48;

export function MatrixTableView({
  doc,
  qcaEnabled,
  selectedIds,
  onSelect,
  onToggleTableCell,
}: {
  doc: AnyHahaDoc;
  qcaEnabled: boolean;
  selectedIds: string[];
  onSelect: (ids: string[], type: 'row' | 'node' | 'edge') => void;
  onToggleTableCell?: (rowId: string, colKey: string, nextValue: number) => void;
}) {
  const [threshold, setThreshold] = useState(0.8);
  const [graphMode, setGraphMode] = useState<'edges' | 'dsm'>('edges');
  const [dsmFilter, setDsmFilter] = useState('');
  const [dsmRollup, setDsmRollup] = useState(false);
  const [dsmPage, setDsmPage] = useState(0);
  const [dsmPageSize, setDsmPageSize] = useState<24 | 48>(DSM_NODE_CAP);
  const [hoverCell, setHoverCell] = useState<{ r: string; c: string } | null>(null);

  const qcaResult = useMemo(() => {
    if (!qcaEnabled || !isTableDoc(doc)) return null;
    try {
      return qcaSetsRuntime.evaluate(doc, { threshold });
    } catch {
      return null;
    }
  }, [doc, qcaEnabled, threshold]);

  if (isTableDoc(doc)) {
    const canToggleSet = Boolean(onToggleTableCell);
    return (
      <div className="haha-table-wrap">
        <Card>
          <SectionHeading aside={<Pill tone="accent">{doc.envelope.id}</Pill>}>
            Table / Relation ({doc.payload.rows.length} rows)
          </SectionHeading>
          {canToggleSet && (
            <div className="ui-muted" style={{ marginBottom: '0.5rem' }}>
              Click any binary set cell (<code>0</code> / <code>1</code>) to toggle live and recompute csQCA with an atomic receipt. Missing cells stay <code>?</code> and are excluded (never coerced to <code>0</code>).
            </div>
          )}
          <div style={{ overflow: 'auto' }}>
            <table className="haha-table">
              <thead>
                <tr>
                  <th>ID</th>
                  {doc.payload.columns.map((c) => (
                    <th key={c.key}>
                      {c.label} {c.role ? <Pill>{c.role}</Pill> : null}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {doc.payload.rows.map((r) => {
                  const rowConflicts = (r.meta?.conflicts ?? {}) as Record<
                    string,
                    Array<{ sourceId: string; value: unknown; note?: string }>
                  >;
                  return (
                    <tr
                      key={r.id}
                      className={selectedIds.includes(r.id) ? 'selected' : ''}
                      style={{ cursor: 'pointer' }}
                      onClick={() => onSelect([r.id], 'row')}
                    >
                      <td>
                        <code>{r.id}</code>
                      </td>
                      {doc.payload.columns.map((c) => {
                        const raw = r.cells[c.key];
                        const conflicts = rowConflicts[c.key];
                        const isMissing =
                          raw === null ||
                          raw === undefined ||
                          (typeof raw === 'string' && ['', 'unknown', 'na', 'n/a', '?'].includes(raw.trim().toLowerCase()));
                        const conflictBadge =
                          Array.isArray(conflicts) && conflicts.length >= 2 ? (
                            <span
                              title={conflicts.map((cf) => `${cf.sourceId}: ${String(cf.value)}${cf.note ? ` (${cf.note})` : ''}`).join(' ≠ ')}
                              style={{ marginLeft: '0.35rem' }}
                            >
                              <Pill tone="warning">
                                ≠ {conflicts.map((cf) => `${cf.sourceId}:${String(cf.value)}`).join(' | ')}
                              </Pill>
                            </span>
                          ) : null;

                        if (isMissing) {
                          return (
                            <td key={c.key} title="Missing / unknown value (excluded from csQCA, never coerced to 0)">
                              <Pill tone="warning">?</Pill>
                              {conflictBadge}
                            </td>
                          );
                        }
                        const isBinary =
                          (c.type === 'set' || c.role === 'condition' || c.role === 'outcome') &&
                          (raw === 0 || raw === 1 || raw === '0' || raw === '1');
                        if (isBinary && onToggleTableCell) {
                          const num = Number(raw);
                          return (
                            <td key={c.key}>
                              <button
                                type="button"
                                className={`qca-cell-btn${num === 1 ? ' is-on' : ''}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleTableCell(r.id, c.key, num === 1 ? 0 : 1);
                                }}
                                title={`Toggle ${r.id}.${c.key} from ${num} to ${num === 1 ? 0 : 1}`}
                                aria-label={`Toggle ${r.id} ${c.key} to ${num === 1 ? 0 : 1}`}
                              >
                                {num}
                              </button>
                              {conflictBadge}
                            </td>
                          );
                        }
                        return (
                          <td key={c.key}>
                            {String(raw ?? '')}
                            {conflictBadge}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {qcaResult && (
          <Card>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <div>
                <SectionHeading>Runnable csQCA Output (<code>qca-sets</code>)</SectionHeading>
                <div className="ui-muted">
                  Minimal formula: <strong style={{ color: 'var(--text)' }}>{qcaResult.output.solutionFormula}</strong> · consistency {qcaResult.output.solutionConsistency} · coverage {qcaResult.output.solutionCoverage} · {qcaResult.output.caseCount}/{qcaResult.output.totalInputRows} cases · {qcaResult.elapsedMs} ms
                </div>
                {qcaResult.output.excludedCaseIds.length > 0 && (
                  <div style={{ marginTop: '0.35rem' }}>
                    <Pill tone="warning">
                      Excluded {qcaResult.output.excludedCaseIds.length} incomplete row(s): {qcaResult.output.excludedCaseIds.join(', ')}
                    </Pill>
                  </div>
                )}
              </div>
              <label className="ui-muted" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                Threshold: {threshold.toFixed(2)}
                <input
                  type="range"
                  min={0.5}
                  max={1}
                  step={0.05}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                />
              </label>
            </div>
            <table className="haha-table" style={{ marginBottom: '0.85rem' }}>
              <thead>
                <tr>
                  <th>Pattern</th>
                  <th>Cases (n)</th>
                  <th>Consistency</th>
                  <th>Class</th>
                </tr>
              </thead>
              <tbody>
                {qcaResult.output.truthTable.map((tr) => (
                  <tr key={tr.pattern}>
                    <td>
                      <code>{tr.pattern}</code>
                    </td>
                    <td>
                      {tr.caseIds.join(', ')} ({tr.n})
                    </td>
                    <td>{tr.consistency}</td>
                    <td>
                      <Pill tone={tr.classification === 'positive' ? 'success' : tr.classification === 'contradictory' ? 'warning' : 'neutral'}>
                        {tr.classification}
                      </Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <SectionHeading>Necessity Stats</SectionHeading>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              {qcaResult.output.necessity.map((n) => (
                <Pill key={n.term}>
                  {n.term}: cons {n.consistency} · cov {n.coverage}
                </Pill>
              ))}
            </div>
          </Card>
        )}
      </div>
    );
  }

  if (isGraphDoc(doc)) {
    const q = dsmFilter.trim().toLowerCase();
    const byId = new Map(doc.payload.nodes.map((n) => [n.id, n]));
    const sourceNodes = dsmRollup
      ? (() => {
          const roots = new Map<string, (typeof doc.payload.nodes)[number]>();
          for (const n of doc.payload.nodes) {
            const targetId = n.parentId && byId.has(n.parentId) ? n.parentId : n.id;
            const targetNode = byId.get(targetId) ?? n;
            roots.set(targetNode.id, targetNode);
          }
          return [...roots.values()];
        })()
      : doc.payload.nodes;
    const sourceEdges = dsmRollup
      ? doc.payload.edges.map((e) => {
          const fn = byId.get(e.from);
          const tn = byId.get(e.to);
          return {
            ...e,
            from: fn?.parentId && byId.has(fn.parentId) ? fn.parentId : e.from,
            to: tn?.parentId && byId.has(tn.parentId) ? tn.parentId : e.to,
          };
        })
      : doc.payload.edges;

    const matchedNodes = sourceNodes.filter(
      (n) => !q || n.id.toLowerCase().includes(q) || n.label.toLowerCase().includes(q)
    );
    const totalPages = Math.max(1, Math.ceil(matchedNodes.length / dsmPageSize));
    const safePage = Math.min(dsmPage, totalPages - 1);
    const dsmNodes = matchedNodes.slice(safePage * dsmPageSize, (safePage + 1) * dsmPageSize);
    const truncated = matchedNodes.length > dsmPageSize;
    const dsmIds = new Set(dsmNodes.map((n) => n.id));
    const cellMap = new Map<string, typeof doc.payload.edges>();
    for (const e of sourceEdges) {
      if (!dsmIds.has(e.from) || !dsmIds.has(e.to)) continue;
      const key = `${e.from}\0${e.to}`;
      const list = cellMap.get(key) ?? [];
      list.push(e);
      cellMap.set(key, list);
    }

    return (
      <div className="haha-table-wrap">
        <Card>
          <SectionHeading
            aside={
              <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                <Button active={graphMode === 'edges'} onClick={() => setGraphMode('edges')}>
                  Edge List
                </Button>
                <Button active={graphMode === 'dsm'} onClick={() => setGraphMode('dsm')}>
                  DSM Matrix
                </Button>
              </div>
            }
          >
            {graphMode === 'dsm'
              ? `DSM Matrix (${dsmNodes.length}×${dsmNodes.length} of ${sourceNodes.length}${dsmRollup ? ' rolled-up' : ''} nodes)`
              : `Edges Table (${doc.payload.edges.length} edges across ${doc.payload.nodes.length} nodes)`}
          </SectionHeading>

          {graphMode === 'edges' ? (
            <>
              <div className="ui-muted" style={{ marginBottom: '0.6rem' }}>
                Scales cleanly beyond React Flow&apos;s DOM ceiling (~300 nodes).
              </div>
              <table className="haha-table">
                <thead>
                  <tr>
                    <th>Edge ID</th>
                    <th>From</th>
                    <th>To</th>
                    <th>Label / Kind</th>
                  </tr>
                </thead>
                <tbody>
                  {doc.payload.edges.map((e) => (
                    <tr
                      key={e.id}
                      className={selectedIds.includes(e.id) ? 'selected' : ''}
                      style={{ cursor: 'pointer' }}
                      onClick={() => onSelect([e.id], 'edge')}
                    >
                      <td><code>{e.id}</code></td>
                      <td>{e.from}</td>
                      <td>{e.to}</td>
                      <td>{e.label ?? e.semantic ?? e.kind ?? ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center', marginBottom: '0.65rem' }}>
                <input
                  className="ui-input"
                  style={{ maxWidth: '240px' }}
                  value={dsmFilter}
                  onChange={(e) => {
                    setDsmFilter(e.target.value);
                    setDsmPage(0);
                  }}
                  placeholder="Filter nodes in DSM…"
                  aria-label="Filter DSM nodes"
                />
                <Button
                  active={dsmRollup}
                  onClick={() => {
                    setDsmRollup((v) => !v);
                    setDsmPage(0);
                  }}
                >
                  {dsmRollup ? 'Rolled up by parentId' : 'Roll up by parentId'}
                </Button>
                <label className="ui-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  Page size
                  <select
                    className="ui-select"
                    value={dsmPageSize}
                    onChange={(e) => {
                      setDsmPageSize(Number(e.target.value) === 24 ? 24 : 48);
                      setDsmPage(0);
                    }}
                  >
                    <option value={24}>24</option>
                    <option value={48}>48</option>
                  </select>
                </label>
                {truncated && (
                  <div style={{ display: 'inline-flex', gap: '0.3rem', alignItems: 'center' }}>
                    <Button disabled={safePage <= 0} onClick={() => setDsmPage((p) => Math.max(0, p - 1))}>
                      Prev
                    </Button>
                    <span className="ui-muted">
                      Page {safePage + 1}/{totalPages}
                    </span>
                    <Button disabled={safePage >= totalPages - 1} onClick={() => setDsmPage((p) => Math.min(totalPages - 1, p + 1))}>
                      Next
                    </Button>
                  </div>
                )}
                <span className="ui-muted">
                  Rows = source (<code>from</code>) · Cols = target (<code>to</code>) · click a marked cell to select its edge(s).
                </span>
              </div>
              <div className="dsm-wrap">
                <table className="dsm-table" role="grid" aria-label="Design Structure Matrix">
                  <thead>
                    <tr>
                      <th className="dsm-corner">from \ to</th>
                      {dsmNodes.map((col, idx) => (
                        <th
                          key={col.id}
                          className={hoverCell?.c === col.id ? 'is-cross' : ''}
                          title={`${col.label} (${col.id})`}
                        >
                          <span className="dsm-col-head">{idx + 1}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {dsmNodes.map((row, rIdx) => (
                      <tr key={row.id}>
                        <th
                          className={`dsm-row-head${hoverCell?.r === row.id ? ' is-cross' : ''}`}
                          onClick={() => onSelect([row.id], 'node')}
                          title={`${row.label} (${row.id})`}
                        >
                          <span className="ui-muted" style={{ marginRight: '0.3rem' }}>{rIdx + 1}.</span>
                          {row.label}
                        </th>
                        {dsmNodes.map((col) => {
                          const isDiag = row.id === col.id;
                          const edges = cellMap.get(`${row.id}\0${col.id}`) ?? [];
                          const isCross = hoverCell?.r === row.id || hoverCell?.c === col.id;
                          const isSel = edges.some((e) => selectedIds.includes(e.id));
                          return (
                            <td
                              key={col.id}
                              className={[
                                'dsm-cell',
                                isDiag ? 'is-diag' : '',
                                edges.length > 0 ? 'is-filled' : '',
                                isCross ? 'is-cross' : '',
                                isSel ? 'is-selected' : '',
                              ]
                                .filter(Boolean)
                                .join(' ')}
                              onMouseEnter={() => setHoverCell({ r: row.id, c: col.id })}
                              onMouseLeave={() => setHoverCell(null)}
                              onClick={() => {
                                if (edges.length > 0) onSelect(edges.map((e) => e.id), 'edge');
                                else onSelect([row.id, col.id], 'node');
                              }}
                              title={
                                edges.length > 0
                                  ? `${row.label} → ${col.label}: ${edges.map((e) => e.label ?? e.semantic ?? e.id).join(', ')}`
                                  : isDiag
                                    ? row.label
                                    : `${row.label} → ${col.label} (no edge)`
                              }
                            >
                              {isDiag ? '·' : edges.length > 0 ? edges.length : ''}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Card>
      </div>
    );
  }

  if (doc.payload.kind === 'field') {
    const field = doc.payload;
    return (
      <div className="haha-table-wrap">
        <Card>
          <SectionHeading>Field Entities ({field.entities.length})</SectionHeading>
          <table className="haha-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Label</th>
                <th>Phase (rad)</th>
                <th>ω</th>
              </tr>
            </thead>
            <tbody>
              {field.entities.map((e) => (
                <tr key={e.id}>
                  <td><code>{e.id}</code></td>
                  <td>{e.label ?? e.id}</td>
                  <td>{Number(e.phase ?? 0).toFixed(4)}</td>
                  <td>{Number(e.omega ?? 0).toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    );
  }

  return null;
}
