// Closed CUE schema for Source -> Arena deterministic pipeline receipts.
// Placed in its own package dir (ontology/pipeline/) because CUE requires one package per directory.
//
// Enforces structural epistemic hygiene:
//   - suggestedPool is pinned strictly to "newcomers" (no auto-promotion to "core"!).
//   - snapshotSha256 must be a valid 64-char lowercase hex SHA-256 digest.
//   - field ownership distinguishes upstream_owned vs local_only (local-only never proposed for overwrite).

package pipeline

#MatchMethod:  "external_ref_id" | "canonical_repo_url" | "exact_id_or_alias"
#TriageBucket: "mapped" | "candidate_new" | "excluded" | "needs_human_review"

#FieldDiff: {
	field:         string & !=""
	localValue:    _
	upstreamValue: _
	ownership:     "upstream_owned" | "local_only"
	action:        "propose_update" | "conflict_keep_local" | "no_op"
	// Structural guard: upstream pipeline can NEVER propose overwriting local_only fields
	if ownership == "local_only" {
		action: "conflict_keep_local" | "no_op"
	}
}

#PipelineReceipt: {
	schemaVersion:     "0.1.0"
	sourceId:          string & =~"^[a-z0-9][a-z0-9-]*$"
	arenaId:           string & !=""
	snapshotRef:       string & !=""
	snapshotSha256:    string & =~"^[a-f0-9]{64}$"
	sourceModifiedAt?: string & =~"^\\d{4}-\\d{2}-\\d{2}$"
	lastPulledAt:      string & =~"^\\d{4}-\\d{2}-\\d{2}$"
	isFixture:         bool
	totalScanned:      int & >=0
	unmappedKeyCount:  int & >=0
	unmappedKeys:      [...string & !=""]
	counts: {
		mapped:           int & >=0
		candidateNew:     int & >=0
		excluded:         int & >=0
		needsHumanReview: int & >=0
		conflicts:        int & >=0
		proposedUpdates:  int & >=0
	}
	mapped: [...{
		externalId:  string & !=""
		localId:     string & !=""
		matchMethod: #MatchMethod
		diffs:       [...#FieldDiff]
	}]
	candidateNew: [...{
		externalId:     string & !=""
		name:           string & !=""
		suggestedPool:  "newcomers" // Structurally forbids auto-promoting to "core"
		spdxLicense:    string & !=""
		variantHint?:   string & !=""
		inputLanguages: [...string]
		repositoryUrl?: string & =~"^https?://"
		projectUrl?:    string & =~"^https?://"
	}]
	excluded: [...{
		externalId: string & !=""
		localId?:   string & !=""
		reason:     string & !=""
	}]
	needsHumanReview: [...{
		externalId: string & !=""
		reason:     string & !=""
		candidates: [string & !="", ...string & !=""]
	}]
	hygieneWarnings: [...string]
	// 4A (mechanical, zero human typing): auto-emitted provenance & detected disagreements
	autoProvenance?: [...#AutoProvenance]
	openConflicts?:  [...#AutoConflict]
}

#AutoProvenance: {
	subjectId:   string & !=""
	field:       string & !=""
	value:       _
	state:       "confirmed" | "proposed"
	sourceId:    string & =~"^[a-z0-9][a-z0-9-]*$"
	snapshotRef: string & !=""
	recordedAt:  string & =~"^\\d{4}-\\d{2}-\\d{2}$"
}

#AutoConflict: {
	subjectId:     string & !=""
	field:         string & !=""
	sourceId:      string & =~"^[a-z0-9][a-z0-9-]*$"
	snapshotRef:   string & !=""
	localValue:    _
	upstreamValue: _
	ownership:     "upstream_owned" | "local_only"
}

// ── Pipeline Stage & Adapter Self-Ontology (keeps receipts grounded in live scripts) ──

#PipelineStage: {
	id:           string & !=""
	order:        int & >=1
	name:         string & !=""
	summary:      string & !=""
	inputs:       [string & !="", ...string & !=""]
	outputs:      [string & !="", ...string & !=""]
	owner:        "deterministic_code" | "human_review"
	failureModes: [string & !="", ...string & !=""]
	nonClaims:    string & !=""
}

#PipelineAdapter: {
	id:               string & !=""
	name:             string & !=""
	scriptPath:       string & !=""
	sourceId:         string & =~"^[a-z0-9][a-z0-9-]*$"
	supportsArenas:   [string & !="", ...string & !=""]
	matchMethods:     [...#MatchMethod]
	failureModes:     [string & !="", ...string & !=""]
	nonClaims:        string & !=""
}

#PipelineEdge: {
	from:       string & !=""
	to:         string & !=""
	type:       "feeds_stage" | "adapts_source" | "verifies_receipt"
	rationale?: string
}

catalog: {
	schemaVersion: "0.1.0"
	recordedAt:    "2026-12-24"
	stages: [string]: #PipelineStage
	stages: {
		"stage:fetch": {
			id: "stage:fetch", order: 1, name: "1. Fetch Snapshot",
			summary: "Downloads raw upstream archive or API response (or loads local fixture dir) without mutating curated CUE files.",
			inputs: ["source endpoint or --dir"], outputs: ["raw snapshot dir", "snapshotRef", "SHA-256"],
			owner: "deterministic_code",
			failureModes: ["HTTP 403/429 rate limit", "upstream schema rename", "network unavailable"],
			nonClaims: "Fetching known externalRefs is distinct from discovering unknown tools in the wild.",
		}
		"stage:normalize": {
			id: "stage:normalize", order: 2, name: "2. Normalize Records",
			summary: "Maps heterogeneous upstream JSON/YAML fields onto uniform normalized records, capturing unmappedKeys explicitly.",
			inputs: ["raw snapshot dir"], outputs: ["*.normalized.json", "unmappedKeys[]"],
			owner: "deterministic_code",
			failureModes: ["dropped upstream key", "malformed SPDX string", "monorepo fork ambiguity"],
			nonClaims: "Normalization never infers missing domain semantics or maturity claims.",
		}
		"stage:match": {
			id: "stage:match", order: 3, name: "3. Three-Way Match",
			summary: "Matches normalized records to local arena entries via external_ref_id, canonical_repo_url, or exact_id_or_alias.",
			inputs: ["normalized records", "arena JSON"], outputs: ["mapped | candidateNew | excluded | needsHumanReview"],
			owner: "deterministic_code",
			failureModes: ["URL collision across two entries", "renamed repo or alias drift"],
			nonClaims: "Ambiguous matches always escalate to needs_human_review rather than guessing.",
		}
		"stage:diff": {
			id: "stage:diff", order: 4, name: "4. Field Diff & Ownership",
			summary: "Compares matched fields strictly respecting upstream_owned vs local_only ownership guards.",
			inputs: ["mapped pairs"], outputs: ["#FieldDiff[]"],
			owner: "deterministic_code",
			failureModes: ["local curation accidentally flagged overwrite (blocked by CUE guard)"],
			nonClaims: "Upstream never overwrites local_only fields like rationale or nonClaims.",
		}
		"stage:emit-4a": {
			id: "stage:emit-4a", order: 5, name: "5. Emit 4A Receipt",
			summary: "Deterministically emits autoProvenance and openConflicts directly onto *.receipt.json (zero human typing).",
			inputs: ["mapped diffs", "triage buckets"], outputs: ["*.receipt.json"],
			owner: "deterministic_code",
			failureModes: ["missing snapshotSha256", "stale receipt date"],
			nonClaims: "4A reconciliation records disagreements; it never resolves normative trade-offs.",
		}
		"stage:review-4b": {
			id: "stage:review-4b", order: 6, name: "6. Human 4B Review",
			summary: "Sparse human/decision review resolving forks, collisions, newcomer graduation, and trade-off cards.",
			inputs: ["needsHumanReview[]", "openConflicts[]"], outputs: ["sensemaking CUE records", "curated PR"],
			owner: "human_review",
			failureModes: ["review backlog accumulating unpulled/forked items"],
			nonClaims: "Never auto-executed by pipeline scripts.",
		}
	}
	adapters: [string]: #PipelineAdapter
	adapters: {
		"padp:fm-tools": {
			id: "padp:fm-tools", name: "FM-Tools Adapter", scriptPath: "scripts/pipeline/adapters/fm-tools.mjs",
			sourceId: "fm-tools", supportsArenas: ["arena:meta-verification"],
			matchMethods: ["external_ref_id", "exact_id_or_alias"],
			failureModes: ["monorepo tool forks (9 flagged)", "YAML schema drift"],
			nonClaims: "Covers SV-COMP/Test-Comp automated C/Java/SAT tools, not ontology/TS/config stacks.",
		}
		"padp:npm": {
			id: "padp:npm", name: "npm Registry Adapter", scriptPath: "scripts/pipeline/adapters/npm.mjs",
			sourceId: "npm", supportsArenas: ["arena:meta-verification", "arena:modeling-systems"],
			matchMethods: ["external_ref_id", "exact_id_or_alias"],
			failureModes: ["missing repository metadata", "unlicensed package"],
			nonClaims: "npm download metadata is not proof of formal soundness.",
		}
		"padp:pypi": {
			id: "padp:pypi", name: "PyPI Registry Adapter", scriptPath: "scripts/pipeline/adapters/pypi.mjs",
			sourceId: "pypi", supportsArenas: ["arena:meta-verification", "arena:modeling-systems"],
			matchMethods: ["external_ref_id", "exact_id_or_alias"],
			failureModes: ["ambiguous license classifiers", "missing SPDX expression"],
			nonClaims: "PyPI package classifiers vary in accuracy across releases.",
		}
		"padp:crates-io": {
			id: "padp:crates-io", name: "crates.io Registry Adapter", scriptPath: "scripts/pipeline/adapters/crates-io.mjs",
			sourceId: "crates-io", supportsArenas: ["arena:meta-verification"],
			matchMethods: ["external_ref_id", "exact_id_or_alias"],
			failureModes: ["API User-Agent requirement", "yanked crate versions"],
			nonClaims: "Covers Rust crates only.",
		}
		"padp:github": {
			id: "padp:github", name: "GitHub Adapter", scriptPath: "scripts/pipeline/adapters/github.mjs",
			sourceId: "github", supportsArenas: ["arena:meta-verification", "arena:modeling-systems"],
			matchMethods: ["canonical_repo_url", "external_ref_id"],
			failureModes: ["anonymous 403 rate limit (use --use-gh)", "multi-tool repo URL collisions"],
			nonClaims: "GitHub star/release activity does not equal mature usability.",
		}
		"padp:spdx": {
			id: "padp:spdx", name: "SPDX License List Adapter", scriptPath: "scripts/pipeline/adapters/spdx.mjs",
			sourceId: "spdx", supportsArenas: ["arena:meta-verification", "arena:modeling-systems"],
			matchMethods: ["exact_id_or_alias"],
			failureModes: ["non-SPDX prose license strings"],
			nonClaims: "License ID validation is not legal compatibility advice.",
		}
	}
	edges: [...#PipelineEdge]
	edges: [
		{ from: "stage:fetch", to: "stage:normalize", type: "feeds_stage" },
		{ from: "stage:normalize", to: "stage:match", type: "feeds_stage" },
		{ from: "stage:match", to: "stage:diff", type: "feeds_stage" },
		{ from: "stage:diff", to: "stage:emit-4a", type: "feeds_stage" },
		{ from: "stage:emit-4a", to: "stage:review-4b", type: "feeds_stage" },
		{ from: "padp:fm-tools", to: "stage:fetch", type: "adapts_source" },
		{ from: "padp:npm", to: "stage:fetch", type: "adapts_source" },
		{ from: "padp:pypi", to: "stage:fetch", type: "adapts_source" },
		{ from: "padp:crates-io", to: "stage:fetch", type: "adapts_source" },
		{ from: "padp:github", to: "stage:fetch", type: "adapts_source" },
		{ from: "padp:spdx", to: "stage:normalize", type: "verifies_receipt" },
	]
}
