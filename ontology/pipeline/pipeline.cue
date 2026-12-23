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

