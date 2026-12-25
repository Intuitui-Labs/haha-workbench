// Provisional Layer M schema for units and the 3 distinct rate kinds surfaced in Page 04 review.

package foundations

#RateKind: "split_share" | "pass_through_efficiency" | "velocity_delay"

#UnitSpec: {
	id:        string & =~"^unit:[a-z0-9/_-]+$"
	symbol:    string & !=""
	dimension: "dimensionless" | "mass" | "count" | "time" | "currency" | "mass_per_time" | "qty_per_time" | "phase_rad"
	nonClaims: string & !=""
}

#RateSpec: {
	id:               string & =~"^rate:[a-z0-9-]+$"
	kind:             #RateKind
	unit:             string & !=""
	value?:           number
	defaultBadged?:   bool
	toleranceEpsilon?: number & >=0
	nonClaims:        string & !=""
	// Guard: split_share must declare a sum=1 tolerance check; efficiency defaults must be explicitly badged.
	if kind == "split_share" {
		unit:             "dimensionless"
		toleranceEpsilon: number & >=0
	}
	if kind == "pass_through_efficiency" {
		unit:          "dimensionless"
		defaultBadged: bool
	}
}

#ConservationLawSpec: {
	id:        string & =~"^law:[a-z0-9-]+$"
	label:     string & !=""
	equation:  string & !=""
	appliesTo: [string & !="", ...string & !=""]
	nonClaims: string & !=""
}
