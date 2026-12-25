// Provisional Layer M schema for Semiotics (Morris 3-branch split), Peircean sign modes,
// Bertin visual-variable scale-to-channel mapping, and Umwelt/perceptive-range framing.

package foundations

#MorrisBranch: "syntactics" | "semantics" | "pragmatics"

#PeirceSignMode: "icon" | "index" | "symbol"

#DataScale:
	"nominal" |
	"ordinal" |
	"interval" |
	"ratio" |
	"epistemic_certainty"

#ChannelId: "colour" | "shape" | "posture" | "count" | "ink" | "position" | "motion"

#VisualChannelRule: {
	channel:          #ChannelId
	primaryScale:     #DataScale
	allowedScales:    [#DataScale, ...#DataScale]
	cvdSafeAlone:     bool
	dualEncodingHint?: string & !=""
	nonClaims:        string & !=""
	if !cvdSafeAlone {
		dualEncodingHint: string & !=""
	}
}

#PerceptiveRange: "sub_perceptive_micro" | "natural_meso" | "emergent_macro"

#UmweltFrameSpec: {
	id:              string & =~"^umwelt:[a-z0-9-]+$"
	range:           #PerceptiveRange
	compressionNote: string & !=""
	droppedDetail:   string & !=""
	nonClaims:       string & !=""
}

#PragmaticContract: {
	purpose:  string & !=""
	forWhom:  string & !=""
	nonClaims: string & !=""
}
