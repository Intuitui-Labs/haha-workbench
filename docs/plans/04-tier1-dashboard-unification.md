# Plan 04 — Tier 1 Standalone HTML Dashboard Unification

> **Addresses:** User request to inspect all standalone HTML dashboards/scripts across `C:\x` and `C:\projects` and eliminate duplicate one-off implementations **without** rebuilding Placid's monolith.
> **Depends on:** Plan 01 (fluid shell), Plan 02 (Workbench Profiles), Plan 03 (Ontology/DAG/DSM).

---

## 1. Exact Inventory Measured on Disk (`2026-12-22`)

| File | Size | Data Format Detected | Target HAHA View / Codec | Action |
| :--- | ---: | :--- | :--- | :--- |
| `C:\x\reports\web-state-graph.html` | 21 KB | Inline HTML/JS (`jsonScripts=0`) | `Graph` (`canvas`) | **First pilot** — add `.json` sidecar + HAHA codec |
| `C:\x\docs\atlas\feature-matrix-runner.html` | 85 KB | Embedded JS var (`dataVars=1`) | `Matrix/Table` (`math` / `idp`) | Convert to `TablePayload` JSON |
| `C:\x\reports\sanctuary-feature-topological-dag.html` | 121 KB | Inline JS (`jsonScripts=0`) | `Ontology / DAG` (Plan 03) | Convert to hierarchical `GraphPayload` |
| `C:\x\docs\atlas\domain-role-flow-dashboard.html` | 130 KB | Embedded JS vars (`dataVars=2`) | `Ontology / Matrix` | Convert to `Graph` + `Table` |
| `C:\projects\rn-terrain\data\packages\PACKAGES.html` | 135 KB | Embedded JS var (`dataVars=1`) | `Matrix/Table` (`table-json`) | Emit `.json` from generator → open in HAHA |
| `C:\projects\placid\docs\strategy_dashboard.html` | 147 KB | Inline JS (`jsonScripts=0`) | `Matrix/Table` + eval cards | Export JSON dataset → open in HAHA |
| `C:\x\reports\code-erd-explorer.html` | 314 KB | Embedded JS vars (`dataVars=2`) | `Ontology / DAG` (`placid` / `idp`) | Feed from `intel-anatomy.mjs` JSON |
| `C:\x\reports\permission-ecosystem-graph.html` | 343 KB | Embedded JS var (`dataVars=1`) | `Ontology / DSM` (Plan 03) | Feed from permissions JSON → auto-routes `>300` to DSM! |
| `C:\projects\rn-terrain\data\packages\DASHBOARD.html` | **16.6 MB** | Giant inline data | **Do NOT inline!** Stream/load external JSON | Replace with lean HAHA shell + external `.json` |

---

## 2. Shared Portal Bricks Still Worth Vendoring Into HAHA

Already vendored: `theme.css`, `base.css`, `typeLab.js`, `auditPin.js`, `sidePanel.js`.
Next 4 zero-dep bricks from `C:\x\tooling\portal\ui\components/` (wrap behind hexagonal ports, never hardcode `C:\x`):
1. `freshnessBanner.js` (`2.1 KB`) — flags stale `>7d` / missing JSON snapshots (`IFreshnessPort`).
2. `unifiedSearch.js` (`5.8 KB`) — cross-entity search across nodes/edges/rows/docs (`ISearchPort`).
3. `fileExplorer.js` (`6.0 KB`) — workspace file/artifact browser in left drawer.
4. `statsGrid.js` (`0.7 KB`) + `dataTable.js` (`0.7 KB`) — replace bespoke inline KPI cards/tables.

---

## 3. Explicit Non-Goals (Keep Outside HAHA Permanently)
- The **`304` repo-specific ops/build/sync scripts** in `C:\x\scripts\` (WSL sync, Doppler, Supabase, Android JVM, Expo builds, `harmonize-dependencies`, Playwright crawlers, email templates, splash animation demos).
- **Rule:** *Scripts stay producers that emit clean JSON/YAML. HAHA stays the single reusable visualizer, evaluator, and steering surface.*

---

## 4. Safe Retirement Protocol (No Broken Tools!)
For each dashboard above:
1. Make its generator emit `<name>.model.json` (or `<name>.json` readable by `table-json` / `yaml-ontology` / `placid-import`).
2. Verify visual + data parity inside HAHA (with `auditPin.js` comments, `typeLab.js`, collapse, and HTML snapshot export working for free!).
3. Only *after* parity is confirmed, archive the legacy standalone `.html` generator/file and point its doc/Portal link at HAHA.
