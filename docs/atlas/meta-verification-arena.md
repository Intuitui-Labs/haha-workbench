# Meta-Verification & Ontology Tool Arena *(Bounded ≤ 5-Level Map)*

> **Why "analysis paralysis" is a false dichotomy here:**
> Two orthogonal axes were being conflated:
> 1. **Structural Axis — Levels & Tool Families *(FINITE, ≤ 5 levels)*:** For a concrete engineering arena, there are only a handful of distinct jobs and mature contenders per job. Mapping them once **terminates**.
> 2. **Temporal Axis — Release Freshness & New Previews *(CONTINUOUS, DIFFERENT AXIS)*:** Versions (`Go 1.27.5`, `CUE v0.18.1`, `archunit 2.6.0`, `dependency-cruiser 18.9.1`) and new previews (`TLA-ts`, Dec 2026) keep evolving over `recorded_time`. That is **incremental maintenance**, not infinite upfront mapping.

---

## 1. Finite 5-Level Arena Decomposition

| Level | Job | What It Proves (and Does **Not** Prove) | Active Choice Here |
| :--- | :--- | :--- | :--- |
| **L0 — Concrete Code & Ground** | Live source files, runtime deps, real executions | Ground truth on disk; *not* intent | `src/`, `package.json`, `vitest` |
| **L1 — Architecture & Hygiene (TS)** | Real AST/import boundaries, cycles, dead code | Enforces layer purity & detects drift; *not* business/world meaning | **Dual-port:** `archunit 2.6.0` + `dependency-cruiser 18.9.1` *(behind `IArchRulePort`)* |
| **L2 — Closed-World Schema & Rationale** | Disjoint closed structs, conditional rationale rubric, enums, JSON export | Proves catalog completeness & type soundness; *not* open-world OWL inference | **`CUE v0.18.1`** (`cue vet`, `cue export`) |
| **L3 — Open-World Ontology / Traceability** | RDF/OWL inference, SPARQL, DO-178C requirement matrices | Needed for semantic-web inference or regulated traceability | **Deferred** (study only; avoid polyglot bloat) |
| **L4 — Temporal / Relational Model Checking** | Bounded counterexamples over mutable state, delays, or relational axioms | Proves invariants up to a bound; *not* unbounded theorem proving | **Deferred** (`Quint` / `Alloy 6.2.0` / watch `TLA-ts`) |

*(Note: Full theorem proving — e.g., **Lean 4.36.0** — sits above L4 as a specialist research step when bounded checking isn't enough.)*

---

## 2. Live-Verified Tool Matrix *(Recorded `2026-12-22`)*

| Tool | Level | Verified Version | License | Runtime / Deps | CLI | Human DX | AI DX | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`CUE`** | L2 | **`v0.18.1`** (Dec 16, 2026) | Apache-2.0 | Single Go binary (`~/.local/bin/cue`) | `cue vet`, `cue export` | High (unified types+data+rules) | **Excellent** (deterministic errors + JSON) | **`adopt`** |
| **Apple `Pkl`** | L2 | `0.33.x` (late 2026) | Apache-2.0 | Native CLI / JVM | `pkl eval` | High (OO-ish + LSP) | Good | `defer` (overlap w/ CUE) |
| **`Nickel`** | L2 | `1.17.0` (Jun 2026) | MIT | Rust / Cargo | `nickel export` | Good (typed config) | Good | `defer` (overlap w/ CUE) |
| **`archunit` (`ArchUnitTS`)** | L1 | **`2.6.0`** (npm `archunit`) | MIT | Node/TS (real TS API) | Via `vitest` | **High** (Vitest + DOT/Mermaid/D2) | **Excellent** (fails empty selectors!) | **`dual-port`** |
| **`dependency-cruiser`** | L1 | **`18.9.1`** (Dec 8, 2026) | MIT | Node/TS | `depcruise` | High (config + DOT) | **Excellent** (JSON + exit codes) | **`dual-port`** |
| **`Knip`** | L1 | `6.43.0` (Oct 2026) | ISC | Node/TS | `knip` | High (unused files/exports/cycles) | High | `defer` (hygiene add-on) |
| **`Biome`** | L1 | `2.5.x` (Aug 2026) | MIT/Apache-2.0 | Rust binary | `biome` | High (fast lint/format) | High | `defer` |
| **`ts-arch`** (`tsarch`) | L1 | `5.4.1` (Dec 2024) | MIT | Node/TS (TS 3.9!) | Via test | Weak (stale) | Weak (silent empty tests) | **`avoid`** |
| **`unimported` / `ts-prune`** | L1 | archived / npm stuck 2021 | MIT | Node/TS | CLI | Stale | Stale | **`avoid`** |
| **`LinkML`** | L3 | active | Apache-2.0 | Python | `linkml-validate` | Good for *data* schemas | Good | **`misfit`** for ontology checking *(per LinkML's own FAQ)* |
| **`shacl-engine`** | L3 | active 2026 | MIT | JS/TS | `rdf-ext-cli` | Verbose Turtle | Medium | `defer` (only if RDF needed) |
| **`Oxigraph`** | L3 | `v0.5.14` (Dec 9, 2026) | MIT/Apache-2.0 | Rust / Py | `oxigraph` | Heavy pre-1.0 | Good (SPARQL) | `defer` |
| **`StrictDoc`** | L3 | `0.28.1` (Aug 2026) | Apache-2.0 | Python | `strictdoc` | Great HTML trace | Good (`.sdoc`) | `defer` (team at reduced cap Q4 2026) |
| **`Quint`** | L4 | active (Studio Beta Nov 2026) | Apache-2.0 | npm CLI + Apalache/TLC | `quint run/verify` | **High** (REPL + skills) | **High** (agent skills + MBT) | `defer` (first L4 pick when needed) |
| **`TLA-ts`** | L4 | preview (Dec 6–19, 2026) | MIT* *(verify)* | TS → TLA+ | `npx tla` | Very promising | High | `watch` (~2 weeks old; unproven) |
| **`Alloy 6`** | L4 | `6.2.0` (Jan 2025) | MIT | JVM (`>=17`, installed: `21.0.13`) | Weak CLI (GUI/JAR) | Steep math | Mixed | `defer` (static relational SAT) |
| **`Lean 4`** | L4+ | `4.36.0` (Nov 16, 2026) | Apache-2.0 | Native binary | `lake` / `lean` | Very steep | Growing | `defer` (full proofs only) |

---

## 3. VM Runtime Baseline *(Recorded `2026-12-22`)*

| Runtime | VM Installed | Latest (Dec 2026) | Action |
| :--- | :--- | :--- | :--- |
| **Go** | **`1.27.5`** (`~/.local/go/bin/go`) | `1.27.5` (Dec 8, 2026) | Upgraded user-locally from EOL `1.24.3` |
| **CUE** | **`v0.18.1`** (`~/.local/bin/cue`) | `v0.18.1` (Dec 16, 2026) | Installed prebuilt Linux amd64 binary |
| **Node.js** | `22.23.5` | `24.x` LTS / `26.x` | Supported (`engines >=22`) |
| **TypeScript** *(repo)* | `5.9.3` | `7.0.2` (Go port, GA Jul 2026) | Hold until `archunit`/`depcruise`/`vite` compat verified |
| **Python** | `3.12.16` | `3.14.7` | Supported |
| **Rust / Java** | `1.100.0` / OpenJDK `21.0.13` | Current | Fresh |

> **Known Blind Spots (Honest Non-Claims):**
> - Closed-world `CUE` validation does **not** perform open-world OWL subsumption inference.
> - `L1` import-boundary checks do **not** verify runtime semantics, dynamic `import()`, or temporal state correctness.
> - `TLA-ts` license/bug-count claims remain marked `unverified` pending independent audit.
