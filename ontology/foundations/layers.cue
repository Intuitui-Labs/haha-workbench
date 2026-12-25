// Provisional Layer M schema for Ground Tuple (Time, Space, Actor),
// Event vs. Record split, directional time (forward vs. rewind),
// 5-layer Semantic Stack (Records -> Words -> Questions -> Models -> Views),
// and the 4 diagnostic capacity metrics (mechanism, coverage, capture, completeness).

package foundations

#TimeDirection: "forward" | "rewind"

#GroundTupleSpec: {
	timeScale:  string & !=""
	spaceScale: string & !=""
	actorScale: string & !=""
}

#EventRecordKind: "ground_event" | "captured_record"

#EventRecordSpec: {
	id:             string & =~"^evrec:[a-z0-9-]+$"
	kind:           #EventRecordKind
	label:          string & !=""
	immutable:      bool
	sourceRef?:     string & !=""
	partialityNote?: string & !=""
	direction:      #TimeDirection
	crystallized:   bool
	nonClaims:      string & !=""
	// Guard: ground events are immutable; captured records must declare sourceRef and partialityNote.
	if kind == "ground_event" {
		immutable: true
	}
	if kind == "captured_record" {
		sourceRef:      string & !=""
		partialityNote: string & !=""
	}
	// Guard: forward uncrystallized horizons cannot be stamped crystallized.
	if direction == "forward" {
		crystallized: false
	}
}

#SemanticStackLayerId: "records" | "words" | "questions" | "models" | "views"

#SemanticStackLayerSpec: {
	id:        #SemanticStackLayerId
	order:     int & >=1 & <=5
	name:      string & !=""
	summary:   string & !=""
	hahaHome:  string & !=""
	nonClaims: string & !=""
}

#DiagnosticCapacityMetric: "mechanism" | "coverage" | "capture" | "completeness"

#DiagnosticMetricSpec: {
	id:        #DiagnosticCapacityMetric
	question:  string & !=""
	valueType: "bool" | "ratio_0_1"
	nonClaims: string & !=""
}
