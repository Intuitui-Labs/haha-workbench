// Provisional Layer M schema for relation algebra, mereology, BFO-lite entity kinds,
// ontogeny vs. ontology separation, contextual predicates, and defeasible argumentation.

package foundations

#AlgebraicProperty:
	"reflexive" |
	"irreflexive" |
	"symmetric" |
	"antisymmetric" |
	"transitive" |
	"acyclic" |
	"functional" |
	"inverse_functional"

#RelationAlgebraSpec: {
	id:          string & =~"^rel:[a-z0-9_-]+$"
	label:       string & !=""
	domainKinds: [string & !="", ...string & !=""]
	rangeKinds:  [string & !="", ...string & !=""]
	properties:  [...#AlgebraicProperty]
	inverseOf?:  string & !=""
	nonClaims:   string & !=""
}

#MereologySubtype:
	"component_of" |
	"member_of" |
	"portion_of" |
	"contained_in" |
	"role_in" |
	"coarse_grains_to"

// Disjoint BFO-lite entity kinds preventing continuant/system/event/record flattening.
#EntityKind:
	"continuant" |
	"relational_system" |
	"occurrent_event" |
	"record" |
	"symbolic_carrier"

#OntogenyStage: "seed" | "provisional" | "active" | "stabilized" | "deprecated" | "archived"

#ContextualPredicateSpec: {
	id:                string & =~"^pred:[a-z0-9-]+$"
	label:             string & !=""
	predicateClass:    "intrinsic" | "relational_contextual"
	contextDimensions: [...string & !=""]
	nonClaims:         string & !=""
	// Guard: relational/contextual predicates (e.g., "recyclable") cannot omit context conditions.
	if predicateClass == "relational_contextual" {
		contextDimensions: [string & !="", ...string & !=""]
	}
}

#ArgumentationRole: "claim" | "evidence" | "warrant" | "rebuttal" | "attack" | "support"

#ArgumentationFrameworkSpec: {
	id:                 string & =~"^arg:[a-z0-9-]+$"
	label:              string & !=""
	evaluationSemantic: "grounded" | "preferred" | "complete"
	requiresContext:    true
	nonClaims:          string & !=""
}
