// HAHA Workbench — Arena #2: Modeling & Simulation Systems
// Extends the universal base meta-schema (ontology/meta/registry.cue) without changing it,
// proving empirically that our meta-schema generalizes across arenas.
//
// Placed in its own package dir (ontology/arenas/modeling-systems/) because CUE requires
// one package per directory (verification-tools.cue lives directly in ontology/arenas/).
//
// Disjoint axes:
//   - IndexingDepth (D1–D5)    -> modeling formalism taxonomy (NOT industry/sector!)
//   - ModelingPurpose          -> descriptive | analytical | predictive | prescriptive | executable
//   - FormalismKind            -> representation/execution mechanism
//   - appliesLenses[]          -> links outward to DisciplineLens (HOW)
//   - servesDomains[]          -> links outward to ApplicationDomain (WHERE)
//   - Reverse views by domain/lens are compiled automatically (zero duplicated arrows).

package modelingsystems

import (
	"list"
	"intuituilabs.dev/haha-workbench/ontology/meta"
)

#ModelingPurpose: "descriptive" | "analytical" | "predictive" | "prescriptive" | "executable"

#FormalismKind:
	"graphical_notation" |
	"textual_dsl" |
	"equation_based" |
	"discrete_event" |
	"agent_based" |
	"process_mining" |
	"stock_flow" |
	"causal_probabilistic" |
	"data_balance"

#ModelingEntry: {
	meta.#RegistryEntryBase
	pool:            meta.#Pool
	modelingPurpose: #ModelingPurpose
	formalismKind:   #FormalismKind
	appliesLenses:   [string & =~"^lens:[a-z0-9-]+$", ...string & =~"^lens:[a-z0-9-]+$"]
	servesDomains:   [string & =~"^dom:[a-z0-9-]+$", ...string & =~"^dom:[a-z0-9-]+$"]
	spdxLicense?:    string & !=""
	surfaces:        [string & !="", ...string & !=""]
	runtimes:        [string & !="", ...string & !=""]

	// Ensure software entries in the mature core pool declare an SPDX license identifier
	if pool == "core" && !list.Contains(surfaces, "spec-only") {
		spdxLicense!: string & !=""
	}
}

arena: {
	schemaVersion: "0.1.0"
	d1Id:          "arena:modeling-systems"
	d1Name:        "Modeling & Simulation Systems"
	recordedAt:    "2026-12-23"

	d2Families: [string]: meta.#D2Family
	d2Families: {
		"D2.1": { id: "D2.1", name: "Process, Workflow & Event-Sequence", summary: "BPMN, Petri nets, object-centric event logs, process mining, and discrete-event simulation." }
		"D2.2": { id: "D2.2", name: "Material, Energy & Stock-Flow Balance", summary: "MFA/STAN, LCA, and System Dynamics accumulation/flow modeling." }
		"D2.3": { id: "D2.3", name: "Systems Architecture & Enterprise", summary: "Enterprise, software, and diagram-as-code architecture notations (bridges to SysML v2 & C4)." }
		"D2.4": { id: "D2.4", name: "Dynamic, Physical & Agent-Based Simulation", summary: "Continuous ODE/DAE equation models, Modelica, and agent-based simulations." }
		"D2.5": { id: "D2.5", name: "Causal, Probabilistic & Qualitative Set Models", summary: "Causal DAGs/SCM, Bayesian networks, probabilistic programming (bridges to QCA)." }
		"D2.6": { id: "D2.6", name: "Conceptual, Domain & Strategy Models", summary: "EventStorming, ER/ORM, Viable System Model (VSM), and graph/network analysis." }
	}

	// Poly-hierarchical D3 DAG (paradigms can belong to >1 D2 family)
	d3Paradigms: [string]: meta.#D3Paradigm
	d3Paradigms: {
		"p:process-notation":  { id: "p:process-notation", name: "Process & Workflow Notations", d2Families: ["D2.1"], summary: "BPMN 2.0, Petri nets, and browser process editors." }
		"p:process-mining":    { id: "p:process-mining", name: "Event Logs & Process Mining", d2Families: ["D2.1", "D2.6"], summary: "OCEL 2.0 and discovery/conformance mining from real logs." }
		"p:des":               { id: "p:des", name: "Discrete-Event Simulation (DES)", d2Families: ["D2.1", "D2.4"], summary: "Queue, resource, and event-schedule simulation." }
		"p:mfa-lca":           { id: "p:mfa-lca", name: "Material Flow & Life-Cycle Balance", d2Families: ["D2.2"], summary: "Mass-balanced MFA/STAN and ISO 14040 LCA engines." }
		"p:system-dynamics":   { id: "p:system-dynamics", name: "System Dynamics (Stocks & Flows)", d2Families: ["D2.2", "D2.4"], summary: "Feedback loops with explicit accumulation/delay equations." }
		"p:enterprise-arch":   { id: "p:enterprise-arch", name: "Enterprise & Software Architecture Models", d2Families: ["D2.3"], summary: "ArchiMate, UML 2.5, Mermaid, and diagram-as-code." }
		"p:equation-physics":  { id: "p:equation-physics", name: "Continuous ODE/DAE & Acausal Physics", d2Families: ["D2.4"], summary: "Modelica, OpenModelica, and SciPy ODE solvers." }
		"p:abm":                 { id: "p:abm", name: "Agent-Based Modeling (ABM)", d2Families: ["D2.4"], summary: "Bottom-up heterogeneous agent simulation." }
		"p:abm-protocol":        { id: "p:abm-protocol", name: "Accountable ABM Specification Protocols", d2Families: ["D2.4"], summary: "ODD, ODD+LLM, and VISA machine-parseable agent-based model documentation standards." }
		"p:temporal-hypergraph": { id: "p:temporal-hypergraph", name: "Higher-Order Temporal Networks & Hypergraphs", d2Families: ["D2.6", "D2.4"], summary: "Time-stamped multi-actor directed hyperedges, temporal motifs, and tailored null models (RHEM)." }
		"p:causal-inference":    { id: "p:causal-inference", name: "Causal DAGs & Structural Causal Models", d2Families: ["D2.5"], summary: "Intervention/do-calculus and counterfactual reasoning." }
		"p:probabilistic":       { id: "p:probabilistic", name: "Bayesian Networks & Probabilistic Programming", d2Families: ["D2.5"], summary: "Graphical models and MCMC/variational inference." }
		"p:conceptual-domain":   { id: "p:conceptual-domain", name: "Conceptual, Domain & Viable-System Models", d2Families: ["D2.6", "D2.3"], summary: "EventStorming, ER/ORM, VSM, and structural network graphs." }
	}

	tools: [string]: #ModelingEntry
	tools: {
		// ── D2.1 Process, Workflow & Event-Sequence ──
		"mod:bpmn-2": {
			id: "mod:bpmn-2", name: "BPMN 2.0", summary: "OMG standard graphical notation and XML interchange for single-case business processes."
			d1Arena: "arena:modeling-systems", d2Family: "D2.1", d3Paradigms: ["p:process-notation"], depth: "D4"
			modelingPurpose: "descriptive", formalismKind: "graphical_notation"
			appliesLenses: ["lens:modeling-simulation", "lens:systems-cybernetics"]
			servesDomains: ["dom:business-operations", "dom:software-sdlc", "dom:waste-mfa"]
			pool: "core", maturity: "mature", surfaces: ["spec-only"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-23", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			nonClaims: "Single-case BPMN does not accurately model many-to-many physical flows (prefer OCEL 2.0 or MFA)."
			externalRefs: [{ catalog: "omg", externalId: "bpmn-2", status: "mapped" }]
		}
		"mod:bpmn-js": {
			id: "mod:bpmn-js", name: "bpmn-js", summary: "JavaScript BPMN 2.0 diagram viewer and editor library."
			d1Arena: "arena:modeling-systems", d2Family: "D2.1", d3Paradigms: ["p:process-notation"], depth: "D5"
			repositoryUrl: "https://github.com/bpmn-io/bpmn-js"
			modelingPurpose: "descriptive", formalismKind: "graphical_notation"
			appliesLenses: ["lens:modeling-simulation", "lens:design-accessibility"]
			servesDomains: ["dom:business-operations", "dom:software-sdlc"]
			pool: "core", maturity: "active", spdxLicense: "LicenseRef-bpmn-io-watermark", latestVersion: "18.33.1"
			surfaces: ["library", "gui"], runtimes: ["ts-browser", "ts-node"]
			recordedAt: "2026-12-23", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://github.com/bpmn-io/bpmn-js/blob/develop/LICENSE"]
			rationale: "Read upstream LICENSE: MIT-like terms plus mandatory visible bpmn.io watermark clause (hence LicenseRef-bpmn-io-watermark, not pure MIT)."
			inclusionBasis: "interop_format"
			nonClaims: "npm package.json declares 'SEE LICENSE IN LICENSE'; upstream LICENSE prohibits removing, changing, or obscuring the bpmn.io watermark."
			externalRefs: [{ catalog: "npm", externalId: "bpmn-js", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"mod:petri-nets": {
			id: "mod:petri-nets", name: "Petri Nets", summary: "Formal bipartite place/transition formalism for concurrency, tokens, and resource contention."
			d1Arena: "arena:modeling-systems", d2Family: "D2.1", d3Paradigms: ["p:process-notation", "p:process-mining"], depth: "D4"
			modelingPurpose: "analytical", formalismKind: "graphical_notation"
			appliesLenses: ["lens:modeling-simulation", "lens:knowledge-ontology-logic"]
			servesDomains: ["dom:business-operations", "dom:software-sdlc", "dom:waste-mfa"]
			pool: "core", maturity: "mature", surfaces: ["spec-only"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-23", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"mod:ocel-2": {
			id: "mod:ocel-2", name: "OCEL 2.0", summary: "Object-Centric Event Log standard capturing many-to-many object interactions across real processes."
			d1Arena: "arena:modeling-systems", d2Family: "D2.1", d3Paradigms: ["p:process-mining"], depth: "D4"
			modelingPurpose: "descriptive", formalismKind: "data_balance"
			appliesLenses: ["lens:modeling-simulation", "lens:knowledge-ontology-logic"]
			servesDomains: ["dom:business-operations", "dom:waste-mfa", "dom:software-sdlc"]
			pool: "core", maturity: "active", surfaces: ["spec-only", "file-format"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-23", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "ocel-standard", externalId: "ocel-2.0", status: "mapped" }]
		}
		"mod:pm4py": {
			id: "mod:pm4py", name: "PM4Py", summary: "Python process mining library (Petri nets, DFG, OCEL 2.0 discovery & conformance checking)."
			d1Arena: "arena:modeling-systems", d2Family: "D2.1", d3Paradigms: ["p:process-mining"], depth: "D4"
			repositoryUrl: "https://github.com/process-intelligence-solutions/pm4py"
			modelingPurpose: "analytical", formalismKind: "process_mining"
			appliesLenses: ["lens:modeling-simulation", "lens:decision-sciences"]
			servesDomains: ["dom:business-operations", "dom:waste-mfa", "dom:software-sdlc"]
			pool: "core", maturity: "active", spdxLicense: "AGPL-3.0-or-later", latestVersion: "2.7.23.18", releaseDate: "2026-12-21"
			surfaces: ["library"], runtimes: ["python"]
			recordedAt: "2026-12-23", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://pypi.org/pypi/pm4py/json"]
			rationale: "Live PyPI metadata checked (2.7.23.18, AGPL-3.0-or-later); complements atlas.cue ent:pm4py / prec:pm4py-agpl."
			inclusionBasis: "domain_standard"
			nonClaims: "AGPL-3.0-or-later copyleft applies to linked distribution (quarantine in optional Python sidecar, never src/core)."
			externalRefs: [{ catalog: "pypi", externalId: "pm4py", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"mod:simpy": {
			id: "mod:simpy", name: "SimPy", summary: "Process-based discrete-event simulation framework in pure Python."
			d1Arena: "arena:modeling-systems", d2Family: "D2.1", d3Paradigms: ["p:des"], depth: "D4"
			projectUrl: "https://simpy.readthedocs.io"
			modelingPurpose: "predictive", formalismKind: "discrete_event"
			appliesLenses: ["lens:modeling-simulation", "lens:decision-sciences"]
			servesDomains: ["dom:business-operations", "dom:waste-mfa", "dom:software-sdlc"]
			pool: "core", maturity: "mature", spdxLicense: "MIT", latestVersion: "4.1.2", releaseDate: "2026-05-24"
			surfaces: ["library"], runtimes: ["python"]
			recordedAt: "2026-12-23", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://pypi.org/pypi/simpy/json"]
			rationale: "Live PyPI metadata verified (simpy 4.1.2, MIT)."
			inclusionBasis: "domain_standard"
			nonClaims: "Metadata verified via PyPI only; provides no built-in visual editor or calibration stats."
			externalRefs: [{ catalog: "pypi", externalId: "simpy", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"mod:salabim": {
			id: "mod:salabim", name: "salabim", summary: "Python discrete-event simulation library with built-in animation and resource monitoring."
			d1Arena: "arena:modeling-systems", d2Family: "D2.1", d3Paradigms: ["p:des"], depth: "D4"
			repositoryUrl: "https://github.com/salabim/salabim"
			modelingPurpose: "predictive", formalismKind: "discrete_event"
			appliesLenses: ["lens:modeling-simulation"]
			servesDomains: ["dom:business-operations", "dom:waste-mfa"]
			pool: "core", maturity: "active", spdxLicense: "MIT", latestVersion: "26.0.9", releaseDate: "2026-11-03"
			surfaces: ["library", "gui"], runtimes: ["python"]
			recordedAt: "2026-12-23", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://pypi.org/pypi/salabim/json", "https://github.com/salabim/salabim/blob/master/pyproject.toml"]
			rationale: "Live PyPI metadata (26.0.9) and upstream pyproject.toml classifier declare 'License :: OSI Approved :: MIT License'."
			inclusionBasis: "domain_standard"
			nonClaims: "No standalone LICENSE file exists at repository root; PyPI JSON omits the license field."
			externalRefs: [{ catalog: "pypi", externalId: "salabim", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}

		// ── D2.2 Material, Energy & Stock-Flow Balance ──
		"mod:stan": {
			id: "mod:stan", name: "STAN (subSTance flow ANalysis)", summary: "Freeware MFA tool implementing ONORM S 2096 with error propagation and data reconciliation."
			d1Arena: "arena:modeling-systems", d2Family: "D2.2", d3Paradigms: ["p:mfa-lca"], depth: "D4"
			modelingPurpose: "analytical", formalismKind: "data_balance"
			appliesLenses: ["lens:modeling-simulation", "lens:systems-cybernetics"]
			servesDomains: ["dom:waste-mfa"]
			pool: "core", maturity: "mature", spdxLicense: "NOASSERTION", surfaces: ["gui"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-23", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			nonClaims: "Closed-source freeware (TU Wien) — desktop Windows tool; license recorded as NOASSERTION."
			externalRefs: [{ catalog: "tuwien-stan", externalId: "stan", status: "mapped" }]
		}
		"mod:openlca": {
			id: "mod:openlca", name: "openLCA", summary: "Open-source Life-Cycle Assessment (ISO 14040/14044) desktop suite and JSON-LD schema (olca-app)."
			d1Arena: "arena:modeling-systems", d2Family: "D2.2", d3Paradigms: ["p:mfa-lca"], depth: "D4"
			repositoryUrl: "https://github.com/GreenDelta/olca-app"
			modelingPurpose: "analytical", formalismKind: "data_balance"
			appliesLenses: ["lens:modeling-simulation", "lens:decision-sciences"]
			servesDomains: ["dom:waste-mfa"]
			pool: "core", maturity: "active", spdxLicense: "MPL-2.0", latestVersion: "v2.7.1"
			surfaces: ["gui", "cli", "file-format"], runtimes: ["jvm"]
			recordedAt: "2026-12-23", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://api.github.com/repos/GreenDelta/olca-app"]
			rationale: "GitHub API verified GreenDelta/olca-app SPDX license MPL-2.0 and tag v2.7.1."
			inclusionBasis: "domain_standard"
			nonClaims: "Software license is MPL-2.0; external LCI databases imported into openLCA carry separate licensing."
			externalRefs: [{ catalog: "github", externalId: "GreenDelta/olca-app", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"mod:brightway25": {
			id: "mod:brightway25", name: "Brightway 2.5", summary: "Python open-source LCA meta-package bundling the Brightway 2.5 ecosystem."
			d1Arena: "arena:modeling-systems", d2Family: "D2.2", d3Paradigms: ["p:mfa-lca"], depth: "D4"
			repositoryUrl: "https://github.com/brightway-lca/brightway25"
			modelingPurpose: "analytical", formalismKind: "data_balance"
			appliesLenses: ["lens:modeling-simulation", "lens:decision-sciences"]
			servesDomains: ["dom:waste-mfa"]
			pool: "core", maturity: "active", spdxLicense: "BSD-3-Clause", latestVersion: "1.1.1"
			surfaces: ["library"], runtimes: ["python"]
			recordedAt: "2026-12-23", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://pypi.org/pypi/brightway25/json", "https://api.github.com/repos/brightway-lca/brightway25"]
			rationale: "Split from bw2calc (Option A) to match separate PyPI release lines; brightway25 1.1.1, BSD-3-Clause verified via PyPI and GitHub API."
			inclusionBasis: "domain_standard"
			nonClaims: "Software license is BSD-3-Clause; commercial background LCI databases (e.g. ecoinvent) have separate licensing."
			externalRefs: [{ catalog: "pypi", externalId: "brightway25", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"mod:bw2calc": {
			id: "mod:bw2calc", name: "bw2calc", summary: "Core matrix-based LCA calculation and Monte Carlo uncertainty engine backing Brightway 2.5."
			d1Arena: "arena:modeling-systems", d2Family: "D2.2", d3Paradigms: ["p:mfa-lca"], depth: "D5"
			repositoryUrl: "https://github.com/brightway-lca/brightway2-calc"
			modelingPurpose: "analytical", formalismKind: "data_balance"
			appliesLenses: ["lens:modeling-simulation", "lens:decision-sciences"]
			servesDomains: ["dom:waste-mfa"]
			pool: "core", maturity: "active", spdxLicense: "BSD-3-Clause", latestVersion: "4.2.0"
			surfaces: ["library"], runtimes: ["python"]
			recordedAt: "2026-12-23", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://pypi.org/pypi/bw2calc/json", "https://api.github.com/repos/brightway-lca/brightway2-calc"]
			rationale: "Split from mod:brightway25 (Option A) so bw2calc 4.2.0 and brightway25 1.1.1 map 1:1 to PyPI without spurious version conflicts."
			inclusionBasis: "domain_standard"
			nonClaims: "Calculation kernel only; relies on bw2data/bw2io and external LCI databases for data management."
			externalRefs: [{ catalog: "pypi", externalId: "bw2calc", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"mod:pysd": {
			id: "mod:pysd", name: "PySD", summary: "Python library translating Vensim/XMILE System Dynamics stock-and-flow models into executable Python."
			d1Arena: "arena:modeling-systems", d2Family: "D2.2", d3Paradigms: ["p:system-dynamics"], depth: "D4"
			repositoryUrl: "https://github.com/SDXorg/pysd"
			modelingPurpose: "predictive", formalismKind: "stock_flow"
			appliesLenses: ["lens:modeling-simulation", "lens:systems-cybernetics"]
			servesDomains: ["dom:waste-mfa", "dom:business-operations", "dom:education"]
			pool: "core", maturity: "active", spdxLicense: "MIT", latestVersion: "3.15.0", releaseDate: "2026-12-02"
			surfaces: ["library", "cli"], runtimes: ["python"]
			recordedAt: "2026-12-23", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://pypi.org/pypi/pysd/json", "https://github.com/SDXorg/pysd/blob/master/LICENSE"]
			rationale: "GitHub License API verified SDXorg/pysd LICENSE is canonical MIT (PyPI returns raw 'LICENSE')."
			inclusionBasis: "domain_standard"
			nonClaims: "Translates a supported subset of Vensim/XMILE syntax; proprietary model macros may fail translation."
			externalRefs: [{ catalog: "pypi", externalId: "pysd", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"mod:system-dynamics-family": {
			id: "mod:system-dynamics-family", name: "Vensim / Stella / Insight Maker", summary: "Visual stock-and-flow System Dynamics tools (XMILE interchange across commercial and web OSS tools)."
			d1Arena: "arena:modeling-systems", d2Family: "D2.2", d3Paradigms: ["p:system-dynamics"], depth: "D4"
			modelingPurpose: "predictive", formalismKind: "stock_flow"
			appliesLenses: ["lens:modeling-simulation", "lens:systems-cybernetics"]
			servesDomains: ["dom:waste-mfa", "dom:business-operations", "dom:education"]
			pool: "core", maturity: "mature", spdxLicense: "NOASSERTION", surfaces: ["gui", "file-format"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-23", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			nonClaims: "Grouped family with mixed commercial/OSS licenses; not individually audited."
		}

		// ── D2.3 Systems Architecture & Enterprise ──
		"mod:archimate": {
			id: "mod:archimate", name: "ArchiMate 3.2", summary: "The Open Group enterprise architecture modeling language spanning motivation, business, application, and technology layers."
			d1Arena: "arena:modeling-systems", d2Family: "D2.3", d3Paradigms: ["p:enterprise-arch"], depth: "D4"
			modelingPurpose: "descriptive", formalismKind: "graphical_notation"
			appliesLenses: ["lens:modeling-simulation", "lens:systems-cybernetics"]
			servesDomains: ["dom:business-operations", "dom:software-sdlc"]
			pool: "core", maturity: "mature", surfaces: ["spec-only"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-23", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "the-open-group", externalId: "archimate", status: "mapped" }]
		}
		"mod:uml-2": {
			id: "mod:uml-2", name: "UML 2.5", summary: "OMG unified object-oriented structural and behavioral software modeling specification."
			d1Arena: "arena:modeling-systems", d2Family: "D2.3", d3Paradigms: ["p:enterprise-arch"], depth: "D4"
			modelingPurpose: "descriptive", formalismKind: "graphical_notation"
			appliesLenses: ["lens:modeling-simulation", "lens:knowledge-ontology-logic"]
			servesDomains: ["dom:software-sdlc", "dom:business-operations"]
			pool: "core", maturity: "mature", surfaces: ["spec-only"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-23", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			externalRefs: [{ catalog: "omg", externalId: "uml-2.5", status: "mapped" }]
		}
		"mod:mermaid": {
			id: "mod:mermaid", name: "Mermaid", summary: "Markdown-friendly text-to-diagram DSL (flowcharts, sequence, state, ER, C4, Sankey, XY charts)."
			d1Arena: "arena:modeling-systems", d2Family: "D2.3", d3Paradigms: ["p:enterprise-arch", "p:conceptual-domain"], depth: "D4"
			repositoryUrl: "https://github.com/mermaid-js/mermaid"
			modelingPurpose: "descriptive", formalismKind: "textual_dsl"
			appliesLenses: ["lens:modeling-simulation", "lens:design-accessibility"]
			servesDomains: ["dom:software-sdlc", "dom:business-operations", "dom:education"]
			pool: "core", maturity: "active", spdxLicense: "MIT", latestVersion: "13.0.0"
			surfaces: ["library", "cli", "file-format"], runtimes: ["ts-browser", "ts-node"]
			recordedAt: "2026-12-23", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://registry.npmjs.org/mermaid/latest"]
			rationale: "Live npm metadata verified (mermaid 13.0.0, MIT)."
			inclusionBasis: "interop_format"
			nonClaims: "Diagram renderer only — carries no simulation, constraint validation, or formal semantics."
			externalRefs: [{ catalog: "npm", externalId: "mermaid", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}

		// ── D2.4 Dynamic, Physical & Agent-Based Simulation ──
		"mod:openmodelica": {
			id: "mod:openmodelica", name: "OpenModelica", summary: "Open-source acausal equation-based physical/cyber-physical modeling and simulation environment (Modelica / FMI)."
			d1Arena: "arena:modeling-systems", d2Family: "D2.4", d3Paradigms: ["p:equation-physics"], depth: "D4"
			repositoryUrl: "https://github.com/OpenModelica/OpenModelica"
			modelingPurpose: "executable", formalismKind: "equation_based"
			appliesLenses: ["lens:modeling-simulation", "lens:physics-dynamics"]
			servesDomains: ["dom:waste-mfa", "dom:education"]
			pool: "core", maturity: "active", spdxLicense: "NOASSERTION", latestVersion: "v1.28.0-dev.beta.2", releaseDate: "2026-12-18"
			surfaces: ["cli", "gui", "library"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-23", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://raw.githubusercontent.com/OpenModelica/OpenModelica/master/OSMC-License.txt"]
			rationale: "Read upstream OSMC-License.txt; custom OSMC Public License is not in spdx@4103e93 (hence NOASSERTION)."
			inclusionBasis: "domain_standard"
			nonClaims: "Latest GitHub release checked is a beta prerelease (v1.28.0-dev.beta.2); OSMC-PL license is absent from SPDX 4103e93."
			externalRefs: [{ catalog: "modelica-assoc", externalId: "modelica", status: "mapped" }]
		}
		"mod:mesa": {
			id: "mod:mesa", name: "Mesa", summary: "Modular Python framework for building, analyzing, and visualizing agent-based models (ABM)."
			d1Arena: "arena:modeling-systems", d2Family: "D2.4", d3Paradigms: ["p:abm"], depth: "D4"
			repositoryUrl: "https://github.com/mesa/mesa"
			modelingPurpose: "predictive", formalismKind: "agent_based"
			appliesLenses: ["lens:modeling-simulation", "lens:systems-cybernetics"]
			servesDomains: ["dom:waste-mfa", "dom:business-operations", "dom:education"]
			pool: "core", maturity: "active", spdxLicense: "Apache-2.0", latestVersion: "3.5.5", releaseDate: "2026-12-21"
			surfaces: ["library", "gui"], runtimes: ["python"]
			recordedAt: "2026-12-23", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://pypi.org/pypi/mesa/json", "https://github.com/mesa/mesa/blob/main/LICENSE"]
			rationale: "GitHub License API verified mesa/mesa (redirected from projectmesa/mesa) is canonical Apache-2.0 (PyPI returns 'Apache 2.0')."
			inclusionBasis: "domain_standard"
			nonClaims: "Metadata verified via PyPI and GitHub License API only; does not benchmark large-population ABM scaling."
			externalRefs: [{ catalog: "pypi", externalId: "mesa", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"mod:netlogo": {
			id: "mod:netlogo", name: "NetLogo", summary: "Multi-agent programmable modeling environment widely used for education and complex-systems research."
			d1Arena: "arena:modeling-systems", d2Family: "D2.4", d3Paradigms: ["p:abm"], depth: "D4"
			repositoryUrl: "https://github.com/NetLogo/NetLogo"
			modelingPurpose: "executable", formalismKind: "agent_based"
			appliesLenses: ["lens:modeling-simulation", "lens:systems-cybernetics"]
			servesDomains: ["dom:education", "dom:waste-mfa"]
			pool: "core", maturity: "mature", spdxLicense: "GPL-2.0-only", latestVersion: "v7.0.4", releaseDate: "2026-05-01"
			surfaces: ["gui", "cli"], runtimes: ["jvm"]
			recordedAt: "2026-12-23", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://github.com/NetLogo/NetLogo/blob/main/LICENSE", "https://api.github.com/repos/NetLogo/NetLogo"]
			rationale: "Upstream LICENSE is GNU General Public License v2 (GitHub API reports deprecated short ID GPL-2.0); release v7.0.4 checked."
			inclusionBasis: "domain_standard"
			nonClaims: "GPL-2.0 copyleft applies; verify whether 'only' vs 'or-later' exception applies if redistributing bundled extensions."
		}
		"mod:scipy-ode": {
			id: "mod:scipy-ode", name: "SciPy (integrate / optimize)", summary: "Python scientific ODE/DAE integration and constrained mass-balance reconciliation backbone."
			d1Arena: "arena:modeling-systems", d2Family: "D2.4", d3Paradigms: ["p:equation-physics", "p:mfa-lca"], depth: "D4"
			repositoryUrl: "https://github.com/scipy/scipy"
			modelingPurpose: "analytical", formalismKind: "equation_based"
			appliesLenses: ["lens:modeling-simulation", "lens:physics-dynamics"]
			servesDomains: ["dom:waste-mfa", "dom:education"]
			pool: "core", maturity: "mature", spdxLicense: "BSD-3-Clause", latestVersion: "1.18.1"
			surfaces: ["library"], runtimes: ["python"]
			recordedAt: "2026-12-23", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://pypi.org/pypi/scipy/json", "https://github.com/scipy/scipy/blob/main/LICENSE.txt"]
			rationale: "GitHub License API verified scipy/scipy LICENSE.txt is canonical BSD-3-Clause (PyPI returns multi-line copyright notice)."
			inclusionBasis: "domain_standard"
			nonClaims: "Complements atlas.cue ent:scipy-reconcile; general numerical library rather than domain-specific MFA UI."
			externalRefs: [{ catalog: "pypi", externalId: "scipy", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}

		// ── D2.5 Causal, Probabilistic & Qualitative Set Models ──
		"mod:causal-dag": {
			id: "mod:causal-dag", name: "Causal DAGs / SCM (Pearl)", summary: "Directed acyclic structural causal models distinguishing association, intervention, and counterfactuals."
			d1Arena: "arena:modeling-systems", d2Family: "D2.5", d3Paradigms: ["p:causal-inference"], depth: "D3"
			modelingPurpose: "analytical", formalismKind: "causal_probabilistic"
			appliesLenses: ["lens:modeling-simulation", "lens:decision-sciences"]
			servesDomains: ["dom:waste-mfa", "dom:business-operations", "dom:education"]
			pool: "core", maturity: "mature", surfaces: ["spec-only"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-23", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			nonClaims: "Assumes acyclicity — feedback loops require dynamic/temporal unrolling or System Dynamics."
		}
		"mod:dowhy": {
			id: "mod:dowhy", name: "DoWhy", summary: "Python causal inference library following the 4-step model -> identify -> estimate -> refute workflow."
			d1Arena: "arena:modeling-systems", d2Family: "D2.5", d3Paradigms: ["p:causal-inference"], depth: "D4"
			repositoryUrl: "https://github.com/py-why/dowhy"
			modelingPurpose: "analytical", formalismKind: "causal_probabilistic"
			appliesLenses: ["lens:modeling-simulation", "lens:decision-sciences"]
			servesDomains: ["dom:business-operations", "dom:waste-mfa", "dom:education"]
			pool: "core", maturity: "active", spdxLicense: "MIT", latestVersion: "0.14", releaseDate: "2025-11-08"
			surfaces: ["library"], runtimes: ["python"]
			recordedAt: "2026-12-23", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://pypi.org/pypi/dowhy/json"]
			rationale: "Live PyPI metadata verified (dowhy 0.14, MIT)."
			inclusionBasis: "domain_standard"
			nonClaims: "Refutation checks do not prove absence of unobserved confounders."
			externalRefs: [{ catalog: "pypi", externalId: "dowhy", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"mod:pgmpy": {
			id: "mod:pgmpy", name: "pgmpy", summary: "Python library for Probabilistic Graphical Models (Bayesian networks, Markov networks, causal discovery)."
			d1Arena: "arena:modeling-systems", d2Family: "D2.5", d3Paradigms: ["p:probabilistic", "p:causal-inference"], depth: "D4"
			repositoryUrl: "https://github.com/pgmpy/pgmpy"
			modelingPurpose: "predictive", formalismKind: "causal_probabilistic"
			appliesLenses: ["lens:modeling-simulation", "lens:decision-sciences"]
			servesDomains: ["dom:business-operations", "dom:waste-mfa", "dom:education"]
			pool: "core", maturity: "active", spdxLicense: "MIT", latestVersion: "1.1.2", releaseDate: "2026-04-30"
			surfaces: ["library"], runtimes: ["python"]
			recordedAt: "2026-12-23", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://pypi.org/pypi/pgmpy/json", "https://github.com/pgmpy/pgmpy/blob/dev/LICENSE"]
			rationale: "GitHub License API verified pgmpy/pgmpy LICENSE is canonical MIT (PyPI returns verbose 'The MIT License (MIT)')."
			inclusionBasis: "domain_standard"
			nonClaims: "Metadata verified via PyPI and GitHub License API only; causal discovery outputs require domain assumption checks."
			externalRefs: [{ catalog: "pypi", externalId: "pgmpy", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"mod:pymc": {
			id: "mod:pymc", name: "PyMC", summary: "Python probabilistic programming framework for Bayesian inference (MCMC, variational inference)."
			d1Arena: "arena:modeling-systems", d2Family: "D2.5", d3Paradigms: ["p:probabilistic"], depth: "D4"
			repositoryUrl: "https://github.com/pymc-devs/pymc"
			modelingPurpose: "predictive", formalismKind: "causal_probabilistic"
			appliesLenses: ["lens:modeling-simulation", "lens:decision-sciences"]
			servesDomains: ["dom:waste-mfa", "dom:business-operations", "dom:education"]
			pool: "core", maturity: "active", spdxLicense: "Apache-2.0", latestVersion: "6.5.1", releaseDate: "2026-12-19"
			surfaces: ["library"], runtimes: ["python"]
			recordedAt: "2026-12-23", evidenceKind: "primary_source_read", rationaleStatus: "verified"
			sourceUrls: ["https://pypi.org/pypi/pymc/json", "https://github.com/pymc-devs/pymc/blob/main/LICENSE"]
			rationale: "Upstream LICENSE states Apache-2.0 (agreeing with PyPI 6.5.1) with embedded MIT-licensed AePPL code (explaining GitHub NOASSERTION)."
			inclusionBasis: "domain_standard"
			nonClaims: "Contains MIT-licensed AePPL code and historical Academic Free License notices; posterior accuracy depends on priors and model specification."
			externalRefs: [{ catalog: "pypi", externalId: "pymc", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}

		// ── D2.6 Conceptual, Domain & Strategy Models ──
		"mod:eventstorming": {
			id: "mod:eventstorming", name: "EventStorming", summary: "Collaborative domain-discovery workshop modeling domain events, commands, policies, and bounded contexts."
			d1Arena: "arena:modeling-systems", d2Family: "D2.6", d3Paradigms: ["p:conceptual-domain"], depth: "D4"
			modelingPurpose: "descriptive", formalismKind: "graphical_notation"
			appliesLenses: ["lens:modeling-simulation", "lens:systems-cybernetics"]
			servesDomains: ["dom:software-sdlc", "dom:business-operations"]
			pool: "core", maturity: "mature", surfaces: ["spec-only"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-23", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"mod:er-orm": {
			id: "mod:er-orm", name: "ER / Fact-Based Modeling (ORM 2)", summary: "Entity-Relationship and Object-Role Modeling for conceptual relational/fact schemas."
			d1Arena: "arena:modeling-systems", d2Family: "D2.6", d3Paradigms: ["p:conceptual-domain"], depth: "D4"
			modelingPurpose: "descriptive", formalismKind: "graphical_notation"
			appliesLenses: ["lens:modeling-simulation", "lens:knowledge-ontology-logic"]
			servesDomains: ["dom:software-sdlc", "dom:business-operations", "dom:education"]
			pool: "core", maturity: "mature", surfaces: ["spec-only"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-23", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
		}
		"mod:vsm": {
			id: "mod:vsm", name: "Viable System Model (Beer)", summary: "Cybernetic organizational architecture (Systems 1-5, algedonic signals, Ashby's Law of Requisite Variety)."
			d1Arena: "arena:modeling-systems", d2Family: "D2.6", d3Paradigms: ["p:conceptual-domain", "p:system-dynamics"], depth: "D3"
			modelingPurpose: "analytical", formalismKind: "graphical_notation"
			appliesLenses: ["lens:modeling-simulation", "lens:systems-cybernetics"]
			servesDomains: ["dom:business-operations", "dom:waste-mfa", "dom:education"]
			pool: "core", maturity: "mature", surfaces: ["spec-only"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-23", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
			nonClaims: "Conceptual diagnostic framework — does not simulate numerical flows without coupling to System Dynamics or DES."
		}
		"mod:networkx": {
			id: "mod:networkx", name: "NetworkX", summary: "Python graph and complex-network creation, manipulation, and structural-analysis library."
			d1Arena: "arena:modeling-systems", d2Family: "D2.6", d3Paradigms: ["p:conceptual-domain"], depth: "D4"
			projectUrl: "https://networkx.org/"
			modelingPurpose: "analytical", formalismKind: "data_balance"
			appliesLenses: ["lens:modeling-simulation", "lens:knowledge-ontology-logic"]
			servesDomains: ["dom:education", "dom:software-sdlc", "dom:waste-mfa", "dom:business-operations"]
			pool: "core", maturity: "mature", spdxLicense: "BSD-3-Clause", latestVersion: "3.7", releaseDate: "2026-09-21"
			surfaces: ["library"], runtimes: ["python"]
			recordedAt: "2026-12-23", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://pypi.org/pypi/networkx/json"]
			rationale: "Live PyPI metadata verified (networkx 3.7, BSD-3-Clause)."
			inclusionBasis: "domain_standard"
			nonClaims: "In-memory Python graph library; not a persistent triple store or constraint verifier."
			externalRefs: [{ catalog: "pypi", externalId: "networkx", status: "mapped", lastCheckedAt: "2026-12-23" }]
		}
		"mod:gama": {
			id: "mod:gama", name: "GAMA Platform", summary: "Spatially explicit 2D/3D/GIS agent-based modeling and participatory simulation platform (GAML language)."
			d1Arena: "arena:modeling-systems", d2Family: "D2.4", d3Paradigms: ["p:abm"], depth: "D4"
			repositoryUrl: "https://github.com/gama-platform/gama"
			projectUrl: "https://gama-platform.org/"
			modelingPurpose: "executable", formalismKind: "agent_based"
			appliesLenses: ["lens:modeling-simulation", "lens:systems-cybernetics"]
			servesDomains: ["dom:education", "dom:waste-mfa", "dom:business-operations"]
			pool: "core", maturity: "active", spdxLicense: "GPL-3.0-only", latestVersion: "2026.12.1", releaseDate: "2026-12-15"
			surfaces: ["gui", "cli"], runtimes: ["jvm"]
			recordedAt: "2026-12-25", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://api.github.com/repos/gama-platform/gama", "https://api.github.com/repos/gama-platform/gama/releases/latest"]
			rationale: "GitHub API verified release 2026.12.1 (2026-12-15) and GPL-3.0 license."
			inclusionBasis: "domain_standard"
			nonClaims: "Metadata checked via GitHub API only; headless GAMA server is not executed locally in this workbench. Verify GPL-3.0 'only' vs 'or-later' before redistributing."
			externalRefs: [{ catalog: "gama-platform", externalId: "gama-2026.12.1", status: "mapped", lastCheckedAt: "2026-12-25" }]
		}
		"mod:agents-jl": {
			id: "mod:agents-jl", name: "Agents.jl", summary: "High-performance pure Julia framework for discrete-time and continuous event-queue ABMs with Makie visualization."
			d1Arena: "arena:modeling-systems", d2Family: "D2.4", d3Paradigms: ["p:abm"], depth: "D4"
			repositoryUrl: "https://github.com/JuliaDynamics/Agents.jl"
			projectUrl: "https://juliadynamics.github.io/Agents.jl/stable/"
			modelingPurpose: "predictive", formalismKind: "agent_based"
			appliesLenses: ["lens:modeling-simulation", "lens:systems-cybernetics"]
			servesDomains: ["dom:education", "dom:waste-mfa", "dom:business-operations"]
			pool: "core", maturity: "active", spdxLicense: "MIT", latestVersion: "v7.1.3", releaseDate: "2026-12-10"
			surfaces: ["library"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-25", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://api.github.com/repos/JuliaDynamics/Agents.jl", "https://api.github.com/repos/JuliaDynamics/Agents.jl/releases/latest"]
			rationale: "GitHub API verified release v7.1.3 (2026-12-10) and MIT SPDX license."
			inclusionBasis: "strength_neighbor"
			nonClaims: "Metadata checked only; Julia runtime is not installed in this workbench."
		}
		"mod:concordia": {
			id: "mod:concordia", name: "Concordia (DeepMind)", summary: "Generative LLM agent-based social simulation library using a tabletop Game Master mediation loop."
			d1Arena: "arena:modeling-systems", d2Family: "D2.4", d3Paradigms: ["p:abm"], depth: "D4"
			repositoryUrl: "https://github.com/google-deepmind/concordia"
			modelingPurpose: "predictive", formalismKind: "agent_based"
			appliesLenses: ["lens:modeling-simulation", "lens:systems-cybernetics"]
			servesDomains: ["dom:education", "dom:business-operations"]
			pool: "newcomers", maturity: "preview", spdxLicense: "Apache-2.0", latestVersion: "v2.4.0", releaseDate: "2026-03-06"
			surfaces: ["library"], runtimes: ["python"]
			recordedAt: "2026-12-25", evidenceKind: "api_checked", rationaleStatus: "verified"
			sourceUrls: ["https://api.github.com/repos/google-deepmind/concordia", "https://pypi.org/pypi/gdm-concordia/json"]
			rationale: "GitHub and PyPI verified gdm-concordia 2.4.0 (Apache-2.0); kept in newcomers pool because PyPI classifies it Beta and LLM outputs are non-deterministic."
			inclusionBasis: "strength_neighbor"
			nonClaims: "Generative LLM simulations are sensitive to silent model-provider drift and are not reproducible like seeded numerical ABMs."
			externalRefs: [{ catalog: "pypi", externalId: "gdm-concordia", status: "mapped", lastCheckedAt: "2026-12-25" }]
		}
		"mod:odd-protocol": {
			id: "mod:odd-protocol", name: "ODD Protocol (Grimm et al.)", summary: "Standard Overview, Design concepts, and Details reporting protocol for reproducible agent-based models (2006/2010/2020)."
			d1Arena: "arena:modeling-systems", d2Family: "D2.4", d3Paradigms: ["p:abm-protocol", "p:abm"], depth: "D3"
			modelingPurpose: "descriptive", formalismKind: "graphical_notation"
			appliesLenses: ["lens:modeling-simulation"]
			servesDomains: ["dom:education", "dom:waste-mfa", "dom:business-operations"]
			pool: "core", maturity: "mature", surfaces: ["spec-only"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-25", evidenceKind: "secondary_only", rationaleStatus: "unverified_seed"
			nonClaims: "Text-centric human documentation convention; does not enforce runtime type safety or prevent silent parser fallbacks."
			externalRefs: [{ catalog: "comses-net", externalId: "odd-protocol", status: "mapped", lastCheckedAt: "2026-12-25" }]
		}
		"mod:odd-plus-llm": {
			id: "mod:odd-plus-llm", name: "ODD+LLM Protocol", summary: "Five-block extension to ODD specifying model identity, context assembly, parsing, and stochasticity for LLM-agent social simulations (arXiv:2611.08932)."
			d1Arena: "arena:modeling-systems", d2Family: "D2.4", d3Paradigms: ["p:abm-protocol", "p:abm"], depth: "D4"
			projectUrl: "https://arxiv.org/html/2611.08932v1"
			modelingPurpose: "descriptive", formalismKind: "textual_dsl"
			appliesLenses: ["lens:modeling-simulation", "lens:knowledge-ontology-logic"]
			servesDomains: ["dom:education", "dom:software-sdlc"]
			pool: "newcomers", maturity: "preview", surfaces: ["spec-only"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-25", evidenceKind: "secondary_only", rationaleStatus: "unverified_seed"
			nonClaims: "Preprint indexed via summary only; cannot guarantee reproducibility when external LLM providers update silently."
		}
		"mod:visa-abm": {
			id: "mod:visa-abm", name: "VISA ABM Description Protocol", summary: "Table-based, symbol-driven, machine-parseable ABM description protocol bridging conceptual spec and execution (arXiv:2607.28027)."
			d1Arena: "arena:modeling-systems", d2Family: "D2.4", d3Paradigms: ["p:abm-protocol", "p:abm"], depth: "D4"
			projectUrl: "https://arxiv.org/html/2607.28027v1"
			modelingPurpose: "descriptive", formalismKind: "textual_dsl"
			appliesLenses: ["lens:modeling-simulation", "lens:knowledge-ontology-logic"]
			servesDomains: ["dom:education", "dom:software-sdlc"]
			pool: "newcomers", maturity: "preview", surfaces: ["spec-only"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-25", evidenceKind: "secondary_only", rationaleStatus: "unverified_seed"
			nonClaims: "Preprint indexed via summary only; HAHA OddVisaSpec adapts its machine-parseable philosophy rather than implementing full VISA tables."
		}
		"mod:rhem": {
			id: "mod:rhem", name: "Relational Hyperevent Models (RHEM)", summary: "Statistical Cox-regression model family for time-stamped higher-order hyperedges and tailored null distributions (arXiv:2506.01408)."
			d1Arena: "arena:modeling-systems", d2Family: "D2.6", d3Paradigms: ["p:temporal-hypergraph"], depth: "D3"
			projectUrl: "https://arxiv.org/html/2506.01408v1"
			modelingPurpose: "analytical", formalismKind: "causal_probabilistic"
			appliesLenses: ["lens:modeling-simulation", "lens:systems-cybernetics"]
			servesDomains: ["dom:education", "dom:business-operations"]
			pool: "newcomers", maturity: "active", surfaces: ["spec-only"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-25", evidenceKind: "secondary_only", rationaleStatus: "unverified_seed"
			nonClaims: "HAHA implements a deterministic seeded permutation null baseline inspired by RHEM, NOT full Cox partial-likelihood estimation."
		}
		"mod:davis-sumara-cas": {
			id: "mod:davis-sumara-cas", name: "Davis & Sumara Complex Learning Systems (2006-2026)", summary: "Conceptual framework treating classrooms as nested, self-organizing complex adaptive systems governed by 5 enabling conditions (diversity, redundancy, enabling constraints, neighbor interactions, distributed control)."
			d1Arena: "arena:modeling-systems", d2Family: "D2.6", d3Paradigms: ["p:conceptual-domain", "p:abm"], depth: "D3"
			modelingPurpose: "descriptive", formalismKind: "graphical_notation"
			appliesLenses: ["lens:systems-cybernetics", "lens:modeling-simulation"]
			servesDomains: ["dom:education"]
			pool: "core", maturity: "mature", surfaces: ["spec-only"], runtimes: ["language-agnostic"]
			recordedAt: "2026-12-25", evidenceKind: "secondary_only", rationaleStatus: "unverified_seed"
			nonClaims: "Conceptual interpretive framework — NOT executable software. Its 5 enabling conditions are necessary-enabling diagnostics, NOT sufficient guarantees of learning emergence."
		}
	}

	edges: [...meta.#TypedEdge]
	edges: [
		// Intra-arena relations
		{ from: "mod:bpmn-js", to: "mod:bpmn-2", type: "implemented_by" }
		{ from: "mod:ocel-2", to: "mod:bpmn-2", type: "distinguished_from", rationale: "Many-to-many object-centric event logs vs single-case workflow diagrams." }
		{ from: "mod:ocel-2", to: "mod:pm4py", type: "backend_of" }
		{ from: "mod:simpy", to: "mod:salabim", type: "competes_with" }
		{ from: "mod:openlca", to: "mod:brightway25", type: "competes_with" }
		{ from: "mod:bw2calc", to: "mod:brightway25", type: "backend_of", rationale: "Core matrix-based LCA calculation engine backing the Brightway 2.5 meta-package." }
		{ from: "mod:pysd", to: "mod:system-dynamics-family", type: "bridges_to", rationale: "Executes Vensim/XMILE stock-and-flow models in Python." }
		{ from: "mod:mesa", to: "mod:netlogo", type: "competes_with" }
		{ from: "mod:gama", to: "mod:netlogo", type: "competes_with", rationale: "Spatially explicit GIS/3D GAML ABM vs educational participatory NetLogo." }
		{ from: "mod:agents-jl", to: "mod:mesa", type: "competes_with", rationale: "High-speed Julia event-queue ABM vs Python AgentSet ecosystem." }
		{ from: "mod:concordia", to: "mod:mesa", type: "distinguished_from", rationale: "Non-deterministic LLM Game-Master social simulation vs seeded rule-based numerical ABM." }
		{ from: "mod:odd-plus-llm", to: "mod:odd-protocol", type: "bridges_to", rationale: "Adds 5 LLM specification blocks (model, context, parsing, stochasticity) onto classic ODD." }
		{ from: "mod:visa-abm", to: "mod:odd-protocol", type: "complemented_by", rationale: "Machine-parseable symbol tables vs prose-centric ODD narratives." }
		{ from: "mod:rhem", to: "mod:networkx", type: "distinguished_from", rationale: "Higher-order temporal hyperedge null models vs primarily pairwise static/graph utilities." }
		{ from: "mod:davis-sumara-cas", to: "mod:vsm", type: "complemented_by", rationale: "Nested complex adaptive learning conditions complement Beer's S1-S5 cybernetic recursion (both preserve autonomy vs coherence)." }
		{ from: "mod:davis-sumara-cas", to: "mod:mesa", type: "distinguished_from", rationale: "Interpretive educational complexity frame vs executable numerical simulation library." }
		{ from: "mod:dowhy", to: "mod:causal-dag", type: "implemented_by" }
		{ from: "mod:causal-dag", to: "mod:system-dynamics-family", type: "distinguished_from", rationale: "Acyclic causal graphs vs feedback loops with explicit stocks/delays." }
		{ from: "mod:scipy-ode", to: "mod:stan", type: "complemented_by", rationale: "Programmatic Python reconciliation alongside GUI STAN." }
		// Cross-arena bridges to Arena #1 (verification-tools.cue) — ZERO duplication
		{ from: "mod:archimate", to: "tool:sysml-v2", type: "bridges_to", rationale: "Enterprise architecture vs formal MBSE systems specification (canonical in verification-tools.cue)." }
		{ from: "mod:bpmn-2", to: "tool:dmn-feel", type: "complemented_by", rationale: "Process choreography (BPMN) pairs with decision tables (DMN canonical in verification-tools.cue)." }
		{ from: "mod:mermaid", to: "tool:likec4", type: "distinguished_from", rationale: "Quick text-to-diagram renderer vs typed C4 architecture-as-code model." }
		{ from: "mod:mermaid", to: "tool:structurizr", type: "distinguished_from" }
		{ from: "mod:causal-dag", to: "tool:qca-sets", type: "complemented_by", rationale: "Probabilistic/interventional DAGs vs Boolean crisp-set QCA (canonical in verification-tools.cue)." }
		{ from: "mod:petri-nets", to: "tool:tla-plus", type: "distinguished_from", rationale: "Graphical concurrent token nets vs temporal state-machine verification." }
	]
}
