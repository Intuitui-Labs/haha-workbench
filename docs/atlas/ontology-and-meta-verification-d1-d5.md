# D1–D5 Recursive Index: Ontology, Schema, Formal Reasoning & Meta-Verification

> **Why this file exists:** [`meta-verification-arena.md`](meta-verification-arena.md) is only the concise **`V0–V4+` active decision matrix**. This document is the **actual recursive `D1 → D2 → D3 → D4 → D5` exhaustive map** proving empirically that even this entire world terminates cleanly at **5 levels max (`D5`)** — extra properties (`License`, `Runtime`, `CLI/MCP`, `DX`, `Status`, `Time`, `VerificationTier`) are **orthogonal facets/columns**, never `D6+`.
>
> **Legend:** `✓` = live-verified Dec 2026 in this session · `~` = `unverified_seed` (standard/tool version or license not yet live-checked here).
>
> **Snapshot `recorded_time`:** `2026-12-22`.

---

## D1 — Arena: Ontology, Schema, Formal Reasoning & Meta-Verification

| D2 Sub-discipline *(8 finite jobs)* | Primary `V`-Tier | HAHA Workbench Mapping |
| :--- | :---: | :--- |
| **D2.1** Semantic Web & Upper/Domain Ontologies | `V3` | `ontology-dag` cartridge / `YamlOntologyCodec` *(deferred RDF/OWL sidecar)* |
| **D2.2** Closed-World Typed Config, Contracts & Data Schemas | `V2` | **`ontology/atlas.cue` (`CUE v0.18.1`)**, `ISchemaValidator` (`Zod 4.6.7`), `HahaJsonCodec` |
| **D2.3** Static Architecture, Boundary, Coupling & Structural Lint | `V1` | **Dual-port `IArchRulePort` (`archunit` + `dependency-cruiser`)**, `tests/purity.test.ts` |
| **D2.4** Requirements, MBSE Metamodels, Traceability & Policy-as-Code | `V2–V3` | `placid-sdlc` / `ontology-dag` / `AGENTS.md` + `docs/plans/` *(policy engines deferred)* |
| **D2.5** Logic Programming, Knowledge Graphs & Rule Engines | `V3` | `qca-sets` (Boolean cousin) / deferred graph-query sidecar |
| **D2.6** Bounded Model Checking, Relational SAT & SMT Solvers | `V4` | Deferred sidecar for temporal/delay invariants (`Quint` first pick; watch `TLA-ts`) |
| **D2.7** Interactive Theorem Proving & Verification-Aware Languages | `V4+` | Out-of-scope for daily workbench *(specialist research proofs only)* |
| **D2.8** Runtime Contracts, Property-Based, Fuzz & Model-Based Testing | `V0–V1` | **`Vitest 5.1.2`**, `tests/ontology.completeness.test.ts`, `tests/haha.test.ts` *(PBT deferred)* |

*(8 distinct `D2` jobs cover the entire arena. Adding another tool slots under an existing `D2`/`D3` — it does not create `D6`.)*

---

## D2.1 — Semantic Web & Upper/Domain Ontologies *(Open-World Reasoning)*

| D3 Paradigm / Standard | D4 Tool / Spec | D5 Binding / Surface / Version *(Hard Cap)* | Fact | HAHA Mapping |
| :--- | :--- | :--- | :---: | :--- |
| **Upper / Foundational Ontologies** | **BFO** *(Basic Formal Ontology)* | ISO/IEC 21838-2, OWL/RDF files (`spec-only`) | `~` | Reference discipline for `dimension` vs `domain` (`Layer M`) |
| **Upper / Foundational Ontologies** | **DOLCE** | Description-logics upper ontology (`spec-only`) | `~` | Reference only |
| **Open-World Graph & Vocabularies** | **RDF 1.2 / RDFS / SPARQL 1.2** | W3C 2025–26 Rec updates; Turtle, TriG, JSON-LD, Jelly | `✓` | Deferred (`commonFormats` reference) |
| **Open-World Graph & Vocabularies** | **OWL 2 (DL / EL / RL)** | Functional `.ofn` / OWL/XML `.owx` / RDF/XML `.owl` | `✓` | Deferred (closed-world `CUE` does **not** do OWL inference) |
| **Open-World Graph & Vocabularies** | **SKOS** | Thesaurus / broader-narrower (`spec-only`) | `~` | Conceptual neighbor to `D1–D5` taxonomy |
| **Graph Constraint Validation** | **SHACL 1.2** | W3C 2025–26 Rec updates; shapes + SPARQL targets | `✓` | Closest open-world cousin to `CUE` |
| **Graph Constraint Validation** | **`shacl-engine`** | JS/TS (`rdf-ext-cli`, MIT) | `✓` | Deferred (only if RDF triples enter repo) |
| **Graph Constraint Validation** | **`pySHACL`** | Python CLI/lib | `~` | Deferred Python sidecar |
| **Data-Schema-to-OWL Bridge** | **`LinkML`** | Python CLI (`linkml-validate`, Apache-2.0) → JSON Schema/OWL | `✓` | **`misfit`** for ontology checking *(fine as codec fixture in `tests/fixtures/`)* |
| **Ontology Authoring & Stores** | **`Protégé` / `ROBOT`** | JVM desktop / CLI pipeline (OBO workflows) | `~` | Deferred (heavy Java toolchain) |
| **Ontology Authoring & Stores** | **`Oxigraph`** | Rust/Py SPARQL store `v0.5.14` (Dec 2026, MIT/Apache-2.0) | `✓` | Deferred (pre-1.0 churn) |
| **Editor / LSP Tooling** | **`turtle-language-server`** | `v0.21.3` (Dec 2026) — TTL/SPARQL/JSON-LD/OWL/SHACL LSP | `✓` | Reference for human DX if adopting RDF later |

---

## D2.2 — Closed-World Typed Config, Contracts & Data Schemas

| D3 Paradigm / Standard | D4 Tool / Spec | D5 Binding / Surface / Version *(Hard Cap)* | Fact | HAHA Mapping |
| :--- | :--- | :--- | :---: | :--- |
| **Unified Types + Values + Constraints** | **`CUE`** | `v0.18.1` (Dec 16, 2026, Apache-2.0, Go binary, `cue vet`/`export`) | `✓` | **`adopt` — `ontology/atlas.cue` (`V2` core rail)** |
| **Unified Types + Values + Constraints** | **Apple `Pkl`** | `0.33.x` (Apache-2.0, CLI/JVM, `pkl eval`) | `✓` | `defer` (overlap with `CUE`) |
| **Unified Types + Values + Constraints** | **`Nickel`** | `1.17.0` (Jun 2026, MIT, Rust CLI `nickel export`) | `✓` | `defer` (overlap with `CUE`) |
| **Typed Functional Config** | **`Dhall` / `Jsonnet`** | Totality-guaranteed / Go-C++ config langs (`cli`) | `~` | `defer` (less constraint-focused than `CUE`) |
| **JSON & Wire Schemas** | **JSON Schema** | `2020-12` / emitters from `CUE`, `Zod`, `TypeSpec` | `~` | Export target for interop (`ICodecPort`) |
| **TS Runtime Schema Contract** | **`Standard Schema v1`** | Zero-dep TS interface (`standard-schema`) | `✓` | **Built — `src/ports/ISchemaValidator.ts`** |
| **TS Runtime Schema Contract** | **`Zod`** | `4.6.7` (MIT, TS/Browser/Node) | `✓` | **Built — `src/adapters/schema/StandardSchemaAdapter.ts`** |
| **TS Runtime Schema Contract** | **`Valibot` / `ArkType`** | Alternative Standard Schema v1 adapters | `~` | Swappable behind `ISchemaValidator` |
| **API / Event Contract IDLs** | **`TypeSpec`** | `1.19.0` (Microsoft, emits OpenAPI/JSON Schema/clients) | `✓` | Reference for future multi-repo API contracts |
| **API / Event Contract IDLs** | **OpenAPI / AsyncAPI / GraphQL SDL** | REST / event / query IDL specs | `~` | Indexed in `software-sdlc` (`src/core/atlas.ts`) |
| **Binary Serialization IDLs** | **Protobuf / Avro / Cap'n Proto** | Schema-evolution wire formats | `~` | Deferred (Git plain JSON fits solo+agents) |

---

## D2.3 — Static Architecture, Boundary, Coupling & Structural Lint

| D3 Paradigm / Standard | D4 Tool / Spec | D5 Binding / Surface / Version *(Hard Cap)* | Fact | HAHA Mapping |
| :--- | :--- | :--- | :---: | :--- |
| **TS Import & Layer Boundaries** | **`archunit` (`ArchUnitTS`)** | `2.6.0` (MIT, Vitest API, real TS compiler, fails empty selectors) | `✓` | **`dual-port` — `tests/arch/ArchUnitTSAdapter.ts`** |
| **TS Import & Layer Boundaries** | **`dependency-cruiser`** | `18.9.1` (Dec 8, 2026, MIT, CLI + JS API + DOT, ~3.5× faster) | `✓` | **`dual-port` — `tests/arch/DependencyCruiserAdapter.ts`** |
| **TS Import & Layer Boundaries** | **`eslint-plugin-boundaries`** | `7.4.5` (Nov 25, 2026, `Policies` API, ESLint rule) | `✓` | `defer` (repo does not currently run ESLint) |
| **TS Import & Layer Boundaries** | **`ts-arch` (`tsarch`)** | `5.4.1` (Dec 2024, TS 3.9, silent empty tests) | `✓` | **`avoid`** |
| **Dead Code & Repo Hygiene** | **`Knip`** | `6.43.0` (Oct 2026, ISC, CLI) | `✓` | `defer` (high-value hygiene add-on) |
| **Dead Code & Repo Hygiene** | **`Biome`** | `2.5.x` (Aug 2026, MIT/Apache-2.0, Rust CLI) | `✓` | `defer` (lint/format speed) |
| **Dead Code & Repo Hygiene** | **`unimported` / `ts-prune`** | Archived / stuck 2021 | `✓` | **`avoid`** |
| **Structural AST Search & Security Lint** | **`ast-grep`** | `0.51.3` (Nov 2026, Rust CLI; security fix in `0.50.0+`) | `✓` | `defer` (great for structural code-drift rules!) |
| **Structural AST Search & Security Lint** | **`Semgrep` / `CodeQL`** | Rule-based / Datalog-backed taint & pattern scan | `~` | `defer` (overkill for solo local workbench) |
| **Architecture-as-Code Diagrams** | **`LikeC4` / `Structurizr`** | DSL → C4 views (`LikeC4` MIT + MCP) | `~` | Peer / interop reference for `Canvas` + `IDP` |

---

## D2.4 — Requirements, MBSE Metamodels, Traceability & Policy-as-Code

| D3 Paradigm / Standard | D4 Tool / Spec | D5 Binding / Surface / Version *(Hard Cap)* | Fact | HAHA Mapping |
| :--- | :--- | :--- | :---: | :--- |
| **Formal Systems Modeling (MBSE)** | **`SysML v2` / `KerML 1.0`** | OMG final adoption Jun–Jul 2025; 2026-10 RTF ballots; textual + graphical | `✓` | Major conceptual sibling to `ontology-dag` + `placid-sdlc` *(verification def ≠ evidence!)* |
| **Requirements Traceability** | **`StrictDoc`** | `0.28.1` (Aug 2026, Apache-2.0, Python `.sdoc`, reduced cap Q4 2026) | `✓` | `defer` (watch maintenance capacity) |
| **Requirements Traceability** | **`ReqIF` / `OSLC` / `Doorstop` / `Sphinx-Needs`** | Regulated/Git-doc trace specs & CLIs | `~` | Reference only |
| **Architecture Decisions** | **`MADR` / `ADR`** | Lightweight Markdown decision records in Git | `~` | Informal equivalent lives in `INTENT.md`, `AGENTS.md`, `chronicle` |
| **Policy-as-Code (General & AuthZ)** | **`OPA` (`Rego`)** | General Datalog-like policy engine (CNCF, Go CLI) | `✓` | `defer` (candidate if agent tool-call guardrails need policy engine) |
| **Policy-as-Code (General & AuthZ)** | **`Cedar`** | CNCF Sandbox (Oct 2025), Rust authZ policy lang | `✓` | `defer` (focused on permit/forbid authZ, not schemas) |
| **Policy-as-Code (Config/K8s)** | **`KCL`** | Config & constraint lang | `~` | `defer` (overlap with `CUE`) |

---

## D2.5 — Logic Programming, Knowledge Graphs & Rule Engines

| D3 Paradigm / Standard | D4 Tool / Spec | D5 Binding / Surface / Version *(Hard Cap)* | Fact | HAHA Mapping |
| :--- | :--- | :--- | :---: | :--- |
| **Fact-Driven Datalog** | **`Soufflé`** | C++ compiled / CLI Datalog (`-F`/`-D`), TPLP Jul 2026 benchmark | `✓` | `defer` (future fast transitive impact / `placid` reachability sidecar) |
| **Fact-Driven Datalog** | **`CozoDB` / `Ascent`** | Embedded Rust Datalog | `~` | `defer` (if embedded graph queries exceed TS loops) |
| **Answer Set Programming (ASP)** | **`Clingo`** | Ground-and-solve ASP (active 2026, TPLP Jul 2026 benchmark) | `✓` | `defer` (combinatorial constraint / configuration solving) |
| **Query-Driven Logic** | **`XSB` / `SWI-Prolog` / `Scryer`** | Tabled/ISO Prolog query-driven inference | `✓` | Reference only |
| **Business Decision Tables & Rules** | **OMG `DMN` / `FEEL`** | XML decision tables + expression lang | `~` | Indexed in `business-process` (`src/core/atlas.ts`) |
| **Set-Theoretic / Boolean Config Analysis** | **Crisp-set QCA (Quine–McCluskey)** | Pure TS evaluator in repo | `✓` | **Built — `src/cartridges/qca-sets/qca.ts`** |

---

## D2.6 — Bounded Model Checking, Relational SAT & SMT Solvers

| D3 Paradigm / Standard | D4 Tool / Spec | D5 Binding / Surface / Version *(Hard Cap)* | Fact | HAHA Mapping |
| :--- | :--- | :--- | :---: | :--- |
| **Executable State-Machine Specs** | **`Quint`** | Apache-2.0, npm CLI + Apalache/TLC + MBT + agent skills (Studio Beta Nov 2026) | `✓` | **`defer` — first `V4` pick** for stateful/patch/nudge invariants |
| **Executable State-Machine Specs** | **`TLA+` (`TLC` / `Apalache`)** | Classic spec language + JVM checkers | `~` | Underlying backend used by `Quint` |
| **Executable State-Machine Specs** | **`TLA-ts`** | Dec 2026 preview (~2 wks old), TS → TLA+, license/bug claims `unverified` | `✓` | `watch` (too young to adopt yet) |
| **Relational / Structural SAT** | **`Alloy 6`** | `6.2.0` (Jan 2025, MIT, JVM `>=17`, installed `21.0.13`, weak headless CLI) | `✓` | `defer` (strongest for time-free relational disjointness counterexamples) |
| **SMT Solvers** | **`Z3` / `cvc5`** | SMT-LIB 2 solvers; *PLDI 2026 `CAST` fuzzer found 42 bugs (33 fixed)* | `✓` | Backend inside `Apalache`/`Dafny`; reminder even solvers have bugs! |
| **Specialized Concurrent / Timed Checkers** | **`SPIN` / `UPPAAL` / `P` / `Stateright` / `PRISM`** | Protocols / timed automata / Rust actors / probabilistic MC | `~` | Reference only (pull if domain requires) |

---

## D2.7 — Interactive Theorem Proving & Verification-Aware Languages

| D3 Paradigm / Standard | D4 Tool / Spec | D5 Binding / Surface / Version *(Hard Cap)* | Fact | HAHA Mapping |
| :--- | :--- | :--- | :---: | :--- |
| **Interactive Proof Assistants (ITP)** | **`Lean 4`** | `4.36.0` (Nov 16, 2026, Apache-2.0, `lake`/`lean`) | `✓` | `defer` (unbounded math / formalization research) |
| **Interactive Proof Assistants (ITP)** | **`The Rocq Prover`** *(ex-Coq)* | `9.3.0` (Jul 2026; renamed Mar 2025; `Rocq Platform 2026.07.0`) | `✓` | `defer` (industrial dependent-type proofs) |
| **Interactive Proof Assistants (ITP)** | **`Isabelle/HOL` / `Agda` / `Idris 2`** | Higher-order / dependent type assistants | `~` | Reference only |
| **Verification-Aware Languages** | **`Dafny`** | `4.11.0` (active, compiles verified specs; NuGet/CLI) | `✓` | `defer` (middle ground between tests & ITP) |
| **Verification-Aware Languages** | **`F*` / `Verus` / `Kani`** | Verified C/Rust tooling | `~` | Reference only (if Rust sidecar grows critical) |

---

## D2.8 — Runtime Contracts, Property-Based, Fuzz & Model-Based Testing

| D3 Paradigm / Standard | D4 Tool / Spec | D5 Binding / Surface / Version *(Hard Cap)* | Fact | HAHA Mapping |
| :--- | :--- | :--- | :---: | :--- |
| **Unit, Integration & Contract Gates** | **`Vitest`** | `5.1.2` (MIT, Node/TS, `globals: true` for `archunit`) | `✓` | **Built — `6/6` suites, `40/40` tests** |
| **Unit, Integration & Contract Gates** | **Custom `M⇄I` Completeness Gate** | `tests/ontology.completeness.test.ts` + `cue vet`/`export` | `✓` | **Built — enforces `R1–R9` & `D1–D5` cap loudly** |
| **Property-Based Testing (PBT)** | **`fast-check`** | TS/JS arbitrary generator + shrinking | `~` | Best next `V0/V1` add-on for `patch`/`inverseOps` round-trips! |
| **Property-Based Testing (PBT)** | **`Hypothesis` / `proptest`** | Python / Rust PBT libraries | `~` | Sidecar equivalents |
| **Model-Based & API Fuzzing** | **`Quint Connect` / `Schemathesis` / `Pact`** | Spec-to-code MBT / OpenAPI fuzz / consumer contracts | `~` | Pull only when multi-service APIs or `Quint` specs exist |

---

## Why This Proves the "Max 5 Levels" Thesis Empirically
1. **Breadth is finite:** Even sweeping Semantic Web, Config/Contracts, Architecture Testing, MBSE (`SysML v2`), Policy-as-Code, Logic Programming, Model Checking, Proof Assistants, and Runtime Contracts landed in **8 `D2` jobs**, **~28 `D3` paradigms**, and **62 `D4` tool/spec rows** (`38` live-verified Dec 2026 `✓`, `24` explicitly marked `unverified_seed` `~`).
2. **Depth stopped cold at `D5`:** Every single row terminated at binding/surface/version/CLI/API (`D5`). Nothing needed `D6`.
3. **Orthogonal axes absorbed the rest:** `License`, `VerificationTier` (`V0–V4+`), `Time` (`recorded_time` version churn), `Confidence` (`✓` vs `~`), and `HAHA Mapping` live cleanly as **columns/facets**.
4. **Immediate practical ROI surfaced by doing this recursively:**
   - Caught **`Coq → The Rocq Prover` (`9.3.0`)** rename & **`SysML v2 / KerML 1.0` official adoption**.
   - Surfaced **`fast-check`** (PBT for `applyPatchBatch` + `inverseOps` round-trips!) and **`ast-grep 0.51.3`** (structural code-drift lint) as high-leverage zero-bloat candidates we had *missed* in the flat `meta-verification-arena.md` table!
   - Surfaced **`PLDI 2026 CAST`** empirical finding on `Z3`/`cvc5` soundness bugs — reminding us why **dual-checking** matters even at `V4`!
