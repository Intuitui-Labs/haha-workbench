// Provisional Layer M schema for W3C PROV-O-aligned lineage & asymmetric observer perspectives.
// Note: W3C PROV-O primary spec audit is pending (tracked as unverified_seed in verification-tools.cue).

package foundations

#ProvNodeKind: "prov:Entity" | "prov:Activity" | "prov:Agent"

#ProvEdgeKind:
	"prov:wasDerivedFrom" |
	"prov:wasGeneratedBy" |
	"prov:used" |
	"prov:wasAttributedTo" |
	"prov:wasAssociatedWith" |
	"prov:actedOnBehalfOf"

#ProvNodeSpec: {
	id:       string & =~"^prov:[a-zA-Z0-9._:-]+$"
	kind:     #ProvNodeKind
	label:    string & !=""
	digest?:  string & =~"^[a-f0-9]{64}$"
	sourceId?: string & !=""
}

#ProvEdgeSpec: {
	from:      string & =~"^prov:[a-zA-Z0-9._:-]+$"
	to:        string & =~"^prov:[a-zA-Z0-9._:-]+$"
	relation:  #ProvEdgeKind
	recordedAt: string & =~"^\\d{4}-\\d{2}-\\d{2}$"
}

#PerspectiveSpec: {
	id:              string & =~"^persp:[a-z0-9-]+$"
	observerId:      string & !=""
	targetId:        string & !=""
	symmetricAssumed: false // Structurally encodes A -> B != B -> A (no God's-eye relational ledger)
	partialityNote:  string & !=""
	nonClaims:       string & !=""
}
