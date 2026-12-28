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
import { Button, Card, Pill, SectionHeading } from './components/ui.js';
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

/**
 * First-class Placid (SDLC) Lattice stage view inside HAHA Workbench.
 * Projects the active Graph doc, HAHA Workbench's own compiled `workbench.json`,
 * or a live extracted Placid snapshot (`/api/haha/placid`) across overlapping
 * Role × Layer × Tool axes.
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
  const [mode, setMode] = useState<LatticeLayoutMode>('planes');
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
        setLiveStatus('Live API (/api/haha/placid) requires "pnpm run dev" or "pnpm run preview".');
        return;
      }
      const data = (await res.json()) as LivePlacidResponse;
      if (!res.ok) {
        setLiveStatus(data.error || `HTTP ${res.status}`);
        return;
      }
      if (!data.doc) {
        setLiveStatus(data.hints?.join(' ') || 'No extracted Placid snapshots found yet. Run "pnpm run extract" in ../placid.');
        return;
      }
      setLiveDoc(data.doc);
      setLiveFile(data.activeFile ?? null);
      setSource('live-placid');
      setLiveStatus(`Loaded ${data.activeFile ?? 'snapshot'}${data.provenance ? ' (with provenance)' : ''}.`);
    } catch (err) {
      setLiveStatus(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingLive(false);
    }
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
    const grouped: Record<LatticeLayer, typeof slice extends null ? never : NonNullable<typeof slice>['nodes']> = {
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

  const handleLoadSelfAsWorkspace = () => {
    setSource('self-dogfood');
    onLoadDoc?.(selfDogfoodDoc, 'Loaded HAHA Workbench Self-Lattice');
  };

  return (
    <div
      className="haha-table-wrap"
      style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: '0.85rem', overflowY: 'auto' }}
    >
      {/* Header & Layout Controls */}
      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <SectionHeading>Placid SDLC Lattice</SectionHeading>
            <div className="ui-muted">
              Multi-axis view over one canonical graph — pivot by Role, Layer, Tool Bridge, or directory group.
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
            <Button
              active={source === 'active'}
              disabled={!isGraphDoc(doc)}
              onClick={() => setSource('active')}
            >
              Active Doc
            </Button>
            <Button active={source === 'self-dogfood'} onClick={() => setSource('self-dogfood')}>
              HAHA Self-Lattice
            </Button>
            <Button
              active={source === 'live-placid'}
              disabled={loadingLive}
              onClick={() => void handleLoadLivePlacid()}
            >
              {loadingLive ? 'Loading…' : liveFile ? `Live: ${liveFile}` : 'Load ../placid'}
            </Button>
            {onLoadDoc && source === 'self-dogfood' && doc.envelope.id !== selfDogfoodDoc.envelope.id && (
              <Button variant="primary" onClick={handleLoadSelfAsWorkspace}>
                Open as Workspace
              </Button>
            )}
            {onLoadDoc && source === 'live-placid' && liveDoc && doc.envelope.id !== liveDoc.envelope.id && (
              <Button variant="primary" onClick={() => onLoadDoc(liveDoc, `Loaded ${liveFile ?? 'Placid snapshot'}`)}>
                Open as Workspace
              </Button>
            )}
          </div>
        </div>
        {liveStatus && (source === 'live-placid' || !liveDoc) && (
          <div className="ui-muted" style={{ marginTop: '0.45rem', fontSize: '0.78rem' }}>
            {liveStatus}
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center', marginTop: '0.65rem' }}>
          <Pill tone="accent">Layout</Pill>
          <Button active={mode === 'cycle'} onClick={() => setMode('cycle')}>
            Role Cycle
          </Button>
          <Button active={mode === 'planes'} onClick={() => setMode('planes')}>
            Lattice Planes
          </Button>
          <Button active={mode === 'rollup'} onClick={() => setMode('rollup')}>
            Directory Rollup
          </Button>
          <Button active={mode === 'impact'} onClick={() => setMode('impact')}>
            Impact Focus
          </Button>
          <span style={{ flex: 1 }} />
          <Button onClick={() => onChangeView('graph')}>Open Graph</Button>
          <Button onClick={() => onChangeView('matrix')}>Open Matrix</Button>
        </div>
      </Card>

      {/* Mode 0: Role Cycle Switcher */}
      {fullGraph && mode === 'cycle' && (
        <RoleCyclePanel
          graph={fullGraph}
          selectedIds={selectedIds}
          onSelect={onSelect}
          onApplyOps={source === 'active' ? onApplyOps : undefined}
        />
      )}

      {/* Multi-axis Facet Filter Bar */}
      {fullFacets && (
        <Card>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
              <span className="ui-muted" style={{ minWidth: '4.5rem', fontWeight: 600 }}>Roles</span>
              {ALL_ROLES.map((r) => (
                <Button
                  key={r}
                  active={roles.includes(r)}
                  onClick={() => setRoles((prev) => toggleItem(prev, r))}
                >
                  {r} ({fullFacets.roles[r] ?? 0})
                </Button>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
              <span className="ui-muted" style={{ minWidth: '4.5rem', fontWeight: 600 }}>Layers</span>
              {ALL_LAYERS.map((l) => (
                <Button
                  key={l}
                  active={layers.includes(l)}
                  onClick={() => setLayers((prev) => toggleItem(prev, l))}
                >
                  {LAYER_LABELS[l]} ({fullFacets.layers[l] ?? 0})
                </Button>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', alignItems: 'center' }}>
              <span className="ui-muted" style={{ minWidth: '4.5rem', fontWeight: 600 }}>Tools</span>
              {activeToolsList.map((t) => (
                <Button
                  key={t}
                  active={tools.includes(t)}
                  onClick={() => setTools((prev) => toggleItem(prev, t))}
                >
                  {t} ({fullFacets.tools[t] ?? 0})
                </Button>
              ))}
              {groupPrefix && (
                <Pill tone="warning">
                  group: {groupPrefix}
                </Pill>
              )}
              {hasFilters && (
                <Button onClick={clearFilters}>Clear Filters</Button>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Status summary */}
      {slice && fullGraph && (
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <Pill tone="neutral">
            Nodes: {slice.nodes.length} / {fullGraph.nodes.length}
          </Pill>
          <Pill tone="neutral">
            Edges: {slice.edges.length} / {fullGraph.edges.length}
          </Pill>
          <Pill tone="accent">
            Source: {effectiveDoc?.envelope.title ?? '—'}
          </Pill>
        </div>
      )}

      {/* Empty state if active doc isn't a graph */}
      {!slice && (
        <Card>
          Active document is not a graph. Switch to <strong>HAHA Self-Lattice</strong> above or import a Placid graph JSON.
        </Card>
      )}

      {/* Mode 1: Lattice Planes */}
      {slice && mode === 'planes' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '0.65rem',
            alignItems: 'start',
          }}
        >
          {ALL_LAYERS.filter((l) => nodesByLayer[l].length > 0).map((layer) => (
            <Card key={layer}>
              <SectionHeading
                aside={<Pill tone="neutral">{nodesByLayer[layer].length}</Pill>}
              >
                {LAYER_LABELS[layer]}
              </SectionHeading>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', maxHeight: '420px', overflowY: 'auto' }}>
                {nodesByLayer[layer].slice(0, 60).map((node) => {
                  const coords = slice.coordinatesById[node.id];
                  const isSelected = selectedIds.includes(node.id);
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => onSelect([node.id], 'node')}
                      style={{
                        textAlign: 'left',
                        padding: '0.45rem 0.55rem',
                        borderRadius: '6px',
                        border: isSelected ? '1px solid var(--accent, #2563eb)' : '1px solid var(--border, #d1d5db)',
                        background: isSelected ? 'var(--accent-soft, rgba(37,99,235,0.08))' : 'transparent',
                        cursor: 'pointer',
                        color: 'inherit',
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: '0.82rem', wordBreak: 'break-word' }}>
                        {node.label?.trim() || (node.id.startsWith('sym:') ? node.id.slice(4).split('/').pop() || node.id : node.id)}
                      </div>
                      <div className="ui-muted" style={{ fontSize: '0.72rem', marginTop: '0.15rem' }}>
                        {coords?.group} · {coords?.tool} · {coords?.roles.join(', ')}
                      </div>
                    </button>
                  );
                })}
                {nodesByLayer[layer].length > 60 && (
                  <div className="ui-muted" style={{ fontSize: '0.75rem' }}>
                    Showing first 60 of {nodesByLayer[layer].length}. Narrow filters above to inspect more.
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Mode 2: Directory Rollup */}
      {slice && mode === 'rollup' && (
        <Card>
          <SectionHeading>Directory Rollup (Click group to slice)</SectionHeading>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.45rem' }}>
            {rollupGroups.map((g) => (
              <Button
                key={g.group}
                active={groupPrefix === g.group}
                onClick={() => {
                  setGroupPrefix((prev) => (prev === g.group ? '' : g.group));
                  setMode('planes');
                }}
              >
                {g.group} ({g.nodeCount})
              </Button>
            ))}
          </div>
        </Card>
      )}

      {/* Mode 3: Multi-axis Impact Focus */}
      {slice && mode === 'impact' && impact && (
        <Card>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', justifyContent: 'space-between' }}>
            <SectionHeading>
              Lattice Impact: <code style={{ wordBreak: 'break-all' }}>{impact.centerId}</code>
            </SectionHeading>
            <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
              <span className="ui-muted">Hops:</span>
              {[1, 2, 3, 4].map((h) => (
                <Button key={h} active={depth === h} onClick={() => setDepth(h)}>
                  {h}
                </Button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', margin: '0.5rem 0' }}>
            <Pill tone="accent">Roles: {impact.affectedRoles.join(', ') || 'none'}</Pill>
            <Pill tone="accent">Layers: {impact.affectedLayers.join(', ') || 'none'}</Pill>
            <Pill tone="neutral">Tools: {impact.affectedTools.join(', ') || 'none'}</Pill>
            {impact.boundaryCrossings.length > 0 && (
              <Pill tone="warning">Crossings: {impact.boundaryCrossings.join(', ')}</Pill>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.65rem' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.82rem', marginBottom: '0.35rem' }}>
                Upstream ({impact.upstream.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                {impact.upstream.length === 0 && <div className="ui-muted">No upstream nodes within {depth} hop(s).</div>}
                {impact.upstream.map((u) => {
                  const display = u.id.startsWith('sym:') ? u.id.slice(4).split('/').slice(-2).join('/') || u.id : u.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      title={u.id}
                      onClick={() => onSelect([u.id], 'node')}
                      style={{
                        textAlign: 'left',
                        padding: '0.35rem 0.5rem',
                        borderRadius: '6px',
                        border: '1px solid var(--border, #d1d5db)',
                        background: 'transparent',
                        cursor: 'pointer',
                        color: 'inherit',
                        fontSize: '0.78rem',
                        wordBreak: 'break-word',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      h{u.depth} · {display} ({u.coordinates.layer})
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.82rem', marginBottom: '0.35rem' }}>
                Downstream ({impact.downstream.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                {impact.downstream.length === 0 && <div className="ui-muted">No downstream nodes within {depth} hop(s).</div>}
                {impact.downstream.map((d) => {
                  const display = d.id.startsWith('sym:') ? d.id.slice(4).split('/').slice(-2).join('/') || d.id : d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      title={d.id}
                      onClick={() => onSelect([d.id], 'node')}
                      style={{
                        textAlign: 'left',
                        padding: '0.35rem 0.5rem',
                        borderRadius: '6px',
                        border: '1px solid var(--border, #d1d5db)',
                        background: 'transparent',
                        cursor: 'pointer',
                        color: 'inherit',
                        fontSize: '0.78rem',
                        wordBreak: 'break-word',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      h{d.depth} · {display} ({d.coordinates.layer})
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
