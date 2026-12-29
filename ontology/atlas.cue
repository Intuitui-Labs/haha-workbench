// HAHA Workbench — Layer M Formal Schema, Disjoint Kinds & Rationale Catalog
// Validated natively by CUE v0.18.1 (`cue vet ./ontology/atlas.cue`).
// Replaces the invalid LinkML-subset YAML files (per LinkML's own FAQ, LinkML is for
// data schemas, not ontology/constraint checking).

package atlas

// #AtlasLevel = HAHA Workbench ArchitectureLayer (L0 Core .. L3 Capabilities).
// Do NOT confuse with #IndexingDepth (D1..D5) or #VerificationTier (V0..V4+).
#AtlasLevel: "L0" | "L1" | "L2" | "L3"
#IndexingDepth: "D1" | "D2" | "D3" | "D4" | "D5"
#VerificationTier: "V0" | "V1" | "V2" | "V3" | "V4" | "V4+"
#WorkLayer: "M" | "I"
#AtlasStatus: "built" | "partial" | "reference"
#RationaleStatus: "verified" | "unverified_seed"
#InclusionBasis:
	"active_dep" |
	"interop_format" |
	"domain_standard" |
	"strength_neighbor" |
	"reference_benchmark" |
	"anti_pattern_warning" |
	"sibling_repo"

#ExecutionRuntime:
	"ts-browser" |
	"ts-node" |
	"python" |
	"rust" |
	"julia" |
	"wasm" |
	"jvm" |
	"language-agnostic"

#ToolSurface:
	"gui" |
	"cli" |
	"mcp" |
	"api" |
	"library" |
	"file-format" |
	"ci-gate" |
	"spec-only"

#ToolRole:
	"core" |
	"adapter" |
	"sidecar" |
	"dev-support" |
	"authoring" |
	"validation" |
	"reference-only"

#TimeScale:
	"tick" | "second" | "minute" | "hour" | "day" | "month" | "year" | "decade" | "atemporal"

#SpaceKind:
	"abstract_canvas" | "math_manifold" | "earth_crs" | "non_spatial"

#RelationType:
	"applies_lens" |
	"embeds_dimension" |
	"spans_domains" |
	"requires_runtime" |
	"exposes_surface" |
	"implemented_by" |
	"verified_by" |
	"distinguished_from" |
	"competes_with" |
	"complemented_by" |
	"exports_to" |
	"constrained_by" |
	"serves_domain" |
	"implements_dev_support"

#TemporalFrame: {
	validFrom?:   string
	validTo?:     string
	recordedAt:   string & !=""
	simTime?:     number
	delay?:       number
	timeScale?:   #TimeScale
	serialOrder?: int
}

#VisualChannel: "colour" | "posture" | "count" | "ink" | "space" | "motion"

#UpstreamStandardRef: {
	name:         string & !=""
	url?:         string & =~"^https?://"
	evidenceKind: "primary_source_read" | "secondary_only" | "unverified_seed"
}

#CrossCuttingDimension: {
	kind:                  "dimension"
	label:                 string & !=""
	summary:               string & !=""
	rationaleStatus:       #RationaleStatus
	rationale?:            string
	inclusionBasis?:       #InclusionBasis
	nonClaims?:            string
	distinguishedFrom?:    [...string & !=""]
	implementedBy?:        [...string & !=""]
	facets?:               [...string & !=""]
	spaceKinds?:           [...#SpaceKind]
	pairedNotations?:      [...string & !=""]
	pairedVisualChannels?: [...#VisualChannel]
	upstreamStandards?:    [...#UpstreamStandardRef]
	if rationaleStatus == "verified" {
		rationale:      string & !=""
		inclusionBasis: #InclusionBasis
		nonClaims:      string & !=""
	}
}

#DisciplineLens: {
	kind:                  "lens"
	label:                 string & !=""
	summary:               string & !=""
	rationaleStatus:       #RationaleStatus
	rationale?:            string
	inclusionBasis?:       #InclusionBasis
	nonClaims?:            string
	distinguishedFrom?:    [...string & !=""]
	implementedBy?:        [...string & !=""]
	embedsDimensions:      [string & !="", ...string & !=""]
	pairedNotations?:      [...string & !=""]
	pairedVisualChannels?: [...#VisualChannel]
	upstreamStandards?:    [...#UpstreamStandardRef]
	if rationaleStatus == "verified" {
		rationale:      string & !=""
		inclusionBasis: #InclusionBasis
		nonClaims:      string & !=""
	}
}

#ApplicationDomain: {
	kind:               "domain"
	label:              string & !=""
	summary:            string & !=""
	rationaleStatus:    #RationaleStatus
	rationale?:         string
	inclusionBasis?:    #InclusionBasis
	nonClaims?:         string
	distinguishedFrom?: [...string & !=""]
	implementedBy?:     [...string & !=""]
	appliesLenses:      [string & !="", ...string & !=""]
	embedsDimensions:   [string & !="", ...string & !=""]
	if rationaleStatus == "verified" {
		rationale:      string & !=""
		inclusionBasis: #InclusionBasis
		nonClaims:      string & !=""
	}
}

#ResearchContext: {
	kind:               "research_context"
	label:              string & !=""
	summary:            string & !=""
	rationaleStatus:    #RationaleStatus
	rationale?:         string
	inclusionBasis?:    #InclusionBasis
	nonClaims?:         string
	distinguishedFrom?: [...string & !=""]
	implementedBy?:     [...string & !=""]
	spansDomains:       [string & !="", ...string & !=""]
	appliesLenses:      [string & !="", ...string & !=""]
	embedsDimensions:   [string & !="", ...string & !=""]
	if rationaleStatus == "verified" {
		rationale:      string & !=""
		inclusionBasis: #InclusionBasis
		nonClaims:      string & !=""
	}
}

#WorkbenchProjection: {
	kind:               "workbench"
	workbenchId:        string & !=""
	defaultView:        string & !=""
	label:              string & !=""
	summary:            string & !=""
	rationaleStatus:    #RationaleStatus
	rationale?:         string
	inclusionBasis?:    #InclusionBasis
	nonClaims?:         string
	distinguishedFrom?: [...string & !=""]
	embedsDimensions:   [string & !="", ...string & !=""]
	implementedBy:      [string & !="", ...string & !=""]
	if rationaleStatus == "verified" {
		rationale:      string & !=""
		inclusionBasis: #InclusionBasis
		nonClaims:      string & !=""
	}
}

#ArtifactEntry: {
	kind:               "entry"
	level:              #AtlasLevel
	status:             #AtlasStatus
	role:               #ToolRole
	runtimeDeps:        [#ExecutionRuntime, ...#ExecutionRuntime]
	surfaces:           [#ToolSurface, ...#ToolSurface]
	label:              string & !=""
	summary:            string & !=""
	rationaleStatus:    #RationaleStatus
	rationale?:         string
	inclusionBasis?:    #InclusionBasis
	nonClaims?:         string
	distinguishedFrom?: [...string & !=""]
	implementedBy?:     [...string & !=""]
	exportsTo?:         [...string & !=""]
	verifiedBy?:        [...string & !=""]
	license?:           string
	// R3: verified entries MUST carry a complete rationale rubric (no fake certainty!)
	if rationaleStatus == "verified" {
		rationale:      string & !=""
		inclusionBasis: #InclusionBasis
		nonClaims:      string & !=""
	}
	// R2: built entries MUST point to at least one concrete repo file path
	if status == "built" {
		implementedBy: [string & !="", ...string & !=""]
	}
}

#RuntimeSpec: {
	label:       string & !=""
	description: string & !=""
}

#ConstraintSpec: {
	label:       string & !=""
	description: string & !=""
}

#TypedEdge: {
	from:      string & !=""
	to:        string & !=""
	type:      #RelationType
	rationale?: string
}

#InvariantRuling: {
	title:      string & !=""
	statement:  string & !=""
	verifiedBy: string & !=""
}

#TerminologyDisambiguation: {
	canonicalTerm:  string & !=""
	meaning:        string & !=""
	disjointFrom:   [...string & !=""]
	forbiddenForms: [...string & !=""]
	rationale:      string & !=""
}

#IndexingLevelSpec: {
	depth:           #IndexingDepth
	name:            string & !=""
	question:        string & !=""
	wasteExample:    string & !=""
	metaVerExample:  string & !=""
	overflowRule:    string & !=""
}

#RepoInventory: {
	coreModules:   [string & !="", ...string & !=""]
	ports:         [string & !="", ...string & !=""]
	cartridges:    [string & !="", ...string & !=""]
	workbenchIds:  [string & !="", ...string & !=""]
	webViews:      [string & !="", ...string & !=""]
	webComponents:  [string & !="", ...string & !=""]
	adapters:       [string & !="", ...string & !=""]
	exportModules:  [string & !="", ...string & !=""]
	cliEntrypoints: [string & !="", ...string & !=""]
	mcpEntrypoints: [string & !="", ...string & !=""]
	arenas:         [string & !="", ...string & !=""]
	ontologyShapes: [string & !="", ...string & !=""]
	scripts:        [string & !="", ...string & !=""]
	runtimeDeps:    [string & !="", ...string & !=""]
	devDeps:        [string & !="", ...string & !=""]
	forbiddenPhrases: [...string & !=""]
}

// ── Strictly Disjoint Catalog Maps (closed schema!) ──
catalog: {
	schemaVersion: "0.3.0"

	// 1. Cross-Cutting Dimensions (universal — NOT application domains)
	dimensions: [string]: #CrossCuttingDimension
	dimensions: {
		"dim:time": {
			kind:               "dimension"
			label:              "Temporality (4-Axis Time)"
			summary:            "valid_time, recorded_time (provenance/v1->v2), sim_time & delay, time_scale & serialOrder."
			rationaleStatus:    "verified"
			inclusionBasis:     "domain_standard"
			rationale:          "Every graph, edge, feedback loop, doc, and decision exists through time; treating time as a siloed domain breaks delays and provenance."
			nonClaims:          "Does not mandate heavy bitemporal databases for static sketches — facets beyond recordedAt remain optional."
			distinguishedFrom: ["dim:space"]
			facets: ["valid_time", "recorded_time", "sim_time_delay", "time_scale_serial"]
			pairedVisualChannels: ["motion", "posture"]
			pairedNotations: ["mod:pysd", "mod:simpy", "mod:ocel-2"]
			upstreamStandards: [{ name: "ISO 8601 / W3C OWL-Time", evidenceKind: "unverified_seed" }]
		}
		"dim:space": {
			kind:               "dimension"
			label:              "Space (Abstract · Manifold · Earth CRS)"
			summary:            "abstract_canvas (layout.json), math_manifold, earth_crs (EPSG:4326), or non_spatial."
			rationaleStatus:    "verified"
			inclusionBasis:     "domain_standard"
			rationale:          "Space is orthogonal to Time — geospatial multiplies Space x Time rather than merely inheriting Time."
			nonClaims:          "Does not imply every diagram represents geographic Earth coordinates."
			distinguishedFrom: ["dim:time"]
			spaceKinds: ["abstract_canvas", "math_manifold", "earth_crs", "non_spatial"]
			pairedVisualChannels: ["space"]
			upstreamStandards: [{ name: "RFC 7946 GeoJSON / EPSG:4326", evidenceKind: "unverified_seed" }]
		}
		"dim:observer": {
			kind:               "dimension"
			label:              "Observer & Provenance Frame"
			summary:            "Who drew the boundary cut, under which lens/version, and human vs agent patch attribution."
			rationaleStatus:    "verified"
			inclusionBasis:     "active_dep"
			rationale:          "Core 2nd-order cybernetics requirement distinguishing positioned observations from neutral pretense."
			nonClaims:          "Does not enforce multi-tenant RBAC/auth while operating solo + agents."
			implementedBy: ["src/core/envelope.ts", "src/cartridges/cybernetics-frame/index.ts"]
			pairedVisualChannels: ["posture"]
			upstreamStandards: [
				{ name: "W3C Web Annotation (oa:)", url: "https://www.w3.org/TR/annotation-model/", evidenceKind: "primary_source_read" },
				{ name: "W3C PROV-O", url: "https://www.w3.org/TR/prov-o/", evidenceKind: "unverified_seed" },
			]
		}
		"dim:confidence": {
			kind:               "dimension"
			label:              "Confidence & Evidence"
			summary:            "observed | surveyed | estimated | unknown paired with source evidence links."
			rationaleStatus:    "verified"
			inclusionBasis:     "active_dep"
			rationale:          "Prevents guesses from sharing visual weight with measured receipts or weighbridge logs."
			nonClaims:          "Does not replace formal statistical reconciliation (e.g. STAN)."
			implementedBy: ["src/core/envelope.ts"]
			pairedVisualChannels: ["ink"]
			pairedNotations: ["mod:stan"]
		}
		"dim:scale": {
			kind:               "dimension"
			label:              "Scale & Epistemic Rigor (E0–E3)"
			summary:            "Progressive epistemic rigor (E0 Intuition -> E3 Formal) and macro/meso/micro nesting."
			rationaleStatus:    "verified"
			inclusionBasis:     "active_dep"
			rationale:          "Keeps large ontologies and codebases navigable without flattening into a single box wall."
			nonClaims:          "Higher level is not universally better — E0 sketches and E3 proofs do distinct jobs."
			implementedBy: ["src/core/payloads.ts", "src/cartridges/ontology-dag/index.ts"]
			pairedVisualChannels: ["count", "space"]
		}
	}

	// 2. Discipline Lenses (HOW you model, analyze, or verify)
	lenses: [string]: #DisciplineLens
	lenses: {
		"lens:systems-cybernetics": {
			kind:               "lens"
			label:              "Systems Thinking & Cybernetics"
			summary:            "Feedback loops, delays, recursion, variety, Beer's VSM, and 2nd-order observer framing."
			rationaleStatus:    "verified"
			inclusionBasis:     "domain_standard"
			rationale:          "General methodology applied across Waste, Education, Software, Business, and Ecosystems."
			nonClaims:          "Qualitative Causal Loop Diagrams do not simulate accumulation without Stock-and-Flow equations."
			distinguishedFrom: ["dom:waste-mfa", "ctx:anavaratha"]
			embedsDimensions: ["dim:time", "dim:observer", "dim:scale"]
			pairedVisualChannels: ["motion", "posture", "ink"]
			pairedNotations: ["mod:pysd", "mod:vsm"]
		}
		"lens:decision-sciences": {
			kind:               "lens"
			label:              "Decision Sciences"
			summary:            "Decision theory, utility/risk/uncertainty, MCDA (AHP/TOPSIS/outranking), optimization, causal inference, participatory evaluation."
			rationaleStatus:    "verified"
			inclusionBasis:     "domain_standard"
			rationale:          "Broader umbrella absorbing evaluation-decisions and openeval; every real domain requires defensible trade-offs."
			nonClaims:          "Weighted scoring matrices do not eliminate value judgments — they expose weights and sensitivity flips."
			distinguishedFrom: ["evaluation-only rubrics"]
			embedsDimensions: ["dim:time", "dim:confidence", "dim:observer"]
			pairedVisualChannels: ["ink", "count", "posture"]
			pairedNotations: ["mod:causal-dag"]
		}
		"lens:knowledge-ontology-logic": {
			kind:               "lens"
			label:              "Knowledge, Ontology & Formal Logic"
			summary:            "Taxonomy -> Schema -> Ontology -> Meta-Model, closed vs open world, Boolean/QCA sets, strength ladders (Analogy -> Functor -> Isomorphism)."
			rationaleStatus:    "verified"
			inclusionBasis:     "domain_standard"
			rationale:          "Prevents category flattening and overclaimed vocabulary like calling a loose analogy an isomorphism."
			nonClaims:          "Closed-world validation (CUE/SHACL/Zod) is distinct from open-world inference (OWL)."
			distinguishedFrom: ["flat JSON configs"]
			embedsDimensions: ["dim:scale", "dim:confidence"]
			pairedVisualChannels: ["colour", "posture", "ink"]
			upstreamStandards: [
				{ name: "W3C SKOS / SHACL", evidenceKind: "primary_source_read" },
				{ name: "ISO/IEC 21838-2 (BFO)", evidenceKind: "unverified_seed" },
			]
		}
		"lens:physics-dynamics": {
			kind:               "lens"
			label:              "Physics, Fields & Dynamical Systems"
			summary:            "Bond Graphs, EM vector fields, coupled oscillators (Kuramoto/Swarmalators), ODEs, geometric derivations."
			rationaleStatus:    "verified"
			inclusionBasis:     "domain_standard"
			rationale:          "Continuous/energy-conjugate modeling lens; guards against borrowing physics terms without conserved quantities."
			nonClaims:          "Visual field analogies do not prove physical conservation laws."
			distinguishedFrom: ["qualitative systems metaphors"]
			embedsDimensions: ["dim:time", "dim:space"]
			pairedVisualChannels: ["motion", "space"]
			pairedNotations: ["mod:modelica"]
		}
		"lens:design-accessibility": {
			kind:               "lens"
			label:              "Design Systems, A11y & Communication"
			summary:            "W3C DTCG/CSS tokens, dual encoding, APCA/WCAG/CVD checks, visual grammars (ISOTYPE, Eupicto, Beck)."
			rationaleStatus:    "verified"
			inclusionBasis:     "domain_standard"
			rationale:          "Keeps semantic truth legible, print-safe, and CVD-accessible across swappable skins."
			nonClaims:          "Visual polish never compensates for contradictory or missing semantic data."
			distinguishedFrom: ["subjective styling"]
			embedsDimensions: ["dim:observer", "dim:scale"]
			pairedVisualChannels: ["colour", "posture", "count", "ink"]
			upstreamStandards: [{ name: "W3C DTCG / WCAG 2.2", evidenceKind: "unverified_seed" }]
		}
		"lens:modeling-simulation": {
			kind:               "lens"
			label:              "Modeling & Simulation"
			summary:            "Representation and execution formalisms across BPMN, MFA/LCA, System Dynamics, DES, ABM, Modelica, causal DAGs, and conceptual models."
			rationaleStatus:    "verified"
			inclusionBasis:     "domain_standard"
			rationale:          "Unifies modeling/simulation formalisms in one canonical HOW lens and poly-hierarchical arena (ontology/arenas/modeling-systems/) linked outward to ApplicationDomains."
			nonClaims:          "A model or simulation is an abstraction scoped to assumptions — never empirical proof of real-world validity or physical conservation without calibration."
			distinguishedFrom: ["lens:systems-cybernetics", "lens:physics-dynamics", "dom:waste-mfa", "dom:business-operations", "dom:software-sdlc"]
			embedsDimensions: ["dim:time", "dim:space", "dim:scale", "dim:confidence", "dim:observer"]
			pairedVisualChannels: ["colour", "posture", "count", "ink", "motion"]
			pairedNotations: ["mod:bpmn-2", "mod:ocel-2", "mod:stan", "mod:openlca", "mod:pysd", "mod:simpy"]
		}
	}

	// 3. Application Domains (WHERE lenses are applied)
	domains: [string]: #ApplicationDomain
	domains: {
		"dom:waste-mfa": {
			kind:               "domain"
			label:              "Waste & Material Flows (MFA / Circularity)"
			summary:            "As-is municipal waste, informal custody, holding stocks, waterway leakage, ONORM S 2096/STAN, WFD/SFD, WaCT/WABI, ISO 59000."
			rationaleStatus:    "verified"
			inclusionBasis:     "domain_standard"
			rationale:          "Origin empirical domain proving reality-first modeling, confidence honesty, and waterway quarantine."
			nonClaims:          "Domain-specific waste concepts never leak into HAHA's domain-free src/core IR."
			distinguishedFrom: ["lens:systems-cybernetics", "ctx:anavaratha"]
			appliesLenses: ["lens:systems-cybernetics", "lens:decision-sciences", "lens:knowledge-ontology-logic", "lens:design-accessibility"]
			embedsDimensions: ["dim:time", "dim:space", "dim:confidence", "dim:observer"]
		}
		"dom:education": {
			kind:               "domain"
			label:              "Education & Learning Systems"
			summary:            "Concept maps, curriculum prerequisite DAGs, Bloom/SOLO depth, school/zone geography (lk-edu-geo), cross-domain transfer."
			rationaleStatus:    "verified"
			inclusionBasis:     "domain_standard"
			rationale:          "Real-world social application domain where Systems, Ontology, Decision Sciences, Design, and Space x Time meet."
			nonClaims:          "Cross-domain borrowings (e.g. EM -> education) are analogy/functor mappings unless an inverse isomorphism is proved."
			distinguishedFrom: ["lens:knowledge-ontology-logic"]
			appliesLenses: ["lens:systems-cybernetics", "lens:knowledge-ontology-logic", "lens:decision-sciences", "lens:design-accessibility"]
			embedsDimensions: ["dim:time", "dim:space", "dim:scale"]
		}
		"dom:software-sdlc": {
			kind:               "domain"
			label:              "Software Engineering & SDLC"
			summary:            "Code topology, C4/LikeC4, OpenAPI, dependency/DSM blast radius, architecture drift, IDP, Placid, rn-terrain."
			rationaleStatus:    "verified"
			inclusionBasis:     "active_dep"
			rationale:          "Primary active engineering domain for haha-workbench, placid, and rn-terrain."
			nonClaims:          "Does not replace compilers, Git, or test runners."
			distinguishedFrom: ["wb:idp", "wb:placid"]
			appliesLenses: ["lens:systems-cybernetics", "lens:knowledge-ontology-logic"]
			embedsDimensions: ["dim:time", "dim:scale", "dim:observer"]
		}
		"dom:business-operations": {
			kind:               "domain"
			label:              "Business & Operations"
			summary:            "Operational processes, SOPs, Lean VSM, BPMN 2.0, DMN decision tables, EA repositories, OCEL 2.0 event logs."
			rationaleStatus:    "verified"
			inclusionBasis:     "domain_standard"
			rationale:          "Corporate domain requiring coexistence with Excel (.xlsx), Visio, PowerPoint, Miro, and Creately."
			nonClaims:          "Single-case BPMN does not accurately model many-to-many physical flows (use OCEL 2.0)."
			appliesLenses: ["lens:systems-cybernetics", "lens:decision-sciences"]
			embedsDimensions: ["dim:time", "dim:observer", "dim:confidence"]
		}
	}

	// 4. Multi-Domain Research Contexts
	contexts: [string]: #ResearchContext
	contexts: {
		"ctx:anavaratha": {
			kind:               "research_context"
			label:              "Anavaratha (Syntropy-Primary Research)"
			summary:            "Intuitui-Labs research program examining capability, materials, institutions, people, and ecosystems under Sri Lankan ground."
			rationaleStatus:    "verified"
			inclusionBasis:     "sibling_repo"
			rationale:          "Multi-domain grounded context spanning several application domains through a syntropy-primary systems lens."
			nonClaims:          "Neither synonymous with general Systems Theory nor with Waste/MFA alone."
			distinguishedFrom: ["lens:systems-cybernetics", "dom:waste-mfa"]
			spansDomains: ["dom:waste-mfa", "dom:education", "dom:business-operations"]
			appliesLenses: ["lens:systems-cybernetics", "lens:decision-sciences"]
			embedsDimensions: ["dim:time", "dim:space", "dim:observer", "dim:confidence"]
		}
	}

	// 5. Workbench Projections (HAHA Shell Modes)
	workbenches: [string]: #WorkbenchProjection
	workbenches: {
		"wb:canvas": {
			kind:               "workbench"
			workbenchId:        "canvas"
			defaultView:        "graph"
			label:              "Canvas"
			summary:            "General H<->A visual steering loop: pin-locked graphs, freehand draw, Mermaid/.canvas, nudges, receipts."
			rationaleStatus:    "verified"
			inclusionBasis:     "active_dep"
			rationale:          "Primary spatial projection for GraphPayload artifacts with <300-node DOM guardrails."
			nonClaims:          "Not a Miro multiplayer workshop clone or pixel design studio."
			distinguishedFrom: ["whiteboard-only pixels (no semantic IR)"]
			embedsDimensions: ["dim:time", "dim:space", "dim:observer"]
			implementedBy: ["src/core/workbenches.ts", "src/web/GraphView.tsx", "src/web/DrawView.tsx"]
		}
		"wb:math": {
			kind:               "workbench"
			workbenchId:        "math"
			defaultView:        "matrix"
			label:              "Math & Sets"
			summary:            "Runnable csQCA truth tables, Boolean minimization, matrices, and live RK4 Kuramoto sims."
			rationaleStatus:    "verified"
			inclusionBasis:     "active_dep"
			rationale:          "Covers quantitative, set-theoretic, and dynamical reasoning without DOM graph bloat."
			nonClaims:          "Not a symbolic CAS suite (SymPy/Mathematica) or heavy Python solver."
			distinguishedFrom: ["general spreadsheet suites"]
			embedsDimensions: ["dim:time", "dim:space"]
			implementedBy: ["src/core/workbenches.ts", "src/cartridges/qca-sets/qca.ts", "src/cartridges/oscillators/kuramoto.ts"]
		}
		"wb:ontology": {
			kind:               "workbench"
			workbenchId:        "ontology"
			defaultView:        "graph"
			label:              "Ontology"
			summary:            "Hierarchical encapsulated DAG projection for YAML/schema/pack visualizations."
			rationaleStatus:    "verified"
			inclusionBasis:     "active_dep"
			rationale:          "Renders nested hierarchies, variable level sizes, and directed asymmetric edges."
			nonClaims:          "Visualizing YAML is NOT formal ontology/OWL reasoning or CUE constraint checking."
			distinguishedFrom: ["formal OWL/SHACL/CUE verifiers"]
			embedsDimensions: ["dim:time", "dim:scale"]
			implementedBy: ["src/core/workbenches.ts", "src/adapters/codecs/YamlOntologyCodec.ts", "src/cartridges/ontology-dag/index.ts"]
		}
		"wb:idp": {
			kind:               "workbench"
			workbenchId:        "idp"
			defaultView:        "idp"
			label:              "IDP (Internal Developer Platform)"
			summary:            "Self-service developer platform: repo scanner, catalogs, dependency vitality, drift/CI checks, docs."
			rationaleStatus:    "verified"
			inclusionBasis:     "active_dep"
			rationale:          "Uses canonical industry acronym Internal Developer Platform (Portal is one UI surface inside it)."
			nonClaims:          "Read-only developer portal UI is just one view inside an IDP, not the entire platform."
			distinguishedFrom: ["read-only Developer Portal UI"]
			embedsDimensions: ["dim:time", "dim:observer"]
			implementedBy: ["src/core/workbenches.ts", "src/cartridges/idp-portal/index.ts", "src/idp/scanRepo.ts"]
		}
		"wb:placid": {
			kind:               "workbench"
			workbenchId:        "placid"
			defaultView:        "matrix"
			label:              "Placid (SDLC)"
			summary:            "Large-graph code topology, directory-depth rollup, 1-3 hop blast radius, and DSM matrix."
			rationaleStatus:    "verified"
			inclusionBasis:     "active_dep"
			rationale:          "Continues Placid properly layer-by-layer (meta separated from doing) over HAHA's shared substrate."
			nonClaims:          "Not yet the full multi-perspective SDLC assembly line from the separate placid repo."
			distinguishedFrom: ["wb:idp"]
			embedsDimensions: ["dim:time", "dim:scale"]
			implementedBy: ["src/core/workbenches.ts", "src/cartridges/placid-sdlc/index.ts"]
		}
	}

	// 6. Verified Starter Entries (explicit runtime/surface/license/rationale)
	entries: [string]: #ArtifactEntry
	entries: {
		"ent:cue": {
			kind:            "entry"
			label:           "CUE (v0.18.1)"
			summary:         "Unified configuration, closed-world schema, conditional constraints, and deterministic JSON export."
			level:           "L2"
			status:          "built"
			role:            "validation"
			runtimeDeps: ["language-agnostic"]
			surfaces: ["cli", "file-format"]
			license:         "Apache-2.0"
			rationaleStatus: "verified"
			inclusionBasis:  "active_dep"
			rationale:       "Replaces invalid LinkML-subset YAML with real closed-world constraint evaluation (evalv3) and JSON export."
			nonClaims:       "Does not provide open-world OWL subsumption inference or temporal model checking."
			distinguishedFrom: ["LinkML (data schema generator)", "OWL (open-world ontology)"]
			implementedBy: ["ontology/atlas.cue"]
		}
		"ent:archunit": {
			kind:            "entry"
			label:           "archunit / ArchUnitTS (2.6.0)"
			summary:         "Vitest-native TypeScript architecture rules using real TS compiler API; fails empty selectors by default."
			level:           "L2"
			status:          "built"
			role:            "dev-support"
			runtimeDeps: ["ts-node"]
			surfaces: ["library", "ci-gate"]
			license:         "MIT"
			rationaleStatus: "verified"
			inclusionBasis:  "active_dep"
			rationale:       "Dual-port L4 candidate verified to cut agent-introduced boundary violations from 6.3% to 0% in Dec 2026 study."
			nonClaims:       "Does not verify runtime behavior or dynamic imports."
			distinguishedFrom: ["stale ts-arch 5.4.1 (TS 3.9)"]
			implementedBy: ["tests/arch/ArchUnitTSAdapter.ts"]
			verifiedBy: ["tests/arch/arch.dual.test.ts"]
		}
		"ent:dependency-cruiser": {
			kind:            "entry"
			label:           "dependency-cruiser (18.9.1)"
			summary:         "Standalone CLI/library validating JS/TS dependency rules, cycles, and exporting DOT/JSON graphs."
			level:           "L2"
			status:          "built"
			role:            "dev-support"
			runtimeDeps: ["ts-node"]
			surfaces: ["cli", "library", "ci-gate"]
			license:         "MIT"
			rationaleStatus: "verified"
			inclusionBasis:  "active_dep"
			rationale:       "Independent dual-port partner to archunit behind IArchRulePort so no single checker grades its own assumptions."
			nonClaims:       "Does not inspect function-body patterns or world semantics."
			distinguishedFrom: ["archunit (test-runner API)"]
			implementedBy: ["tests/arch/DependencyCruiserAdapter.ts"]
			verifiedBy: ["tests/arch/arch.dual.test.ts"]
		}
		"ent:elkjs": {
			kind:            "entry"
			label:           "elkjs (0.12.2)"
			summary:         "Compound port-aware hierarchical graph auto-layout engine."
			level:           "L2"
			status:          "built"
			role:            "adapter"
			runtimeDeps: ["ts-browser", "ts-node"]
			surfaces: ["library"]
			license:         "EPL-2.0"
			rationaleStatus: "verified"
			inclusionBasis:  "active_dep"
			rationale:       "Separates graph topology from computed X/Y geometry while honoring manual parent-relative node pins."
			nonClaims:       "Provides layout coordinates only — zero domain semantics."
			distinguishedFrom: ["paid D2 TALA layout token"]
			implementedBy: ["src/adapters/layout/ElkLayoutAdapter.ts"]
			verifiedBy: ["tests/haha.test.ts"]
		}
		"ent:haha-mcp": {
			kind:            "entry"
			label:           "haha-mcp Server"
			summary:         "Stdio MCP server exposing atomic patch, validate, diff, and nudge tools."
			level:           "L2"
			status:          "built"
			role:            "adapter"
			runtimeDeps: ["ts-node"]
			surfaces: ["mcp", "cli"]
			license:         "MIT"
			rationaleStatus: "verified"
			inclusionBasis:  "active_dep"
			rationale:       "Gives AI agents deterministic, verifiable mutations with hash receipts instead of brittle full-file rewrites."
			nonClaims:       "MCP is Agent<->Tools/Data — not ACP (editor) or A2A (agent-to-agent)."
			distinguishedFrom: ["ACP", "A2A"]
			implementedBy: ["src/mcp/index.ts", "src/cli/index.ts"]
		}
		"ent:functor-vs-iso": {
			kind:            "entry"
			label:           "Functor vs. Isomorphism Ladder"
			summary:         "Analogy -> Structural Mapping -> Homomorphism -> Functor -> Adjunction -> Natural Transformation -> Isomorphism."
			level:           "L1"
			status:          "reference"
			role:            "reference-only"
			runtimeDeps: ["language-agnostic"]
			surfaces: ["spec-only"]
			rationaleStatus: "verified"
			inclusionBasis:  "strength_neighbor"
			rationale:       "Prevents overclaiming strict isomorphism during cross-domain mapping (e.g., EM -> education)."
			nonClaims:       "Naming a rung does not prove validity — it clarifies the exact claim strength to test."
			distinguishedFrom: ["claiming isomorphism without an explicit inverse"]
		}
		"ent:quint": {
			kind:            "entry"
			label:           "Quint"
			summary:         "Executable TLA+-fragment specification language with npm CLI, simulator, Apalache/TLC, MBT, and agent skills."
			level:           "L3"
			status:          "reference"
			role:            "validation"
			runtimeDeps: ["ts-node", "jvm"]
			surfaces: ["cli", "spec-only"]
			license:         "Apache-2.0"
			rationaleStatus: "verified"
			inclusionBasis:  "domain_standard"
			rationale:       "Strongest mature DX pick if HAHA later needs exhaustive temporal/transition verification."
			nonClaims:       "Spec is separate from TS code (bridged via Quint Connect MBT)."
			distinguishedFrom: ["TLA-ts (2-week-old preview)", "Alloy 6 (static relational SAT)"]
		}
		"ent:tla-ts": {
			kind:            "entry"
			label:           "TLA-ts (Dec 2026 preview)"
			summary:         "Transpiles TypeScript/JS directly into TLA+ for formal verification."
			level:           "L3"
			status:          "reference"
			role:            "validation"
			runtimeDeps: ["ts-node", "jvm"]
			surfaces: ["cli"]
			rationaleStatus: "unverified_seed"
			rationale:       "Promising TS-direct model checking announced Dec 2026; license and claimed bug counts await independent verification."
			nonClaims:       "Too immature (~2 weeks old) to anchor load-bearing workflows yet."
			distinguishedFrom: ["Quint (more mature, agent skills + MBT)"]
		}
		"ent:alloy6": {
			kind:            "entry"
			label:           "Alloy 6 (6.2.0)"
			summary:         "Relational/set logic + SAT solver with temporal operators added in v6."
			level:           "L3"
			status:          "reference"
			role:            "validation"
			runtimeDeps: ["jvm"]
			surfaces: ["gui", "spec-only"]
			license:         "MIT"
			rationaleStatus: "verified"
			inclusionBasis:  "domain_standard"
			rationale:       "Best-in-class SAT counterexample finder for static relational/disjointness axioms."
			nonClaims:       "Weak headless CLI DX compared to CUE/Quint."
			distinguishedFrom: ["CUE (closed config/data validation)"]
		}
		"ent:scipy-reconcile": {
			kind:            "entry"
			label:           "scipy / STAN Reconciliation Sidecar"
			summary:         "Python weighted least-squares MFA reconciliation and error propagation."
			level:           "L3"
			status:          "reference"
			role:            "sidecar"
			runtimeDeps: ["python"]
			surfaces: ["cli", "api"]
			rationaleStatus: "verified"
			inclusionBasis:  "domain_standard"
			rationale:       "Keeps heavy numerical reconciliation outside the zero-dep browser TS kernel."
			nonClaims:       "Not bundled in haha-workbench runtime dependencies."
		}
		"ent:pm4py": {
			kind:            "entry"
			label:           "pm4py (OCEL 2.0)"
			summary:         "Python process-mining library supporting OCEL 2.0 object-centric logs."
			level:           "L3"
			status:          "reference"
			role:            "sidecar"
			runtimeDeps: ["python"]
			surfaces: ["library", "cli"]
			license:         "AGPL-3.0"
			rationaleStatus: "verified"
			inclusionBasis:  "anti_pattern_warning"
			rationale:       "Needed for OCEL 2.0 discovery while keeping AGPL-3.0 network copyleft isolated in a sidecar."
			nonClaims:       "Must not be embedded directly in closed-source SaaS without legal review."
		}
		"ent:inkboard": {
			kind:            "entry"
			label:           "Inkboard (Rust + MCP)"
			summary:         "Offline Rust egui canvas with draw.io/Excalidraw/JSON Canvas interop and inkboard-mcp."
			level:           "L0"
			status:          "reference"
			role:            "reference-only"
			runtimeDeps: ["rust"]
			surfaces: ["gui", "mcp"]
			license:         "MIT OR Apache-2.0"
			rationaleStatus: "verified"
			inclusionBasis:  "reference_benchmark"
			rationale:       "Source of 4 high-leverage MCP UX patterns (batch undo, selection awareness, delta tracking, file reload)."
			nonClaims:       "Shape-first (not semantic schema IR); v0.2-rc manually tested on Windows only."
		}
		"ent:bondgraphs-jl": {
			kind:            "entry"
			label:           "BondGraphs.jl"
			summary:         "MIT Julia library for symbolic/numerical Paynter-Karnopp bond graph modeling."
			level:           "L3"
			status:          "reference"
			role:            "sidecar"
			runtimeDeps: ["julia"]
			surfaces: ["library"]
			license:         "MIT"
			rationaleStatus: "verified"
			inclusionBasis:  "domain_standard"
			rationale:       "Clean MIT solver sidecar for a future bond-graph canvas cartridge."
			nonClaims:       "Not required to sketch bond graph topology in browser TS."
		}
		"ent:duckdb-wasm": {
			kind:            "entry"
			label:           "DuckDB-Wasm"
			summary:         "MIT in-browser columnar & spatial SQL engine for zero-backend bitemporal queries."
			level:           "L3"
			status:          "reference"
			role:            "adapter"
			runtimeDeps: ["wasm", "ts-browser"]
			surfaces: ["library"]
			license:         "MIT"
			rationaleStatus: "verified"
			inclusionBasis:  "domain_standard"
			rationale:       "Enables valid_time x recorded_time x spatial SQL in a static browser tab at $0 hosting."
			nonClaims:       "Deferred until a live bitemporal geospatial workflow pulls for it."
		}
		"ent:xlsx-csv": {
			kind:            "entry"
			label:           "Excel / CSV (.xlsx · .csv)"
			summary:         "Ubiquitous corporate and municipal tabular interchange format."
			level:           "L1"
			status:          "partial"
			role:            "adapter"
			runtimeDeps: ["language-agnostic"]
			surfaces: ["file-format"]
			rationaleStatus: "verified"
			inclusionBasis:  "interop_format"
			rationale:       "Primary handoff format in Sri Lankan & global corporate/municipal workflows (WFD workbooks, rubrics)."
			nonClaims:       "TablePayload JSON exists today; direct .xlsx export codec is not built yet."
			distinguishedFrom: ["proprietary SaaS DB lock-in"]
		}
		"ent:a11y-gate": {
			kind:            "entry"
			label:           "a11y-gate (Intuitui-Labs)"
			summary:         "Mathematical accessibility CI gate (APCA contrast, CVD simulation, spatial harmony)."
			level:           "L3"
			status:          "reference"
			role:            "dev-support"
			runtimeDeps: ["ts-node"]
			surfaces: ["ci-gate", "cli"]
			rationaleStatus: "verified"
			inclusionBasis:  "sibling_repo"
			rationale:       "IDP/dev-support CI gate ensuring skins survive CVD and grayscale photocopying."
			nonClaims:       "Independent repo — consumed via CI/JSON contract, not pasted into core."
		}
		"ent:openeval": {
			kind:            "entry"
			label:           "openeval (Intuitui-Labs)"
			summary:         "Transparent participatory evaluation, trade-off analysis, and recommendation framework."
			level:           "L2"
			status:          "reference"
			role:            "adapter"
			runtimeDeps: ["ts-browser", "ts-node"]
			surfaces: ["library", "gui"]
			rationaleStatus: "verified"
			inclusionBasis:  "sibling_repo"
			rationale:       "Concrete Decision Sciences sibling repo sharing TablePayload/matrix concepts with HAHA."
			nonClaims:       "Stays a separate repo unless mounted behind a thin adapter."
		}
	}

	runtimes: [string]: #RuntimeSpec
	runtimes: {
		"ts-browser":        { label: "TypeScript / Browser ESM", description: "Client-side zero-backend runtime." }
		"ts-node":           { label: "TypeScript / Node.js >=22", description: "CLI, MCP, tests, build & arch gates." }
		"python":            { label: "Python Sidecar", description: "Heavy analytics / reconciliation / ETL via JSON." }
		"rust":              { label: "Rust Native / Wasm", description: "High-speed native or RDF tooling." }
		"julia":             { label: "Julia Solver Sidecar", description: "Scientific / bond graph ODE solvers." }
		"wasm":              { label: "WebAssembly (Browser)", description: "Static zero-server analytical engines." }
		"jvm":               { label: "Java / JVM", description: "Formal model checkers (Alloy 6, TLA+/Apalache)." }
		"language-agnostic": { label: "Language-Agnostic Spec", description: "Pure standard, concept, or file format." }
	}

	constraints: [string]: #ConstraintSpec
	constraints: {
		"prec:pm4py-agpl":     { label: "AGPL-3.0 (pm4py)", description: "Isolate behind an optional sidecar worker." }
		"prec:xyflow-scale":   { label: "DOM Ceiling (~300–500 nodes)", description: "Route larger graphs to Matrix/DSM." }
		"prec:tldraw-license": { label: "tldraw 4.0+ License Key", description: "Source-available; prod requires paid key." }
		"prec:core-zero-dep":  { label: "Core Zero-Dep Purity", description: "src/core & src/ports carry zero external deps." }
	}

	rulings: [string]: #InvariantRuling
	rulings: {
		R1: { title: "Disjoint Ontological Kinds", statement: "Dimensions, Lenses, Domains, Contexts, Workbenches, and Entries live in disjoint typed maps.", verifiedBy: "ontology/atlas.cue" }
		R2: { title: "Built Requires Repo Path", statement: "status=built entries must declare non-empty implementedBy paths existing on disk.", verifiedBy: "ontology/atlas.cue + tests/ontology.completeness.test.ts" }
		R3: { title: "No Fake Certainty", statement: "rationaleStatus=verified requires rationale, inclusionBasis, and nonClaims.", verifiedBy: "ontology/atlas.cue" }
		R4: { title: "IDP = Internal Developer Platform", statement: "Use canonical Internal Developer Platform; Portal is one UI surface inside it.", verifiedBy: "ontology/atlas.cue + tests/ontology.completeness.test.ts" }
		R5: { title: "Time & Space Are Orthogonal Dimensions", statement: "Time (4 axes) and Space are CrossCuttingDimensions, never sibling domains.", verifiedBy: "ontology/atlas.cue" }
		R6: { title: "Core & Ports Zero-Dep Purity", statement: "src/core and src/ports import zero external runtime packages.", verifiedBy: "tests/purity.test.ts + tests/arch/arch.dual.test.ts" }
		R7: { title: "Dual-Port V1 Architecture Verification", statement: "Run both archunit and dependency-cruiser behind IArchRulePort and compare outputs.", verifiedBy: "tests/arch/arch.dual.test.ts" }
		R8: { title: "Universal Domain Indexing Cap (D1-D5)", statement: "Any exhaustive domain taxonomy stays <= 5 depths (D1..D5); orthogonal facets and release churn live on separate axes.", verifiedBy: "ontology/atlas.cue + docs/atlas/meta-verification-arena.md" }
		R9: { title: "Non-Partial Architectural Inventory", statement: "Every core module, port, cartridge, workbench, web view/component, and direct package dep/devDep must be declared in catalog.repoInventory; unregistered items fail loudly.", verifiedBy: "tests/ontology.completeness.test.ts" }
		R10: { title: "Universal Arena Onboarding Meta-Rule", statement: "Any finite, slowly moving arena extends ontology/meta/registry.cue: <= D5 poly-hierarchical DAG, practitioner metadata alignment, core/newcomers/archived pool split (existence != mature usability), G4 evidenceKind anti-hallucination gate, 3-way external reconciliation, and compiled projections.", verifiedBy: "ontology/meta/registry.cue + tests/ontology.registry.test.ts" }
		R11: { title: "Source Metaregistry & Coverage-Gap Accounting", statement: "External upstream catalogs/registries/competitions/standards bodies are modeled as first-class #AuthoritySource records (DCAT 3 / re3data / FAIRsharing / Bioregistry aligned) with recurring schedules, sourceModifiedAt vs lastPulledAt, governance/acceptance basis, pairwise diffs, explicit doesNotCover, and computed D2/D3 uncovered-gap matrix.", verifiedBy: "ontology/sources/sources.cue + tests/ontology.registry.test.ts" }
		R12: { title: "4-Function Epistemic Completeness & Belnap Conflict Gate", statement: "Separate What (ontology), Where (sources), How (pipeline: fetch vs discover), 4A Epistemic Reconciliation (mechanical field-level provenance + detected open conflicts auto-emitted on pipeline receipts with zero human typing), and 4B Pragmatic Sensemaking (sparse, decision-driven trade-off cards, reasoning traces, and human conflict resolutions — never scored as X/N catalog entries). No claim may be marked supported while an open conflict exists on the same (subjectId, field).", verifiedBy: "ontology/pipeline/pipeline.cue + ontology/sensemaking/sensemaking.cue + scripts/sensemaking/check-sensemaking.mjs + tests/sensemaking.test.ts" }
		R13: { title: "Provisional Foundations & Disjoint Primitives", statement: "Reusable cross-cutting foundations (order/lattice/bilattice/FCA, PROV-O lineage, relation algebra/mereology, BFO-lite entity kinds, ontogeny vs ontology, 5-layer semantic stack, Morris semiotics/Bertin rules, units/3 rate kinds, query-as-projection, argumentation, morphisms) live in ontology/foundations/ (reusing ontology/meta) and zero-dep src/foundations/ when implemented. Every entry stays provisional/unverified_seed until implemented, dogfooded, and primary-checked.", verifiedBy: "ontology/foundations/*.cue + tests/foundations.ontology.test.ts" }
	}

	terminologyDisambiguations: [string]: #TerminologyDisambiguation
	terminologyDisambiguations: {
		"term:indexing-depth": {
			canonicalTerm:  "IndexingDepth (D1–D5)"
			meaning:        "Universal maximum taxonomy depth (<= 5) for organizing any domain exhaustively."
			disjointFrom: ["VerificationTier (V0–V4+)", "ArchitectureLayer (L0–L3)", "EpistemicLevel (E0–E3)", "WorkLayer (M / I)"]
			forbiddenForms: ["5 levels of verification tools (when referring to D1–D5)"]
			rationale:      "Separates human/agent domain-indexing breadth control from software layering and verification rigor."
		}
		"term:verification-tier": {
			canonicalTerm:  "VerificationTier (V0–V4+)"
			meaning:        "What a verification/schema tool proves (ground code, static arch, closed-world CUE, OWL/traceability, bounded model checking, theorem proving)."
			disjointFrom: ["IndexingDepth (D1–D5)", "ArchitectureLayer (L0–L3)", "EpistemicLevel (E0–E3)", "WorkLayer (M / I)"]
			forbiddenForms: ["L0–L4 verification levels (use V0–V4+)"]
			rationale:      "Prevents collision with HAHA Workbench's L0–L3 ArchitectureLayer and the user's D1–D5 IndexingDepth."
		}
		"term:architecture-layer": {
			canonicalTerm:  "ArchitectureLayer (L0–L3)"
			meaning:        "HAHA Workbench's own software stack layers: L0 Core & Ports, L1 Workbenches, L2 Cartridges/Modules, L3 Capabilities."
			disjointFrom: ["IndexingDepth (D1–D5)", "VerificationTier (V0–V4+)", "EpistemicLevel (E0–E3)", "WorkLayer (M / I)"]
			forbiddenForms: []
			rationale:      "Matches buildHahaCapabilityGraph() and README.md."
		}
		"term:epistemic-level": {
			canonicalTerm:  "EpistemicLevel (E0–E3)"
			meaning:        "Progressive formalization rigor for reference atlas entries: E0 Intuition -> E1 Descriptive -> E2 Structural -> E3 Formal."
			disjointFrom: ["ArchitectureLayer (L0–L3)", "IndexingDepth (D1–D5)", "VerificationTier (V0–V4+)", "WorkLayer (M / I)"]
			forbiddenForms: ["L0–L3 Intuition..Formal (use E0–E3 to avoid colliding with ArchitectureLayer)"]
			rationale:      "Resolves the L0–L3 collision between src/core/atlas.ts and README.md / capabilityGraph.ts."
		}
		"term:work-layer": {
			canonicalTerm:  "WorkLayer (M / I)"
			meaning:        "Process separation between Meta/Ontology specification (Layer M) and Implementation/code (Layer I)."
			disjointFrom: ["IndexingDepth (D1–D5)", "VerificationTier (V0–V4+)", "ArchitectureLayer (L0–L3)", "EpistemicLevel (E0–E3)"]
			forbiddenForms: []
			rationale:      "Prevents running ontology design and code refactoring in the same hurried pass (Placid lesson)."
		}
		"term:idp": {
			canonicalTerm:  "IDP = Internal Developer Platform"
			meaning:        "Platform layer for repo topology, deps, docs, drift checks, and golden paths; a read-only Portal is one UI surface inside it."
			disjointFrom: ["read-only Developer Portal UI"]
			forbiddenForms: ["Internal Developer Portal", "IDP (Portal)"]
			rationale:      "Canonical industry acronym and explicit user ruling."
		}
		"term:arena-vs-domain": {
			canonicalTerm:  "ApplicationDomain vs DisciplineLens vs Arena"
			meaning:        "ApplicationDomain (dom:*, WHERE) names a real-world sector/topic; DisciplineLens (lens:*, HOW) names a reusable analytical/modeling frame applied across domains; Arena (arena:*, D1–D5 container) names a bounded CUE catalog file under ontology/arenas/."
			disjointFrom: ["CrossCuttingDimension", "ResearchContext", "WorkbenchProjection", "ExecutionRuntime"]
			forbiddenForms: ["Domain / Arena (as synonyms)", "sector as a D2 modeling family"]
			rationale:      "Prevents duplicating modeling/verification tools inside every application domain; canonical entries live once inside an Arena and link outward via appliesLenses[] and servesDomains[]."
		}
	}

	indexingSchema: [string]: #IndexingLevelSpec
	indexingSchema: {
		D1: { depth: "D1", name: "Domain / Arena", question: "What bounded topic or real-world arena are we mapping?", wasteExample: "Waste & Material Flow Analysis (MFA)", metaVerExample: "Meta-Verification & Ontology Tooling", overflowRule: "Create a sibling D1 entry instead of nesting unrelated domains." }
		D2: { depth: "D2", name: "Sub-discipline / Problem Family", question: "What distinct class of job or question lives inside D1?", wasteExample: "Circular Mass Balance & Reconciliation", metaVerExample: "Static Architecture & Import Boundaries", overflowRule: "Split broad families laterally at D2." }
		D3: { depth: "D3", name: "Standard / Paradigm / Method", question: "What formal frame, standard, or methodological school solves D2?", wasteExample: "ISO 14040 / STAN / ecoinvent MFA", metaVerExample: "Hexagonal Layer & Cycle Rules", overflowRule: "Represent cross-cutting properties (Time, Space, License) as orthogonal facets." }
		D4: { depth: "D4", name: "Tool / Format / Language / Spec", question: "What concrete OSS/commercial tool, DSL, or interchange format instantiates D3?", wasteExample: "olca-schema JSON-LD / scipy STAN", metaVerExample: "ArchUnitTS / dependency-cruiser / CUE", overflowRule: "Link competing D4 items with competes_with / complemented_by edges." }
		D5: { depth: "D5", name: "Variant / Surface / Binding / Version", question: "What operational binding, CLI/API/MCP surface, or version slice applies?", wasteExample: "Python sidecar vs JSON-LD export", metaVerExample: "archunit@2.6.0 Vitest API vs depcruise@18.9.1 CLI", overflowRule: "HARD CAP — never add D6+. Move release churn to recorded_time and properties to facets." }
	}

	repoInventory: #RepoInventory
	repoInventory: {
		coreModules: [
			"atlas",
			"atlasGraph",
			"bundle",
			"capabilityGraph",
			"diff",
			"directedTemporalGraph",
			"directedTemporalHypergraph",
			"envelope",
			"extensions",
			"interactionDynamics",
			"nudges",
			"patch",
			"payloads",
			"portRegistry",
			"registry",
			"serialize",
			"simulationSpec",
			"skinScene",
			"temporalScale",
			"timeline",
			"visualCraft",
			"visualSkin",
			"workbenches",
		]
		ports: [
			"IAgentBridgePort",
			"IArchRulePort",
			"ICanvasViewPort",
			"ICodecPort",
			"IExtensionHostPort",
			"ILayoutPort",
			"INudgePinPort",
			"IPortalDataPort",
			"IRuntimePort",
			"ISchemaValidator",
			"ISidePanelPort",
			"ISimulationTracePort",
			"IStateCatalogPort",
			"IStoragePort",
			"ITokenBridgePort",
			"IUiCapturePort",
			"IUiCriticPort",
			"IUiPinStorePort",
			"IWorkbenchProfilePort",
		]
		cartridges: [
			"cybernetics-frame",
			"generic",
			"idp-portal",
			"ontology-dag",
			"oscillators",
			"placid-sdlc",
			"qca-sets",
			"stock-flow",
		]
		workbenchIds: [
			"canvas",
			"math",
			"ontology",
			"idp",
			"placid",
		]
		webViews: [
			"AtlasExplorerView",
			"DrawView",
			"FieldSimView",
			"GraphView",
			"IdpPortalView",
			"MatrixTableView",
			"OssLicensesView",
			"PlacidLatticeView",
			"SettingsView",
			"SimulationTraceView",
			"SkinnedModelView",
		]
		webComponents: [
			"AccessibilityControls",
			"AtlasBrowser",
			"ArchWorkbench",
			"BaWorkbench",
			"DocsPanel",
			"Icons",
			"PmWorkbench",
			"QaWorkbench",
			"JsonTreeView",
			"MenuDrawer",
			"RoleCyclePanel",
			"SearchPalette",
			"SidePanelHost",
			"StageRouter",
			"TopBar",
			"TrayPanel",
			"ui",
		]
		adapters: [
			"agent/AgUiBridgeAdapter",
			"codecs/CsvCodec",
			"codecs/HahaJsonCodec",
			"codecs/JsonCanvasCodec",
			"codecs/MermaidCodec",
			"codecs/PlacidImportCodec",
			"codecs/TableJsonCodec",
			"codecs/YamlOntologyCodec",
			"extensions/BuiltinManifests",
			"extensions/ConfigAdapters",
			"extensions/RemoteHttpProbeLoader",
			"layout/ElkLayoutAdapter",
			"layout/ManualPinnedLayoutAdapter",
			"portal/AuditPinPortAdapter",
			"portal/PortalDataAdapter",
			"portal/SidePanelPortAdapter",
			"schema/PureSchemaAdapter",
			"schema/StandardSchemaAdapter",
			"simulation/MesaSidecarAdapter",
			"simulation/TsInteractionTraceAdapter",
			"storage/FsGitStorageAdapter",
			"storage/LocalStorageAdapter",
			"storage/MemoryStorageAdapter",
			"workbenches/FsProfileAdapter",
			"workbenches/ProfileAdapters",
		]
		exportModules: [
			"htmlExport",
		]
		cliEntrypoints: [
			"index",
		]
		mcpEntrypoints: [
			"index",
		]
		arenas: [
			"modeling-systems/modeling-systems.cue",
			"verification-tools.cue",
		]
		ontologyShapes: [
			"haha.shapes.ttl",
		]
		scripts: [
			"build-atlas-projections.mjs",
			"build-classroom-scene.py",
			"check-adoption-parity.mjs",
			"check-visual-labels.mjs",
			"data/fetch-education-datasets.mjs",
			"generate-oss-inventory.mjs",
			"inspect-source-doc.mjs",
			"pipeline/adapters/crates-io.mjs",
			"pipeline/adapters/fm-tools.mjs",
			"pipeline/adapters/github.mjs",
			"pipeline/adapters/npm.mjs",
			"pipeline/adapters/pypi.mjs",
			"pipeline/adapters/spdx.mjs",
			"pipeline/check-hygiene.mjs",
			"pipeline/contract.mjs",
			"pipeline/run.mjs",
			"reconcile-fm-tools.mjs",
			"sensemaking/check-sensemaking.mjs",
			"sim/mesa_classroom_sidecar.py",
			"snapshot-visuals.py",
			"ui-workbench/adapters/alt-browsers.adapter.mjs",
			"ui-workbench/adapters/browser-launch.mjs",
			"ui-workbench/adapters/chrome-headless.adapter.mjs",
			"ui-workbench/adapters/playwright.adapter.mjs",
			"ui-workbench/add-catalog.mjs",
			"ui-workbench/canvas/branch-pool.mjs",
			"ui-workbench/canvas/canvas-store.mjs",
			"ui-workbench/catalog/extract-props.mjs",
			"ui-workbench/catalog/generate-fixtures.mjs",
			"ui-workbench/ci-check.mjs",
			"ui-workbench/core/capture-port.mjs",
			"ui-workbench/core/safe-io.mjs",
			"ui-workbench/critics/axe.critic.mjs",
			"ui-workbench/critics/runner.mjs",
			"ui-workbench/drivers.mjs",
			"ui-workbench/flows/trace-crawler.mjs",
			"ui-workbench/pins/pin-store.mjs",
			"ui-workbench/scan-repo.mjs",
			"ui-workbench/serve.mjs",
			"ui-workbench/test-e2e.mjs",
			"ui-workbench/tokens/design-md.mjs",
			"ui-workbench/tokens/style-dictionary.adapter.mjs",
			"verify-ontology-shacl.py",
		]
		runtimeDeps: [
			"@excalidraw/excalidraw",
			"@modelcontextprotocol/server",
			"@xyflow/react",
			"elkjs",
			"react",
			"react-dom",
			"yaml",
			"zod",
		]
		devDeps: [
			"@axe-core/playwright",
			"@types/node",
			"@types/react",
			"@types/react-dom",
			"@vitejs/plugin-react",
			"archunit",
			"dependency-cruiser",
			"playwright",
			"style-dictionary",
			"tsx",
			"typescript",
			"vite",
			"vitest",
		]
		forbiddenPhrases: [
			"Internal Developer Portal",
			"IDP (Portal)",
		]
	}

	edges: [...#TypedEdge]
	edges: [
		{ from: "dom:waste-mfa", to: "lens:systems-cybernetics", type: "applies_lens" },
		{ from: "dom:waste-mfa", to: "lens:decision-sciences", type: "applies_lens" },
		{ from: "dom:education", to: "lens:systems-cybernetics", type: "applies_lens" },
		{ from: "dom:education", to: "lens:knowledge-ontology-logic", type: "applies_lens" },
		{ from: "ctx:anavaratha", to: "dom:waste-mfa", type: "spans_domains" },
		{ from: "ctx:anavaratha", to: "dom:education", type: "spans_domains" },
		{ from: "ctx:anavaratha", to: "dom:business-operations", type: "spans_domains" },
		{ from: "lens:systems-cybernetics", to: "dom:waste-mfa", type: "distinguished_from" },
		{ from: "ctx:anavaratha", to: "lens:systems-cybernetics", type: "distinguished_from" },
		{ from: "dim:time", to: "dim:space", type: "distinguished_from" },
		{ from: "ent:pm4py", to: "prec:pm4py-agpl", type: "constrained_by" },
		{ from: "wb:canvas", to: "prec:xyflow-scale", type: "constrained_by" },
		{ from: "ent:archunit", to: "ent:dependency-cruiser", type: "complemented_by" },
		{ from: "ent:a11y-gate", to: "wb:idp", type: "implements_dev_support" },
		{ from: "ent:scipy-reconcile", to: "dom:waste-mfa", type: "serves_domain" },
		{ from: "ent:openeval", to: "lens:decision-sciences", type: "applies_lens" },
	]
}
