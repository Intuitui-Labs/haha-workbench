# D1–D5 Recursive Index: Ontology, Schema, Formal Reasoning & Meta-Verification

> **Single Source of Truth (`2026-12-22`):** The full, machine-validated tool tables now live in **[`ontology/arenas/verification-tools.cue`](../../ontology/arenas/verification-tools.cue)** (extending the universal base meta-schema **[`ontology/meta/registry.cue`](../../ontology/meta/registry.cue)**).
>
> **Generated Views (run `pnpm run atlas:generate` — never hand-edit):**
> - **Human Markdown view:** [`generated/verification-tools.md`](generated/verification-tools.md) *(split cleanly into `core`, `newcomers`, and `archived` pools + typed edges + `evidenceKind` badges)*
> - **Linked Data (JSON-LD):** [`../../ontology/generated/verification-tools.jsonld`](../../ontology/generated/verification-tools.jsonld)
> - **Linked Data (YAML-LD 1.0):** [`../../ontology/generated/verification-tools.yamlld`](../../ontology/generated/verification-tools.yamlld)
> - **Flat JSON (CLI / MCP):** [`../../src/web/generated/verificationTools.json`](../../src/web/generated/verificationTools.json)
>
> **Agent Query Surfaces:**
> - CLI: `pnpm run haha -- atlas --arena verification-tools [--pool core|newcomers|archived] [--tier V0..V4+] [--d2 D2.1..D2.8] [--d3 p:...] [--license MIT] [--evidence primary_source_read|...] [--related-to tool:antt] [--format json|jsonld|yamlld|md]`
> - MCP: `haha_atlas_lookup({ arena: "verification-tools", ... })`
> - External Anchor Reconciler: `node ./scripts/reconcile-fm-tools.mjs --dir <fm-tools-data-dir>`

---

## Why This Proves the "Max 5 Levels" Thesis Empirically

1. **Breadth is finite:** Across Semantic Web (`D2.1`), Config/Contracts (`D2.2`), Architecture Testing (`D2.3`), MBSE & Policy (`D2.4`), Logic Programming (`D2.5`), Model Checking & SAT/SMT (`D2.6`), Interactive Theorem Proving & Verified Languages (`D2.7`), and Runtime/PBT/MBT (`D2.8`), **8 finite `D2` jobs** and **~30 poly-hierarchical `D3` paradigms** hold the entire arena.
2. **Depth stopped cold at `D5`:** Every entry terminates at tool/spec (`D4`) or binding/surface/version (`D5`). Nothing needed `D6+`.
3. **Orthogonal axes absorbed the rest:** `Pool` (`core | newcomers | archived`), `Maturity`, `VerificationTier` (`V0–V4+`), `spdxLicense`, `EvidenceKind` (anti-hallucination gate G4), `repoAdoption`, and `recordedAt` live cleanly as facets and typed edges (`kernel_of`, `backend_of`, `bridges_to`, `competes_with`, `complemented_by`, `renamed_from`, `superseded_by`).
4. **Why `existence ≠ mature usability` solves churn:** Newcomers (`AnTT`, `Rattle`, `cargo-antt`, `TLA-ts`) enter `pool: "newcomers"` immediately with full graph edges and honest `evidenceKind` flags — without polluting or destabilizing the slow-moving `core` pool.
5. **External benchmark anchor:** Automated C/Java/SMT/SAT verifiers align directly with **`FM-Tools`** (`https://fm-tools.sosy-lab.org/`, Zenodo `10.5281/zenodo.18650756`) via 3-way reconciliation (`mapped | imported | excluded`).

For the concise active decision matrix for this repo, see [`meta-verification-arena.md`](meta-verification-arena.md). For the full generated tables, open [`generated/verification-tools.md`](generated/verification-tools.md).
