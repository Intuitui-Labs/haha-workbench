// Closed CUE schema for VisualSkin v0.2 (4-channel visual dressing grammar)
// and canonical registry of built-in skin packs with SVG provenance & nonClaims.

package skins

#EpistemicMark:  "measured" | "reported" | "estimated" | "modelled" | "gap"
#LayoutMode:     "cascade-tb" | "flow-lr" | "stacked-cards" | "strip-lr" | "strip-tb"
#VisualChannel:  "colour" | "posture" | "count" | "ink"
#MarkFrameStyle: "cardless" | "medallion" | "flag" | "pill" | "frame"
#EdgeMarkerKind: "arrow" | "open" | "diamond" | "dot" | "flag" | "none"
#EdgeCurveKind:  "smooth" | "arc" | "loop" | "orthogonal"
#RationaleStatus: "verified" | "unverified_seed"

#SkinPackEntry: {
	id:              string & =~"^[a-z0-9][a-z0-9-]*$"
	schemaVersion:   "0.1" | "0.2"
	name:            string & !=""
	filePath:        string & !=""
	layoutMode:      #LayoutMode
	targetDomains:   [string & !="", ...string & !=""]
	channelsUsed:    [#VisualChannel, ...#VisualChannel]
	iconProvenance:  string & !=""
	license:         string & !=""
	nonClaims:       string & !=""
	rationaleStatus: #RationaleStatus
}

#SkinEdge: {
	from:       string & !=""
	to:         string & !=""
	type:       "uses_channel" | "dresses_domain" | "extends_grammar"
	rationale?: string
}

registry: {
	schemaVersion: "0.1.0"
	recordedAt:    "2026-12-24"
	channels: {
		"ch:colour": {
			id: "ch:colour", name: "Colour (What)",
			summary: "Semantic hue identifying entity/material/ontology kind; always paired with shape for CVD safety.",
		}
		"ch:posture": {
			id: "ch:posture", name: "Posture (State / Action)",
			summary: "Overlay glyph, rotation, opacity, or dashed ring showing waiting, active, verified, quarantined, archived, or rule state.",
		}
		"ch:count": {
			id: "ch:count", name: "Count (How Much — ISOTYPE)",
			summary: "Repeated same-size mini-marks with explicit unit tag ('never a bigger mark; more marks').",
		}
		"ch:ink": {
			id: "ch:ink", name: "Ink (How Sure)",
			summary: "Solid = measured/primary, wash = reported, diagonal hatch = estimated/seed, dotted = modelled, broken line = gap.",
		}
	}
	packs: [string]: #SkinPackEntry
	packs: {
		"waste-illustrated": {
			id: "waste-illustrated", schemaVersion: "0.2", name: "Illustrated Actors Skin",
			filePath: "examples/waste-design-demo/skin.illustrated.json",
			layoutMode: "stacked-cards",
			targetDomains: ["dom:waste-mfa"],
			channelsUsed: ["colour", "posture", "count", "ink"],
			iconProvenance: "Real v2 actor SVG drawings from uploaded Waste_design_plan-k4vcmd.html (#who, L234); legacy v1 tank/cascade drawings intentionally purged.",
			license: "MIT (project demo asset)",
			nonClaims: "Actor icons stand in for categories, not physical footprints or exact island-wide tonnages.",
			rationaleStatus: "verified",
		}
		"knowledge-craft": {
			id: "knowledge-craft", schemaVersion: "0.2", name: "Knowledge Craft Atlas",
			filePath: "examples/knowledge-craft-skin/skin.knowledge-craft.json",
			layoutMode: "flow-lr",
			targetDomains: ["arena:meta-verification", "arena:modeling-systems", "ontology:workbench", "ontology:pipeline", "ontology:skins"],
			channelsUsed: ["colour", "posture", "count", "ink"],
			iconProvenance: "Original project SVG line art authored in examples/knowledge-craft-skin/skin.knowledge-craft.json.",
			license: "MIT",
			nonClaims: "Editorial stamps (compass, prism, map, wrench, loom, ledger, port, gear) represent formal kinds — not rankings or empirical proof.",
			rationaleStatus: "verified",
		}
		"engineering-blueprint": {
			id: "engineering-blueprint", schemaVersion: "0.1", name: "Engineering Blueprint Skin",
			filePath: "examples/waste-design-demo/skin.blueprint.json",
			layoutMode: "flow-lr",
			targetDomains: ["dom:waste-mfa", "dom:software-sdlc"],
			channelsUsed: ["colour", "ink"],
			iconProvenance: "Minimal rectilinear geometric primitives proving v0.1 backwards compatibility.",
			license: "MIT",
			nonClaims: "Box-and-gate schematics hide domain nuance and institutional informalities.",
			rationaleStatus: "verified",
		}
		"education-atlas": {
			id: "education-atlas", schemaVersion: "0.2", name: "Education System Atlas",
			filePath: "examples/education-system-demo/skin.education.json",
			layoutMode: "flow-lr",
			targetDomains: ["dom:education"],
			channelsUsed: ["colour", "posture", "count", "ink"],
			iconProvenance: "Original project inline SVG icons (ministry, zone, 1AB/1C/Type2/Type3 schools, TVET, CASE concept, exam gate, cohort, dropout) with en/si/ta labels.",
			license: "MIT",
			nonClaims: "Icons represent synthetic demo categories only; zero real school/student statistics or CDN font links.",
			rationaleStatus: "verified",
		}
	}
	edges: [...#SkinEdge]
	edges: [
		{ from: "waste-illustrated", to: "ch:colour", type: "uses_channel" },
		{ from: "waste-illustrated", to: "ch:posture", type: "uses_channel" },
		{ from: "waste-illustrated", to: "ch:count", type: "uses_channel" },
		{ from: "waste-illustrated", to: "ch:ink", type: "uses_channel" },
		{ from: "knowledge-craft", to: "ch:colour", type: "uses_channel" },
		{ from: "knowledge-craft", to: "ch:posture", type: "uses_channel" },
		{ from: "knowledge-craft", to: "ch:count", type: "uses_channel" },
		{ from: "knowledge-craft", to: "ch:ink", type: "uses_channel" },
		{ from: "engineering-blueprint", to: "ch:colour", type: "uses_channel" },
		{ from: "engineering-blueprint", to: "ch:ink", type: "uses_channel" },
		{ from: "education-atlas", to: "ch:colour", type: "uses_channel" },
		{ from: "education-atlas", to: "ch:posture", type: "uses_channel" },
		{ from: "education-atlas", to: "ch:count", type: "uses_channel" },
		{ from: "education-atlas", to: "ch:ink", type: "uses_channel" },
	]
}
