// Layer 4 (Make Sense): Closed CUE schema for epistemic evaluation, field-level provenance,
// paraconsistent conflicts (Belnap 4-valued logic), structured trade-off cards, and reasoning traces.
// Placed in its own package directory (ontology/sensemaking/) because CUE forbids two packages per dir.
//
// Disjoint from:
//   - Layer 1 (What):  ontology/meta/registry.cue + ontology/arenas/*.cue
//   - Layer 2 (Where): ontology/sources/sources.cue
//   - Layer 3 (How):   ontology/pipeline/pipeline.cue + scripts/pipeline/

package sensemaking

import "intuituilabs.dev/haha-workbench/ontology/meta"

// Belnap 4-valued epistemic state: keeps contradiction first-class instead of forcing false booleans.
#EpistemicState: "supported" | "refuted" | "both_conflict" | "unknown"

// 5 disjoint reasoning modes (never pretend one mode verifies every job).
#ReasoningMode: "deductive" | "empirical" | "abductive" | "analogical" | "dialectical"

#ConflictStatus:
	"open" |
	"resolved_keep_local" |
	"resolved_take_upstream" |
	"resolved_split_entry" |
	"resolved_deferred"

// 1. Field-level PROV-O-lite claim provenance
#ClaimRecord: {
	id:             string & =~"^claim:[a-zA-Z0-9._:-]+$"
	subjectId:      string & !=""
	field:          string & !=""
	value:          _
	epistemicState: #EpistemicState
	reasoningMode:  #ReasoningMode
	evidenceKind:   meta.#EvidenceKind
	sourceId:       string & =~"^[a-z0-9][a-z0-9-]*$"
	snapshotRef:    string & !=""
	recordedAt:     string & =~"^\\d{4}-\\d{2}-\\d{2}$"
	verifierRef?:   string & !=""
	nonClaims?:     string & !=""

	// Hard guard: "supported" requires API/primary evidence and explicit nonClaims
	if epistemicState == "supported" {
		evidenceKind: "api_checked" | "primary_source_read"
		nonClaims:    string & !=""
	}
}

// 2. Typed multi-authority disagreement & resolution
#ConflictPosition: {
	sourceId:    string & !=""
	snapshotRef: string & !=""
	value:       _
	note?:       string & !=""
}

#ConflictRecord: {
	id:               string & =~"^conflict:[a-z0-9._:-]+$"
	subjectId:        string & !=""
	field:            string & !=""
	positions:        [#ConflictPosition, #ConflictPosition, ...#ConflictPosition]
	status:           #ConflictStatus
	resolutionBasis?: string & !=""
	decidedBy?:       "human" | "policy_rule"
	decidedAt?:       string & =~"^\\d{4}-\\d{2}-\\d{2}$"

	// Hard guard: cannot mark a conflict resolved without basis, actor, and date
	if status != "open" {
		resolutionBasis: string & !=""
		decidedBy:       "human" | "policy_rule"
		decidedAt:       string & =~"^\\d{4}-\\d{2}-\\d{2}$"
	}
}

// 3. Toulmin-lite comparative trade-off card
#TradeoffDimension: {
	name:    string & !=""
	winner?: string & !=""
	notes:   string & !=""
}

#TradeoffCard: {
	id:              string & =~"^tradeoff:[a-z0-9._:-]+$"
	question:        string & !=""
	candidates:      [string & !="", string & !="", ...string & !=""]
	dimensions:      [#TradeoffDimension, ...#TradeoffDimension]
	winsWhen:        [string & !="", ...string & !=""]
	failsWhen:       [string & !="", ...string & !=""]
	rebuttals:       [...string & !=""]
	evidenceKind:    meta.#EvidenceKind
	rationaleStatus: meta.#RationaleStatus
	sourceUrls?:     [...string & =~"^https?://"]
	nonClaims:       string & !=""
	recordedAt:      string & =~"^\\d{4}-\\d{2}-\\d{2}$"

	// Hard G4 guard: verified cards require API/primary evidence and sourceUrls
	if rationaleStatus == "verified" {
		evidenceKind: "api_checked" | "primary_source_read"
		sourceUrls:   [string & =~"^https?://", ...string & =~"^https?://"]
	}
}

// 4. Compact auditable reasoning trace for load-bearing decisions
#ReasoningTrace: {
	id:                  string & =~"^trace:[a-z0-9._:-]+$"
	question:            string & !=""
	mode:                #ReasoningMode
	premises:            [string & !="", ...string & !=""]
	competingHypotheses: [string & !="", ...string & !=""]
	falsifier:           string & !=""
	verifierCommand?:    string & !=""
	conclusion:          string & !=""
	epistemicState:      #EpistemicState
	nonClaims:           string & !=""
	recordedAt:          string & =~"^\\d{4}-\\d{2}-\\d{2}$"
}

#SensemakingBundle: {
	schemaVersion: "0.1.0"
	arenaId:       string & !=""
	recordedAt:    string & =~"^\\d{4}-\\d{2}-\\d{2}$"
	claims:        [string]: #ClaimRecord
	conflicts:     [string]: #ConflictRecord
	tradeoffs:     [string]: #TradeoffCard
	traces:        [string]: #ReasoningTrace
}
