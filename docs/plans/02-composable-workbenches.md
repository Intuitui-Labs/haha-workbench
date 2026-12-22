# Plan 02 — Composable Workbenches (Canvas · Math · Ontology · IDP · Placid)

> **Addresses:** `note_1797940092771` (add IDP, Placid, Canvas, Math, Ontology as composable workbenches in the `☰` menu with real implementations and clean configuration).
> **Depends on:** Plan 01 (fluid shell) and Plan 03 (Ontology & hierarchical DAG engine).

---

## 1. Core Concept: Declarative `WorkbenchProfile` + Live Composition

Instead of building 5 separate apps (repeating layout, search, comments, panels, themes, CLI, MCP every time), every workbench is a **declarative JSON/TS profile** describing which building blocks turn on:

```ts
export interface WorkbenchProfile {
  id: string;                     // "canvas" | "math" | "ontology" | "idp" | "placid" | custom
  label: string;
  description: string;
  cartridges: string[];           // e.g. ["generic", "qca-sets", "oscillators"]
  codecs: string[];               // e.g. ["yaml-ontology", "placid-import", "mermaid"]
  views: ('graph' | 'ontology' | 'matrix' | 'field' | 'json' | 'idp')[];
  defaultView: 'graph' | 'ontology' | 'matrix' | 'field' | 'json' | 'idp';
  commands: string[];             // references IDs in central commands.ts
  dataSources?: Array<{ label: string; kind: 'sample' | 'file' | 'portal-api'; ref: string }>;
  defaultTrayTab?: 'nudges' | 'inspector' | 'cartridges' | 'workbenches';
}
```

### How Composition Works (`composeWorkbenches(activeIds, allProfiles)`)
- **Single mode:** Pick **Math & Sets** → only `qca-sets`, `oscillators`, `Matrix/Table`, `Field/Sim`, and `JSON` appear. UI stays ultra-clean!
- **Combined mode:** Toggle **Ontology + Math** or **IDP + Placid** in the `☰` menu → engine computes the **ordered union** of `cartridges`, `codecs`, `views`, `commands`, and `dataSources` (zero duplicates, zero cross-cartridge imports!).
- **Persistence:** Stored in `localStorage` (`haha.activeWorkbenches`) AND exportable/loadable from `.haha/workbenches/*.profile.json` behind a new hexagonal **`IWorkbenchProfilePort`** (`InMemoryProfileAdapter` + `LocalStorageProfileAdapter` + `FsProfileAdapter`!).

---

## 2. The 5 Real Workbenches (Zero Fake Placeholders!)

| Workbench ID | Cartridges Mounted | Codecs | Real Working Capabilities (v0.2) |
| :--- | :--- | :--- | :--- |
| **`canvas`** | `generic`, `cybernetics-frame` | `haha-json`, `json-canvas`, `mermaid` | General H⇄A loop: drag-to-pin, nested groups, nudges, receipts, diff, HTML snapshot export |
| **`math`** | `generic`, `qca-sets`, `oscillators`, `cybernetics-frame` | `haha-json`, `table-json` | Runnable csQCA truth table + Quine-McCluskey minimization + live RK4 Kuramoto ring (ready for future `geom-derive`, `bond-graph`, `em-fields`) |
| **`ontology`** | `generic`, `ontology-dag`, `cybernetics-frame` | `yaml-ontology`, `haha-json`, `mermaid` | Plan 03: reads real `.linkml.yaml` / `.pack.yaml`, hierarchical nested containers, variable level sizes, typed asymmetric edges, DAG / Radial / Matrix DSM |
| **`idp`** | `generic`, `idp-portal` | `table-json`, `haha-json` | Connects to Portal config (`portal.config.json`) & live optional `http://localhost:4242` API (or imported JSON snapshots): repo walkthrough, deps summary, drift status, docs index, freshness banners! Cleanly reports `"Portal offline — import JSON snapshot or start :4242"` when unreachable |
| **`placid`** | `generic`, `placid-sdlc`, `ontology-dag` | `placid-import`, `yaml-ontology` | Opens `placid` extracted code graphs (`7,342` nodes / `19,370` edges!) + `sdlc.pack.yaml` / `placid.pack.yaml` in **Matrix/DSM + Hierarchical Ontology** view, blast-radius 1–3 hop lookup, and layer/tier rollup (fixing Placid's hardcoded `packages/*` bug by grouping on actual directory depth!) |

### Real Configuration Story
- Built-in defaults live in `src/core/workbenchProfiles.ts` (zero deps).
- Users can **save any custom combination** (e.g. `"Cyber-Math Lab"` = `math + cybernetics-frame`) from the `☰` menu as a reusable profile JSON file, share it in Git, or load it via CLI (`haha open --workbench ontology,placid`).
- New commands in `commands.ts` register dynamically from active workbenches only.

---

## 3. Implementation Phases (Keep Each Commit Green)
1. **Phase 2a:** Add `WorkbenchProfile`, `composeWorkbenches()`, `IWorkbenchProfilePort` (+ Memory/LocalStorage/Fs adapters), and the **Workbenches multi-select section** inside `☰` menu (initially wiring `canvas`, `math`, `ontology`).
2. **Phase 2b:** Implement real **`placid-sdlc` cartridge** (directory-depth rollup, 1–3 hop upstream/downstream blast-radius query in pure TS, DSM/edge filter over `7,342`-node imported graphs).
3. **Phase 2c:** Implement real **`idp-portal` cartridge** (optional fetch against `http://localhost:4242/api/{portal/config,walkthrough,drift,dependencies}` behind a swappable `IPortalDataPort` with offline JSON snapshot fallback!).
4. **Phase 2d:** Custom profile save/load + CLI `--workbench` flag + Vitest tests proving composition, deduplication, and zero-crash detachment.
