import { useMemo, useState } from 'react';
import {
  buildWorkbenchLatticeDoc,
  projectLatticeSlice,
  queryLatticeImpact,
  rollupByDirectory,
  type LatticeLayer,
  type LatticeRole,
  type WorkbenchJsonInput,
} from '../cartridges/placid-sdlc/index.js';
import type { PatchOp } from '../core/patch.js';
import { isGraphDoc, type AnyHahaDoc, type GraphPayload } from '../core/payloads.js';
import { RoleCyclePanel } from './components/RoleCyclePanel.js';
import type { ActiveStageView } from './components/TopBar.js';
import { Button, Pill, Select } from './components/ui.js';
import workbenchJsonRaw from './generated/workbench.json' with { type: 'json' };

type LatticeLayoutMode = 'cycle' | 'planes' | 'rollup' | 'impact';
type LatticeDataSource = 'active' | 'self-dogfood' | 'live-placid';

interface LivePlacidResponse {
  availableFiles?: string[];
  activeFile?: string | null;
  doc?: AnyHahaDoc | null;
  provenance?: Record<string, unknown> | null;
  hints?: string[];
  error?: string;
}

const ALL_ROLES: LatticeRole[] = ['product', 'architect', 'dev', 'qa', 'ops', 'agent'];
const ALL_LAYERS: LatticeLayer[] = ['intent', 'spec', 'work', 'arch', 'code', 'verify'];

const LAYER_LABELS: Record<LatticeLayer, string> = {
  intent: 'Intent',
  spec: 'Spec / Rules',
  work: 'Work / WBS',
  arch: 'Architecture',
  code: 'Code / Runtime',
  verify: 'Verify / Tests',
};

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

function shortNodeLabel(id: string, label?: string): string {
  const trimmed = label?.trim();
  if (trimmed) return trimmed;
  if (id.startsWith('sym:')) {
    return id.slice(4).split('/').slice(-2).join('/') || id;
  }
  return id;
}

const segGroupStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '2px',
  padding: '3px',
  borderRadius: '8px',
  background: 'rgba(15, 23, 42, 0.05)',
  border: '1px solid rgba(15, 23, 42, 0.08)',
};

const segBtnBase: React.CSSProperties = {
  border: 'none',
  background: 'transparent',
  padding: '5px 11px',
  borderRadius: '6px',
  fontSize: '0.8rem',
  fontWeight: 500,
  cursor: 'pointer',
  color: 'inherit',
  opacity: 0.72,
  transition: 'all 120ms ease',
};

const segBtnActive: React.CSSProperties = {
  ...segBtnBase,
  background: 'var(--bg-elevated, #ffffff)',
  opacity: 1,
  fontWeight: 600,
  boxShadow: '0 1px 2px rgba(15, 23, 42, 0.08), 0 0 0 1px rgba(15, 23, 42, 0.06)',
};

const chipStyle = (active: boolean): React.CSSProperties => ({
  border: active ? '1px solid var(--accent, #1d5b93)' : '1px solid rgba(15, 23, 42, 0.12)',
  background: active ? 'rgba(29, 91, 147, 0.1)' : 'transparent',
  color: active ? 'var(--accent, #1d5b93)' : 'inherit',
  borderRadius: '999px',
  padding: '3px 9px',
  fontSize: '0.74rem',
  fontWeight: active ? 600 : 500,
  cursor: 'pointer',
  lineHeight: 1.4,
});

const surfaceStyle: React.CSSProperties = {
  background: 'var(--bg-elevated, #ffffff)',
  border: '1px solid rgba(15, 23, 42, 0.09)',
  borderRadius: '10px',
  padding: '0.85rem 1rem',
  boxShadow: '0 1px 2px rgba(15, 23, 42, 0.03)',
};

/**
 * First-class Placid (SDLC) Lattice stage view inside HAHA Workbench.
 * Calm, single-toolbar layout pivoting across Role Cycle, Lattice Planes,
 * Directory Rollup, and Impact Focus over one canonical graph.
 */
export function PlacidLatticeView({
  doc,
  selectedIds,
  onSelect,
  onChangeView,
  onLoadDoc,
  onApplyOps,
}: {
  doc: AnyHahaDoc;
  selectedIds: string[];
  onSelect: (ids: string[], type: 'node' | 'edge' | 'row' | 'entity') => void;
  onChangeView: (view: ActiveStageView) => void;
  onLoadDoc?: (nextDoc: AnyHahaDoc, label?: string) => void;
  onApplyOps?: (ops: PatchOp[], note: string) => void;
}) {
  const [source, setSource] = useState<LatticeDataSource>(() =>
    isGraphDoc(doc) && doc.payload.nodes.length > 0 ? 'active' : 'self-dogfood'
  );
  const [mode, setMode] = useState<LatticeLayoutMode>('cycle');
  const [roles, setRoles] = useState<LatticeRole[]>([]);
  const [layers, setLayers] = useState<LatticeLayer[]>([]);
  const [tools, setTools] = useState<string[]>([]);
  const [groupPrefix, setGroupPrefix] = useState<string>('');
  const [depth, setDepth] = useState<number>(2);
  const [liveDoc, setLiveDoc] = useState<AnyHahaDoc | null>(null);
  const [liveFile, setLiveFile] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [loadingLive, setLoadingLive] = useState(false);

  const selfDogfoodDoc = useMemo(
    () =>
      buildWorkbenchLatticeDoc(workbenchJsonRaw as unknown as WorkbenchJsonInput, {
        id: 'haha-workbench-lattice',
        title: 'HAHA Workbench Self-Lattice (Dogfood)',
      }),
    []
  );

  const handleLoadLivePlacid = async () => {
    setLoadingLive(true);
    setLiveStatus(null);
    try {
      const res = await fetch('/api/haha/placid?path=../placid');
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        setLiveStatus('Live API requires "pnpm run dev" or "pnpm run preview".');
        return;
      }
      const data = (await res.json()) as LivePlacidResponse;
      if (!res.ok) {
        setLiveStatus(data.error || `HTTP ${res.status}`);
        return;
      }
      if (!data.doc) {
        setLiveStatus(data.hints?.join(' ') || 'No extracted snapshots found in ../placid/.tmp/graph-output.');
        return;
      }
      setLiveDoc(data.doc);
      setLiveFile(data.activeFile ?? null);
      setSource('live-placid');
      setLiveStatus(`${data.activeFile ?? 'snapshot'}${data.provenance ? ' · provenance verified' : ''}`);
    } catch (err) {
      setLiveStatus(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingLive(false);
    }
  };

  const handleSourceChange = (next: LatticeDataSource) => {
    if (next === 'live-placid' && !liveDoc) {
      void handleLoadLivePlacid();
      return;
    }
    setSource(next);
  };

  const effectiveDoc: AnyHahaDoc | null =
    source === 'self-dogfood'
      ? selfDogfoodDoc
      : source === 'live-placid'
        ? liveDoc
        : isGraphDoc(doc)
          ? doc
          : null;

  const fullGraph: GraphPayload | null =
    effectiveDoc && isGraphDoc(effectiveDoc) ? effectiveDoc.payload : null;

  const fullFacets = useMemo(
    () => (fullGraph ? projectLatticeSlice(fullGraph).facets : null),
    [fullGraph]
  );

  const slice = useMemo(() => {
    if (!fullGraph) return null;
    return projectLatticeSlice(fullGraph, {
      roles,
      layers,
      tools,
      groupPrefix: groupPrefix || undefined,
    });
  }, [fullGraph, roles, layers, tools, groupPrefix]);

  const activeToolsList = useMemo(
    () => Object.keys(fullFacets?.tools ?? {}).sort(),
    [fullFacets]
  );

  const rollupGroups = useMemo(
    () => (slice ? rollupByDirectory({ kind: 'graph', nodes: slice.nodes, edges: slice.edges }, 2) : []),
    [slice]
  );

  const focusedNodeId = useMemo(() => {
    if (!fullGraph) return '';
    const selected = selectedIds[0];
    if (selected && fullGraph.nodes.some((n) => n.id === selected)) return selected;
    return slice?.nodes[0]?.id ?? fullGraph.nodes[0]?.id ?? '';
  }, [fullGraph, selectedIds, slice]);

  const impact = useMemo(() => {
    if (!fullGraph || !focusedNodeId) return null;
    return queryLatticeImpact(fullGraph, focusedNodeId, { maxDepth: depth });
  }, [fullGraph, focusedNodeId, depth]);

  const nodesByLayer = useMemo(() => {
    const grouped: Record<LatticeLayer, NonNullable<typeof slice>['nodes']> = {
      intent: [],
      spec: [],
      work: [],
      arch: [],
      code: [],
      verify: [],
    };
    if (!slice) return grouped;
    for (const node of slice.nodes) {
      const coords = slice.coordinatesById[node.id];
      const layer = coords?.layer ?? 'code';
      grouped[layer].push(node);
    }
    return grouped;
  }, [slice]);

  const hasFilters = roles.length > 0 || layers.length > 0 || tools.length > 0 || Boolean(groupPrefix);

  const clearFilters = () => {
    setRoles([]);
    setLayers([]);
    setTools([]);
    setGroupPrefix('');
  };

  const handleLoadAsWorkspace = () => {
    if (source === 'self-dogfood') {
      onLoadDoc?.(selfDogfoodDoc, 'Loaded HAHA Workbench Self-Lattice');
      setSource('active');
    } else if (source === 'live-placid' && liveDoc) {
      onLoadDoc?.(liveDoc, `Loaded ${liveFile ?? 'Placid snapshot'}`);
      setSource('active');
    }
  };

  const canPromoteSource =
    Boolean(onLoadDoc) &&
    ((source === 'self-dogfood' && doc.envelope.id !== selfDogfoodDoc.envelope.id) ||
      (source === 'live-placid' && liveDoc !== null && doc.envelope.id !== liveDoc.envelope.id));

  return (
    <div
      className="haha-table-wrap"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: mode === 'cycle' ? '0.5rem' : '0.85rem',
        padding: mode === 'cycle' ? '0.55rem 0.85rem 0.65rem' : '0.9rem 1.1rem 1.5rem',
        overflowY: mode === 'cycle' ? 'hidden' : 'auto',
        height: '100%',
        minHeight: 0,
        maxWidth: mode === 'cycle' ? 'none' : '1400px',
        width: '100%',
        margin: '0 auto',
        boxSizing: 'border-box',
      }}
    >
      {/* Single calm top bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.65rem',
          paddingBottom: mode === 'cycle' ? '0.45rem' : '0.65rem',
          borderBottom: '1px solid rgba(15, 23, 42, 0.09)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700, letterSpacing: '-0.01em' }}>
            Placid
          </h2>
          <span style={{ opacity: 0.25 }}>|</span>
          <Select
            aria-label="Data source"
            value={source}
            onChange={(e) => handleSourceChange(e.target.value as LatticeDataSource)}
          >
            <option value="active" disabled={!isGraphDoc(doc)}>
              Active: {doc.envelope.title}
            </option>
            <option value="self-dogfood">HAHA Self-Lattice (dogfood)</option>
            <option value="live-placid">
              {loadingLive ? 'Loading ../placid…' : liveFile ? `Live: ${liveFile}` : 'Load ../placid snapshot…'}
            </option>
          </Select>
          {canPromoteSource && (
            <Button onClick={handleLoadAsWorkspace}>
              Open as Workspace
            </Button>
          )}
          {liveStatus && (source === 'live-placid' || !liveDoc) && (
            <span className="ui-muted" style={{ fontSize: '0.75rem' }}>
              {liveStatus}
            </span>
          )}
        </div>

        {/* Segmented mode switcher */}
        <div style={segGroupStyle} role="tablist" aria-label="Lattice mode">
          {(
            [
              ['cycle', 'Role Cycle'],
              ['planes', 'Planes'],
              ['rollup', 'Rollup'],
              ['impact', 'Impact'],
            ] as Array<[LatticeLayoutMode, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              style={mode === id ? segBtnActive : segBtnBase}
              onClick={() => setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Mode: Role Cycle (no duplicate bottom facet bar!) */}
      {fullGraph && mode === 'cycle' && (
        <RoleCyclePanel
          graph={fullGraph}
          selectedIds={selectedIds}
          onSelect={onSelect}
          onApplyOps={source === 'active' ? onApplyOps : undefined}
          onChangeView={onChangeView}
        />
      )}

      {/* Facet filters ONLY for Planes / Rollup / Impact */}
      {mode !== 'cycle' && fullFacets && (
        <div style={{ ...surfaceStyle, padding: '0.6rem 0.85rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
            <span className="ui-muted" style={{ fontSize: '0.72rem', fontWeight: 600, minWidth: '3.2rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Roles
            </span>
            {ALL_ROLES.map((r) => (
              <button
                key={r}
                type="button"
                style={chipStyle(roles.includes(r))}
                onClick={() => setRoles((prev) => toggleItem(prev, r))}
              >
                {r} <span style={{ opacity: 0.6 }}>{fullFacets.roles[r] ?? 0}</span>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
            <span className="ui-muted" style={{ fontSize: '0.72rem', fontWeight: 600, minWidth: '3.2rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Layers
            </span>
            {ALL_LAYERS.map((l) => (
              <button
                key={l}
                type="button"
                style={chipStyle(layers.includes(l))}
                onClick={() => setLayers((prev) => toggleItem(prev, l))}
              >
                {LAYER_LABELS[l]} <span style={{ opacity: 0.6 }}>{fullFacets.layers[l] ?? 0}</span>
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
            <span className="ui-muted" style={{ fontSize: '0.72rem', fontWeight: 600, minWidth: '3.2rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Tools
            </span>
            {activeToolsList.map((t) => (
              <button
                key={t}
                type="button"
                style={chipStyle(tools.includes(t))}
                onClick={() => setTools((prev) => toggleItem(prev, t))}
              >
                {t} <span style={{ opacity: 0.6 }}>{fullFacets.tools[t] ?? 0}</span>
              </button>
            ))}
            {groupPrefix && <Pill tone="warning">group: {groupPrefix}</Pill>}
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--accent, #1d5b93)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: '2px 6px',
                }}
              >
                Clear
              </button>
            )}
            <span style={{ flex: 1 }} />
            {slice && fullGraph && (
              <span className="ui-muted" style={{ fontSize: '0.74rem' }}>
                {slice.nodes.length}/{fullGraph.nodes.length} nodes · {slice.edges.length} edges
              </span>
            )}
          </div>
        </div>
      )}

      {/* Empty state if active doc isn't a graph */}
      {!slice && (
        <div style={surfaceStyle}>
          Active document is not a graph. Pick <strong>HAHA Self-Lattice</strong> or <strong>Load ../placid</strong> from the source menu above.
        </div>
      )}

      {/* Mode: Lattice Planes (no nested box-scrollbar traps) */}
      {slice && mode === 'planes' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '0.75rem',
            alignItems: 'start',
          }}
        >
          {ALL_LAYERS.filter((l) => nodesByLayer[l].length > 0).map((layer) => (
            <div key={layer} style={{ ...surfaceStyle, padding: '0.75rem 0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.55rem', paddingBottom: '0.4rem', borderBottom: '1px solid rgba(15, 23, 42, 0.07)' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>{LAYER_LABELS[layer]}</span>
                <span className="ui-muted" style={{ fontSize: '0.72rem', fontWeight: 600 }}>{nodesByLayer[layer].length}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                {nodesByLayer[layer].slice(0, 40).map((node) => {
                  const coords = slice.coordinatesById[node.id];
                  const isSelected = selectedIds.includes(node.id);
                  return (
                    <button
                      key={node.id}
                      type="button"
                      title={node.id}
                      onClick={() => onSelect([node.id], 'node')}
                      style={{
                        textAlign: 'left',
                        padding: '0.4rem 0.5rem',
                        borderRadius: '6px',
                        border: 'none',
                        borderLeft: isSelected ? '2px solid var(--accent, #1d5b93)' : '2px solid transparent',
                        background: isSelected ? 'rgba(29, 91, 147, 0.08)' : 'transparent',
                        cursor: 'pointer',
                        color: 'inherit',
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: '0.8rem', wordBreak: 'break-word' }}>
                        {shortNodeLabel(node.id, node.label)}
                      </div>
                      <div className="ui-muted" style={{ fontSize: '0.7rem', marginTop: '1px' }}>
                        {coords?.group} · {coords?.tool}
                      </div>
                    </button>
                  );
                })}
                {nodesByLayer[layer].length > 40 && (
                  <div className="ui-muted" style={{ fontSize: '0.72rem', padding: '0.3rem 0.5rem' }}>
                    +{nodesByLayer[layer].length - 40} more — filter above to narrow.
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Mode: Directory Rollup */}
      {slice && mode === 'rollup' && (
        <div style={surfaceStyle}>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.55rem' }}>
            Directory &amp; Package Rollup
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.35rem' }}>
            {rollupGroups.map((g) => {
              const active = groupPrefix === g.group;
              return (
                <button
                  key={g.group}
                  type="button"
                  onClick={() => {
                    setGroupPrefix((prev) => (prev === g.group ? '' : g.group));
                    setMode('planes');
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    padding: '0.45rem 0.65rem',
                    borderRadius: '7px',
                    border: active ? '1px solid var(--accent, #1d5b93)' : '1px solid rgba(15, 23, 42, 0.08)',
                    background: active ? 'rgba(29, 91, 147, 0.08)' : 'rgba(15, 23, 42, 0.02)',
                    cursor: 'pointer',
                    color: 'inherit',
                    fontSize: '0.79rem',
                  }}
                >
                  <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.group}</span>
                  <span className="ui-muted" style={{ fontSize: '0.72rem', fontWeight: 600 }}>{g.nodeCount}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Mode: Impact Focus */}
      {slice && mode === 'impact' && impact && (
        <div style={{ ...surfaceStyle, display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div className="ui-muted" style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>
                Blast Radius Center
              </div>
              <code style={{ fontSize: '0.84rem', fontWeight: 600, wordBreak: 'break-all' }}>{impact.centerId}</code>
            </div>
            <div style={segGroupStyle}>
              {[1, 2, 3, 4].map((h) => (
                <button
                  key={h}
                  type="button"
                  style={depth === h ? segBtnActive : segBtnBase}
                  onClick={() => setDepth(h)}
                >
                  {h}h
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
            <Pill tone="accent">Roles: {impact.affectedRoles.join(', ') || 'none'}</Pill>
            <Pill tone="neutral">Layers: {impact.affectedLayers.join(', ') || 'none'}</Pill>
            <Pill tone="neutral">Tools: {impact.affectedTools.join(', ') || 'none'}</Pill>
            {impact.boundaryCrossings.length > 0 && (
              <Pill tone="warning">Crossings: {impact.boundaryCrossings.join(', ')}</Pill>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.85rem' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.78rem', marginBottom: '0.35rem' }}>
                Upstream ({impact.upstream.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                {impact.upstream.length === 0 && <div className="ui-muted" style={{ fontSize: '0.78rem' }}>None within {depth} hop(s).</div>}
                {impact.upstream.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    title={u.id}
                    onClick={() => onSelect([u.id], 'node')}
                    style={{
                      textAlign: 'left',
                      padding: '0.32rem 0.45rem',
                      borderRadius: '6px',
                      border: 'none',
                      background: 'rgba(15, 23, 42, 0.03)',
                      cursor: 'pointer',
                      color: 'inherit',
                      fontSize: '0.77rem',
                      wordBreak: 'break-word',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    <span className="ui-muted">h{u.depth}</span> · {shortNodeLabel(u.id)} <span className="ui-muted">({u.coordinates.layer})</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.78rem', marginBottom: '0.35rem' }}>
                Downstream ({impact.downstream.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                {impact.downstream.length === 0 && <div className="ui-muted" style={{ fontSize: '0.78rem' }}>None within {depth} hop(s).</div>}
                {impact.downstream.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    title={d.id}
                    onClick={() => onSelect([d.id], 'node')}
                    style={{
                      textAlign: 'left',
                      padding: '0.32rem 0.45rem',
                      borderRadius: '6px',
                      border: 'none',
                      background: 'rgba(15, 23, 42, 0.03)',
                      cursor: 'pointer',
                      color: 'inherit',
                      fontSize: '0.77rem',
                      wordBreak: 'break-word',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    <span className="ui-muted">h{d.depth}</span> · {shortNodeLabel(d.id)} <span className="ui-muted">({d.coordinates.layer})</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
