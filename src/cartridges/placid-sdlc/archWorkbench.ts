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
