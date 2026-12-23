# Epistemic Sensemaking & 4-Function Scorecard

> **Auto-generated** from `ontology/sensemaking/` via `pnpm run atlas:generate` — do not hand-edit.
> Arena: `arena:meta-verification` · Schema `v0.1.0` · Recorded `2026-12-23`

## 1. 4-Function Completeness Scorecard

| Function | Layer | Live Metric | Honest Note |
| :--- | :--- | :--- | :--- |
| **1. What** *(ontology)* | `ontology/arenas/` | 80/80 (100.0%) `D1–D5` + pool/maturity | Schema complete |
| **2. Where** *(sources)* | `ontology/sources/` | 15/26 verified · 26/26 declare `doesNotCover` | Unverified seeds marked explicitly |
| **3. How** *(pipeline)* | `scripts/pipeline/` | 2/26 pulled · 32/80 (40.0%) linked | Fetching declared externalRefs differs from discovering unknown tools/sources. |
| **4. Make Sense** *(epistemic)* | `ontology/sensemaking/` | 7 claims (6/80 tools) · 1 open / 3 resolved conflicts · 3 trade-offs · 2 traces | Intentionally minimal: seeded from verified findings only |

## 2. Disagreements & Belnap Conflicts

| ID | Subject | Field | Status | Positions | Resolution |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `conflict:cbmc-input-languages` | `tool:cbmc` | `inputLanguages` | `resolved_keep_local` | `fm-tools`: `["C"]` vs `local-seed`: `["C","C++"]` | FM-Tools scopes CBMC to its SV-COMP C submission (svcomp23); dropping C++ would lose true upstream scope. |
| `conflict:prism-grouped-family` | `tool:prism` | `name` | `resolved_split_entry` | `fm-tools`: `"PRISM"` vs `local-seed`: `"SPIN / UPPAAL / P / Stateright / PRISM"` | Split PRISM into standalone tool:prism (1:1 FM-Tools mapping) linked to grouped tool:specialized-mc via complemented_by. |
| `conflict:quint-spdx-license` | `tool:quint` | `spdxLicense` | `open` | `npm`: `"Apache 2.0"` vs `local-seed`: `"Apache-2.0"` | *(open)* |
| `conflict:tla-plus-fm-tools-ref` | `tool:tla-plus` | `externalRefs` | `resolved_take_upstream` | `local-seed`: `"fm-tools:tla+"` vs `fm-tools`: `null` | Removed dangling unverified fm-tools:tla+ seed ref after verifying live FM-Tools directory contains no TLA+ entry. |

## 3. Comparative Trade-off Cards

### `tradeoff:antt-vs-lean4-vs-rocq` — Which interactive theorem prover / kernel fits agent-assisted verification?
- **Candidates:** `tool:antt`, `tool:lean4`, `tool:rocq` · **Status:** `unverified_seed` (`secondary_only`)
- **Wins when:** Use Lean 4 or Rocq when mature proof libraries, IDE tooling, and community audits are required. | Track AnTT strictly inside pool: 'newcomers' as an experimental cubical/Rust-like research reference.
- **Fails when:** Treating viral demos or unverified preview tools as production-ready verification kernels.
- **Rebuttals:** AnTT comparison rests on secondary audit (dev.to/naditu) + repo README snapshot, not a line-by-line kernel audit.
- **Non-claims:** Unverified seed comparison; Lean 4 and Rocq entries have not been benchmarked on the same proof task in this repo.

### `tradeoff:archunit-vs-depcruise` — Which TypeScript architecture boundary checker should guard haha-workbench?
- **Candidates:** `tool:archunit`, `tool:dependency-cruiser` · **Status:** `verified` (`primary_source_read`)
- **Wins when:** Keep both behind the dual-port seam (tests/arch/arch.dual.test.ts) when architectural drift is load-bearing. | Use dependency-cruiser standalone for fast CLI visualization and large monorepo pre-commit checks. | Use ArchUnitTS standalone when Vitest-native TS AST rules and empty-selector guards matter most.
- **Fails when:** Relying on either single tool alone can mask selector misconfiguration or blind spots. | Neither tool proves runtime behavior, data validity, or logical soundness.
- **Rebuttals:** Dual-port adds ~2.6s test overhead — acceptable in CI/full test runs, unnecessary in tight inner edit loops.
- **Non-claims:** Measured only on haha-workbench repository size; does not benchmark 100k-file monorepos.

### `tradeoff:cue-vs-shacl-vs-yaml-ld` — How should ontology schemas, constraints, and agent-readable linked data divide labor?
- **Candidates:** `tool:cue`, `tool:shacl`, `tool:yaml-ld` · **Status:** `verified` (`primary_source_read`)
- **Wins when:** Author once in CUE for closed-world invariants, then compile JSON/JSON-LD/YAML-LD/MD views for agents and humans. | Use SHACL when ingesting open-world external RDF knowledge graphs.
- **Fails when:** Using YAML-LD alone as a schema validator lets invalid/hallucinated fields pass silently. | Forcing quantified relational proofs (forall x,y) or graph cycles into CUE alone exceeds CUE's design.
- **Rebuttals:** CUE requires installing the cue binary (v0.18.1) in dev/CI; zero runtime cost in src/core.
- **Non-claims:** Does not benchmark CUE vs SHACL validator throughput on million-triple graphs.

## 4. Field-Level Claim Provenance

| Claim | Subject | Field | Value | State | Mode | Source | Snapshot |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- | :--- |
| `claim:archunit.releaseDate` | `tool:archunit` | `releaseDate` | `"2026-12-21"` | `supported` | `empirical` | `npm` | `npm-registry:2026-12-21:` |
| `claim:cbmc.latestVersion` | `tool:cbmc` | `latestVersion` | `"svcomp23"` | `supported` | `empirical` | `fm-tools` | `515b06d46c49b0582915c49c` |
| `claim:cpachecker.doi` | `tool:cpachecker` | `doi` | `"10.5281/zenodo.24339049"` | `supported` | `empirical` | `fm-tools` | `515b06d46c49b0582915c49c` |
| `claim:cpachecker.latestVersion` | `tool:cpachecker` | `latestVersion` | `"4.3"` | `supported` | `empirical` | `fm-tools` | `515b06d46c49b0582915c49c` |
| `claim:esbmc.latestVersion` | `tool:esbmc` | `latestVersion` | `"svcomp27"` | `supported` | `empirical` | `fm-tools` | `515b06d46c49b0582915c49c` |
| `claim:knip.latestVersion` | `tool:knip` | `latestVersion` | `"6.57.0"` | `supported` | `empirical` | `npm` | `npm-registry:2026-12-21:` |
| `claim:prism.spdxLicense` | `tool:prism` | `spdxLicense` | `"GPL-2.0-only"` | `supported` | `empirical` | `fm-tools` | `515b06d46c49b0582915c49c` |

## 5. Auditable Reasoning Traces

### `trace:fm-tools-monorepo-fork-guard` — Should Tier-2 canonical_repo_url matching auto-map when a local entry already claims a different externalId in the same catalog?
- **Mode:** `empirical` · **State:** `supported` · **Verifier:** `pnpm test tests/pipeline.test.ts`
- **Falsifier:** Would be refuted if two distinct FM-Tools YAML entries legitimately acted as exact duplicate aliases for one local entry with identical semantics.
- **Conclusion:** Adopted H2 in scripts/pipeline/contract.mjs (commit f2eb9c2): Tier-2 emits needsHumanReview when existing externalRefs for the same catalog differ.
- **Non-claims:** Does not automatically detect whether a flagged fork should become a standalone tool:* entry or a variant_of edge.

### `trace:four-function-split` — Does separating Layer 4 (sensemaking) from Layers 1-3 catch defects missed by entry-level prose?
- **Mode:** `dialectical` · **State:** `unknown` · **Verifier:** `node ./scripts/sensemaking/check-sensemaking.mjs`
- **Falsifier:** Refuted if check-sensemaking.mjs and Layer 4 records catch zero real contradictions, open conflicts, or ungrounded claims beyond registry.cue across two arenas.
- **Conclusion:** Implemented minimal 4-record Layer 4 schema (ontology/sensemaking/) seeded strictly with live session findings; Alloy 6 relational port deferred until justified.
- **Non-claims:** Hypothesis H2 is only partially tested on 1 arena (verification-tools); remains unknown until tested across a second arena.

