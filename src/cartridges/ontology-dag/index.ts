import type { Diagnostic } from '../../core/envelope.js';
import { isGraphDoc, type AnyHahaDoc, type GraphEdge, type GraphNode, type GraphPayload } from '../../core/payloads.js';
import type { HahaCartridge } from '../../core/registry.js';

/**
 * Compute proportional node box dimensions based on hierarchical level, archetype, and weight
 * so ontologies render with real visual hierarchy instead of flat identical rectangles.
 */
export function estimateOntologyNodeSize(node: GraphNode, hasChildren: boolean): { w: number; h: number } {
  const wBoost = Math.min(80, (node.weight ?? 0) * 6);
  if (hasChildren && !node.collapsed) {
    return { w: 280 + wBoost, h: 190 };
  }
  if (node.archetype === 'container' || node.level === 0) {
    return { w: 240 + wBoost, h: 86 };
  }
  if (node.archetype === 'relator') {
    return { w: 170 + Math.min(40, wBoost), h: 64 };
  }
  if (node.archetype === 'atom' || node.archetype === 'slot' || node.archetype === 'enum' || node.level === 2) {
    return { w: 162, h: 50 };
  }
  return { w: 204 + Math.min(44, wBoost), h: 72 };
}

/**
 * Encapsulate collapsed container subtrees: hides descendants of any node in `collapsedIds`
 * and rolls up crossing edges onto the visible ancestor container with a `×N` count badge!
 */
export function projectCollapsedGraph(
  graph: GraphPayload,
  collapsedIds: ReadonlySet<string>
): {
  nodes: GraphNode[];
  edges: GraphEdge[];
  hiddenCounts: Record<string, number>;
} {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const hiddenCounts: Record<string, number> = {};

  const visibleAncestor = (id: string): string => {
    let cur = id;
    const chain: string[] = [];
    const seen = new Set<string>();
    while (cur && !seen.has(cur)) {
      seen.add(cur);
      const n = byId.get(cur);
      if (!n?.parentId || !byId.has(n.parentId)) break;
      chain.push(n.parentId);
      cur = n.parentId;
    }
    // Highest collapsed ancestor wins
    let topCollapsed: string | null = null;
    for (let i = chain.length - 1; i >= 0; i--) {
      if (collapsedIds.has(chain[i]!)) {
        topCollapsed = chain[i]!;
        break;
      }
    }
    return topCollapsed ?? id;
  };

  const visibleNodes: GraphNode[] = [];
  for (const n of graph.nodes) {
    const anc = visibleAncestor(n.id);
    if (anc !== n.id) {
      hiddenCounts[anc] = (hiddenCounts[anc] ?? 0) + 1;
      continue;
    }
    visibleNodes.push({ ...n, collapsed: collapsedIds.has(n.id) });
  }

  const rolledMap = new Map<string, { edge: GraphEdge; count: number }>();
  for (const e of graph.edges) {
    const from = visibleAncestor(e.from);
    const to = visibleAncestor(e.to);
    if (from === to) continue; // internal edge inside a collapsed container
    const isRolled = from !== e.from || to !== e.to;
    const key = isRolled ? `rolled:${from}->${to}:${e.semantic ?? e.kind ?? ''}` : e.id;
    const existing = rolledMap.get(key);
    if (!existing) {
      rolledMap.set(key, {
        edge: { ...e, id: key, from, to },
        count: 1,
      });
    } else {
      existing.count += 1;
    }
  }

  const visibleEdges = [...rolledMap.values()].map(({ edge, count }) =>
    count > 1 ? { ...edge, label: `${edge.label ? `${edge.label} ` : ''}×${count}` } : edge
  );

  return { nodes: visibleNodes, edges: visibleEdges, hiddenCounts };
}

export const ACYCLIC_ONTOLOGY_SEMANTICS = ['inherits', 'part_of', 'depends_on'] as const;

/**
 * Pure upstream/downstream reachability traversal (safe on cyclic graphs).
 * Useful for curriculum prerequisite blocking queries and SDLC blast radius.
 */
export function findReachableNodes(
  graph: GraphPayload,
  startId: string,
  direction: 'upstream' | 'downstream',
  semantics?: readonly string[]
): { visited: string[]; edges: string[]; depthByNode: Record<string, number> } {
  const allowed = semantics ? new Set(semantics) : null;
  const adj = new Map<string, Array<{ next: string; edgeId: string }>>();
  for (const e of graph.edges) {
    if (allowed && (!e.semantic || !allowed.has(e.semantic))) continue;
    const src = direction === 'downstream' ? e.from : e.to;
    const dst = direction === 'downstream' ? e.to : e.from;
    const list = adj.get(src) ?? [];
    list.push({ next: dst, edgeId: e.id });
    adj.set(src, list);
  }

  const visited: string[] = [];
  const edgeIds = new Set<string>();
  const depthByNode: Record<string, number> = { [startId]: 0 };
  const queue: Array<{ id: string; depth: number }> = [{ id: startId, depth: 0 }];
  const seen = new Set<string>([startId]);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const step of adj.get(cur.id) ?? []) {
      edgeIds.add(step.edgeId);
      if (!seen.has(step.next)) {
        seen.add(step.next);
        visited.push(step.next);
        depthByNode[step.next] = cur.depth + 1;
        queue.push({ id: step.next, depth: cur.depth + 1 });
      }
    }
  }

  return { visited, edges: [...edgeIds], depthByNode };
}

function findCycleNode(edges: GraphEdge[]): string | null {
  const adj = new Map<string, string[]>();
  for (const e of edges) {
    const list = adj.get(e.from) ?? [];
    list.push(e.to);
    adj.set(e.from, list);
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const hasCycle = (id: string): boolean => {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    for (const next of adj.get(id) ?? []) {
      if (hasCycle(next)) return true;
    }
    visiting.delete(id);
    visited.add(id);
    return false;
  };
  for (const id of adj.keys()) {
    if (hasCycle(id)) return id;
  }
  return null;
}

export function validateOntologyGraph(doc: AnyHahaDoc): Diagnostic[] {
  if (!isGraphDoc(doc)) return [];
  const diagnostics: Diagnostic[] = [];

  for (const sem of ACYCLIC_ONTOLOGY_SEMANTICS) {
    const subset = doc.payload.edges.filter((e) => e.semantic === sem);
    const cycleNode = findCycleNode(subset);
    if (cycleNode) {
      diagnostics.push({
        severity: 'error',
        code: sem === 'inherits' ? 'ontology:inheritance_cycle' : 'ontology:cycle',
        message: `Cycle detected in "${sem}" edges involving "${cycleNode}".`,
        targetId: cycleNode,
        cartridgeId: 'ontology-dag',
      });
    }
  }

  const typedCount = doc.payload.edges.filter((e) => Boolean(e.semantic)).length;
  if (doc.payload.edges.length > 0 && typedCount === 0) {
    diagnostics.push({
      severity: 'info',
      code: 'ontology:untyped_edges',
      message: 'No edges carry semantic types (inherits, part_of, constrains, derives, depends_on, governs).',
    });
  }
  return diagnostics;
}

export const ontologyDagCartridge: HahaCartridge = {
  id: 'ontology-dag',
  label: 'Ontology & Hierarchical DAG',
  version: '0.1.0',
  description: 'Variable level sizing, container encapsulation/collapse with rolled-up edges, asymmetric typed edge grammar, acyclic checks (inherits/part_of/depends_on), and reachability.',
  handlesKinds: ['graph'],
  validate: validateOntologyGraph,
};
