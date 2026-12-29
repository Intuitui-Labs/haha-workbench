// Closed CUE functional ontology of HAHA Workbench itself (Layer M).
// Complements src/core/capabilityGraph.ts (runtime profile inspector) with a formal,
// drift-checked spec of what every module, port, cartridge, adapter, view, exporter,
// CLI, and MCP surface takes, emits, refuses to claim, and is verified by.

package workbench

#ArchLayer:     "L0" | "L1" | "L2" | "L3" | "Shell" | "Spine"
#ComponentKind: "core_module" | "port" | "cartridge" | "adapter" | "view" | "exporter" | "cli" | "mcp"
#RationaleStatus: "verified" | "unverified_seed"
#EdgeType: "implements_port" | "uses_port" | "renders_via" | "exports_via" | "verifies" | "projects_into" | "composes"

#WorkbenchComponent: {
	id:              string & !=""
	name:            string & !=""
	kind:            #ComponentKind
	layer:           #ArchLayer
	repoPath:        string & !=""
	inventoryKey:    string & !="" // Exact token matched against atlas.cue repoInventory
	summary:         string & !=""
	inputs:          [string & !="", ...string & !=""]
	outputs:         [string & !="", ...string & !=""]
	portsUsed?:      [...string & !=""]
	nonClaims:       string & !=""
	verifiedBy:      [string & !="", ...string & !=""]
	rationaleStatus: #RationaleStatus
}

#WorkbenchEdge: {
	from:       string & !=""
	to:         string & !=""
	type:       #EdgeType
	rationale?: string
}

workbench: {
	schemaVersion: "0.1.0"
	recordedAt:    "2026-12-24"
	components: [string]: #WorkbenchComponent
	components: {
		// ── L0 Core Modules (zero external runtime deps) ──
		"core:atlas": {
			id: "core:atlas", name: "Atlas Types & Seed Index", kind: "core_module", layer: "L0",
			repoPath: "src/core/atlas.ts", inventoryKey: "atlas",
			summary: "Pure TypeScript types and seed metadata aligned with ontology/atlas.cue.",
			inputs: ["compiled atlas JSON"], outputs: ["AtlasDomain[]", "terminology guardrails"],
			nonClaims: "Does not replace CUE as the canonical Layer M validator.",
			verifiedBy: ["tests/atlas.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:atlasGraph": {
			id: "core:atlasGraph", name: "Atlas Graph Projector", kind: "core_module", layer: "L0",
			repoPath: "src/core/atlasGraph.ts", inventoryKey: "atlasGraph",
			summary: "Projects compiled ontology JSONs into standard HahaDoc<GraphPayload> with cross-arena bridge resolution and layered layout fallback.",
			inputs: ["atlas/arenas/sources/workbench/pipeline/skins JSON"], outputs: ["HahaDoc<GraphPayload>", "ComputedGraphGeometry"],
			nonClaims: "Reflects declared relations in ontology/*.cue, not exhaustive external dependencies.",
			verifiedBy: ["tests/visualSkin.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:capabilityGraph": {
			id: "core:capabilityGraph", name: "Runtime Capability Graph", kind: "core_module", layer: "L0",
			repoPath: "src/core/capabilityGraph.ts", inventoryKey: "capabilityGraph",
			summary: "Builds live hierarchical graph of workbench profiles, active cartridges, views, and codecs.",
			inputs: ["WorkbenchProfile[]", "registered cartridges"], outputs: ["HahaDoc<GraphPayload>"],
			nonClaims: "Runtime view only — formal specs and nonClaims live in ontology/workbench/workbench.cue.",
			verifiedBy: ["tests/haha.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:diff": {
			id: "core:diff", name: "Structural Doc Diff", kind: "core_module", layer: "L0",
			repoPath: "src/core/diff.ts", inventoryKey: "diff",
			summary: "Computes added, modified, and removed elements between baseline and current HahaDoc.",
			inputs: ["baseline HahaDoc", "current HahaDoc"], outputs: ["DocDiff"],
			nonClaims: "Structural ID diff only; does not determine semantic equivalence.",
			verifiedBy: ["tests/haha.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:envelope": {
			id: "core:envelope", name: "ArtifactEnvelope & LayoutDoc", kind: "core_module", layer: "L0",
			repoPath: "src/core/envelope.ts", inventoryKey: "envelope",
			summary: "Canonical envelope carrying id, time, observer, confidence, evidence, and parent-relative LayoutDoc.",
			inputs: ["artifact metadata"], outputs: ["ArtifactEnvelope", "HahaDoc<T>", "LayoutDoc"],
			nonClaims: "Schema envelope alone does not verify empirical truth of evidence links.",
			verifiedBy: ["tests/haha.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:nudges": {
			id: "core:nudges", name: "Nudges & oa:Annotation", kind: "core_module", layer: "L0",
			repoPath: "src/core/nudges.ts", inventoryKey: "nudges",
			summary: "ID-anchored comment/question/proposal queue with CVD-safe pin metadata and W3C Web Annotation JSON-LD export.",
			inputs: ["NudgeItem input", "target ID"], outputs: ["NudgeDoc", "NudgeBundle", "oa:Annotation JSON-LD"],
			nonClaims: "Does not auto-apply edits without a validated patch receipt.",
			verifiedBy: ["tests/export.parity.test.ts", "tests/shacl.dual.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:patch": {
			id: "core:patch", name: "Deterministic Patch & Undo", kind: "core_module", layer: "L0",
			repoPath: "src/core/patch.ts", inventoryKey: "patch",
			summary: "Applies atomic PatchOp batches emitting inverseOps and PatchReceipt hashes.",
			inputs: ["HahaDoc", "PatchOp[]"], outputs: ["nextDoc", "inverseOps", "PatchReceipt"],
			nonClaims: "No distributed CRDT conflict resolution.",
			verifiedBy: ["tests/haha.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:payloads": {
			id: "core:payloads", name: "Typed Graph/Table/Field IR", kind: "core_module", layer: "L0",
			repoPath: "src/core/payloads.ts", inventoryKey: "payloads",
			summary: "Disjoint payload schemas (GraphPayload, TablePayload, FieldPayload), NodeArchetype, EdgeSemantic, and type guards.",
			inputs: ["raw payload objects"], outputs: ["typed IR payloads"],
			nonClaims: "Domain-free IR — contains zero waste, physics, or business nouns.",
			verifiedBy: ["tests/haha.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:registry": {
			id: "core:registry", name: "Cartridge Registry", kind: "core_module", layer: "L0",
			repoPath: "src/core/registry.ts", inventoryKey: "registry",
			summary: "Registers and runs pluggable cartridges (validation, transforms) against active HahaDoc.",
			inputs: ["HahaCartridge[]", "HahaDoc"], outputs: ["diagnostics[]"],
			nonClaims: "Does not enforce sandbox isolation for arbitrary third-party JS plugins.",
			verifiedBy: ["tests/haha.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:serialize": {
			id: "core:serialize", name: "Canonical Serializer", kind: "core_module", layer: "L0",
			repoPath: "src/core/serialize.ts", inventoryKey: "serialize",
			summary: "Deterministic key-sorted JSON serialization for stable diffs and content hashes.",
			inputs: ["arbitrary JSON value"], outputs: ["canonical JSON string"],
			nonClaims: "Does not substitute for cryptographic signing.",
			verifiedBy: ["tests/haha.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:timeline": {
			id: "core:timeline", name: "Bitemporal Timeline", kind: "core_module", layer: "L0",
			repoPath: "src/core/timeline.ts", inventoryKey: "timeline",
			summary: "Separates valid-time world_changed events from recorded-time correction entries.",
			inputs: ["envelope.meta.changeLog"], outputs: ["partitioned timeline events"],
			nonClaims: "Optional facet — not a temporal SQL engine.",
			verifiedBy: ["tests/visualSkin.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:visualSkin": {
			id: "core:visualSkin", name: "VisualSkin v0.2 Contract", kind: "core_module", layer: "L0",
			repoPath: "src/core/visualSkin.ts", inventoryKey: "visualSkin",
			summary: "Domain-free 4-channel dressing schema (mark, posture, count, ink), XSS guard, and ontology term-grounding validator.",
			inputs: ["VisualSkin JSON", "HahaDoc<GraphPayload>"], outputs: ["validation result", "resolved channel specs"],
			nonClaims: "Validates markup safety and term links — not aesthetic quality or empirical truth.",
			verifiedBy: ["tests/visualSkin.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:skinScene": {
			id: "core:skinScene", name: "Pure SVG Scene Builder", kind: "core_module", layer: "L0",
			repoPath: "src/core/skinScene.ts", inventoryKey: "skinScene",
			summary: "Single source of truth computing 4-channel node geometry, strip-lr/tb layouts, ELK bend-points, and exact cubic Bezier t=0.5 labels.",
			inputs: ["HahaDoc<GraphPayload>", "LayoutDoc?", "VisualSkin"], outputs: ["SkinScene IR", "SVG inner markup"],
			nonClaims: "Does not run interactive event loops or replace ELK obstacle avoidance when LayoutDoc is absent.",
			verifiedBy: ["tests/export.parity.test.ts", "tests/visualSkin.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:workbenches": {
			id: "core:workbenches", name: "Workbench Profiles", kind: "core_module", layer: "L0",
			repoPath: "src/core/workbenches.ts", inventoryKey: "workbenches",
			summary: "Defines and composes the 5 workbench projections (canvas, math, ontology, idp, placid).",
			inputs: ["workbench IDs"], outputs: ["composed views/cartridges/codecs"],
			nonClaims: "Projections share one IR; profiles are not separate apps or repos.",
			verifiedBy: ["tests/haha.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:bundle": {
			id: "core:bundle", name: "WorkspaceBundle Linker", kind: "core_module", layer: "L0",
			repoPath: "src/core/bundle.ts", inventoryKey: "bundle",
			summary: "Links multiple HahaDocs (Graph | Table | Field) over shared IDs with dangling-link checks, entity lookup, and bitemporal slicing.",
			inputs: ["WorkspaceBundle", "entityId", "TimelineFilter"], outputs: ["validation report", "entity matches", "timeline slice"],
			nonClaims: "In-memory structural linker; not a distributed graph database.",
			verifiedBy: ["tests/education.pilot.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:directedTemporalGraph": {
			id: "core:directedTemporalGraph", name: "Directed Temporal Graph Engine", kind: "core_module", layer: "L0",
			repoPath: "src/core/directedTemporalGraph.ts", inventoryKey: "directedTemporalGraph",
			summary: "Domain-free engine preserving directed, weighted, asymmetric temporal edges without auto-symmetrizing or hiding bimodal spread behind averages.",
			inputs: ["DirectedRelationEvent[]", "time window"], outputs: ["asymmetric edge totals", "top-vs-bottom divergence", "cumulative series"],
			nonClaims: "Distinguishes undirected sensor proximity from directed nominations structurally; does not infer social intent or causality.",
			verifiedBy: ["tests/directedTemporalGraph.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:interactionDynamics": {
			id: "core:interactionDynamics", name: "Interaction & Feedback Dynamics", kind: "core_module", layer: "L0",
			repoPath: "src/core/interactionDynamics.ts", inventoryKey: "interactionDynamics",
			summary: "Domain-free multi-scale attention budget, spatial mobility/rotation, delayed rapport baseline, and mutual feedback simulation scaffold.",
			inputs: ["SpatialSeat[]", "InteractionMode", "MobilityCadence", "cycle params"], outputs: ["per-cycle traces", "cumulative attention equity", "emergent patterns"],
			nonClaims: "Stylized mechanism scaffold for surfacing structural blind spots; not a calibrated predictive forecast.",
			verifiedBy: ["tests/interactionDynamics.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:temporalScale": {
			id: "core:temporalScale", name: "Nested Temporal Scale Scaffold", kind: "core_module", layer: "L0",
			repoPath: "src/core/temporalScale.ts", inventoryKey: "temporalScale",
			summary: "Default nested calendar/cyclic hierarchy (second -> minute -> hour -> day -> week -> month -> year) with drill-down/drill-up cursor filtering.",
			inputs: ["TemporalLevel", "DomainCycleSpec?", "NestedTimeCursor"], outputs: ["nesting chain", "cursor window", "filtered items"],
			nonClaims: "Calendar/cyclic scale only — strictly disjoint from bitemporal record time (timeline.ts) and animation playback clocks.",
			verifiedBy: ["tests/visualCraft.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:visualCraft": {
			id: "core:visualCraft", name: "Visual Craft Manifest Contract", kind: "core_module", layer: "L0",
			repoPath: "src/core/visualCraft.ts", inventoryKey: "visualCraft",
			summary: "Decoupled, queryable manifest contract linking skeleton notations, spatial composition, dressing/copy, nested temporality, and motion/playback.",
			inputs: ["VisualCraftManifest JSON"], outputs: ["structural validation report", "linkage/rationale checks"],
			nonClaims: "Validates separation, linkage, consistency, and non-placeholder rationales — not aesthetic beauty or human meaning.",
			verifiedBy: ["tests/visualCraft.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:directedTemporalHypergraph": {
			id: "core:directedTemporalHypergraph", name: "Directed Temporal Hypergraph & Complexity Engine", kind: "core_module", layer: "L0",
			repoPath: "src/core/directedTemporalHypergraph.ts", inventoryKey: "directedTemporalHypergraph",
			summary: "Domain-free higher-order temporal hyperedges (G5/G6/G7 tags), motif counting, RHEM-inspired permutation null baseline, TGB chronological split, and Davis-Sumara 5-condition proxies.",
			inputs: ["DirectedHyperEvent[]", "nodeIds", "seed"], outputs: ["pairwise projection + lossiness warnings", "motifs", "null baseline z-scores", "chronological split", "complexity proxies"],
			nonClaims: "Seeded permutation null is not full Cox regression; complexity proxies are necessary-enabling indicators, not guarantees of emergence.",
			verifiedBy: ["tests/directedTemporalHypergraph.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:simulationSpec": {
			id: "core:simulationSpec", name: "OddVisaSpec Contract", kind: "core_module", layer: "L0",
			repoPath: "src/core/simulationSpec.ts", inventoryKey: "simulationSpec",
			summary: "Machine-parseable ABM specification contract aligned with ODD, VISA, and ODD+LLM enforcing fail_loudly validation and mandatory nonClaims.",
			inputs: ["OddVisaSpec JSON"], outputs: ["validation report"],
			nonClaims: "Schema discipline reduces ambiguity and bans silent defaults; does not guarantee reproducibility of external LLM providers.",
			verifiedBy: ["tests/simulationSpec.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:portRegistry": {
			id: "core:portRegistry", name: "Universal Port Registry", kind: "core_module", layer: "L0",
			repoPath: "src/core/portRegistry.ts", inventoryKey: "portRegistry",
			summary: "Zero-dep registry supporting all built-in HAHA ports and arbitrary custom port IDs with priority and duplicate-ID conflict policies.",
			inputs: ["PortBinding", "PortConflictPolicy"], outputs: ["resolved PortBinding", "PortRegistryResult"],
			nonClaims: "In-process binding registry only; does not enforce runtime sandboxing across untrusted code.",
			verifiedBy: ["tests/extensions.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"core:extensions": {
			id: "core:extensions", name: "Extension Manifest & Lifecycle Host", kind: "core_module", layer: "L0",
			repoPath: "src/core/extensions.ts", inventoryKey: "extensions",
			summary: "Zero-dep manifest validator, semver checker, and async ExtensionHost supporting builtin, npm, GitHub, local-path, remote-http, cli-stdio, and data-pack origins with atomic rollback and timeout.",
			inputs: ["HahaExtensionManifest", "ExtensionLoaderEntry"], outputs: ["ExtensionHostSnapshot", "MissingDocRequirements", "ExtensionDiagnostic[]"],
			portsUsed: ["port:IExtensionHostPort"],
			nonClaims: "Does not auto-download or execute untrusted remote code without a host-registered loader.",
			verifiedBy: ["tests/extensions.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}

		// ── L0 Ports (zero-dep hexagonal seams) ──
		"port:IAgentBridgePort": {
			id: "port:IAgentBridgePort", name: "IAgentBridgePort", kind: "port", layer: "L0",
			repoPath: "src/ports/IAgentBridgePort.ts", inventoryKey: "IAgentBridgePort",
			summary: "Streams bidirectional Human <-> Agent events (AG-UI 1.0 compatible seam).",
			inputs: ["AgentEvent"], outputs: ["subscribed stream"],
			nonClaims: "Interface only; does not embed an LLM client.",
			verifiedBy: ["tests/agui.adapter.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"port:IArchRulePort": {
			id: "port:IArchRulePort", name: "IArchRulePort", kind: "port", layer: "L0",
			repoPath: "src/ports/IArchRulePort.ts", inventoryKey: "IArchRulePort",
			summary: "Vendor-neutral architecture-rule check port enabling dual-port ArchUnitTS vs dependency-cruiser runs.",
			inputs: ["repo root", "rule specs"], outputs: ["ArchCheckResult[]"],
			nonClaims: "Checks static imports/cycles only, not runtime behavior.",
			verifiedBy: ["tests/arch/arch.dual.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"port:ICanvasViewPort": {
			id: "port:ICanvasViewPort", name: "ICanvasViewPort", kind: "port", layer: "L0",
			repoPath: "src/ports/ICanvasViewPort.ts", inventoryKey: "ICanvasViewPort",
			summary: "Canvas rendering seam decoupling core IR from @xyflow/react.",
			inputs: ["GraphPayload", "LayoutDoc"], outputs: ["canvas interactions"],
			nonClaims: "Interface contract only.",
			verifiedBy: ["tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"port:ICodecPort": {
			id: "port:ICodecPort", name: "ICodecPort", kind: "port", layer: "L0",
			repoPath: "src/ports/ICodecPort.ts", inventoryKey: "ICodecPort",
			summary: "Bi-directional import/export codec seam for JSON, Canvas, Mermaid, YAML, Table, Placid.",
			inputs: ["raw text", "HahaDoc"], outputs: ["HahaDoc", "encoded text"],
			nonClaims: "Lossy text formats (e.g. Mermaid) disclose dropped metadata.",
			verifiedBy: ["tests/haha.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"port:IExtensionHostPort": {
			id: "port:IExtensionHostPort", name: "IExtensionHostPort", kind: "port", layer: "L0",
			repoPath: "src/ports/IExtensionHostPort.ts", inventoryKey: "IExtensionHostPort",
			summary: "Hexagonal config persistence and dynamic loader seams (IExtensionConfigPort, IExtensionLoaderPort) for modular default/optional extensions.",
			inputs: ["HahaExtensionManifest"], outputs: ["HahaExtensionModule", "enabled IDs"],
			nonClaims: "Interface contracts only; loader security depends on host wiring.",
			verifiedBy: ["tests/extensions.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"port:ILayoutPort": {
			id: "port:ILayoutPort", name: "ILayoutPort", kind: "port", layer: "L0",
			repoPath: "src/ports/ILayoutPort.ts", inventoryKey: "ILayoutPort",
			summary: "Pin-preserving layout computation seam with optional edge bend-point sections.",
			inputs: ["GraphPayload", "LayoutDoc?"], outputs: ["LayoutDoc"],
			nonClaims: "Deterministic layout depends on the chosen adapter.",
			verifiedBy: ["tests/haha.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"port:INudgePinPort": {
			id: "port:INudgePinPort", name: "INudgePinPort", kind: "port", layer: "L0",
			repoPath: "src/ports/INudgePinPort.ts", inventoryKey: "INudgePinPort",
			summary: "Mounts and syncs ID-anchored audit pins in localStorage or external API.",
			inputs: ["pin config"], outputs: ["mounted pin surface"],
			nonClaims: "Optional sync; offline localStorage is the default.",
			verifiedBy: ["tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"port:IPortalDataPort": {
			id: "port:IPortalDataPort", name: "IPortalDataPort", kind: "port", layer: "L0",
			repoPath: "src/ports/IPortalDataPort.ts", inventoryKey: "IPortalDataPort",
			summary: "Read-only IDP repo-scan and portal data seam.",
			inputs: ["repo path"], outputs: ["portal summary data"],
			nonClaims: "Read-only portal surface inside the broader IDP.",
			verifiedBy: ["tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"port:IRuntimePort": {
			id: "port:IRuntimePort", name: "IRuntimePort", kind: "port", layer: "L0",
			repoPath: "src/ports/IRuntimePort.ts", inventoryKey: "IRuntimePort",
			summary: "Executable simulation/solver runtime contract for cartridges (QCA, Kuramoto, stock-flow).",
			inputs: ["HahaDoc", "params"], outputs: ["trajectory / result"],
			nonClaims: "Illustrative runtimes do not replace calibrated scientific solvers.",
			verifiedBy: ["tests/visualSkin.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"port:ISimulationTracePort": {
			id: "port:ISimulationTracePort", name: "ISimulationTracePort", kind: "port", layer: "L0",
			repoPath: "src/ports/ISimulationTracePort.ts", inventoryKey: "ISimulationTracePort",
			summary: "Zero-dep hexagonal seam enabling dual-engine ABM comparison (TypeScript core vs. real Mesa 3.5.5 sidecar) over the exact same OddVisaSpec.",
			inputs: ["OddVisaSpec"], outputs: ["SimulationTrace"],
			nonClaims: "Defines trace contract only; runtime execution and determinism depend on each adapter.",
			verifiedBy: ["tests/sim/simulation.dual.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"port:ISchemaValidator": {
			id: "port:ISchemaValidator", name: "ISchemaValidator", kind: "port", layer: "L0",
			repoPath: "src/ports/ISchemaValidator.ts", inventoryKey: "ISchemaValidator",
			summary: "Standard Schema v1 validator seam swapping Pure TS vs Zod cleanly.",
			inputs: ["unknown data"], outputs: ["validated result | issues"],
			nonClaims: "Closed-world runtime checks only.",
			verifiedBy: ["tests/haha.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"port:ISidePanelPort": {
			id: "port:ISidePanelPort", name: "ISidePanelPort", kind: "port", layer: "L0",
			repoPath: "src/ports/ISidePanelPort.ts", inventoryKey: "ISidePanelPort",
			summary: "Host contract for opening raw JSON, docs, and Type Lab side panels.",
			inputs: ["panel descriptor"], outputs: ["panel visibility state"],
			nonClaims: "Presentation seam only.",
			verifiedBy: ["tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"port:IStoragePort": {
			id: "port:IStoragePort", name: "IStoragePort", kind: "port", layer: "L0",
			repoPath: "src/ports/IStoragePort.ts", inventoryKey: "IStoragePort",
			summary: "Persistence seam for memory, browser localStorage, and Node FS/Git storage.",
			inputs: ["doc ID", "HahaDoc"], outputs: ["stored/loaded HahaDoc"],
			nonClaims: "No built-in cloud database or auth.",
			verifiedBy: ["tests/haha.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"port:IWorkbenchProfilePort": {
			id: "port:IWorkbenchProfilePort", name: "IWorkbenchProfilePort", kind: "port", layer: "L0",
			repoPath: "src/ports/IWorkbenchProfilePort.ts", inventoryKey: "IWorkbenchProfilePort",
			summary: "Loads and persists enabled workbench projection IDs.",
			inputs: ["workbench IDs"], outputs: ["active profile list"],
			nonClaims: "Local preference storage only.",
			verifiedBy: ["tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"port:IStateCatalogPort": {
			id: "port:IStateCatalogPort", name: "IStateCatalogPort", kind: "port", layer: "L0",
			repoPath: "src/ports/IStateCatalogPort.ts", inventoryKey: "IStateCatalogPort",
			summary: "Port contract for UI state-catalog fixtures and evidence status.",
			inputs: ["component state spec"], outputs: ["catalog entries"],
			nonClaims: "Contract only; marked unverified_seed awaiting dedicated port audit.",
			verifiedBy: ["tests/purity.test.ts"], rationaleStatus: "unverified_seed",
		}
		"port:ITokenBridgePort": {
			id: "port:ITokenBridgePort", name: "ITokenBridgePort", kind: "port", layer: "L0",
			repoPath: "src/ports/ITokenBridgePort.ts", inventoryKey: "ITokenBridgePort",
			summary: "Port contract bridging design tokens across UI workbench surfaces.",
			inputs: ["token config"], outputs: ["normalized token bundle"],
			nonClaims: "Contract only; marked unverified_seed awaiting dedicated port audit.",
			verifiedBy: ["tests/purity.test.ts"], rationaleStatus: "unverified_seed",
		}
		"port:IUiCapturePort": {
			id: "port:IUiCapturePort", name: "IUiCapturePort", kind: "port", layer: "L0",
			repoPath: "src/ports/IUiCapturePort.ts", inventoryKey: "IUiCapturePort",
			summary: "Port contract for headless browser screenshot/DOM capture adapters.",
			inputs: ["capture target"], outputs: ["image/DOM artifact"],
			nonClaims: "Contract only; marked unverified_seed awaiting dedicated port audit.",
			verifiedBy: ["tests/purity.test.ts"], rationaleStatus: "unverified_seed",
		}
		"port:IUiCriticPort": {
			id: "port:IUiCriticPort", name: "IUiCriticPort", kind: "port", layer: "L0",
			repoPath: "src/ports/IUiCriticPort.ts", inventoryKey: "IUiCriticPort",
			summary: "Port contract for automated UI critic/accessibility checks.",
			inputs: ["capture artifact"], outputs: ["critic diagnostics"],
			nonClaims: "Contract only; marked unverified_seed awaiting dedicated port audit.",
			verifiedBy: ["tests/purity.test.ts"], rationaleStatus: "unverified_seed",
		}
		"port:IUiPinStorePort": {
			id: "port:IUiPinStorePort", name: "IUiPinStorePort", kind: "port", layer: "L0",
			repoPath: "src/ports/IUiPinStorePort.ts", inventoryKey: "IUiPinStorePort",
			summary: "Port contract for storing UI inspector pins and annotations.",
			inputs: ["pin payload"], outputs: ["persisted pin records"],
			nonClaims: "Contract only; marked unverified_seed awaiting dedicated port audit.",
			verifiedBy: ["tests/purity.test.ts"], rationaleStatus: "unverified_seed",
		}

		// ── L2 Cartridges ──
		"cart:cybernetics-frame": {
			id: "cart:cybernetics-frame", name: "cybernetics-frame", kind: "cartridge", layer: "L2",
			repoPath: "src/cartridges/cybernetics-frame/index.ts", inventoryKey: "cybernetics-frame",
			summary: "Checks observer frames, boundary cuts, and feedback-loop framing.",
			inputs: ["HahaDoc"], outputs: ["diagnostics[]"],
			nonClaims: "Does not verify empirical loop polarity.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"cart:generic": {
			id: "cart:generic", name: "generic", kind: "cartridge", layer: "L2",
			repoPath: "src/cartridges/generic/index.ts", inventoryKey: "generic",
			summary: "Always-on structural validation for Graph, Table, and Field docs.",
			inputs: ["HahaDoc"], outputs: ["diagnostics[]"],
			nonClaims: "Baseline shape checks only.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"cart:idp-portal": {
			id: "cart:idp-portal", name: "idp-portal", kind: "cartridge", layer: "L2",
			repoPath: "src/cartridges/idp-portal/index.ts", inventoryKey: "idp-portal",
			summary: "IDP repo-topology diagnostics and portal metadata checks.",
			inputs: ["HahaDoc"], outputs: ["diagnostics[]"],
			nonClaims: "Static metadata only, not live deployment orchestration.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"cart:ontology-dag": {
			id: "cart:ontology-dag", name: "ontology-dag", kind: "cartridge", layer: "L2",
			repoPath: "src/cartridges/ontology-dag/index.ts", inventoryKey: "ontology-dag",
			summary: "Compound parent/child collapse projection and cycle/DAG validation.",
			inputs: ["GraphPayload", "collapsed IDs"], outputs: ["projected GraphPayload", "diagnostics[]"],
			nonClaims: "Not an OWL description-logic reasoner.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"cart:oscillators": {
			id: "cart:oscillators", name: "oscillators", kind: "cartridge", layer: "L2",
			repoPath: "src/cartridges/oscillators/index.ts", inventoryKey: "oscillators",
			summary: "Browser-native RK4 Kuramoto coupled-oscillator simulation cartridge.",
			inputs: ["FieldPayload", "params"], outputs: ["phase trajectories", "order parameter"],
			portsUsed: ["port:IRuntimePort"],
			nonClaims: "Educational/exploratory ODE runtime; not a validated multiphysics solver.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"cart:placid-sdlc": {
			id: "cart:placid-sdlc", name: "placid-sdlc", kind: "cartridge", layer: "L2",
			repoPath: "src/cartridges/placid-sdlc/index.ts", inventoryKey: "placid-sdlc",
			summary: "Pure-TS multi-axis SDLC lattice (Role × Layer × Tool), directory-depth rollup, blast-radius traversal, and workbench.json dogfood bridge.",
			inputs: ["GraphPayload", "selected node ID", "LatticeFilter", "workbench.json"], outputs: ["blastRadius nodes/edges", "LatticeSliceResult", "LatticeImpactResult"],
			nonClaims: "Topological reachability and heuristic role/layer mapping only, not semantic regression certainty.",
			verifiedBy: ["tests/haha.test.ts", "tests/placid.lattice.test.ts", "tests/purity.test.ts"], rationaleStatus: "verified",
		}
		"cart:qca-sets": {
			id: "cart:qca-sets", name: "qca-sets", kind: "cartridge", layer: "L2",
			repoPath: "src/cartridges/qca-sets/index.ts", inventoryKey: "qca-sets",
			summary: "Crisp-set QCA truth table and Quine-McCluskey Boolean minimization.",
			inputs: ["TablePayload"], outputs: ["prime implicants", "consistency/coverage"],
			portsUsed: ["port:IRuntimePort"],
			nonClaims: "Crisp binary sets only; fuzzy-set fsQCA requires external tooling.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"cart:stock-flow": {
			id: "cart:stock-flow", name: "stock-flow", kind: "cartridge", layer: "L2",
			repoPath: "src/cartridges/stock-flow/index.ts", inventoryKey: "stock-flow",
			summary: "Deterministic mass-conserving Euler stock-and-flow simulator with delays and gate params.",
			inputs: ["HahaDoc<GraphPayload>", "params"], outputs: ["StockFlowState snapshots"],
			portsUsed: ["port:IRuntimePort"],
			nonClaims: "Illustrative discrete-step dynamics unless calibrated with empirical measurements.",
			verifiedBy: ["tests/visualSkin.test.ts", "tests/export.parity.test.ts"], rationaleStatus: "verified",
		}

		// ── L2 Adapters ──
		"adp:agent/AgUiBridgeAdapter": {
			id: "adp:agent/AgUiBridgeAdapter", name: "AgUiBridgeAdapter", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/agent/AgUiBridgeAdapter.ts", inventoryKey: "agent/AgUiBridgeAdapter",
			summary: "Zero-dep adapter emitting AG-UI 1.0 lifecycle and state-delta events.",
			inputs: ["HahaDoc events"], outputs: ["AG-UI event stream"],
			portsUsed: ["port:IAgentBridgePort"],
			nonClaims: "Preview protocol bridge; upstream spec remains unverified_seed in Arena #1.",
			verifiedBy: ["tests/agui.adapter.test.ts"], rationaleStatus: "verified",
		}
		"adp:extensions/BuiltinManifests": {
			id: "adp:extensions/BuiltinManifests", name: "BuiltinManifests", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/extensions/BuiltinManifests.ts", inventoryKey: "extensions/BuiltinManifests",
			summary: "Declares built-in default and optional HAHA extension manifests.",
			inputs: ["none"], outputs: ["HahaExtensionManifest[]"],
			nonClaims: "Static manifest declarations only.",
			verifiedBy: ["tests/extensions.test.ts"], rationaleStatus: "unverified_seed",
		}
		"adp:extensions/ConfigAdapters": {
			id: "adp:extensions/ConfigAdapters", name: "ConfigAdapters", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/extensions/ConfigAdapters.ts", inventoryKey: "extensions/ConfigAdapters",
			summary: "Parses and validates haha.extensions.json configuration files.",
			inputs: ["JSON config text"], outputs: ["ParsedExtensionsConfig"],
			nonClaims: "Schema/config validation only; does not load remote code.",
			verifiedBy: ["tests/extensions.test.ts"], rationaleStatus: "unverified_seed",
		}
		"adp:extensions/RemoteHttpProbeLoader": {
			id: "adp:extensions/RemoteHttpProbeLoader", name: "RemoteHttpProbeLoader", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/extensions/RemoteHttpProbeLoader.ts", inventoryKey: "extensions/RemoteHttpProbeLoader",
			summary: "HTTP sidecar health-probe loader exposing fetchJson handles for remote extensions.",
			inputs: ["HahaExtensionManifest (remote-http)"], outputs: ["RemoteHttpEndpointHandle"],
			portsUsed: ["port:IExtensionHostPort"],
			nonClaims: "Health-probe HTTP handle only; not sandboxed remote plugin execution.",
			verifiedBy: ["tests/extensions.test.ts"], rationaleStatus: "unverified_seed",
		}
		"adp:codecs/CsvCodec": {
			id: "adp:codecs/CsvCodec", name: "CsvCodec", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/codecs/CsvCodec.ts", inventoryKey: "codecs/CsvCodec",
			summary: "Zero-dep RFC 4180 CSV/TSV codec preserving UTF-8 (Sinhala/Tamil) and empty cells as null.",
			inputs: ["CSV/TSV text | HahaDoc<TablePayload>"], outputs: ["HahaDoc<TablePayload> | CSV"],
			portsUsed: ["port:ICodecPort"],
			nonClaims: "Text CSV/TSV only — does not emit native binary .xlsx workbooks.",
			verifiedBy: ["tests/education.pilot.test.ts"], rationaleStatus: "verified",
		}
		"adp:codecs/HahaJsonCodec": {
			id: "adp:codecs/HahaJsonCodec", name: "HahaJsonCodec", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/codecs/HahaJsonCodec.ts", inventoryKey: "codecs/HahaJsonCodec",
			summary: "Lossless canonical HahaDoc JSON codec.",
			inputs: ["JSON text | HahaDoc"], outputs: ["HahaDoc | canonical JSON"],
			portsUsed: ["port:ICodecPort"],
			nonClaims: "Canonical format only.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"adp:codecs/JsonCanvasCodec": {
			id: "adp:codecs/JsonCanvasCodec", name: "JsonCanvasCodec", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/codecs/JsonCanvasCodec.ts", inventoryKey: "codecs/JsonCanvasCodec",
			summary: "Imports/exports JSON Canvas (.canvas) spatial card graphs.",
			inputs: [".canvas JSON | HahaDoc"], outputs: ["HahaDoc | .canvas JSON"],
			portsUsed: ["port:ICodecPort"],
			nonClaims: "JSON Canvas drops typed ports, equations, and bitemporal fields.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"adp:codecs/MermaidCodec": {
			id: "adp:codecs/MermaidCodec", name: "MermaidCodec", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/codecs/MermaidCodec.ts", inventoryKey: "codecs/MermaidCodec",
			summary: "Imports/exports Mermaid flowchart subsets.",
			inputs: ["Mermaid text | HahaDoc"], outputs: ["HahaDoc | Mermaid flowchart"],
			portsUsed: ["port:ICodecPort"],
			nonClaims: "Subset parser only; not full Mermaid grammar.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"adp:codecs/PlacidImportCodec": {
			id: "adp:codecs/PlacidImportCodec", name: "PlacidImportCodec", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/codecs/PlacidImportCodec.ts", inventoryKey: "codecs/PlacidImportCodec",
			summary: "Imports Placid SDLC graph exports into GraphPayload IR.",
			inputs: ["Placid JSON"], outputs: ["HahaDoc<GraphPayload>"],
			portsUsed: ["port:ICodecPort"],
			nonClaims: "Read-only import codec.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"adp:codecs/TableJsonCodec": {
			id: "adp:codecs/TableJsonCodec", name: "TableJsonCodec", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/codecs/TableJsonCodec.ts", inventoryKey: "codecs/TableJsonCodec",
			summary: "Lossless TablePayload JSON codec.",
			inputs: ["Table JSON | HahaDoc"], outputs: ["HahaDoc | JSON"],
			portsUsed: ["port:ICodecPort"],
			nonClaims: "Does not emit native .xlsx binaries yet.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"adp:codecs/YamlOntologyCodec": {
			id: "adp:codecs/YamlOntologyCodec", name: "YamlOntologyCodec", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/codecs/YamlOntologyCodec.ts", inventoryKey: "codecs/YamlOntologyCodec",
			summary: "Reads/writes YAML ontology projections via yaml package.",
			inputs: ["YAML text | HahaDoc"], outputs: ["HahaDoc | YAML"],
			portsUsed: ["port:ICodecPort"],
			nonClaims: "Syntactic YAML codec; semantic checks run in CUE/SHACL.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"adp:layout/ElkLayoutAdapter": {
			id: "adp:layout/ElkLayoutAdapter", name: "ElkLayoutAdapter", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/layout/ElkLayoutAdapter.ts", inventoryKey: "layout/ElkLayoutAdapter",
			summary: "Layered compound auto-layout via elkjs (EPL-2.0) honoring parent-relative pins and optional edge bend-points.",
			inputs: ["GraphPayload", "LayoutDoc?"], outputs: ["LayoutDoc (nodes + optional edge sections)"],
			portsUsed: ["port:ILayoutPort"],
			nonClaims: "Falls back to ManualPinnedLayoutAdapter above ~300 nodes for DOM responsiveness.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"adp:layout/ManualPinnedLayoutAdapter": {
			id: "adp:layout/ManualPinnedLayoutAdapter", name: "ManualPinnedLayoutAdapter", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/layout/ManualPinnedLayoutAdapter.ts", inventoryKey: "layout/ManualPinnedLayoutAdapter",
			summary: "Zero-overhead manual pin preservation adapter for large graphs and drag-to-pin updates.",
			inputs: ["GraphPayload", "LayoutDoc?"], outputs: ["LayoutDoc"],
			portsUsed: ["port:ILayoutPort"],
			nonClaims: "Does not minimize edge crossings on unpinned graphs.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"adp:portal/AuditPinPortAdapter": {
			id: "adp:portal/AuditPinPortAdapter", name: "AuditPinPortAdapter", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/portal/AuditPinPortAdapter.ts", inventoryKey: "portal/AuditPinPortAdapter",
			summary: "Adapts vendored audit-pin notes into offline localStorage or optional Portal API sync.",
			inputs: ["mount config"], outputs: ["audit pin DOM surface"],
			portsUsed: ["port:INudgePinPort"],
			nonClaims: "No multi-user auth/RBAC built in.",
			verifiedBy: ["tests/ontology.completeness.test.ts"], rationaleStatus: "unverified_seed",
		}
		"adp:portal/PortalDataAdapter": {
			id: "adp:portal/PortalDataAdapter", name: "PortalDataAdapter", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/portal/PortalDataAdapter.ts", inventoryKey: "portal/PortalDataAdapter",
			summary: "Fetches local IDP repo-scan summaries into IdpPortalView.",
			inputs: ["repo path | API URL"], outputs: ["portal data payload"],
			portsUsed: ["port:IPortalDataPort"],
			nonClaims: "Read-only portal snapshot.",
			verifiedBy: ["tests/ontology.completeness.test.ts"], rationaleStatus: "unverified_seed",
		}
		"adp:portal/SidePanelPortAdapter": {
			id: "adp:portal/SidePanelPortAdapter", name: "SidePanelPortAdapter", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/portal/SidePanelPortAdapter.ts", inventoryKey: "portal/SidePanelPortAdapter",
			summary: "Dispatches open/close side-panel requests for raw JSON, docs, and Type Lab.",
			inputs: ["SidePanelRequest"], outputs: ["panel state"],
			portsUsed: ["port:ISidePanelPort"],
			nonClaims: "UI adapter only.",
			verifiedBy: ["tests/ontology.completeness.test.ts"], rationaleStatus: "unverified_seed",
		}
		"adp:schema/PureSchemaAdapter": {
			id: "adp:schema/PureSchemaAdapter", name: "PureSchemaAdapter", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/schema/PureSchemaAdapter.ts", inventoryKey: "schema/PureSchemaAdapter",
			summary: "Zero-dep structural schema validator implementing ISchemaValidator.",
			inputs: ["unknown value"], outputs: ["validated result"],
			portsUsed: ["port:ISchemaValidator"],
			nonClaims: "Baseline shape checks; pair with Zod/CUE for deep constraints.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"adp:schema/StandardSchemaAdapter": {
			id: "adp:schema/StandardSchemaAdapter", name: "StandardSchemaAdapter", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/schema/StandardSchemaAdapter.ts", inventoryKey: "schema/StandardSchemaAdapter",
			summary: "Zod 4 Standard Schema v1 adapter implementing ISchemaValidator.",
			inputs: ["unknown value", "Zod schema"], outputs: ["validated result | issues"],
			portsUsed: ["port:ISchemaValidator"],
			nonClaims: "Closed-world JS/TS validation only.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"adp:storage/FsGitStorageAdapter": {
			id: "adp:storage/FsGitStorageAdapter", name: "FsGitStorageAdapter", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/storage/FsGitStorageAdapter.ts", inventoryKey: "storage/FsGitStorageAdapter",
			summary: "Node filesystem storage adapter for CLI/MCP persistence alongside Git.",
			inputs: ["file path", "HahaDoc"], outputs: ["persisted JSON files"],
			portsUsed: ["port:IStoragePort"],
			nonClaims: "Does not auto-commit or push Git branches.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"adp:storage/LocalStorageAdapter": {
			id: "adp:storage/LocalStorageAdapter", name: "LocalStorageAdapter", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/storage/LocalStorageAdapter.ts", inventoryKey: "storage/LocalStorageAdapter",
			summary: "Browser localStorage persistence adapter for offline sessions.",
			inputs: ["key", "HahaDoc"], outputs: ["stored/loaded doc"],
			portsUsed: ["port:IStoragePort"],
			nonClaims: "Subject to browser ~5MB localStorage quota.",
			verifiedBy: ["tests/ontology.completeness.test.ts"], rationaleStatus: "unverified_seed",
		}
		"adp:storage/MemoryStorageAdapter": {
			id: "adp:storage/MemoryStorageAdapter", name: "MemoryStorageAdapter", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/storage/MemoryStorageAdapter.ts", inventoryKey: "storage/MemoryStorageAdapter",
			summary: "In-memory storage adapter for deterministic tests and ephemeral sessions.",
			inputs: ["key", "HahaDoc"], outputs: ["stored/loaded doc"],
			portsUsed: ["port:IStoragePort"],
			nonClaims: "Non-persistent across restarts.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"adp:simulation/MesaSidecarAdapter": {
			id: "adp:simulation/MesaSidecarAdapter", name: "MesaSidecarAdapter", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/simulation/MesaSidecarAdapter.ts", inventoryKey: "simulation/MesaSidecarAdapter",
			summary: "Node/test adapter invoking the real Mesa 3.5.5 Python sidecar via uv run --with mesa==3.5.5.",
			inputs: ["OddVisaSpec"], outputs: ["SimulationTrace"],
			portsUsed: ["port:ISimulationTracePort"],
			nonClaims: "Server/CLI sidecar only (not browser-native); fails loudly when Mesa runtime or spec is invalid.",
			verifiedBy: ["tests/sim/simulation.dual.test.ts"], rationaleStatus: "verified",
		}
		"adp:simulation/TsInteractionTraceAdapter": {
			id: "adp:simulation/TsInteractionTraceAdapter", name: "TsInteractionTraceAdapter", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/simulation/TsInteractionTraceAdapter.ts", inventoryKey: "simulation/TsInteractionTraceAdapter",
			summary: "Zero-dep browser-safe adapter running src/core/interactionDynamics.ts behind ISimulationTracePort.",
			inputs: ["OddVisaSpec"], outputs: ["SimulationTrace"],
			portsUsed: ["port:ISimulationTracePort"],
			nonClaims: "Stylized grid mechanism scaffold; does not model continuous physics or calibrated exam outcomes.",
			verifiedBy: ["tests/sim/simulation.dual.test.ts"], rationaleStatus: "verified",
		}
		"adp:workbenches/FsProfileAdapter": {
			id: "adp:workbenches/FsProfileAdapter", name: "FsProfileAdapter", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/workbenches/FsProfileAdapter.ts", inventoryKey: "workbenches/FsProfileAdapter",
			summary: "Node-only Git-persisted workbench profile adapter storing .haha/workbenches/*.profile.json and active.json.",
			inputs: ["WorkbenchProfile", "active workbench IDs"], outputs: ["persisted profile JSON files"],
			portsUsed: ["port:IWorkbenchProfilePort"],
			nonClaims: "Local filesystem persistence only; not synced across remote clients or browser-side.",
			verifiedBy: ["tests/fs-profile-and-mcp.test.ts"], rationaleStatus: "verified",
		}
		"adp:workbenches/ProfileAdapters": {
			id: "adp:workbenches/ProfileAdapters", name: "ProfileAdapters", kind: "adapter", layer: "L2",
			repoPath: "src/adapters/workbenches/ProfileAdapters.ts", inventoryKey: "workbenches/ProfileAdapters",
			summary: "Stores/reads enabled workbench IDs in browser localStorage or memory.",
			inputs: ["active workbench IDs"], outputs: ["persisted ID list"],
			portsUsed: ["port:IWorkbenchProfilePort"],
			nonClaims: "Client-side preferences only.",
			verifiedBy: ["tests/ontology.completeness.test.ts"], rationaleStatus: "unverified_seed",
		}

		// ── Shell Web Views ──
		"view:AtlasExplorerView": {
			id: "view:AtlasExplorerView", name: "AtlasExplorerView", kind: "view", layer: "Shell",
			repoPath: "src/web/AtlasExplorerView.tsx", inventoryKey: "AtlasExplorerView",
			summary: "Filterable dashboard for 4-function scorecard, arenas, sources, self-ontologies, and View as Dressed Graph jumps.",
			inputs: ["src/web/generated/*.json"], outputs: ["tables", "graph scope launch"],
			nonClaims: "Read-only compiled projection view.",
			verifiedBy: ["tests/ontology.completeness.test.ts"], rationaleStatus: "verified",
		}
		"view:DrawView": {
			id: "view:DrawView", name: "DrawView", kind: "view", layer: "Shell",
			repoPath: "src/web/DrawView.tsx", inventoryKey: "DrawView",
			summary: "Freehand Excalidraw E0 sketching surface.",
			inputs: ["artifactId", "theme"], outputs: ["local sketch state"],
			nonClaims: "Freehand pixels carry no semantic ontology types.",
			verifiedBy: ["tests/ontology.completeness.test.ts"], rationaleStatus: "unverified_seed",
		}
		"view:FieldSimView": {
			id: "view:FieldSimView", name: "FieldSimView", kind: "view", layer: "Shell",
			repoPath: "src/web/FieldSimView.tsx", inventoryKey: "FieldSimView",
			summary: "Interactive RK4 Kuramoto coupled-oscillator field canvas.",
			inputs: ["FieldPayload"], outputs: ["live phase animation"],
			nonClaims: "Exploratory ODE visualizer.",
			verifiedBy: ["tests/ontology.completeness.test.ts"], rationaleStatus: "unverified_seed",
		}
		"view:GraphView": {
			id: "view:GraphView", name: "GraphView", kind: "view", layer: "Shell",
			repoPath: "src/web/GraphView.tsx", inventoryKey: "GraphView",
			summary: "ReactFlow + ELK.js structural graph canvas with diff badges, collapse, pin-drag, and nudge pins.",
			inputs: ["GraphPayload", "LayoutDoc", "DocDiff"], outputs: ["interactive graph", "pin updates"],
			portsUsed: ["port:ICanvasViewPort", "port:ILayoutPort"],
			nonClaims: "DOM ceiling ~300–500 nodes; switch to MatrixTableView above scale.",
			verifiedBy: ["tests/ontology.completeness.test.ts"], rationaleStatus: "verified",
		}
		"view:IdpPortalView": {
			id: "view:IdpPortalView", name: "IdpPortalView", kind: "view", layer: "Shell",
			repoPath: "src/web/IdpPortalView.tsx", inventoryKey: "IdpPortalView",
			summary: "Read-only IDP Portal view inspecting local repo structure and dependencies.",
			inputs: ["repo path"], outputs: ["IDP topology view"],
			portsUsed: ["port:IPortalDataPort"],
			nonClaims: "Read-only Portal surface inside the broader IDP.",
			verifiedBy: ["tests/ontology.completeness.test.ts"], rationaleStatus: "unverified_seed",
		}
		"view:MatrixTableView": {
			id: "view:MatrixTableView", name: "MatrixTableView", kind: "view", layer: "Shell",
			repoPath: "src/web/MatrixTableView.tsx", inventoryKey: "MatrixTableView",
			summary: "High-scale table, adjacency matrix, and interactive csQCA truth-table view.",
			inputs: ["TablePayload | GraphPayload"], outputs: ["cell toggle ops"],
			nonClaims: "No .xlsx export directly from UI yet.",
			verifiedBy: ["tests/ontology.completeness.test.ts"], rationaleStatus: "unverified_seed",
		}
		"view:OssLicensesView": {
			id: "view:OssLicensesView", name: "OssLicensesView", kind: "view", layer: "Shell",
			repoPath: "src/web/OssLicensesView.tsx", inventoryKey: "OssLicensesView",
			summary: "Displays generated OSS license inventory across runtime, dev, and vendored deps.",
			inputs: ["generated OSS inventory"], outputs: ["license attribution table"],
			nonClaims: "Informational inventory; not formal legal clearance.",
			verifiedBy: ["tests/ontology.completeness.test.ts"], rationaleStatus: "unverified_seed",
		}
		"view:PlacidLatticeView": {
			id: "view:PlacidLatticeView", name: "PlacidLatticeView", kind: "view", layer: "Shell",
			repoPath: "src/web/PlacidLatticeView.tsx", inventoryKey: "PlacidLatticeView",
			summary: "Multi-axis SDLC lattice stage view pivoting across Role × Layer × Tool bridges, directory rollup, 1–4 hop impact focus, and live /api/haha/placid snapshots.",
			inputs: ["Active HahaDoc<GraphPayload>", "src/web/generated/workbench.json", "/api/haha/placid"], outputs: ["filtered lattice planes", "directory rollup", "multi-axis impact view"],
			nonClaims: "Read-only projection surface; does not mutate extracted Placid graphs or source repositories.",
			verifiedBy: ["tests/placid.lattice.test.ts", "tests/ontology.completeness.test.ts"], rationaleStatus: "verified",
		}
		"view:SettingsView": {
			id: "view:SettingsView", name: "SettingsView", kind: "view", layer: "Shell",
			repoPath: "src/web/SettingsView.tsx", inventoryKey: "SettingsView",
			summary: "Theme, typography, accessibility, observer banner, and Portal sync settings.",
			inputs: ["DesignConfig", "ShellPrefs"], outputs: ["updated preferences"],
			nonClaims: "Browser-local prefs only.",
			verifiedBy: ["tests/ontology.completeness.test.ts"], rationaleStatus: "unverified_seed",
		}
		"view:SkinnedModelView": {
			id: "view:SkinnedModelView", name: "SkinnedModelView", kind: "view", layer: "Shell",
			repoPath: "src/web/SkinnedModelView.tsx", inventoryKey: "SkinnedModelView",
			summary: "Pluggable 4-channel dressed SVG view powered by skinScene.ts with live source/skin switchers and custom skin.json upload.",
			inputs: ["HahaDoc<GraphPayload>", "LayoutDoc?", "VisualSkin"], outputs: ["interactive dressed SVG", "offline HTML export"],
			nonClaims: "Honors VisualSkin limits; never claims empirical validity for unverified_seed marks.",
			verifiedBy: ["tests/visualSkin.test.ts", "tests/ontology.completeness.test.ts"], rationaleStatus: "verified",
		}
		"view:SimulationTraceView": {
			id: "view:SimulationTraceView", name: "SimulationTraceView", kind: "view", layer: "Shell",
			repoPath: "src/web/SimulationTraceView.tsx", inventoryKey: "SimulationTraceView",
			summary: "Interactive workbench view running browser-native classroom ABM live alongside pre-computed Mesa 3.5.5 traces, Davis-Sumara 5-condition gauges, and real 41-week OULAD data.",
			inputs: ["InteractionMode", "MobilityCadence", "mesa-traces.json", "oulad-aaa-2013j-weekly.json"], outputs: ["live trust-divergence curves", "dual-engine check table", "complexity condition bars"],
			nonClaims: "Displays stylized mechanism proxies and VLE click counts; does not measure comprehension or classroom warmth.",
			verifiedBy: ["tests/ontology.completeness.test.ts", "tests/sim/simulation.dual.test.ts"], rationaleStatus: "verified",
		}

		// ── Spine: Exporter, CLI, MCP ──
		"exp:htmlExport": {
			id: "exp:htmlExport", name: "htmlExport", kind: "exporter", layer: "Spine",
			repoPath: "src/export/htmlExport.ts", inventoryKey: "htmlExport",
			summary: "Zero-dep standalone offline HTML exporter sharing skinScene.ts with full oa:Annotation JSON-LD parity and fixed popover.",
			inputs: ["HahaDoc", "LayoutDoc?", "NudgeDoc", "VisualSkin?"], outputs: ["self-contained offline HTML"],
			nonClaims: "Zero CDN links; client-side state persists only in localStorage.",
			verifiedBy: ["tests/export.parity.test.ts", "tests/visualSkin.test.ts"], rationaleStatus: "verified",
		}
		"cli:index": {
			id: "cli:index", name: "haha CLI", kind: "cli", layer: "Spine",
			repoPath: "src/cli/index.ts", inventoryKey: "index",
			summary: "Command-line entrypoint for validating, converting, inspecting, and exporting HahaDocs.",
			inputs: ["CLI flags", "files"], outputs: ["stdout JSON/MD", "exported files"],
			portsUsed: ["port:IStoragePort", "port:ICodecPort"],
			nonClaims: "Local execution only.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
		"mcp:index": {
			id: "mcp:index", name: "haha-mcp Server", kind: "mcp", layer: "Spine",
			repoPath: "src/mcp/index.ts", inventoryKey: "index",
			summary: "Stdio MCP server exposing atomic HahaDoc read/patch/nudge tools to external agents.",
			inputs: ["MCP JSON-RPC calls"], outputs: ["structured tool results"],
			portsUsed: ["port:IStoragePort", "port:ICodecPort"],
			nonClaims: "No remote multi-tenant HTTP auth built in.",
			verifiedBy: ["tests/haha.test.ts"], rationaleStatus: "verified",
		}
	}

	edges: [...#WorkbenchEdge]
	edges: [
		{ from: "adp:agent/AgUiBridgeAdapter", to: "port:IAgentBridgePort", type: "implements_port" },
		{ from: "adp:codecs/HahaJsonCodec", to: "port:ICodecPort", type: "implements_port" },
		{ from: "adp:codecs/JsonCanvasCodec", to: "port:ICodecPort", type: "implements_port" },
		{ from: "adp:codecs/MermaidCodec", to: "port:ICodecPort", type: "implements_port" },
		{ from: "adp:codecs/YamlOntologyCodec", to: "port:ICodecPort", type: "implements_port" },
		{ from: "adp:layout/ElkLayoutAdapter", to: "port:ILayoutPort", type: "implements_port" },
		{ from: "adp:layout/ManualPinnedLayoutAdapter", to: "port:ILayoutPort", type: "implements_port" },
		{ from: "adp:schema/StandardSchemaAdapter", to: "port:ISchemaValidator", type: "implements_port" },
		{ from: "adp:schema/PureSchemaAdapter", to: "port:ISchemaValidator", type: "implements_port" },
		{ from: "adp:storage/FsGitStorageAdapter", to: "port:IStoragePort", type: "implements_port" },
		{ from: "adp:storage/LocalStorageAdapter", to: "port:IStoragePort", type: "implements_port" },
		{ from: "core:atlasGraph", to: "core:skinScene", type: "projects_into" },
		{ from: "core:visualSkin", to: "core:skinScene", type: "composes" },
		{ from: "view:SkinnedModelView", to: "core:skinScene", type: "renders_via" },
		{ from: "exp:htmlExport", to: "core:skinScene", type: "exports_via" },
		{ from: "view:SkinnedModelView", to: "exp:htmlExport", type: "exports_via" },
		{ from: "view:AtlasExplorerView", to: "view:SkinnedModelView", type: "projects_into" },
		{ from: "view:GraphView", to: "adp:layout/ElkLayoutAdapter", type: "uses_port" },
		{ from: "view:SkinnedModelView", to: "cart:stock-flow", type: "composes" },
		{ from: "exp:htmlExport", to: "core:nudges", type: "exports_via" },
		{ from: "cli:index", to: "adp:storage/FsGitStorageAdapter", type: "uses_port" },
		{ from: "mcp:index", to: "adp:storage/FsGitStorageAdapter", type: "uses_port" },
	]
}
