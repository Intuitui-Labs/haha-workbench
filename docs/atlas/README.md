# HAHA Reference Atlas (`Domain × Workbench × Level`)

> **Why this exists:** A lean codebase must not mean a blind mind. The Atlas gives you and your agents a Wikipedia-style, distilled map of **what exists in the world, how strong each term is, which formats connect to corporate/OSS tools, and where the traps are** — *before* implementing anything.

---

## 1. The 3-Axis Design (Why Not a Flat Tree?)

Putting standards into a flat `Workbench → Folder` tree duplicates the same domain across multiple workbenches (e.g., *Waste/MFA* belongs to **Canvas** for flows, **Math & Sets** for mass balance, and **Ontology** for LoW/ISO taxonomies).

Instead, the Atlas uses **3 orthogonal axes** (implemented as pure zero-dep data in [`src/core/atlas.ts`](../../src/core/atlas.ts)):

```mermaid
flowchart LR
    D["Axis 1: Domain<br/>(General default + 10 specialist domains)"]
    W["Axis 2: Workbench<br/>(Canvas · Math · Ontology · IDP · Placid)"]
    L["Axis 3: Level / Abstraction<br/>(L0 Sketch → L1 Map → L2 Typed → L3 Formal)"]

    D --- W --- L
```

1. **Domain** — **`general` is the always-on default** (everyday diagrams, spreadsheets, strength ladders, OSS canvas/layout/sync SDKs, common exports). Specialist domains sit alongside it:
   - `business-process` — BPMN 2.0, Lean VSM, ArchiMate, DMN, OCEL 2.0, corporate whiteboards (incl. Creately SL), BPM/EA suites, automation canvases
   - `software-sdlc` — C4/LikeC4, ERD/UML, OpenAPI, SysML v2/KerML, Dependency/DSM, IDP, `placid`, `rn-terrain`, MCP/ACP, TLA+/Alloy
   - `sustainability-mfa` — `SORTYARD`, Eupicto/ISOTYPE, WFD/SFD, WaCT/WABI, BONSAI MUT, LoW/ISO 59000, ÖNORM S 2096/STAN, openLCA & commercial LCA/MFA suites
   - `systems-cybernetics` — Causal Loops, 2nd-Order Observer Frame, Beer's VSM, Stock-and-Flow/XMILE, `anavaratha`
   - `physics-dynamics` — Mafs/KaTeX, Bond Graphs, Kuramoto/Swarmalators, EM Fields
   - `knowledge-ontology` — LinkML, Hierarchical DAG, csQCA, RDF/OWL/SHACL, BFO/DOLCE/UFO
   - `geospatial-temporal` — GeoJSON/KML/PMTiles, MapLibre + deck.gl + DuckDB-Wasm, Bitemporal SQL, `lk-edu-geo`
   - `education-learning` — Concept Maps, Bloom/SOLO, Prerequisite DAG, Structure-Mapping / Functorial transfer, `lk-edu-geo` synergy
   - `evaluation-decisions` — Weighted/Pugh scoring, `openeval`, MCDA (AHP/TOPSIS/PROMETHEE/ELECTRE), Pareto & sensitivity analysis
   - `design-a11y-publishing` — Penpot, W3C DTCG tokens, `form-builder`, `editorial`/`intuitui-web`, `trube-art`, `a11y-gate` (APCA/CVD)
2. **Workbench Projection** — Every entry declares which workbench(es) use it, cleanly separating **shared cross-domain tools** from **domain-specific tools**.
3. **Level & Encapsulation (`L0 → L3`)** — Every domain organizes entries into collapsible tiers:
   - **`L0` Intuition & Sketch:** metaphors, freehand whiteboards, early analogies *(never proof)*
   - **`L1` Descriptive & Map:** vocabularies, swimlanes, concept maps, context boundaries
   - **`L2` Structural & Typed:** schemas, LinkML, UML/ERD, BPMN DI, DSM, GeoJSON
   - **`L3` Formal & Executable:** ODEs, Bond Graph causality, csQCA, SHACL/OWL, STAN, OCEL 2.0, CI gates

---

## 2. How to Use It

- **In the UI:** Open `☰` menu → click the **`ℹ`** button next to any workbench → switch to the **`Atlas`** tab (default tab for workbenches). Filter by **Domain** (`General` is always first!), **Workbench scope** (`This Workbench` vs. `All Workbenches in Domain`), **Level (`L0–L3`)**, or search text — and inspect collapsible **Strength Ladders**, **Common Formats (Corporate & OSS)**, and **Precautions**.
- **Via `Ctrl+K`:** Type any term (`functor`, `isomorphism`, `bpmn`, `xlsx`, `stan`, `bond graph`, `ocel`, `linkml`, `openeval`, `a11y-gate`, `sortyard`, `inkboard`) to jump straight to its Atlas page.
- **In Git / Agents:** Read [strength-ladders.md](strength-ladders.md), [domains-and-formats.md](domains-and-formats.md), [meta-verification-arena.md](meta-verification-arena.md) (`V0–V4+` decision matrix), [ontology-and-meta-verification-d1-d5.md](ontology-and-meta-verification-d1-d5.md) (full populated **`D1–D5`** recursive index), [research-abm-complexity-2026.md](research-abm-complexity-2026.md) (2025–2026 ABM, hypergraph, Davis–Sumara findings & local replication guide), [research-human-dynamics-analogies-2026.md](research-human-dynamics-analogies-2026.md) (EM/bond-graph analogies, hysteresis, near-decomposability, attractors/thresholds, pinned non-reciprocal swarmalators, nested ecology & tool stack), [leverage-limits-material-symbolic-2026.md](leverage-limits-material-symbolic-2026.md) (input/fulcrum mechanics, material vs. symbolic leverage, Meadows/backlash, POSIWID, Systemantics, Goodhart/Campbell & 10 hard limits), [human-systems-unified-map-2026.md](human-systems-unified-map-2026.md) (closed stack from IFS psyche to Polanyi/Ostrom polycentric dual control, semiotic gap & 4 leverage zones), and [dialogue-chronicle-emergent-synthesis-2026.md](dialogue-chronicle-emergent-synthesis-2026.md) (turn-by-turn evolution & emergent synthesis trace) directly.

## 3. Honesty Status Legend

- `built` — Implemented and runnable inside HAHA Workbench today.
- `partial` — Present in IR/UI or one direction only (e.g., `TablePayload` JSON exists, `.xlsx` export still planned).
- `reference` — Indexed so you know it exists, when to use it, and its caveats — pull on demand when a real workflow needs it.

## 4. Notes & Remaining Atlas Upgrades
- **`haha atlas` CLI & `haha_atlas_lookup` MCP *(shipped)*:** Agents query disjoint kinds, strength ladders, precautions, and terminology guardrails mid-turn.
- **`ontologyKind` alignment *(shipped)*:** `src/core/atlas.ts` classifies `default`, `dimension` (`geospatial-temporal`), `lens` (`systems-cybernetics`, `physics-dynamics`, `knowledge-ontology`, `evaluation-decisions`, `design-a11y-publishing`), and `domain` (`business-process`, `software-sdlc`, `sustainability-mfa`, `education-learning`), enforced by `tests/ontology.completeness.test.ts`.
- Add optional external reference URLs per `AtlasEntry` so clicking an entry opens its canonical spec/repo.
- Support user-editable local Atlas overlay JSON (custom domains/terms without modifying `src/core/atlas.ts`).
- Keep `src/core/atlas.ts` and `docs/atlas/*.md` generated/synced from one source later if drift appears.
