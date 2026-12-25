// Provisional Layer M schema for cross-domain morphism strength contracts
// (aligned with docs/atlas/strength-ladders.md Rungs 1–7).

package foundations

#MorphismStrength:
	"analogy" |
	"structural_correspondence" |
	"homomorphism" |
	"functor" |
	"adjunction_galois" |
	"natural_transformation" |
	"isomorphism"

#MorphismSpec: {
	id:              string & =~"^morph:[a-z0-9-]+$"
	label:           string & !=""
	sourceDomain:    string & !=""
	targetDomain:    string & !=""
	strength:        #MorphismStrength
	preserved:       [string & !="", ...string & !=""]
	dropped:         [...string & !=""]
	inverse?:        string & !=""
	roundTripProof?: string & !=""
	nonClaims:       string & !=""
	// Guard: isomorphism MUST declare an explicit inverse and round-trip proof (no overclaiming!).
	if strength == "isomorphism" {
		inverse:        string & !=""
		roundTripProof: string & !=""
	}
}
