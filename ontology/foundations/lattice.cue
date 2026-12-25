// Provisional Layer M schema for Order Theory, Lattices, Belnap Bilattice, FCA, and Lattice Queries.
// All external literature references remain unverified_seed until primary sources are audited.

package foundations

#OrderProperty:
	"reflexive" |
	"antisymmetric" |
	"transitive" |
	"total"

#LatticeLaw:
	"associative" |
	"commutative" |
	"idempotent" |
	"absorptive" |
	"bounded_top_bottom"

#PosetSpec: {
	id:            string & =~"^poset:[a-z0-9-]+$"
	label:         string & !=""
	elements:      [string & !="", ...string & !=""]
	orderSymbol:   string & !=""
	properties:    [#OrderProperty, ...#OrderProperty]
	nonClaims:     string & !=""
}

#LatticeSpec: {
	id:           string & =~"^lattice:[a-z0-9-]+$"
	label:        string & !=""
	meetSymbol:   string & !=""
	joinSymbol:   string & !=""
	bottom?:      string & !=""
	top?:         string & !=""
	lawsRequired: [#LatticeLaw, ...#LatticeLaw]
	nonClaims:    string & !=""
}

#BelnapState: "unknown" | "supported" | "refuted" | "both_conflict"

#BilatticeSpec: {
	id:                 string & =~"^bilattice:[a-z0-9-]+$"
	label:              string & !=""
	states:             [#BelnapState, #BelnapState, #BelnapState, #BelnapState]
	truthOrderName:     string & !=""
	knowledgeOrderName: string & !=""
	preservesConflict:  true // Structurally forbids silently flattening both_conflict into boolean
	nonClaims:          string & !=""
}

#FormalContextSpec: {
	id:             string & =~"^fca:[a-z0-9-]+$"
	label:          string & !=""
	objectKind:     string & !=""
	attributeKind:  string & !=""
	galoisCheck:    true // alpha(c) <= a iff c <= gamma(a)
	nonClaims:      string & !=""
}

#LatticeQueryOp: "meet_slice" | "join_rollup" | "filter" | "as_of_bitemporal" | "perspective_select"

#LatticeQuerySpec: {
	id:          string & =~"^query:[a-z0-9-]+$"
	label:       string & !=""
	operations:  [#LatticeQueryOp, ...#LatticeQueryOp]
	surfaces:    [string & !="", ...string & !=""]
	nonClaims:   string & !=""
}
