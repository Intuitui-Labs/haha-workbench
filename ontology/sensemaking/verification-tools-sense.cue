// 4B (Contextual Sensemaking — Human, Decision-Driven, Sparse by Design)
// Mechanical 4A field provenance & detected conflicts are auto-emitted into ontology/imported/*.receipt.json
// by scripts/pipeline/run.mjs (zero hand-typing). This file keeps ONLY human conflict resolutions,
// decision-scoped trade-off cards, and auditable reasoning traces.

package sensemaking

sensemaking: #SensemakingBundle & {
	schemaVersion: "0.1.0"
	arenaId:       "arena:meta-verification"
	recordedAt:    "2026-12-23"

	// Intentionally empty: 4A provenance lives on the Function 3 pipeline receipts (zero hand-typing).
	claims: {}

	conflicts: {
		"conflict:cbmc-input-languages": {
			id: "conflict:cbmc-input-languages", subjectId: "tool:cbmc", field: "inputLanguages"
			positions: [
				{ sourceId: "fm-tools", snapshotRef: "515b06d46c49b0582915c49c7981111ee1163531", value: ["C"], note: "SV-COMP submission metadata lists C only." },
				{ sourceId: "local-seed", snapshotRef: "ontology/arenas/verification-tools.cue", value: ["C", "C++"], note: "CBMC supports C and C++ upstream." },
			]
			status:          "resolved_keep_local"
			resolutionBasis: "FM-Tools scopes CBMC to its SV-COMP C submission (svcomp23); dropping C++ would lose true upstream scope."
			decidedBy:       "human"
			decidedAt:       "2026-12-23"
		}
		"conflict:prism-grouped-family": {
			id: "conflict:prism-grouped-family", subjectId: "tool:prism", field: "name"
			positions: [
				{ sourceId: "fm-tools", snapshotRef: "515b06d46c49b0582915c49c7981111ee1163531", value: "PRISM", note: "Single probabilistic model checker entry." },
				{ sourceId: "local-seed", snapshotRef: "ontology/arenas/verification-tools.cue", value: "SPIN / UPPAAL / P / Stateright / PRISM", note: "Grouped family entry prior to split." },
			]
			status:          "resolved_split_entry"
			resolutionBasis: "Split PRISM into standalone tool:prism (1:1 FM-Tools mapping) linked to grouped tool:specialized-mc via complemented_by."
			decidedBy:       "policy_rule"
			decidedAt:       "2026-12-23"
		}
		"conflict:quint-spdx-license": {
			id: "conflict:quint-spdx-license", subjectId: "tool:quint", field: "spdxLicense"
			positions: [
				{ sourceId: "npm", snapshotRef: "npm-registry:2026-12-21:14pkgs", value: "Apache 2.0", note: "Space-separated non-SPDX string in npm package.json." },
				{ sourceId: "spdx", snapshotRef: "4103e93", value: "Apache-2.0", note: "Canonical ISO/IEC 5962 SPDX license ID ('Apache 2.0' rejected by validator)." },
			]
			status:          "resolved_keep_local"
			resolutionBasis: "SPDX License List 4103e93 validates 'Apache-2.0' (true) and rejects 'Apache 2.0' (false); canonical SPDX ID retained."
			decidedBy:       "policy_rule"
			decidedAt:       "2026-12-23"
		}
		"conflict:semgrep-lgpl-version": {
			id: "conflict:semgrep-lgpl-version", subjectId: "tool:semgrep", field: "spdxLicense"
			positions: [
				{ sourceId: "local-seed", snapshotRef: "ontology/arenas/verification-tools.cue", value: "LGPL-2.1-only", note: "Local seed prior to PyPI pull." },
				{ sourceId: "pypi", snapshotRef: "pypi:2026-12-18:7pkgs", value: "LGPL-2.1-or-later", note: "Matches upstream semgrep/semgrep cli/pyproject.toml line 23." },
			]
			status:          "resolved_take_upstream"
			resolutionBasis: "Upstream semgrep/semgrep develop cli/pyproject.toml (line 23) declares license = 'LGPL-2.1-or-later', agreeing with PyPI 1.190.0."
			decidedBy:       "policy_rule"
			decidedAt:       "2026-12-23"
		}
		"conflict:tla-plus-fm-tools-ref": {
			id: "conflict:tla-plus-fm-tools-ref", subjectId: "tool:tla-plus", field: "externalRefs"
			positions: [
				{ sourceId: "local-seed", snapshotRef: "git:58dc86f", value: "fm-tools:tla+", note: "Unverified seed ref claiming TLA+ existed in FM-Tools." },
				{ sourceId: "fm-tools", snapshotRef: "515b06d46c49b0582915c49c7981111ee1163531", value: null, note: "No tla+.yml entry found in live 173-file snapshot." },
			]
			status:          "resolved_take_upstream"
			resolutionBasis: "Removed dangling unverified fm-tools:tla+ seed ref after verifying live FM-Tools directory contains no TLA+ entry."
			decidedBy:       "policy_rule"
			decidedAt:       "2026-12-23"
		}
	}

	tradeoffs: {
		"tradeoff:archunit-vs-depcruise": {
			id: "tradeoff:archunit-vs-depcruise", question: "Which TypeScript architecture boundary checker should guard haha-workbench?"
			candidates: ["tool:archunit", "tool:dependency-cruiser"]
			dimensions: [
				{ name: "Execution speed (real repo run)", winner: "tool:dependency-cruiser", notes: "dependency-cruiser@18.9.1 ~0.6s vs archunit@2.6.0 ~2.6s in tests/arch/arch.dual.test.ts." },
				{ name: "Test ergonomics & empty-selector safety", winner: "tool:archunit", notes: "Vitest-native fluent assertions using TS compiler API; fails loudly on empty selectors." },
				{ name: "Graph reporting (DOT/JSON)", winner: "tool:dependency-cruiser", notes: "Built-in CLI DOT/JSON dependency graph exports." },
				{ name: "Rule agreement on haha-workbench", notes: "4/4 rules agreed (0 violations) in dual-port suite." },
			]
			winsWhen: [
				"Keep both behind the dual-port seam (tests/arch/arch.dual.test.ts) when architectural drift is load-bearing.",
				"Use dependency-cruiser standalone for fast CLI visualization and large monorepo pre-commit checks.",
				"Use ArchUnitTS standalone when Vitest-native TS AST rules and empty-selector guards matter most.",
			]
			failsWhen: [
				"Relying on either single tool alone can mask selector misconfiguration or blind spots.",
				"Neither tool proves runtime behavior, data validity, or logical soundness.",
			]
			rebuttals: [
				"Dual-port adds ~2.6s test overhead — acceptable in CI/full test runs, unnecessary in tight inner edit loops.",
			]
			evidenceKind:    "primary_source_read"
			rationaleStatus: "verified"
			sourceUrls: ["https://github.com/Intuitui-Labs/haha-workbench/blob/main/tests/arch/arch.dual.test.ts"]
			nonClaims:  "Measured only on haha-workbench repository size; does not benchmark 100k-file monorepos."
			recordedAt: "2026-12-23"
		}
		"tradeoff:cue-vs-shacl-vs-yaml-ld": {
			id: "tradeoff:cue-vs-shacl-vs-yaml-ld", question: "How should ontology schemas, constraints, and agent-readable linked data divide labor?"
			candidates: ["tool:cue", "tool:shacl", "tool:yaml-ld"]
			dimensions: [
				{ name: "Closed-world validation & disjunctions", winner: "tool:cue", notes: "CUE enforces closed structs, literal pins, and conditional G4/no-auto-core guards natively." },
				{ name: "Open-world RDF graph shapes", winner: "tool:shacl", notes: "SHACL validates RDF graphs under W3C standards without forcing closed authoring." },
				{ name: "Human/agent Linked Data interchange", winner: "tool:yaml-ld", notes: "YAML-LD 1.0 serializes @context + @graph cleanly for agents; not a validator." },
			]
			winsWhen: [
				"Author once in CUE for closed-world invariants, then compile JSON/JSON-LD/YAML-LD/MD views for agents and humans.",
				"Use SHACL when ingesting open-world external RDF knowledge graphs.",
			]
			failsWhen: [
				"Using YAML-LD alone as a schema validator lets invalid/hallucinated fields pass silently.",
				"Forcing quantified relational proofs (forall x,y) or graph cycles into CUE alone exceeds CUE's design.",
			]
			rebuttals: [
				"CUE requires installing the cue binary (v0.18.1) in dev/CI; zero runtime cost in src/core.",
			]
			evidenceKind:    "primary_source_read"
			rationaleStatus: "verified"
			sourceUrls: ["https://www.w3.org/TR/yaml-ld-10/", "https://github.com/Intuitui-Labs/haha-workbench/blob/main/scripts/build-atlas-projections.mjs"]
			nonClaims:  "Does not benchmark CUE vs SHACL validator throughput on million-triple graphs."
			recordedAt: "2026-12-23"
		}
		"tradeoff:antt-vs-lean4-vs-rocq": {
			id: "tradeoff:antt-vs-lean4-vs-rocq", question: "Which interactive theorem prover / kernel fits agent-assisted verification?"
			candidates: ["tool:antt", "tool:lean4", "tool:rocq"]
			dimensions: [
				{ name: "Ecosystem maturity & proof libraries", winner: "tool:lean4", notes: "Seed assessment: Lean 4 (Mathlib) and Rocq have mature ecosystems vs AnTT research preview." },
				{ name: "Kernel audit & maintenance status", notes: "AnTT/Rattle explicitly flagged as unmaintained/unaudited research preview (secondary audit only)." },
			]
			winsWhen: [
				"Use Lean 4 or Rocq when mature proof libraries, IDE tooling, and community audits are required.",
				"Track AnTT strictly inside pool: 'newcomers' as an experimental cubical/Rust-like research reference.",
			]
			failsWhen: [
				"Treating viral demos or unverified preview tools as production-ready verification kernels.",
			]
			rebuttals: [
				"AnTT comparison rests on secondary audit (dev.to/naditu) + repo README snapshot, not a line-by-line kernel audit.",
			]
			evidenceKind:    "secondary_only"
			rationaleStatus: "unverified_seed"
			nonClaims:       "Unverified seed comparison; Lean 4 and Rocq entries have not been benchmarked on the same proof task in this repo."
			recordedAt:      "2026-12-23"
		}
	}

	traces: {
		"trace:fm-tools-monorepo-fork-guard": {
			id: "trace:fm-tools-monorepo-fork-guard", question: "Should Tier-2 canonical_repo_url matching auto-map when a local entry already claims a different externalId in the same catalog?"
			mode: "empirical"
			premises: [
				"FM-Tools stores 9 sibling/fork tools (e.g. cpa-lockator, jbmc, esbmc-incr) sharing repositoryUrl with cpachecker, cbmc, or esbmc.",
				"Auto-mapping them overwrote parent tool diffs with 54 spurious update proposals.",
			]
			competingHypotheses: [
				"H1: Shared repositoryUrl implies same tool identity (auto-merge).",
				"H2: Shared repositoryUrl with a different externalId in the same catalog indicates a monorepo sibling or variant fork (halt for human review).",
			]
			falsifier:       "Would be refuted if two distinct FM-Tools YAML entries legitimately acted as exact duplicate aliases for one local entry with identical semantics."
			verifierCommand: "pnpm test tests/pipeline.test.ts"
			conclusion:      "Adopted H2 in scripts/pipeline/contract.mjs (commit f2eb9c2): Tier-2 emits needsHumanReview when existing externalRefs for the same catalog differ."
			epistemicState:  "supported"
			nonClaims:       "Does not automatically detect whether a flagged fork should become a standalone tool:* entry or a variant_of edge."
			recordedAt:      "2026-12-23"
		}
		"trace:four-function-split": {
			id: "trace:four-function-split", question: "Does separating Layer 4 (sensemaking) from Layers 1-3 catch defects missed by entry-level prose?"
			mode: "dialectical"
			premises: [
				"Live audit on Arena #1 showed withDiffersOn at 1/80 tools (1.25%) and 3/26 sources (11.5%).",
				"Entry-level evidenceKind blurred field provenance (e.g. cbmc's svcomp23 from FM-Tools vs C++ from local seed).",
				"Arena #2 (modeling-systems, 27 mod:* entries) reused ontology/meta/registry.cue unchanged; CUE immediately caught our mp:* -> p:* paradigm prefix drift.",
				"Live Arena #2 pulls (12 PyPI + 2 npm pkgs) emitted 64 auto-provenance records and 17 open conflicts automatically with 0 hand-typing, surfacing 5 non-SPDX raw license strings (mesa, pgmpy, pysd, scipy-ode, bpmn-js) plus a brightway25/bw2calc grouped-version mismatch (1.1.1 vs 4.2.0).",
			]
			competingHypotheses: [
				"H1: Entry-level prose rationale/nonClaims in registry.cue is sufficient.",
				"H2: Typed 4A auto-reconciliation (pipeline receipts) + sparse 4B records (ConflictRecord, TradeoffCard, ReasoningTrace) catch real contradictions across arenas without hand-typing prose.",
			]
			falsifier:       "Refuted if check-sensemaking.mjs and 4A/4B records catch zero real contradictions, open conflicts, or ungrounded claims beyond registry.cue across two arenas."
			verifierCommand: "node ./scripts/sensemaking/check-sensemaking.mjs"
			conclusion:      "H2 supported across 2 arenas: meta/registry.cue generalized unchanged; 4A auto-emission caught 17 concrete Arena #2 conflicts on first pull. Multi-arena onboarding still surfaced 4 single-arena assumptions we had to patch (CUE 1-pkg-per-dir, hardcoded Arena #1 paths in compiler/CLI/MCP/pipeline, and unscoped receipt aggregation in check-sensemaking.mjs)."
			epistemicState:  "supported"
			nonClaims:       "Does not evaluate Alloy 6 relational proofs (deferred) or verify whether 4B trade-off cards generalize equally well to Arena #2 (none authored yet)."
			recordedAt:      "2026-12-23"
		}
	}
}
