# Meta-Verification & Ontology Tool Arena *(Verification Tiers `V0–V4+`)*

> **Terminology Fix (`2026-12-22` — Caught Drift):**
> An earlier draft overloaded **"5 levels"** onto this tool-stack table. Those are **different disjoint axes**:
> 1. **`IndexingDepth` (`D1–D5`, MAX 5 — Universal Domain Rule):** When exhaustively searching or organizing *any* domain (`Waste`, `Business`, `Education`, `Math`, `Meta-Verification`), keep the taxonomy tree **≤ 5 levels deep**:
>    - **`D1`** Domain / Arena · **`D2`** Sub-discipline / Problem Family · **`D3`** Standard / Paradigm / Method · **`D4`** Tool / Format / Language / Spec · **`D5`** Variant / Surface / Binding / Version.
>    - *Overflow rule:* Never add `D6+`. Split laterally, attach orthogonal facets (`Time`, `Space`, `Observer`, `Confidence`, `Scale`, `License`, `Runtime`), or log release churn over `recorded_time`.
> 2. **`VerificationTier` (`V0–V4+` — This Table):** What a verification/schema tool *proves*.
> 3. **`ArchitectureLayer` (`L0–L3` — `README.md` / `capabilityGraph.ts`):** HAHA Workbench's own software stack layers.
> 4. **`WorkLayer` (`Layer M` vs. `Layer I` — `AGENTS.md`):** Process separation between Meta/Ontology design and Code Implementation.
>
> **Full Recursive `D1 → D2 → D3 → D4 → D5` Map:** See [`ontology-and-meta-verification-d1-d5.md`](ontology-and-meta-verification-d1-d5.md) for the populated 8-family (`D2.1–D2.8`) index mapped directly onto this repo. This page is the concise **`V0–V4+` active decision matrix**.

---

## 1. Verification Tiers (`V0–V4+`)

| Tier | Job | What It Proves (and Does **Not** Prove) | Active Choice Here |
| :--- | :--- | :--- | :--- |
| **V0 — Concrete Code & Ground** | Live source files, runtime deps, real executions | Ground truth on disk; *not* intent | `src/`, `package.json`, `vitest` |
| **V1 — Architecture & Hygiene (TS)** | Real AST/import boundaries, cycles, dead code | Enforces layer purity & detects drift; *not* business/world meaning | **Dual-port:** `archunit 2.6.0` + `dependency-cruiser 18.9.1` *(behind `IArchRulePort`)* |
| **V2 — Closed-World Schema & Rationale** | Disjoint closed structs, conditional rationale rubric, `repoInventory` | Proves catalog completeness & type soundness; *not* open-world OWL inference | **`CUE v0.18.1`** (`cue vet`, `cue export` + `tests/ontology.completeness.test.ts`) |
| **V3 — Open-World Ontology / Traceability** | RDF/SHACL shape validation, OWL inference, SPARQL, DO-178C matrices | Catches IRI/shape bugs over open-world RDF; *not* full OWL DL reasoning | **Partial (active):** `pySHACL + rdflib` via `uv` (`verify-ontology-shacl.py`); OWL/SPARQL deferred |
| **V4 — Temporal / Relational Model Checking** | Bounded counterexamples over mutable state, delays, or relational axioms | Proves invariants up to a bound; *not* unbounded theorem proving | **Deferred** (`Quint` / `Alloy 6.2.0` / watch `TLA-ts`) |

*(Full theorem proving — e.g., **Lean 4.36.0** — sits above `V4` as `V4+` when bounded checking isn't enough.)*

---

## 2. Live-Verified Tool Matrix *(Recorded `2026-12-22`)*

| Tool | Tier | Verified Version | License | Runtime / Deps | CLI | Human DX | AI DX | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`CUE`** | V2 | **`v0.18.1`** (Dec 16, 2026) | Apache-2.0 | Single Go binary (`~/.local/bin/cue`) | `cue vet`, `cue export` | High (unified types+data+rules) | **Excellent** (deterministic errors + JSON) | **`adopt`** |
| **Apple `Pkl`** | V2 | `0.33.x` (late 2026) | Apache-2.0 | Native CLI / JVM | `pkl eval` | High (OO-ish + LSP) | Good | `defer` (overlap w/ CUE) |
| **`Nickel`** | V2 | `1.17.0` (Jun 2026) | MIT | Rust / Cargo | `nickel export` | Good (typed config) | Good | `defer` (overlap w/ CUE) |
| **`archunit` (`ArchUnitTS`)** | V1 | **`2.6.0`** (npm `archunit`) | MIT | Node/TS (real TS API) | Via `vitest` | **High** (Vitest + DOT/Mermaid/D2) | **Excellent** (fails empty selectors!) | **`dual-port`** |
| **`dependency-cruiser`** | V1 | **`18.9.1`** (Dec 8, 2026) | MIT | Node/TS | `depcruise` | High (config + DOT) | **Excellent** (JSON + exit codes) | **`dual-port`** |
| **`Knip`** | V1 | `6.43.0` (Oct 2026) | ISC | Node/TS | `knip` | High (unused files/exports/cycles) | High | `defer` (hygiene add-on) |
| **`Biome`** | V1 | `2.5.x` (Aug 2026) | MIT/Apache-2.0 | Rust binary | `biome` | High (fast lint/format) | High | `defer` |
| **`ts-arch`** (`tsarch`) | V1 | `5.4.1` (Dec 2024) | MIT | Node/TS (TS 3.9!) | Via test | Weak (stale) | Weak (silent empty tests) | **`avoid`** |
| **`unimported` / `ts-prune`** | V1 | archived / npm stuck 2021 | MIT | Node/TS | CLI | Stale | Stale | **`avoid`** |
| **`LinkML`** | V3 | active | Apache-2.0 | Python | `linkml-validate` | Good for *data* schemas | Good | **`misfit`** for ontology checking *(fine as codec fixture format)* |
| **`shacl-engine`** | V3 | active 2026 | MIT | JS/TS | `rdf-ext-cli` | Verbose Turtle | Medium | `defer` (only if RDF needed) |
| **`Oxigraph`** | V3 | `v0.5.14` (Dec 9, 2026) | MIT/Apache-2.0 | Rust / Py | `oxigraph` | Heavy pre-1.0 | Good (SPARQL) | `defer` |
| **`StrictDoc`** | V3 | `0.28.1` (Aug 2026) | Apache-2.0 | Python | `strictdoc` | Great HTML trace | Good (`.sdoc`) | `defer` (team at reduced cap Q4 2026) |
| **`Quint`** | V4 | active (Studio Beta Nov 2026) | Apache-2.0 | npm CLI + Apalache/TLC | `quint run/verify` | **High** (REPL + skills) | **High** (agent skills + MBT) | `defer` (first V4 pick when needed) |
| **`TLA-ts`** | V4 | preview (Dec 6–19, 2026) | MIT* *(verify)* | TS → TLA+ | `npx tla` | Very promising | High | `watch` (~2 weeks old; unproven) |
| **`Alloy 6`** | V4 | `6.2.0` (Jan 2025) | MIT | JVM (`>=17`, installed: `21.0.13`) | Weak CLI (GUI/JAR) | Steep math | Mixed | `defer` (static relational SAT) |
| **`Lean 4`** | V4+ | `4.36.0` (Nov 16, 2026) | Apache-2.0 | Native binary | `lake` / `lean` | Very steep | Growing | `defer` (full proofs only) |

---

## 3. VM Runtime Baseline *(Recorded `2026-12-22`)*

| Runtime | VM Installed | Latest (Dec 2026) | Action |
| :--- | :--- | :--- | :--- |
| **Go** | **`1.27.5`** (`~/.local/go/bin/go`) | `1.27.5` (Dec 8, 2026) | Upgraded user-locally from EOL `1.24.3` |
| **CUE** | **`v0.18.1`** (`~/.local/bin/cue`) | `v0.18.1` (Dec 16, 2026) | Installed prebuilt Linux amd64 binary |
| **Node.js** | `22.23.5` | `24.x` LTS / `26.x` | Supported (`engines >=22`) |
| **TypeScript** *(repo)* | **`7.1.2`** *(post-`6f1fdaa` rebase)* | `7.1.2` | Active & verified green with `archunit`, `depcruise`, `vite`, `vitest` |
| **Python** | `3.12.16` | `3.14.7` | Supported |
| **Rust / Java** | `1.100.0` / OpenJDK `21.0.13` | Current | Fresh |

> **Known Blind Spots (Honest Non-Claims):**
> - Closed-world `CUE` validation does **not** perform open-world OWL subsumption inference.
> - `V1` import-boundary checks do **not** verify runtime semantics, dynamic `import()`, or temporal state correctness.
> - `TLA-ts` license/bug-count claims remain marked `unverified` pending independent audit.
> - `.github/workflows/ci.yml` installs `cue v0.18.1` on Linux and Windows so `tests/ontology.completeness.test.ts` runs in CI.
