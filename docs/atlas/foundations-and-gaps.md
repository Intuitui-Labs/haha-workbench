# Provisional Foundations & Gap Ledger (`G1–G19`)

> **Status:** `provisional` (Phase 0, Layer M — `2026-12-24`).  
> **Single Source of Truth:** [`ontology/foundations/`](../../ontology/foundations/) (validated via `cue vet -c ./...` and `pySHACL`).  
> **Generated Views (do not hand-edit):** [`generated/foundations.md`](generated/foundations.md) · [`../../ontology/generated/foundations.jsonld`](../../ontology/generated/foundations.jsonld) · [`../../ontology/generated/foundations.yamlld`](../../ontology/generated/foundations.yamlld) · [`../../src/web/generated/foundations.json`](../../src/web/generated/foundations.json).

---

## 1. Legacy "Meta / Foundation" Audit (What Already Existed?)

Before adding `ontology/foundations/`, we audited every existing `meta`, `foundation`, and `kernel` file in the repo so nothing was duplicated or confused with stale drafts:

| Path | Verdict | What It Actually Is | Action |
| :--- | :--- | :--- | :--- |
| [`ontology/meta/registry.cue`](../../ontology/meta/registry.cue) | **`active_reused`** | Current universal arena base schema (`D1–D5` cap, `core`/`newcomers`/`archived` pools, G4 `evidenceKind` gate, 3-way reconciliation). **Not outdated.** | **Reuse directly** via CUE import in `ontology/foundations/`. |
| [`tests/fixtures/meta-kernel.linkml.yaml`](../../tests/fixtures/meta-kernel.linkml.yaml) | **`fixture_only`** | Early LinkML-subset YAML sketch (`KernelModel`, `Holon`, `Stock`, `Flow`, `Relator`, `KnowledgeAtom`, `Ruling`). Replaced by CUE for ontology checking (`atlas.cue:3`). | Keep strictly as a `YamlOntologyCodec` test fixture. |
| [`docs/ikea_modular_cybernetic_workbench.md`](../ikea_modular_cybernetic_workbench.md) | **`early_vision_doc`** | Early 4-primitive microkernel vision doc referencing seed-origin waste examples. | Keep as historical context; superseded in code by `INTENT.md`, `src/core/`, and `ontology/foundations/`. |
| [`docs/atlas/meta-verification-arena.md`](meta-verification-arena.md) | **`partially_stale`** | Line 23 marked V3 open-world RDF/SHACL as *Deferred* (`pySHACL`+`rdflib` are live); line 69 said `ci.yml` lacked `cue` (`ci.yml` runs `cue`). | Refreshed prose in Phase 0; canonical tool state lives in `verification-tools.cue`. |

---

## 2. How the Missing Pieces Emerged (Structural Lineage, Pages 01–13)

The structural concepts below were distilled from a live repo audit (`ae24a9a`) plus a 13-page field notebook digital twin (`notebook_24_12_26_digital_twin_(2)-7u56az.html`, inspected with `inspect-source-doc.mjs`, **kept outside Git for privacy**).

| Page(s) | Structural Question / Distinction | Mapped Gaps |
| :--- | :--- | :--- |
| **P01** | `(Time, Space, Actor)` concentric ground tuple — only the innermost point is a ground event; outer rings are abstractions | `G1`, `G4`, `G5` |
| **P02–P03** | Material × Symbolic layers, living chronological space (**Ontogeny**), nested Russian doll & fast→slow clock coupling | `G9`, `G10`, `G11`, `G14` |
| **P04** | Lego-modular vs. emergent digital twin; **3 distinct rate kinds** (`split_share`, `pass_through_efficiency`, `velocity_delay`) | `G5`, `G15` |
| **P05, P09** | Raw phenomena → embodied signals → language/perspective splits; parsimony spawning expanding disciplines | `G19` |
| **P06** | Persistent material entity (**continuant**) vs. role-stabilized **relational system** | `G7`, `G9`, `G10` |
| **P07** | Asymmetric partial memories (`A → B ≠ B → A`); natural perceptive range (**Umwelt**) | `G7`, `G14` |
| **P08** | Conditional causality (`context`, `objective`, `constraints`); human carriers holding symbolic templates | `G10`, `G17` |
| **P10–P11** | Forward (uncrystallized horizon) vs. rewind (crystallized past); language as coordination tool; elapsed time | `G6`, `G11`, `G19` |
| **P12** | **5-layer Semantic Stack** (`Records → Words → Questions → Models → Views`), 4 diagnostic metrics (`mechanism`, `coverage`, `capture`, `completeness`), **Semantics vs. Semiotics (Morris)**, Ontology vs. Ontogeny | `G4`, `G5`, `G8`, `G11`, `G12`, `G13` |
| **P13** | **Abstraction Lattice** (`meet ∧` / `join ∨`, FCA/OLAP), **Querying as lattice projection** (DB / API / UI), pragmatics & trust | `G1`, `G3`, `G4`, `G16`, `G19` |

> **Honesty Rule (G4):** Handwritten concepts, dialogue syntheses (`Gemini` / `Claude`), and external literature references (`BFO`, `Charles Morris`, `Bergson`, `Wittgenstein`, `Damasio`, `Debord`, `Mackie`, `Pearl`, `Herbert Simon`, `Panarchy`, `James C. Scott`, `FCA`, `Bertin`, `W3C PROV-O`) are distinct provenance sources. Every external reference not yet audited from its primary specification stays `evidenceKind: "unverified_seed"`.

---

## 3. Provisional Rollout Phases (Layer M → Layer I, Dogfooded)

1. **Phase 0 (current — Layer M, spec-only):** `ontology/foundations/*.cue`, SHACL shapes, `tool:prov-o` honesty fix, compiled projections, `tests/foundations.ontology.test.ts`.
2. **Phase 1 (`G1–G3`):** `src/foundations/{order,lattice,bilattice,fca}.ts` — dogfooded on `ConfidenceLevel`, `sensemaking` Belnap checks, `D1–D5` Hasse reduction, and `qca-sets` FCA lattice.
3. **Phase 2 (`G4–G7`):** `src/foundations/{prov,events,perspectives}.ts` — dogfooded on `ontology/imported/*.receipt.json`, `patch.ts`, `build-atlas-projections.mjs`, and `oa:Annotation`.
4. **Phase 3 (`G8–G12`):** `src/foundations/{semantics,mereology,semanticStack}.ts` — dogfooded on `atlasGraph.ts`, `workbench.cue`, and `terminology-and-ontology-map`.
5. **Phase 4 (`G13–G14, G19`):** `src/foundations/semiotics.ts` — dogfooded across all 3 live `VisualSkin` packs and `NudgeAction` pins.
6. **Phase 5 (`G15–G18`):** `src/foundations/{units,query,argumentation,morphisms}.ts` — dogfooded on `stock-flow`, `atlas` queries, `verification-tools-sense.cue`, and HAHA's own homomorphisms.
7. **Phase 6:** `foundations` scope in `AtlasExplorerView`, CLI/MCP read-only surface (`haha foundations`), and full `pnpm run verify:all`.

---

## 4. How Anyone Working Here Reuses & Checks This

- **Inspect the live schema:** `ontology/foundations/*.cue` (closed-world rules fail loudly on missing `nonClaims`, missing `inverse` on `isomorphism`, uncontextualized relational predicates, or `forward` horizons marked `crystallized: true`).
- **Verify closed-world + open-world:**
  ```bash
  cue vet -c ./ontology/foundations
  pnpm run atlas:generate
  pnpm run verify:gates
  ```
- **Guardrail:** Keep `src/foundations/` strictly **zero external runtime dependencies** (peer to `src/core/`), with no private/domain-specific content baked into foundational schemas or modules.
