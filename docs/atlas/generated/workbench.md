# HAHA Workbench Functional Self-Ontology

> AUTO-GENERATED from `ontology/workbench/workbench.cue` — DO NOT HAND-EDIT.

| ID | Layer | Kind | Path | Non-Claims |
| --- | --- | --- | --- | --- |
| `adp:agent/AgUiBridgeAdapter` | L2 | adapter | `src/adapters/agent/AgUiBridgeAdapter.ts` | Preview protocol bridge; upstream spec remains unverified_seed in Arena #1. |
| `adp:codecs/CsvCodec` | L2 | adapter | `src/adapters/codecs/CsvCodec.ts` | Text CSV/TSV only — does not emit native binary .xlsx workbooks. |
| `adp:codecs/HahaJsonCodec` | L2 | adapter | `src/adapters/codecs/HahaJsonCodec.ts` | Canonical format only. |
| `adp:codecs/JsonCanvasCodec` | L2 | adapter | `src/adapters/codecs/JsonCanvasCodec.ts` | JSON Canvas drops typed ports, equations, and bitemporal fields. |
| `adp:codecs/MermaidCodec` | L2 | adapter | `src/adapters/codecs/MermaidCodec.ts` | Subset parser only; not full Mermaid grammar. |
| `adp:codecs/PlacidImportCodec` | L2 | adapter | `src/adapters/codecs/PlacidImportCodec.ts` | Read-only import codec. |
| `adp:codecs/TableJsonCodec` | L2 | adapter | `src/adapters/codecs/TableJsonCodec.ts` | Does not emit native .xlsx binaries yet. |
| `adp:codecs/YamlOntologyCodec` | L2 | adapter | `src/adapters/codecs/YamlOntologyCodec.ts` | Syntactic YAML codec; semantic checks run in CUE/SHACL. |
| `adp:extensions/BuiltinManifests` | L2 | adapter | `src/adapters/extensions/BuiltinManifests.ts` | Static manifest declarations only. |
| `adp:extensions/ConfigAdapters` | L2 | adapter | `src/adapters/extensions/ConfigAdapters.ts` | Schema/config validation only; does not load remote code. |
| `adp:extensions/RemoteHttpProbeLoader` | L2 | adapter | `src/adapters/extensions/RemoteHttpProbeLoader.ts` | Health-probe HTTP handle only; not sandboxed remote plugin execution. |
| `adp:layout/ElkLayoutAdapter` | L2 | adapter | `src/adapters/layout/ElkLayoutAdapter.ts` | Falls back to ManualPinnedLayoutAdapter above ~300 nodes for DOM responsiveness. |
| `adp:layout/ManualPinnedLayoutAdapter` | L2 | adapter | `src/adapters/layout/ManualPinnedLayoutAdapter.ts` | Does not minimize edge crossings on unpinned graphs. |
| `adp:portal/AuditPinPortAdapter` | L2 | adapter | `src/adapters/portal/AuditPinPortAdapter.ts` | No multi-user auth/RBAC built in. |
| `adp:portal/PortalDataAdapter` | L2 | adapter | `src/adapters/portal/PortalDataAdapter.ts` | Read-only portal snapshot. |
| `adp:portal/SidePanelPortAdapter` | L2 | adapter | `src/adapters/portal/SidePanelPortAdapter.ts` | UI adapter only. |
| `adp:schema/PureSchemaAdapter` | L2 | adapter | `src/adapters/schema/PureSchemaAdapter.ts` | Baseline shape checks; pair with Zod/CUE for deep constraints. |
| `adp:schema/StandardSchemaAdapter` | L2 | adapter | `src/adapters/schema/StandardSchemaAdapter.ts` | Closed-world JS/TS validation only. |
| `adp:simulation/MesaSidecarAdapter` | L2 | adapter | `src/adapters/simulation/MesaSidecarAdapter.ts` | Server/CLI sidecar only (not browser-native); fails loudly when Mesa runtime or spec is invalid. |
| `adp:simulation/TsInteractionTraceAdapter` | L2 | adapter | `src/adapters/simulation/TsInteractionTraceAdapter.ts` | Stylized grid mechanism scaffold; does not model continuous physics or calibrated exam outcomes. |
| `adp:storage/FsGitStorageAdapter` | L2 | adapter | `src/adapters/storage/FsGitStorageAdapter.ts` | Does not auto-commit or push Git branches. |
| `adp:storage/LocalStorageAdapter` | L2 | adapter | `src/adapters/storage/LocalStorageAdapter.ts` | Subject to browser ~5MB localStorage quota. |
| `adp:storage/MemoryStorageAdapter` | L2 | adapter | `src/adapters/storage/MemoryStorageAdapter.ts` | Non-persistent across restarts. |
| `adp:workbenches/FsProfileAdapter` | L2 | adapter | `src/adapters/workbenches/FsProfileAdapter.ts` | Local filesystem persistence only; not synced across remote clients or browser-side. |
| `adp:workbenches/ProfileAdapters` | L2 | adapter | `src/adapters/workbenches/ProfileAdapters.ts` | Client-side preferences only. |
| `cart:cybernetics-frame` | L2 | cartridge | `src/cartridges/cybernetics-frame/index.ts` | Does not verify empirical loop polarity. |
| `cart:generic` | L2 | cartridge | `src/cartridges/generic/index.ts` | Baseline shape checks only. |
| `cart:idp-portal` | L2 | cartridge | `src/cartridges/idp-portal/index.ts` | Static metadata only, not live deployment orchestration. |
| `cart:ontology-dag` | L2 | cartridge | `src/cartridges/ontology-dag/index.ts` | Not an OWL description-logic reasoner. |
| `cart:oscillators` | L2 | cartridge | `src/cartridges/oscillators/index.ts` | Educational/exploratory ODE runtime; not a validated multiphysics solver. |
| `cart:placid-sdlc` | L2 | cartridge | `src/cartridges/placid-sdlc/index.ts` | Topological reachability and heuristic role/layer mapping only, not semantic regression certainty. |
| `cart:qca-sets` | L2 | cartridge | `src/cartridges/qca-sets/index.ts` | Crisp binary sets only; fuzzy-set fsQCA requires external tooling. |
| `cart:stock-flow` | L2 | cartridge | `src/cartridges/stock-flow/index.ts` | Illustrative discrete-step dynamics unless calibrated with empirical measurements. |
| `cli:index` | Spine | cli | `src/cli/index.ts` | Local execution only. |
| `core:atlas` | L0 | core_module | `src/core/atlas.ts` | Does not replace CUE as the canonical Layer M validator. |
| `core:atlasGraph` | L0 | core_module | `src/core/atlasGraph.ts` | Reflects declared relations in ontology/*.cue, not exhaustive external dependencies. |
| `core:bundle` | L0 | core_module | `src/core/bundle.ts` | In-memory structural linker; not a distributed graph database. |
| `core:capabilityGraph` | L0 | core_module | `src/core/capabilityGraph.ts` | Runtime view only — formal specs and nonClaims live in ontology/workbench/workbench.cue. |
| `core:diff` | L0 | core_module | `src/core/diff.ts` | Structural ID diff only; does not determine semantic equivalence. |
| `core:directedTemporalGraph` | L0 | core_module | `src/core/directedTemporalGraph.ts` | Distinguishes undirected sensor proximity from directed nominations structurally; does not infer social intent or causality. |
| `core:directedTemporalHypergraph` | L0 | core_module | `src/core/directedTemporalHypergraph.ts` | Seeded permutation null is not full Cox regression; complexity proxies are necessary-enabling indicators, not guarantees of emergence. |
| `core:envelope` | L0 | core_module | `src/core/envelope.ts` | Schema envelope alone does not verify empirical truth of evidence links. |
| `core:extensions` | L0 | core_module | `src/core/extensions.ts` | Does not auto-download or execute untrusted remote code without a host-registered loader. |
| `core:interactionDynamics` | L0 | core_module | `src/core/interactionDynamics.ts` | Stylized mechanism scaffold for surfacing structural blind spots; not a calibrated predictive forecast. |
| `core:nudges` | L0 | core_module | `src/core/nudges.ts` | Does not auto-apply edits without a validated patch receipt. |
| `core:patch` | L0 | core_module | `src/core/patch.ts` | No distributed CRDT conflict resolution. |
| `core:payloads` | L0 | core_module | `src/core/payloads.ts` | Domain-free IR — contains zero waste, physics, or business nouns. |
| `core:portRegistry` | L0 | core_module | `src/core/portRegistry.ts` | In-process binding registry only; does not enforce runtime sandboxing across untrusted code. |
| `core:registry` | L0 | core_module | `src/core/registry.ts` | Does not enforce sandbox isolation for arbitrary third-party JS plugins. |
| `core:serialize` | L0 | core_module | `src/core/serialize.ts` | Does not substitute for cryptographic signing. |
| `core:simulationSpec` | L0 | core_module | `src/core/simulationSpec.ts` | Schema discipline reduces ambiguity and bans silent defaults; does not guarantee reproducibility of external LLM providers. |
| `core:skinScene` | L0 | core_module | `src/core/skinScene.ts` | Does not run interactive event loops or replace ELK obstacle avoidance when LayoutDoc is absent. |
| `core:temporalScale` | L0 | core_module | `src/core/temporalScale.ts` | Calendar/cyclic scale only — strictly disjoint from bitemporal record time (timeline.ts) and animation playback clocks. |
| `core:timeline` | L0 | core_module | `src/core/timeline.ts` | Optional facet — not a temporal SQL engine. |
| `core:visualCraft` | L0 | core_module | `src/core/visualCraft.ts` | Validates separation, linkage, consistency, and non-placeholder rationales — not aesthetic beauty or human meaning. |
| `core:visualSkin` | L0 | core_module | `src/core/visualSkin.ts` | Validates markup safety and term links — not aesthetic quality or empirical truth. |
| `core:workbenches` | L0 | core_module | `src/core/workbenches.ts` | Projections share one IR; profiles are not separate apps or repos. |
| `exp:htmlExport` | Spine | exporter | `src/export/htmlExport.ts` | Zero CDN links; client-side state persists only in localStorage. |
| `mcp:index` | Spine | mcp | `src/mcp/index.ts` | No remote multi-tenant HTTP auth built in. |
| `port:IAgentBridgePort` | L0 | port | `src/ports/IAgentBridgePort.ts` | Interface only; does not embed an LLM client. |
| `port:IArchRulePort` | L0 | port | `src/ports/IArchRulePort.ts` | Checks static imports/cycles only, not runtime behavior. |
| `port:ICanvasViewPort` | L0 | port | `src/ports/ICanvasViewPort.ts` | Interface contract only. |
| `port:ICodecPort` | L0 | port | `src/ports/ICodecPort.ts` | Lossy text formats (e.g. Mermaid) disclose dropped metadata. |
| `port:IExtensionHostPort` | L0 | port | `src/ports/IExtensionHostPort.ts` | Interface contracts only; loader security depends on host wiring. |
| `port:ILayoutPort` | L0 | port | `src/ports/ILayoutPort.ts` | Deterministic layout depends on the chosen adapter. |
| `port:INudgePinPort` | L0 | port | `src/ports/INudgePinPort.ts` | Optional sync; offline localStorage is the default. |
| `port:IPortalDataPort` | L0 | port | `src/ports/IPortalDataPort.ts` | Read-only portal surface inside the broader IDP. |
| `port:IRuntimePort` | L0 | port | `src/ports/IRuntimePort.ts` | Illustrative runtimes do not replace calibrated scientific solvers. |
| `port:ISchemaValidator` | L0 | port | `src/ports/ISchemaValidator.ts` | Closed-world runtime checks only. |
| `port:ISidePanelPort` | L0 | port | `src/ports/ISidePanelPort.ts` | Presentation seam only. |
| `port:ISimulationTracePort` | L0 | port | `src/ports/ISimulationTracePort.ts` | Defines trace contract only; runtime execution and determinism depend on each adapter. |
| `port:IStateCatalogPort` | L0 | port | `src/ports/IStateCatalogPort.ts` | Contract only; marked unverified_seed awaiting dedicated port audit. |
| `port:IStoragePort` | L0 | port | `src/ports/IStoragePort.ts` | No built-in cloud database or auth. |
| `port:ITokenBridgePort` | L0 | port | `src/ports/ITokenBridgePort.ts` | Contract only; marked unverified_seed awaiting dedicated port audit. |
| `port:IUiCapturePort` | L0 | port | `src/ports/IUiCapturePort.ts` | Contract only; marked unverified_seed awaiting dedicated port audit. |
| `port:IUiCriticPort` | L0 | port | `src/ports/IUiCriticPort.ts` | Contract only; marked unverified_seed awaiting dedicated port audit. |
| `port:IUiPinStorePort` | L0 | port | `src/ports/IUiPinStorePort.ts` | Contract only; marked unverified_seed awaiting dedicated port audit. |
| `port:IWorkbenchProfilePort` | L0 | port | `src/ports/IWorkbenchProfilePort.ts` | Local preference storage only. |
| `view:AtlasExplorerView` | Shell | view | `src/web/AtlasExplorerView.tsx` | Read-only compiled projection view. |
| `view:DrawView` | Shell | view | `src/web/DrawView.tsx` | Freehand pixels carry no semantic ontology types. |
| `view:FieldSimView` | Shell | view | `src/web/FieldSimView.tsx` | Exploratory ODE visualizer. |
| `view:GraphView` | Shell | view | `src/web/GraphView.tsx` | DOM ceiling ~300–500 nodes; switch to MatrixTableView above scale. |
| `view:IdpPortalView` | Shell | view | `src/web/IdpPortalView.tsx` | Read-only Portal surface inside the broader IDP. |
| `view:MatrixTableView` | Shell | view | `src/web/MatrixTableView.tsx` | No .xlsx export directly from UI yet. |
| `view:OssLicensesView` | Shell | view | `src/web/OssLicensesView.tsx` | Informational inventory; not formal legal clearance. |
| `view:PlacidLatticeView` | Shell | view | `src/web/PlacidLatticeView.tsx` | Read-only projection surface; does not mutate extracted Placid graphs or source repositories. |
| `view:SettingsView` | Shell | view | `src/web/SettingsView.tsx` | Browser-local prefs only. |
| `view:SimulationTraceView` | Shell | view | `src/web/SimulationTraceView.tsx` | Displays stylized mechanism proxies and VLE click counts; does not measure comprehension or classroom warmth. |
| `view:SkinnedModelView` | Shell | view | `src/web/SkinnedModelView.tsx` | Honors VisualSkin limits; never claims empirical validity for unverified_seed marks. |
