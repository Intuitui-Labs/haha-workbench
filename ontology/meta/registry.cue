// Universal, domain-agnostic Meta-Ontology Base Schema for any finite, slowly moving arena
// (e.g., verification-tools, mathematics, waste-mfa, business-process, education).
//
// Adopts proven real-world metadata patterns:
//   - FM-Tools YAML (id, name, urls, spdx_license_identifier, versions, input_languages, techniques)
//   - CodeMeta v3 / Schema.org (aliases, repository/project URLs, DOI)
//   - ACM CCS 2012 (poly-hierarchical multi-parent DAG via d3Paradigms[] + alias thesaurus)
//   - Bioregistry (3-way external catalog reconciliation: mapped | imported | excluded)
//
// Separates:
//   - Existence vs. mature usability (pool: core | newcomers | archived)
//   - Evidence quality vs. confident prose (evidenceKind anti-hallucination gate G4)
//   - Indexing depth (D1–D5 hard cap) vs. domain-specific axes (e.g. VerificationTier V0–V4+)

package meta

#IndexingDepth:   "D1" | "D2" | "D3" | "D4" | "D5"
#Pool:            "core" | "newcomers" | "archived"
#Maturity:        "preview" | "active" | "mature" | "maintenance_only" | "unmaintained" | "archived"
#EvidenceKind:    "api_checked" | "primary_source_read" | "secondary_only" | "unverified_seed"
#RationaleStatus: "verified" | "unverified_seed"

#InclusionBasis:
	"active_dep" |
	"interop_format" |
	"domain_standard" |
	"strength_neighbor" |
	"reference_benchmark" |
	"anti_pattern_warning" |
	"sibling_repo"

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
	"implements_dev_support" |
	"kernel_of" |
	"backend_of" |
	"bridges_to" |
	"alias_of" |
	"renamed_from" |
	"superseded_by" |
	"variant_of"

#ReconciliationStatus: "mapped" | "imported" | "excluded"

// catalog ID is cross-checked against ontology/meta/sources.cue by tests/ontology.registry.test.ts
// so there is only ONE authoritative list of external registries (no duplicated enum drift).
#ExternalRef: {
	catalog:        string & =~"^[a-z0-9][a-z0-9-]*$"
	externalId:     string & !=""
	status:         #ReconciliationStatus
	url?:           string & =~"^https?://"
	lastCheckedAt?: string & =~"^\\d{4}-\\d{2}-\\d{2}$"
	reason?:        string & !=""
	if status == "excluded" {
		reason: string & !=""
	}
}

#GraduationCriteria: {
	spdxLicenseVerified: bool
	maintainedOrTagged:  bool
	primarySourceAudit:  bool
	empiricalCheck:      bool
}

#D2Family: {
	id:      string & =~"^D2\\.[0-9]+$"
	name:    string & !=""
	summary: string & !=""
}

#D3Paradigm: {
	id:         string & =~"^p:[a-z0-9-]+$"
	name:       string & !=""
	d2Families: [string & =~"^D2\\.[0-9]+$", ...string & =~"^D2\\.[0-9]+$"]
	summary:    string & !=""
}

// Extensible field block for arena definitions to embed and close with domain-specific fields.
#RegistryEntryBase: {
	id:             string & =~"^[a-z0-9][a-z0-9._:-]*$"
	name:           string & !=""
	summary:        string & !=""
	aliases?:       [...string & !=""]
	renamedFrom?:   [...string & !=""]
	projectUrl?:    string & =~"^https?://"
	repositoryUrl?: string & =~"^https?://"
	doi?:           string & =~"^10\\.[0-9]{4,9}/\\S+$"

	// Poly-hierarchical D1–D5 placement (hard cap: D5; multi-parent D3 DAG allowed)
	d1Arena:     string & !=""
	d2Family:    string & =~"^D2\\.[0-9]+$"
	d3Paradigms: [string & !="", ...string & !=""]
	depth:       #IndexingDepth

	// Disjoint lifecycle axes (existence != mature usability)
	pool:     #Pool
	maturity: #Maturity

	// Freshness & Anti-Hallucination Claim Binding (G4)
	latestVersion?:     string & !=""
	releaseDate?:       string & =~"^\\d{4}-\\d{2}-\\d{2}$"
	recordedAt:         string & =~"^\\d{4}-\\d{2}-\\d{2}$"
	evidenceKind:       #EvidenceKind
	sourceUrls?:        [...string & =~"^https?://"]
	rationaleStatus:    #RationaleStatus
	rationale?:         string
	inclusionBasis?:    #InclusionBasis
	nonClaims?:         string
	distinguishedFrom?: [...string & !=""]
	differsOn?:         [string]: string

	// Bioregistry-style 3-way external catalog references
	externalRefs?: [...#ExternalRef]

	// Optional explicit graduation checklist for newcomers -> core promotion
	graduation?: #GraduationCriteria

	// Hard G4 rule: "verified" REQUIRES primary/API evidence, source URL, inclusionBasis, rationale, and nonClaims
	if rationaleStatus == "verified" {
		evidenceKind:   "api_checked" | "primary_source_read"
		sourceUrls:     [string & =~"^https?://", ...string & =~"^https?://"]
		rationale:      string & !=""
		inclusionBasis: #InclusionBasis
		nonClaims:      string & !=""
	}

	// Hard graduation guard: preview/unmaintained/archived items CANNOT sit in the mature core pool
	if pool == "core" {
		maturity: "active" | "mature" | "maintenance_only"
	}
	if pool == "archived" {
		maturity: "unmaintained" | "archived"
	}
	...
}

// Strictly closed base record for standalone arenas with no extra fields.
#RegistryEntry: close(#RegistryEntryBase)

#TypedEdge: {
	from:       string & !=""
	to:         string & !=""
	type:       #RelationType
	rationale?: string
}
