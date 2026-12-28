import { isGraphDoc, type AnyHahaDoc, type GraphPayload } from '../../core/payloads.js';
import type { HahaCartridge } from '../../core/registry.js';
import {
  buildWorkbenchLatticeDoc,
  inferLatticeCoordinates,
  projectLatticeSlice,
  queryLatticeImpact,
  type LatticeCoordinates,
  type LatticeFacetCounts,
  type LatticeFilter,
  type LatticeImpactResult,
  type LatticeLayer,
  type LatticeRole,
  type LatticeSliceResult,
  type WorkbenchJsonComponent,
  type WorkbenchJsonEdge,
  type WorkbenchJsonInput,
} from './lattice.js';

export {
  buildWorkbenchLatticeDoc,
  inferLatticeCoordinates,
  projectLatticeSlice,
  queryLatticeImpact,
  type LatticeCoordinates,
  type LatticeFacetCounts,
  type LatticeFilter,
  type LatticeImpactResult,
  type LatticeLayer,
  type LatticeRole,
  type LatticeSliceResult,
  type WorkbenchJsonComponent,
  type WorkbenchJsonEdge,
  type WorkbenchJsonInput,
};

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
    let group: string;
    if (rawPath.startsWith('sym:')) {
      const symParts = rawPath.slice(4).trim().split(/\s+/);
      group =
        symParts[0] === 'scip-typescript' && symParts[1] === 'npm' && symParts[2]
          ? `external/${symParts[2]}`
          : 'external/symbols';
    } else {
      const parts = rawPath.replace(/\\/g, '/').split('/').filter(Boolean);
      group = parts.length > 1 ? parts.slice(0, Math.min(depth, parts.length - 1)).join('/') : 'root';
    }
    counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([group, nodeCount]) => ({ group, nodeCount }))
    .sort((a, b) => b.nodeCount - a.nodeCount);
}

export const placidSdlcCartridge: HahaCartridge = {
  id: 'placid-sdlc',
  label: 'Placid (SDLC & Code Graph)',
  version: '0.2.0',
  description: 'Pure-TS multi-axis SDLC lattice (Role × Layer × Tool), blast radius & directory-depth rollup over imported Placid graphs and workbench packs.',
  handlesKinds: ['graph'],
  validate(doc: AnyHahaDoc) {
    if (!isGraphDoc(doc)) return [];
    const groups = rollupByDirectory(doc.payload);
    const slice = projectLatticeSlice(doc.payload);
    const toolCount = Object.keys(slice.facets.tools).length;
    return [
      {
        severity: 'info',
        code: 'placid:dir_rollup',
        message: `Rolled up ${doc.payload.nodes.length} nodes across ${groups.length} directory groups (top: ${groups[0]?.group ?? 'none'}=${groups[0]?.nodeCount ?? 0}).`,
      },
      {
        severity: 'info',
        code: 'placid:lattice_summary',
        message: `Lattice spans ${toolCount} tool bridge(s) across ${Object.values(slice.facets.layers).filter((n) => n > 0).length} active layer(s).`,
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
    {
      name: 'placid_directory_rollup',
      description: 'Group graph nodes by directory depth for any repository layout.',
      inputDescription: '{ depth?: number }',
      execute(doc, args) {
        if (!isGraphDoc(doc)) throw new Error('placid_directory_rollup requires a graph payload');
        const depth = typeof args.depth === 'number' ? Math.max(1, Math.min(6, args.depth)) : 2;
        return { result: rollupByDirectory(doc.payload, depth) };
      },
    },
    {
      name: 'placid_lattice_slice',
      description: 'Slice the active graph across overlapping SDLC roles, layers, tool sources, or directory group.',
      inputDescription: '{ roles?: LatticeRole[], layers?: LatticeLayer[], tools?: string[], groupPrefix?: string, strictEdges?: boolean }',
      execute(doc, args) {
        if (!isGraphDoc(doc)) throw new Error('placid_lattice_slice requires a graph payload');
        const filter: LatticeFilter = {
          roles: Array.isArray(args.roles) ? (args.roles as LatticeRole[]) : undefined,
          layers: Array.isArray(args.layers) ? (args.layers as LatticeLayer[]) : undefined,
          tools: Array.isArray(args.tools) ? (args.tools as string[]) : undefined,
          groupPrefix: typeof args.groupPrefix === 'string' ? args.groupPrefix : undefined,
          strictEdges: typeof args.strictEdges === 'boolean' ? args.strictEdges : undefined,
        };
        return { result: projectLatticeSlice(doc.payload, filter) };
      },
    },
    {
      name: 'placid_lattice_impact',
      description: 'Compute multi-axis blast radius showing affected roles, lattice layers, tool bridges, and boundary crossings.',
      inputDescription: '{ nodeId: string, maxDepth?: number }',
      execute(doc, args) {
        if (!isGraphDoc(doc)) throw new Error('placid_lattice_impact requires a graph payload');
        const nodeId = typeof args.nodeId === 'string' ? args.nodeId : doc.payload.nodes[0]?.id ?? '';
        const maxDepth = typeof args.maxDepth === 'number' ? Math.max(1, Math.min(6, args.maxDepth)) : 2;
        return { result: queryLatticeImpact(doc.payload, nodeId, { maxDepth }) };
      },
    },
  ],
};
