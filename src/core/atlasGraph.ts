/**
 * Pure, zero-dependency projector from HAHA compiled ontology JSONs
 * into standard HahaDoc<GraphPayload>, plus deterministic layered layout.
 * ZERO external runtime deps and ZERO domain-specific visual styling.
 */
import type { ConfidenceLevel, HahaDoc, LayoutDoc, LayoutNodeState } from './envelope.js';
import type { EdgeSemantic, GraphEdge, GraphNode, GraphPayload, NodeArchetype } from './payloads.js';

export type AtlasGraphScope =
  | 'atlas'
  | 'workbench'
  | 'pipeline'
  | 'skins'
  | 'verification'
  | 'modeling'
  | 'sources'
  | 'all';

export interface AtlasGraphInput {
  atlas?: {
    schemaVersion?: string;
    dimensions?: Record<string, AtlasEntityLike>;
    lenses?: Record<string, AtlasEntityLike>;
    domains?: Record<string, AtlasEntityLike>;
    contexts?: Record<string, AtlasEntityLike>;
    workbenches?: Record<string, AtlasEntityLike>;
    entries?: Record<string, AtlasEntityLike>;
    constraints?: Record<string, { label?: string; description?: string; rationaleStatus?: string }>;
    edges?: AtlasEdgeLike[];
  };
  workbench?: {
    components?: Record<string, { id: string; name: string; kind: string; layer: string; summary?: string; nonClaims?: string; rationaleStatus?: string; verifiedBy?: string[] }>;
    edges?: AtlasEdgeLike[];
  };
  pipeline?: {
    stages?: Record<string, { id: string; order: number; name: string; summary?: string; owner?: string; failureModes?: string[]; nonClaims?: string }>;
    adapters?: Record<string, { id: string; name: string; scriptPath: string; sourceId: string; failureModes?: string[]; nonClaims?: string }>;
    edges?: AtlasEdgeLike[];
  };
  skins?: {
    channels?: Record<string, { id: string; name: string; summary?: string }>;
    packs?: Record<string, { id: string; name: string; schemaVersion: string; layoutMode: string; channelsUsed?: string[]; rationaleStatus?: string; nonClaims?: string }>;
    edges?: AtlasEdgeLike[];
  };
  verificationTools?: {
    d1Id?: string;
    d1Name?: string;
    d2Families?: Record<string, { id: string; name: string; summary?: string }>;
    tools?: Record<string, ArenaToolLike>;
    edges?: AtlasEdgeLike[];
  };
  modelingSystems?: {
    d1Id?: string;
    d1Name?: string;
    d2Families?: Record<string, { id: string; name: string; summary?: string }>;
    tools?: Record<string, ArenaToolLike>;
    edges?: AtlasEdgeLike[];
  };
  sources?: {
    sources?: Record<string, SourceLike>;
    sourceEdges?: AtlasEdgeLike[];
    knownUncoveredGaps?: Array<{ target: string; severity: string; note: string }>;
  };
}

interface AtlasEntityLike {
  kind?: string;
  label?: string;
  summary?: string;
  rationaleStatus?: string;
  nonClaims?: string;
  facets?: string[];
  embedsDimensions?: string[];
  appliesLenses?: string[];
  implementedBy?: string[];
}

interface ArenaToolLike {
  id: string;
  name: string;
  summary?: string;
  d2Family?: string;
  d3Paradigms?: string[];
  depth?: string;
  pool?: string;
  maturity?: string;
  evidenceKind?: string;
  rationaleStatus?: string;
  verificationTier?: string;
  formalismKind?: string;
  modelingPurpose?: string;
  servesDomains?: string[];
  appliesLenses?: string[];
  repoAdoption?: string;
  spdxLicense?: string;
  latestVersion?: string;
  surfaces?: string[];
}

interface SourceLike {
  id: string;
  name: string;
  summary?: string;
  sourceKind?: string;
  authorityLevel?: string;
  communityAcceptance?: string;
  rationaleStatus?: string;
  evidenceKind?: string;
  lastPulledAt?: string;
  sourceModifiedAt?: string;
  coversArenas?: string[];
  coversD2Families?: string[];
  doesNotCover?: string[];
}

interface AtlasEdgeLike {
  from: string;
  to: string;
  type: string;
  rationale?: string;
}

export interface ProjectAtlasGraphOptions {
  /** Include nodes with zero incident edges (default true for complete honesty). */
  includeIsolated?: boolean;
  /** Include knownUncoveredGaps as explicit gap nodes in `sources` / `all` scopes. */
  includeGaps?: boolean;
}

const EDGE_SEMANTIC_MAP: Record<string, EdgeSemantic> = {
  applies_lens: 'constrains',
  spans_domains: 'part_of',
  embeds_dimension: 'part_of',
  complemented_by: 'relates',
  distinguished_from: 'relates',
  implemented_by: 'derives',
  backend_of: 'depends_on',
  feeds_metadata_into: 'derives',
  compares_with: 'relates',
  overlaps_with: 'relates',
  supersedes: 'derives',
  bridges_to: 'relates',
  validates: 'constrains',
  governs: 'governs',
  part_of: 'part_of',
  inherits: 'inherits',
  depends_on: 'depends_on',
};

function confidenceForStatus(rationaleStatus?: string, evidenceKind?: string): {
  confidence: ConfidenceLevel;
  epistemicMark: 'measured' | 'reported' | 'estimated' | 'modelled' | 'gap';
} {
  if (evidenceKind === 'primary_source_read' || evidenceKind === 'live_cli_run' || evidenceKind === 'upstream_api') {
    return { confidence: 'observed', epistemicMark: 'measured' };
  }
  if (rationaleStatus === 'verified') {
    return { confidence: 'observed', epistemicMark: 'measured' };
  }
  if (evidenceKind === 'secondary_only') {
    return { confidence: 'surveyed', epistemicMark: 'reported' };
  }
  if (evidenceKind === 'unverified_seed' || rationaleStatus === 'unverified_seed') {
    return { confidence: 'estimated', epistemicMark: 'estimated' };
  }
  return { confidence: 'unknown', epistemicMark: 'gap' };
}

function edgeSemanticFor(type: string): EdgeSemantic {
  return EDGE_SEMANTIC_MAP[type] ?? 'relates';
}

function humanizeEdgeType(type: string): string {
  return type.replace(/_/g, ' ');
}

function titleForScope(scope: AtlasGraphScope): string {
  switch (scope) {
    case 'atlas':
      return 'HAHA Core Ontology Atlas';
    case 'workbench':
      return 'HAHA Workbench · Functional Self-Ontology';
    case 'pipeline':
      return 'Pipeline Stages & Adapters';
    case 'skins':
      return 'VisualSkin v0.2 Registry & Channels';
    case 'verification':
      return 'Arena #1 · Verification Tools';
    case 'modeling':
      return 'Arena #2 · Modeling & Simulation Systems';
    case 'sources':
      return 'Source Metaregistry & Uncovered Gaps';
    case 'all':
      return 'HAHA Full Compiled Ontology Graph';
  }
}

function familyRank(d2?: string): number {
  if (!d2) return 0;
  const m = /^D2\.(\d+)/.exec(d2);
  return m ? Number(m[1]) : 0;
}

export function projectAtlasGraph(
  input: AtlasGraphInput,
  scope: AtlasGraphScope = 'atlas',
  options: ProjectAtlasGraphOptions = {}
): HahaDoc<GraphPayload> {
  const includeIsolated = options.includeIsolated ?? true;
  const includeGaps = options.includeGaps ?? true;

  const nodeMap = new Map<string, GraphNode>();
  const edges: GraphEdge[] = [];
  const edgeSeen = new Set<string>();

  const addNode = (node: GraphNode) => {
    if (!nodeMap.has(node.id)) nodeMap.set(node.id, node);
  };

  const addEdge = (from: string, to: string, type: string, rationale?: string, epistemicMark?: string) => {
    const key = `${from}|${type}|${to}`;
    if (edgeSeen.has(key)) return;
    edgeSeen.add(key);
    edges.push({
      id: `e:${edges.length + 1}:${type}`,
      from,
      to,
      kind: type,
      label: humanizeEdgeType(type),
      semantic: edgeSemanticFor(type),
      directed: true,
      confidence: epistemicMark === 'measured' ? 'observed' : epistemicMark === 'reported' ? 'surveyed' : 'estimated',
      meta: {
        edgeKey: type,
        epistemicMark: epistemicMark ?? (type === 'distinguished_from' ? 'reported' : 'measured'),
        rationale,
        ontologyTermId: type,
      },
    });
  };

  const wantAtlas = scope === 'atlas' || scope === 'all';
  const wantWorkbench = scope === 'workbench' || scope === 'all';
  const wantPipeline = scope === 'pipeline' || scope === 'all';
  const wantSkins = scope === 'skins' || scope === 'all';
  const wantVt = scope === 'verification' || scope === 'all';
  const wantMs = scope === 'modeling' || scope === 'all';
  const wantSrc = scope === 'sources' || scope === 'all';

  if (wantWorkbench && input.workbench) {
    const kindLayer = (k: string): number =>
      k === 'core_module' ? 0 : k === 'port' ? 1 : k === 'cartridge' || k === 'adapter' ? 2 : k === 'view' ? 3 : 4;
    const markForKind = (k: string): string =>
      k === 'cli' || k === 'mcp' || k === 'exporter' ? 'exporter' : k;
    for (const c of Object.values(input.workbench.components ?? {})) {
      const cf = confidenceForStatus(c.rationaleStatus);
      addNode({
        id: c.id,
        kind: markForKind(c.kind),
        archetype: c.kind === 'port' ? 'relator' : 'entity',
        level: c.layer === 'L0' ? 0 : c.layer === 'L2' ? 1 : 2,
        label: c.name,
        subtitle: `${c.layer} · ${c.kind.replace(/_/g, ' ')}`,
        confidence: cf.confidence,
        meta: {
          markKey: markForKind(c.kind),
          posture: cf.epistemicMark === 'measured' ? 'verified' : 'seed',
          epistemicMark: cf.epistemicMark,
          ontologyTermId: c.id,
          layer: kindLayer(c.kind),
          ...(c.verifiedBy?.length ? { count: c.verifiedBy.length, countUnit: 'guards' } : {}),
        },
      });
    }
    for (const e of input.workbench.edges ?? []) {
      addEdge(e.from, e.to, e.type, e.rationale, 'measured');
    }
  }

  if (wantPipeline && input.pipeline) {
    for (const a of Object.values(input.pipeline.adapters ?? {})) {
      addNode({
        id: a.id,
        kind: 'adapter',
        archetype: 'entity',
        level: 1,
        label: a.name,
        subtitle: `source:${a.sourceId}`,
        confidence: 'observed',
        meta: {
          markKey: 'adapter',
          posture: 'pulled',
          epistemicMark: 'measured',
          ontologyTermId: a.id,
          layer: 0,
          ...(a.failureModes?.length ? { count: a.failureModes.length, countUnit: 'modes' } : {}),
        },
      });
    }
    for (const s of Object.values(input.pipeline.stages ?? {})) {
      addNode({
        id: s.id,
        kind: 'stage',
        archetype: s.owner === 'human_review' ? 'rule' : 'stock',
        level: 0,
        label: s.name,
        subtitle: (s.owner ?? 'pipeline').replace(/_/g, ' '),
        confidence: 'observed',
        meta: {
          markKey: 'stage',
          posture: s.owner === 'human_review' ? 'rule' : 'verified',
          epistemicMark: 'measured',
          ontologyTermId: s.id,
          layer: s.order,
          ...(s.failureModes?.length ? { count: s.failureModes.length, countUnit: 'modes' } : {}),
        },
      });
    }
    for (const e of input.pipeline.edges ?? []) {
      addEdge(e.from, e.to, e.type, e.rationale, 'measured');
    }
  }

  if (wantSkins && input.skins) {
    for (const ch of Object.values(input.skins.channels ?? {})) {
      addNode({
        id: ch.id,
        kind: 'channel',
        archetype: 'atom',
        level: 1,
        label: ch.name,
        subtitle: ch.summary ?? '',
        confidence: 'observed',
        meta: {
          markKey: 'channel',
          posture: 'verified',
          epistemicMark: 'measured',
          ontologyTermId: ch.id,
          layer: 1,
        },
      });
    }
    for (const p of Object.values(input.skins.packs ?? {})) {
      const cf = confidenceForStatus(p.rationaleStatus);
      addNode({
        id: p.id,
        kind: 'skin',
        archetype: 'entity',
        level: 0,
        label: p.name,
        subtitle: `v${p.schemaVersion} · ${p.layoutMode}`,
        confidence: cf.confidence,
        meta: {
          markKey: 'skin',
          posture: cf.epistemicMark === 'measured' ? 'verified' : 'seed',
          epistemicMark: cf.epistemicMark,
          ontologyTermId: p.id,
          layer: 0,
          ...(p.channelsUsed?.length ? { count: p.channelsUsed.length, countUnit: 'channels' } : {}),
        },
      });
    }
    for (const e of input.skins.edges ?? []) {
      addEdge(e.from, e.to, e.type, e.rationale, 'measured');
    }
  }

  if (wantAtlas && input.atlas) {
    const a = input.atlas;
    const addSection = (
      records: Record<string, AtlasEntityLike> | undefined,
      kind: string,
      archetype: NodeArchetype,
      level: number,
      layerIndex: number
    ) => {
      if (!records) return;
      for (const [id, item] of Object.entries(records)) {
        const cf = confidenceForStatus(item.rationaleStatus);
        const count =
          item.facets?.length ??
          item.implementedBy?.length ??
          item.appliesLenses?.length ??
          item.embedsDimensions?.length;
        addNode({
          id,
          kind,
          archetype,
          level,
          label: item.label ?? id,
          subtitle: item.summary ?? '',
          confidence: cf.confidence,
          meta: {
            markKey: kind,
            posture: cf.epistemicMark === 'measured' ? 'verified' : 'seed',
            epistemicMark: cf.epistemicMark,
            ontologyTermId: id,
            layer: layerIndex,
            ...(count && count > 0 ? { count, countUnit: item.facets ? 'facets' : item.implementedBy ? 'files' : 'links' } : {}),
          },
        });
      }
    };

    addSection(a.dimensions, 'dimension', 'atom', 2, 0);
    addSection(a.lenses, 'lens', 'relator', 1, 1);
    addSection(a.domains, 'domain', 'container', 0, 2);
    addSection(a.contexts, 'research_context', 'container', 0, 3);
    addSection(a.workbenches, 'workbench', 'entity', 1, 4);
    addSection(a.entries, 'entry', 'entity', 2, 5);
    if (a.constraints) {
      for (const [id, item] of Object.entries(a.constraints)) {
        addNode({
          id,
          kind: 'constraint',
          archetype: 'rule',
          level: 2,
          label: item.label ?? id,
          subtitle: item.description ?? '',
          confidence: 'observed',
          meta: {
            markKey: 'constraint',
            posture: 'rule',
            epistemicMark: 'measured',
            ontologyTermId: id,
            layer: 6,
          },
        });
      }
    }

    for (const e of a.edges ?? []) {
      addEdge(e.from, e.to, e.type, e.rationale, 'measured');
    }
  }

  if (wantVt && input.verificationTools) {
    const vt = input.verificationTools;
    for (const t of Object.values(vt.tools ?? {})) {
      const cf = confidenceForStatus(t.rationaleStatus, t.evidenceKind);
      const posture =
        t.pool === 'archived'
          ? 'archived'
          : t.pool === 'newcomers'
            ? 'newcomer'
            : cf.epistemicMark === 'measured'
              ? 'verified'
              : 'seed';
      addNode({
        id: t.id,
        kind: 'tool',
        archetype: t.pool === 'newcomers' ? 'rule' : 'entity',
        level: t.pool === 'core' ? 1 : 2,
        label: t.name,
        subtitle: [t.d2Family, t.verificationTier, t.spdxLicense].filter(Boolean).join(' · '),
        confidence: cf.confidence,
        meta: {
          markKey: 'tool',
          posture,
          epistemicMark: cf.epistemicMark,
          ontologyTermId: t.id,
          pool: t.pool,
          d2Family: t.d2Family,
          layer: familyRank(t.d2Family),
          ...(t.surfaces?.length ? { count: t.surfaces.length, countUnit: 'surfaces' } : {}),
        },
      });
    }
    for (const e of vt.edges ?? []) {
      addEdge(e.from, e.to, e.type, e.rationale, e.type === 'complemented_by' ? 'measured' : 'reported');
    }
  }

  if (wantMs && input.modelingSystems) {
    const ms = input.modelingSystems;
    for (const t of Object.values(ms.tools ?? {})) {
      const cf = confidenceForStatus(t.rationaleStatus, t.evidenceKind);
      const posture =
        t.pool === 'archived'
          ? 'archived'
          : t.pool === 'newcomers'
            ? 'newcomer'
            : cf.epistemicMark === 'measured'
              ? 'verified'
              : 'seed';
      addNode({
        id: t.id,
        kind: 'model',
        archetype: t.formalismKind === 'graphical_notation' ? 'stock' : 'entity',
        level: t.pool === 'core' ? 1 : 2,
        label: t.name,
        subtitle: [t.d2Family, t.formalismKind?.replace(/_/g, ' '), t.spdxLicense].filter(Boolean).join(' · '),
        confidence: cf.confidence,
        meta: {
          markKey: 'model',
          posture,
          epistemicMark: cf.epistemicMark,
          ontologyTermId: t.id,
          pool: t.pool,
          d2Family: t.d2Family,
          layer: familyRank(t.d2Family),
          ...(t.servesDomains?.length ? { count: t.servesDomains.length, countUnit: 'domains' } : {}),
        },
      });
    }
    for (const e of ms.edges ?? []) {
      addEdge(e.from, e.to, e.type, e.rationale, e.type === 'implemented_by' ? 'measured' : 'reported');
    }
  }

  if (wantSrc && input.sources) {
    const sr = input.sources;
    for (const s of Object.values(sr.sources ?? {})) {
      const cf = confidenceForStatus(s.rationaleStatus, s.evidenceKind);
      const isPulled = Boolean(s.lastPulledAt);
      addNode({
        id: s.id,
        kind: 'source',
        archetype: 'stock',
        level: isPulled ? 0 : 1,
        label: s.name,
        subtitle: [s.sourceKind?.replace(/_/g, ' '), isPulled ? `pulled ${s.lastPulledAt}` : 'unpulled'].filter(Boolean).join(' · '),
        confidence: cf.confidence,
        meta: {
          markKey: 'source',
          posture: isPulled ? 'pulled' : 'unpulled',
          epistemicMark: cf.epistemicMark,
          ontologyTermId: s.id,
          layer: isPulled ? 0 : 1,
          ...(s.doesNotCover?.length ? { count: s.doesNotCover.length, countUnit: 'non-cover' } : {}),
        },
      });
    }
    for (const e of sr.sourceEdges ?? []) {
      addEdge(e.from, e.to, e.type, e.rationale, 'measured');
    }
    if (includeGaps) {
      (sr.knownUncoveredGaps ?? []).forEach((g, idx) => {
        const gapId = `gap:${g.target || idx}`;
        addNode({
          id: gapId,
          kind: 'gap',
          archetype: 'slot',
          level: 2,
          label: `Gap: ${g.target}`,
          subtitle: g.note,
          confidence: 'unknown',
          meta: {
            markKey: 'gap',
            posture: 'gap',
            epistemicMark: 'gap',
            ontologyTermId: gapId,
            layer: 2,
          },
        });
      });
    }
  }

  // Pull referenced cross-arena endpoint nodes (e.g. Arena #2 -> Arena #1 bridge edges) so zero declared relations are silently dropped.
  for (const e of edges) {
    for (const endId of [e.from, e.to]) {
      if (nodeMap.has(endId)) continue;
      const vtTool = input.verificationTools?.tools?.[endId];
      if (vtTool) {
        const cf = confidenceForStatus(vtTool.rationaleStatus, vtTool.evidenceKind);
        addNode({
          id: vtTool.id,
          kind: 'tool',
          archetype: vtTool.pool === 'newcomers' ? 'rule' : 'entity',
          level: 2,
          label: vtTool.name,
          subtitle: [vtTool.d2Family, 'Arena #1 bridge', vtTool.verificationTier].filter(Boolean).join(' · '),
          confidence: cf.confidence,
          meta: {
            markKey: 'tool',
            posture: vtTool.pool === 'newcomers' ? 'newcomer' : cf.epistemicMark === 'measured' ? 'verified' : 'seed',
            epistemicMark: cf.epistemicMark,
            ontologyTermId: vtTool.id,
            crossArena: true,
            layer: 7,
          },
        });
      }
      const msTool = input.modelingSystems?.tools?.[endId];
      if (msTool && !nodeMap.has(endId)) {
        const cf = confidenceForStatus(msTool.rationaleStatus, msTool.evidenceKind);
        addNode({
          id: msTool.id,
          kind: 'model',
          archetype: 'entity',
          level: 2,
          label: msTool.name,
          subtitle: [msTool.d2Family, 'Arena #2 bridge'].filter(Boolean).join(' · '),
          confidence: cf.confidence,
          meta: {
            markKey: 'model',
            posture: cf.epistemicMark === 'measured' ? 'verified' : 'seed',
            epistemicMark: cf.epistemicMark,
            ontologyTermId: msTool.id,
            crossArena: true,
            layer: 7,
          },
        });
      }
    }
  }

  // Filter edges so every endpoint exists in the projected node set
  const validEdges = edges.filter((e) => nodeMap.has(e.from) && nodeMap.has(e.to));
  let finalNodes = [...nodeMap.values()];
  if (!includeIsolated) {
    const connected = new Set<string>();
    for (const e of validEdges) {
      connected.add(e.from);
      connected.add(e.to);
    }
    finalNodes = finalNodes.filter((n) => connected.has(n.id));
  }

  const ontologyTerms = finalNodes.map((n) => ({ id: n.id, label: n.label }));
  for (const t of new Set(validEdges.map((e) => e.kind ?? e.semantic ?? 'relates'))) {
    ontologyTerms.push({ id: t, label: humanizeEdgeType(t) });
  }

  return {
    envelope: {
      schemaVersion: '0.1',
      id: `ontology:${scope}`,
      title: titleForScope(scope),
      kind: 'graph',
      description: `Compiled live graph projection (${finalNodes.length} nodes, ${validEdges.length} typed edges) from ontology/ generated JSONs.`,
      tags: ['ontology', scope, 'compiled'],
      observer: {
        observerId: 'haha:atlas-graph-projector',
        versionTag: '0.1.0',
        lens: scope,
        boundaryNote: 'Reflects exact compiled ontology JSONs; unverified_seed items render with hatched/estimated ink and never claim measured status.',
      },
      confidence: 'observed',
      evidence: [
        {
          label: 'Compiled CUE ontology projections',
          ref: `ontology/generated/${scope === 'all' ? 'atlas' : scope}.jsonld`,
          note: 'Generated directly from CUE source-of-truth via scripts/build-atlas-projections.mjs.',
        },
      ],
      meta: {
        hasSim: false,
        ontologyScope: scope,
        ontologyTerms,
        nonClaims: [
          'Edge count reflects declared typed relations in ontology/*.cue, not exhaustive real-world dependencies.',
          'Items marked estimated/hatched carry unverified_seed or secondary_only evidence status.',
        ],
      },
    },
    payload: {
      kind: 'graph',
      arrangement: scope === 'atlas' ? 'dag-lr' : 'dag-tb',
      nodes: finalNodes,
      edges: validEdges,
    },
  };
}

export interface ComputedNodeBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ComputedGraphGeometry {
  pos: Record<string, ComputedNodeBox>;
  vw: number;
  vh: number;
  usedLayoutDoc: boolean;
}

/**
 * Deterministic layered graph layout that:
 * 1) Honors real `LayoutDoc` coordinates (from ELK.js or user pins) first whenever present.
 * 2) Otherwise arranges nodes cleanly by explicit `meta.layer` / topological rank / `level`
 *    along `direction` ('LR' | 'TB') — never a blind idx % 3 grid.
 */
export function computeGraphGeometry(
  graph: GraphPayload,
  layout: LayoutDoc | null | undefined,
  options: {
    direction?: 'LR' | 'TB';
    nodeWidth?: number;
    nodeHeight?: number;
    rankGap?: number;
    nodeGap?: number;
    maxPerLine?: number;
  } = {}
): ComputedGraphGeometry {
  const nodeWidth = options.nodeWidth ?? 186;
  const nodeHeight = options.nodeHeight ?? 108;
  const rankGap = options.rankGap ?? 82;
  const nodeGap = options.nodeGap ?? 36;
  const direction = options.direction ?? (graph.arrangement === 'dag-lr' ? 'LR' : 'TB');
  const maxPerLine = options.maxPerLine ?? (direction === 'LR' ? 6 : 6);
  const pad = 48;

  const pos: Record<string, ComputedNodeBox> = {};
  const layoutNodes = layout?.nodes ?? {};
  let layoutHitCount = 0;
  for (const n of graph.nodes) {
    if (layoutNodes[n.id]) layoutHitCount += 1;
  }

  // If the supplied LayoutDoc covers at least half the nodes, honor its real coordinates
  if (graph.nodes.length > 0 && layoutHitCount >= Math.max(1, Math.ceil(graph.nodes.length * 0.5))) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of graph.nodes) {
      const ln: LayoutNodeState | undefined = layoutNodes[n.id];
      if (ln && typeof ln.x === 'number' && typeof ln.y === 'number') {
        const w = ln.w ?? nodeWidth;
        const h = ln.h ?? nodeHeight;
        pos[n.id] = { x: ln.x, y: ln.y, w, h };
        minX = Math.min(minX, ln.x);
        minY = Math.min(minY, ln.y);
        maxX = Math.max(maxX, ln.x + w);
        maxY = Math.max(maxY, ln.y + h);
      }
    }
    if (minX !== Infinity) {
      const shiftX = pad - minX;
      const shiftY = pad - minY;
      for (const box of Object.values(pos)) {
        box.x += shiftX;
        box.y += shiftY;
      }
      // Place any unlaid-out stragglers below the main canvas cleanly
      const missing = graph.nodes.filter((n) => !pos[n.id]);
      let nextY = maxY - minY + pad + rankGap;
      missing.forEach((n, idx) => {
        const col = idx % maxPerLine;
        const row = Math.floor(idx / maxPerLine);
        pos[n.id] = { x: pad + col * (nodeWidth + nodeGap), y: nextY + row * (nodeHeight + nodeGap), w: nodeWidth, h: nodeHeight };
      });
      const finalMaxY = missing.length > 0
        ? nextY + Math.ceil(missing.length / maxPerLine) * (nodeHeight + nodeGap) + pad
        : maxY - minY + pad * 2;
      return {
        pos,
        vw: Math.max(640, maxX - minX + pad * 2),
        vh: Math.max(400, finalMaxY),
        usedLayoutDoc: true,
      };
    }
  }

  // Pure topological / layer ranking fallback
  const hasExplicitLayer = graph.nodes.some((n) => typeof n.meta?.layer === 'number');
  const rank = new Map<string, number>();

  if (hasExplicitLayer) {
    for (const n of graph.nodes) {
      rank.set(n.id, typeof n.meta?.layer === 'number' ? (n.meta.layer as number) : (n.level ?? 0));
    }
  } else {
    // Longest-path DAG ranking (cycle-safe)
    const inDeg = new Map<string, number>();
    const outAdj = new Map<string, string[]>();
    for (const n of graph.nodes) {
      inDeg.set(n.id, 0);
      outAdj.set(n.id, []);
      rank.set(n.id, 0);
    }
    for (const e of graph.edges) {
      if (!inDeg.has(e.from) || !inDeg.has(e.to) || e.from === e.to) continue;
      if (e.meta?.isSignal) continue;
      outAdj.get(e.from)!.push(e.to);
      inDeg.set(e.to, (inDeg.get(e.to) ?? 0) + 1);
    }
    const queue: string[] = [];
    for (const [id, deg] of inDeg.entries()) {
      if (deg === 0) queue.push(id);
    }
    const visited = new Set<string>();
    const maxRankCap = Math.max(1, Math.min(graph.nodes.length, 10));
    while (queue.length > 0) {
      const u = queue.shift()!;
      if (visited.has(u)) continue;
      visited.add(u);
      const rU = rank.get(u) ?? 0;
      for (const v of outAdj.get(u) ?? []) {
        if ((rank.get(v) ?? 0) < rU + 1 && rU + 1 < maxRankCap) {
          rank.set(v, rU + 1);
        }
        const nextDeg = (inDeg.get(v) ?? 1) - 1;
        inDeg.set(v, nextDeg);
        if (nextDeg <= 0) queue.push(v);
      }
    }
    // Break cycles cleanly: rank any unvisited node after its earlier-indexed predecessors
    const idxMap = new Map<string, number>();
    graph.nodes.forEach((n, idx) => idxMap.set(n.id, idx));
    const distinctLevels = new Set(graph.nodes.map((n) => n.level ?? 0)).size;
    graph.nodes.forEach((n, idx) => {
      if (visited.has(n.id)) return;
      if (distinctLevels > 1) {
        rank.set(n.id, Math.min(maxRankCap - 1, Math.max(rank.get(n.id) ?? 0, n.level ?? 0)));
      } else {
        const fwdPreds = graph.edges
          .filter((e) => !e.meta?.isSignal && e.to === n.id && (idxMap.get(e.from) ?? 0) < idx)
          .map((e) => (rank.get(e.from) ?? 0) + 1);
        const r = fwdPreds.length > 0 ? Math.max(...fwdPreds) : (idx === 0 ? 0 : (rank.get(graph.nodes[idx - 1]!.id) ?? 0) + 1);
        rank.set(n.id, Math.min(maxRankCap - 1, r));
      }
    });
  }

  // Group into sorted layers and split huge layers cleanly into wrapped sub-lines
  const buckets = new Map<number, GraphNode[]>();
  for (const n of graph.nodes) {
    const r = rank.get(n.id) ?? 0;
    const arr = buckets.get(r) ?? [];
    arr.push(n);
    buckets.set(r, arr);
  }
  const sortedRanks = [...buckets.keys()].sort((a, b) => a - b);

  // One light barycenter pass inside each layer to pull connected nodes closer
  const orderInLayer = new Map<string, number>();
  for (const r of sortedRanks) {
    buckets.get(r)!.forEach((n, idx) => orderInLayer.set(n.id, idx));
  }
  for (const r of sortedRanks) {
    const list = buckets.get(r)!;
    list.sort((a, b) => {
      const degScore = (id: string) => {
        const neighbors = graph.edges
          .filter((e) => (e.from === id || e.to === id) && (rank.get(e.from === id ? e.to : e.from) ?? r) !== r)
          .map((e) => orderInLayer.get(e.from === id ? e.to : e.from) ?? 0);
        if (neighbors.length === 0) return orderInLayer.get(id) ?? 0;
        return neighbors.reduce((s, v) => s + v, 0) / neighbors.length;
      };
      return degScore(a.id) - degScore(b.id);
    });
    list.forEach((n, idx) => orderInLayer.set(n.id, idx));
  }

  // Build wrapped bands per rank
  const bands: GraphNode[][] = [];
  for (const r of sortedRanks) {
    const list = buckets.get(r)!;
    for (let i = 0; i < list.length; i += maxPerLine) {
      bands.push(list.slice(i, i + maxPerLine));
    }
  }

  const maxBandLen = bands.reduce((m, b) => Math.max(m, b.length), 1);

  if (direction === 'LR') {
    const totalCross = maxBandLen * nodeHeight + Math.max(0, maxBandLen - 1) * nodeGap;
    bands.forEach((band, bIdx) => {
      const bandCross = band.length * nodeHeight + Math.max(0, band.length - 1) * nodeGap;
      const startY = pad + (totalCross - bandCross) / 2;
      const x = pad + bIdx * (nodeWidth + rankGap);
      band.forEach((n, i) => {
        pos[n.id] = { x, y: startY + i * (nodeHeight + nodeGap), w: nodeWidth, h: nodeHeight };
      });
    });
    return {
      pos,
      vw: Math.max(640, pad * 2 + bands.length * nodeWidth + Math.max(0, bands.length - 1) * rankGap),
      vh: Math.max(400, pad * 2 + totalCross),
      usedLayoutDoc: false,
    };
  }

  const totalCross = maxBandLen * nodeWidth + Math.max(0, maxBandLen - 1) * nodeGap;
  bands.forEach((band, bIdx) => {
    const bandCross = band.length * nodeWidth + Math.max(0, band.length - 1) * nodeGap;
    const startX = pad + (totalCross - bandCross) / 2;
    const y = pad + bIdx * (nodeHeight + rankGap);
    band.forEach((n, i) => {
      pos[n.id] = { x: startX + i * (nodeWidth + nodeGap), y, w: nodeWidth, h: nodeHeight };
    });
  });

  return {
    pos,
    vw: Math.max(640, pad * 2 + totalCross),
    vh: Math.max(400, pad * 2 + bands.length * nodeHeight + Math.max(0, bands.length - 1) * rankGap),
    usedLayoutDoc: false,
  };
}
