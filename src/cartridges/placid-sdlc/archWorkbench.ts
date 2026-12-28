/**
 * Pure-TS System Architect Mini-Workbench Engine (zero external runtime deps).
 *
 * Powers the interactive Architect workspace inside HAHA Workbench:
 *   1. ADR model & completeness validator (`createStarterAdr`, `validateAdr`)
 *   2. Real graph module path matcher (`validateModulePaths`)
 *   3. Blast-radius helper reusing `queryLatticeImpact` (`computeModuleBlastRadius`)
 *   4. Starter invariants presets (`INVARIANT_PRESETS`)
 */

import type { GraphNode, GraphPayload } from '../../core/payloads.js';
import { queryLatticeImpact, type LatticeImpactResult } from './lattice.js';

export type AdrStatus = 'proposed' | 'accepted' | 'superseded';

export interface ArchAdr {
  id: string;
  title: string;
  status: AdrStatus;
  context: string;
  decision: string;
  consequences: string;
  updatedAt?: string;
}

export interface AdrValidationResult {
  ok: boolean;
  warnings: string[];
}

export interface ModulePathMatch {
  path: string;
  matched: boolean;
  nodeId: string | null;
  nodeLabel: string | null;
  matchKind: 'exact_id' | 'exact_label' | 'meta_path' | 'substring' | 'none';
}

export const INVARIANT_PRESETS: readonly string[] = [
  'Zero external runtime deps in src/cartridges/',
  'All mutations flow through PatchOp with receipts',
  'No cross-layer imports violating dependency boundaries',
  'Backward-compatible GraphPayload schema fields',
  'Fail closed when verification evidence is missing',
];

export function createStarterAdr(title = 'Architecture Decision'): ArchAdr {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'decision';
  return {
    id: `adr:${slug}`,
    title,
    status: 'proposed',
    context: '',
    decision: '',
    consequences: '',
  };
}

export function normalizeAdr(raw: unknown, fallbackTitle = 'Architecture Decision'): ArchAdr {
  if (!raw || typeof raw !== 'object') {
    return createStarterAdr(fallbackTitle);
  }
  const obj = raw as Record<string, unknown>;
  const status: AdrStatus =
    obj.status === 'accepted' || obj.status === 'superseded' ? obj.status : 'proposed';
  return {
    id: typeof obj.id === 'string' && obj.id.trim() ? obj.id : createStarterAdr(fallbackTitle).id,
    title: typeof obj.title === 'string' && obj.title.trim() ? obj.title : fallbackTitle,
    status,
    context: typeof obj.context === 'string' ? obj.context : '',
    decision: typeof obj.decision === 'string' ? obj.decision : '',
    consequences: typeof obj.consequences === 'string' ? obj.consequences : '',
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : undefined,
  };
}

export function validateAdr(adr: ArchAdr): AdrValidationResult {
  const warnings: string[] = [];
  if (!adr.title.trim()) warnings.push('Missing ADR title.');
  if (!adr.decision.trim()) warnings.push('Missing decision summary.');
  if (!adr.consequences.trim()) warnings.push('Missing consequences / trade-offs.');
  return { ok: warnings.length === 0, warnings };
}

function getNodeMetaPath(node: GraphNode): string {
  const m = node.meta;
  if (!m) return '';
  if (typeof m.path === 'string') return m.path;
  if (typeof m.file === 'string') return m.file;
  if (typeof m.filePath === 'string') return m.filePath;
  return '';
}

export function validateModulePaths(
  graph: GraphPayload,
  modulePaths: readonly string[]
): ModulePathMatch[] {
  const cleanPaths = modulePaths.map((p) => p.trim()).filter(Boolean);
  return cleanPaths.map((rawPath) => {
    const lower = rawPath.toLowerCase();

    const exactId = graph.nodes.find((n) => n.id.toLowerCase() === lower);
    if (exactId) {
      return { path: rawPath, matched: true, nodeId: exactId.id, nodeLabel: exactId.label || exactId.id, matchKind: 'exact_id' };
    }

    const exactLabel = graph.nodes.find((n) => (n.label || '').toLowerCase() === lower);
    if (exactLabel) {
      return { path: rawPath, matched: true, nodeId: exactLabel.id, nodeLabel: exactLabel.label || exactLabel.id, matchKind: 'exact_label' };
    }

    const metaPath = graph.nodes.find((n) => {
      const mp = getNodeMetaPath(n).toLowerCase();
      return mp && (mp === lower || mp.endsWith(`/${lower}`) || lower.endsWith(`/${mp}`));
    });
    if (metaPath) {
      return { path: rawPath, matched: true, nodeId: metaPath.id, nodeLabel: metaPath.label || metaPath.id, matchKind: 'meta_path' };
    }

    const substring = graph.nodes.find((n) => {
      const id = n.id.toLowerCase();
      const label = (n.label || '').toLowerCase();
      const mp = getNodeMetaPath(n).toLowerCase();
      return id.includes(lower) || label.includes(lower) || (mp && mp.includes(lower));
    });
    if (substring) {
      return { path: rawPath, matched: true, nodeId: substring.id, nodeLabel: substring.label || substring.id, matchKind: 'substring' };
    }

    return { path: rawPath, matched: false, nodeId: null, nodeLabel: null, matchKind: 'none' };
  });
}

export function computeModuleBlastRadius(
  graph: GraphPayload,
  modulePathOrId: string,
  maxDepth = 2
): LatticeImpactResult | null {
  const cappedDepth = Math.max(1, Math.min(5, Math.floor(maxDepth) || 2));
  const [match] = validateModulePaths(graph, [modulePathOrId]);
  if (!match || !match.nodeId) return null;
  return queryLatticeImpact(graph, match.nodeId, { maxDepth: cappedDepth });
}

// ── 4. Inline Architecture Rule Enforcement Engine ───────────────────────────

export type ArchRuleSeverity = 'error' | 'warning';

export interface ArchRuleCheckResult {
  id: string;
  label: string;
  severity: ArchRuleSeverity;
  passed: boolean;
  violations: string[];
  hint: string;
}

export interface ArchRuleReport {
  verdict: 'solid' | 'violated';
  passedCount: number;
  failedCount: number;
  total: number;
  scorePct: number;
  results: ArchRuleCheckResult[];
}

function findCycleSamples(graph: GraphPayload, maxSamples = 5): string[] {
  const adj = new Map<string, string[]>();
  for (const e of graph.edges) {
    if (e.from === e.to) continue; // handled separately by no-self-loops
    const list = adj.get(e.from) ?? [];
    list.push(e.to);
    adj.set(e.from, list);
  }

  const state = new Map<string, 0 | 1 | 2>(); // 0=unvisited, 1=visiting, 2=done
  const stack: string[] = [];
  const cycles: string[] = [];
  const seenKey = new Set<string>();

  const dfs = (u: string) => {
    if (cycles.length >= maxSamples) return;
    state.set(u, 1);
    stack.push(u);
    for (const v of adj.get(u) ?? []) {
      if (cycles.length >= maxSamples) break;
      const st = state.get(v) ?? 0;
      if (st === 1) {
        const idx = stack.indexOf(v);
        if (idx >= 0) {
          const cyclePath = [...stack.slice(idx), v];
          const key = cyclePath.join('->');
          if (!seenKey.has(key)) {
            seenKey.add(key);
            cycles.push(cyclePath.join(' → '));
          }
        }
      } else if (st === 0) {
        dfs(v);
      }
    }
    stack.pop();
    state.set(u, 2);
  };

  for (const node of graph.nodes) {
    if (cycles.length >= maxSamples) break;
    if ((state.get(node.id) ?? 0) === 0) dfs(node.id);
  }
  return cycles;
}

/**
 * Pure-TS inline architecture validator over the active `GraphPayload`.
 * Surfaces self-loops, dangling edges, dependency cycles, explicit graph
 * rule violations (`rule_violation` / `circular`), and unmatched module paths.
 */
export function evaluateArchitectureRules(
  graph: GraphPayload,
  impactedModules: readonly string[] = []
): ArchRuleReport {
  const nodeIds = new Set(graph.nodes.map((n) => n.id));

  // 1. No self-loops
  const selfLoops = graph.edges
    .filter((e) => e.from === e.to)
    .map((e) => `${e.from} (${e.id})`);

  // 2. No dangling edges
  const dangling = graph.edges
    .filter((e) => !nodeIds.has(e.from) || !nodeIds.has(e.to))
    .map((e) => `${e.id}: ${e.from} → ${e.to}`);

  // 3. No dependency cycles
  const cycles = findCycleSamples(graph, 5);

  // 4. No explicit rule_violation / circular edges (e.g. from Placid extractors)
  const explicitViolations = graph.edges
    .filter((e) => {
      const kind = (e.kind ?? '').toLowerCase();
      const m = e.meta as Record<string, unknown> | undefined;
      return (
        kind === 'rule_violation' ||
        kind === 'violation' ||
        kind === 'circular' ||
        m?.rule_violation === true ||
        m?.circular === true
      );
    })
    .map((e) => `${e.from} → ${e.to} [${e.kind}]`);

  // 5. All declared impactedModules resolve to real graph nodes
  const moduleMatches = impactedModules.length > 0 ? validateModulePaths(graph, impactedModules) : [];
  const unmatchedModules = moduleMatches.filter((m) => !m.matched).map((m) => m.path);

  const results: ArchRuleCheckResult[] = [
    {
      id: 'no-self-loops',
      label: 'No self-loop edges',
      severity: 'error',
      passed: selfLoops.length === 0,
      violations: selfLoops.slice(0, 8),
      hint: 'Remove edges where source and target refer to the same node.',
    },
    {
      id: 'no-dangling-edges',
      label: 'No dangling references',
      severity: 'error',
      passed: dangling.length === 0,
      violations: dangling.slice(0, 8),
      hint: 'Ensure every edge endpoint exists in graph.nodes.',
    },
    {
      id: 'no-cycles',
      label: 'Acyclic dependency graph',
      severity: 'error',
      passed: cycles.length === 0,
      violations: cycles,
      hint: 'Break circular dependencies with an interface/port boundary.',
    },
    {
      id: 'no-rule-violations',
      label: 'No flagged rule_violation / circular edges',
      severity: 'error',
      passed: explicitViolations.length === 0,
      violations: explicitViolations.slice(0, 8),
      hint: 'Inspect flagged edges reported by Placid / static analyzers.',
    },
    {
      id: 'impacted-modules-grounded',
      label: 'Impacted modules match graph nodes',
      severity: 'warning',
      passed: unmatchedModules.length === 0,
      violations: unmatchedModules.slice(0, 8),
      hint: 'Match declared paths to real nodes or promote the full repo lattice.',
    },
  ];

  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.length - passedCount;
  const hasErrorFailure = results.some((r) => r.severity === 'error' && !r.passed);
  const scorePct = Math.round((passedCount / results.length) * 100);

  return {
    verdict: hasErrorFailure || failedCount > 0 ? 'violated' : 'solid',
    passedCount,
    failedCount,
    total: results.length,
    scorePct,
    results,
  };
}

