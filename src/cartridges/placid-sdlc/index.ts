import { isGraphDoc, type AnyHahaDoc, type GraphPayload } from '../../core/payloads.js';
import type { HahaCartridge } from '../../core/registry.js';

export interface BlastRadiusResult {
  centerId: string;
  maxDepth: number;
  upstream: Array<{ id: string; depth: number }>;
  downstream: Array<{ id: string; depth: number }>;
}

/** Pure-TS N-hop upstream/downstream blast-radius query (zero external deps). */
export function queryBlastRadius(graph: GraphPayload, centerId: string, maxDepth = 2): BlastRadiusResult {
  const out = new Map<string, string[]>();
  const inc = new Map<string, string[]>();
  for (const e of graph.edges) {
    const oList = out.get(e.from) ?? [];
    oList.push(e.to);
    out.set(e.from, oList);
    const iList = inc.get(e.to) ?? [];
    iList.push(e.from);
    inc.set(e.to, iList);
  }

  const bfs = (adj: Map<string, string[]>) => {
    const seen = new Set<string>([centerId]);
    const queue: Array<{ id: string; depth: number }> = [{ id: centerId, depth: 0 }];
    const found: Array<{ id: string; depth: number }> = [];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.depth >= maxDepth) continue;
      for (const next of adj.get(cur.id) ?? []) {
        if (!seen.has(next)) {
          seen.add(next);
          found.push({ id: next, depth: cur.depth + 1 });
          queue.push({ id: next, depth: cur.depth + 1 });
        }
      }
    }
    return found;
  };

  return {
    centerId,
    maxDepth,
    upstream: bfs(inc),
    downstream: bfs(out),
  };
}

/**
 * Real directory-depth rollup — fixes Placid's hardcoded `packages/*` / `apps/*` bug
 * so repos using `src/*`, `services/*`, or flat folders group accurately.
 */
export function rollupByDirectory(graph: GraphPayload, depth = 2): Array<{ group: string; nodeCount: number }> {
  const counts = new Map<string, number>();
  for (const n of graph.nodes) {
    const rawPath = typeof n.meta?.path === 'string' ? n.meta.path : n.id;
    const parts = rawPath.replace(/\\/g, '/').split('/').filter(Boolean);
    const group = parts.length > 1 ? parts.slice(0, Math.min(depth, parts.length - 1)).join('/') : 'root';
    counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([group, nodeCount]) => ({ group, nodeCount }))
    .sort((a, b) => b.nodeCount - a.nodeCount);
}

export const placidSdlcCartridge: HahaCartridge = {
  id: 'placid-sdlc',
  label: 'Placid (SDLC & Code Graph)',
  version: '0.1.0',
  description: 'Pure-TS 1–3 hop blast radius & directory-depth rollup over imported Placid graphs and SDLC packs.',
  handlesKinds: ['graph'],
  validate(doc: AnyHahaDoc) {
    if (!isGraphDoc(doc)) return [];
    const groups = rollupByDirectory(doc.payload);
    return [
      {
        severity: 'info',
        code: 'placid:dir_rollup',
        message: `Rolled up ${doc.payload.nodes.length} nodes across ${groups.length} directory groups (top: ${groups[0]?.group ?? 'none'}=${groups[0]?.nodeCount ?? 0}).`,
      },
    ];
  },
  mcpTools: [
    {
      name: 'placid_blast_radius',
      description: 'Compute N-hop upstream/downstream blast radius for any node in the active graph.',
      inputDescription: '{ nodeId: string, maxDepth?: number }',
      execute(doc, args) {
        if (!isGraphDoc(doc)) throw new Error('placid_blast_radius requires a graph payload');
        const nodeId = typeof args.nodeId === 'string' ? args.nodeId : doc.payload.nodes[0]?.id ?? '';
        const maxDepth = typeof args.maxDepth === 'number' ? Math.max(1, Math.min(6, args.maxDepth)) : 2;
        return { result: queryBlastRadius(doc.payload, nodeId, maxDepth) };
      },
    },
  ],
};
