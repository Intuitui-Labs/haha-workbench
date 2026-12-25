// Closed CUE schema for decoupled Visual Craft Manifests (Layer M).
// Validates skeleton/notation linkage, spatial rationale, nested temporal scaffolding,
// decoupled motion/playback honesty, and human-approval escalation boundaries.

package skins

#TemporalLevel: "second" | "minute" | "hour" | "day" | "week" | "month" | "year"

#SpatialArchetype:
	"floor_plan" |
	"split_corridor" |
	"capacity_boundary" |
	"concentric_orbit" |
	"side_by_side_layers" |
	"timeline_strip" |
	"flow_network" |
	"custom_map"

#VisualRendererKind: "svg_inline" | "svg_skin_scene" | "canvas" | "html_scene"
#TemporalMode:       "static" | "snapshot_compare" | "continuous_nested" | "bitemporal_events"
#MotionMode:         "none" | "ambient_only" | "data_driven"
#VisualReviewStatus: "draft" | "needs_human_review" | "human_approved"

#DesignRationale: {
	whyChosen:           string & !=""
	preserves:           [string & !="", ...string & !=""]
	doesNotClaim:        [string & !="", ...string & !=""]
	rejectedAlternative: string & !=""
}

#DomainCycleSpec: {
	id:             string & =~"^[a-z0-9][a-z0-9-]*$"
	label:          string & !=""
	parentLevel:    #TemporalLevel
	childLevel:     #TemporalLevel
	countPerParent: number & >0
	exact:          bool
	note?:          string
}

#NotationCrosswalkKind: "registered_source" | "arena_entry" | "academic_literature" | "internal_workbench"

#NotationCrosswalkEntry: {
	kind: #NotationCrosswalkKind
	ref:  string & !=""
}

#VisualCraftManifest: {
	schemaVersion:      "0.1"
	id:                 string & =~"^[a-z0-9][a-z0-9-]*$"
	title:              string & !=""
	skeletonRef:        string & !=""
	notationRefs:       [string & !="", ...string & !=""]
	notationCrosswalk?: [string]: #NotationCrosswalkEntry
	spatial: {
		metaphor:  string & !=""
		archetype: #SpatialArchetype
		regions:   [string & !="", ...string & !=""]
		rationale: #DesignRationale
	}
	dressing: {
		renderer:                #VisualRendererKind
		artifactPath:            string & !=""
		skinId?:                 string & =~"^[a-z0-9][a-z0-9-]*$"
		humanLabelCheckRequired: bool
		rationale:               #DesignRationale
	}
	temporality: {
		mode:                 #TemporalMode
		activeLevels:         [...#TemporalLevel]
		domainCycles?:        [...#DomainCycleSpec]
		linkedChangeEventIds?: [...string & !=""]
		rationale:            #DesignRationale
		if mode == "static" {
			activeLevels: []
		}
		if mode != "static" {
			activeLevels: [#TemporalLevel, ...#TemporalLevel]
		}
	}
	motion: {
		mode:                  #MotionMode
		enabled:               bool
		boundTimeLevel?:       #TemporalLevel
		playbackDurationSec?:  number & >0
		loop?:                 bool
		reducedMotionFallback: string & !=""
		ambientNotes?:         string
		rationale:             #DesignRationale
		if mode == "none" {
			enabled: false
		}
		if mode == "data_driven" {
			boundTimeLevel:      #TemporalLevel
			playbackDurationSec: number & >0
		}
	}
	review: {
		status:        #VisualReviewStatus
		reviewer?:     string & !=""
		reviewedAt?:   string & =~"^[0-9]{4}-[0-9]{2}-[0-9]{2}"
		openQuestions?: [...string & !=""]
		if status == "human_approved" {
			reviewer:   string & !=""
			reviewedAt: string & =~"^[0-9]{4}-[0-9]{2}-[0-9]{2}"
		}
	}
}
