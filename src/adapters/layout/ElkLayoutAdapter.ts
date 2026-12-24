import ELK from 'elkjs/lib/elk.bundled.js';
import type { LayoutDoc, LayoutEdgeState, LayoutNodeState } from '../../core/envelope.js';
import type { GraphNode, GraphPayload } from '../../core/payloads.js';
import type { ILayoutPort, LayoutOptions } from '../../ports/ILayoutPort.js';

interface ElkChild {
  id: string;
  width?: number;
  height?: number;
  layoutOptions?: Record<string, string>;
  children?: ElkChild[];
}

interface ElkOutNode {
  id: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  children?: ElkOutNode[];
}

const elk = new ELK();

/**
 * Compound hierarchical layout via elkjs (EPL-2.0) with strict parent-relative pin reconciliation:
 * Any node with `pinned: true` keeps its exact parent-relative (x, y) coordinates even when new
 * siblings or children are added and ELK re-runs.
 */
export class ElkLayoutAdapter implements ILayoutPort {
  readonly name = 'elkjs';

  async computeLayout(
    artifactId: string,
    graph: GraphPayload,
    current?: LayoutDoc | null,
    options?: LayoutOptions
  ): Promise<LayoutDoc> {
    const defW = options?.defaultWidth ?? 210;
    const defH = options?.defaultHeight ?? 76;
    const direction = options?.direction ?? 'RIGHT';
    const nodeSpacing = String(options?.nodeSpacing ?? 40);
    const layerSpacing = String(options?.layerSpacing ?? 72);
    const now = options?.now ?? new Date().toISOString();

    const byId = new Map(graph.nodes.map((n) => [n.id, n]));
    const childrenMap = new Map<string, GraphNode[]>();
    const roots: GraphNode[] = [];

    for (const node of graph.nodes) {
      if (node.parentId && node.parentId !== node.id && byId.has(node.parentId)) {
        const list = childrenMap.get(node.parentId) ?? [];
        list.push(node);
        childrenMap.set(node.parentId, list);
      } else {
        roots.push(node);
      }
    }

    const toElkChild = (node: GraphNode, depth = 0): ElkChild => {
      const kids = depth < 6 && !node.collapsed ? childrenMap.get(node.id) ?? [] : [];
      const prev = current?.nodes[node.id];
      const wBoost = Math.min(80, (node.weight ?? 0) * 5);
      const levelW =
        node.archetype === 'atom' || node.archetype === 'slot' || node.archetype === 'enum' || node.level === 2
          ? 162
          : node.archetype === 'relator'
            ? 172
            : node.archetype === 'container' || node.level === 0
              ? 240 + wBoost
              : defW + Math.min(40, wBoost);
      const levelH =
        node.archetype === 'atom' || node.archetype === 'slot' || node.archetype === 'enum' || node.level === 2
          ? 50
          : node.archetype === 'relator'
            ? 62
            : defH;
      const w = prev?.w ?? levelW;
      const h = prev?.h ?? levelH;
      if (kids.length === 0) {
        return { id: node.id, width: w, height: h };
      }
      return {
        id: node.id,
        layoutOptions: {
          'elk.padding': '[top=52,left=22,bottom=22,right=22]',
          'elk.spacing.nodeNode': nodeSpacing,
        },
        children: kids.map((k) => toElkChild(k, depth + 1)),
      };
    };

    const validEdges = graph.edges.filter((e) => byId.has(e.from) && byId.has(e.to));
    const laidOut = (await elk.layout({
      id: 'root',
      layoutOptions: {
        'elk.algorithm': 'layered',
        'elk.direction': direction,
        'elk.spacing.nodeNode': nodeSpacing,
        'elk.layered.spacing.nodeNodeBetweenLayers': layerSpacing,
        'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
      },
      children: roots.map((r) => toElkChild(r, 0)),
      edges: validEdges.map((e) => ({ id: e.id, sources: [e.from], targets: [e.to] })),
    })) as {
      children?: ElkOutNode[];
      edges?: Array<{ id: string; sections?: LayoutEdgeState['sections'] }>;
    };

    const nextNodes: Record<string, LayoutNodeState> = {};

    const collectRelative = (nodes: ElkOutNode[] | undefined): void => {
      if (!nodes) return;
      for (const n of nodes) {
        const prev = current?.nodes[n.id];
        if (prev?.pinned) {
          // Keep parent-relative pinned position (and size if pinMode includes size).
          nextNodes[n.id] = {
            x: prev.x,
            y: prev.y,
            w: prev.pinMode === 'size' || prev.pinMode === 'pos+size' ? prev.w : n.width ?? prev.w ?? defW,
            h: prev.pinMode === 'size' || prev.pinMode === 'pos+size' ? prev.h : n.height ?? prev.h ?? defH,
            pinned: true,
            pinMode: prev.pinMode === 'none' ? 'pos' : prev.pinMode,
          };
        } else {
          nextNodes[n.id] = {
            x: Math.round(n.x ?? 0),
            y: Math.round(n.y ?? 0),
            w: Math.round(n.width ?? defW),
            h: Math.round(n.height ?? defH),
            pinned: false,
            pinMode: 'none',
          };
        }
        if (n.children && n.children.length > 0) {
          collectRelative(n.children);
        }
      }
    };

    collectRelative(laidOut.children);

    const nextEdges: Record<string, LayoutEdgeState> = {};
    for (const edge of laidOut.edges ?? []) {
      if (edge.sections && edge.sections.length > 0) {
        nextEdges[edge.id] = { sections: edge.sections };
      }
    }

    return {
      schemaVersion: '0.1',
      artifactId,
      nodes: nextNodes,
      ...(Object.keys(nextEdges).length > 0 ? { edges: nextEdges } : {}),
      viewport: current?.viewport ?? { x: 0, y: 0, zoom: 1 },
      updatedAt: now,
    };
  }
}
