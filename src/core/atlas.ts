/**
 * HAHA Reference Atlas — Pure, zero-dependency knowledge index aligned with `ontology/atlas.cue` (v0.3.0).
 *
 * Disjoint Axes (do NOT conflate "level" or "layer"):
 *   1. Ontology Kind (`default` | `dimension` | `lens` | `domain` | `research_context`)
 *   2. Workbench projection (`canvas` | `math` | `ontology` | `idp` | `placid`)
 *   3. EpistemicLevel (`E0` Intuition -> `E3` Formal — disjoint from `L0–L3` ArchitectureLayer)
 *   4. Universal Domain IndexingDepth (`D1`–`D5`, max 5) & VerificationTier (`V0`–`V4+`) live on separate axes.
 *
 * Purpose: Keep epistemic clarity (standards, DSLs, strength ladders, corporate/OSS export
 * formats, license & scale precautions) WITHOUT bloating the core runtime.
 */

export type AtlasLevel = 'E0' | 'E1' | 'E2' | 'E3';

export type AtlasIndexingDepth = 'D1' | 'D2' | 'D3' | 'D4' | 'D5';

export type AtlasVerificationTier = 'V0' | 'V1' | 'V2' | 'V3' | 'V4' | 'V4+';

export type AtlasOntologyKind = 'default' | 'dimension' | 'lens' | 'domain' | 'research_context';

export type AtlasRationaleStatus = 'verified' | 'unverified_seed';

export type AtlasExecutionRuntime =
  | 'ts-browser'
  | 'ts-node'
  | 'python'
  | 'rust'
  | 'julia'
  | 'wasm'
  | 'jvm'
  | 'language-agnostic';

export type AtlasToolSurface =
  | 'gui'
  | 'cli'
  | 'mcp'
  | 'api'
  | 'library'
  | 'file-format'
  | 'ci-gate'
  | 'spec-only';

export type AtlasToolRole =
  | 'core'
  | 'adapter'
  | 'sidecar'
  | 'dev-support'
  | 'authoring'
  | 'validation'
  | 'reference-only';

export type AtlasEntryKind = 'standard' | 'dsl' | 'method' | 'tool' | 'concept' | 'format';

export type AtlasStatus = 'built' | 'partial' | 'reference';

export type AtlasEcosystem = 'corporate' | 'oss' | 'open-standard' | 'both';

export type AtlasWorkbenchId = 'canvas' | 'math' | 'ontology' | 'idp' | 'placid';

export const ATLAS_ONTOLOGY_KIND_META: Record<
  AtlasOntologyKind,
  { label: string; shortLabel: string; description: string }
> = {
  default: {
    label: 'Default Cross-Domain',
    shortLabel: 'default',
    description: 'Always-on universal formats, strength ladders, and everyday tools shared across all workbenches.',
  },
  dimension: {
    label: 'Cross-Cutting Dimensions',
    shortLabel: 'dimension',
    description: 'Orthogonal universal axes (Time, Space, Observer, Confidence, Scale) — never sibling application domains.',
  },
  lens: {
    label: 'Discipline Lenses',
    shortLabel: 'lens',
    description: 'Reusable analytical frames (Systems, Decision Sciences, Knowledge/Ontology, Physics, Design/A11y) applied across domains.',
  },
  domain: {
    label: 'Application Domains',
    shortLabel: 'domain',
    description: 'Real-world subject arenas (Business, Software/SDLC, Waste/MFA, Education) where lenses and dimensions are applied.',
  },
  research_context: {
    label: 'Research Contexts',
    shortLabel: 'context',
    description: 'Multi-domain programs (e.g., Anavaratha) spanning several domains and lenses.',
  },
};

export const ATLAS_TERMINOLOGY_GUARDRAILS = [
  { token: 'D1–D5', name: 'IndexingDepth', meaning: 'Max 5 taxonomy depths for organizing any domain exhaustively.' },
  { token: 'V0–V4+', name: 'VerificationTier', meaning: 'What a verification tool proves (code · arch · CUE · OWL · MC · proof).' },
  { token: 'L0–L3', name: 'ArchitectureLayer', meaning: 'HAHA software stack layers (Core · Workbenches · Modules · Capabilities).' },
  { token: 'E0–E3', name: 'EpistemicLevel', meaning: 'Progressive epistemic rigor (Intuition · Descriptive · Structural · Formal).' },
  { token: 'M / I', name: 'WorkLayer', meaning: 'Lock Meta/Ontology (M) before refactoring Implementation (I).' },
  { token: 'IDP', name: 'Internal Developer Platform', meaning: 'A read-only Portal is one UI surface inside an IDP.' },
] as const;

export interface AtlasLevelMeta {
  id: AtlasLevel;
  label: string;
  shortLabel: string;
  description: string;
}

export const ATLAS_LEVELS: AtlasLevelMeta[] = [
  {
    id: 'E0',
    label: 'E0 · Intuition & Sketch',
    shortLabel: 'E0 Intuition',
    description: 'Metaphors, freehand sketches, sticky notes, early analogies. Great for exploration — never treat as proof.',
  },
  {
    id: 'E1',
    label: 'E1 · Descriptive & Map',
    shortLabel: 'E1 Descriptive',
    description: 'Shared vocabulary, glossaries, concept maps, swimlanes, and context boundaries.',
  },
  {
    id: 'E2',
    label: 'E2 · Structural & Typed',
    shortLabel: 'E2 Structural',
    description: 'Typed schemas, graphs, matrices, UML/ERD/LinkML, causal loops, GeoJSON, and interchange DI.',
  },
  {
    id: 'E3',
    label: 'E3 · Formal & Executable',
    shortLabel: 'E3 Formal',
    description: 'Solvers, ODEs, causality rules, Boolean minimization, SHACL/OWL reasoning, mass-balance reconciliation.',
  },
];

export interface AtlasEntry {
  id: string;
  level: AtlasLevel;
  name: string;
  kind: AtlasEntryKind;
  summary: string;
  workbenches: AtlasWorkbenchId[];
  status: AtlasStatus;
  ecosystem?: AtlasEcosystem;
  exportsTo?: string[];
  precaution?: string;
  rationaleStatus?: AtlasRationaleStatus;
  runtimeDeps?: AtlasExecutionRuntime[];
  surfaces?: AtlasToolSurface[];
  role?: AtlasToolRole;
  indexingDepth?: AtlasIndexingDepth;
}

export interface AtlasStrengthStep {
  rank: number;
  term: string;
  claim: string;
  whenToUse: string;
  watchOut?: string;
}

export interface AtlasStrengthLadder {
  id: string;
  title: string;
  context: string;
  workbenches: AtlasWorkbenchId[];
  steps: AtlasStrengthStep[];
}

export interface AtlasFormatSpec {
  format: string;
  ecosystem: AtlasEcosystem;
  direction: 'import' | 'export' | 'both';
  notes: string;
  status: AtlasStatus;
}

export interface AtlasDomain {
  id: string;
  ontologyKind: AtlasOntologyKind;
  rationaleStatus?: AtlasRationaleStatus;
  label: string;
  summary: string;
  isDefault?: boolean;
  workbenches: AtlasWorkbenchId[];
  entries: AtlasEntry[];
  strengthLadders: AtlasStrengthLadder[];
  commonFormats: AtlasFormatSpec[];
  precautions: string[];
}

export const ATLAS_DOMAINS: AtlasDomain[] = [
  {
    id: 'general',
    ontologyKind: 'default',
    rationaleStatus: 'unverified_seed',
    label: 'General (Default)',
    summary:
      'Cross-domain everyday tools, universal representations, strength ladders, and common corporate/OSS formats shared across every workbench.',
    isDefault: true,
    workbenches: ['canvas', 'math', 'ontology', 'idp', 'placid'],
    entries: [
      {
        id: 'gen-freehand',
        level: 'E0',
        name: 'Freehand Whiteboards (Excalidraw / Pen-and-Paper)',
        kind: 'tool',
        summary: 'Fast divergent sketching with zero schema friction.',
        workbenches: ['canvas'],
        status: 'built',
        ecosystem: 'oss',
        exportsTo: ['.svg', '.png', '.excalidraw'],
        precaution: 'Visual shapes carry no semantic types; do not mistake a pretty sketch for a validated model.',
      },
      {
        id: 'gen-json-canvas',
        level: 'E1',
        name: 'JSON Canvas (.canvas)',
        kind: 'standard',
        summary: 'Simple MIT spatial card-and-edge JSON format popularized by Obsidian and interoperable canvas tools.',
        workbenches: ['canvas', 'ontology'],
        status: 'built',
        ecosystem: 'open-standard',
        exportsTo: ['.canvas', '.json'],
        precaution: 'Great for portable cards/groups, too thin for typed ports, equations, or bitemporal history.',
      },
      {
        id: 'gen-mermaid',
        level: 'E1',
        name: 'Mermaid DSL',
        kind: 'dsl',
        summary: 'Lightweight text-to-diagram language rendered natively in Markdown, GitHub, and docs.',
        workbenches: ['canvas', 'ontology', 'idp', 'placid'],
        status: 'built',
        ecosystem: 'oss',
        exportsTo: ['.mmd', '.svg', '.png'],
        precaution: 'Weak for manual drag-to-pin editing and large graphs (>150 nodes turn cramped).',
      },
      {
        id: 'gen-tabular',
        level: 'E1',
        name: 'Spreadsheets & Relational Tables (Excel / CSV / Table IR)',
        kind: 'format',
        summary: 'Universal corporate & research lingua franca for rows, matrices, evals, and bulk review.',
        workbenches: ['canvas', 'math', 'ontology', 'idp', 'placid'],
        status: 'partial',
        ecosystem: 'both',
        exportsTo: ['.csv', '.xlsx', '.json'],
        precaution: 'HAHA natively models TablePayload JSON; direct .xlsx export is a planned codec so corporate reviewers never get stuck with raw JSON.',
      },
      {
        id: 'gen-graph-ir',
        level: 'E2',
        name: 'Recursive Port-Graph + Envelope (HAHA Core IR)',
        kind: 'standard',
        summary: 'Domain-free nodes, ports, parentId nesting, edges, observer frame, time range, confidence, and evidence.',
        workbenches: ['canvas', 'ontology', 'idp', 'placid'],
        status: 'built',
        ecosystem: 'oss',
        exportsTo: ['.json', '.html', '.canvas', '.mmd'],
        precaution: 'DOM graph views (@xyflow/react) degrade past ~300–500 nodes — switch to Matrix/DSM above that ceiling.',
      },
      {
        id: 'gen-d2-dot',
        level: 'E2',
        name: 'D2 / Graphviz DOT',
        kind: 'dsl',
        summary: 'Declarative text-to-diagram engines with automatic layered/hierarchical layout.',
        workbenches: ['canvas', 'ontology'],
        status: 'reference',
        ecosystem: 'oss',
        exportsTo: ['.svg', '.png', '.pdf', '.dot'],
        precaution: 'D2 itself is MPL-2.0, but its flagship TALA layout engine requires a separate commercial token (stick to ELK/dagre for pure OSS).',
      },
      {
        id: 'gen-matrix-dsm',
        level: 'E2',
        name: 'Adjacency / Design Structure Matrix (N×N DSM)',
        kind: 'method',
        summary: 'Scale-safe matrix projection showing dependencies, cycles, and clusters without spaghetti arrows.',
        workbenches: ['canvas', 'math', 'ontology', 'placid'],
        status: 'built',
        ecosystem: 'open-standard',
        exportsTo: ['.csv', '.xlsx', '.json'],
      },
      {
        id: 'gen-std-schema',
        level: 'E2',
        name: 'JSON Schema / Standard Schema v1 (Zod, Valibot, ArkType)',
        kind: 'standard',
        summary: 'Machine-checkable structural contracts shared across UI, CLI, MCP agents, and exports.',
        workbenches: ['canvas', 'math', 'ontology', 'idp', 'placid'],
        status: 'built',
        ecosystem: 'open-standard',
        exportsTo: ['.json', '.schema.json'],
      },
      {
        id: 'gen-patch-diff',
        level: 'E3',
        name: 'Atomic Patch / Semantic Diff / Receipts',
        kind: 'method',
        summary: 'Reversible ops with inverseOps, field-level semantic diffs, and deterministic content hashes.',
        workbenches: ['canvas', 'math', 'ontology', 'idp', 'placid'],
        status: 'built',
        ecosystem: 'oss',
        exportsTo: ['.json'],
        precaution: 'Prefer patch ops over full-file LLM regeneration to avoid silently erasing human edits or layout pins.',
      },
      {
        id: 'gen-oss-sketches',
        level: 'E0',
        name: 'OSS Canvas & Sketch SDKs (Quickdraw · Drawnix · Inkboard · draw.io)',
        kind: 'tool',
        summary: 'Quickdraw (MIT, ~25 kB, React/RN/JS), Drawnix (MIT mind-map/flowchart), Inkboard (MIT/Apache-2.0 Rust egui + MCP), draw.io (Apache-2.0).',
        workbenches: ['canvas'],
        status: 'reference',
        ecosystem: 'oss',
        exportsTo: ['.svg', '.png', '.pdf', '.canvas', '.drawio'],
        precaution: 'Steal Inkboard’s 4 MCP ideas (batch undo, selection awareness, delta tracking, file-mode reload); note Inkboard v0.2-rc is manually tested on Windows only so far. Excalidraw npm excludes its hosted E2EE collab server.',
      },
      {
        id: 'gen-graph-sdks',
        level: 'E2',
        name: 'Embeddable Graph SDKs (React Flow · AntV X6 · JointJS · Cytoscape.js · ELK)',
        kind: 'tool',
        summary: 'React Flow (MIT), AntV X6 (MIT), JointJS (MPL-2.0), Cytoscape.js (MIT, 10k+ nodes), ELK / elkjs (EPL-2.0 compound layout).',
        workbenches: ['canvas', 'ontology', 'placid'],
        status: 'built',
        ecosystem: 'oss',
        precaution: 'React Flow & elkjs are active here; avoid tldraw 4.0+ (license key required), AFFiNE (split MIT/MPL/EE), and heavy Eclipse GLSP unless building a full IDE.',
      },
      {
        id: 'gen-sync-portability',
        level: 'E2',
        name: 'Sync & Portability Stack (Yjs · Hocuspocus v4 · Automerge · PWA · Capacitor · Tailscale/Headscale)',
        kind: 'tool',
        summary: 'Offline CRDTs (MIT) plus static PWA / Android APK (Capacitor MIT) and $0 private WireGuard mesh (Tailscale Personal / OSS Headscale).',
        workbenches: ['canvas', 'math', 'ontology', 'idp', 'placid'],
        status: 'reference',
        ecosystem: 'oss',
        precaution: 'Deferred while solo+GitHub+account-anchored voice/HTML snapshots suffice; add only when live multi-device sync or native camera/GPS is actually needed.',
      },
      {
        id: 'gen-figma-mcp',
        level: 'E2',
        name: 'Figma MCP (use_figma + Code Connect)',
        kind: 'tool',
        summary: 'Commercial proof (Mar 2026) of bidirectional agent ⇄ live canvas editing over real design-system tokens.',
        workbenches: ['canvas'],
        status: 'reference',
        ecosystem: 'corporate',
        precaution: 'Paid/closed SaaS UI world — reference architecture only.',
      },
      {
        id: 'gen-python-sidecar',
        level: 'E3',
        name: 'Optional Python Analytics Sidecar (scipy · numpy · pandas · geopandas · pm4py)',
        kind: 'tool',
        summary: 'Offloads heavy MFA reconciliation, optimization, Excel/GIS ETL, and OCEL 2.0 mining via plain JSON contracts.',
        workbenches: ['math', 'ontology'],
        status: 'reference',
        ecosystem: 'oss',
        exportsTo: ['.json', '.csv', '.parquet', '.xlsx'],
        precaution: 'Keep strictly isolated from the TS kernel; pm4py is AGPL-3.0.',
      },
    ],
    strengthLadders: [
      {
        id: 'lad-correspondence',
        title: 'Cross-Domain Mapping Strength (Analogy → Isomorphism)',
        context: 'Prevents the "isomorphism vs. functor" trap when mapping patterns across unfamiliar fields (e.g., electromagnetism → education).',
        workbenches: ['canvas', 'math', 'ontology'],
        steps: [
          { rank: 1, term: 'Metaphor / Analogy', claim: 'Intuitive surface resemblance', whenToUse: 'Brainstorming, intuition, explanation', watchOut: 'Never draw formal conclusions from analogy alone.' },
          { rank: 2, term: 'Structural Correspondence', claim: 'Named roles & links loosely align', whenToUse: 'Exploratory cross-domain canvases and hypotheses' },
          { rank: 3, term: 'Homomorphism', claim: 'One-way structure-preserving map (may merge/lose detail)', whenToUse: 'Abstraction, coarse-graining, summaries' },
          { rank: 4, term: 'Functor', claim: 'Preserves objects AND composable arrows/transitions between categories', whenToUse: 'Mapping processes & transformations across domains without needing 1-to-1 reversibility' },
          { rank: 5, term: 'Adjunction / Galois Connection', claim: 'Best approximate round-trip between rich and simplified domains', whenToUse: 'Abstraction ⇄ concretization, specs ⇄ models' },
          { rank: 6, term: 'Natural Transformation', claim: 'Systematic, consistent translation between two functors/lenses', whenToUse: 'Comparing two competing representations of the same system' },
          { rank: 7, term: 'Isomorphism / Equivalence', claim: 'Strict, lossless, reversible 1-to-1 structural match', whenToUse: 'Only claim when you can explicitly construct and verify the inverse map' },
        ],
      },
      {
        id: 'lad-rigor',
        title: 'Diagram Rigor Ladder (Sketch → Executable Model)',
        context: 'Separates quick visual thinking from formal verifiable specs.',
        workbenches: ['canvas', 'ontology', 'math'],
        steps: [
          { rank: 1, term: 'Freehand Sketch', claim: 'Shared visual talking point', whenToUse: 'Early discovery (Excalidraw / whiteboard)' },
          { rank: 2, term: 'Informal Diagram', claim: 'Labeled boxes & arrows (no strict rules)', whenToUse: 'Slide decks, quick orientation' },
          { rank: 3, term: 'Notational Diagram', claim: 'Follows visual grammar (BPMN, C4, UML)', whenToUse: 'Consistent reading across teams/domains' },
          { rank: 4, term: 'Schema-Backed Model', claim: 'Validated structured IR separated from X/Y layout', whenToUse: 'Agent patching, diffs, multi-view projections' },
          { rank: 5, term: 'Executable / Simulated Model', claim: 'Computable invariants, equations, or transitions', whenToUse: 'QCA, ODEs, causality checks, reconciliation' },
        ],
      },
    ],
    commonFormats: [
      { format: '.xlsx / .csv', ecosystem: 'corporate', direction: 'both', notes: 'Corporate default for tables, matrices, stakeholder handoffs.', status: 'partial' },
      { format: '.svg / .pdf / .png', ecosystem: 'both', direction: 'export', notes: 'Presentations, reports, printable snapshots.', status: 'partial' },
      { format: '.html (single-file)', ecosystem: 'oss', direction: 'export', notes: 'Zero-server interactive snapshot with nudge composer.', status: 'built' },
      { format: '.json / .yaml', ecosystem: 'open-standard', direction: 'both', notes: 'Git-friendly canonical truth for agents & tools.', status: 'built' },
      { format: '.canvas (JSON Canvas)', ecosystem: 'open-standard', direction: 'both', notes: 'MIT spatial card interchange (Obsidian, etc.).', status: 'built' },
      { format: '.mmd (Mermaid)', ecosystem: 'oss', direction: 'both', notes: 'Inline Markdown / GitHub / docs diagrams.', status: 'built' },
      { format: '.drawio (XML)', ecosystem: 'oss', direction: 'both', notes: 'Ubiquitous free desktop diagram editor format.', status: 'reference' },
    ],
    precautions: [
      'Do not confuse a universal representation (Graph / Table / Field) with a complete domain workflow — domain rules and formats plug on top.',
      'License traps (late-2026): tldraw SDK 4.0+ requires a production license key; bpmn-js forbids hiding its watermark; AFFiNE has split MIT/MPL/EE licenses; pm4py is AGPL-3.0.',
      'Separate semantic model truth from X/Y geometry and UI styling ("raw vs. dressed") so re-layout never wipes meaning or comments.',
      'Always ask which strength rung a cross-domain claim actually sits on before accepting an AI label like "isomorphic", "equivalent", or "causal".',
    ],
  },
  {
    id: 'business-process',
    ontologyKind: 'domain',
    rationaleStatus: 'verified',
    label: 'Business & Operations',
    summary: 'Corporate processes, value streams, enterprise architecture, spreadsheets, and multi-object operational reality.',
    workbenches: ['canvas', 'ontology', 'math'],
    entries: [
      {
        id: 'bp-flowchart',
        level: 'E0',
        name: 'Swimlane Flowchart / SIPOC',
        kind: 'method',
        summary: 'Fast corporate overview of Suppliers, Inputs, Process, Outputs, Customers, and handoffs.',
        workbenches: ['canvas'],
        status: 'built',
        ecosystem: 'corporate',
        exportsTo: ['.svg', '.pdf', '.pptx', '.xlsx'],
        precaution: 'Hides loops, queues, rework, and informal side channels unless mapped as-is.',
      },
      {
        id: 'bp-vsm',
        level: 'E1',
        name: 'Lean Value Stream Mapping (VSM)',
        kind: 'method',
        summary: 'Pairs physical flow (bottom) with information/signal flow (top) plus explicit inventory queues and wait times.',
        workbenches: ['canvas', 'math'],
        status: 'reference',
        ecosystem: 'corporate',
        exportsTo: ['.svg', '.xlsx', '.pdf'],
        precaution: 'Great for bottlenecks & delays; weak for branching IT rules or non-linear networks.',
      },
      {
        id: 'bp-bpmn',
        level: 'E2',
        name: 'OMG BPMN 2.0 / ISO 19510',
        kind: 'standard',
        summary: 'Corporate standard separating semantic process XML from Diagram Interchange (DI) coordinates.',
        workbenches: ['canvas', 'ontology'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.bpmn', '.xml', '.svg'],
        precaution: 'Single-case-token mindset breaks on many-to-many physical flows (use OCEL 2.0 there). bpmn-js watermark cannot be removed without a commercial license.',
      },
      {
        id: 'bp-archimate',
        level: 'E2',
        name: 'ArchiMate / Enterprise Architecture',
        kind: 'standard',
        summary: 'Layered alignment across Strategy, Business, Application, Technology, and Physical tiers.',
        workbenches: ['canvas', 'ontology'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.xml', '.archimate', '.svg'],
        precaution: 'Heavy for solo discovery; borrow its layer separation before adopting its full notation.',
      },
      {
        id: 'bp-dmn',
        level: 'E2',
        name: 'OMG DMN (Decision Tables)',
        kind: 'standard',
        summary: 'Executable corporate business-rule tables (conditions → outcomes) cleanly expressible in Table IR.',
        workbenches: ['math', 'ontology'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.dmn', '.xlsx', '.csv'],
      },
      {
        id: 'bp-ocel',
        level: 'E3',
        name: 'OCEL 2.0 / 2.1 (Object-Centric Event Logs)',
        kind: 'standard',
        summary: 'Captures real many-to-many operational events (one truck, many bins, split lots) without flattening to one case ID.',
        workbenches: ['math', 'ontology'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.json', '.sqlite', '.xml', '.parquet'],
        precaution: 'Python pm4py is AGPL-3.0 — keep it as an isolated sidecar if ever used.',
      },
      {
        id: 'bp-commercial-boards',
        level: 'E0',
        name: 'Corporate Whiteboards & Diagrammers (Miro · Lucid · Visio · FigJam · Mural · Creately · Whimsical · Canva)',
        kind: 'tool',
        summary: 'Picture-first collaboration & diagram tools. Creately (Cinergix) carries strong Colombo, Sri Lanka R&D heritage.',
        workbenches: ['canvas'],
        status: 'reference',
        ecosystem: 'corporate',
        exportsTo: ['.svg', '.png', '.pdf', '.vsdx'],
        precaution: 'Picture-first lock-in and USD per-seat costs — coexist cleanly via .svg/.xlsx/.csv/.html exports instead of fighting them.',
      },
      {
        id: 'bp-enterprise-bpm',
        level: 'E3',
        name: 'Enterprise BPM & Mining Suites (SAP Signavio · Celonis · Camunda 8 · Bizagi · ARIS)',
        kind: 'tool',
        summary: 'Governance, ERP process mining, and BPMN execution suites (Bizagi Modeler has a free entry tier).',
        workbenches: ['canvas', 'ontology'],
        status: 'reference',
        ecosystem: 'corporate',
        exportsTo: ['.bpmn', '.xml', '.pdf'],
        precaution: 'Signavio/Celonis run $80K–$700K+/yr and assume clean digital ERP logs (absent in informal sectors).',
      },
      {
        id: 'bp-ea-repos',
        level: 'E2',
        name: 'Enterprise Architecture Repositories (SAP LeanIX · Ardoq · Bizzdesign · Sparx EA)',
        kind: 'tool',
        summary: 'Object-repository tools ("stores the objects behind the pictures"); Sparx EA offers perpetual licensing for UML/BPMN/SysML/ArchiMate.',
        workbenches: ['ontology', 'canvas'],
        status: 'reference',
        ecosystem: 'corporate',
        exportsTo: ['.xml', '.xlsx', '.svg'],
      },
      {
        id: 'bp-automation-canvases',
        level: 'E2',
        name: 'Workflow / Agent Automation Canvases (n8n · Node-RED · Langflow · Activepieces)',
        kind: 'tool',
        summary: 'Node-RED (Apache-2.0), Langflow (MIT), Activepieces (MIT core), n8n (SUL — OK for personal/internal use).',
        workbenches: ['canvas'],
        status: 'reference',
        ecosystem: 'oss',
        exportsTo: ['.json'],
        precaution: 'Coupled to API/runtime execution, not general modeling. AVOID Flowise (archived / EOL Aug 2026).',
      },
    ],
    strengthLadders: [
      {
        id: 'lad-process',
        title: 'Process Modeling Ladder (Notes → Object-Centric Mining)',
        context: 'Choose the lightest representation that matches real operational complexity.',
        workbenches: ['canvas', 'math'],
        steps: [
          { rank: 1, term: 'SOP Narrative / Checklist', claim: 'Intended step sequence', whenToUse: 'Onboarding, small teams', watchOut: 'Describes "work-as-imagined", not "work-as-done".' },
          { rank: 2, term: 'Swimlane / Flowchart', claim: 'Roles & rough branching', whenToUse: 'Workshops & corporate alignment' },
          { rank: 3, term: 'Value Stream Map (VSM)', claim: 'Material + info flow + queues/times', whenToUse: 'Finding delays and bottlenecks' },
          { rank: 4, term: 'BPMN 2.0 (Semantic + DI)', claim: 'Formal single-case control flow', whenToUse: 'Engine execution & standard enterprise interchange' },
          { rank: 5, term: 'OCEL 2.0 Event Log', claim: 'Observed multi-object reality over time', whenToUse: 'Complex real-world logistics, supply chains, waste, ERP traces' },
        ],
      },
    ],
    commonFormats: [
      { format: '.xlsx / .csv', ecosystem: 'corporate', direction: 'both', notes: 'Dominant corporate ops format (KPIs, DMN tables, inventories).', status: 'partial' },
      { format: '.pptx / .pdf', ecosystem: 'corporate', direction: 'export', notes: 'Executive decks and board review packs.', status: 'reference' },
      { format: '.bpmn (BPMN 2.0 XML)', ecosystem: 'open-standard', direction: 'both', notes: 'Signavio, Camunda, Bizagi, draw.io interchange.', status: 'reference' },
      { format: '.ocel.json / .sqlite', ecosystem: 'open-standard', direction: 'both', notes: 'Object-centric process mining.', status: 'reference' },
    ],
    precautions: [
      'Always separate "As-Is Observed" (what really happens, incl. informal workarounds) from "To-Be Target" (desired SOP).',
      'Commercial tools dominate Sri Lankan/global corporates (M365, Visio, Excel, Creately, Lucidchart, Miro, Signavio) — plan exports to .xlsx, .csv, .svg, and .pdf.',
    ],
  },
  {
    id: 'software-sdlc',
    ontologyKind: 'domain',
    rationaleStatus: 'verified',
    label: 'Software & SDLC',
    summary: 'Code topology, architecture zoom levels, APIs, databases, dependency graphs, IDP portals, and Placid SDLC artifacts.',
    workbenches: ['canvas', 'ontology', 'idp', 'placid'],
    entries: [
      {
        id: 'sw-c4',
        level: 'E1',
        name: 'C4 Model / Structurizr / LikeC4',
        kind: 'standard',
        summary: 'Progressive zoom (Context → Container → Component → Code) from a single model.',
        workbenches: ['canvas', 'ontology', 'idp'],
        status: 'partial',
        ecosystem: 'oss',
        exportsTo: ['.c4', '.mmd', '.svg', '.json'],
        precaution: 'Model once and project views — never draw 4 out-of-sync boxes diagrams by hand.',
      },
      {
        id: 'sw-erd-uml',
        level: 'E2',
        name: 'ERD / UML Class & Sequence',
        kind: 'standard',
        summary: 'Relational tables, cardinalities (1..*), class inheritance, and interaction sequences.',
        workbenches: ['canvas', 'ontology', 'placid'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.sql', '.mmd', '.puml', '.svg'],
      },
      {
        id: 'sw-openapi-async',
        level: 'E2',
        name: 'OpenAPI 3.1 / AsyncAPI / GraphQL SDL',
        kind: 'standard',
        summary: 'Machine-readable service interface contracts across HTTP, events, and graphs.',
        workbenches: ['idp', 'ontology', 'placid'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.yaml', '.json'],
      },
      {
        id: 'sw-dep-dsm',
        level: 'E2',
        name: 'Dependency Topology, Blast Radius & DSM',
        kind: 'method',
        summary: 'Directory-depth rollup, 1–3 hop upstream/downstream impact queries, and N×N cycle detection.',
        workbenches: ['placid', 'idp', 'canvas', 'math'],
        status: 'built',
        ecosystem: 'oss',
        exportsTo: ['.json', '.csv'],
        precaution: 'Real repos hit 5,000–20,000+ nodes/edges — use DSM Matrix & directory rollup, never raw DOM graphs.',
      },
      {
        id: 'sw-idp',
        level: 'E2',
        name: 'Internal Developer Platform (Backstage / Sovereign Portal UI)',
        kind: 'tool',
        summary: 'Repo catalog, walkthrough, dependency health, docs freshness, and drift checks; a read-only Portal is one UI surface inside an IDP.',
        workbenches: ['idp', 'placid'],
        status: 'built',
        ecosystem: 'both',
        exportsTo: ['.yaml', '.json', '.md'],
      },
      {
        id: 'sw-mcp-acp',
        level: 'E2',
        name: 'MCP / ACP / A2A Agent Protocols',
        kind: 'standard',
        summary: 'MCP = Agent ⇄ Tools/Data (core); ACP = Editor ⇄ Agent (optional); A2A = Agent ⇄ Agent (deferred).',
        workbenches: ['idp', 'placid', 'canvas'],
        status: 'built',
        ecosystem: 'open-standard',
        exportsTo: ['.json'],
        precaution: 'Note IBM’s older ACP merged into A2A in Aug 2025; current ACP refers to the Zed/JetBrains Editor-Agent protocol.',
      },
      {
        id: 'sw-formal',
        level: 'E3',
        name: 'TLA+ / Alloy 6 / Statecharts (SCXML / XState)',
        kind: 'dsl',
        summary: 'Executable state machines and bounded model checking for invariants and concurrency bugs.',
        workbenches: ['math', 'placid'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.tla', '.als', '.scxml', '.json'],
        precaution: 'Introduce only when designing a concrete protocol/invariant — don’t wire all formal checkers upfront before the layer is ready.',
      },
      {
        id: 'sw-sysml-v2',
        level: 'E2',
        name: 'OMG SysML v2 / KerML',
        kind: 'standard',
        summary: 'Single underlying systems-engineering model projected to textual syntax, graphical views, and a standard CRUD API.',
        workbenches: ['ontology', 'placid'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.sysml', '.json'],
        precaution: 'Heavy aerospace learning curve — borrow the dual text+graph+API projection pattern before adopting full SysML.',
      },
      {
        id: 'sw-intuitui-repos',
        level: 'E2',
        name: 'placid & rn-terrain (Intuitui-Labs)',
        kind: 'tool',
        summary: 'placid: deterministic multi-perspective SDLC assembly line; rn-terrain: React Native ecosystem intelligence & vitality layer.',
        workbenches: ['placid', 'idp'],
        status: 'partial',
        ecosystem: 'oss',
        exportsTo: ['.json', '.yaml', '.html'],
      },
    ],
    strengthLadders: [
      {
        id: 'lad-arch',
        title: 'Software Abstraction Ladder (File Tree → Verified Spec)',
        context: 'Prevents mixing meta-architecture work and implementation work in the same hurried pass.',
        workbenches: ['placid', 'idp', 'ontology'],
        steps: [
          { rank: 1, term: 'Directory / File Map', claim: 'What physically exists on disk', whenToUse: 'Quick repo orientation & IDP scan' },
          { rank: 2, term: 'Context / Container Map (C4)', claim: 'Major services & boundaries', whenToUse: 'Cross-service architecture' },
          { rank: 3, term: 'Typed Dependency Graph / DSM', claim: 'Actual imports, direction, cycles, blast radius', whenToUse: 'Safe refactoring & Placid SDLC analysis' },
          { rank: 4, term: 'Contract Spec (OpenAPI / Schema / Statechart)', claim: 'Allowed shapes & transitions', whenToUse: 'API & UI-agent integration' },
          { rank: 5, term: 'Formal Invariant Model (Alloy / TLA+)', claim: 'Checked mathematical property', whenToUse: 'High-stakes concurrency, permissions, or state integrity' },
        ],
      },
    ],
    commonFormats: [
      { format: '.yaml / .json (OpenAPI, catalog-info)', ecosystem: 'open-standard', direction: 'both', notes: 'IDP, LinkML packs, Placid exports.', status: 'built' },
      { format: '.md / .mmd (Mermaid)', ecosystem: 'oss', direction: 'both', notes: 'GitHub READMEs, PR reviews, architecture decision records.', status: 'built' },
      { format: '.csv / .xlsx', ecosystem: 'corporate', direction: 'export', notes: 'Dependency inventories, risk matrices, drift logs.', status: 'partial' },
      { format: '.c4 / .puml', ecosystem: 'oss', direction: 'both', notes: 'LikeC4 / PlantUML architecture-as-code.', status: 'reference' },
    ],
    precautions: [
      'Placid lesson: don’t command agents across meta-layer design and implementation-layer coding simultaneously — finish and verify one clean layer at a time with good skills.',
      'Never hardcode monorepo depth assumptions (like packages/*) — roll up by actual directory depth.',
    ],
  },
  {
    id: 'sustainability-mfa',
    ontologyKind: 'domain',
    rationaleStatus: 'verified',
    label: 'Waste, MFA & Circularity',
    summary: 'Reality-first material flow analysis, informal custody, plastic leakage, circularity standards, and civic visual grammar.',
    workbenches: ['canvas', 'math', 'ontology'],
    entries: [
      {
        id: 'mfa-eupicto',
        level: 'E0',
        name: 'Nordic Eupicto / ISOTYPE / Beck Transit Grammar',
        kind: 'method',
        summary: 'Modular waste fraction icons, equal-unit count pips, and clean transit-style lane topology.',
        workbenches: ['canvas'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.svg', '.png', '.pdf'],
        precaution: 'Retire the "cascade" metaphor when waterways are involved — quarantine blue/waves strictly to real physical water.',
      },
      {
        id: 'mfa-sfd-wfd',
        level: 'E1',
        name: 'GIZ/Eawag WFD & SFD (Waste/Shit Flow Diagrams)',
        kind: 'standard',
        summary: 'Empirical field-flow mapping explicitly showing uncollected waste, informal picking, and aquatic/land leakage.',
        workbenches: ['canvas', 'math'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.xlsx', '.svg', '.pdf'],
      },
      {
        id: 'mfa-low-iso',
        level: 'E2',
        name: 'LoW/EWC, Basel, R/D Codes & ISO 59000 (59014)',
        kind: 'standard',
        summary: 'Standard material taxonomies, recovery/disposal operation codes, and secondary-material traceability incl. informal labor.',
        workbenches: ['ontology', 'canvas'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.yaml', '.json', '.xlsx'],
      },
      {
        id: 'mfa-onorm-stan',
        level: 'E3',
        name: 'ÖNORM S 2096-1 / STAN Mass-Balance MFA',
        kind: 'standard',
        summary: 'Enforces Σin = Σout + Δstock with explicit holding stocks, transfer coefficients, and uncertainty reconciliation.',
        workbenches: ['math', 'canvas'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.stan', '.xlsx', '.json'],
        precaution: 'Weighted least-squares reconciliation belongs in an optional Python scipy sidecar — not crammed into browser JS.',
      },
      {
        id: 'mfa-openlca',
        level: 'E3',
        name: 'openLCA Schema (olca-schema JSON-LD)',
        kind: 'standard',
        summary: 'Typed JSON-LD graph unifying ILCD and EcoSpold2 processes, flows, exchanges, and units. Free software (optional paid DBs like ecoinvent).',
        workbenches: ['ontology', 'math'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.jsonld', '.zip'],
      },
      {
        id: 'mfa-sortyard',
        level: 'E0',
        name: 'SORTYARD Design Language (Archived Seed Skin)',
        kind: 'concept',
        summary: 'Dry civic sorting-yard + stamp-card visual system with dual encoding, Honest Stamp, Bale Pips, and strict Waterway Quarantine Rule.',
        workbenches: ['canvas'],
        status: 'reference',
        ecosystem: 'oss',
        exportsTo: ['.svg', '.html', '.css'],
        precaution: 'Blues/waves strictly quarantined to real physical waterways; lives in docs/archive/seed-origin/ decoupled from HAHA core.',
      },
      {
        id: 'mfa-wact-wabi',
        level: 'E1',
        name: 'UN-Habitat WaCT (SDG 11.6.1) & Wasteaware (WABI)',
        kind: 'standard',
        summary: '7-step empirical municipal field data protocol (WaCT) paired with governance & informal-sector inclusivity benchmarking (WABI).',
        workbenches: ['canvas', 'math'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.xlsx', '.csv'],
      },
      {
        id: 'mfa-bonsai',
        level: 'E2',
        name: 'BONSAI Make & Use Tables (MUT)',
        kind: 'method',
        summary: 'Enforces Step 1 empirical accounting (minimal assumptions) separated from Step 2 scenario/IO modeling.',
        workbenches: ['math', 'ontology'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.csv', '.xlsx', '.json'],
      },
      {
        id: 'mfa-commercial-lca',
        level: 'E3',
        name: 'Commercial LCA / MFA Suites (SimaPro · Sphera/GaBi · Umberto · matflow · eSankey)',
        kind: 'tool',
        summary: 'SimaPro/Sphera (ISO 14044 industrial LCA), Umberto (MFCA + cost), matflow (web MFA w/ free viewers), eSankey (Sankey visuals).',
        workbenches: ['math', 'canvas'],
        status: 'reference',
        ecosystem: 'corporate',
        exportsTo: ['.xlsx', '.pdf', '.svg'],
        precaution: 'Expensive expert suites (€6K–$17K+/yr for SimaPro/Sphera); prefer openLCA JSON-LD or Excel/WFD interoperability unless required by auditors.',
      },
    ],
    strengthLadders: [
      {
        id: 'lad-mfa-data',
        title: 'Field Data Credibility Ladder (Guess → Reconciled MFA)',
        context: 'Prevents presenting rough estimates with the same visual certainty as weighbridge tickets.',
        workbenches: ['canvas', 'math'],
        steps: [
          { rank: 1, term: 'Unknown / Gap', claim: 'Known flow exists, quantity unmeasured', whenToUse: 'Honest placeholder in as-is map' },
          { rank: 2, term: 'Estimated / Literature', claim: 'Borrowed factor or proxy', whenToUse: 'Initial scoping (dashed line!)' },
          { rank: 3, term: 'Surveyed / Interviewed', claim: 'Reported by collector, operator, or local authority', whenToUse: 'Informal custody mapping' },
          { rank: 4, term: 'Observed / Measured', claim: 'Weighbridge ticket, audit, or sensor log', whenToUse: 'Baseline inventory' },
          { rank: 5, term: 'Reconciled (STAN)', claim: 'Statistically balanced with error propagation', whenToUse: 'Policy & municipal reporting' },
        ],
      },
    ],
    commonFormats: [
      { format: '.xlsx (WFD workbooks)', ecosystem: 'corporate', direction: 'both', notes: 'Primary format used by municipalities & GIZ/Eawag workflows.', status: 'reference' },
      { format: '.geojson / .kml', ecosystem: 'open-standard', direction: 'both', notes: 'Real canals, wards, informal routes, illegal dumps.', status: 'reference' },
      { format: '.jsonld (olca-schema)', ecosystem: 'open-standard', direction: 'export', notes: 'Interchange with openLCA / LCA research tools.', status: 'reference' },
      { format: '.svg / .pdf', ecosystem: 'both', direction: 'export', notes: 'Community workshops & municipal briefs.', status: 'reference' },
    ],
    precautions: [
      'Always map As-Is reality (informal pickers, stockpiles, leakage) before drawing prescriptive "Waste Hierarchy" targets.',
      'Sri Lanka reality (MoE Feb 2024 National Plastic Waste Inventory MFA report): paper → Excel → WFD Excel → PDF Sankeys; informal collectors cross municipal boundaries, breaking rigid LA-by-LA spreadsheets.',
      'Origin seed docs live archived in docs/archive/seed-origin/ — HAHA core stays 100% domain-free.',
    ],
  },
  {
    id: 'systems-cybernetics',
    ontologyKind: 'lens',
    rationaleStatus: 'verified',
    label: 'Systems & Cybernetics',
    summary: 'Feedback loops, stocks & flows, Beer’s Viable System Model (VSM), and 2nd-order observer-in-the-loop framing.',
    workbenches: ['canvas', 'math', 'ontology'],
    entries: [
      {
        id: 'sys-cld',
        level: 'E1',
        name: 'Causal Loop Diagrams (CLD)',
        kind: 'method',
        summary: 'Reinforcing (R) and balancing (B) feedback loops with polarity (+/−) and delay markers.',
        workbenches: ['canvas'],
        status: 'partial',
        ecosystem: 'open-standard',
        exportsTo: ['.json', '.svg', '.mmd'],
        precaution: 'CLDs show qualitative polarity hypotheses — they do not simulate accumulation without stocks & flows.',
      },
      {
        id: 'sys-observer',
        level: 'E2',
        name: '2nd-Order Observer Frame (von Foerster)',
        kind: 'concept',
        summary: 'Explicitly records WHO drew the boundary, under WHICH lens/cut, confidence, and v1 → v2 stance shift.',
        workbenches: ['canvas', 'math', 'ontology', 'idp', 'placid'],
        status: 'built',
        ecosystem: 'oss',
        exportsTo: ['.json'],
      },
      {
        id: 'sys-vsm',
        level: 'E2',
        name: 'Stafford Beer’s Viable System Model (VSM)',
        kind: 'method',
        summary: 'Recursive S1–S5 governance architecture with S2 dampers, S3* audit, and algedonic alert channels.',
        workbenches: ['canvas', 'ontology'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.json', '.svg'],
        precaution: 'Most VSM tools are static slides — HAHA’s nested parentId groups can model genuine S1 recursion.',
      },
      {
        id: 'sys-sd',
        level: 'E3',
        name: 'Stock-and-Flow / System Dynamics (XMILE / PySD)',
        kind: 'standard',
        summary: 'Differential-equation simulation of accumulations, rates, and feedback delays.',
        workbenches: ['math', 'canvas'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.stmx', '.xmile', '.csv'],
        precaution: 'Run heavy multi-run sensitivity sweeps in a Python sidecar (PySD) reading/writing JSON.',
      },
      {
        id: 'sys-anavaratha',
        level: 'E2',
        name: 'Anavaratha (Intuitui-Labs)',
        kind: 'concept',
        summary: 'Syntropy-primary systems research spanning capability, materials, institutions, people, and ecosystems under Sri Lankan ground.',
        workbenches: ['canvas', 'ontology', 'math'],
        status: 'reference',
        ecosystem: 'oss',
      },
    ],
    strengthLadders: [
      {
        id: 'lad-systems',
        title: 'Systems Rigor Ladder (Influence Sketch → Stock-and-Flow ODE)',
        context: 'Avoid treating a causal arrow as a mathematical equation.',
        workbenches: ['canvas', 'math'],
        steps: [
          { rank: 1, term: 'Concept / Influence Map', claim: 'These things seem related', whenToUse: 'Early sensemaking' },
          { rank: 2, term: 'Causal Loop Diagram (CLD)', claim: 'Signed feedback loops (+/−) & delays', whenToUse: 'Explaining vicious/virtuous cycles' },
          { rank: 3, term: 'Cybernetic / VSM Structure', claim: 'Control, variety, recursion, observer boundary', whenToUse: 'Governance & org viability' },
          { rank: 4, term: 'Stock-and-Flow (XMILE)', claim: 'Integral/rate accumulation equations', whenToUse: 'Time-series dynamic simulation' },
        ],
      },
    ],
    commonFormats: [
      { format: '.xmile / .stmx', ecosystem: 'open-standard', direction: 'both', notes: 'Standard System Dynamics interchange (Stella, Vensim, PySD).', status: 'reference' },
      { format: '.csv / .xlsx', ecosystem: 'corporate', direction: 'export', notes: 'Time-series simulation trajectories.', status: 'reference' },
      { format: '.json', ecosystem: 'open-standard', direction: 'both', notes: 'Observer frames & recursive VSM topology.', status: 'built' },
    ],
    precautions: [
      'A "system" always depends on the observer’s cut — tag observerId, lens, and boundaryNote on the ArtifactEnvelope.',
      'Positive feedback ≠ "good" and negative feedback ≠ "bad" — use reinforcing (R) and balancing (B).',
    ],
  },
  {
    id: 'physics-dynamics',
    ontologyKind: 'lens',
    rationaleStatus: 'verified',
    label: 'Physics, Fields & Oscillators',
    summary: 'Energy-conserving bond graphs, electromagnetic vector fields, coupled oscillators, ODEs, and geometric derivations.',
    workbenches: ['math', 'canvas'],
    entries: [
      {
        id: 'phy-geom',
        level: 'E1',
        name: 'Geometric Derivations & Interactive Math (Mafs / KaTeX)',
        kind: 'tool',
        summary: 'Draggable 2D manifolds, vectors, diagrams, and crisp typeset equations.',
        workbenches: ['math', 'canvas'],
        status: 'reference',
        ecosystem: 'oss',
        exportsTo: ['.tex', '.svg', '.pdf'],
      },
      {
        id: 'phy-bond',
        level: 'E2',
        name: 'Bond Graphs (Paynter / Karnopp)',
        kind: 'standard',
        summary: 'Unified multi-domain power flow (effort × flow) using 0/1-junctions, TF/GY, R/C/I, half-arrows, and causality strokes.',
        workbenches: ['canvas', 'math'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.json', '.py', '.jl'],
        precaution: 'Full symbolic ODE derivation belongs in BondGraphTools (Python, Apache-2.0) or BondGraphs.jl (Julia, MIT).',
      },
      {
        id: 'phy-kuramoto',
        level: 'E3',
        name: 'Kuramoto Oscillators & Swarmalators (RK4)',
        kind: 'method',
        summary: 'Live coupled-phase synchronization ODEs with order parameter r·e^(iψ).',
        workbenches: ['math'],
        status: 'built',
        ecosystem: 'oss',
        exportsTo: ['.json', '.csv'],
      },
      {
        id: 'phy-em',
        level: 'E3',
        name: 'Electromagnetic Fields (E, B, flux, curl, div)',
        kind: 'method',
        summary: 'Continuous 2D/3D vector fields, equipotential contours, and field-line integration.',
        workbenches: ['math'],
        status: 'reference',
        ecosystem: 'oss',
        exportsTo: ['.png', '.csv', '.npy'],
        precaution: 'Render dense vector grids on Canvas2D / WebGL2 shaders — never as thousands of DOM SVG nodes.',
      },
    ],
    strengthLadders: [
      {
        id: 'lad-physics-claim',
        title: 'Empirical / Mathematical Model Strength',
        context: 'Distinguishes visual intuition from conserved physical laws.',
        workbenches: ['math', 'canvas'],
        steps: [
          { rank: 1, term: 'Visual / Physical Metaphor', claim: 'Looks/feels like a wave, field, or spring', whenToUse: 'Intuition & communication' },
          { rank: 2, term: 'Dimensional / Unit Match', claim: 'Variables carry compatible units/conjugates', whenToUse: 'Sanity checking cross-domain borrowing' },
          { rank: 3, term: 'Topological / Bond Structure', claim: 'Conserved power/effort-flow junctions', whenToUse: 'Multi-domain physical coupling' },
          { rank: 4, term: 'Closed-Form / Numerical ODE', claim: 'Quantitative prediction checked against data', whenToUse: 'Simulation, validation, control' },
        ],
      },
    ],
    commonFormats: [
      { format: '.tex (LaTeX / KaTeX)', ecosystem: 'open-standard', direction: 'export', notes: 'Papers, derivations, symbolic specs.', status: 'reference' },
      { format: '.csv / .xlsx', ecosystem: 'both', direction: 'export', notes: 'Time-stepped oscillator/solver state tables.', status: 'partial' },
      { format: '.json (FieldPayload)', ecosystem: 'oss', direction: 'both', notes: 'Initial conditions, params, entity phases.', status: 'built' },
    ],
    precautions: [
      'When importing physics metaphors (EM fields, potential, flux, resonance) into social/education domains, label which conserved quantities actually exist — if none, call it analogy or functor, not isomorphism.',
    ],
  },
  {
    id: 'knowledge-ontology',
    ontologyKind: 'lens',
    rationaleStatus: 'verified',
    label: 'Knowledge, Ontology & Sets',
    summary: 'Taxonomies, LinkML schemas, RDF/OWL/SHACL, hierarchical DAGs, Boolean/set theory, and Qualitative Comparative Analysis (QCA).',
    workbenches: ['ontology', 'math', 'canvas'],
    entries: [
      {
        id: 'ont-linkml',
        level: 'E2',
        name: 'LinkML (Linked Data Modeling Language)',
        kind: 'dsl',
        summary: 'Human-friendly YAML schema language generating JSON Schema, RDF/SHACL, Python/TS dataclasses, and docs.',
        workbenches: ['ontology', 'placid'],
        status: 'built',
        ecosystem: 'open-standard',
        exportsTo: ['.yaml', '.schema.json', '.ttl', '.py'],
        precaution: 'Read-only YAML decode works now; keep heavyweight Oxigraph/RDF engines external unless actually querying SPARQL.',
      },
      {
        id: 'ont-hier-dag',
        level: 'E2',
        name: 'Encapsulated Hierarchical DAG (Variable Levels + Typed Edges)',
        kind: 'method',
        summary: 'Macro/meso/micro containers with collapse rollup and distinct arrowheads (inherits, part_of, governs, derives).',
        workbenches: ['ontology', 'canvas', 'placid'],
        status: 'built',
        ecosystem: 'oss',
        exportsTo: ['.json', '.yaml', '.mmd'],
      },
      {
        id: 'ont-qca',
        level: 'E3',
        name: 'Crisp-Set QCA (Truth Tables & Quine-McCluskey)',
        kind: 'method',
        summary: 'Set-theoretic necessary/sufficient condition analysis, consistency, coverage, and Boolean minimization.',
        workbenches: ['math'],
        status: 'built',
        ecosystem: 'open-standard',
        exportsTo: ['.csv', '.xlsx', '.json'],
        precaution: 'Fuzzy-set QCA (fsQCA) and calibration diagnostics are separate extensions — don’t treat crisp 0/1 truth tables as continuous regression.',
      },
      {
        id: 'ont-rdf-owl',
        level: 'E3',
        name: 'RDF / OWL 2 / SHACL / SPARQL',
        kind: 'standard',
        summary: 'W3C Semantic Web stack: triples (RDF), open-world inference (OWL), closed-world validation (SHACL).',
        workbenches: ['ontology'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.ttl', '.jsonld', '.rdf'],
        precaution: 'OWL uses open-world reasoning (missing ≠ false). Use SHACL/JSON Schema when you want strict validation errors.',
      },
      {
        id: 'ont-bfo-dolce',
        level: 'E3',
        name: 'Upper Ontologies (BFO / DOLCE / UFO)',
        kind: 'standard',
        summary: 'Foundational distinctions: continuant vs. occurrent, entity vs. relator, role vs. phase.',
        workbenches: ['ontology'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.owl', '.ttl', '.yaml'],
        precaution: 'Borrow only the sharp distinctions you need (like Holon vs. Relator) — don’t import an entire academic bureaucracy prematurely.',
      },
    ],
    strengthLadders: [
      {
        id: 'lad-knowledge',
        title: 'Knowledge Organization Ladder (Tags → Formal Ontology)',
        context: 'Avoid calling a flat tag list or JSON file an "ontology".',
        workbenches: ['ontology', 'canvas'],
        steps: [
          { rank: 1, term: 'Folksonomy / Tags', claim: 'Uncontrolled user labels', whenToUse: 'Personal notes, quick filtering' },
          { rank: 2, term: 'Glossary / Controlled Vocabulary', claim: 'Agreed definitions & synonyms', whenToUse: 'Cross-team clarity' },
          { rank: 3, term: 'Taxonomy', claim: 'Single hierarchical tree (is-a / part-of)', whenToUse: 'Categories, folders, LoW codes' },
          { rank: 4, term: 'Schema (JSON Schema / LinkML / ERD)', claim: 'Strict shape & validation rules', whenToUse: 'Software APIs, forms, agent tool contracts' },
          { rank: 5, term: 'Knowledge Graph (RDF / Property Graph)', claim: 'Typed instance network with provenance', whenToUse: 'Connected facts & traversal' },
          { rank: 6, term: 'Formal Ontology (OWL / Logic)', claim: 'Axioms supporting automated inference', whenToUse: 'Interoperability & logical consistency checks' },
          { rank: 7, term: 'Meta-Model (KerML / Meta-Kernel)', claim: 'Language for defining modeling languages themselves', whenToUse: 'Placid multi-pack design' },
        ],
      },
    ],
    commonFormats: [
      { format: '.yaml (LinkML / Pack YAML)', ecosystem: 'open-standard', direction: 'both', notes: 'Readable, diffable schema authoring.', status: 'built' },
      { format: '.csv / .xlsx', ecosystem: 'both', direction: 'both', notes: 'QCA truth tables, case matrices, glossaries.', status: 'partial' },
      { format: '.jsonld / .ttl / .owl', ecosystem: 'open-standard', direction: 'both', notes: 'W3C semantic web / Linked Data.', status: 'reference' },
    ],
    precautions: [
      'Pick closed-world validation (JSON Schema / Zod / SHACL) for data quality; only reach for OWL open-world logic when automated subsumption inference is actually needed.',
    ],
  },
  {
    id: 'geospatial-temporal',
    ontologyKind: 'dimension',
    rationaleStatus: 'verified',
    label: 'Geospatial & Bitemporal',
    summary: 'Real-world Earth coordinates paired with two time axes: valid_time (reality) × recorded_time (belief/log).',
    workbenches: ['canvas', 'math'],
    entries: [
      {
        id: 'geo-geojson',
        level: 'E2',
        name: 'GeoJSON / KML / PMTiles',
        kind: 'standard',
        summary: 'Standard vector geometry interchange for points, lines (canals/routes), and polygons (wards/zones).',
        workbenches: ['canvas'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.geojson', '.kml', '.pmtiles'],
      },
      {
        id: 'geo-stack',
        level: 'E2',
        name: 'MapLibre GL JS + deck.gl + DuckDB-Wasm',
        kind: 'tool',
        summary: '100% static browser-side mapping and SQL spatial queries with zero server required.',
        workbenches: ['canvas', 'math'],
        status: 'reference',
        ecosystem: 'oss',
        exportsTo: ['.parquet', '.geojson', '.csv'],
        precaution: 'MapLibre is BSD-3-Clause, deck.gl & DuckDB-Wasm are MIT — safe free alternatives to paid map SDKs.',
      },
      {
        id: 'geo-bitemporal',
        level: 'E3',
        name: 'Bitemporal SQL (valid_time × recorded_time)',
        kind: 'method',
        summary: 'Tracks both when something was true in reality and when we learned/recorded it (v1 → v2).',
        workbenches: ['math', 'ontology'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.parquet', '.csv', '.json'],
        precaution: 'HAHA’s TemporalRange envelope holds the metadata stub; full dual-timeline scrubbing is a future cartridge.',
      },
      {
        id: 'geo-lk-edu',
        level: 'E2',
        name: 'lk-edu-geo (Intuitui-Labs)',
        kind: 'tool',
        summary: 'Sri Lanka educational zones, schools, and administrative geo open dataset.',
        workbenches: ['canvas', 'math'],
        status: 'reference',
        ecosystem: 'oss',
        exportsTo: ['.geojson', '.json', '.csv'],
      },
    ],
    strengthLadders: [
      {
        id: 'lad-time',
        title: 'Temporal Tracking Ladder (Snapshot → Bitemporal)',
        context: 'Know which time axis you actually need before complicating storage.',
        workbenches: ['canvas', 'math', 'ontology'],
        steps: [
          { rank: 1, term: 'Static Snapshot', claim: 'Single timeless view', whenToUse: 'One-off posters & diagrams' },
          { rank: 2, term: 'Version History (Git)', claim: 'Recorded_time only (when file changed)', whenToUse: 'Code, docs, specs' },
          { rank: 3, term: 'Valid-Time Series', claim: 'When the phenomenon occurred in reality', whenToUse: 'Schedules, sensors, MFA years' },
          { rank: 4, term: 'Bitemporal', claim: 'Both valid_time AND recorded_time independently', whenToUse: 'Audits, evolving beliefs, historical corrections' },
        ],
      },
    ],
    commonFormats: [
      { format: '.geojson / .kml', ecosystem: 'open-standard', direction: 'both', notes: 'Google Earth, QGIS, MapLibre, Leaflet.', status: 'reference' },
      { format: '.csv (lat/lon) / .xlsx', ecosystem: 'corporate', direction: 'both', notes: 'Field survey spreadsheets.', status: 'reference' },
      { format: '.parquet / .duckdb', ecosystem: 'oss', direction: 'both', notes: 'Fast columnar spatial/bitemporal queries.', status: 'reference' },
    ],
    precautions: [
      'Always state CRS/projection (default WGS84 EPSG:4326 for GeoJSON) — mixing local grids with lat/lon silently shifts maps.',
    ],
  },
  {
    id: 'education-learning',
    ontologyKind: 'domain',
    rationaleStatus: 'verified',
    label: 'Education & Cross-Domain',
    summary: 'Concept maps, curriculum prerequisite DAGs, learning taxonomies, and rigorous cross-domain knowledge transfer.',
    workbenches: ['canvas', 'ontology', 'math'],
    entries: [
      {
        id: 'edu-concept-map',
        level: 'E1',
        name: 'Concept Maps / Mind Maps',
        kind: 'method',
        summary: 'Labeled concept-relation graphs (Novak) vs. radial brainstorming trees (Buzan).',
        workbenches: ['canvas'],
        status: 'built',
        ecosystem: 'open-standard',
        exportsTo: ['.svg', '.mmd', '.canvas', '.pdf'],
        precaution: 'Mind maps force a tree; real learning graphs have cross-links & prerequisite cycles.',
      },
      {
        id: 'edu-bloom-solo',
        level: 'E1',
        name: 'Bloom’s Revised / SOLO Taxonomy',
        kind: 'method',
        summary: 'Levels of cognitive depth (remember → apply → evaluate → create; unistructural → extended abstract).',
        workbenches: ['ontology', 'canvas'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.csv', '.xlsx', '.yaml'],
      },
      {
        id: 'edu-prereq-dag',
        level: 'E2',
        name: 'Curriculum Prerequisite DAG',
        kind: 'method',
        summary: 'Directed asymmetric graph showing what must be understood before what, with encapsulated topic tiers.',
        workbenches: ['ontology', 'canvas'],
        status: 'built',
        ecosystem: 'oss',
        exportsTo: ['.yaml', '.json', '.mmd'],
      },
      {
        id: 'edu-structure-mapping',
        level: 'E2',
        name: 'Structure-Mapping Theory (Gentner) / Category-Theoretic Transfer',
        kind: 'concept',
        summary: 'Formalizes when relational patterns (not surface features) transfer safely from a source domain (e.g., EM) to a target domain (e.g., education).',
        workbenches: ['ontology', 'math'],
        status: 'reference',
        ecosystem: 'open-standard',
        precaution: 'Use the General "Analogy → Functor → Isomorphism" ladder before naming a cross-domain transfer — avoids months of hedging.',
      },
    ],
    strengthLadders: [
      {
        id: 'lad-transfer',
        title: 'Cross-Domain Transfer Precision (EM → Education Example)',
        context: 'Directly captures the lesson from Turn 18: name the exact precision level instead of jumping to "isomorphism".',
        workbenches: ['canvas', 'math', 'ontology'],
        steps: [
          { rank: 1, term: 'Surface Metaphor', claim: 'Pedagogical storytelling ("attention is like charge")', whenToUse: 'Explaining an idea intuitively' },
          { rank: 2, term: 'Relational Analogy (Gentner)', claim: 'Matches relations between roles, ignores attributes', whenToUse: 'Hypothesis generation across disciplines' },
          { rank: 3, term: 'Functorial / Structural Mapping', claim: 'Maps objects & composable transitions consistently', whenToUse: 'Serious conceptual frameworks (no strict bijection claimed)' },
          { rank: 4, term: 'Empirical Model Test', claim: 'Operationalizes variables & checks predictions on data', whenToUse: 'Moving from theory to testable research (e.g., QCA / surveys)' },
          { rank: 5, term: 'Formal Isomorphism', claim: 'Exact invertible 1-to-1 structural identity', whenToUse: 'Rare outside pure math — prove the inverse first!' },
        ],
      },
    ],
    commonFormats: [
      { format: '.xlsx / .csv', ecosystem: 'corporate', direction: 'both', notes: 'Curricula, rubrics, study matrices.', status: 'partial' },
      { format: '.md / .html', ecosystem: 'oss', direction: 'export', notes: 'Study guides & Wikipedia-style reference pages.', status: 'built' },
      { format: '.yaml / .canvas', ecosystem: 'open-standard', direction: 'both', notes: 'Prerequisite DAGs & visual knowledge maps.', status: 'built' },
    ],
    precautions: [
      'A brilliant cross-domain intuition does NOT need to be called an "isomorphism" to be valid — analogies, structural mappings, and functors are all respected tools with distinct jobs.',
      'Always ask AI for the *neighbors and weaker/stronger terms* of any fancy label it hands you.',
      'Intuitui-Labs synergy: lk-edu-geo provides Sri Lanka educational zones, schools, and administrative geo open datasets.',
    ],
  },
  {
    id: 'evaluation-decisions',
    ontologyKind: 'lens',
    rationaleStatus: 'verified',
    label: 'Evaluation & Decisions',
    summary:
      'Transparent trade-off analysis, scoring matrices, participatory MCDA, Pareto frontiers, and recommendation frameworks (Intuitui-Labs openeval).',
    workbenches: ['math', 'canvas', 'ontology'],
    entries: [
      {
        id: 'ev-pugh',
        level: 'E1',
        name: 'Weighted Scoring / Pugh Matrix / Decision Rubric',
        kind: 'method',
        summary: 'Side-by-side criteria, weights, and option scores directly expressible in Table IR or spreadsheets.',
        workbenches: ['math', 'canvas'],
        status: 'partial',
        ecosystem: 'both',
        exportsTo: ['.xlsx', '.csv', '.json'],
        precaution: 'Linear weighted sums hide veto thresholds and non-compensatory trade-offs.',
      },
      {
        id: 'ev-openeval',
        level: 'E2',
        name: 'openeval (Intuitui-Labs)',
        kind: 'tool',
        summary: 'Transparent, participatory evaluation, trade-off analysis, and recommendation framework.',
        workbenches: ['math', 'canvas', 'ontology'],
        status: 'reference',
        ecosystem: 'oss',
        exportsTo: ['.json', '.csv', '.xlsx'],
      },
      {
        id: 'ev-mcda',
        level: 'E2',
        name: 'Multi-Criteria Decision Analysis (AHP / TOPSIS / PROMETHEE / ELECTRE)',
        kind: 'method',
        summary: 'Structured pairwise weighting, ideal-point ranking, and outranking methods allowing non-compensatory vetoes.',
        workbenches: ['math'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.csv', '.xlsx', '.json'],
      },
      {
        id: 'ev-pareto-sens',
        level: 'E3',
        name: 'Pareto Frontier & Sensitivity / Robustness Analysis',
        kind: 'method',
        summary: 'Surfaces non-dominated trade-off choices and tests how much weights must shift before a recommendation flips.',
        workbenches: ['math'],
        status: 'reference',
        ecosystem: 'open-standard',
        exportsTo: ['.csv', '.json', '.svg'],
      },
    ],
    strengthLadders: [
      {
        id: 'lad-eval',
        title: 'Decision Rigor Ladder (Gut Feel → Sensitivity-Checked Trade-Off)',
        context: 'Avoid pretending an arbitrary 1–5 weighted spreadsheet proves an objective best choice.',
        workbenches: ['math', 'canvas'],
        steps: [
          { rank: 1, term: 'Opinion / Gut Feel', claim: 'Unstructured preference', whenToUse: 'Low-stakes fast calls' },
          { rank: 2, term: 'Pros & Cons List', claim: 'Named trade-offs without weights', whenToUse: 'Quick alignment notes' },
          { rank: 3, term: 'Weighted Rubric / Pugh Matrix', claim: 'Explicit criteria & weights', whenToUse: 'Vendor/tool/option comparisons' },
          { rank: 4, term: 'Participatory MCDA (AHP / Outranking)', claim: 'Multi-stakeholder weights & veto handling', whenToUse: 'Civic/policy/openeval decisions' },
          { rank: 5, term: 'Pareto & Sensitivity Analysis', claim: 'Robustness under weight/uncertainty shifts', whenToUse: 'High-stakes or contested recommendations' },
        ],
      },
    ],
    commonFormats: [
      { format: '.xlsx / .csv', ecosystem: 'corporate', direction: 'both', notes: 'Universal corporate scoring & trade-off sheets.', status: 'partial' },
      { format: '.json (TablePayload)', ecosystem: 'oss', direction: 'both', notes: 'Structured evaluation matrix for openeval / HAHA.', status: 'built' },
      { format: '.pdf / .html', ecosystem: 'both', direction: 'export', notes: 'Auditable recommendation briefs.', status: 'built' },
    ],
    precautions: [
      'Always display weight assumptions and sensitivity flips — hidden weights turn evaluations into disguised advocacy.',
    ],
  },
  {
    id: 'design-a11y-publishing',
    ontologyKind: 'lens',
    rationaleStatus: 'verified',
    label: 'Design, A11y & Publishing',
    summary:
      'Visual token kits, mathematical accessibility/APCA gates, generative shaders, headless forms, and editorial publishing (Intuitui-Labs ecosystem).',
    workbenches: ['canvas', 'idp', 'ontology'],
    entries: [
      {
        id: 'ds-penpot',
        level: 'E1',
        name: 'Penpot (OSS Design & Token Studio)',
        kind: 'tool',
        summary: 'Self-hostable open-source Figma alternative for designing icon kits, posters, and visual tokens (e.g., SORTYARD).',
        workbenches: ['canvas'],
        status: 'reference',
        ecosystem: 'oss',
        exportsTo: ['.svg', '.penpot', '.json'],
        precaution: 'Design tool — not a typed semantic graph or mass-balance engine.',
      },
      {
        id: 'ds-tokens-wcag',
        level: 'E2',
        name: 'Design Tokens (W3C DTCG / CSS) & Dual Encoding',
        kind: 'standard',
        summary: 'Portable color/spacing/type tokens paired with shape+pattern+glyph dual encoding (never color alone).',
        workbenches: ['canvas', 'idp'],
        status: 'built',
        ecosystem: 'open-standard',
        exportsTo: ['.css', '.json'],
      },
      {
        id: 'ds-form-builder',
        level: 'E2',
        name: 'form-builder (Intuitui-Labs)',
        kind: 'tool',
        summary: 'Headless schema-driven form validation, hydration, and analytics engine.',
        workbenches: ['ontology', 'idp'],
        status: 'reference',
        ecosystem: 'oss',
        exportsTo: ['.json', '.schema.json'],
      },
      {
        id: 'ds-editorial',
        level: 'E2',
        name: 'editorial & intuitui-web (Intuitui-Labs)',
        kind: 'tool',
        summary: 'Provider-neutral headless editorial publishing contracts (.md, .txt, .json), Git provenance, distribution ledger, and Astro portal.',
        workbenches: ['idp', 'ontology', 'canvas'],
        status: 'reference',
        ecosystem: 'oss',
        exportsTo: ['.md', '.json', '.html'],
      },
      {
        id: 'ds-trube-art',
        level: 'E2',
        name: 'trube-art (Intuitui-Labs)',
        kind: 'tool',
        summary: 'Living light surfaces and generative shaders for React Native and Skia.',
        workbenches: ['canvas'],
        status: 'reference',
        ecosystem: 'oss',
        exportsTo: ['.ts', '.sksl'],
      },
      {
        id: 'ds-a11y-gate',
        level: 'E3',
        name: 'a11y-gate (Intuitui-Labs) · APCA / CVD / WCAG 2.2',
        kind: 'tool',
        summary: 'Mathematical accessibility CI gate verifying APCA contrast, color-vision-deficiency (CVD) simulation, and spatial harmony.',
        workbenches: ['canvas', 'idp'],
        status: 'reference',
        ecosystem: 'oss',
        exportsTo: ['.json', '.html'],
        precaution: 'Verify grayscale/print + CVD contrast before publishing any diagram skin.',
      },
    ],
    strengthLadders: [
      {
        id: 'lad-design-rigor',
        title: 'Design System Rigor Ladder (Taste → Verified A11y Gate)',
        context: 'Separates personal visual preference from reproducible, accessible design systems.',
        workbenches: ['canvas', 'idp'],
        steps: [
          { rank: 1, term: 'Subjective Visual Styling', claim: 'One-off colors/fonts per file', whenToUse: 'Quick scratch mocks' },
          { rank: 2, term: 'Brand / Poster Guide', claim: 'Static palette & icon references', whenToUse: 'Human slide/poster consistency' },
          { rank: 3, term: 'Tokenized Design System (W3C DTCG / CSS)', claim: 'Swappable semantic tokens decoupled from data', whenToUse: 'Raw vs. Dressed themes (Swiss-Silk, SORTYARD)' },
          { rank: 4, term: 'Dual-Encoded Accessible Kit', claim: 'Color + geometry + pattern + print legibility', whenToUse: 'Public, municipal, and CVD-safe diagrams' },
          { rank: 5, term: 'Automated CI Gate (a11y-gate / APCA)', claim: 'Mathematically checked contrast, CVD & spatial rules', whenToUse: 'Production apps & reusable visual kits' },
        ],
      },
    ],
    commonFormats: [
      { format: '.css / .tokens.json (DTCG)', ecosystem: 'open-standard', direction: 'both', notes: 'Swappable themes & skin tokens.', status: 'built' },
      { format: '.md / .txt / .json', ecosystem: 'open-standard', direction: 'both', notes: 'Headless editorial publishing (editorial repo).', status: 'built' },
      { format: '.svg / .pdf / .png', ecosystem: 'both', direction: 'export', notes: 'Print-safe kits, icons, posters.', status: 'partial' },
    ],
    precautions: [
      'Never encode meaning with color alone — pair hue with shape, stroke pattern, and glyph so diagrams survive CVD and black-and-white photocopying.',
      'Intuitui-Labs note: a11y-gate, editorial, form-builder, and trube-art stay independent repos — plug in only via JSON/CSS contracts when needed.',
    ],
  },
];

export function getAllAtlasDomains(): AtlasDomain[] {
  return ATLAS_DOMAINS;
}

export function getAtlasDomainById(id: string): AtlasDomain | undefined {
  return ATLAS_DOMAINS.find((d) => d.id === id);
}

/**
 * Returns the default `general` domain first, followed by all domains relevant to `workbenchId`.
 * Pass `includeAll = true` to inspect every domain regardless of workbench.
 */
export function getAtlasDomainsForWorkbench(workbenchId: string, includeAll = false): AtlasDomain[] {
  if (includeAll) return [...ATLAS_DOMAINS];
  const wb = workbenchId as AtlasWorkbenchId;
  const defaults = ATLAS_DOMAINS.filter((d) => d.isDefault);
  const matching = ATLAS_DOMAINS.filter((d) => !d.isDefault && d.workbenches.includes(wb));
  return [...defaults, ...matching];
}

/** Partition all atlas domains into strictly disjoint ontology kinds. */
export function getAtlasDomainsByKind(domains: AtlasDomain[] = ATLAS_DOMAINS): Record<AtlasOntologyKind, AtlasDomain[]> {
  const grouped: Record<AtlasOntologyKind, AtlasDomain[]> = {
    default: [],
    dimension: [],
    lens: [],
    domain: [],
    research_context: [],
  };
  for (const d of domains) {
    grouped[d.ontologyKind].push(d);
  }
  return grouped;
}

/** Honest fallback: entries without explicit Layer M audit remain `unverified_seed`. */
export function getAtlasEntryRationaleStatus(entry: AtlasEntry): AtlasRationaleStatus {
  return entry.rationaleStatus ?? 'unverified_seed';
}

export interface AtlasFilterOptions {
  workbenchId?: string;
  level?: AtlasLevel | 'all';
  status?: AtlasStatus | 'all';
  query?: string;
}

export function filterAtlasEntries(domain: AtlasDomain, opts: AtlasFilterOptions = {}): AtlasEntry[] {
  const q = (opts.query ?? '').trim().toLowerCase();
  return domain.entries.filter((entry) => {
    if (opts.workbenchId && !entry.workbenches.includes(opts.workbenchId as AtlasWorkbenchId)) return false;
    if (opts.level && opts.level !== 'all' && entry.level !== opts.level) return false;
    if (opts.status && opts.status !== 'all' && entry.status !== opts.status) return false;
    if (q) {
      const hay = [
        entry.name,
        entry.kind,
        entry.level,
        entry.summary,
        entry.precaution ?? '',
        ...(entry.exportsTo ?? []),
        ...entry.workbenches,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export interface AtlasSearchHit {
  id: string;
  domainId: string;
  domainLabel: string;
  label: string;
  subtitle: string;
  keywords: string;
}

/** Lightweight cross-atlas search hits for Ctrl+K SearchPalette. */
export function searchAtlasIndex(): AtlasSearchHit[] {
  const hits: AtlasSearchHit[] = [];
  for (const d of ATLAS_DOMAINS) {
    hits.push({
      id: `atlas:domain:${d.id}`,
      domainId: d.id,
      domainLabel: d.label,
      label: `Atlas · ${d.label}`,
      subtitle: d.summary,
      keywords: `atlas domain ${d.id} ${d.workbenches.join(' ')}`,
    });
    for (const e of d.entries) {
      hits.push({
        id: `atlas:entry:${d.id}:${e.id}`,
        domainId: d.id,
        domainLabel: d.label,
        label: `${e.name} (${e.level} · ${e.status})`,
        subtitle: `${d.label} — ${e.summary}`,
        keywords: `atlas ${e.kind} ${e.level} ${e.precaution ?? ''} ${(e.exportsTo ?? []).join(' ')}`,
      });
    }
    for (const lad of d.strengthLadders) {
      hits.push({
        id: `atlas:ladder:${d.id}:${lad.id}`,
        domainId: d.id,
        domainLabel: d.label,
        label: `Ladder · ${lad.title}`,
        subtitle: lad.steps.map((s) => s.term).join(' → '),
        keywords: `atlas ladder ${lad.context} ${lad.steps.map((s) => `${s.term} ${s.claim}`).join(' ')}`,
      });
    }
  }
  return hits;
}

/** Render a clean Wikipedia-style Markdown summary of a domain (optionally scoped to one workbench). */
export function renderAtlasDomainMarkdown(domain: AtlasDomain, workbenchId?: string): string {
  const entries = workbenchId ? filterAtlasEntries(domain, { workbenchId }) : domain.entries;
  const ladders = workbenchId
    ? domain.strengthLadders.filter((l) => l.workbenches.includes(workbenchId as AtlasWorkbenchId))
    : domain.strengthLadders;

  const lines: string[] = [
    `# Atlas — ${domain.label}${workbenchId ? ` (${workbenchId})` : ''}`,
    ``,
    domain.summary,
    ``,
    `> Workbenches: ${domain.workbenches.map((w) => `\`${w}\``).join(' · ')}`,
    ``,
  ];

  for (const lvl of ATLAS_LEVELS) {
    const items = entries.filter((e) => e.level === lvl.id);
    if (items.length === 0) continue;
    lines.push(`## ${lvl.label}`);
    lines.push(lvl.description);
    lines.push(``);
    for (const item of items) {
      const exportsTxt = item.exportsTo?.length ? ` · Exports: ${item.exportsTo.join(', ')}` : '';
      lines.push(`- **${item.name}** (\`${item.kind}\`, \`${item.status}\`${exportsTxt}) — ${item.summary}`);
      if (item.precaution) {
        lines.push(`  - *Precaution:* ${item.precaution}`);
      }
    }
    lines.push(``);
  }

  if (ladders.length > 0) {
    lines.push(`## Strength Ladders ("Don't Confuse With")`);
    lines.push(``);
    for (const lad of ladders) {
      lines.push(`### ${lad.title}`);
      lines.push(lad.context);
      lines.push(``);
      for (const s of lad.steps) {
        lines.push(`- **${s.rank}. ${s.term}** — ${s.claim}. *Use for:* ${s.whenToUse}.${s.watchOut ? ` *Watch out:* ${s.watchOut}` : ''}`);
      }
      lines.push(``);
    }
  }

  if (domain.commonFormats.length > 0) {
    lines.push(`## Common Formats (Corporate & OSS)`);
    lines.push(``);
    for (const f of domain.commonFormats) {
      lines.push(`- **${f.format}** (\`${f.ecosystem}\`, \`${f.direction}\`, \`${f.status}\`) — ${f.notes}`);
    }
    lines.push(``);
  }

  if (domain.precautions.length > 0) {
    lines.push(`## Precautions & AI Traps`);
    lines.push(``);
    for (const p of domain.precautions) {
      lines.push(`- ${p}`);
    }
  }

  return lines.join('\n');
}

// ── Arena #1: Pure Zero-Dep Query Helper for Compiled Verification-Tools Registry ──

export type RegistryPool = 'core' | 'newcomers' | 'archived';
export type RegistryEvidenceKind = 'api_checked' | 'primary_source_read' | 'secondary_only' | 'unverified_seed';

export interface VerificationToolEdge {
  from: string;
  to: string;
  type: string;
  rationale?: string;
}

export interface VerificationToolEntry {
  id: string;
  name: string;
  summary: string;
  aliases?: string[];
  renamedFrom?: string[];
  projectUrl?: string;
  repositoryUrl?: string;
  doi?: string;
  d1Arena: string;
  d2Family: string;
  d3Paradigms: string[];
  depth: AtlasIndexingDepth;
  pool: RegistryPool;
  maturity: string;
  verificationTier: AtlasVerificationTier;
  spdxLicense?: string;
  inputLanguages?: string[];
  techniques?: string[];
  surfaces: string[];
  runtimes: string[];
  repoAdoption: string;
  latestVersion?: string;
  releaseDate?: string;
  recordedAt: string;
  evidenceKind: RegistryEvidenceKind;
  sourceUrls?: string[];
  rationaleStatus: AtlasRationaleStatus;
  rationale?: string;
  inclusionBasis?: string;
  nonClaims?: string;
  differsOn?: Record<string, string>;
  externalRefs?: Array<{
    catalog: string;
    externalId: string;
    status: 'mapped' | 'imported' | 'excluded';
    url?: string;
    reason?: string;
  }>;
  graduation?: {
    spdxLicenseVerified: boolean;
    maintainedOrTagged: boolean;
    primarySourceAudit: boolean;
    empiricalCheck: boolean;
  };
}

export interface VerificationToolArena {
  schemaVersion: string;
  d1Id: string;
  d1Name: string;
  recordedAt: string;
  d2Families: Record<string, { id: string; name: string; summary: string }>;
  d3Paradigms: Record<string, { id: string; name: string; d2Families: string[]; summary: string }>;
  tools: Record<string, VerificationToolEntry>;
  edges: VerificationToolEdge[];
}

export interface VerificationToolQuery {
  pool?: RegistryPool;
  d2Family?: string;
  d3Paradigm?: string;
  verificationTier?: AtlasVerificationTier;
  maturity?: string;
  evidenceKind?: RegistryEvidenceKind;
  spdxLicense?: string;
  inputLanguage?: string;
  repoAdoption?: string;
  relatedTo?: string;
  query?: string;
}

export function queryVerificationTools(
  arena: VerificationToolArena,
  filters: VerificationToolQuery = {}
): { tools: VerificationToolEntry[]; edges: VerificationToolEdge[] } {
  let relatedIds: Set<string> | undefined;
  let matchedEdges = arena.edges;

  if (filters.relatedTo) {
    const target = filters.relatedTo.trim();
    matchedEdges = arena.edges.filter((e) => e.from === target || e.to === target);
    relatedIds = new Set<string>([target]);
    for (const e of matchedEdges) {
      relatedIds.add(e.from);
      relatedIds.add(e.to);
    }
  }

  const q = filters.query?.trim().toLowerCase();
  const lic = filters.spdxLicense?.trim().toLowerCase();
  const lang = filters.inputLanguage?.trim().toLowerCase();

  const tools = Object.values(arena.tools)
    .filter((t) => {
      if (relatedIds && !relatedIds.has(t.id)) return false;
      if (filters.pool && t.pool !== filters.pool) return false;
      if (filters.d2Family && t.d2Family !== filters.d2Family) return false;
      if (filters.d3Paradigm && !t.d3Paradigms.includes(filters.d3Paradigm)) return false;
      if (filters.verificationTier && t.verificationTier !== filters.verificationTier) return false;
      if (filters.maturity && t.maturity !== filters.maturity) return false;
      if (filters.evidenceKind && t.evidenceKind !== filters.evidenceKind) return false;
      if (filters.repoAdoption && t.repoAdoption !== filters.repoAdoption) return false;
      if (lic && !(t.spdxLicense ?? '').toLowerCase().includes(lic)) return false;
      if (lang && !(t.inputLanguages ?? []).some((x) => x.toLowerCase() === lang)) return false;
      if (q) {
        const hay = [
          t.id,
          t.name,
          t.summary,
          ...(t.aliases ?? []),
          ...(t.renamedFrom ?? []),
          ...(t.techniques ?? []),
          ...(t.inputLanguages ?? []),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  const visibleIds = new Set(tools.map((t) => t.id));
  const edges = filters.relatedTo
    ? matchedEdges
    : arena.edges.filter((e) => visibleIds.has(e.from) && visibleIds.has(e.to));

  return { tools, edges };
}

// ── Arena #2 (Modeling & Simulation Systems) — Pure Zero-Dep Query Helper ──

export type ModelingPurpose = 'descriptive' | 'analytical' | 'predictive' | 'prescriptive' | 'executable';

export type FormalismKind =
  | 'graphical_notation'
  | 'textual_dsl'
  | 'equation_based'
  | 'discrete_event'
  | 'agent_based'
  | 'process_mining'
  | 'stock_flow'
  | 'causal_probabilistic'
  | 'data_balance';

export interface ModelingEntry {
  id: string;
  name: string;
  summary: string;
  aliases?: string[];
  projectUrl?: string;
  repositoryUrl?: string;
  doi?: string;
  d1Arena: string;
  d2Family: string;
  d3Paradigms: string[];
  depth: AtlasIndexingDepth;
  modelingPurpose: ModelingPurpose;
  formalismKind: FormalismKind;
  appliesLenses: string[];
  servesDomains: string[];
  pool: RegistryPool;
  maturity: string;
  spdxLicense?: string;
  surfaces: string[];
  runtimes: string[];
  latestVersion?: string;
  releaseDate?: string;
  recordedAt: string;
  evidenceKind: RegistryEvidenceKind;
  sourceUrls?: string[];
  rationaleStatus: AtlasRationaleStatus;
  rationale?: string;
  inclusionBasis?: string;
  nonClaims?: string;
  externalRefs?: Array<{
    catalog: string;
    externalId: string;
    status: 'mapped' | 'imported' | 'excluded';
    url?: string;
    reason?: string;
    lastCheckedAt?: string;
  }>;
}

export interface ReverseArenaIndex {
  byDomain: Record<string, string[]>;
  byLens: Record<string, string[]>;
}

export interface ModelingSystemsArena {
  schemaVersion: string;
  d1Id: string;
  d1Name: string;
  recordedAt: string;
  d2Families: Record<string, { id: string; name: string; summary: string }>;
  d3Paradigms: Record<string, { id: string; name: string; d2Families: string[]; summary: string }>;
  tools: Record<string, ModelingEntry>;
  edges: VerificationToolEdge[];
  reverseIndex?: ReverseArenaIndex;
}

export interface ModelingSystemsQuery {
  pool?: RegistryPool;
  d2Family?: string;
  d3Paradigm?: string;
  modelingPurpose?: ModelingPurpose;
  formalismKind?: FormalismKind;
  forDomain?: string;
  forLens?: string;
  maturity?: string;
  evidenceKind?: RegistryEvidenceKind;
  spdxLicense?: string;
  relatedTo?: string;
  query?: string;
}

export function queryModelingSystems(
  arena: ModelingSystemsArena,
  filters: ModelingSystemsQuery = {}
): { tools: ModelingEntry[]; edges: VerificationToolEdge[] } {
  let relatedIds: Set<string> | undefined;
  let matchedEdges = arena.edges;

  if (filters.relatedTo) {
    const target = filters.relatedTo.trim();
    matchedEdges = arena.edges.filter((e) => e.from === target || e.to === target);
    relatedIds = new Set<string>([target]);
    for (const e of matchedEdges) {
      relatedIds.add(e.from);
      relatedIds.add(e.to);
    }
  }

  const q = filters.query?.trim().toLowerCase();
  const lic = filters.spdxLicense?.trim().toLowerCase();

  const tools = Object.values(arena.tools)
    .filter((t) => {
      if (relatedIds && !relatedIds.has(t.id)) return false;
      if (filters.pool && t.pool !== filters.pool) return false;
      if (filters.d2Family && t.d2Family !== filters.d2Family) return false;
      if (filters.d3Paradigm && !t.d3Paradigms.includes(filters.d3Paradigm)) return false;
      if (filters.modelingPurpose && t.modelingPurpose !== filters.modelingPurpose) return false;
      if (filters.formalismKind && t.formalismKind !== filters.formalismKind) return false;
      if (filters.forDomain && !t.servesDomains.includes(filters.forDomain)) return false;
      if (filters.forLens && !t.appliesLenses.includes(filters.forLens)) return false;
      if (filters.maturity && t.maturity !== filters.maturity) return false;
      if (filters.evidenceKind && t.evidenceKind !== filters.evidenceKind) return false;
      if (lic && !(t.spdxLicense ?? '').toLowerCase().includes(lic)) return false;
      if (q) {
        const hay = [
          t.id,
          t.name,
          t.summary,
          t.modelingPurpose,
          t.formalismKind,
          ...(t.aliases ?? []),
          ...t.servesDomains,
          ...t.appliesLenses,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  const visibleIds = new Set(tools.map((t) => t.id));
  const edges = filters.relatedTo
    ? matchedEdges
    : arena.edges.filter((e) => visibleIds.has(e.from) && (visibleIds.has(e.to) || e.to.startsWith('tool:')));

  return { tools, edges };
}

// ── Source Metaregistry ("Registry of Registries") — Pure Zero-Dep Query Helper ──

export interface AuthoritySourceEdge {
  from: string;
  to: string;
  type: string;
  rationale?: string;
}

export interface AuthoritySourceEntry {
  id: string;
  name: string;
  summary: string;
  sourceKind: string;
  authorityLevel: string;
  governance: string;
  status: string;
  accessModel: string;
  homepageUrl: string;
  machineEndpoint?: string;
  formats: string[];
  apiProtocols: string[];
  metadataLicense?: string;
  foundedYear?: number;
  publicationSchedule: {
    cadence: string;
    recurringSeason?: string;
    colocatedVenue?: string;
    latestEdition?: string;
    nextExpectedEdition?: string;
  };
  sourceModifiedAt?: string;
  lastPulledAt?: string;
  snapshotRef?: string;
  recordedAt: string;
  communityAcceptance: string;
  acceptanceBasis?: string;
  coversArenas: string[];
  coversD2Families: string[];
  coverageClaims: Array<{ target: string; level: string; scopeNote: string }>;
  doesNotCover: string[];
  reconcilerScript?: string;
  differsOn?: Record<string, string>;
  evidenceKind: RegistryEvidenceKind;
  rationaleStatus: AtlasRationaleStatus;
  sourceUrls?: string[];
  rationale?: string;
  nonClaims?: string;
}

export interface MetaregistryData {
  schemaVersion: string;
  recordedAt: string;
  sources: Record<string, AuthoritySourceEntry>;
  sourceEdges: AuthoritySourceEdge[];
  knownUncoveredGaps: Array<{ target: string; severity: string; note: string }>;
  coverage?: {
    arenaId: string;
    recordedAt: string;
    sourceCount: number;
    toolCount: number;
    totalMappedTools: number;
    overallMappedRatio: number;
    byD2: Array<{
      d2Id: string;
      name: string;
      toolCount: number;
      mappedToolCount: number;
      mappedRatio: number;
      sourceClaimCount: number;
      gapStatus: string;
      claims: Array<{ sourceId: string; level: string; scopeNote: string }>;
    }>;
    byD3: Array<{
      paradigmId: string;
      name: string;
      d2Families: string[];
      toolCount: number;
      mappedToolCount: number;
      claims: Array<{ sourceId: string; level: string; scopeNote: string }>;
      gapStatus: string;
    }>;
    uncoveredParadigmIds: string[];
    knownUncoveredGaps: Array<{ target: string; severity: string; note: string }>;
  };
}

export interface AuthoritySourceQuery {
  sourceKind?: string;
  authorityLevel?: string;
  governance?: string;
  communityAcceptance?: string;
  accessModel?: string;
  cadence?: string;
  coversD2?: string;
  status?: string;
  relatedTo?: string;
  query?: string;
}

export function queryAuthoritySources(
  metaReg: MetaregistryData,
  filters: AuthoritySourceQuery = {}
): { sources: AuthoritySourceEntry[]; edges: AuthoritySourceEdge[] } {
  let relatedIds: Set<string> | undefined;
  let matchedEdges = metaReg.sourceEdges;

  if (filters.relatedTo) {
    const target = filters.relatedTo.trim();
    matchedEdges = metaReg.sourceEdges.filter((e) => e.from === target || e.to === target);
    relatedIds = new Set<string>([target]);
    for (const e of matchedEdges) {
      relatedIds.add(e.from);
      relatedIds.add(e.to);
    }
  }

  const q = filters.query?.trim().toLowerCase();
  const sources = Object.values(metaReg.sources)
    .filter((s) => {
      if (relatedIds && !relatedIds.has(s.id)) return false;
      if (filters.sourceKind && s.sourceKind !== filters.sourceKind) return false;
      if (filters.authorityLevel && s.authorityLevel !== filters.authorityLevel) return false;
      if (filters.governance && s.governance !== filters.governance) return false;
      if (filters.communityAcceptance && s.communityAcceptance !== filters.communityAcceptance) return false;
      if (filters.accessModel && s.accessModel !== filters.accessModel) return false;
      if (filters.cadence && s.publicationSchedule.cadence !== filters.cadence) return false;
      if (filters.coversD2 && !s.coversD2Families.includes(filters.coversD2)) return false;
      if (filters.status && s.status !== filters.status) return false;
      if (q) {
        const hay = [s.id, s.name, s.summary, s.acceptanceBasis ?? '', ...s.doesNotCover].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  const visibleIds = new Set(sources.map((s) => s.id));
  const edges = filters.relatedTo
    ? matchedEdges
    : metaReg.sourceEdges.filter((e) => visibleIds.has(e.from) && visibleIds.has(e.to));

  return { sources, edges };
}

// ── Layer 4 (Make Sense): Zero-dep pure query types & helpers ──

export type EpistemicState = 'supported' | 'refuted' | 'both_conflict' | 'unknown';
export type ReasoningMode = 'deductive' | 'empirical' | 'abductive' | 'analogical' | 'dialectical';
export type ConflictStatus =
  | 'open'
  | 'resolved_keep_local'
  | 'resolved_take_upstream'
  | 'resolved_split_entry'
  | 'resolved_deferred';

export interface ClaimRecord {
  id: string;
  subjectId: string;
  field: string;
  value: unknown;
  epistemicState: EpistemicState;
  reasoningMode: ReasoningMode;
  evidenceKind: RegistryEvidenceKind;
  sourceId: string;
  snapshotRef: string;
  recordedAt: string;
  verifierRef?: string;
  nonClaims?: string;
}

export interface ConflictPosition {
  sourceId: string;
  snapshotRef: string;
  value: unknown;
  note?: string;
}

export interface ConflictRecord {
  id: string;
  subjectId: string;
  field: string;
  positions: ConflictPosition[];
  status: ConflictStatus;
  resolutionBasis?: string;
  decidedBy?: 'human' | 'policy_rule';
  decidedAt?: string;
}

export interface TradeoffDimension {
  name: string;
  winner?: string;
  notes: string;
}

export interface TradeoffCard {
  id: string;
  question: string;
  candidates: string[];
  dimensions: TradeoffDimension[];
  winsWhen: string[];
  failsWhen: string[];
  rebuttals: string[];
  evidenceKind: RegistryEvidenceKind;
  rationaleStatus: 'verified' | 'unverified_seed';
  sourceUrls?: string[];
  nonClaims: string;
  recordedAt: string;
}

export interface ReasoningTrace {
  id: string;
  question: string;
  mode: ReasoningMode;
  premises: string[];
  competingHypotheses: string[];
  falsifier: string;
  verifierCommand?: string;
  conclusion: string;
  epistemicState: EpistemicState;
  nonClaims: string;
  recordedAt: string;
}

export interface FourFunctionSummary {
  arenaId: string;
  recordedAt: string;
  what: { totalTools: number; withD1ToD5: number; withPoolAndMaturity: number; coverageRatio: number };
  where: { totalSources: number; verifiedSources: number; withDoesNotCover: number; coverageRatio: number };
  how: { totalSources: number; pulledSources: number; linkedTools: number; linkRatio: number; note: string };
  reconciliation4A: {
    receiptsScanned: number;
    autoProvenanceCount: number;
    autoOpenConflictsCount: number;
    toolsWithAutoProvenance: number;
    linkedToolProvenanceRatio: number;
  };
  sensemaking4B: {
    activeTradeoffCards: number;
    verifiedTradeoffs: number;
    reasoningTraces: number;
    resolvedConflicts: number;
    openManualConflicts: number;
    note: string;
  };
}

export interface SensemakingData {
  schemaVersion: string;
  arenaId: string;
  recordedAt: string;
  claims: Record<string, ClaimRecord>;
  conflicts: Record<string, ConflictRecord>;
  tradeoffs: Record<string, TradeoffCard>;
  traces: Record<string, ReasoningTrace>;
  fourFunctions?: FourFunctionSummary;
}

export interface SensemakingQuery {
  subjectId?: string;
  conflictStatus?: ConflictStatus;
  tradeoffId?: string;
  mode?: ReasoningMode;
  epistemicState?: EpistemicState;
}

export function querySensemaking(
  data: SensemakingData,
  filters: SensemakingQuery = {}
): {
  claims: ClaimRecord[];
  conflicts: ConflictRecord[];
  tradeoffs: TradeoffCard[];
  traces: ReasoningTrace[];
  fourFunctions?: FourFunctionSummary;
} {
  const claims = Object.values(data.claims)
    .filter((c) => {
      if (filters.subjectId && c.subjectId !== filters.subjectId) return false;
      if (filters.mode && c.reasoningMode !== filters.mode) return false;
      if (filters.epistemicState && c.epistemicState !== filters.epistemicState) return false;
      return true;
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  const conflicts = Object.values(data.conflicts)
    .filter((cf) => {
      if (filters.subjectId && cf.subjectId !== filters.subjectId) return false;
      if (filters.conflictStatus && cf.status !== filters.conflictStatus) return false;
      return true;
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  const tradeoffs = Object.values(data.tradeoffs)
    .filter((tr) => {
      if (filters.tradeoffId && tr.id !== filters.tradeoffId) return false;
      if (filters.subjectId && !tr.candidates.includes(filters.subjectId)) return false;
      return true;
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  const traces = Object.values(data.traces)
    .filter((tc) => {
      if (filters.mode && tc.mode !== filters.mode) return false;
      if (filters.epistemicState && tc.epistemicState !== filters.epistemicState) return false;
      return true;
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  return { claims, conflicts, tradeoffs, traces, fourFunctions: data.fourFunctions };
}
