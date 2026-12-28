/**
 * Multi-axis SDLC lattice projection engine (zero external runtime deps).
 *
 * Instead of forcing every role through a single directory hierarchy, nodes
 * expose orthogonal lattice facets (Role × Layer × Tool Source). Hierarchies,
 * swimlanes, blast-radius slices, and matrices are composable views over the
 * exact same canonical GraphPayload.
 */

import type { AnyHahaDoc, GraphEdge, GraphNode, GraphPayload } from '../../core/payloads.js';

export type LatticeRole = 'product' | 'architect' | 'dev' | 'qa' | 'ops' | 'agent';
export type LatticeLayer = 'intent' | 'spec' | 'work' | 'arch' | 'code' | 'verify';

export interface LatticeCoordinates {
  roles: LatticeRole[];
  layer: LatticeLayer;
  tool: string;
  group: string;
  rationaleStatus?: string;
}

export interface LatticeFilter {
  roles?: LatticeRole[];
  layers?: LatticeLayer[];
  tools?: string[];
  /** Matches `group === prefix` or `group.startsWith(prefix + '/')`. */
  groupPrefix?: string;
  /** Keep edges whose endpoints are both inside the sliced node set (default: true). */
  strictEdges?: boolean;
}

export interface LatticeFacetCounts {
  roles: Record<LatticeRole, number>;
  layers: Record<LatticeLayer, number>;
  tools: Record<string, number>;
  groups: Record<string, number>;
}

export interface LatticeSliceResult {
  nodes: GraphNode[];
  edges: GraphEdge[];
  coordinatesById: Record<string, LatticeCoordinates>;
  facets: LatticeFacetCounts;
  /** True when the slice was filtered down from the full graph. */
  filtered: boolean;
}

export interface LatticeImpactResult {
  centerId: string;
  center: LatticeCoordinates | null;
  maxDepth: number;
  upstream: Array<{ id: string; depth: number; coordinates: LatticeCoordinates }>;
  downstream: Array<{ id: string; depth: number; coordinates: LatticeCoordinates }>;
  affectedRoles: LatticeRole[];
  affectedLayers: LatticeLayer[];
  affectedTools: string[];
  boundaryCrossings: string[];
}

export interface WorkbenchJsonComponent {
  id: string;
  name: string;
  kind: string;
  layer: string;
  repoPath: string;
  summary: string;
  portsUsed?: string[];
  nonClaims?: string;
  verifiedBy?: string[];
  rationaleStatus?: string;
}

export interface WorkbenchJsonEdge {
  from: string;
  to: string;
  type: string;
  rationale?: string;
}

export interface WorkbenchJsonInput {
  schemaVersion?: string;
  recordedAt?: string;
  components: Record<string, WorkbenchJsonComponent>;
  edges?: WorkbenchJsonEdge[];
}

const VALID_ROLES = new Set<LatticeRole>(['product', 'architect', 'dev', 'qa', 'ops', 'agent']);
const VALID_LAYERS = new Set<LatticeLayer>(['intent', 'spec', 'work', 'arch', 'code', 'verify']);

const WORKSPACE_CONTAINERS = new Set(['packages', 'apps', 'services', 'crates', 'libs', 'modules']);

function normalizeExternalSymbolGroup(raw: string): string | null {
  if (!raw.startsWith('sym:')) return null;
  // Example: sym:scip-typescript npm @types/react 19.3.0 `index.d.ts`/...
  const parts = raw.slice(4).trim().split(/\s+/);
  if (parts[0] === 'scip-typescript' && parts[1] === 'npm' && parts[2]) {
    return `external/${parts[2]}`;
  }
  return 'external/symbols';
}

function resolveGroup(node: GraphNode): string {
  const raw = typeof node.meta?.path === 'string' ? node.meta.path : node.id;
  const extGroup = normalizeExternalSymbolGroup(raw);
  if (extGroup) return extGroup;
  const normalized = raw.replace(/\\/g, '/').replace(/^\.\//, '');
  const parts = normalized.split('/').filter(Boolean);
  if (parts.length <= 1) return 'root';
  if (WORKSPACE_CONTAINERS.has(parts[0]!) && parts.length >= 2) {
    return `${parts[0]}/${parts[1]}`;
  }
  if (parts[0] === 'src' && parts.length >= 3) {
    return `src/${parts[1]}`;
  }
  return parts[0]!;
}

function inferLayerFromNode(node: GraphNode): LatticeLayer {
  const explicit = node.meta?.latticeLayer ?? node.meta?.layer;
  if (typeof explicit === 'string' && VALID_LAYERS.has(explicit as LatticeLayer)) {
    return explicit as LatticeLayer;
  }

  const kind = node.kind.toLowerCase();
  const pathStr = (typeof node.meta?.path === 'string' ? node.meta.path : node.id).replace(/\\/g, '/').toLowerCase();

  if (
    kind.includes('test') ||
    kind.includes('verify') ||
    kind.includes('receipt') ||
    pathStr.startsWith('tests/') ||
    pathStr.includes('/__tests__/') ||
    pathStr.includes('.test.') ||
    pathStr.includes('.spec.')
  ) {
    return 'verify';
  }
  if (
    kind.includes('goal') ||
    kind.includes('intent') ||
    kind.includes('mandate') ||
    kind.includes('product')
  ) {
    return 'intent';
  }
  if (
    kind.includes('work') ||
    kind.includes('task') ||
    kind.includes('wbs') ||
    kind.includes('issue')
  ) {
    return 'work';
  }
  if (
    kind.includes('ontology') ||
    kind.includes('schema') ||
    kind.includes('rule') ||
    kind.includes('decision') ||
    kind.includes('spec') ||
    pathStr.startsWith('ontology/') ||
    pathStr.startsWith('docs/') ||
    pathStr.endsWith('.cue') ||
    pathStr.endsWith('.ttl') ||
    pathStr.endsWith('.linkml.yaml') ||
    pathStr.includes('/generated/ontology') ||
    pathStr.includes('contract')
  ) {
    return 'spec';
  }
  if (
    kind.includes('port') ||
    kind.includes('core_module') ||
    kind.includes('package') ||
    kind.includes('directory') ||
    kind.includes('cartridge') ||
    kind.includes('arch') ||
    kind.includes('holon') ||
    kind.includes('relator') ||
    pathStr.startsWith('src/ports/') ||
    pathStr.startsWith('src/core/') ||
    pathStr.startsWith('src/pipeline/query/') ||
    pathStr.includes('operationcontracts') ||
    pathStr.includes('roleprofiles') ||
    pathStr.includes('catalog.ts') ||
    pathStr.startsWith('src/perspectives/')
  ) {
    return 'arch';
  }
  return 'code';
}

function inferToolFromNode(node: GraphNode, layer: LatticeLayer): string {
  const explicit = node.meta?.tool ?? node.meta?.analyzer ?? node.meta?.source;
  if (typeof explicit === 'string' && explicit.trim().length > 0) {
    return explicit.trim();
  }

  const kind = node.kind.toLowerCase();
  const pathStr = (typeof node.meta?.path === 'string' ? node.meta.path : node.id).toLowerCase();

  if (pathStr.endsWith('.cue') || kind.includes('cue')) return 'cue';
  if (pathStr.endsWith('.ttl') || kind.includes('shacl')) return 'shacl';
  if (pathStr.includes('.test.') || pathStr.startsWith('tests/') || kind.includes('verify')) return 'vitest';
  if (kind.includes('mcp') || pathStr.includes('/mcp')) return 'mcp';
  if (kind.includes('cli') || pathStr.includes('/cli')) return 'cli';
  if (pathStr.startsWith('docs/') || pathStr.endsWith('.md')) return 'docs';
  if (kind.startsWith('placid:')) return 'placid';
  if (layer === 'spec') return 'ontology';
  return 'source';
}

function inferRolesFromNode(node: GraphNode, layer: LatticeLayer, tool: string): LatticeRole[] {
  const explicit = node.meta?.roles;
  if (Array.isArray(explicit)) {
    const filtered = explicit.filter(
      (r): r is LatticeRole => typeof r === 'string' && VALID_ROLES.has(r as LatticeRole)
    );
    if (filtered.length > 0) return [...new Set(filtered)];
  }

  const roles = new Set<LatticeRole>();
  if (layer === 'intent') {
    roles.add('product');
    roles.add('architect');
  } else if (layer === 'spec') {
    roles.add('product');
    roles.add('architect');
  } else if (layer === 'work') {
    roles.add('product');
    roles.add('dev');
  } else if (layer === 'arch') {
    roles.add('architect');
    roles.add('dev');
  } else if (layer === 'verify') {
    roles.add('qa');
    roles.add('dev');
  } else {
    roles.add('dev');
  }

  const lowerId = node.id.toLowerCase();
  const lowerKind = node.kind.toLowerCase();
  if (tool === 'mcp' || lowerId.includes('mcp') || lowerKind.includes('mcp')) {
    roles.add('agent');
  }
  if (tool === 'cli' || lowerId.includes('server') || lowerId.includes('service') || lowerId.includes('portal')) {
    roles.add('ops');
  }
  if (tool === 'cue' || tool === 'shacl') {
    roles.add('architect');
    roles.add('qa');
  }

  return [...roles];
}

/**
 * Infers orthogonal lattice coordinates (Role × Layer × Tool Source × Group)
 * for any GraphNode. Explicit `node.meta` values always take precedence.
 */
export function inferLatticeCoordinates(node: GraphNode): LatticeCoordinates {
  const layer = inferLayerFromNode(node);
  const tool = inferToolFromNode(node, layer);
  const roles = inferRolesFromNode(node, layer, tool);
  const group = resolveGroup(node);
  const rationaleStatus =
    typeof node.meta?.rationaleStatus === 'string' ? node.meta.rationaleStatus : undefined;
  return { roles, layer, tool, group, rationaleStatus };
}

function emptyRoleCounts(): Record<LatticeRole, number> {
  return { product: 0, architect: 0, dev: 0, qa: 0, ops: 0, agent: 0 };
}

function emptyLayerCounts(): Record<LatticeLayer, number> {
  return { intent: 0, spec: 0, work: 0, arch: 0, code: 0, verify: 0 };
}

/**
 * Slices a canonical GraphPayload across any combination of Role, Layer, Tool,
 * or directory group without mutating the underlying graph.
 */
export function projectLatticeSlice(graph: GraphPayload, filter: LatticeFilter = {}): LatticeSliceResult {
  const hasRoles = Boolean(filter.roles && filter.roles.length > 0);
  const hasLayers = Boolean(filter.layers && filter.layers.length > 0);
  const hasTools = Boolean(filter.tools && filter.tools.length > 0);
  const hasGroup = Boolean(filter.groupPrefix && filter.groupPrefix.trim().length > 0);
  const normalizedPrefix = hasGroup ? filter.groupPrefix!.replace(/\\/g, '/').replace(/\/+$/, '') : '';

  const roleSet = new Set(filter.roles ?? []);
  const layerSet = new Set(filter.layers ?? []);
  const toolSet = new Set(filter.tools ?? []);

  const coordinatesById: Record<string, LatticeCoordinates> = {};
  const matchedNodes: GraphNode[] = [];

  for (const node of graph.nodes) {
    const coords = inferLatticeCoordinates(node);
    if (hasRoles && !coords.roles.some((r) => roleSet.has(r))) continue;
    if (hasLayers && !layerSet.has(coords.layer)) continue;
    if (hasTools && !toolSet.has(coords.tool)) continue;
    if (
      hasGroup &&
      coords.group !== normalizedPrefix &&
      !coords.group.startsWith(`${normalizedPrefix}/`)
    ) {
      continue;
    }
    coordinatesById[node.id] = coords;
    matchedNodes.push(node);
  }

  const keepIds = new Set(matchedNodes.map((n) => n.id));
  const strictEdges = filter.strictEdges !== false;
  const edges = graph.edges.filter((e) =>
    strictEdges ? keepIds.has(e.from) && keepIds.has(e.to) : keepIds.has(e.from) || keepIds.has(e.to)
  );

  const facets: LatticeFacetCounts = {
    roles: emptyRoleCounts(),
    layers: emptyLayerCounts(),
    tools: {},
    groups: {},
  };

  for (const coords of Object.values(coordinatesById)) {
    for (const r of coords.roles) facets.roles[r] += 1;
    facets.layers[coords.layer] += 1;
    facets.tools[coords.tool] = (facets.tools[coords.tool] ?? 0) + 1;
    facets.groups[coords.group] = (facets.groups[coords.group] ?? 0) + 1;
  }

  return {
    nodes: matchedNodes,
    edges,
    coordinatesById,
    facets,
    filtered: hasRoles || hasLayers || hasTools || hasGroup,
  };
}

/**
 * Multi-axis blast-radius query returning upstream/downstream reachable nodes
 * along with the roles, lattice layers, tool bridges, and boundary crossings hit.
 */
export function queryLatticeImpact(
  graph: GraphPayload,
  centerId: string,
  opts: { maxDepth?: number } = {}
): LatticeImpactResult {
  const maxDepth = Math.max(1, Math.min(6, opts.maxDepth ?? 2));
  const nodeById = new Map(graph.nodes.map((n) => [n.id, n]));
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

  const coordsCache = new Map<string, LatticeCoordinates>();
  const getCoords = (id: string): LatticeCoordinates | null => {
    const hit = coordsCache.get(id);
    if (hit) return hit;
    const node = nodeById.get(id);
    if (!node) return null;
    const c = inferLatticeCoordinates(node);
    coordsCache.set(id, c);
    return c;
  };

  const bfs = (adj: Map<string, string[]>) => {
    const seen = new Set<string>([centerId]);
    const queue: Array<{ id: string; depth: number }> = [{ id: centerId, depth: 0 }];
    const found: Array<{ id: string; depth: number; coordinates: LatticeCoordinates }> = [];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.depth >= maxDepth) continue;
      for (const next of adj.get(cur.id) ?? []) {
        if (seen.has(next)) continue;
        seen.add(next);
        const coords = getCoords(next);
        if (!coords) continue;
        found.push({ id: next, depth: cur.depth + 1, coordinates: coords });
        queue.push({ id: next, depth: cur.depth + 1 });
      }
    }
    return found;
  };

  const center = getCoords(centerId);
  const upstream = bfs(inc);
  const downstream = bfs(out);

  const affectedRoles = new Set<LatticeRole>(center?.roles ?? []);
  const affectedLayers = new Set<LatticeLayer>(center ? [center.layer] : []);
  const affectedTools = new Set<string>(center ? [center.tool] : []);

  for (const item of [...upstream, ...downstream]) {
    for (const r of item.coordinates.roles) affectedRoles.add(r);
    affectedLayers.add(item.coordinates.layer);
    affectedTools.add(item.coordinates.tool);
  }

  const touched = new Set<string>([centerId, ...upstream.map((u) => u.id), ...downstream.map((d) => d.id)]);
  const crossings = new Set<string>();
  for (const e of graph.edges) {
    if (!touched.has(e.from) || !touched.has(e.to)) continue;
    const fc = getCoords(e.from);
    const tc = getCoords(e.to);
    if (fc && tc && fc.layer !== tc.layer) {
      crossings.add(`${fc.layer}->${tc.layer}`);
    }
  }

  return {
    centerId,
    center,
    maxDepth,
    upstream,
    downstream,
    affectedRoles: [...affectedRoles].sort(),
    affectedLayers: [...affectedLayers].sort(),
    affectedTools: [...affectedTools].sort(),
    boundaryCrossings: [...crossings].sort(),
  };
}

function mapComponentKindToLayer(kind: string): LatticeLayer {
  switch (kind) {
    case 'port':
    case 'core_module':
    case 'cartridge':
      return 'arch';
    case 'cli':
    case 'mcp':
    case 'exporter':
    case 'view':
    case 'adapter':
    default:
      return 'code';
  }
}

/**
 * Bridge adapter projecting HAHA Workbench's own compiled `workbench.json`
 * (from `ontology/workbench/workbench.cue`) into a dogfoodable Lattice HahaDoc,
 * including `verifiedBy` test nodes and `verifies` edges.
 */
export function buildWorkbenchLatticeDoc(
  workbenchJson: WorkbenchJsonInput,
  opts: { id?: string; title?: string; now?: string } = {}
): AnyHahaDoc {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const verifyNodes = new Set<string>();
  const now = opts.now ?? workbenchJson.recordedAt ?? '2026-12-27';

  for (const comp of Object.values(workbenchJson.components)) {
    const layer = mapComponentKindToLayer(comp.kind);
    const tool = comp.kind === 'mcp' ? 'mcp' : comp.kind === 'cli' ? 'cli' : 'cue';
    const roles: LatticeRole[] = ['architect', 'dev'];
    if (comp.kind === 'view') roles.push('product');
    if (comp.kind === 'mcp') roles.push('agent');
    if (comp.kind === 'cli' || comp.kind === 'exporter') roles.push('ops');

    nodes.push({
      id: comp.id,
      kind: `workbench:${comp.kind}`,
      label: comp.name,
      subtitle: `${comp.layer} · ${comp.repoPath}`,
      meta: {
        path: comp.repoPath,
        layer,
        archLayer: comp.layer,
        tool,
        roles,
        rationaleStatus: comp.rationaleStatus,
        nonClaims: comp.nonClaims,
      },
    });

    for (const testPath of comp.verifiedBy ?? []) {
      const testId = `verify:${testPath}`;
      if (!verifyNodes.has(testId)) {
        verifyNodes.add(testId);
        nodes.push({
          id: testId,
          kind: 'verify:test',
          label: testPath.split('/').pop() ?? testPath,
          subtitle: testPath,
          meta: {
            path: testPath,
            layer: 'verify',
            tool: testPath.endsWith('.py') ? 'shacl' : 'vitest',
            roles: ['qa', 'dev'],
          },
        });
      }
      edges.push({
        id: `verifies:${testId}->${comp.id}`,
        from: testId,
        to: comp.id,
        kind: 'verifies',
        label: 'verifies',
      });
    }
  }

  (workbenchJson.edges ?? []).forEach((edge, idx) => {
    edges.push({
      id: `wb_edge_${idx + 1}`,
      from: edge.from,
      to: edge.to,
      kind: edge.type,
      label: edge.type,
      meta: edge.rationale ? { rationale: edge.rationale } : undefined,
    });
  });

  const validIds = new Set(nodes.map((n) => n.id));
  const validEdges = edges.filter((e) => validIds.has(e.from) && validIds.has(e.to));

  return {
    envelope: {
      schemaVersion: '0.1',
      id: opts.id ?? 'haha-workbench-lattice',
      title: opts.title ?? 'HAHA Workbench Self-Lattice (Dogfood)',
      kind: 'graph',
      cartridges: ['generic', 'placid-sdlc'],
      time: { recordedAt: now },
      evidence: [],
      source: {
        codec: 'placid-lattice',
        originPath: 'src/web/generated/workbench.json',
        importedAt: now,
      },
      meta: {
        schemaVersion: workbenchJson.schemaVersion ?? '0.1.0',
        componentCount: Object.keys(workbenchJson.components).length,
        verifyNodeCount: verifyNodes.size,
      },
    },
    payload: {
      kind: 'graph',
      nodes,
      edges: validEdges,
      suggestedView: 'matrix',
    },
  };
}
