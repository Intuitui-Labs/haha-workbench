import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import { projectCollapsedGraph } from '../cartridges/ontology-dag/index.js';
import type { DocDiff } from '../core/diff.js';
import type { LayoutDoc } from '../core/envelope.js';
import { NUDGE_ACTION_META, type NudgeAction, type NudgeItem } from '../core/nudges.js';
import {
  GRAPH_DOM_SCALE_THRESHOLD,
  type EdgeSemantic,
  type GraphEdge,
  type GraphNode,
  type GraphPayload,
  type NodeArchetype,
} from '../core/payloads.js';
import { Button, Pill } from './components/ui.js';

type DiffStatus = 'added' | 'modified' | 'removed';

function summarizeActionCounts(items?: NudgeItem[]): string | null {
  if (!items) return null;
  const open = items.filter((i) => i.status === 'open');
  if (open.length === 0) return null;
  const counts = new Map<NudgeAction, number>();
  for (const i of open) counts.set(i.action, (counts.get(i.action) ?? 0) + 1);
  return [...counts.entries()]
    .map(([action, count]) => `${NUDGE_ACTION_META[action]?.glyph ?? '≡'} ${count}`)
    .join(' · ');
}

interface HahaNodeData extends Record<string, unknown> {
  id: string;
  label: string;
  subtitle?: string;
  isGroup: boolean;
  archetype?: NodeArchetype;
  level?: number;
  hasChildren: boolean;
  collapsed: boolean;
  hiddenCount: number;
  pinned: boolean;
  selected: boolean;
  nudgeCount: number;
  nudgeSummary?: string | null;
  confidence?: string;
  diffStatus?: DiffStatus;
  diffFields?: string[];
  onToggleCollapse?: (id: string) => void;
}

function edgeStyleForSemantic(semantic?: EdgeSemantic): { strokeDasharray?: string; strokeWidth: number; marker: MarkerType } {
  switch (semantic) {
    case 'inherits':
      return { strokeWidth: 2, marker: MarkerType.Arrow };
    case 'part_of':
      return { strokeWidth: 2.2, marker: MarkerType.ArrowClosed };
    case 'constrains':
    case 'governs':
      return { strokeDasharray: '6 4', strokeWidth: 1.6, marker: MarkerType.ArrowClosed };
    case 'derives':
    case 'coarse_grains_to':
      return { strokeDasharray: '2 4', strokeWidth: 1.7, marker: MarkerType.Arrow };
    case 'depends_on':
      return { strokeWidth: 1.9, marker: MarkerType.ArrowClosed };
    default:
      return { strokeWidth: 1.4, marker: MarkerType.ArrowClosed };
  }
}

function HahaCardNode({ data }: NodeProps<Node<HahaNodeData>>) {
  const cls = [
    'haha-node-box',
    data.isGroup && !data.collapsed ? 'group' : '',
    data.archetype ? `arch-${data.archetype}` : '',
    data.level === 0 ? 'lvl-0' : data.level === 2 ? 'lvl-2' : 'lvl-1',
    data.selected ? 'selected' : '',
    data.diffStatus ? `diff-${data.diffStatus}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const diffTooltip =
    data.diffStatus === 'modified' && data.diffFields?.length
      ? `Modified fields: ${data.diffFields.join(', ')}`
      : data.diffStatus === 'added'
        ? 'Added since baseline'
        : data.diffStatus === 'removed'
          ? 'Removed since baseline'
          : undefined;

  return (
    <div className={cls} data-name={data.label} title={diffTooltip} style={{ width: '100%', height: '100%' }}>
      <Handle
        type="target"
        position={Position.Left}
        style={data.isGroup ? { opacity: 0.55, width: 7, height: 7 } : undefined}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.35rem', position: 'relative', zIndex: 5 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', minWidth: 0 }}>
          {data.hasChildren && data.onToggleCollapse && (
            <button
              type="button"
              className="haha-collapse-chip nodrag nopan"
              onClick={(e) => {
                e.stopPropagation();
                data.onToggleCollapse?.(data.id);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label={data.collapsed ? `Expand ${data.label}` : `Collapse ${data.label}`}
            >
              {data.collapsed ? '▸' : '▾'}
            </button>
          )}
          <strong
            style={{
              fontFamily: data.level === 0 ? 'var(--font-display)' : 'var(--font-heading)',
              fontSize: data.level === 0 ? '0.98rem' : data.level === 2 ? '0.78rem' : '0.86rem',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {data.label}
          </strong>
        </div>
        <span style={{ display: 'flex', gap: '0.2rem', flexShrink: 0 }}>
          {data.diffStatus === 'added' && <Pill tone="success">+new</Pill>}
          {data.diffStatus === 'modified' && <Pill tone="warning">~mod</Pill>}
          {data.diffStatus === 'removed' && <Pill tone="danger">-del</Pill>}
          {data.collapsed && data.hiddenCount > 0 && <Pill tone="accent">+{data.hiddenCount}</Pill>}
          {data.pinned && <Pill tone="accent">pin</Pill>}
          {data.nudgeCount > 0 && (
            <Pill tone="warning">{data.nudgeSummary ?? `● ${data.nudgeCount}`}</Pill>
          )}
        </span>
      </div>
      {data.subtitle && data.level !== 2 && (
        <div className="ui-muted" style={{ fontSize: '0.72rem', marginTop: '0.18rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {data.subtitle}
        </div>
      )}
      {data.confidence && !data.isGroup && data.level !== 2 && (
        <div className="ui-muted" style={{ fontSize: '0.68rem', marginTop: '0.2rem', opacity: 0.8 }}>
          {data.confidence}
        </div>
      )}
      <Handle
        type="source"
        position={Position.Right}
        style={data.isGroup ? { opacity: 0.55, width: 7, height: 7 } : undefined}
      />
    </div>
  );
}

const nodeTypes = { hahaCard: HahaCardNode };

function GraphViewInner({
  graph,
  layout,
  selectedIds,
  nudgeCounts,
  nudgesByTarget,
  direction,
  diff,
  removedNodes = [],
  removedEdges = [],
  showDiff = false,
  onToggleDiff,
  onToggleDirection,
  onSelect,
  onNodeMoved,
  onSwitchToMatrix,
}: {
  graph: GraphPayload;
  layout: LayoutDoc;
  selectedIds: string[];
  nudgeCounts: Record<string, number>;
  nudgesByTarget?: Record<string, NudgeItem[]>;
  direction: 'RIGHT' | 'DOWN';
  diff?: DocDiff | null;
  removedNodes?: GraphNode[];
  removedEdges?: GraphEdge[];
  showDiff?: boolean;
  onToggleDiff?: () => void;
  onToggleDirection: () => void;
  onSelect: (ids: string[], type: 'node' | 'edge') => void;
  onNodeMoved: (nodeId: string, x: number, y: number) => void;
  onSwitchToMatrix: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const { fitView } = useReactFlow();
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());

  const diffNodeMap = useMemo(() => {
    const m = new Map<string, { status: DiffStatus; changedFields?: string[] }>();
    if (!showDiff || !diff) return m;
    for (const d of diff.nodes) m.set(d.id, { status: d.status, changedFields: d.changedFields });
    return m;
  }, [diff, showDiff]);

  const diffEdgeMap = useMemo(() => {
    const m = new Map<string, DiffStatus>();
    if (!showDiff || !diff) return m;
    for (const d of diff.edges) m.set(d.id, d.status);
    return m;
  }, [diff, showDiff]);

  const diffCounts = useMemo(() => {
    if (!diff) return { added: 0, modified: 0, removed: 0 };
    const all = [...diff.nodes, ...diff.edges];
    return {
      added: all.filter((d) => d.status === 'added').length,
      modified: all.filter((d) => d.status === 'modified').length,
      removed: all.filter((d) => d.status === 'removed').length,
    };
  }, [diff]);

  const childrenPresent = useMemo(() => {
    const s = new Set<string>();
    for (const n of graph.nodes) if (n.parentId) s.add(n.parentId);
    return s;
  }, [graph.nodes]);

  const projected = useMemo(() => projectCollapsedGraph(graph, collapsedIds), [graph, collapsedIds]);
  const mergedNodes = useMemo(() => {
    if (!showDiff || removedNodes.length === 0) return projected.nodes;
    const existing = new Set(projected.nodes.map((n) => n.id));
    return [...projected.nodes, ...removedNodes.filter((n) => !existing.has(n.id))];
  }, [projected.nodes, removedNodes, showDiff]);

  const mergedEdges = useMemo(() => {
    if (!showDiff || removedEdges.length === 0) return projected.edges;
    const existing = new Set(projected.edges.map((e) => e.id));
    return [...projected.edges, ...removedEdges.filter((e) => !existing.has(e.id))];
  }, [projected.edges, removedEdges, showDiff]);

  const validIds = useMemo(() => new Set(mergedNodes.map((n) => n.id)), [mergedNodes]);

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Plan 01: auto-fit when viewport/split resizes
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const ro = new ResizeObserver(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void fitView({ padding: 0.14, duration: 180 });
      }, 120);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [fitView]);

  const nodes: Node<HahaNodeData>[] = useMemo(() => {
    const parentsFirst = [...mergedNodes].sort((a, b) => {
      const ag = (a.archetype === 'container' || a.kind === 'generic:group' || childrenPresent.has(a.id)) && !collapsedIds.has(a.id);
      const bg = (b.archetype === 'container' || b.kind === 'generic:group' || childrenPresent.has(b.id)) && !collapsedIds.has(b.id);
      return Number(bg) - Number(ag);
    });
    let ghostIdx = 0;
    let fallbackIdx = 0;
    return parentsFirst.map((n) => {
      const hasChildren = childrenPresent.has(n.id);
      const isCollapsed = collapsedIds.has(n.id);
      const dEntry = diffNodeMap.get(n.id);
      const isGroup = (n.archetype === 'container' || n.kind === 'generic:group' || hasChildren) && !isCollapsed;
      const defaultW = n.level === 2 ? 162 : n.archetype === 'relator' ? 172 : isGroup ? 300 : 210;
      const defaultH = n.level === 2 ? 50 : n.archetype === 'relator' ? 62 : isGroup ? 200 : 76;
      const fallbackPos =
        dEntry?.status === 'removed'
          ? { x: 40 + (ghostIdx++ % 3) * 240, y: -110 - Math.floor((ghostIdx - 1) / 3) * 90 }
          : n.parentId
            ? { x: 24, y: 52 + (fallbackIdx++ % 4) * 96 }
            : { x: 40 + (fallbackIdx++ % 3) * 250, y: 40 + Math.floor((fallbackIdx - 1) / 3) * 116 };
      const pos = layout.nodes[n.id] ?? { ...fallbackPos, w: defaultW, h: defaultH, pinned: false, pinMode: 'none' };
      const parentId = n.parentId && validIds.has(n.parentId) ? n.parentId : undefined;
      return {
        id: n.id,
        type: 'hahaCard',
        parentId,
        extent: parentId ? 'parent' : undefined,
        position: { x: pos.x, y: pos.y },
        style: { width: isCollapsed ? defaultW : pos.w ?? defaultW, height: isCollapsed ? 62 : pos.h ?? defaultH },
        zIndex: isGroup ? 0 : 2,
        data: {
          id: n.id,
          label: n.label,
          subtitle: n.subtitle,
          isGroup,
          archetype: n.archetype,
          level: n.level,
          hasChildren,
          collapsed: isCollapsed,
          hiddenCount: projected.hiddenCounts[n.id] ?? 0,
          pinned: pos.pinned,
          selected: selectedIds.includes(n.id),
          nudgeCount: nudgeCounts[n.id] ?? 0,
          nudgeSummary: summarizeActionCounts(nudgesByTarget?.[n.id]),
          confidence: n.confidence,
          diffStatus: dEntry?.status,
          diffFields: dEntry?.changedFields,
          onToggleCollapse: toggleCollapse,
        },
      };
    });
  }, [childrenPresent, collapsedIds, diffNodeMap, layout.nodes, mergedNodes, nudgeCounts, nudgesByTarget, projected.hiddenCounts, selectedIds, validIds]);

  const edges: Edge[] = useMemo(
    () =>
      mergedEdges
        .filter((e) => validIds.has(e.from) && validIds.has(e.to))
        .map((e) => {
          const st = edgeStyleForSemantic(e.semantic);
          const isSel = selectedIds.includes(e.id);
          const dStatus = diffEdgeMap.get(e.id);
          const edgeNudge = summarizeActionCounts(nudgesByTarget?.[e.id]);
          const stroke =
            dStatus === 'added'
              ? 'var(--success)'
              : dStatus === 'modified'
                ? 'var(--warning)'
                : dStatus === 'removed'
                  ? 'var(--danger)'
                  : isSel
                    ? 'var(--accent)'
                    : e.semantic === 'inherits'
                      ? 'var(--accent)'
                      : 'var(--text-muted)';
          const prefix = dStatus === 'added' ? '+ ' : dStatus === 'modified' ? '~ ' : dStatus === 'removed' ? '- ' : '';
          const baseLabel = `${prefix}${e.label ?? e.semantic ?? ''}`.trim();
          const fullLabel = edgeNudge ? (baseLabel ? `${baseLabel} [${edgeNudge}]` : `[${edgeNudge}]`) : baseLabel;
          return {
            id: e.id,
            source: e.from,
            target: e.to,
            label: fullLabel || undefined,
            markerEnd: { type: st.marker },
            markerStart: e.bidir ? { type: MarkerType.ArrowClosed } : undefined,
            style: {
              stroke,
              strokeWidth: isSel || dStatus ? st.strokeWidth + 1 : st.strokeWidth,
              strokeDasharray: dStatus === 'removed' ? '4 4' : st.strokeDasharray,
              opacity: dStatus === 'removed' ? 0.72 : 1,
            },
          };
        }),
    [diffEdgeMap, mergedEdges, nudgesByTarget, selectedIds, validIds]
  );

  const handleMultiSelect = (id: string, type: 'node' | 'edge', additive: boolean) => {
    if (!additive) {
      onSelect([id], type);
      return;
    }
    const next = selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id];
    onSelect(next, type);
  };

  const hasDiffChanges = diffCounts.added + diffCounts.modified + diffCounts.removed > 0;

  return (
    <div ref={wrapRef} style={{ flex: 1, minHeight: 0, width: '100%', height: '100%', position: 'relative' }}>
      <div className="haha-graph-hud">
        <Button onClick={onToggleDirection}>DAG: {direction === 'RIGHT' ? 'LR →' : 'TB ↓'}</Button>
        {onToggleDiff && (
          <Button active={showDiff} onClick={onToggleDiff} title="Toggle Visual PR Diff overlay against baseline">
            Diff{hasDiffChanges ? ` (${diffCounts.added + diffCounts.modified + diffCounts.removed})` : ''}
          </Button>
        )}
        {showDiff && hasDiffChanges && (
          <div className="haha-diff-legend" aria-label="Diff summary">
            {diffCounts.added > 0 && <Pill tone="success">+{diffCounts.added}</Pill>}
            {diffCounts.modified > 0 && <Pill tone="warning">~{diffCounts.modified}</Pill>}
            {diffCounts.removed > 0 && <Pill tone="danger">-{diffCounts.removed}</Pill>}
          </div>
        )}
        {collapsedIds.size > 0 && (
          <Button onClick={() => setCollapsedIds(new Set())}>Expand All ({collapsedIds.size})</Button>
        )}
      </div>

      {graph.nodes.length > GRAPH_DOM_SCALE_THRESHOLD && (
        <div className="ui-card ui-card-warn haha-scale-banner">
          <span className="ui-muted">
            {graph.nodes.length} nodes exceeds DOM sweet spot (~{GRAPH_DOM_SCALE_THRESHOLD}).
          </span>
          <Button variant="primary" onClick={onSwitchToMatrix}>
            Switch to Matrix/Table
          </Button>
        </div>
      )}

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        multiSelectionKeyCode={['Shift', 'Meta', 'Control']}
        onNodeDragStop={(_evt, node) => onNodeMoved(node.id, node.position.x, node.position.y)}
        onNodeClick={(evt, node) => handleMultiSelect(node.id, 'node', evt.shiftKey || evt.ctrlKey || evt.metaKey)}
        onEdgeClick={(evt, edge) => handleMultiSelect(edge.id, 'edge', evt.shiftKey || evt.ctrlKey || evt.metaKey)}
      >
        <Background gap={18} size={1} />
        <Controls />
        <MiniMap pannable zoomable />
      </ReactFlow>
    </div>
  );
}

export function GraphView(props: Parameters<typeof GraphViewInner>[0]) {
  return (
    <ReactFlowProvider>
      <GraphViewInner {...props} />
    </ReactFlowProvider>
  );
}
