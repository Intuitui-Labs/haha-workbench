// HAHA Workbench — Provisional Foundations Registry (Layer M)
// Reuses ontology/meta/registry.cue enums (never duplicates G4 / evidenceKind).
// Every entry starts status: "provisional" until implemented, dogfooded, and verified.
// Unread external standards/authors remain evidenceKind: "unverified_seed".

package foundations

import "intuituilabs.dev/haha-workbench/ontology/meta"

#FoundationStatus: "provisional" | "implemented" | "dogfooded" | "verified"

#FoundationDomain:
	"order_lattice" |
	"provenance_events" |
	"semantics_mereology" |
	"semiotics_visual" |
	"dynamics_units" |
	"morphisms_argumentation"

#GapMapping: {
	id:              string & =~"^G[0-9]+$"
	title:           string & !=""
	domain:          #FoundationDomain
	phase:           int & >=0 & <=6
	status:          #FoundationStatus
	origin:          string & !=""
	currentState:    string & !=""
	layerMSchema:    string & !=""
	layerITarget:    string & !=""
	dogfoodTarget:   string & !=""
	verifier:        string & !=""
	evidenceKind:    meta.#EvidenceKind
	rationaleStatus: meta.#RationaleStatus
	nonClaims:       string & !=""
	// G4 guard: verified rationaleStatus forbids secondary_only / unverified_seed
	if rationaleStatus == "verified" {
		evidenceKind: "api_checked" | "primary_source_read"
	}
}

#LegacyMetaAuditEntry: {
	id:        string & =~"^audit:[a-z0-9-]+$"
	path:      string & !=""
	verdict:   "active_reused" | "fixture_only" | "early_vision_doc" | "partially_stale"
	notes:     string & !=""
	action:    string & !=""
}

#DisjointnessRule: {
	id:        string & =~"^disjoint:[a-z0-9-]+$"
	left:      string & !=""
	right:     string & !=""
	rationale: string & !=""
	enforcedBy: string & !=""
}

#FoundationsEdge: {
	from:       string & !=""
	to:         string & !=""
	type:       "maps_to_schema" | "dogfoods" | "distinguished_from" | "depends_on" | "reuses_meta"
	rationale?: string
}

catalog: {
	schemaVersion: "0.1.0-provisional"
	status:        "provisional"
	recordedAt:    "2026-12-24"
	sourceDocNote: "Structural, domain-free lineage distilled from repo audit (ae24a9a) and notebook_24_12_26_digital_twin_(2)-7u56az.html (Pages 01-13). Personal HTML stays outside Git."

	legacyAudit: [string]: #LegacyMetaAuditEntry
	legacyAudit: {
		"audit:meta-registry": {
			id: "audit:meta-registry", path: "ontology/meta/registry.cue", verdict: "active_reused",
			notes:  "Active universal arena base schema (D1-D5 cap, pool split, G4 evidenceKind, 3-way reconciliation). Not outdated.",
			action: "Reuse directly via CUE import in ontology/foundations/.",
		}
		"audit:meta-kernel-fixture": {
			id: "audit:meta-kernel-fixture", path: "tests/fixtures/meta-kernel.linkml.yaml", verdict: "fixture_only",
			notes:  "Early LinkML-subset YAML sketch (KernelModel, Holon, Stock, Flow, Relator, KnowledgeAtom, Ruling). Replaced by CUE for schema checking per atlas.cue:3.",
			action: "Keep strictly as a YamlOntologyCodec test fixture; do not promote as foundation schema.",
		}
		"audit:ikea-doc": {
			id: "audit:ikea-doc", path: "docs/ikea_modular_cybernetic_workbench.md", verdict: "early_vision_doc",
			notes:  "Early 4-primitive microkernel vision doc (port-graph, observer frame, bitemporal clock, field substrate) referencing seed-origin waste examples.",
			action: "Keep as historical vision context; superseded in code by INTENT.md, src/core/, and ontology/foundations/.",
		}
		"audit:meta-verification-doc": {
			id: "audit:meta-verification-doc", path: "docs/atlas/meta-verification-arena.md", verdict: "partially_stale",
			notes:  "Line 23 still marks V3 open-world RDF/SHACL as Deferred (pySHACL+rdflib are live); line 69 still says ci.yml does not install cue (ci.yml runs cue).",
			action: "Refresh stale prose lines during Phase 0/6 cleanup; canonical tool state stays in ontology/arenas/verification-tools.cue.",
		}
	}

	gaps: [string]: #GapMapping
	gaps: {
		G1: {
			id: "G1", title: "Order, Poset, Semilattice & Bounded Lattice (Hasse reduction)",
			domain: "order_lattice", phase: 1, status: "provisional",
			origin: "Audit + Notebook P01/P13",
			currentState: "Absent in runtime TS (DAGs only in registry.cue).",
			layerMSchema: "ontology/foundations/lattice.cue (#PosetSpec, #LatticeSpec)",
			layerITarget: "src/foundations/order.ts, src/foundations/lattice.ts",
			dogfoodTarget: "D1-D5 & atlasGraph transitive reduction; ConfidenceLevel weakest-link meet.",
			verifier: "tests/foundations.lattice.test.ts (algebraic laws)",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Provisional finite-order helpers; not an infinite lattice CAS or solver.",
		}
		G2: {
			id: "G2", title: "Bilattice & Belnap 4-Valued Algebra (<=t truth x <=k knowledge)",
			domain: "order_lattice", phase: 1, status: "provisional",
			origin: "Audit + sensemaking.cue",
			currentState: "String enum only (supported/refuted/both_conflict/unknown); zero lattice operators.",
			layerMSchema: "ontology/foundations/lattice.cue (#BilatticeSpec)",
			layerITarget: "src/foundations/bilattice.ts",
			dogfoodTarget: "scripts/sensemaking/check-sensemaking.mjs conflict propagation.",
			verifier: "tests/foundations.lattice.test.ts (FOUR bilattice laws)",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Preserves contradiction as first-class state; does not adjudicate empirical truth.",
		}
		G3: {
			id: "G3", title: "Formal Concept Analysis (FCA) & Galois Connection",
			domain: "order_lattice", phase: 1, status: "provisional",
			origin: "Notebook P13 + strength-ladders.md Rung 5",
			currentState: "Prose mention only; no closure or adjunction verifier.",
			layerMSchema: "ontology/foundations/lattice.cue (#FormalContextSpec)",
			layerITarget: "src/foundations/fca.ts",
			dogfoodTarget: "Derive concept lattice from qca-sets truth tables & verification-tools facet matrix.",
			verifier: "tests/foundations.lattice.test.ts (Galois adjunction law)",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Small/medium finite contexts only; exponential worst-case not intended for huge matrices.",
		}
		G4: {
			id: "G4", title: "Unified Provenance (W3C PROV-O core + lineage traversal)",
			domain: "provenance_events", phase: 2, status: "provisional",
			origin: "Audit + Notebook P01/P12/P13",
			currentState: "Scattered across envelope.ts, timeline.ts, nudges.ts, pipeline.cue, sensemaking.cue; atlas.cue:329 bundled PROV-O with oa:.",
			layerMSchema: "ontology/foundations/prov.cue (#ProvNodeSpec, #ProvEdgeSpec) + tool:prov-o",
			layerITarget: "src/foundations/prov.ts",
			dogfoodTarget: "Lift ontology/imported/*.receipt.json, patch.ts batches, and oa:Annotation into PROV-O JSON-LD.",
			verifier: "tests/foundations.prov.test.ts + pySHACL haha:ProvEntityShape",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Offline inline @context PROV-O-lite subset; W3C PROV-O REC primary read still pending.",
		}
		G5: {
			id: "G5", title: "Ground Event vs. Partial Record & (Time, Space, Actor) Tuple",
			domain: "provenance_events", phase: 2, status: "provisional",
			origin: "Notebook P01/P04/P12",
			currentState: "TemporalRange & SourceRef exist without explicit Event vs. Record disjointness.",
			layerMSchema: "ontology/foundations/layers.cue (#GroundTupleSpec, #EventRecordSpec)",
			layerITarget: "src/foundations/events.ts",
			dogfoodTarget: "Separate raw pipeline snapshots from curated partial arena records & timeline.ts.",
			verifier: "tests/foundations.prov.test.ts + CUE immutability guard",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Event records model captured traces, never complete physical reality.",
		}
		G6: {
			id: "G6", title: "Directional Time: Forward (Uncrystallized) vs. Rewind (Crystallized)",
			domain: "provenance_events", phase: 2, status: "provisional",
			origin: "Notebook P10/P11",
			currentState: "Bitemporal world_changed vs. correction exists; direction/crystallization not typed.",
			layerMSchema: "ontology/foundations/layers.cue (#TimeDirection, #EventRecordSpec)",
			layerITarget: "src/foundations/events.ts",
			dogfoodTarget: "Tag stock-flow & timeline projections so future horizons cannot claim crystallized certainty.",
			verifier: "CUE guard (forward => crystallized: false) + tests/foundations.prov.test.ts",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Epistemic horizon flag only; not a temporal logic model checker.",
		}
		G7: {
			id: "G7", title: "Asymmetric Observer Memory (A->B != B->A) & Unknown vs. Zero",
			domain: "provenance_events", phase: 2, status: "provisional",
			origin: "Notebook P06/P07",
			currentState: "ObserverFrame exists; no relational perspective-diff helper.",
			layerMSchema: "ontology/foundations/prov.cue (#PerspectiveSpec)",
			layerITarget: "src/foundations/perspectives.ts",
			dogfoodTarget: "Compare multi-source pipeline views of the same tool without erasing asymmetry.",
			verifier: "tests/foundations.prov.test.ts (asymmetry preserved)",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Preserves competing views; does not compute consensus truth.",
		}
		G8: {
			id: "G8", title: "Formal Relation Algebra & Graph Semantics",
			domain: "semantics_mereology", phase: 3, status: "provisional",
			origin: "Audit + Notebook P12",
			currentState: "EdgeSemantic is an unchecked string enum in payloads.ts.",
			layerMSchema: "ontology/foundations/semantics.cue (#RelationAlgebraSpec)",
			layerITarget: "src/foundations/semantics.ts",
			dogfoodTarget: "Validate GraphPayload, atlasGraph.ts, and ontology/workbench/workbench.cue edges.",
			verifier: "tests/foundations.semantics.test.ts (negative cycle/domain-range proofs)",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Closed-world structural checker; not OWL DL subsumption reasoning.",
		}
		G9: {
			id: "G9", title: "Mereology (Part-Whole Subtypes: component/member/portion/contained/role/coarse_grain)",
			domain: "semantics_mereology", phase: 3, status: "provisional",
			origin: "Audit + Notebook P02/P03/P06/P12",
			currentState: "Single undifferentiated part_of enum.",
			layerMSchema: "ontology/foundations/semantics.cue (#MereologySubtype)",
			layerITarget: "src/foundations/mereology.ts",
			dogfoodTarget: "Distinguish HAHA L0-L3 containment vs. cartridge membership vs. rollup edges.",
			verifier: "tests/foundations.semantics.test.ts (non-transitive member_of guard)",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Pragmatic engineering mereology; not full Classical Extensional Mereology.",
		}
		G10: {
			id: "G10", title: "BFO-lite Entity Kinds (continuant / relational_system / occurrent / record / symbolic_carrier)",
			domain: "semantics_mereology", phase: 3, status: "provisional",
			origin: "Notebook P02/P03/P06/P08/P12",
			currentState: "Absent; static modules, running systems, events, and traces share flat node types.",
			layerMSchema: "ontology/foundations/semantics.cue (#EntityKind)",
			layerITarget: "src/foundations/semantics.ts",
			dogfoodTarget: "Classify HAHA files, running workbenches, patch batches, receipts, and skins.",
			verifier: "tests/foundations.semantics.test.ts (disjointness guard)",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Lightweight 5-kind split inspired by BFO notes; full ISO/IEC 21838-2 BFO not primary-read yet.",
		}
		G11: {
			id: "G11", title: "Ontogeny (Developmental Lifecycle) != Ontology (Structural Types)",
			domain: "semantics_mereology", phase: 3, status: "provisional",
			origin: "Notebook P02/P11/P12",
			currentState: "Absent as explicit disjoint axis (only maturity/recordedAt).",
			layerMSchema: "ontology/foundations/semantics.cue (#OntogenyStage)",
			layerITarget: "src/foundations/semantics.ts",
			dogfoodTarget: "Track component/arena lifecycle separately from D1-D5 and L0-L3.",
			verifier: "Disjointness rule + tests/foundations.semantics.test.ts",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Lifecycle label only; does not model biological ontogeny.",
		}
		G12: {
			id: "G12", title: "5-Layer Semantic Stack + 4 Diagnostic Metrics + Contextual Predicates",
			domain: "semantics_mereology", phase: 3, status: "provisional",
			origin: "Notebook P12 (Claude exchange)",
			currentState: "Implicit across imported/, cue/, atlas, cartridges, and views.",
			layerMSchema: "ontology/foundations/layers.cue + semantics.cue (#ContextualPredicateSpec)",
			layerITarget: "src/foundations/semanticStack.ts",
			dogfoodTarget: "Map HAHA's own 5-layer stack & enforce contextDimensions on relational predicates.",
			verifier: "CUE guard + tests/foundations.semantics.test.ts",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Descriptive stack & predicate contract; cannot recover unrecorded ground facts.",
		}
		G13: {
			id: "G13", title: "Semiotics (Morris: Syntactics/Semantics/Pragmatics) + Peirce + Bertin Channel Rules",
			domain: "semiotics_visual", phase: 4, status: "provisional",
			origin: "Audit + Notebook P12",
			currentState: "Implicit 4-channel grammar in visualSkin.ts & skins.cue; unnamed & unchecked.",
			layerMSchema: "ontology/foundations/semiotics.cue",
			layerITarget: "src/foundations/semiotics.ts",
			dogfoodTarget: "Audit all 3 real skins (waste-illustrated, knowledge-craft, engineering-blueprint) + NudgeAction pins.",
			verifier: "tests/foundations.semiotics.test.ts (collision/legend/CVD checks)",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Structural encoding checks; does not replace human visual/cultural comprehension testing.",
		}
		G14: {
			id: "G14", title: "Umwelt / Perceptive-Range Framing & Multiscale Coarse-Graining",
			domain: "semiotics_visual", phase: 4, status: "provisional",
			origin: "Notebook P02/P03/P07/P08",
			currentState: "level?: number + collapsed?: boolean only; no compression disclosure.",
			layerMSchema: "ontology/foundations/semiotics.cue (#UmweltFrameSpec)",
			layerITarget: "src/foundations/semiotics.ts",
			dogfoodTarget: "Annotate Atlas/Skinned views with range + droppedDetail while keeping background state live.",
			verifier: "tests/foundations.semiotics.test.ts",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "UX framing metadata; not a cognitive science model of perception.",
		}
		G15: {
			id: "G15", title: "Units & 3 Distinct Rate Kinds (split_share / pass_through_efficiency / velocity_delay)",
			domain: "dynamics_units", phase: 5, status: "provisional",
			origin: "Audit + Notebook P04",
			currentState: "GraphEdge.unit?: string is unchecked.",
			layerMSchema: "ontology/foundations/dynamics.cue (#UnitSpec, #RateSpec, #ConservationLawSpec)",
			layerITarget: "src/foundations/units.ts",
			dogfoodTarget: "Validate stock-flow rates in examples/waste-design-demo and examples/system-loop.",
			verifier: "CUE guards + tests/foundations.dynamics.test.ts (sum=1 & defaultBadged)",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Lightweight dimensional checks; not SI unit conversion engine or STAN statistical solver.",
		}
		G16: {
			id: "G16", title: "Query-as-Lattice-Projection (DB / API / UI tap share one LatticeQuery)",
			domain: "order_lattice", phase: 5, status: "provisional",
			origin: "Notebook P13",
			currentState: "Ad-hoc filters across atlas.ts, atlasGraph.ts, MatrixTableView.tsx.",
			layerMSchema: "ontology/foundations/lattice.cue (#LatticeQuerySpec)",
			layerITarget: "src/foundations/query.ts",
			dogfoodTarget: "Unify atlas lookup & atlasGraph scope slicing behind LatticeQuery.",
			verifier: "tests/foundations.dynamics.test.ts (projection equivalence)",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "In-memory query coordinate; not a SQL optimizer or OLAP cube engine.",
		}
		G17: {
			id: "G17", title: "Defeasible Argumentation & Conditional Causality (Toulmin + Dung + INUS-style context)",
			domain: "morphisms_argumentation", phase: 5, status: "provisional",
			origin: "Audit + Notebook P08",
			currentState: "Static #TradeoffCard in sensemaking.cue; no runtime evaluator.",
			layerMSchema: "ontology/foundations/semantics.cue (#ArgumentationFrameworkSpec)",
			layerITarget: "src/foundations/argumentation.ts",
			dogfoodTarget: "Evaluate verification-tools-sense.cue conflicts & trade-offs into grounded extensions.",
			verifier: "tests/foundations.dynamics.test.ts",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Grounded/preferred abstract argumentation only; not Pearl do-calculus identification.",
		}
		G18: {
			id: "G18", title: "Morphisms & Preserved-vs-Dropped Strength Contract (Analogy -> Isomorphism)",
			domain: "morphisms_argumentation", phase: 5, status: "provisional",
			origin: "Audit + strength-ladders.md",
			currentState: "Prose ladder only; zero typed contract checking inverse proof.",
			layerMSchema: "ontology/foundations/morphisms.cue (#MorphismSpec)",
			layerITarget: "src/foundations/morphisms.ts",
			dogfoodTarget: "Codify Callstack/Expo<->HAHA, skinScene SSR<->DOM, atlas.cue<->pySHACL homomorphisms.",
			verifier: "CUE guard (isomorphism requires inverse + roundTripProof) + negative proof test",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Declares & checks stated structure; does not synthesize category-theoretic proofs.",
		}
		G19: {
			id: "G19", title: "Pragmatic Contract (purpose, forWhom, nonClaims — Coordination Tool != Master Theory)",
			domain: "semiotics_visual", phase: 4, status: "provisional",
			origin: "Notebook P05/P09/P10/P11/P13",
			currentState: "nonClaims exists on ontology entries; missing on some runtime/export surfaces.",
			layerMSchema: "ontology/foundations/semiotics.cue (#PragmaticContract)",
			layerITarget: "src/foundations/semiotics.ts",
			dogfoodTarget: "Require pragmatics metadata on exported views/skins/reports.",
			verifier: "CUE + tests/foundations.semiotics.test.ts",
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed",
			nonClaims: "Makes purpose and limits visible; does not eliminate institutional power or bias.",
		}
	}

	disjointness: [string]: #DisjointnessRule
	disjointness: {
		"disjoint:event-vs-record": {
			id: "disjoint:event-vs-record", left: "ground_event", right: "captured_record",
			rationale: "What happened once at (Time, Space, Actor) is immutable; a record is a partial trace subject to error or omission.",
			enforcedBy: "ontology/foundations/layers.cue",
		}
		"disjoint:ontology-vs-ontogeny": {
			id: "disjoint:ontology-vs-ontogeny", left: "Ontology (structural types & invariants)", right: "Ontogeny (developmental lifecycle over elapsed time)",
			rationale: "A type hierarchy does not describe how a system unfolds across elapsed time.",
			enforcedBy: "ontology/foundations/semantics.cue",
		}
		"disjoint:semantics-vs-semiotics": {
			id: "disjoint:semantics-vs-semiotics", left: "Semantics (sign <-> referent/meaning)", right: "Semiotics (syntactics + semantics + pragmatics)",
			rationale: "Semantics is one of three branches of semiotics; visual skins & power/purpose sit in syntactics/pragmatics.",
			enforcedBy: "ontology/foundations/semiotics.cue",
		}
		"disjoint:continuant-vs-system": {
			id: "disjoint:continuant-vs-system", left: "continuant (persistent entity)", right: "relational_system (role-stabilized pattern)",
			rationale: "Prevents flattening tangible objects and emergent role-stabilized patterns into one undifferentiated box.",
			enforcedBy: "ontology/foundations/semantics.cue",
		}
		"disjoint:forward-vs-rewind": {
			id: "disjoint:forward-vs-rewind", left: "forward (uncrystallized horizon)", right: "rewind (crystallized past trace)",
			rationale: "Prevents treating live uncertain futures as scripted retroactive movies.",
			enforcedBy: "ontology/foundations/layers.cue",
		}
	}

	semanticStack: [string]: #SemanticStackLayerSpec
	semanticStack: {
		records: { id: "records", order: 1, name: "1. Records", summary: "Partial captured traces of ground events.", hahaHome: "ontology/imported/, timeline.ts, *.model.json", nonClaims: "Cannot recover unrecorded facts." }
		words: { id: "words", order: 2, name: "2. Words", summary: "Agreed terms, types, and relational predicates.", hahaHome: "ontology/*.cue, ontology/foundations/", nonClaims: "Labels do not explain causation." }
		questions: { id: "questions", order: 3, name: "3. Questions", summary: "Lattice queries combining terms over records.", hahaHome: "atlas.ts, atlasGraph.ts, CLI/MCP lookups", nonClaims: "A query is itself an abstraction." }
		models: { id: "models", order: 4, name: "4. Models", summary: "Executable rules answering why and what-if.", hahaHome: "src/cartridges/*, src/foundations/", nonClaims: "Models encode assumptions, not empirical certainty." }
		views: { id: "views", order: 5, name: "5. Views", summary: "Visual projections dressed with swappable skins.", hahaHome: "src/web/*, src/core/skinScene.ts, htmlExport.ts", nonClaims: "Skins are disposable interpretants." }
	}

	diagnosticMetrics: [string]: #DiagnosticMetricSpec
	diagnosticMetrics: {
		mechanism: { id: "mechanism", question: "Does a mechanism exist at all?", valueType: "bool", nonClaims: "Existence does not imply coverage or quality." }
		coverage: { id: "coverage", question: "Whom/what does the mechanism reach?", valueType: "ratio_0_1", nonClaims: "Coverage does not imply actual capture." }
		capture: { id: "capture", question: "What share actually enters the mechanism?", valueType: "ratio_0_1", nonClaims: "Capture does not imply completion/treatment." }
		completeness: { id: "completeness", question: "What share is actually processed end-to-end?", valueType: "ratio_0_1", nonClaims: "Must disclose unmeasured gaps instead of defaulting to 1." }
	}

	channelRules: [string]: #VisualChannelRule
	channelRules: {
		colour: { channel: "colour", primaryScale: "nominal", allowedScales: ["nominal", "ordinal", "epistemic_certainty"], cvdSafeAlone: false, dualEncodingHint: "Always pair with shape/silhouette or text label.", nonClaims: "Colour alone fails CVD and grayscale print." }
		shape: { channel: "shape", primaryScale: "nominal", allowedScales: ["nominal"], cvdSafeAlone: true, nonClaims: "Poor for quantitative ratio magnitude." }
		posture: { channel: "posture", primaryScale: "ordinal", allowedScales: ["nominal", "ordinal", "epistemic_certainty"], cvdSafeAlone: true, nonClaims: "Overlay rings/tilt convey state, not precise numbers." }
		count: { channel: "count", primaryScale: "ratio", allowedScales: ["ratio", "ordinal"], cvdSafeAlone: true, nonClaims: "ISOTYPE repeated marks lose clarity past ~20 without +N rollup." }
		ink: { channel: "ink", primaryScale: "epistemic_certainty", allowedScales: ["epistemic_certainty", "ordinal"], cvdSafeAlone: true, nonClaims: "Solid/wash/hatch distinguishes certainty, not entity kind." }
		position: { channel: "position", primaryScale: "ratio", allowedScales: ["nominal", "ordinal", "interval", "ratio"], cvdSafeAlone: true, nonClaims: "Auto-layout X/Y carries topology only unless axis-bound." }
		motion: { channel: "motion", primaryScale: "interval", allowedScales: ["nominal", "ordinal", "interval", "ratio"], cvdSafeAlone: true, nonClaims: "Motion cannot survive static PDF/print; pair with static arrow/label." }
	}

	morphisms: [string]: #MorphismSpec
	morphisms: {
		"morph:expo-haha": {
			id: "morph:expo-haha", label: "Callstack/Expo Loop -> HAHA Workbench",
			sourceDomain: "mobile-visual-qa", targetDomain: "haha-workbench",
			strength: "homomorphism",
			preserved: ["spec -> IR -> live visual surface -> annotate -> patch loop", "theme/skin vs state separation", "ID-anchored feedback"],
			dropped: ["pixel fidelity & native OS APIs", "touch gestures & frame timing", "UI-as-product"],
			nonClaims: "One-way structure-preserving analogy/homomorphism, NOT an isomorphism.",
		}
		"morph:skinscene-ssr-dom": {
			id: "morph:skinscene-ssr-dom", label: "skinScene.ts Pure SVG -> SkinnedModelView / htmlExport",
			sourceDomain: "core:skinScene", targetDomain: "web+export-svg",
			strength: "homomorphism",
			preserved: ["node geometry & cubic edge midpoints", "4-channel marks/postures/counts/ink", "layout coordinates"],
			dropped: ["React interactivity & popover state machine", "DOM event listeners"],
			nonClaims: "Static projection parity; interactive host behavior lives outside skinScene.ts.",
		}
		"morph:cue-to-shacl": {
			id: "morph:cue-to-shacl", label: "Closed-World CUE -> Open-World RDF/SHACL Projection",
			sourceDomain: "ontology/*.cue", targetDomain: "ontology/generated/*.jsonld",
			strength: "homomorphism",
			preserved: ["entity IDs & typed IRIs", "required properties & nonClaims", "D1-D5 SKOS links"],
			dropped: ["CUE evalv3 conditional unification & closed-world negation", "disjunction rules not mirrored in Turtle shapes"],
			nonClaims: "Lossy dual-port projection — CUE remains source of truth.",
		}
	}

	edges: [...#FoundationsEdge]
	edges: [
		{ from: "G1", to: "audit:meta-registry", type: "reuses_meta" },
		{ from: "G2", to: "G1", type: "depends_on", rationale: "Bilattice extends lattice orders (<=t, <=k)." },
		{ from: "G3", to: "G1", type: "depends_on", rationale: "FCA concept lattice uses Galois connection over posets." },
		{ from: "G4", to: "audit:meta-registry", type: "reuses_meta", rationale: "Reuses evidenceKind G4 gate." },
		{ from: "G5", to: "G4", type: "depends_on" },
		{ from: "G6", to: "G5", type: "depends_on" },
		{ from: "G7", to: "G4", type: "depends_on" },
		{ from: "G9", to: "G8", type: "depends_on", rationale: "Mereology specializes relation algebra properties." },
		{ from: "G10", to: "G8", type: "depends_on" },
		{ from: "G11", to: "G10", type: "distinguished_from" },
		{ from: "G12", to: "G5", type: "depends_on" },
		{ from: "G13", to: "G12", type: "distinguished_from", rationale: "Semiotics wraps syntactics + semantics + pragmatics." },
		{ from: "G14", to: "G13", type: "depends_on" },
		{ from: "G16", to: "G1", type: "depends_on", rationale: "Queries act as meet/join projections inside the lattice." },
		{ from: "G17", to: "G2", type: "depends_on", rationale: "Conflicts stay open under Belnap bilattice." },
		{ from: "G18", to: "G3", type: "depends_on", rationale: "Adjunction / Galois sits at Rung 5 of morphism strength." },
		{ from: "G19", to: "G13", type: "depends_on", rationale: "Pragmatics is Branch 3 of Morris semiotics." },
	]
}
