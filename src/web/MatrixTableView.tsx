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
              Click any binary set cell (<code>0</code> / <code>1</code>) to toggle live and recompute csQCA with an atomic receipt.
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
                {doc.payload.rows.map((r) => (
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
                          </td>
                        );
                      }
                      return <td key={c.key}>{String(raw ?? '')}</td>;
                    })}
                  </tr>
                ))}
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
                  Minimal formula: <strong style={{ color: 'var(--text)' }}>{qcaResult.output.solutionFormula}</strong> · consistency {qcaResult.output.solutionConsistency} · coverage {qcaResult.output.solutionCoverage} · {qcaResult.elapsedMs} ms
                </div>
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
    const matchedNodes = doc.payload.nodes.filter(
      (n) => !q || n.id.toLowerCase().includes(q) || n.label.toLowerCase().includes(q)
    );
    const dsmNodes = matchedNodes.slice(0, DSM_NODE_CAP);
    const truncated = matchedNodes.length > DSM_NODE_CAP;
    const dsmIds = new Set(dsmNodes.map((n) => n.id));
    const cellMap = new Map<string, typeof doc.payload.edges>();
    for (const e of doc.payload.edges) {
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
              ? `DSM Matrix (${dsmNodes.length}×${dsmNodes.length} of ${doc.payload.nodes.length} nodes)`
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
                  style={{ maxWidth: '280px' }}
                  value={dsmFilter}
                  onChange={(e) => setDsmFilter(e.target.value)}
                  placeholder="Filter nodes in DSM…"
                  aria-label="Filter DSM nodes"
                />
                <span className="ui-muted">
                  Rows = source (<code>from</code>) · Cols = target (<code>to</code>) · click a marked cell to select its edge(s).
                  {truncated ? ` Showing first ${DSM_NODE_CAP} of ${matchedNodes.length} matches.` : ''}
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
