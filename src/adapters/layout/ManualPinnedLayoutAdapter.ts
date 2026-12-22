import type { LayoutDoc, LayoutNodeState } from '../../core/envelope.js';
import type { GraphPayload } from '../../core/payloads.js';
import type { ILayoutPort, LayoutOptions } from '../../ports/ILayoutPort.js';

/**
 * Zero-dependency grid/passthrough layout adapter.
 * Preserves parent-relative pinned coordinates verbatim and places unpinned siblings on a tidy grid.
 */
export class ManualPinnedLayoutAdapter implements ILayoutPort {
  readonly name = 'manual-pinned';

  async computeLayout(
    artifactId: string,
    graph: GraphPayload,
    current?: LayoutDoc | null,
    options?: LayoutOptions
  ): Promise<LayoutDoc> {
    const w = options?.defaultWidth ?? 210;
    const h = options?.defaultHeight ?? 76;
    const gapX = options?.layerSpacing ?? 64;
    const gapY = options?.nodeSpacing ?? 36;
    const now = options?.now ?? new Date().toISOString();

    const byParent = new Map<string, typeof graph.nodes>();
    const validIds = new Set(graph.nodes.map((n) => n.id));
    for (const n of graph.nodes) {
      const parentKey = n.parentId && validIds.has(n.parentId) ? n.parentId : '__root__';
      const list = byParent.get(parentKey) ?? [];
      list.push(n);
      byParent.set(parentKey, list);
    }

    const nextNodes: Record<string, LayoutNodeState> = {};
    for (const [parentKey, siblings] of byParent.entries()) {
      const cols = Math.max(1, Math.ceil(Math.sqrt(siblings.length)));
      siblings.forEach((node, idx) => {
        const prev = current?.nodes[node.id];
        if (prev?.pinned) {
          nextNodes[node.id] = { ...prev };
          return;
        }
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const topOffset = parentKey === '__root__' ? 0 : 44;
        const leftOffset = parentKey === '__root__' ? 0 : 20;
        nextNodes[node.id] = {
          x: leftOffset + col * (w + gapX),
          y: topOffset + row * (h + gapY),
          w: prev?.w ?? w,
          h: prev?.h ?? h,
          pinned: false,
          pinMode: 'none',
        };
      });
    }

    return {
      schemaVersion: '0.1',
      artifactId,
      nodes: nextNodes,
      viewport: current?.viewport ?? { x: 0, y: 0, zoom: 1 },
      updatedAt: now,
    };
  }
}

export function applyPin(
  layout: LayoutDoc,
  nodeId: string,
  x: number,
  y: number,
  size?: { w: number; h: number }
): LayoutDoc {
  const prev = layout.nodes[nodeId];
  return {
    ...layout,
    nodes: {
      ...layout.nodes,
      [nodeId]: {
        x: Math.round(x),
        y: Math.round(y),
        w: size?.w ?? prev?.w,
        h: size?.h ?? prev?.h,
        pinned: true,
        pinMode: size ? 'pos+size' : prev?.pinMode === 'pos+size' ? 'pos+size' : 'pos',
      },
    },
    updatedAt: new Date().toISOString(),
  };
}

export function unpinAll(layout: LayoutDoc): LayoutDoc {
  const nodes: Record<string, LayoutNodeState> = {};
  for (const [id, st] of Object.entries(layout.nodes)) {
    nodes[id] = { ...st, pinned: false, pinMode: 'none' };
  }
  return { ...layout, nodes, updatedAt: new Date().toISOString() };
}
