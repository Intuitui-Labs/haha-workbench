# HAHA Workbench — Multi-Plan Roadmap (Post-Exploration, `2026-12-22`)

Rather than cramming 4 distinct architectural upgrades into one fragile mega-plan, the work surfaced by your 4 live `auditPin.js` comments and our `C:\x` + `C:\projects` disk exploration is split into **4 independent, sequenced plans**.

---

## 1. Your Logic & Rationale — In My Own Words (`note_1797940092771`)

What you're actually designing is **a modular workbench OS where you switch *modes of thought*, not apps:**
- One moment you're sketching a general diagram (**Canvas**); the next you're running a set-theoretic proof (**Math & Sets**); the next you're modeling nested conceptual structures (**Ontology**); the next you're inspecting repo health/deps (**IDP**); the next you're reviewing code topology & specs (**Placid / SDLC**).
- In real work, those modes **overlap** (`IDP + Placid`, `Ontology + Math`, `Canvas + Cybernetics Frame`). So you don't want 5 isolated apps, *and* you don't want 1 rigid monolith with 40 cluttered tabs.
- You want **one calm shell** where **composable Workbench Profiles** live inside the **`☰` menu** — pick one, or **toggle two together**, and the shell mounts only the matching cartridges, codecs, views, and commands.

That matches the exact Lesson from Placid: *same small substrate underneath, zero duplicate plumbing, zero forced bloat when a mode isn't active.*

---

## 2. Comment-to-Plan Traceability

| Audit Pin ID | Target | Verbatim Comment Summary | Plan |
| :--- | :--- | :--- | :--- |
| `note_1797939916988` | `button.haha-tray-tab.active` | *"how to this full buttom tab cooalpse can find it"* | [Plan 01 — Viewport Shell & Collapse](01-viewport-shell-and-collapse.md) |
| `note_1797939991835` | `header.haha-topbar` | *"total page seems unaware of viewport size… proportionate, not hardcoded sizes"* | [Plan 01 — Viewport Shell & Collapse](01-viewport-shell-and-collapse.md) |
| `note_1797940092771` | `div.ui-drawer-head` (`☰`) | *"add idp, placid, canvas, math… different workbenches… combine things… real implementations"* | [Plan 02 — Composable Workbenches](02-composable-workbenches.md) |
| `note_1797940188595` | `div.ui-section-head` | *"ontology render (yaml)… hierarchical, encapsulable, different level sizes, directed asymmetric edges, DAG"* | [Plan 03 — Ontology & Hierarchical DAG](03-ontology-and-hierarchical-dag.md) |
| *(Chat request)* | `C:\x` + `C:\projects` | *"explore HTML dashboards & scripts… consolidate what's viable"* | [Plan 04 — Tier 1 Dashboard Unification](04-tier1-dashboard-unification.md) |

---

## 3. Recommended Execution Order

```mermaid
flowchart LR
    P1["Plan 01: Viewport & Collapse<br/>(Fastest daily UX win)"]
    P3["Plan 03: Ontology & Hierarchical DAG<br/>(YAML codec + nested levels + typed edges)"]
    P2["Plan 02: Composable Workbenches<br/>(Canvas · Math · Ontology · IDP · Placid)"]
    P4["Plan 04: Tier 1 Dashboard Unification<br/>(Retire bespoke HTML reports)"]

    P1 --> P3 --> P2 --> P4
```

- **Start with Plan 01** (`~1 small session`): fixes viewport proportionality, `ResizeObserver` canvas scaling, draggable splitter, and obvious tray collapse immediately.
- **Next Plan 03**: gives **Ontology** and **Placid** real hierarchical rendering, YAML/LinkML ingestion, variable level sizes, and directed asymmetric edges before bundling them into Workbench Profiles.
- **Then Plan 02**: introduces declarative `WorkbenchProfile` configs + multi-select composition inside `☰` menu, wiring **real** implementations for all 5 workbenches (Canvas, Math & Sets, Ontology, IDP, Placid).
- **Then Plan 04**: migrates the 8 measured standalone HTML dashboards into JSON-backed HAHA codecs/views and retires the old HTML dumps cleanly.

---

## 4. Notes & Remaining Work (`2026-12-22`)

### Shipped Since Initial Plans
- **Placid lesson & scope corrected in [INTENT.md](../INTENT.md):** Placid stalled from execution discipline across layers (hurried work, weak design, clumsy skills, lower-tier models, running meta + doing layers simultaneously), **not** over-consolidation — Placid stays on the roadmap to build properly over time. Current operating scope is **solo + agents** (no public sharing/multiplayer yet) with context-appropriate exports to common corporate & OSS formats.
- **Chronicle updated:** Turns 15–18 (incl. the *"Isomorphism vs. Functor"* precaution) appended verbatim to [conversation_chronicle.md](../history/conversation_chronicle.md).
- **3-Axis Reference Atlas shipped (`Domain × Workbench × Level`, zero deps in core):**
  - Core data & query helpers: [`src/core/atlas.ts`](../../src/core/atlas.ts) (`general` default + 10 specialist domains covering all seed/waste docs, chronicle threads, and all 11 live `Intuitui-Labs` repos).
  - UI: **`Atlas`** default tab on every workbench's **`ℹ`** button (`AtlasBrowser.tsx` + `DocsPanel.tsx`) + `Ctrl+K` Atlas search.
  - Markdown archive: [`docs/atlas/README.md`](../atlas/README.md), [`strength-ladders.md`](../atlas/strength-ladders.md), [`domains-and-formats.md`](../atlas/domains-and-formats.md).

- **Layer M `CUE v0.18.1` schema & dual-port L4 checks pushed (`9334f53` on top of `6f1fdaa`):**
  - Rebased onto `6f1fdaa` (`TypeScript 7.1.2`, split `App.tsx`, dynamic `ossInventory.json`, CI workflow, portable `tests/plans.test.ts`). All **5/5 test files / 30/30 tests** green.
  - Dual-port `IArchRulePort` verified side-by-side: `archunit@2.6.0` (4368 ms) vs. `dependency-cruiser@18.9.1` (1116 ms), 4/4 rules agreed, 0 violations.
- **Disjoint terminology locked & ontology completeness gate added (pending atomic commits):**
  - Separated **`IndexingDepth` (`D1–D5`, max 5)** vs. **`VerificationTier` (`V0–V4+`)** vs. **`ArchitectureLayer` (`L0–L3`)** vs. **`WorkLayer` (`M` / `I`)**.
  - Canonical **`IDP = Internal Developer Platform`** applied across `workbenches.ts`, `INTENT.md`, `README.md`, and `atlas.cue`.
  - Bidirectional completeness gate (`tests/ontology.completeness.test.ts`) fails loudly if any core module, port, cartridge, workbench, web view/component, package dep/devDep, or forbidden stale term falls outside `ontology/atlas.cue`.
  - Canonical HAHA canvas model (`examples/terminology-and-ontology-map/`) visualizes the drift fix, `D1–D5` skeleton, and built verification stack.

### Remaining Items (Pull On Demand — One Clean Layer at a Time)
1. **Common corporate & OSS export codecs (`ICodecPort`):** `.csv` / `.xlsx` export for `TablePayload` (matrices, QCA, inventories, `openeval`), plus vector `.svg` / `.pdf` snapshot export and optional `.drawio` / `.bpmn` / `.geojson` / `.jsonld` (`olca-schema`) adapters as real workflows demand them.
2. **Atlas CLI & MCP surface *(shipped)*:** `haha atlas` CLI (`[domainId]`, `--workbench`, `--query`, `--guardrails`, `--md`) + `haha_atlas_lookup` MCP tool wired directly to `src/core/atlas.ts` (zero new deps). *Optional follow-up:* external reference URLs and user-editable local overlay JSON.
3. **Install `cue` in GitHub Actions CI *(shipped)*:** `CUE v0.18.1` installs on both `ubuntu-latest` and `windows-latest` in `.github/workflows/ci.yml` (verified green on `5cb31de` and `94ee6af`).
4. **Full Layer I `atlas.ts` + `envelope.ts` alignment *(shipped)*:** `TemporalRange` 4-axis facets, disjoint `ontologyKind` (`default` / `dimension` / `lens` / `domain` / `research_context`), `AtlasBrowser.tsx` kind/guardrail/`unverified_seed` badges, and `tests/ontology.completeness.test.ts` (9/9 rails, 39/39 total tests green; CI `5cb31de` passed). *Optional follow-up:* individually audit legacy `unverified_seed` entries inside `src/core/atlas.ts` to populate `runtimeDeps`/`surfaces`/`role`/`rationaleStatus: 'verified'`.
5. **Live browser visual check:** Verify the **`Atlas`** tab and new **`terminology-and-ontology-map`** canvas visually in the dev server.
6. **Placid & `Intuitui-Labs` integrations (incremental, never all at once):**
   - Continue **`placid`** properly layer-by-layer (meta ≠ implementation pass).
   - Connect sibling repos only via thin JSON/CSS/codec contracts when pulled by an active workflow: `openeval` (Evaluation/MCDA), `lk-edu-geo` (SL edu geo), `a11y-gate` (skin APCA/CVD check), `editorial` + `intuitui-web` (publishing), `form-builder` (schema forms), `anavaratha` (syntropy systems research), `rn-terrain` (RN vitality), `trube-art` (shaders/visual surfaces).
7. **Optional heavy-math / OSS sidecars & deferred layers:** Python sidecar (`scipy` STAN reconciliation, `geopandas`, isolated AGPL `pm4py` OCEL 2.0), `BondGraphTools` / `BondGraphs.jl`, `MapLibre + deck.gl + DuckDB-Wasm` bitemporal geo cartridge, `Yjs`/`Hocuspocus`/`PWA`/`Capacitor` *only* when live multi-device sync or real multi-human collaboration is actually needed.
