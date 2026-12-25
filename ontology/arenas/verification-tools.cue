// HAHA Workbench — Arena #1: Ontology, Schema, Formal Reasoning & Meta-Verification Tools
// Extends the universal base meta-schema (ontology/meta/registry.cue) with FM-Tools-aligned fields.
//
// Disjoint axes:
//   - IndexingDepth (D1–D5)       -> taxonomy placement (hard cap D5)
//   - VerificationTier (V0–V4+)   -> what the tool proves
//   - Pool (core|newcomers|archived) vs. Maturity vs. repoAdoption (HAHA-specific status)
//   - EvidenceKind                -> anti-hallucination gate G4 ("verified" forbids secondary_only/unverified_seed)

package verificationtools

import (
	"list"
	"intuituilabs.dev/haha-workbench/ontology/meta"
)

#VerificationTier: "V0" | "V1" | "V2" | "V3" | "V4" | "V4+"

#RepoAdoption:
	"adopted" |
	"dual_port" |
	"built" |
	"defer" |
	"watch" |
	"misfit" |
	"avoid" |
	"reference"

#CompetitionParticipation: {
	competition: string & !=""
	year:        int & >=2015
	track:       string & !=""
	label?:      string & !=""
}

#VerificationToolEntry: {
	meta.#RegistryEntryBase
	pool:                       meta.#Pool
	verificationTier:           #VerificationTier
	spdxLicense?:               string & !=""
	inputLanguages?:            [...string & !=""]
	techniques?:                [...string & !=""]
	surfaces:                   [string & !="", ...string & !=""]
	runtimes:                   [string & !="", ...string & !=""]
	repoAdoption:               #RepoAdoption
	competitionParticipations?: [...#CompetitionParticipation]

	// Ensure software entries in the mature core pool declare an SPDX license identifier
	if pool == "core" && !list.Contains(surfaces, "spec-only") {
		spdxLicense: string & !=""
	}
}

arena: {
	schemaVersion: "0.1.0"
	d1Id:          "arena:meta-verification"
	d1Name:        "Ontology, Schema, Formal Reasoning & Meta-Verification"
	recordedAt:    "2026-12-22"

	d2Families: [string]: meta.#D2Family
	d2Families: {
		"D2.1": { id: "D2.1", name: "Semantic Web & Upper/Domain Ontologies", summary: "Open-world reasoning, RDF/OWL/SHACL, upper ontologies, Linked Data, triple stores." }
		"D2.2": { id: "D2.2", name: "Closed-World Typed Config, Contracts & Data Schemas", summary: "Unified types+constraints, JSON/wire schemas, TS runtime validators, API/event IDLs." }
		"D2.3": { id: "D2.3", name: "Static Architecture, Boundary, Coupling & Structural Lint", summary: "Import/layer boundaries, dead-code hygiene, AST pattern rules, architecture-as-code." }
		"D2.4": { id: "D2.4", name: "Requirements, MBSE Metamodels, Traceability & Policy-as-Code", summary: "SysML v2/KerML, Git traceability, ADRs, Rego/Cedar policy engines." }
		"D2.5": { id: "D2.5", name: "Logic Programming, Knowledge Graphs & Rule Engines", summary: "Datalog, Answer Set Programming, Prolog, DMN decision tables, crisp-set QCA." }
		"D2.6": { id: "D2.6", name: "Bounded Model Checking, Relational SAT & SMT Solvers", summary: "TLA+/Quint state machines, Alloy relational SAT, SMT/SAT solvers, C/Java model checkers." }
		"D2.7": { id: "D2.7", name: "Interactive Theorem Proving & Verification-Aware Languages", summary: "Proof assistants (Lean 4, Rocq, AnTT, Agda, Isabelle) and contract-verified languages (Rattle, Dafny, Verus)." }
		"D2.8": { id: "D2.8", name: "Runtime Contracts, Property-Based, Fuzz & Model-Based Testing", summary: "Unit/integration/contract gates, property-based testing, API fuzzing, model-based testing." }
	}

	// Poly-hierarchical DAG paradigms (a paradigm may relate to >1 D2 family, ACM CCS 2012 style)
	d3Paradigms: [string]: meta.#D3Paradigm
	d3Paradigms: {
		"p:upper-ontology":         { id: "p:upper-ontology", name: "Upper / Foundational Ontologies", d2Families: ["D2.1"], summary: "Domain-independent ontological distinctions (e.g., BFO, DOLCE)." }
		"p:open-world-kg":          { id: "p:open-world-kg", name: "Open-World Graph & Vocabularies", d2Families: ["D2.1"], summary: "RDF, RDFS, OWL 2, SPARQL, SKOS, JSON-LD, YAML-LD." }
		"p:graph-constraints":      { id: "p:graph-constraints", name: "Graph Constraint Validation", d2Families: ["D2.1", "D2.2"], summary: "SHACL shapes validating RDF graphs." }
		"p:schema-to-owl":          { id: "p:schema-to-owl", name: "Data-Schema-to-OWL Bridge", d2Families: ["D2.1", "D2.2"], summary: "Schema compilers emitting JSON Schema, Python dataclasses, and OWL." }
		"p:ontology-stores":        { id: "p:ontology-stores", name: "Ontology Authoring, Stores & LSP", d2Families: ["D2.1"], summary: "Triple stores, ontology IDEs, CLI pipelines, and language servers." }
		"p:unified-config":         { id: "p:unified-config", name: "Unified Types + Values + Constraints", d2Families: ["D2.2"], summary: "Closed-world constraint/config languages (CUE, Pkl, Nickel, Dhall, Jsonnet)." }
		"p:wire-schema":            { id: "p:wire-schema", name: "JSON, Binary & API/Event Contract IDLs", d2Families: ["D2.2"], summary: "JSON Schema, TypeSpec, OpenAPI, AsyncAPI, GraphQL, Protobuf, Avro." }
		"p:ts-runtime-schema":      { id: "p:ts-runtime-schema", name: "TS Runtime Schema Contract", d2Families: ["D2.2", "D2.8"], summary: "Standard Schema v1 interface and runtime validator adapters." }
		"p:arch-boundaries":        { id: "p:arch-boundaries", name: "TS Import & Layer Boundaries", d2Families: ["D2.3"], summary: "Static module/cycle/hexagonal-layer checks." }
		"p:repo-hygiene":           { id: "p:repo-hygiene", name: "Dead Code, Lint & Repo Hygiene", d2Families: ["D2.3"], summary: "Unused exports/files, fast formatters, and linters." }
		"p:ast-security-lint":      { id: "p:ast-security-lint", name: "Structural AST Search & Security Lint", d2Families: ["D2.3", "D2.5"], summary: "Pattern/AST/Datalog-backed static rules." }
		"p:arch-as-code":           { id: "p:arch-as-code", name: "Architecture-as-Code Diagrams", d2Families: ["D2.3"], summary: "DSL-driven C4/component architecture models." }
		"p:mbse-metamodels":        { id: "p:mbse-metamodels", name: "Formal Systems Modeling (MBSE)", d2Families: ["D2.4"], summary: "SysML v2 / KerML textual and graphical systems models." }
		"p:req-traceability":       { id: "p:req-traceability", name: "Requirements Traceability & ADRs", d2Families: ["D2.4"], summary: "Git-native and regulated requirement/decision tracing." }
		"p:policy-as-code":         { id: "p:policy-as-code", name: "Policy-as-Code", d2Families: ["D2.4", "D2.5"], summary: "Declarative guardrail and authorization engines." }
		"p:datalog":                { id: "p:datalog", name: "Fact-Driven Datalog", d2Families: ["D2.5"], summary: "Bottom-up recursive relational query engines." }
		"p:asp":                    { id: "p:asp", name: "Answer Set Programming (ASP)", d2Families: ["D2.5"], summary: "Ground-and-solve declarative combinatorial problem solving." }
		"p:prolog":                 { id: "p:prolog", name: "Query-Driven Logic (Prolog)", d2Families: ["D2.5"], summary: "Tabled and ISO Prolog inference." }
		"p:decision-tables":        { id: "p:decision-tables", name: "Business Decision Tables & Rules", d2Families: ["D2.5"], summary: "OMG DMN / FEEL structured decision logic." }
		"p:boolean-qca":            { id: "p:boolean-qca", name: "Set-Theoretic / Boolean Config Analysis", d2Families: ["D2.5"], summary: "Crisp-set QCA and Quine-McCluskey minimization." }
		"p:state-machine-mc":       { id: "p:state-machine-mc", name: "Executable State-Machine Specs", d2Families: ["D2.6"], summary: "TLA+/Quint/TLA-ts temporal transition specifications." }
		"p:relational-sat":         { id: "p:relational-sat", name: "Relational / Structural SAT", d2Families: ["D2.6"], summary: "Alloy-style relational counterexample finding." }
		"p:smt-sat-solvers":        { id: "p:smt-sat-solvers", name: "SMT & SAT Solvers", d2Families: ["D2.6"], summary: "Automated decision procedures over SMT-LIB / DIMACS CNF." }
		"p:software-mc":            { id: "p:software-mc", name: "Automated Software Model Checking", d2Families: ["D2.6", "D2.8"], summary: "CEGAR/BMC/abstract-interpretation verifiers tracked by FM-Tools / SV-COMP." }
		"p:specialized-mc":         { id: "p:specialized-mc", name: "Specialized Concurrent / Timed Checkers", d2Families: ["D2.6"], summary: "Protocol, timed automata, actor, and probabilistic checkers." }
		"p:itp":                    { id: "p:itp", name: "Interactive Proof Assistants (ITP)", d2Families: ["D2.7"], summary: "Dependent-type and higher-order logic proof checkers." }
		"p:verified-lang":          { id: "p:verified-lang", name: "Verification-Aware Systems Languages", d2Families: ["D2.7"], summary: "Languages binding proofs/contracts to compilation." }
		"p:unit-contract-gates":    { id: "p:unit-contract-gates", name: "Unit, Integration & Contract Gates", d2Families: ["D2.8"], summary: "Fast deterministic test runners and M<->I completeness gates." }
		"p:pbt":                    { id: "p:pbt", name: "Property-Based Testing (PBT)", d2Families: ["D2.8"], summary: "Generator + shrinking round-trip/invariant testing." }
		"p:mbt-api-fuzz":           { id: "p:mbt-api-fuzz", name: "Model-Based & API Fuzzing", d2Families: ["D2.8", "D2.6"], summary: "Spec-to-code MBT, OpenAPI fuzzing, and consumer contracts." }
	}

	tools: [string]: #VerificationToolEntry
	tools: {
		// ── D2.1 Semantic Web & Upper/Domain Ontologies ──
		"tool:bfo": {
			id: "tool:bfo", name: "BFO (Basic Formal Ontology)", summary: "ISO/IEC 21838-2 upper ontology used as reference discipline for disjoint kinds."
			d1Arena: "arena:meta-verification", d2Family: "D2.1", d3Paradigms: ["p:upper-ontology"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V3", repoAdoption: "reference"
			surfaces: ["spec-only"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "iso", externalId: "ISO/IEC-21838-2", status: "mapped" }]
		}
		"tool:dolce": {
			id: "tool:dolce", name: "DOLCE", summary: "Description-logics foundational upper ontology (reference only)."
			d1Arena: "arena:meta-verification", d2Family: "D2.1", d3Paradigms: ["p:upper-ontology"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V3", repoAdoption: "reference"
			surfaces: ["spec-only"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:rdf-sparql": {
			id: "tool:rdf-sparql", name: "RDF 1.2 / RDFS / SPARQL 1.2", summary: "W3C open-world triple graph, schema vocabularies, and query standard (Turtle, TriG, JSON-LD, Jelly)."
			d1Arena: "arena:meta-verification", d2Family: "D2.1", d3Paradigms: ["p:open-world-kg"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V3", repoAdoption: "defer"
			surfaces: ["spec-only", "file-format"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "w3c", externalId: "rdf12", status: "mapped" }]
		}
		"tool:yaml-ld": {
			id: "tool:yaml-ld", name: "YAML-LD 1.0", summary: "W3C Working Draft serializing Linked Data in concise YAML compatible with JSON-LD and RDF 1.2."
			d1Arena: "arena:meta-verification", d2Family: "D2.1", d3Paradigms: ["p:open-world-kg"], depth: "D4"
			projectUrl: "https://www.w3.org/TR/yaml-ld-10/"
			pool: "core", maturity: "active", verificationTier: "V2", repoAdoption: "adopted"
			latestVersion: "WD-2026-11-29", releaseDate: "2026-11-29"
			surfaces: ["spec-only", "file-format"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.w3.org/TR/yaml-ld-10/"]
			inclusionBasis: "interop_format"
			rationale: "Provides human-friendly Linked Data export view alongside JSON-LD, compiled from CUE."
			nonClaims: "Serialization format only — does NOT perform closed-world constraint validation like CUE."
			externalRefs: [{ catalog: "w3c", externalId: "yaml-ld-10", status: "mapped", url: "https://www.w3.org/TR/yaml-ld-10/" }]
		}
		"tool:owl2": {
			id: "tool:owl2", name: "OWL 2 (DL / EL / RL)", summary: "Open-world description-logic ontology language (Functional, OWL/XML, RDF/XML)."
			d1Arena: "arena:meta-verification", d2Family: "D2.1", d3Paradigms: ["p:open-world-kg"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V3", repoAdoption: "defer"
			surfaces: ["spec-only", "file-format"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			nonClaims: "Closed-world CUE does NOT perform OWL subsumption inference."
			externalRefs: [{ catalog: "w3c", externalId: "owl2", status: "mapped" }]
		}
		"tool:skos": {
			id: "tool:skos", name: "SKOS", summary: "W3C thesaurus vocabulary (ConceptScheme, broader/narrower/altLabel/notation) — backbone of compiled D1–D5 JSON-LD projections."
			d1Arena: "arena:meta-verification", d2Family: "D2.1", d3Paradigms: ["p:open-world-kg"], depth: "D4"
			projectUrl: "https://www.w3.org/TR/skos-reference/"
			pool: "core", maturity: "mature", verificationTier: "V3", repoAdoption: "adopted"
			surfaces: ["spec-only", "file-format"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-23", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.w3.org/TR/skos-reference/"]
			inclusionBasis: "interop_format"
			rationale: "Standardizes ConceptScheme, IRI-typed broader/topConceptOf/inScheme links, and compact skos:notation symbols emitted by scripts/build-atlas-projections.mjs."
			nonClaims: "Vocabulary only — does NOT validate constraints; enforced here by ontology/shapes/haha.shapes.ttl via pySHACL."
			externalRefs: [{ catalog: "w3c", externalId: "skos", status: "mapped" }]
		}
		"tool:shacl": {
			id: "tool:shacl", name: "SHACL (1.0 / 1.2)", summary: "W3C RDF graph shape constraint language — closed-shape validation over an open-world RDF graph ecosystem, paired with closed-world CUE."
			d1Arena: "arena:meta-verification", d2Family: "D2.1", d3Paradigms: ["p:graph-constraints"], depth: "D4"
			projectUrl: "https://www.w3.org/TR/shacl/"
			pool: "core", maturity: "mature", verificationTier: "V3", repoAdoption: "dual_port"
			surfaces: ["spec-only", "file-format"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-23", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.w3.org/TR/shacl/"]
			inclusionBasis: "domain_standard"
			rationale: "Validates compiled JSON-LD RDF projections (ontology/shapes/haha.shapes.ttl) for bugs invisible to CUE, such as string-literal SKOS links instead of IRIs."
			nonClaims: "Checks closed graph shapes only — does NOT perform OWL subsumption inference or temporal model checking. Note: haha.shapes.ttl uses SHACL 1.0 core syntax."
			externalRefs: [{ catalog: "w3c", externalId: "shacl12", status: "mapped" }]
		}
		"tool:shacl-engine": {
			id: "tool:shacl-engine", name: "shacl-engine", summary: "JS/TS SHACL validator (rdf-ext-cli)."
			d1Arena: "arena:meta-verification", d2Family: "D2.1", d3Paradigms: ["p:graph-constraints"], depth: "D5"
			repositoryUrl: "https://github.com/rdf-ext/shacl-engine"
			pool: "core", maturity: "active", verificationTier: "V3", repoAdoption: "defer"
			spdxLicense: "MIT", latestVersion: "1.1.6", releaseDate: "2026-12-06", surfaces: ["cli", "library"], runtimes: ["ts-node", "ts-browser"]
			inputLanguages: ["RDF/Turtle", "JSON-LD", "SHACL"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "npm", externalId: "shacl-engine", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:pyshacl": {
			id: "tool:pyshacl", name: "pySHACL", summary: "Python SHACL validation CLI and library running dual-port against cue vet in scripts/verify-ontology-shacl.py."
			d1Arena: "arena:meta-verification", d2Family: "D2.1", d3Paradigms: ["p:graph-constraints"], depth: "D5"
			repositoryUrl: "https://github.com/RDFLib/pySHACL"
			pool: "core", maturity: "active", verificationTier: "V3", repoAdoption: "dual_port"
			spdxLicense: "Apache-2.0", latestVersion: "0.40.2", releaseDate: "2026-10-28", surfaces: ["cli", "library"], runtimes: ["python"]
			inputLanguages: ["RDF/Turtle", "JSON-LD", "SHACL"]
			techniques: ["Constraint Validation", "RDF Shape Checking"]
			recordedAt: "2026-12-23", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://github.com/RDFLib/pySHACL"]
			inclusionBasis: "active_dep"
			rationale: "Executed outside package.json via uv run --with pyshacl --with rdflib in tests/shacl.dual.test.ts; validated 6 generated JSON-LD graphs (4,480 triples, 0 violations) and caught literal-IRI negative proofs."
			nonClaims: "Zero npm runtime dependency; skipped cleanly only if uv is unavailable on a bare host."
			externalRefs: [{ catalog: "pypi", externalId: "pyshacl", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:rdflib": {
			id: "tool:rdflib", name: "RDFLib", summary: "Python RDF parsing, serialization, and graph library powering JSON-LD expansion and Turtle loading in verify-ontology-shacl.py."
			d1Arena: "arena:meta-verification", d2Family: "D2.1", d3Paradigms: ["p:open-world-kg"], depth: "D5"
			projectUrl: "https://rdflib.readthedocs.org/", repositoryUrl: "https://github.com/RDFLib/rdflib"
			pool: "core", maturity: "mature", verificationTier: "V3", repoAdoption: "adopted"
			spdxLicense: "BSD-3-Clause", latestVersion: "7.6.0", surfaces: ["library"], runtimes: ["python"]
			inputLanguages: ["RDF/Turtle", "JSON-LD", "SPARQL"]
			recordedAt: "2026-12-23", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://github.com/RDFLib/rdflib"]
			inclusionBasis: "active_dep"
			rationale: "Empirically verified via uv run importlib.metadata (7.6.0, BSD-3-Clause); parses all 6 generated JSON-LD graphs offline into RDF triples."
			nonClaims: "Graph parser/store only — does NOT perform SHACL validation itself (paired with pySHACL)."
			externalRefs: [{ catalog: "pypi", externalId: "rdflib", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:web-annotation": {
			id: "tool:web-annotation", name: "W3C Web Annotation Data Model", summary: "W3C Recommendation RDF/JSON-LD model (oa:Annotation, oa:SpecificResource, oa:TextualBody, oa:motivatedBy) used by HAHA's anchored comments export."
			d1Arena: "arena:meta-verification", d2Family: "D2.1", d3Paradigms: ["p:open-world-kg"], depth: "D4"
			projectUrl: "https://www.w3.org/TR/annotation-model/"
			pool: "core", maturity: "mature", verificationTier: "V2", repoAdoption: "adopted"
			latestVersion: "REC-20170223", releaseDate: "2017-02-23"
			surfaces: ["spec-only", "file-format"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-23", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.w3.org/TR/annotation-model/"]
			inclusionBasis: "interop_format"
			rationale: "Verified against W3C Recommendation (23 Feb 2017): covers oa:Annotation, oa:SpecificResource/oa:hasSource, oa:TextualBody, and motivations oa:commenting, oa:questioning, oa:editing, oa:assessing; validated by pySHACL against haha:AnnotationShape."
			nonClaims: "Offline export uses an inline @context (no runtime fetch of http://www.w3.org/ns/anno.jsonld) and full oa:* RDF property IRIs rather than compact aliases (body/target/motivation); transport protocol is not implemented."
			externalRefs: [{ catalog: "w3c", externalId: "annotation-model", status: "mapped", url: "https://www.w3.org/TR/annotation-model/", lastCheckedAt: "2026-12-23" }]
		}
		"tool:prov-o": {
			id: "tool:prov-o", name: "W3C PROV-O (Provenance Ontology)", summary: "W3C ontology for Entity/Activity/Agent provenance graphs (wasDerivedFrom, wasGeneratedBy, used, wasAttributedTo)."
			d1Arena: "arena:meta-verification", d2Family: "D2.1", d3Paradigms: ["p:open-world-kg"], depth: "D4"
			projectUrl: "https://www.w3.org/TR/prov-o/"
			pool: "core", maturity: "mature", verificationTier: "V2", repoAdoption: "defer"
			surfaces: ["spec-only", "file-format"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-24", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			nonClaims: "Primary W3C PROV-O Recommendation has not been directly audited in this repo yet; Phase 2 will verify exact IRIs and SHACL shapes before upgrading."
			externalRefs: [{ catalog: "w3c", externalId: "prov-o", status: "mapped", url: "https://www.w3.org/TR/prov-o/", lastCheckedAt: "2026-12-24" }]
		}
		"tool:linkml": {
			id: "tool:linkml", name: "LinkML", summary: "Python data-schema language compiling YAML to JSON Schema, Python dataclasses, and OWL."
			d1Arena: "arena:meta-verification", d2Family: "D2.1", d3Paradigms: ["p:schema-to-owl"], depth: "D4"
			pool: "core", maturity: "active", verificationTier: "V3", repoAdoption: "misfit"
			spdxLicense: "Apache-2.0", latestVersion: "1.12.2", releaseDate: "2026-12-18", surfaces: ["cli", "library", "file-format"], runtimes: ["python"]
			inputLanguages: ["YAML"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "pypi", externalId: "linkml", status: "mapped", lastCheckedAt: "2026-12-23" }]
			nonClaims: "Misfit for ontology/constraint checking per LinkML FAQ; fine as codec fixture format."
		}
		"tool:protege-robot": {
			id: "tool:protege-robot", name: "Protégé / ROBOT", summary: "JVM desktop ontology authoring IDE and OBO CLI pipeline."
			d1Arena: "arena:meta-verification", d2Family: "D2.1", d3Paradigms: ["p:ontology-stores"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V3", repoAdoption: "defer"
			spdxLicense: "BSD-2-Clause", surfaces: ["gui", "cli"], runtimes: ["jvm"]
			inputLanguages: ["OWL", "RDF/Turtle"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:oxigraph": {
			id: "tool:oxigraph", name: "Oxigraph", summary: "Rust/Python SPARQL 1.1/1.2 RDF triple store."
			d1Arena: "arena:meta-verification", d2Family: "D2.1", d3Paradigms: ["p:ontology-stores"], depth: "D4"
			repositoryUrl: "https://github.com/oxigraph/oxigraph"
			pool: "core", maturity: "active", verificationTier: "V3", repoAdoption: "defer"
			spdxLicense: "MIT OR Apache-2.0", latestVersion: "0.5.14", releaseDate: "2026-12-09"
			surfaces: ["cli", "library", "api"], runtimes: ["rust", "python"]
			inputLanguages: ["RDF/Turtle", "JSON-LD"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "pypi", externalId: "pyoxigraph", status: "mapped", lastCheckedAt: "2026-12-23" }, { catalog: "crates-io", externalId: "oxigraph-cli", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:turtle-ls": {
			id: "tool:turtle-ls", name: "turtle-language-server", summary: "LSP for Turtle, SPARQL, JSON-LD, OWL, and SHACL."
			d1Arena: "arena:meta-verification", d2Family: "D2.1", d3Paradigms: ["p:ontology-stores"], depth: "D5"
			pool: "core", maturity: "active", verificationTier: "V3", repoAdoption: "reference"
			spdxLicense: "MIT", latestVersion: "v0.21.3"
			surfaces: ["cli"], runtimes: ["ts-node"]
			inputLanguages: ["RDF/Turtle", "JSON-LD", "OWL", "SHACL"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}

		// ── D2.2 Closed-World Typed Config, Contracts & Data Schemas ──
		"tool:cue": {
			id: "tool:cue", name: "CUE", summary: "Closed-world unified types, values, and constraints language powering ontology/."
			d1Arena: "arena:meta-verification", d2Family: "D2.2", d3Paradigms: ["p:unified-config"], depth: "D4"
			projectUrl: "https://cuelang.org/", repositoryUrl: "https://github.com/cue-lang/cue"
			pool: "core", maturity: "active", verificationTier: "V2", repoAdoption: "adopted"
			spdxLicense: "Apache-2.0", latestVersion: "v0.18.1", releaseDate: "2026-12-16"
			surfaces: ["cli", "ci-gate", "file-format"], runtimes: ["language-agnostic"]
			inputLanguages: ["CUE", "JSON", "YAML"]
			techniques: ["Constraint Validation", "Schema Export"]
			recordedAt: "2026-12-22", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://github.com/cue-lang/cue/releases/tag/v0.18.1"]
			inclusionBasis: "active_dep"
			rationale: "Single Go binary with deterministic vet/export; enforces closed structs and conditional G4 rules in CI."
			nonClaims: "Closed-world validator only — does NOT perform open-world OWL inference or temporal model checking."
		}
		"tool:pkl": {
			id: "tool:pkl", name: "Apple Pkl", summary: "Object-oriented configuration-as-code language with evaluator CLI and LSP."
			d1Arena: "arena:meta-verification", d2Family: "D2.2", d3Paradigms: ["p:unified-config"], depth: "D4"
			pool: "core", maturity: "active", verificationTier: "V2", repoAdoption: "defer"
			spdxLicense: "Apache-2.0", latestVersion: "0.33.x"
			surfaces: ["cli", "file-format"], runtimes: ["jvm", "language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:nickel": {
			id: "tool:nickel", name: "Nickel", summary: "Gradually typed functional configuration language written in Rust."
			d1Arena: "arena:meta-verification", d2Family: "D2.2", d3Paradigms: ["p:unified-config"], depth: "D4"
			repositoryUrl: "https://github.com/tweag/nickel"
			pool: "core", maturity: "active", verificationTier: "V2", repoAdoption: "defer"
			spdxLicense: "MIT", latestVersion: "1.18.0", releaseDate: "2026-09-19"
			surfaces: ["cli", "file-format"], runtimes: ["rust"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "crates-io", externalId: "nickel-lang-cli", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:dhall": {
			id: "tool:dhall", name: "Dhall", summary: "Programmable, totality-guaranteed typed configuration language."
			d1Arena: "arena:meta-verification", d2Family: "D2.2", d3Paradigms: ["p:unified-config"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V2", repoAdoption: "defer"
			spdxLicense: "BSD-3-Clause", surfaces: ["cli", "file-format"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:jsonnet": {
			id: "tool:jsonnet", name: "Jsonnet", summary: "Data templating configuration language producing JSON."
			d1Arena: "arena:meta-verification", d2Family: "D2.2", d3Paradigms: ["p:unified-config"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V2", repoAdoption: "defer"
			spdxLicense: "Apache-2.0", surfaces: ["cli", "library"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:json-schema": {
			id: "tool:json-schema", name: "JSON Schema (2020-12)", summary: "Standard JSON wire validation specification emitted by CUE, Zod, and TypeSpec."
			d1Arena: "arena:meta-verification", d2Family: "D2.2", d3Paradigms: ["p:wire-schema"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V2", repoAdoption: "reference"
			surfaces: ["spec-only", "file-format"], runtimes: ["language-agnostic"]
			inputLanguages: ["JSON"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:standard-schema": {
			id: "tool:standard-schema", name: "Standard Schema v1", summary: "Zero-dep TypeScript schema validator interface behind src/ports/ISchemaValidator.ts."
			d1Arena: "arena:meta-verification", d2Family: "D2.2", d3Paradigms: ["p:ts-runtime-schema"], depth: "D4"
			repositoryUrl: "https://github.com/standard-schema/standard-schema"
			pool: "core", maturity: "active", verificationTier: "V2", repoAdoption: "built"
			spdxLicense: "MIT", surfaces: ["library", "spec-only"], runtimes: ["ts-browser", "ts-node"]
			inputLanguages: ["TS/JS", "JSON"]
			recordedAt: "2026-12-22", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://standardschema.dev/"]
			inclusionBasis: "active_dep"
			rationale: "Decouples HAHA core from any single runtime validator library (Zod, Valibot, ArkType)."
			nonClaims: "Interface contract only — performs zero runtime checks by itself."
		}
		"tool:zod": {
			id: "tool:zod", name: "Zod", summary: "TypeScript-first runtime validation adapter behind ISchemaValidator."
			d1Arena: "arena:meta-verification", d2Family: "D2.2", d3Paradigms: ["p:ts-runtime-schema"], depth: "D5"
			projectUrl: "https://zod.dev", repositoryUrl: "https://github.com/colinhacks/zod"
			pool: "core", maturity: "mature", verificationTier: "V2", repoAdoption: "built"
			spdxLicense: "MIT", latestVersion: "4.6.7", releaseDate: "2026-10-12"
			surfaces: ["library"], runtimes: ["ts-browser", "ts-node"]
			inputLanguages: ["TS/JS", "JSON"]
			recordedAt: "2026-12-22", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://github.com/Intuitui-Labs/haha-workbench/blob/main/package.json"]
			inclusionBasis: "active_dep"
			rationale: "Active dependency pinned in package.json (^4.6.7) behind StandardSchemaAdapter."
			nonClaims: "Runtime payload validation only — not a static import checker or formal prover."
			externalRefs: [{ catalog: "npm", externalId: "zod", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:valibot": {
			id: "tool:valibot", name: "Valibot", summary: "Tree-shakable Standard Schema v1 runtime validator alternative."
			d1Arena: "arena:meta-verification", d2Family: "D2.2", d3Paradigms: ["p:ts-runtime-schema"], depth: "D5"
			repositoryUrl: "https://github.com/open-circle/valibot"
			pool: "core", maturity: "active", verificationTier: "V2", repoAdoption: "reference"
			spdxLicense: "MIT", latestVersion: "1.6.0", releaseDate: "2026-12-04", surfaces: ["library"], runtimes: ["ts-browser", "ts-node"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "npm", externalId: "valibot", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:arktype": {
			id: "tool:arktype", name: "ArkType", summary: "Type-syntax Standard Schema v1 runtime validator alternative."
			d1Arena: "arena:meta-verification", d2Family: "D2.2", d3Paradigms: ["p:ts-runtime-schema"], depth: "D5"
			repositoryUrl: "https://github.com/arktypeio/arktype"
			pool: "core", maturity: "active", verificationTier: "V2", repoAdoption: "reference"
			spdxLicense: "MIT", latestVersion: "3.0.11", releaseDate: "2026-12-18", surfaces: ["library"], runtimes: ["ts-browser", "ts-node"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "npm", externalId: "arktype", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:typespec": {
			id: "tool:typespec", name: "TypeSpec", summary: "API description language emitting OpenAPI, JSON Schema, and client stubs."
			d1Arena: "arena:meta-verification", d2Family: "D2.2", d3Paradigms: ["p:wire-schema"], depth: "D4"
			pool: "core", maturity: "active", verificationTier: "V2", repoAdoption: "reference"
			spdxLicense: "MIT", latestVersion: "1.19.0", surfaces: ["cli", "file-format"], runtimes: ["ts-node"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:openapi-asyncapi-graphql": {
			id: "tool:openapi-asyncapi-graphql", name: "OpenAPI / AsyncAPI / GraphQL SDL", summary: "Industry REST, event, and query contract IDL specifications."
			d1Arena: "arena:meta-verification", d2Family: "D2.2", d3Paradigms: ["p:wire-schema"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V2", repoAdoption: "reference"
			surfaces: ["spec-only", "file-format"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:protobuf-avro-capnp": {
			id: "tool:protobuf-avro-capnp", name: "Protobuf / Avro / Cap'n Proto", summary: "Binary serialization and schema-evolution wire IDLs."
			d1Arena: "arena:meta-verification", d2Family: "D2.2", d3Paradigms: ["p:wire-schema"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V2", repoAdoption: "defer"
			spdxLicense: "NOASSERTION"
			surfaces: ["cli", "file-format"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:ag-ui": {
			id: "tool:ag-ui", name: "AG-UI 1.0", summary: "Agent-User Interaction event protocol translating agent lifecycle events and RFC 6902 STATE_DELTA patches; wrapped behind IAgentBridgePort in AgUiBridgeAdapter.ts."
			d1Arena: "arena:meta-verification", d2Family: "D2.2", d3Paradigms: ["p:wire-schema"], depth: "D4"
			repositoryUrl: "https://github.com/ag-ui-protocol/ag-ui"
			pool: "newcomers", maturity: "preview", verificationTier: "V2", repoAdoption: "adopted"
			spdxLicense: "MIT", latestVersion: "release/2026-12-22", releaseDate: "2026-12-22"
			surfaces: ["spec-only", "api"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-23", evidenceKind: "api_checked", rationaleStatus: "unverified_seed"
			sourceUrls: ["https://github.com/ag-ui-protocol/ag-ui"]
			inclusionBasis: "interop_format"
			nonClaims: "Repo metadata (MIT, release/2026-12-22) checked via gh api, but kept in newcomers/preview and rationaleStatus=unverified_seed awaiting human graduation decision; HAHA keeps its own PatchOp[]/inverseOps canonical internally."
			externalRefs: [{ catalog: "github", externalId: "ag-ui-protocol/ag-ui", status: "mapped", url: "https://github.com/ag-ui-protocol/ag-ui", lastCheckedAt: "2026-12-23" }]
		}

		// ── D2.3 Static Architecture, Boundary, Coupling & Structural Lint ──
		"tool:archunit": {
			id: "tool:archunit", name: "archunit (ArchUnitTS)", summary: "TS compiler-API architecture test library inside Vitest; fails loudly on empty selectors."
			d1Arena: "arena:meta-verification", d2Family: "D2.3", d3Paradigms: ["p:arch-boundaries"], depth: "D5"
			projectUrl: "https://lukasniessen.github.io/ArchUnitTS/", repositoryUrl: "https://github.com/LukasNiessen/ArchUnitTS"
			pool: "core", maturity: "active", verificationTier: "V1", repoAdoption: "dual_port"
			spdxLicense: "MIT", latestVersion: "2.6.0", releaseDate: "2026-12-21"
			surfaces: ["library", "ci-gate"], runtimes: ["ts-node"]
			inputLanguages: ["TS/JS"]
			techniques: ["Import Boundary Check", "Cycle Detection"]
			recordedAt: "2026-12-22", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://github.com/Intuitui-Labs/haha-workbench/blob/main/package.json"]
			inclusionBasis: "active_dep"
			rationale: "Dual-port partner to dependency-cruiser behind IArchRulePort (tests/arch/ArchUnitTSAdapter.ts)."
			nonClaims: "Static import boundaries only — does not verify runtime behavior or dynamic imports."
			externalRefs: [{ catalog: "npm", externalId: "archunit", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:dependency-cruiser": {
			id: "tool:dependency-cruiser", name: "dependency-cruiser", summary: "Fast JS/TS dependency graph validator and DOT/JSON reporter."
			d1Arena: "arena:meta-verification", d2Family: "D2.3", d3Paradigms: ["p:arch-boundaries"], depth: "D5"
			projectUrl: "https://github.com/sverweij/dependency-cruiser", repositoryUrl: "https://github.com/sverweij/dependency-cruiser"
			pool: "core", maturity: "mature", verificationTier: "V1", repoAdoption: "dual_port"
			spdxLicense: "MIT", latestVersion: "18.9.1", releaseDate: "2026-12-08"
			surfaces: ["cli", "library", "ci-gate"], runtimes: ["ts-node"]
			inputLanguages: ["TS/JS"]
			techniques: ["Import Boundary Check", "Cycle Detection"]
			recordedAt: "2026-12-22", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://github.com/Intuitui-Labs/haha-workbench/blob/main/package.json"]
			inclusionBasis: "active_dep"
			rationale: "Independent dual-port partner to archunit behind IArchRulePort (tests/arch/DependencyCruiserAdapter.ts)."
			nonClaims: "Silently passes empty globs unless paired with non-empty selector checks (archunit catches this)."
			externalRefs: [{ catalog: "npm", externalId: "dependency-cruiser", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:eslint-plugin-boundaries": {
			id: "tool:eslint-plugin-boundaries", name: "eslint-plugin-boundaries", summary: "ESLint plugin enforcing module-element dependency policies."
			d1Arena: "arena:meta-verification", d2Family: "D2.3", d3Paradigms: ["p:arch-boundaries"], depth: "D5"
			repositoryUrl: "https://github.com/javierbrea/eslint-plugin-boundaries"
			pool: "core", maturity: "active", verificationTier: "V1", repoAdoption: "defer"
			spdxLicense: "MIT", latestVersion: "7.4.5", releaseDate: "2026-11-25"
			surfaces: ["library", "ci-gate"], runtimes: ["ts-node"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "npm", externalId: "eslint-plugin-boundaries", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:ts-arch": {
			id: "tool:ts-arch", name: "ts-arch (tsarch)", summary: "Older TS architecture test library (stale TS 3.9 base, silent empty tests)."
			d1Arena: "arena:meta-verification", d2Family: "D2.3", d3Paradigms: ["p:arch-boundaries"], depth: "D5"
			pool: "archived", maturity: "unmaintained", verificationTier: "V1", repoAdoption: "avoid"
			spdxLicense: "MIT", latestVersion: "5.4.1"
			surfaces: ["library"], runtimes: ["ts-node"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:knip": {
			id: "tool:knip", name: "Knip", summary: "JS/TS dead-code, unused files/exports/dependencies detector."
			d1Arena: "arena:meta-verification", d2Family: "D2.3", d3Paradigms: ["p:repo-hygiene"], depth: "D4"
			repositoryUrl: "https://github.com/webpro-nl/knip"
			pool: "core", maturity: "active", verificationTier: "V1", repoAdoption: "defer"
			spdxLicense: "ISC", latestVersion: "6.57.0", releaseDate: "2026-12-19"
			surfaces: ["cli", "ci-gate"], runtimes: ["ts-node"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "npm", externalId: "knip", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:biome": {
			id: "tool:biome", name: "Biome", summary: "Fast Rust-based JS/TS formatter and linter."
			d1Arena: "arena:meta-verification", d2Family: "D2.3", d3Paradigms: ["p:repo-hygiene"], depth: "D4"
			pool: "core", maturity: "active", verificationTier: "V1", repoAdoption: "defer"
			spdxLicense: "MIT OR Apache-2.0", latestVersion: "2.6.12"
			surfaces: ["cli", "ci-gate"], runtimes: ["rust"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "npm", externalId: "@biomejs/biome", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:unimported": {
			id: "tool:unimported", name: "unimported", summary: "Archived unused-file finder for JS/TS."
			d1Arena: "arena:meta-verification", d2Family: "D2.3", d3Paradigms: ["p:repo-hygiene"], depth: "D5"
			repositoryUrl: "https://github.com/smeijer/unimported"
			pool: "archived", maturity: "archived", verificationTier: "V1", repoAdoption: "avoid"
			spdxLicense: "MIT", latestVersion: "1.31.1", releaseDate: "2023-11-18", surfaces: ["cli"], runtimes: ["ts-node"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "npm", externalId: "unimported", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:ts-prune": {
			id: "tool:ts-prune", name: "ts-prune", summary: "Stale unused-export finder superseded by Knip."
			d1Arena: "arena:meta-verification", d2Family: "D2.3", d3Paradigms: ["p:repo-hygiene"], depth: "D5"
			repositoryUrl: "https://github.com/nadeesha/ts-prune"
			pool: "archived", maturity: "archived", verificationTier: "V1", repoAdoption: "avoid"
			spdxLicense: "MIT", latestVersion: "0.10.3", releaseDate: "2021-12-12", surfaces: ["cli"], runtimes: ["ts-node"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "npm", externalId: "ts-prune", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:ast-grep": {
			id: "tool:ast-grep", name: "ast-grep", summary: "Rust-based structural AST search, lint, and rewrite CLI."
			d1Arena: "arena:meta-verification", d2Family: "D2.3", d3Paradigms: ["p:ast-security-lint"], depth: "D4"
			repositoryUrl: "https://github.com/ast-grep/ast-grep"
			pool: "core", maturity: "active", verificationTier: "V1", repoAdoption: "defer"
			spdxLicense: "MIT", latestVersion: "0.51.4", releaseDate: "2026-12-12"
			surfaces: ["cli", "ci-gate"], runtimes: ["rust"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "crates-io", externalId: "ast-grep", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:semgrep": {
			id: "tool:semgrep", name: "Semgrep", summary: "Pattern-based static analysis and security lint engine."
			d1Arena: "arena:meta-verification", d2Family: "D2.3", d3Paradigms: ["p:ast-security-lint"], depth: "D4"
			repositoryUrl: "https://github.com/semgrep/semgrep"
			pool: "core", maturity: "mature", verificationTier: "V1", repoAdoption: "defer"
			spdxLicense: "LGPL-2.1-or-later", latestVersion: "1.190.0", releaseDate: "2026-12-17", surfaces: ["cli", "ci-gate"], runtimes: ["python", "rust"]
			recordedAt: "2026-12-22", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://raw.githubusercontent.com/semgrep/semgrep/develop/cli/pyproject.toml", "https://pypi.org/pypi/semgrep/json"]
			rationale: "Resolved conflict:semgrep-lgpl-version: both upstream cli/pyproject.toml (line 23) and PyPI 1.190.0 declare LGPL-2.1-or-later."
			inclusionBasis: "strength_neighbor"
			nonClaims: "Covers CLI package license metadata only; README links shorthand 'LGPL-2.1' and commercial/pro rule packs carry separate licensing."
			externalRefs: [{ catalog: "pypi", externalId: "semgrep", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:codeql": {
			id: "tool:codeql", name: "CodeQL", summary: "Datalog-backed semantic code query and taint-analysis engine."
			d1Arena: "arena:meta-verification", d2Family: "D2.3", d3Paradigms: ["p:ast-security-lint", "p:datalog"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V2", repoAdoption: "defer"
			spdxLicense: "LicenseRef-GitHub-CodeQL", surfaces: ["cli", "ci-gate"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:likec4": {
			id: "tool:likec4", name: "LikeC4", summary: "Architecture-as-code DSL rendering interactive C4 diagrams (with MCP server)."
			d1Arena: "arena:meta-verification", d2Family: "D2.3", d3Paradigms: ["p:arch-as-code"], depth: "D4"
			repositoryUrl: "https://github.com/likec4/likec4"
			pool: "core", maturity: "active", verificationTier: "V1", repoAdoption: "reference"
			spdxLicense: "MIT", latestVersion: "1.62.0", releaseDate: "2026-12-16", surfaces: ["cli", "gui", "mcp"], runtimes: ["ts-node", "ts-browser"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "npm", externalId: "likec4", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:structurizr": {
			id: "tool:structurizr", name: "Structurizr", summary: "C4 architecture-as-code workspace DSL and viewer."
			d1Arena: "arena:meta-verification", d2Family: "D2.3", d3Paradigms: ["p:arch-as-code"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V1", repoAdoption: "reference"
			spdxLicense: "Apache-2.0", surfaces: ["cli", "gui"], runtimes: ["jvm"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}

		// ── D2.4 Requirements, MBSE Metamodels, Traceability & Policy-as-Code ──
		"tool:sysml-v2": {
			id: "tool:sysml-v2", name: "SysML v2 / KerML 1.0", summary: "OMG formal systems modeling language (textual + graphical)."
			d1Arena: "arena:meta-verification", d2Family: "D2.4", d3Paradigms: ["p:mbse-metamodels"], depth: "D4"
			pool: "core", maturity: "active", verificationTier: "V3", repoAdoption: "reference"
			surfaces: ["spec-only", "file-format"], runtimes: ["language-agnostic"]
			inputLanguages: ["SysML v2"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			nonClaims: "A verification definition in SysML v2 is NOT verification evidence."
			externalRefs: [{ catalog: "omg", externalId: "sysml-v2", status: "mapped" }]
		}
		"tool:strictdoc": {
			id: "tool:strictdoc", name: "StrictDoc", summary: "Python Git-native requirements traceability tool (.sdoc)."
			d1Arena: "arena:meta-verification", d2Family: "D2.4", d3Paradigms: ["p:req-traceability"], depth: "D4"
			repositoryUrl: "https://github.com/strictdoc-project/strictdoc"
			pool: "core", maturity: "maintenance_only", verificationTier: "V2", repoAdoption: "defer"
			spdxLicense: "Apache-2.0", latestVersion: "0.33.1", releaseDate: "2026-12-11"
			surfaces: ["cli", "gui", "file-format"], runtimes: ["python"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "pypi", externalId: "strictdoc", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:reqif-oslc-doorstop": {
			id: "tool:reqif-oslc-doorstop", name: "ReqIF / OSLC / Doorstop / Sphinx-Needs", summary: "Regulated and docs-as-code requirements interchange and traceability formats."
			d1Arena: "arena:meta-verification", d2Family: "D2.4", d3Paradigms: ["p:req-traceability"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V2", repoAdoption: "reference"
			surfaces: ["spec-only", "cli", "file-format"], runtimes: ["language-agnostic", "python"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:madr": {
			id: "tool:madr", name: "MADR / ADR", summary: "Markdown Architectural Decision Records in Git."
			d1Arena: "arena:meta-verification", d2Family: "D2.4", d3Paradigms: ["p:req-traceability"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V0", repoAdoption: "reference"
			surfaces: ["spec-only", "file-format"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:opa": {
			id: "tool:opa", name: "OPA (Rego)", summary: "General Datalog-like CNCF policy-as-code engine."
			d1Arena: "arena:meta-verification", d2Family: "D2.4", d3Paradigms: ["p:policy-as-code", "p:datalog"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V2", repoAdoption: "defer"
			spdxLicense: "Apache-2.0", surfaces: ["cli", "api", "library"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "cncf", externalId: "opa", status: "mapped" }]
		}
		"tool:cedar": {
			id: "tool:cedar", name: "Cedar", summary: "Rust authorization policy language (permit/forbid), CNCF Sandbox."
			d1Arena: "arena:meta-verification", d2Family: "D2.4", d3Paradigms: ["p:policy-as-code"], depth: "D4"
			repositoryUrl: "https://github.com/cedar-policy/cedar"
			pool: "core", maturity: "active", verificationTier: "V2", repoAdoption: "defer"
			spdxLicense: "Apache-2.0", latestVersion: "4.16.0", releaseDate: "2026-12-16", surfaces: ["cli", "library"], runtimes: ["rust"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "cncf", externalId: "cedar", status: "mapped" }, { catalog: "crates-io", externalId: "cedar-policy", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:kcl": {
			id: "tool:kcl", name: "KCL", summary: "Configuration and constraint policy language for cloud/K8s."
			d1Arena: "arena:meta-verification", d2Family: "D2.4", d3Paradigms: ["p:policy-as-code", "p:unified-config"], depth: "D4"
			pool: "core", maturity: "active", verificationTier: "V2", repoAdoption: "defer"
			spdxLicense: "Apache-2.0", surfaces: ["cli", "library"], runtimes: ["rust"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}

		// ── D2.5 Logic Programming, Knowledge Graphs & Rule Engines ──
		"tool:souffle": {
			id: "tool:souffle", name: "Soufflé", summary: "High-performance C++-compiled Datalog engine for static analysis and reachability."
			d1Arena: "arena:meta-verification", d2Family: "D2.5", d3Paradigms: ["p:datalog"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V3", repoAdoption: "defer"
			spdxLicense: "UPL-1.0", surfaces: ["cli"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:cozodb": {
			id: "tool:cozodb", name: "CozoDB", summary: "Embedded Rust graph/Datalog database."
			d1Arena: "arena:meta-verification", d2Family: "D2.5", d3Paradigms: ["p:datalog"], depth: "D4"
			repositoryUrl: "https://github.com/cozodb/cozo"
			pool: "core", maturity: "active", verificationTier: "V3", repoAdoption: "defer"
			spdxLicense: "MPL-2.0", latestVersion: "0.7.6", releaseDate: "2023-12-11", surfaces: ["library", "cli"], runtimes: ["rust", "wasm"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			nonClaims: "Last crates.io release was 2023-12-11 (0.7.6); kept active pending direct GitHub commit/activity check."
			externalRefs: [{ catalog: "crates-io", externalId: "cozo", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:ascent": {
			id: "tool:ascent", name: "Ascent", summary: "Embedded Rust Datalog macro DSL."
			d1Arena: "arena:meta-verification", d2Family: "D2.5", d3Paradigms: ["p:datalog"], depth: "D5"
			repositoryUrl: "https://github.com/s-arash/ascent"
			pool: "core", maturity: "active", verificationTier: "V3", repoAdoption: "defer"
			spdxLicense: "MIT", latestVersion: "0.8.1", releaseDate: "2026-08-29", surfaces: ["library"], runtimes: ["rust"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "crates-io", externalId: "ascent", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:clingo": {
			id: "tool:clingo", name: "Clingo", summary: "Ground-and-solve Answer Set Programming (ASP) solver."
			d1Arena: "arena:meta-verification", d2Family: "D2.5", d3Paradigms: ["p:asp"], depth: "D4"
			repositoryUrl: "https://github.com/potassco/clingo"
			pool: "core", maturity: "mature", verificationTier: "V3", repoAdoption: "defer"
			spdxLicense: "MIT", latestVersion: "5.8.3", releaseDate: "2026-11-03", surfaces: ["cli", "library"], runtimes: ["python", "language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "pypi", externalId: "clingo", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:prolog-family": {
			id: "tool:prolog-family", name: "XSB / SWI-Prolog / Scryer", summary: "Tabled and ISO Prolog query-driven logic engines."
			d1Arena: "arena:meta-verification", d2Family: "D2.5", d3Paradigms: ["p:prolog"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V3", repoAdoption: "reference"
			spdxLicense: "BSD-2-Clause", surfaces: ["cli", "library"], runtimes: ["language-agnostic", "rust"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:dmn-feel": {
			id: "tool:dmn-feel", name: "OMG DMN / FEEL", summary: "Standard XML business decision tables and expression language."
			d1Arena: "arena:meta-verification", d2Family: "D2.5", d3Paradigms: ["p:decision-tables"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V2", repoAdoption: "reference"
			surfaces: ["spec-only", "file-format"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "omg", externalId: "dmn", status: "mapped" }]
		}
		"tool:qca-sets": {
			id: "tool:qca-sets", name: "HAHA csQCA (Quine-McCluskey)", summary: "Built-in pure TS crisp-set Qualitative Comparative Analysis evaluator."
			d1Arena: "arena:meta-verification", d2Family: "D2.5", d3Paradigms: ["p:boolean-qca"], depth: "D5"
			repositoryUrl: "https://github.com/Intuitui-Labs/haha-workbench"
			pool: "core", maturity: "active", verificationTier: "V2", repoAdoption: "built"
			spdxLicense: "MIT", surfaces: ["library", "gui", "mcp"], runtimes: ["ts-browser", "ts-node"]
			inputLanguages: ["TS/JS", "JSON"]
			techniques: ["Boolean Minimization"]
			recordedAt: "2026-12-22", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://github.com/Intuitui-Labs/haha-workbench/blob/main/src/cartridges/qca-sets/qca.ts"]
			inclusionBasis: "active_dep"
			rationale: "Implemented in-repo with zero runtime dependencies."
			nonClaims: "Crisp-set Boolean minimization only — not fuzzy-set QCA or general SAT solving."
		}

		// ── D2.6 Bounded Model Checking, Relational SAT & SMT Solvers ──
		"tool:quint": {
			id: "tool:quint", name: "Quint", summary: "Executable TLA+-fragment spec language with npm CLI, simulator, Apalache/TLC backends, and MBT."
			d1Arena: "arena:meta-verification", d2Family: "D2.6", d3Paradigms: ["p:state-machine-mc", "p:mbt-api-fuzz"], depth: "D4"
			projectUrl: "https://quint.sh/", repositoryUrl: "https://github.com/quint-co/quint"
			pool: "core", maturity: "active", verificationTier: "V4", repoAdoption: "defer"
			spdxLicense: "Apache-2.0", latestVersion: "0.35.0", releaseDate: "2026-11-27", surfaces: ["cli", "spec-only"], runtimes: ["ts-node", "jvm"]
			inputLanguages: ["TLA+"]
			techniques: ["Bounded Model Checking", "Model-Based Testing"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "npm", externalId: "@informalsystems/quint", status: "mapped", lastCheckedAt: "2026-12-23" }]
			nonClaims: "First V4 pick when temporal invariants matter; spec is separate from TS code (bridged via MBT)."
		}
		"tool:tla-plus": {
			id: "tool:tla-plus", name: "TLA+ (TLC / Apalache)", summary: "Classic temporal specification language with explicit-state TLC and symbolic Apalache checkers."
			d1Arena: "arena:meta-verification", d2Family: "D2.6", d3Paradigms: ["p:state-machine-mc"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V4", repoAdoption: "reference"
			spdxLicense: "MIT", surfaces: ["cli", "gui", "spec-only"], runtimes: ["jvm"]
			inputLanguages: ["TLA+"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			nonClaims: "Removed unverified fm-tools:tla+ seed ref after live snapshot 515b06d46c49b0582915c49c7981111ee1163531 contained no TLA+ YAML entry."
		}
		"tool:tla-ts": {
			id: "tool:tla-ts", name: "TLA-ts", summary: "Dec 2026 preview transpiling TypeScript directly into TLA+ for formal checking."
			d1Arena: "arena:meta-verification", d2Family: "D2.6", d3Paradigms: ["p:state-machine-mc"], depth: "D5"
			pool: "newcomers", maturity: "preview", verificationTier: "V4", repoAdoption: "watch"
			surfaces: ["cli"], runtimes: ["ts-node", "jvm"]
			inputLanguages: ["TS/JS", "TLA+"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			nonClaims: "Early Dec 2026 preview; license and claimed bug counts await primary-source verification."
			graduation: { spdxLicenseVerified: false, maintainedOrTagged: false, primarySourceAudit: false, empiricalCheck: false }
		}
		"tool:alloy6": {
			id: "tool:alloy6", name: "Alloy 6", summary: "Relational/set logic + SAT counterexample finder with temporal operators."
			d1Arena: "arena:meta-verification", d2Family: "D2.6", d3Paradigms: ["p:relational-sat"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V4", repoAdoption: "defer"
			spdxLicense: "MIT", latestVersion: "6.2.0"
			surfaces: ["gui", "spec-only"], runtimes: ["jvm"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:z3": {
			id: "tool:z3", name: "Z3", summary: "High-performance SMT solver from Microsoft Research."
			d1Arena: "arena:meta-verification", d2Family: "D2.6", d3Paradigms: ["p:smt-sat-solvers"], depth: "D4"
			repositoryUrl: "https://github.com/Z3Prover/z3"
			pool: "core", maturity: "mature", verificationTier: "V4", repoAdoption: "reference"
			spdxLicense: "MIT", surfaces: ["cli", "library"], runtimes: ["language-agnostic"]
			inputLanguages: ["SMT-LIB"]
			techniques: ["SMT Solving"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			nonClaims: "Even top SMT solvers carry occasional soundness bugs (e.g., PLDI 2026 CAST findings)."
			externalRefs: [{ catalog: "smt-comp", externalId: "z3", status: "mapped" }, { catalog: "pypi", externalId: "z3-solver", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:cvc5": {
			id: "tool:cvc5", name: "cvc5", summary: "Proof-producing SMT solver supporting SMT-LIB and SyGuS-IF."
			d1Arena: "arena:meta-verification", d2Family: "D2.6", d3Paradigms: ["p:smt-sat-solvers"], depth: "D4"
			repositoryUrl: "https://github.com/cvc5/cvc5"
			pool: "core", maturity: "active", verificationTier: "V4", repoAdoption: "reference"
			spdxLicense: "BSD-3-Clause", surfaces: ["cli", "library"], runtimes: ["language-agnostic"]
			inputLanguages: ["SMT-LIB"]
			techniques: ["SMT Solving", "Proof Production"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "smt-comp", externalId: "cvc5", status: "mapped" }]
		}
		"tool:yices2": {
			id: "tool:yices2", name: "Yices 2", summary: "Fast C SMT solver used for BMC and invariant generation."
			d1Arena: "arena:meta-verification", d2Family: "D2.6", d3Paradigms: ["p:smt-sat-solvers"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V4", repoAdoption: "reference"
			spdxLicense: "GPL-3.0-or-later", surfaces: ["cli", "library"], runtimes: ["language-agnostic"]
			inputLanguages: ["SMT-LIB"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "smt-comp", externalId: "yices2", status: "mapped" }]
		}
		"tool:bitwuzla": {
			id: "tool:bitwuzla", name: "Bitwuzla", summary: "Bit-precise SMT solver succeeding Boolector (SMT-LIB, BTOR2)."
			d1Arena: "arena:meta-verification", d2Family: "D2.6", d3Paradigms: ["p:smt-sat-solvers"], depth: "D4"
			pool: "core", maturity: "active", verificationTier: "V4", repoAdoption: "reference"
			spdxLicense: "MIT", surfaces: ["cli", "library"], runtimes: ["language-agnostic"]
			inputLanguages: ["SMT-LIB", "Btor2"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "smt-comp", externalId: "bitwuzla", status: "mapped" }]
		}
		"tool:boolector": {
			id: "tool:boolector", name: "Boolector", summary: "Archived bit-vector/array SMT solver succeeded by Bitwuzla."
			d1Arena: "arena:meta-verification", d2Family: "D2.6", d3Paradigms: ["p:smt-sat-solvers"], depth: "D4"
			pool: "archived", maturity: "archived", verificationTier: "V4", repoAdoption: "avoid"
			spdxLicense: "MIT", surfaces: ["cli", "library"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:cpachecker": {
			id: "tool:cpachecker", name: "CPAchecker", summary: "Configurable software-verification framework for C/SV-LIB (SV-COMP anchor)."
			d1Arena: "arena:meta-verification", d2Family: "D2.6", d3Paradigms: ["p:software-mc"], depth: "D4"
			projectUrl: "https://cpachecker.sosy-lab.org/", repositoryUrl: "https://gitlab.com/sosy-lab/software/cpachecker"
			pool: "core", maturity: "mature", verificationTier: "V4", repoAdoption: "reference"
			spdxLicense: "Apache-2.0", latestVersion: "4.3", doi: "10.5281/zenodo.24339049"
			surfaces: ["cli", "library"], runtimes: ["jvm"]
			inputLanguages: ["C", "SV-LIB"]
			techniques: ["Abstract Interpretation", "CEGAR", "Bounded Model Checking", "Predicate Abstraction"]
			recordedAt: "2026-12-22", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://gitlab.com/sosy-lab/benchmarking/fm-tools/-/blob/515b06d46c49b0582915c49c7981111ee1163531/data/cpachecker.yml", "https://cpachecker.sosy-lab.org/"]
			rationale: "Metadata enriched from pinned FM-Tools snapshot 515b06d46c49b0582915c49c7981111ee1163531 (SV-COMP 2023-2027)."
			inclusionBasis: "reference_benchmark"
			nonClaims: "Metadata verified against FM-Tools YAML only; does not audit CPAchecker verifier soundness or all upstream releases."
			externalRefs: [{ catalog: "fm-tools", externalId: "cpachecker", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:cbmc": {
			id: "tool:cbmc", name: "CBMC", summary: "Bounded model checker for C/C++ programs (CProver framework)."
			d1Arena: "arena:meta-verification", d2Family: "D2.6", d3Paradigms: ["p:software-mc"], depth: "D4"
			projectUrl: "https://www.cprover.org/cbmc/", repositoryUrl: "https://github.com/diffblue/cbmc"
			pool: "core", maturity: "mature", verificationTier: "V4", repoAdoption: "reference"
			spdxLicense: "BSD-4-Clause", latestVersion: "svcomp23", doi: "10.5281/zenodo.10396159"
			surfaces: ["cli"], runtimes: ["language-agnostic"]
			inputLanguages: ["C", "C++"]
			techniques: ["Bounded Model Checking", "Bit-Precise Analysis"]
			recordedAt: "2026-12-22", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://gitlab.com/sosy-lab/benchmarking/fm-tools/-/blob/515b06d46c49b0582915c49c7981111ee1163531/data/cbmc.yml", "https://www.cprover.org/cbmc/"]
			rationale: "Metadata enriched from pinned FM-Tools snapshot 515b06d46c49b0582915c49c7981111ee1163531 (SV-COMP 2023-2026)."
			inclusionBasis: "reference_benchmark"
			nonClaims: "FM-Tools records only SV-COMP version 'svcomp23' and language 'C'; local inputLanguages retains 'C++' pending direct upstream GitHub release check."
			externalRefs: [{ catalog: "fm-tools", externalId: "cbmc", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:esbmc": {
			id: "tool:esbmc", name: "ESBMC", summary: "Context-bounded SMT model checker for C/C++/Python/Solidity."
			d1Arena: "arena:meta-verification", d2Family: "D2.6", d3Paradigms: ["p:software-mc"], depth: "D4"
			projectUrl: "http://esbmc.org/", repositoryUrl: "https://github.com/esbmc/esbmc"
			pool: "core", maturity: "active", verificationTier: "V4", repoAdoption: "reference"
			spdxLicense: "Apache-2.0", latestVersion: "svcomp27", doi: "10.5281/zenodo.24325401"
			surfaces: ["cli"], runtimes: ["language-agnostic"]
			inputLanguages: ["C", "C++", "Python", "Solidity"]
			techniques: ["Bounded Model Checking", "k-Induction", "Concurrency Support"]
			recordedAt: "2026-12-22", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://gitlab.com/sosy-lab/benchmarking/fm-tools/-/blob/515b06d46c49b0582915c49c7981111ee1163531/data/esbmc.yml", "http://esbmc.org/"]
			rationale: "Metadata enriched from pinned FM-Tools snapshot 515b06d46c49b0582915c49c7981111ee1163531 (SV-COMP/Test-Comp 2023-2027)."
			inclusionBasis: "reference_benchmark"
			nonClaims: "Metadata verified against FM-Tools YAML only; does not audit ESBMC soundness or non-competition releases."
			externalRefs: [{ catalog: "fm-tools", externalId: "esbmc", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:specialized-mc": {
			id: "tool:specialized-mc", name: "SPIN / UPPAAL / P / Stateright", summary: "Domain-specialized checkers for protocols, timed automata, and Rust actors."
			d1Arena: "arena:meta-verification", d2Family: "D2.6", d3Paradigms: ["p:specialized-mc"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V4", repoAdoption: "reference"
			surfaces: ["cli", "gui", "spec-only"], runtimes: ["language-agnostic", "rust", "jvm"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:prism": {
			id: "tool:prism", name: "PRISM", summary: "Probabilistic model checker for Markov chains, MDPs, and timed stochastic systems (split out from tool:specialized-mc for 1:1 FM-Tools mapping)."
			d1Arena: "arena:meta-verification", d2Family: "D2.6", d3Paradigms: ["p:specialized-mc"], depth: "D4"
			projectUrl: "http://www.prismmodelchecker.org/", repositoryUrl: "https://github.com/prismmodelchecker/prism"
			pool: "core", maturity: "mature", verificationTier: "V4", repoAdoption: "reference"
			spdxLicense: "GPL-2.0-only", surfaces: ["cli", "gui"], runtimes: ["jvm"]
			recordedAt: "2026-12-23", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://gitlab.com/sosy-lab/benchmarking/fm-tools/-/blob/515b06d46c49b0582915c49c7981111ee1163531/data/prism.yml", "http://www.prismmodelchecker.org/"]
			rationale: "Split from grouped family tool:specialized-mc after FM-Tools pilot proposed overwriting the family name with 'PRISM'."
			inclusionBasis: "reference_benchmark"
			nonClaims: "FM-Tools YAML omits versions and input_languages; metadata verified against FM-Tools snapshot only."
			externalRefs: [{ catalog: "fm-tools", externalId: "prism", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}

		// ── D2.7 Interactive Theorem Proving & Verification-Aware Languages ──
		"tool:lean4": {
			id: "tool:lean4", name: "Lean 4", summary: "Dependent-type interactive theorem prover and programming language (Mathlib ecosystem)."
			d1Arena: "arena:meta-verification", d2Family: "D2.7", d3Paradigms: ["p:itp"], depth: "D4"
			projectUrl: "https://lean-lang.org/", repositoryUrl: "https://github.com/leanprover/lean4"
			pool: "core", maturity: "active", verificationTier: "V4+", repoAdoption: "defer"
			spdxLicense: "Apache-2.0", latestVersion: "4.36.0"
			surfaces: ["cli", "library"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:rocq": {
			id: "tool:rocq", name: "The Rocq Prover", summary: "Industrial dependent-type proof assistant (renamed from Coq in Mar 2025)."
			aliases: ["Coq"]
			renamedFrom: ["Coq"]
			d1Arena: "arena:meta-verification", d2Family: "D2.7", d3Paradigms: ["p:itp"], depth: "D4"
			projectUrl: "https://rocq-prover.org/"
			pool: "core", maturity: "mature", verificationTier: "V4+", repoAdoption: "defer"
			spdxLicense: "LGPL-2.1-only", latestVersion: "9.3.0"
			surfaces: ["cli", "gui", "library"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:isabelle-agda-idris": {
			id: "tool:isabelle-agda-idris", name: "Isabelle/HOL / Agda / Idris 2", summary: "Higher-order logic and dependent-type proof assistants."
			d1Arena: "arena:meta-verification", d2Family: "D2.7", d3Paradigms: ["p:itp"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V4+", repoAdoption: "reference"
			surfaces: ["cli", "gui", "spec-only"], runtimes: ["jvm", "language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:antt": {
			id: "tool:antt", name: "AnTT", summary: "Anthropic's Cartesian cubical type-theory proof assistant inside anthropics/rattle, designed for large agent-authored proof bases."
			d1Arena: "arena:meta-verification", d2Family: "D2.7", d3Paradigms: ["p:itp"], depth: "D4"
			repositoryUrl: "https://github.com/anthropics/rattle"
			pool: "newcomers", maturity: "preview", verificationTier: "V4+", repoAdoption: "watch"
			spdxLicense: "Apache-2.0", releaseDate: "2026-12-17"
			surfaces: ["cli", "spec-only"], runtimes: ["rust"]
			techniques: ["Dependent Type Checking", "Cubical Type Theory", "Proof Caching"]
			recordedAt: "2026-12-22", evidenceKind: "secondary_only", rationaleStatus: "unverified_seed"
			sourceUrls: [
				"https://github.com/anthropics/rattle",
				"https://dev.to/naditu/anthropic-rattle-and-antt-formal-verification-for-ai-agents-4bo",
			]
			nonClaims: "Unmaintained/unaudited research preview (~3 months old); no human line-by-line kernel audit; secondary summaries drop qualifiers (commit 3237c14 not directly audited here)."
			differsOn: {
				logic:            "Predicative Cartesian cubical type theory + HITs"
				incrementalCache: "Opaque-by-default declarations for parallel caching"
				tcbBoundary:      "No human kernel audit yet; Rattle proofs stop at MIR"
				agentDx:          "Bidirectional rules, no Lean-style mutable goal state"
			}
			graduation: { spdxLicenseVerified: false, maintainedOrTagged: false, primarySourceAudit: false, empiricalCheck: false }
		}
		"tool:rattle": {
			id: "tool:rattle", name: "Rattle", summary: "Anthropic's Rust-like dependently typed systems language compiling via verified O3 backend against x86-64/Linux model."
			d1Arena: "arena:meta-verification", d2Family: "D2.7", d3Paradigms: ["p:verified-lang"], depth: "D4"
			repositoryUrl: "https://github.com/anthropics/rattle"
			pool: "newcomers", maturity: "preview", verificationTier: "V4+", repoAdoption: "watch"
			spdxLicense: "Apache-2.0", releaseDate: "2026-12-17"
			surfaces: ["cli"], runtimes: ["rust"]
			techniques: ["Contract Verification", "Verified Compilation"]
			recordedAt: "2026-12-22", evidenceKind: "secondary_only", rationaleStatus: "unverified_seed"
			sourceUrls: ["https://github.com/anthropics/rattle"]
			nonClaims: "Research preview, x86-64 Linux only, not maintained; surface syntax lacks formal semantics (proofs start at MIR); shipped binary unverified."
			graduation: { spdxLicenseVerified: false, maintainedOrTagged: false, primarySourceAudit: false, empiricalCheck: false }
		}
		"tool:cargo-antt": {
			id: "tool:cargo-antt", name: "cargo-antt", summary: "Third-party Cargo subcommand prototype translating safe Rust via Charon + Aeneas to AnTT."
			d1Arena: "arena:meta-verification", d2Family: "D2.7", d3Paradigms: ["p:verified-lang"], depth: "D5"
			pool: "newcomers", maturity: "preview", verificationTier: "V4+", repoAdoption: "watch"
			spdxLicense: "NOASSERTION"
			surfaces: ["cli"], runtimes: ["rust"]
			inputLanguages: ["Rust"]
			recordedAt: "2026-12-22", evidenceKind: "secondary_only", rationaleStatus: "unverified_seed"
			sourceUrls: ["https://www.everydev.ai/tools/cargo-antt"]
			nonClaims: "AI-assisted prototype; integration code reported unlicensed (NOASSERTION); not safe for production dependency."
			graduation: { spdxLicenseVerified: false, maintainedOrTagged: false, primarySourceAudit: false, empiricalCheck: false }
		}
		"tool:dafny": {
			id: "tool:dafny", name: "Dafny", summary: "Verification-aware language compiling contract-checked programs (Z3/Boogie backend)."
			d1Arena: "arena:meta-verification", d2Family: "D2.7", d3Paradigms: ["p:verified-lang"], depth: "D4"
			pool: "core", maturity: "active", verificationTier: "V4+", repoAdoption: "defer"
			spdxLicense: "MIT", latestVersion: "4.11.0"
			surfaces: ["cli", "library"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:fstar-verus-kani": {
			id: "tool:fstar-verus-kani", name: "F* / Verus / Kani", summary: "Verified systems/Rust verification toolchains."
			d1Arena: "arena:meta-verification", d2Family: "D2.7", d3Paradigms: ["p:verified-lang"], depth: "D4"
			pool: "core", maturity: "active", verificationTier: "V4+", repoAdoption: "reference"
			spdxLicense: "NOASSERTION"
			surfaces: ["cli"], runtimes: ["rust", "language-agnostic"]
			inputLanguages: ["Rust"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}

		// ── D2.8 Runtime Contracts, Property-Based, Fuzz & Model-Based Testing ──
		"tool:vitest": {
			id: "tool:vitest", name: "Vitest", summary: "Fast Vite-native TS unit, integration, and contract test runner."
			d1Arena: "arena:meta-verification", d2Family: "D2.8", d3Paradigms: ["p:unit-contract-gates"], depth: "D5"
			projectUrl: "https://vitest.dev", repositoryUrl: "https://github.com/vitest-dev/vitest"
			pool: "core", maturity: "active", verificationTier: "V0", repoAdoption: "built"
			spdxLicense: "MIT", latestVersion: "5.1.2", releaseDate: "2026-11-25"
			surfaces: ["cli", "ci-gate", "library"], runtimes: ["ts-node"]
			inputLanguages: ["TS/JS"]
			recordedAt: "2026-12-22", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://github.com/Intuitui-Labs/haha-workbench/blob/main/package.json"]
			inclusionBasis: "active_dep"
			rationale: "Active test runner in package.json running purity, dual-port arch, and ontology gates."
			nonClaims: "Example-based tests do not prove absence of bugs over all inputs."
			externalRefs: [{ catalog: "npm", externalId: "vitest", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:haha-ontology-gate": {
			id: "tool:haha-ontology-gate", name: "HAHA M<->I Completeness Gate", summary: "In-repo Vitest + CUE gate enforcing R1–R10, D1–D5 cap, G4 evidence rules, and negative proofs."
			d1Arena: "arena:meta-verification", d2Family: "D2.8", d3Paradigms: ["p:unit-contract-gates"], depth: "D5"
			repositoryUrl: "https://github.com/Intuitui-Labs/haha-workbench"
			pool: "core", maturity: "active", verificationTier: "V2", repoAdoption: "built"
			spdxLicense: "MIT"
			surfaces: ["ci-gate"], runtimes: ["ts-node"]
			inputLanguages: ["CUE", "TS/JS"]
			recordedAt: "2026-12-22", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://github.com/Intuitui-Labs/haha-workbench/blob/main/tests/ontology.completeness.test.ts"]
			inclusionBasis: "active_dep"
			rationale: "Fails loudly on unregistered implementations, phantom entries, forbidden phrases, or broken CUE invariants."
			nonClaims: "Verifies repo structural parity and schema rules — not runtime UI aesthetics or external world truth."
		}
		"tool:fast-check": {
			id: "tool:fast-check", name: "fast-check", summary: "TypeScript/JS property-based testing library with arbitrary generation and shrinking."
			d1Arena: "arena:meta-verification", d2Family: "D2.8", d3Paradigms: ["p:pbt"], depth: "D4"
			projectUrl: "https://fast-check.dev/", repositoryUrl: "https://github.com/dubzzz/fast-check"
			pool: "core", maturity: "mature", verificationTier: "V1", repoAdoption: "defer"
			spdxLicense: "MIT", latestVersion: "5.0.1", releaseDate: "2026-12-17", surfaces: ["library"], runtimes: ["ts-node", "ts-browser"]
			inputLanguages: ["TS/JS"]
			techniques: ["Property-Based Testing", "Shrinking"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			nonClaims: "High-leverage next add-on for patch/inverseOps and codec round-trips; not yet installed on this main branch."
			externalRefs: [{ catalog: "npm", externalId: "fast-check", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"tool:hypothesis-proptest": {
			id: "tool:hypothesis-proptest", name: "Hypothesis / proptest", summary: "Python and Rust property-based testing libraries."
			d1Arena: "arena:meta-verification", d2Family: "D2.8", d3Paradigms: ["p:pbt"], depth: "D4"
			pool: "core", maturity: "mature", verificationTier: "V1", repoAdoption: "reference"
			spdxLicense: "NOASSERTION"
			surfaces: ["library"], runtimes: ["python", "rust"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"tool:mbt-api-fuzz-family": {
			id: "tool:mbt-api-fuzz-family", name: "Quint Connect / Schemathesis / Pact", summary: "Spec-to-code MBT, OpenAPI fuzzing, and consumer-driven contract testing."
			d1Arena: "arena:meta-verification", d2Family: "D2.8", d3Paradigms: ["p:mbt-api-fuzz"], depth: "D4"
			pool: "core", maturity: "active", verificationTier: "V1", repoAdoption: "defer"
			spdxLicense: "NOASSERTION"
			surfaces: ["cli", "library"], runtimes: ["ts-node", "python"]
			inputLanguages: ["OpenAPI", "TLA+"]
			recordedAt: "2026-12-22", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
	}

	edges: [...meta.#TypedEdge]
	edges: [
		// Dual-port & structural competition
		{ from: "tool:archunit", to: "tool:dependency-cruiser", type: "complemented_by", rationale: "Different checkers catch each other's blind spots (empty selectors vs speed/DOT)." }
		{ from: "tool:cue", to: "tool:shacl", type: "distinguished_from", rationale: "Closed-world constraint validation vs open-world RDF graph shapes." }
		{ from: "tool:cue", to: "tool:owl2", type: "distinguished_from", rationale: "Closed-world schema/constraints vs open-world description-logic inference." }
		{ from: "tool:cue", to: "tool:pkl", type: "competes_with" }
		{ from: "tool:cue", to: "tool:nickel", type: "competes_with" }
		{ from: "tool:cue", to: "tool:yaml-ld", type: "complemented_by", rationale: "CUE validates closed-world; YAML-LD serializes Linked Data graphs." }
		{ from: "tool:standard-schema", to: "tool:zod", type: "implemented_by" }
		{ from: "tool:standard-schema", to: "tool:valibot", type: "implemented_by" }
		{ from: "tool:standard-schema", to: "tool:arktype", type: "implemented_by" }
		// AnTT / Rattle / cargo-antt & ITP cluster
		{ from: "tool:antt", to: "tool:rattle", type: "kernel_of", rationale: "AnTT checks Rattle's MIR contracts and backend proofs." }
		{ from: "tool:cargo-antt", to: "tool:antt", type: "bridges_to", rationale: "Translates safe Rust via Charon+Aeneas into AnTT." }
		{ from: "tool:antt", to: "tool:lean4", type: "competes_with", rationale: "Cubical agent-oriented checker vs mature Mathlib ecosystem." }
		{ from: "tool:antt", to: "tool:rocq", type: "competes_with" }
		{ from: "tool:lean4", to: "tool:rocq", type: "competes_with" }
		// Model checkers & SMT solver backends
		{ from: "tool:tla-plus", to: "tool:quint", type: "backend_of", rationale: "Quint runs TLC/Apalache backends behind a modern CLI." }
		{ from: "tool:z3", to: "tool:dafny", type: "backend_of" }
		{ from: "tool:z3", to: "tool:cpachecker", type: "backend_of" }
		{ from: "tool:z3", to: "tool:esbmc", type: "backend_of" }
		{ from: "tool:cvc5", to: "tool:z3", type: "complemented_by", rationale: "Independent SMT solver for cross-checking (PLDI 2026 CAST lesson)." }
		{ from: "tool:tla-ts", to: "tool:quint", type: "competes_with" }
		{ from: "tool:prism", to: "tool:specialized-mc", type: "complemented_by", rationale: "PRISM split from grouped family for 1:1 FM-Tools mapping." }
		{ from: "tool:quint", to: "tool:alloy6", type: "distinguished_from", rationale: "Temporal state machines vs relational SAT counterexamples." }
		// Superseded / retired history
		{ from: "tool:boolector", to: "tool:bitwuzla", type: "superseded_by" }
		{ from: "tool:ts-prune", to: "tool:knip", type: "superseded_by" }
		{ from: "tool:unimported", to: "tool:knip", type: "superseded_by" }
		{ from: "tool:ts-arch", to: "tool:archunit", type: "superseded_by" }
		// Gate relations
		{ from: "tool:cue", to: "tool:haha-ontology-gate", type: "backend_of" }
		{ from: "tool:vitest", to: "tool:haha-ontology-gate", type: "backend_of" }
		{ from: "tool:fast-check", to: "tool:vitest", type: "complemented_by" }
	]
}
