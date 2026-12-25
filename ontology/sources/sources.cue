// Universal Source Metaregistry ("Registry of Registries") — Layer M
// Aligned with:
//   - W3C DCAT 3 (dcat:Catalog, dcat:DataService, dcterms:issued, dcterms:modified, dcterms:accrualPeriodicity)
//   - re3data Metadata Schema v4.0 (governance, sustainability, accessModel, apiProtocols)
//   - FAIRsharing (lifecycle status, community acceptance, standards vs repositories vs policies)
//   - Bioregistry Metaregistry (pairwise source mappings + 3-way external reconciliation)
//
// Disjointness & Honesty:
//   - metadataLicense = license of the catalog metadata itself (distinct from licenses of items inside it!)
//   - sourceModifiedAt (upstream change) != lastPulledAt (when WE pulled) != recordedAt (when WE wrote this record)
//   - G4 gate: rationaleStatus="verified" forbids secondary_only / unverified_seed and requires sourceUrls + nonClaims.

package sources

import "intuituilabs.dev/haha-workbench/ontology/meta"

#SourceKind:
	"standards_body" |
	"tool_registry" |
	"competition_benchmark" |
	"vocabulary_registry" |
	"landscape_catalog" |
	"package_registry" |
	"source_host" |
	"metaregistry"

#AuthorityLevel:
	"primary_authority" |
	"community_curated" |
	"aggregator" |
	"secondary_index"

#GovernanceModel:
	"standards_consortium" |
	"academic_jury" |
	"foundation_board" |
	"community_open" |
	"corporate_vendor" |
	"individual"

#CommunityAcceptance:
	"de_jure_standard" |
	"de_facto_anchor" |
	"established_niche" |
	"emerging" |
	"contested" |
	"unassessed"

#AccessModel:   "open_free" | "open_with_registration" | "paywalled_spec" | "freemium" | "mixed"
#Cadence:       "continuous" | "annual" | "biennial" | "periodic" | "ad_hoc" | "static"
#SourceStatus:  "active" | "maintenance_only" | "inactive" | "archived"
#CoverageLevel: "high" | "partial" | "minimal" | "none"

#PublicationSchedule: {
	cadence:              #Cadence
	recurringSeason?:     string & !=""
	colocatedVenue?:      string & !=""
	latestEdition?:       string & !=""
	nextExpectedEdition?: string & !=""
}

#CoverageClaim: {
	target:    string & !="" // D2.x or p:... paradigm ID
	level:     #CoverageLevel
	scopeNote: string & !=""
}

#SourceRelationType:
	"feeds_metadata_into" |
	"aggregates" |
	"competes_with" |
	"complemented_by" |
	"tracks_subset_of" |
	"distinguished_from" |
	"superseded_by" |
	"hosts_source_for"

#SourceEdge: {
	from:       string & !=""
	to:         string & !=""
	type:       #SourceRelationType
	rationale?: string & !=""
}

#KnownGap: {
	target:   string & !=""
	severity: "uncovered" | "under_covered"
	note:     string & !=""
}

#AuthoritySource: {
	id:               string & =~"^[a-z0-9][a-z0-9-]*$"
	name:             string & !=""
	summary:          string & !=""
	sourceKind:       #SourceKind
	authorityLevel:   #AuthorityLevel
	governance:       #GovernanceModel
	status:           #SourceStatus
	accessModel:      #AccessModel
	homepageUrl:      string & =~"^https?://"
	machineEndpoint?: string & =~"^https?://"
	formats:          [string & !="", ...string & !=""]
	apiProtocols:     [string & !="", ...string & !=""]
	metadataLicense?: string & !=""

	// Temporal & Recurring Publication Lifecycle (DCAT 3 aligned)
	foundedYear?:        int & >=1940 & <=2030
	publicationSchedule: #PublicationSchedule
	sourceModifiedAt?:   string & =~"^\\d{4}-\\d{2}-\\d{2}$"
	lastPulledAt?:       string & =~"^\\d{4}-\\d{2}-\\d{2}$"
	snapshotRef?:        string & !=""
	recordedAt:          string & =~"^\\d{4}-\\d{2}-\\d{2}$"

	// Community Acceptance & Normative Weight
	communityAcceptance: #CommunityAcceptance
	acceptanceBasis?:    string & !=""
	if communityAcceptance != "unassessed" {
		acceptanceBasis: string & !=""
	}

	// Coverage Scope & Explicit Blind Spots
	coversArenas:      [...string & !=""]
	coversD2Families:  [...string & =~"^D2\\.[0-9]+$"]
	coverageClaims:    [...#CoverageClaim]
	doesNotCover:      [string & !="", ...string & !=""]
	reconcilerScript?: string & !=""
	differsOn?:        [string]: string

	// G4 Anti-Hallucination Gate (shared discipline with arena entries)
	evidenceKind:    meta.#EvidenceKind
	sourceUrls?:     [...string & =~"^https?://"]
	rationaleStatus: meta.#RationaleStatus
	rationale?:      string
	nonClaims?:      string
	if rationaleStatus == "verified" {
		evidenceKind: "api_checked" | "primary_source_read"
		sourceUrls:   [string & =~"^https?://", ...string & =~"^https?://"]
		rationale:    string & !=""
		nonClaims:    string & !=""
	}
}

metaregistry: {
	schemaVersion: "0.1.0"
	recordedAt:    "2026-12-22"

	sources: [string]: #AuthoritySource
	sources: {
		// ── Tool Registries & Ecosystem Landscapes ──
		"fm-tools": {
			id: "fm-tools", name: "FM-Tools (Formal-Methods Tools)", summary: "Community-maintained schema-validated YAML metadata repository adopted by SV-COMP, Test-Comp, and SAT Competition."
			sourceKind: "tool_registry", authorityLevel: "community_curated", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://fm-tools.sosy-lab.org/", machineEndpoint: "https://gitlab.com/sosy-lab/benchmarking/fm-tools/-/tree/main/data"
			formats: ["yaml", "html"], apiProtocols: ["git-yaml", "static-html"]
			publicationSchedule: { cadence: "continuous", latestEdition: "SV-COMP 2027 data", nextExpectedEdition: "SV-COMP 2028" }
			sourceModifiedAt: "2026-12-05", lastPulledAt: "2026-12-23"
			snapshotRef: "515b06d46c49b0582915c49c7981111ee1163531", recordedAt: "2026-12-23"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Official tool-metadata backbone adopted by SV-COMP, Test-Comp (since 2024), and SAT Competition."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.6", "D2.8"]
			coverageClaims: [
				{ target: "D2.6", level: "partial", scopeNote: "Strong coverage of automated C/Java/SAT verifiers; omits SMT-COMP solvers, Quint/Alloy, and TLA-ts." },
				{ target: "D2.8", level: "partial", scopeNote: "Covers Test-Comp automated test generators/fuzzers; omits JS/TS unit/PBT tools (Vitest, fast-check)." },
				{ target: "p:software-mc", level: "high", scopeNote: "Primary canonical metadata registry for SV-COMP software model checkers." },
			]
			doesNotCover: ["D2.1 RDF/OWL/SHACL", "D2.2 CUE/Pkl/Zod/TypeSpec", "D2.3 TS arch linters", "D2.4 MBSE/policy", "D2.5 Datalog/ASP/QCA", "D2.7 ITPs (Lean/Rocq/AnTT)"]
			reconcilerScript: "scripts/reconcile-fm-tools.mjs"
			differsOn: {
				granularity: "Per-tool reproducible execution metadata (options, Ubuntu pkgs, Zenodo DOI, competition history)."
				scope:       "Automated C/Java/SAT/SV-LIB/MoXI tools rather than web/TS/ontology stacks."
			}
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://fm-tools.sosy-lab.org/schema.html", "https://zenodo.org/records/21829426", "https://gitlab.com/sosy-lab/benchmarking/fm-tools/-/commit/515b06d46c49b0582915c49c7981111ee1163531"]
			rationale: "Schema verified from fm-tools.sosy-lab.org/schema.html and live data/schema.yml; full snapshot (173 tools) pulled into ontology/imported/fm-tools.receipt.json."
			nonClaims: "Archive Zenodo DOI 10.5281/zenodo.18650756 noted separately; 169 unmatched candidate entries (incl. 19 variant hints) remain held in ontology/imported/fm-tools.normalized.json rather than bulk-imported into core. CBMC FM-Tools entry omits C++ and newer non-SV-COMP releases."
		}
		"cncf": {
			id: "cncf", name: "CNCF Landscape", summary: "Cloud Native Computing Foundation interactive YAML ecosystem map (includes OPA and Cedar policy engines)."
			sourceKind: "landscape_catalog", authorityLevel: "community_curated", governance: "foundation_board", status: "active", accessModel: "open_free"
			homepageUrl: "https://landscape.cncf.io/", machineEndpoint: "https://github.com/cncf/landscape"
			formats: ["yaml", "json", "html"], apiProtocols: ["git-yaml", "static-html"]
			publicationSchedule: { cadence: "continuous" }
			recordedAt: "2026-12-22"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Maintained by the Cloud Native Computing Foundation (Linux Foundation) with public PR curation."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.4"]
			coverageClaims: [
				{ target: "D2.4", level: "partial", scopeNote: "Covers cloud-native policy engines (OPA, Cedar); misses MBSE/SysML v2 and Git requirements tools." },
				{ target: "p:policy-as-code", level: "partial", scopeNote: "Strong for K8s/cloud policy tools; omits non-cloud formal policy engines." },
			]
			doesNotCover: ["D2.1 Semantic Web", "D2.3 TS arch linters", "D2.5 Logic programming", "D2.6/D2.7 Formal verification & ITPs"]
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}

		// ── Recurring Formal-Methods Competitions (TOOLympics 2019 primary founding years) ──
		"sat-comp": {
			id: "sat-comp", name: "SAT Competition", summary: "Annual benchmark evaluation of Boolean SAT solvers and proof checkers on DIMACS CNF."
			sourceKind: "competition_benchmark", authorityLevel: "primary_authority", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://satcompetition.github.io/"
			formats: ["html", "yaml"], apiProtocols: ["static-html"]
			foundedYear: 1992
			publicationSchedule: { cadence: "annual", colocatedVenue: "SAT Conference", latestEdition: "SAT Competition 2025" }
			recordedAt: "2026-12-22"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Long-running (since 1992) flagship empirical evaluation of SAT solvers; indexed by FM-Tools."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.6"]
			coverageClaims: [{ target: "p:smt-sat-solvers", level: "partial", scopeNote: "Authoritative for Boolean SAT (DIMACS CNF), not SMT theories." }]
			doesNotCover: ["SMT-LIB solvers", "Higher-order/dependent ITPs", "D2.1–D2.5", "D2.8"]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.sosy-lab.org/research/pub/2019-TACAS.TOOLympics_2019_An_Overview_of_Competitions_in_Formal_Methods.pdf", "https://fm-tools.sosy-lab.org/competitions.html"]
			rationale: "Founding year (1992) verified from TOOLympics 2019 Table 1; FM-Tools integration verified from fm-tools.sosy-lab.org."
			nonClaims: "SAT Competition 2026 edition results not fetched here."
		}
		"casc": {
			id: "casc", name: "CASC (CADE ATP System Competition)", summary: "Annual competition evaluating fully automated first-order and higher-order theorem provers."
			sourceKind: "competition_benchmark", authorityLevel: "primary_authority", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://tptp.org/CASC/"
			formats: ["html"], apiProtocols: ["static-html"]
			foundedYear: 1996
			publicationSchedule: { cadence: "annual", colocatedVenue: "CADE / IJCAR" }
			recordedAt: "2026-12-22"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Flagship annual ATP competition since 1996 (TOOLympics 2019)."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.6", "D2.7"]
			coverageClaims: [{ target: "D2.7", level: "minimal", scopeNote: "Covers automated theorem provers (ATP), not interactive proof assistants like Lean/Rocq/AnTT." }]
			doesNotCover: ["Interactive theorem provers", "Software model checking", "Config/schema validation"]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.sosy-lab.org/research/pub/2019-TACAS.TOOLympics_2019_An_Overview_of_Competitions_in_Formal_Methods.pdf"]
			rationale: "Founding year (1996) verified from TOOLympics 2019 Table 1."
			nonClaims: "Latest post-2019 edition details not freshly pulled."
		}
		"termcomp": {
			id: "termcomp", name: "termCOMP (Termination & Complexity Competition)", summary: "Annual evaluation of automated termination and complexity analyzers (demo 2003, annual since 2004)."
			sourceKind: "competition_benchmark", authorityLevel: "primary_authority", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://termination-portal.org/wiki/Termination_Competition"
			formats: ["html"], apiProtocols: ["static-html"]
			foundedYear: 2004
			publicationSchedule: { cadence: "annual" }
			recordedAt: "2026-12-22"
			communityAcceptance: "established_niche"
			acceptanceBasis: "Continuous annual formal-methods termination benchmark since 2004 (TOOLympics 2019)."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.6"]
			coverageClaims: [{ target: "p:software-mc", level: "minimal", scopeNote: "Specialized termination/complexity slice only (e.g., AProVE)." }]
			doesNotCover: ["General safety/functional verification", "D2.1–D2.5", "D2.7–D2.8"]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.sosy-lab.org/research/pub/2019-TACAS.TOOLympics_2019_An_Overview_of_Competitions_in_Formal_Methods.pdf"]
			rationale: "Founding year (2004, after 2003 demo) verified from TOOLympics 2019."
			nonClaims: "Current-year participant roster not pulled here."
		}
		"smt-comp": {
			id: "smt-comp", name: "SMT-COMP", summary: "Annual comparative evaluation of Satisfiability Modulo Theories (SMT) solvers over SMT-LIB benchmarks."
			sourceKind: "competition_benchmark", authorityLevel: "primary_authority", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://smt-comp.github.io/"
			formats: ["json", "html"], apiProtocols: ["static-html"]
			foundedYear: 2005
			publicationSchedule: { cadence: "annual", colocatedVenue: "CAV / SMT Workshop" }
			recordedAt: "2026-12-22"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Primary annual SMT solver benchmark since 2005; 20-year database (495,180 benchmarks) highlighted at TACAS 2026."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.6"]
			coverageClaims: [{ target: "p:smt-sat-solvers", level: "high", scopeNote: "Authoritative annual benchmark for SMT-LIB solvers (Z3, cvc5, Yices 2, Bitwuzla)." }]
			doesNotCover: ["Pure SAT (covered by SAT Competition)", "Full C/Java verifiers (FM-Tools/SV-COMP)", "ITPs", "D2.1–D2.5"]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.sosy-lab.org/research/pub/2019-TACAS.TOOLympics_2019_An_Overview_of_Competitions_in_Formal_Methods.pdf"]
			rationale: "Founding year (2005) and SMT-LIB goal verified from TOOLympics 2019."
			nonClaims: "2026 solver standings and exact JSON endpoint schema not pulled here."
		}
		"verifythis": {
			id: "verifythis", name: "VerifyThis", summary: "Annual hands-on program-verification competition evaluating usability of logic-based/deductive tools."
			sourceKind: "competition_benchmark", authorityLevel: "primary_authority", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://www.pm.inf.ethz.ch/research/verifythis.html"
			formats: ["html"], apiProtocols: ["static-html"]
			foundedYear: 2011
			publicationSchedule: { cadence: "annual", recurringSeason: "Spring (ETAPS since 2015)", colocatedVenue: "ETAPS" }
			recordedAt: "2026-12-22"
			communityAcceptance: "established_niche"
			acceptanceBasis: "Held annually at FoVeOos 2011, FM 2012, and ETAPS since 2015 (TOOLympics 2019)."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.7"]
			coverageClaims: [{ target: "p:verified-lang", level: "partial", scopeNote: "Tests deductive/interactive usability on shared challenges; not a complete registry of all ITPs." }]
			doesNotCover: ["Automated C/Java model checkers (SV-COMP)", "Config/schema/arch lint tools"]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.sosy-lab.org/research/pub/2019-TACAS.TOOLympics_2019_An_Overview_of_Competitions_in_Formal_Methods.pdf"]
			rationale: "Founding year (2011) and annual ETAPS schedule verified from TOOLympics 2019."
			nonClaims: "Does not maintain a machine-readable tool-metadata YAML catalog like FM-Tools."
		}
		"sv-comp": {
			id: "sv-comp", name: "SV-COMP (Competition on Software Verification)", summary: "Flagship annual automated software verification and witness-validation competition (executed 2011, published TACAS 2012)."
			sourceKind: "competition_benchmark", authorityLevel: "primary_authority", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://sv-comp.sosy-lab.org/"
			formats: ["yaml", "html"], apiProtocols: ["git-yaml", "static-html"]
			foundedYear: 2012
			publicationSchedule: { cadence: "annual", recurringSeason: "Spring (Apr, TACAS/ETAPS)", colocatedVenue: "TACAS / ETAPS", latestEdition: "SV-COMP 2026 / 2027 cycle" }
			recordedAt: "2026-12-22"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Largest automated software verification competition (76 tools in 2024; jury of participating teams; TACAS/ETAPS)."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.6"]
			coverageClaims: [
				{ target: "D2.6", level: "partial", scopeNote: "Definitive benchmark for C/Java/SV-LIB automated verifiers; excludes interactive provers and TS/web tools." },
				{ target: "p:software-mc", level: "high", scopeNote: "Primary annual evaluation with Witness 2.0 validation track." },
			]
			doesNotCover: ["Interactive theorem provers", "TS/JS architecture checks", "Closed-world config schemas", "Semantic Web ontologies"]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.sosy-lab.org/research/pub/2019-TACAS.TOOLympics_2019_An_Overview_of_Competitions_in_Formal_Methods.pdf", "https://fm-tools.sosy-lab.org/competitions.html"]
			rationale: "Founding year (executed 2011, first published TACAS 2012), annual TACAS cadence, and FM-Tools linkage verified."
			nonClaims: "Does not claim to cover non-C/Java ecosystems (e.g., Rust, TS, Python-heavy web stacks)."
		}
		"chc-comp": {
			id: "chc-comp", name: "CHC-COMP (Constrained Horn Clause Competition)", summary: "Annual competition comparing solvers for Constrained Horn Clauses (CHC)."
			sourceKind: "competition_benchmark", authorityLevel: "primary_authority", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://chc-comp.github.io/"
			formats: ["html"], apiProtocols: ["static-html"]
			foundedYear: 2018
			publicationSchedule: { cadence: "annual", colocatedVenue: "HCVS / ETAPS" }
			recordedAt: "2026-12-22"
			communityAcceptance: "established_niche"
			acceptanceBasis: "Recurring ETAPS/HCVS affiliated solver competition (TOOLympics 2019)."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.5", "D2.6"]
			coverageClaims: [{ target: "p:datalog", level: "minimal", scopeNote: "Covers Horn-clause solver backends rather than general Datalog engines like Soufflé/CozoDB." }]
			doesNotCover: ["ASP/Prolog/DMN/QCA", "D2.1–D2.4", "D2.7–D2.8"]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.sosy-lab.org/research/pub/2019-TACAS.TOOLympics_2019_An_Overview_of_Competitions_in_Formal_Methods.pdf"]
			rationale: "CHC-COMP scope and HCVS/ETAPS venue verified from TOOLympics 2019."
			nonClaims: "Post-2019 editions not freshly pulled here."
		}
		"test-comp": {
			id: "test-comp", name: "Test-Comp", summary: "Annual comparative evaluation of automated software test-generation tools (C/Java fuzzing & hybrid symbolic execution)."
			sourceKind: "competition_benchmark", authorityLevel: "primary_authority", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://test-comp.sosy-lab.org/"
			formats: ["yaml", "html"], apiProtocols: ["git-yaml", "static-html"]
			foundedYear: 2019
			publicationSchedule: { cadence: "annual", recurringSeason: "Spring (ETAPS)", colocatedVenue: "FASE / ETAPS", latestEdition: "Test-Comp 2026 / 2027 cycle" }
			recordedAt: "2026-12-22"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Sister competition to SV-COMP sharing FM-Tools metadata and BenchExec infrastructure."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.8"]
			coverageClaims: [{ target: "D2.8", level: "partial", scopeNote: "Covers automated C test generators/fuzzers; excludes JS/TS unit tests, PBT, and API contract testing." }]
			doesNotCover: ["TS/Python/Rust PBT (fast-check, Hypothesis, proptest)", "Unit test runners (Vitest)", "D2.1–D2.7"]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.sosy-lab.org/research/pub/2019-TACAS.TOOLympics_2019_An_Overview_of_Competitions_in_Formal_Methods.pdf", "https://fm-tools.sosy-lab.org/competitions.html"]
			rationale: "Founding year (2019) and FM-Tools adoption verified."
			nonClaims: "Does not cover web/API fuzzing (Schemathesis) or PBT."
		}
		"qcomp": {
			id: "qcomp", name: "QComp (Quantitative Verification Competition)", summary: "Competition evaluating probabilistic, timed, and stochastic model checkers."
			sourceKind: "competition_benchmark", authorityLevel: "primary_authority", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://qcomp.org/"
			formats: ["html"], apiProtocols: ["static-html"]
			foundedYear: 2019
			publicationSchedule: { cadence: "periodic" }
			recordedAt: "2026-12-22"
			communityAcceptance: "established_niche"
			acceptanceBasis: "Cataloged in TOOLympics 2019 for quantitative/probabilistic verification tools."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.6"]
			coverageClaims: [{ target: "p:specialized-mc", level: "partial", scopeNote: "Covers probabilistic/quantitative checkers (e.g., PRISM); omits protocol/actor checkers." }]
			doesNotCover: ["General software MC", "ITPs", "D2.1–D2.5", "D2.8"]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.sosy-lab.org/research/pub/2019-TACAS.TOOLympics_2019_An_Overview_of_Competitions_in_Formal_Methods.pdf"]
			rationale: "Founding year (2019) verified from TOOLympics 2019 Table 1."
			nonClaims: "Recent edition cadence not freshly pulled here."
		}

		// ── Standards Bodies ──
		"w3c": {
			id: "w3c", name: "W3C (World Wide Web Consortium)", summary: "Open standards body publishing royalty-free Technical Reports (RDF, OWL, SHACL, SKOS, JSON-LD, YAML-LD, DCAT 3)."
			sourceKind: "standards_body", authorityLevel: "primary_authority", governance: "standards_consortium", status: "active", accessModel: "open_free"
			homepageUrl: "https://www.w3.org/TR/"
			formats: ["html", "jsonld", "rdf"], apiProtocols: ["rest-json", "static-html"]
			foundedYear: 1994
			publicationSchedule: { cadence: "continuous", latestEdition: "DCAT 3 (2024-01-18) / YAML-LD 1.0 WD (2026-11-29)" }
			sourceModifiedAt: "2026-11-29", recordedAt: "2026-12-22"
			communityAcceptance: "de_jure_standard"
			acceptanceBasis: "Global Web consensus consortium with royalty-free patent policy and Recommendation track."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.1"]
			coverageClaims: [
				{ target: "D2.1", level: "high", scopeNote: "Canonical authority for RDF, RDFS, OWL 2, SPARQL, SKOS, SHACL, JSON-LD, YAML-LD, and DCAT." },
				{ target: "p:open-world-kg", level: "high", scopeNote: "Owns core Semantic Web Recommendation stack." },
			]
			doesNotCover: ["Closed-world config tools (CUE/Pkl)", "Software model checking & ITPs", "Concrete tool implementations/benchmarks"]
			differsOn: {
				access: "Open, free-to-read TRs with royalty-free patent commitments (vs. paywalled ISO PDFs)."
				scope:  "Web & Linked Data specs (vs. enterprise MBSE/BPMN at OMG)."
			}
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.w3.org/TR/vocab-dcat-3/", "https://www.w3.org/TR/yaml-ld-10/"]
			rationale: "DCAT 3 Rec snapshot (2024-01-18) and YAML-LD 1.0 WD (2026-11-29) verified directly."
			nonClaims: "Specifies standards, not a catalog of software implementations."
		}
		"iso": {
			id: "iso", name: "ISO / IEC", summary: "International standards body (e.g., ISO/IEC 21838-2 BFO, ISO/IEC 5962 SPDX, ISO 14040 LCA)."
			sourceKind: "standards_body", authorityLevel: "primary_authority", governance: "standards_consortium", status: "active", accessModel: "paywalled_spec"
			homepageUrl: "https://www.iso.org/"
			formats: ["html"], apiProtocols: ["static-html"]
			foundedYear: 1947
			publicationSchedule: { cadence: "periodic" }
			recordedAt: "2026-12-22"
			communityAcceptance: "de_jure_standard"
			acceptanceBasis: "Treaty/national-body international standards organization."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.1"]
			coverageClaims: [{ target: "p:upper-ontology", level: "partial", scopeNote: "Publishes ISO/IEC 21838 (BFO/DOLCE alignment) as normative specs." }]
			doesNotCover: ["Open machine-readable tool catalogs", "Most OSS verification tools"]
			differsOn: { access: "Mostly paywalled normative PDFs (unlike free W3C TRs)." }
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"omg": {
			id: "omg", name: "OMG (Object Management Group)", summary: "Consortium publishing MBSE and business-process modeling specs (SysML v2, KerML, DMN, BPMN, UML)."
			sourceKind: "standards_body", authorityLevel: "primary_authority", governance: "standards_consortium", status: "active", accessModel: "open_free"
			homepageUrl: "https://www.omg.org/"
			formats: ["html"], apiProtocols: ["static-html"]
			publicationSchedule: { cadence: "periodic" }
			recordedAt: "2026-12-22"
			communityAcceptance: "de_jure_standard"
			acceptanceBasis: "Primary industry standards body for SysML v2/KerML, BPMN 2.0, and DMN."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.4", "D2.5"]
			coverageClaims: [
				{ target: "p:mbse-metamodels", level: "high", scopeNote: "Owns SysML v2 / KerML 1.0 specifications." },
				{ target: "p:decision-tables", level: "high", scopeNote: "Owns DMN / FEEL specifications." },
			]
			doesNotCover: ["Semantic Web (W3C)", "Automated software verifiers (FM-Tools)", "ITPs"]
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}

		// ── Vocabulary / Classification Registries ──
		"spdx": {
			id: "spdx", name: "SPDX License List", summary: "Standard machine-readable software license identifiers and expressions (used by FM-Tools, npm, PyPI, crates.io)."
			sourceKind: "vocabulary_registry", authorityLevel: "primary_authority", governance: "foundation_board", status: "active", accessModel: "open_free"
			homepageUrl: "https://spdx.org/licenses/", machineEndpoint: "https://github.com/spdx/license-list-data"
			formats: ["json", "jsonld", "rdf", "html"], apiProtocols: ["git-yaml", "static-html"]
			publicationSchedule: { cadence: "periodic", latestEdition: "4103e93" }
			sourceModifiedAt: "2026-11-25", lastPulledAt: "2026-12-23"
			snapshotRef: "spdx-license-list:4103e93:745", recordedAt: "2026-12-23"
			communityAcceptance: "de_jure_standard"
			acceptanceBasis: "ISO/IEC 5962 standard license expression vocabulary required across package and verification ecosystems."
			coversArenas: ["arena:meta-verification"], coversD2Families: []
			coverageClaims: []
			doesNotCover: ["Tool capabilities, benchmarks, or taxonomy placement (licenses only)."]
			reconcilerScript: "scripts/pipeline/adapters/spdx.mjs"
			evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://raw.githubusercontent.com/spdx/license-list-data/main/json/licenses.json", "https://spdx.org/licenses/"]
			rationale: "Live SPDX licenses.json (745 IDs, version 4103e93) pulled into ontology/imported/spdx.licenses.json and enforced across all tool spdxLicense expressions."
			nonClaims: "Validates license expression syntax and canonical IDs only; does not verify legal compliance or audit upstream LICENSE files."
		}
		"acm-ccs": {
			id: "acm-ccs", name: "ACM Computing Classification System (2012)", summary: "Poly-hierarchical computing subject ontology with synonym thesaurus and cross-cutting concepts."
			sourceKind: "vocabulary_registry", authorityLevel: "primary_authority", governance: "standards_consortium", status: "active", accessModel: "open_free"
			homepageUrl: "https://www.acm.org/publications/class-2012"
			formats: ["rdf", "html"], apiProtocols: ["static-html"]
			publicationSchedule: { cadence: "static", latestEdition: "ACM CCS 2012" }
			recordedAt: "2026-12-22"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Standard computing research subject ontology referenced by ACM journals and conferences."
			coversArenas: ["arena:meta-verification"], coversD2Families: []
			coverageClaims: []
			doesNotCover: ["Concrete software tools, versions, licenses, or active maintenance status."]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.acm.org/publications/class-2012-intro"]
			rationale: "Poly-hierarchical DAG, synonym thesaurus, and rolled-up cross-cutting concepts verified from ACM CCS 2012 introduction."
			nonClaims: "Subject taxonomy only — rarely updated post-2012; does not track new tools."
		}
		"bartoc": {
			id: "bartoc", name: "BARTOC", summary: "Basic Register of Thesauri, Ontologies & Classifications (aggregates vocabularies in SKOS)."
			sourceKind: "vocabulary_registry", authorityLevel: "community_curated", governance: "community_open", status: "active", accessModel: "open_free"
			homepageUrl: "https://bartoc.org/"
			formats: ["json", "rdf", "html"], apiProtocols: ["rest-json", "static-html"]
			publicationSchedule: { cadence: "continuous" }
			recordedAt: "2026-12-22"
			communityAcceptance: "established_niche"
			acceptanceBasis: "Referenced by FAIRsharing/Bioregistry for controlled vocabulary and SKOS classification discovery."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.1"]
			coverageClaims: [{ target: "p:open-world-kg", level: "partial", scopeNote: "Indexes KOS/vocabularies/classifications, not software verification tools." }]
			doesNotCover: ["Executable verifiers, solvers, linters, and test runners"]
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}

		// ── Package Registries (Live Version & Release Feeds) ──
		"npm": {
			id: "npm", name: "npm Registry", summary: "JavaScript / TypeScript package registry supplying live version, release date, and license metadata."
			sourceKind: "package_registry", authorityLevel: "primary_authority", governance: "corporate_vendor", status: "active", accessModel: "open_free"
			homepageUrl: "https://www.npmjs.com/", machineEndpoint: "https://registry.npmjs.org/"
			formats: ["json"], apiProtocols: ["rest-json"]
			publicationSchedule: { cadence: "continuous" }
			sourceModifiedAt: "2026-12-22", lastPulledAt: "2026-12-23"
			snapshotRef: "npm-registry:2026-12-22:15pkgs", recordedAt: "2026-12-23"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Canonical package distribution registry for Node.js/TypeScript ecosystem."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.2", "D2.3", "D2.8"]
			coverageClaims: [
				{ target: "p:ts-runtime-schema", level: "partial", scopeNote: "Authoritative for package versions/deps, NOT formal semantics or benchmarks." },
				{ target: "p:arch-boundaries", level: "minimal", scopeNote: "Distribution only — no capability or comparison taxonomy." },
			]
			doesNotCover: ["Formal verification semantics, soundness caveats, non-JS tools"]
			reconcilerScript: "scripts/pipeline/run.mjs"
			evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://registry.npmjs.org/zod", "https://registry.npmjs.org/dependency-cruiser", "https://github.com/npm/registry/blob/main/docs/responses/package-metadata.md"]
			rationale: "Live packument REST JSON verified directly via registry.npmjs.org and reconciled into ontology/imported/npm.receipt.json."
			nonClaims: "Covers only the 15 npm-linked packages declared in verification-tools.cue (incl. @biomejs/biome); package metadata does not imply verification soundness."
		}
		"pypi": {
			id: "pypi", name: "PyPI", summary: "Python Package Index supplying package versions, metadata, and SPDX license expressions."
			sourceKind: "package_registry", authorityLevel: "primary_authority", governance: "foundation_board", status: "active", accessModel: "open_free"
			homepageUrl: "https://pypi.org/", machineEndpoint: "https://pypi.org/pypi/"
			formats: ["json"], apiProtocols: ["rest-json"]
			publicationSchedule: { cadence: "continuous" }
			sourceModifiedAt: "2026-12-18", lastPulledAt: "2026-12-23"
			snapshotRef: "pypi:2026-12-18:7pkgs", recordedAt: "2026-12-23"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Canonical package registry maintained by the Python Software Foundation."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.1", "D2.4", "D2.8"]
			coverageClaims: []
			doesNotCover: ["Formal verification semantics, benchmarks, non-Python tools"]
			reconcilerScript: "scripts/pipeline/run.mjs"
			evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://pypi.org/pypi/pyshacl/json", "https://warehouse.pypa.io/api-reference/json.html"]
			rationale: "Live PyPI JSON API pulled for 7 linked Python packages (pyshacl, linkml, pyoxigraph, semgrep, strictdoc, clingo, z3-solver) into ontology/imported/pypi.receipt.json."
			nonClaims: "Covers only the 7 PyPI-linked packages declared in verification-tools.cue; package metadata does not imply verification soundness."
		}
		"crates-io": {
			id: "crates-io", name: "crates.io", summary: "Rust package registry supplying crate versions, dependencies, and license metadata."
			sourceKind: "package_registry", authorityLevel: "primary_authority", governance: "foundation_board", status: "active", accessModel: "open_free"
			homepageUrl: "https://crates.io/", machineEndpoint: "https://crates.io/api/v1/"
			formats: ["json"], apiProtocols: ["rest-json"]
			publicationSchedule: { cadence: "continuous" }
			sourceModifiedAt: "2026-12-16", lastPulledAt: "2026-12-23"
			snapshotRef: "crates-io:2026-12-16:6crates", recordedAt: "2026-12-23"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Official Rust ecosystem crate registry."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.3", "D2.4", "D2.7"]
			coverageClaims: []
			doesNotCover: ["Formal verification semantics, benchmarks, non-Rust tools"]
			reconcilerScript: "scripts/pipeline/run.mjs"
			evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://crates.io/api/v1/crates/cedar-policy", "https://crates.io/policies"]
			rationale: "Live crates.io REST JSON pulled for 6 linked Rust crates (oxigraph-cli, nickel-lang-cli, ast-grep, cedar-policy, cozo, ascent) into ontology/imported/crates-io.receipt.json."
			nonClaims: "Covers only the 6 crates.io-linked crates declared in verification-tools.cue (kcl-lang/kclvm absent on crates.io); crate release age alone does not prove archival."
		}

		// ── Source Code Hosts (Primary Ground-Truth Repos) ──
		"github": {
			id: "github", name: "GitHub", summary: "Primary source-code host carrying canonical READMEs, LICENSE files, release tags, and commit SHAs."
			sourceKind: "source_host", authorityLevel: "primary_authority", governance: "corporate_vendor", status: "active", accessModel: "freemium"
			homepageUrl: "https://github.com/", machineEndpoint: "https://api.github.com/"
			formats: ["json", "yaml", "html"], apiProtocols: ["rest-json", "graphql"]
			publicationSchedule: { cadence: "continuous" }
			sourceModifiedAt: "2026-12-22"
			lastPulledAt: "2026-12-23"
			snapshotRef: "github:2026-12-22:15repos"
			recordedAt: "2026-12-22"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Primary host for most OSS verification, config, and ontology repositories (incl. haha-workbench, CUE, Lean 4, Rattle)."
			coversArenas: ["arena:meta-verification", "arena:modeling-systems"], coversD2Families: []
			coverageClaims: []
			doesNotCover: ["Cross-tool taxonomy or independent benchmark evaluation"]
			reconcilerScript: "scripts/pipeline/adapters/github.mjs"
			evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://api.github.com/"]
			rationale: "Live GitHub REST API pull succeeded via scripts/pipeline/adapters/github.mjs (--use-gh) across 15 Arena #2 repos (15/15 mapped, 0 unmapped keys)."
			nonClaims: "Pulled Arena #2 repos only (15 repos); Arena #1's 36 GitHub repos not yet pulled through github.mjs."
		}
		"gitlab": {
			id: "gitlab", name: "GitLab", summary: "Primary host for SoSy-Lab formal-methods repositories including FM-Tools and SV-Benchmarks."
			sourceKind: "source_host", authorityLevel: "primary_authority", governance: "corporate_vendor", status: "active", accessModel: "freemium"
			homepageUrl: "https://gitlab.com/", machineEndpoint: "https://gitlab.com/api/v4/"
			formats: ["json", "yaml", "html"], apiProtocols: ["rest-json"]
			publicationSchedule: { cadence: "continuous" }
			recordedAt: "2026-12-22"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Hosts FM-Tools canonical YAML repository (sosy-lab/benchmarking/fm-tools)."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.6", "D2.8"]
			coverageClaims: []
			doesNotCover: ["Cross-tool taxonomy or independent benchmark evaluation"]
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}

		// ── Metaregistry & Cross-Domain Registry Anchors ──
		"fairsharing": {
			id: "fairsharing", name: "FAIRsharing", summary: "Curated registry of community standards, databases/repositories, and data policies (University of Oxford)."
			sourceKind: "metaregistry", authorityLevel: "community_curated", governance: "foundation_board", status: "active", accessModel: "open_with_registration"
			homepageUrl: "https://fairsharing.org/"
			formats: ["json", "html"], apiProtocols: ["rest-json", "static-html"]
			publicationSchedule: { cadence: "continuous" }
			recordedAt: "2026-12-22"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Widely cited FAIR standards/database/policy registry cross-referenced by Bioregistry and EOSC."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.1"]
			coverageClaims: []
			doesNotCover: ["Software verification benchmarks, TS linters, ITPs"]
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"re3data": {
			id: "re3data", name: "re3data", summary: "Global registry of research data repositories (Schema v4.0, Aug 2023; editorial-board curated)."
			sourceKind: "metaregistry", authorityLevel: "community_curated", governance: "foundation_board", status: "active", accessModel: "open_free"
			homepageUrl: "https://www.re3data.org/"
			formats: ["html"], apiProtocols: ["rest-json", "static-html"]
			publicationSchedule: { cadence: "continuous", latestEdition: "Metadata Schema v4.0 (2023-06-08)" }
			sourceModifiedAt: "2023-06-08", recordedAt: "2026-12-22"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Global research-data repository registry with second-editor review workflow."
			coversArenas: ["arena:meta-verification"], coversD2Families: []
			coverageClaims: []
			doesNotCover: ["Software tool capabilities, formal verification competitions"]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://gfzpublic.gfz.de/pubman/item/item_5022309_8/component/file_5022681/re3data-schema-documentation-V4-0.pdf"]
			rationale: "Metadata Schema v4.0 date (2023-06-08) and editorial-board curation workflow verified from GFZpublic PDF."
			nonClaims: "Indexes research data repositories, not code-verification tools."
		}
		"bioregistry": {
			id: "bioregistry", name: "Bioregistry", summary: "Open metaregistry aligning external registries via explicit crosswalks (maps_to | import | blacklist)."
			sourceKind: "metaregistry", authorityLevel: "community_curated", governance: "community_open", status: "active", accessModel: "open_free"
			homepageUrl: "https://bioregistry.io/"
			formats: ["json", "jsonld", "yaml", "html"], apiProtocols: ["rest-json", "static-html"]
			publicationSchedule: { cadence: "continuous" }
			recordedAt: "2026-12-22"
			communityAcceptance: "established_niche"
			acceptanceBasis: "Reference metaregistry design pattern for 3-way external registry alignment."
			coversArenas: ["arena:meta-verification"], coversD2Families: []
			coverageClaims: []
			doesNotCover: ["Non-life-science software verification tools (adopted here as a design pattern only)."]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://bioregistry.io/metaregistry/", "https://biopragmatics.github.io/bioregistry/curation/"]
			rationale: "Metaregistry scope and 3-way curation pattern verified from bioregistry.io docs."
			nonClaims: "Domain focus is life-science identifiers — NOT a source of verification-tool records."
		}
		"wikidata": {
			id: "wikidata", name: "Wikidata", summary: "Open collaborative Linked Data knowledge base cross-linking identifiers across registries."
			sourceKind: "metaregistry", authorityLevel: "aggregator", governance: "community_open", status: "active", accessModel: "open_free"
			homepageUrl: "https://www.wikidata.org/"
			formats: ["json", "jsonld", "rdf"], apiProtocols: ["sparql", "rest-json"]
			metadataLicense: "CC0-1.0"
			publicationSchedule: { cadence: "continuous" }
			recordedAt: "2026-12-22"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Global CC0 Linked Data hub connecting DOIs, software, standards, and external registry IDs."
			coversArenas: ["arena:meta-verification"], coversD2Families: ["D2.1"]
			coverageClaims: []
			doesNotCover: ["Authoritative benchmark soundness or guaranteed version freshness (community-edited)."]
			evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}

		// ── Modeling & Simulation Standards Authorities (Arena #2) ──
		"modelica-assoc": {
			id: "modelica-assoc", name: "Modelica Association", summary: "Non-profit consortium governing Modelica, FMI, SSP, and DCP simulation standards."
			sourceKind: "standards_body", authorityLevel: "primary_authority", governance: "standards_consortium", status: "active", accessModel: "open_free"
			homepageUrl: "https://modelica.org/"
			formats: ["html"], apiProtocols: ["static-html"]
			publicationSchedule: { cadence: "periodic" }
			recordedAt: "2026-12-23"
			communityAcceptance: "de_jure_standard"
			acceptanceBasis: "Canonical maintainer of the Modelica acausal modeling language and FMI co-simulation standard."
			coversArenas: ["arena:modeling-systems"], coversD2Families: []
			coverageClaims: []
			doesNotCover: ["Business process BPMN, LCA databases, or formal verification benchmarks"]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://modelica.org/"]
			rationale: "Live homepage verified reachable (title: 'Modelica')."
			nonClaims: "Homepage reachability verified; no machine-readable catalog endpoint pulled in this pass."
		}
		"the-open-group": {
			id: "the-open-group", name: "The Open Group", summary: "Global standards consortium publishing ArchiMate and TOGAF enterprise architecture standards."
			sourceKind: "standards_body", authorityLevel: "primary_authority", governance: "standards_consortium", status: "active", accessModel: "open_free"
			homepageUrl: "https://www.opengroup.org/archimate-forum"
			formats: ["html"], apiProtocols: ["static-html"]
			publicationSchedule: { cadence: "periodic" }
			recordedAt: "2026-12-23"
			communityAcceptance: "de_jure_standard"
			acceptanceBasis: "Owns the ArchiMate enterprise architecture modeling specification."
			coversArenas: ["arena:modeling-systems"], coversD2Families: []
			coverageClaims: []
			doesNotCover: ["Executable ODE/ABM simulation, MFA mass balances, or proof assistants"]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.opengroup.org/archimate-forum"]
			rationale: "Live ArchiMate Forum page verified reachable (title: 'ArchiMate® Forum | www.opengroup.org')."
			nonClaims: "Forum landing page verified; ArchiMate PDF specification text not ingested."
		}
		"ocel-standard": {
			id: "ocel-standard", name: "OCEL Standard (Object-Centric Event Log)", summary: "Community specification for object-centric process-mining event logs (OCEL 2.0)."
			sourceKind: "standards_body", authorityLevel: "community_curated", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://www.ocel-standard.org/"
			formats: ["json", "xml", "html"], apiProtocols: ["static-html"]
			publicationSchedule: { cadence: "periodic" }
			recordedAt: "2026-12-23"
			communityAcceptance: "established_niche"
			acceptanceBasis: "Adopted across academic and OSS process mining tools including PM4Py."
			coversArenas: ["arena:modeling-systems"], coversD2Families: []
			coverageClaims: []
			doesNotCover: ["Simulation solvers, physical conservation equations, or theorem proving"]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.ocel-standard.org/"]
			rationale: "Live OCEL 2.0 homepage verified reachable (title: 'OCEL 2.0 - Object-Centric Event Log 2.0')."
			nonClaims: "Homepage verified; schema artifacts and reference logs not pulled into pipeline."
		}
		"tuwien-stan": {
			id: "tuwien-stan", name: "TU Wien STAN", summary: "Official academic home of STAN (subSTance flow ANalysis) MFA software implementing ONORM S 2096."
			sourceKind: "tool_registry", authorityLevel: "primary_authority", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://www.stan2web.net/"
			formats: ["html"], apiProtocols: ["static-html"]
			publicationSchedule: { cadence: "periodic" }
			recordedAt: "2026-12-23"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Reference desktop freeware for Material Flow Analysis (MFA) uncertainty reconciliation."
			coversArenas: ["arena:modeling-systems"], coversD2Families: []
			coverageClaims: []
			doesNotCover: ["Software architecture, BPMN, general ABM, or formal verification"]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://www.stan2web.net/"]
			rationale: "Live STAN website verified reachable (https://www.stan2web.net/)."
			nonClaims: "Landing page verified only; closed-source freeware version/license not exposed via API."
		}
		"comses-net": {
			id: "comses-net", name: "CoMSES Net / OpenABM", summary: "FAIR international open repository for peer-reviewed agent-based and computational social/ecological models with ODD documentation."
			sourceKind: "tool_registry", authorityLevel: "community_curated", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://www.comses.net/codebases/"
			formats: ["html", "zip", "nlogo", "py"], apiProtocols: ["static-html"]
			publicationSchedule: { cadence: "continuous" }
			recordedAt: "2026-12-25"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Primary FAIR repository for archiving and peer-reviewing reproducible social/ecological ABMs alongside ODD specs."
			coversArenas: ["arena:modeling-systems"], coversD2Families: ["D2.4"]
			coverageClaims: [{ target: "p:abm", level: "high", scopeNote: "Peer-reviewed ABMs with ODD documentation." }]
			doesNotCover: ["Empirical sensor/clickstream datasets, formal software verification, or general npm/PyPI library indexes"]
			evidenceKind: "secondary_only", rationaleStatus: "unverified_seed"
			nonClaims: "Catalog metadata not yet pulled via API; individual model licenses vary per codebase."
		}
		"sociopatterns": {
			id: "sociopatterns", name: "SocioPatterns Datasets", summary: "Open wearable proximity-sensor temporal contact datasets (primary school, high school, workplace, hospital) plus HS13 self-reported diaries/friendships."
			sourceKind: "competition_benchmark", authorityLevel: "primary_authority", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://sociopatterns.org/datasets/"
			formats: ["tsv", "gml", "csv"], apiProtocols: ["static-html"]
			metadataLicense: "CC-BY-NC-SA-3.0"
			publicationSchedule: { cadence: "ad_hoc" }
			recordedAt: "2026-12-25"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Widely cited empirical temporal contact network datasets (Stehle et al. 2011; Mastrandrea et al. 2015)."
			coversArenas: ["arena:modeling-systems"], coversD2Families: ["D2.4", "D2.6"]
			coverageClaims: [{ target: "p:temporal-hypergraph", level: "partial", scopeNote: "Pairwise 20s proximity contacts plus HS13 directed nominations." }]
			doesNotCover: ["Speech direction/content, pedagogical quality, emotional warmth, or multi-month academic trajectories"]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://sociopatterns.org/datasets/primary-school-temporal-network-data/", "https://sociopatterns.org/datasets"]
			rationale: "Verified dataset format (20s intervals), CC-BY-NC-SA licensing, and citations from SocioPatterns dataset pages."
			nonClaims: "MIT workbench code license does NOT cover SocioPatterns data; CC-BY-NC-SA applies separately to downloaded slices."
		}
		"tgb-benchmark": {
			id: "tgb-benchmark", name: "Temporal Graph Benchmark (TGB)", summary: "Open-source benchmark suite for dynamic graphs with strict chronological splits (TGB 1.0, TGB 2.0, TGB-Seq)."
			sourceKind: "competition_benchmark", authorityLevel: "community_curated", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://tgb.complexdatalab.com/"
			formats: ["csv", "python", "json"], apiProtocols: ["static-html", "git-yaml"]
			publicationSchedule: { cadence: "periodic", latestEdition: "TGB 2.0 / TGB-Seq (2025)" }
			recordedAt: "2026-12-25"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Standardized chronological train/val/test protocols preventing future leakage and edge-repetition memorization."
			coversArenas: ["arena:modeling-systems"], coversD2Families: ["D2.6"]
			coverageClaims: [{ target: "p:temporal-hypergraph", level: "partial", scopeNote: "Dynamic link/node prediction benchmarks and strict temporal splits." }]
			doesNotCover: ["Classroom sensor/pedagogy semantics or ABM specification protocols"]
			evidenceKind: "secondary_only", rationaleStatus: "unverified_seed"
			nonClaims: "Indexed from research summaries only; TGB Python loader and dataset licenses not yet pulled locally."
		}
		"oulad": {
			id: "oulad", name: "Open University Learning Analytics Dataset (OULAD)", summary: "Anonymized longitudinal student, module, assessment, and daily VLE clickstream tables (32,593 students, CC-BY 4.0)."
			sourceKind: "competition_benchmark", authorityLevel: "primary_authority", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://archive.ics.uci.edu/dataset/349/open+university+learning+analytics+dataset"
			formats: ["csv", "zip"], apiProtocols: ["static-html"]
			metadataLicense: "CC-BY-4.0"
			publicationSchedule: { cadence: "static", latestEdition: "2013-2014 presentations (Kuzilek et al. 2017)" }
			recordedAt: "2026-12-25"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Open University / UCI reference benchmark (DOI 10.24432/C5KK69; Scientific Data 2017)."
			coversArenas: ["arena:modeling-systems"], coversD2Families: ["D2.6"]
			coverageClaims: [{ target: "p:temporal-hypergraph", level: "minimal", scopeNote: "Multi-month student-resource temporal interaction logs (not physical classroom proximity)." }]
			doesNotCover: ["In-person seating/proximity, teacher-student spoken dialogue, or K-12 primary classrooms"]
			evidenceKind: "secondary_only", rationaleStatus: "unverified_seed"
			nonClaims: "Distance higher-education VLE logs only; download reachability and local SHA-256 receipt verified separately in Phase 3."
		}
		"ednet": {
			id: "ednet", name: "EdNet (Riiid / KAIST)", summary: "Large-scale hierarchical student-item interaction dataset (131M interactions, 784k students, CC-BY-NC 4.0)."
			sourceKind: "competition_benchmark", authorityLevel: "primary_authority", governance: "corporate_vendor", status: "active", accessModel: "open_free"
			homepageUrl: "https://github.com/riiid/ednet"
			formats: ["csv", "zip"], apiProtocols: ["git-yaml", "static-html"]
			metadataLicense: "CC-BY-NC-4.0"
			publicationSchedule: { cadence: "static", latestEdition: "AIED 2020 release" }
			recordedAt: "2026-12-25"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Widely cited hierarchical ITS/knowledge-tracing dataset (Choi et al., AIED 2020)."
			coversArenas: ["arena:modeling-systems"], coversD2Families: ["D2.6"]
			coverageClaims: []
			doesNotCover: ["Physical classroom spatial seating, teacher workload, or commercial reuse (NC license)"]
			evidenceKind: "secondary_only", rationaleStatus: "unverified_seed"
			nonClaims: "Not pulled locally due to multi-GB raw archive size and CC-BY-NC non-commercial restriction."
		}
		"unesco-uis": {
			id: "unesco-uis", name: "UNESCO Institute for Statistics (UIS / ISCED)", summary: "Primary international education statistics & classification authority publishing ISCED 2011 and global PTR/OPRI indicators."
			sourceKind: "standards_body", authorityLevel: "primary_authority", governance: "standards_consortium", status: "active", accessModel: "open_free"
			homepageUrl: "https://uis.unesco.org/"
			formats: ["html", "csv", "json", "pdf"], apiProtocols: ["static-html", "rest-json"]
			publicationSchedule: { cadence: "annual" }
			recordedAt: "2026-12-25"
			communityAcceptance: "de_jure_standard"
			acceptanceBasis: "Official UN statistical agency for ISCED 2011 education levels and SDG 4 indicators (PTR/OPRI)."
			coversArenas: ["arena:modeling-systems"], coversD2Families: []
			coverageClaims: []
			doesNotCover: ["Within-classroom micro-interactions, ABM simulation engines, or software verification tools"]
			evidenceKind: "secondary_only", rationaleStatus: "unverified_seed"
			nonClaims: "Macro annual indicators hide within-school, within-term, and within-class variance."
		}
		"gama-platform": {
			id: "gama-platform", name: "GAMA Platform", summary: "Official home of GAMA spatially explicit 2D/3D/GIS agent-based modeling platform."
			sourceKind: "tool_registry", authorityLevel: "primary_authority", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://gama-platform.org/"
			formats: ["html", "gaml", "svg"], apiProtocols: ["static-html"]
			publicationSchedule: { cadence: "periodic", latestEdition: "2026.12.1" }
			sourceModifiedAt: "2026-12-15", recordedAt: "2026-12-25"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Established open-source spatially explicit ABM platform (GitHub release 2026.12.1 verified 2026-12-15)."
			coversArenas: ["arena:modeling-systems"], coversD2Families: ["D2.4"]
			coverageClaims: [{ target: "p:abm", level: "high", scopeNote: "GAML spatial/GIS/participatory ABM environment." }]
			doesNotCover: ["Formal software verification, non-ABM LCA accounting, or standardized datasets"]
			evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://api.github.com/repos/gama-platform/gama/releases/latest"]
			rationale: "Verified GitHub release 2026.12.1 (2026-12-15) and GPL-3.0 SPDX license via GitHub API."
			nonClaims: "Release metadata checked only; headless GAMA server not executed locally in this workbench."
		}
		"netlogo-center": {
			id: "netlogo-center", name: "NetLogo Center (Northwestern)", summary: "Official home of NetLogo Desktop, NetLogo Web, HubNet Web, and Turtle Universe."
			sourceKind: "tool_registry", authorityLevel: "primary_authority", governance: "academic_jury", status: "active", accessModel: "open_free"
			homepageUrl: "https://www.netlogo.org/"
			formats: ["html", "nlogo", "nlogox"], apiProtocols: ["static-html"]
			publicationSchedule: { cadence: "periodic", latestEdition: "v7.0.4" }
			sourceModifiedAt: "2026-05-01", recordedAt: "2026-12-25"
			communityAcceptance: "de_facto_anchor"
			acceptanceBasis: "Foundational educational & research ABM environment maintained at Northwestern University."
			coversArenas: ["arena:modeling-systems"], coversD2Families: ["D2.4"]
			coverageClaims: [{ target: "p:abm", level: "high", scopeNote: "NetLogo desktop/web participatory models library." }]
			doesNotCover: ["Python/Julia ecosystem integration, formal deductive proofs, or higher-order hypergraph inference"]
			evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://github.com/NetLogo/NetLogo/blob/main/LICENSE", "https://api.github.com/repos/NetLogo/NetLogo"]
			rationale: "Upstream LICENSE and v7.0.4 release verified in Arena #2."
			nonClaims: "Does not track third-party CoMSES extensions or NetLogo Web export parity quirks."
		}
	}

	sourceEdges: [...#SourceEdge]
	sourceEdges: [
		{ from: "fm-tools", to: "sv-comp", type: "feeds_metadata_into", rationale: "FM-Tools stores canonical YAML tool metadata for SV-COMP participants." }
		{ from: "fm-tools", to: "test-comp", type: "feeds_metadata_into", rationale: "FM-Tools stores canonical YAML metadata for Test-Comp participants." }
		{ from: "fm-tools", to: "sat-comp", type: "feeds_metadata_into", rationale: "FM-Tools indexes SAT Competition solver entries." }
		{ from: "smt-comp", to: "fm-tools", type: "complemented_by", rationale: "SMT-COMP evaluates SMT-LIB solvers; FM-Tools covers C/Java/SAT/SV-LIB/MoXI tools." }
		{ from: "verifythis", to: "sv-comp", type: "complemented_by", rationale: "VerifyThis evaluates interactive/deductive usability; SV-COMP evaluates fully automated verifiers." }
		{ from: "casc", to: "verifythis", type: "distinguished_from", rationale: "Automated first/higher-order theorem proving (ATP) vs human-guided deductive verification." }
		{ from: "chc-comp", to: "smt-comp", type: "complemented_by", rationale: "Horn-clause solving vs general SMT-LIB theories." }
		{ from: "qcomp", to: "sv-comp", type: "complemented_by", rationale: "Probabilistic/quantitative models vs reachability/safety/termination on C/Java." }
		{ from: "w3c", to: "iso", type: "distinguished_from", rationale: "Open free royalty-free Web TRs vs national-body (often paywalled) ISO specs." }
		{ from: "w3c", to: "omg", type: "distinguished_from", rationale: "Semantic Web/Linked Data vs MBSE/BPMN/DMN enterprise modeling specs." }
		{ from: "iso", to: "omg", type: "complemented_by" }
		{ from: "spdx", to: "fm-tools", type: "complemented_by", rationale: "SPDX defines license expressions required by FM-Tools YAML." }
		{ from: "gitlab", to: "fm-tools", type: "hosts_source_for", rationale: "Canonical FM-Tools YAML repository is hosted on GitLab." }
		{ from: "github", to: "cncf", type: "hosts_source_for" }
		{ from: "npm", to: "fm-tools", type: "distinguished_from", rationale: "Package distribution metadata (versions/deps) vs formal verification capability metadata." }
		{ from: "fairsharing", to: "re3data", type: "complemented_by", rationale: "Standards/databases/policies vs research data repositories." }
		{ from: "bartoc", to: "fairsharing", type: "complemented_by", rationale: "SKOS vocabularies/classifications vs FAIR standards/policies." }
		{ from: "bioregistry", to: "fairsharing", type: "aggregates", rationale: "Aligns FAIRsharing, re3data, BARTOC, and Identifiers.org via crosswalks." }
		{ from: "comses-net", to: "netlogo-center", type: "complemented_by", rationale: "CoMSES archives peer-reviewed NetLogo/Mesa/GAMA models with ODD documentation." }
		{ from: "gama-platform", to: "netlogo-center", type: "competes_with", rationale: "Spatially explicit GIS/3D GAML ABM vs educational participatory NetLogo/Web." }
		{ from: "sociopatterns", to: "oulad", type: "complemented_by", rationale: "Short 20s physical proximity ticks (1-2d) vs multi-month digital VLE clickstreams." }
		{ from: "tgb-benchmark", to: "sociopatterns", type: "complemented_by", rationale: "Strict chronological eval splits prevent leakage on empirical temporal graphs." }
		{ from: "ednet", to: "oulad", type: "complemented_by", rationale: "Fine-grained mobile ITS question logs (CC-BY-NC 4.0) vs university course clickstreams (CC-BY 4.0)." }
	]

	knownUncoveredGaps: [...#KnownGap]
	knownUncoveredGaps: [
		{ target: "p:unified-config", severity: "uncovered", note: "No unified neutral registry or competition tracks CUE, Pkl, Nickel, Dhall, and Jsonnet side-by-side." }
		{ target: "p:arch-boundaries", severity: "uncovered", note: "No formal registry tracks TS architecture boundary tools (ArchUnitTS, dependency-cruiser, eslint-plugin-boundaries)." }
		{ target: "p:repo-hygiene", severity: "uncovered", note: "Dead-code/lint tools exist on npm/crates.io only — no capability/soundness registry." }
		{ target: "p:ast-security-lint", severity: "uncovered", note: "AST/pattern/taint engines (ast-grep, Semgrep, CodeQL) are fragmented across vendor docs and awesome-lists." }
		{ target: "p:itp", severity: "under_covered", note: "No FM-Tools-equivalent unified YAML registry spans Lean 4, Rocq, AnTT, Isabelle/HOL, Agda, and Idris 2." }
		{ target: "p:boolean-qca", severity: "uncovered", note: "Crisp-set QCA tooling lives in academic papers/R packages without a central verification registry." }
		{ target: "p:pbt", severity: "uncovered", note: "Property-based testing libraries (fast-check, Hypothesis, proptest) lack a cross-language benchmark registry." }
		{ target: "p:mbt-api-fuzz", severity: "uncovered", note: "MBT/OpenAPI fuzz/contract tools lack a unified registry (Test-Comp covers C fuzzers only)." }
	]
}
