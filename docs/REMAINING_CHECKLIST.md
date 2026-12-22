# HAHA Workbench — Remaining Work Checklist & Rationale

> **Snapshot date:** `2026-12-22`
> **Baseline:** After the hardening pass (`package.json` 27-export parity, `App.tsx` split into focused components, TypeScript `7.1.2` + latest devDependencies upgrade, OS/toolchain portability, zero hardcoded Windows paths, actionable error hints, dynamic `ossInventory.json` generator, portable `tests/fixtures/`, cross-OS GitHub Actions CI).
> **Why this file exists:** Keep an honest, prioritized ledger of what is still open, partial, deferred, or intentionally out-of-scope — *with the exact reason* so future sessions never duplicate plumbing or trigger Placid's over-consolidation trap ([INTENT.md](INTENT.md)).

---

## Completed Baseline (Just Closed)

- [x] **Subpath export parity (27/27 verified)** — added `./workbenches`, `./workbenches/adapters`, `./capability-graph`, `./cartridges/ontology-dag`, `./cartridges/placid-sdlc`, `./cartridges/idp-portal`, `./idp`, `./portal-data`.
- [x] **`src/web/App.tsx` modularized** (`1,085` → `615` lines) — extracted `TopBar.tsx`, `StageRouter.tsx`, `TrayPanel.tsx`, `MenuDrawer.tsx`, `SidePanelHost.tsx`, and `buildSearchItems.ts`.
- [x] **TypeScript & devDependencies upgraded to latest stable** — `typescript 7.1.2`, `@types/node 26.6.12`, `@vitejs/plugin-react 6.4.0`, `@types/react 19.3.4`.
- [x] **OS & toolchain portability** — `pathToFileURL` entrypoint guards in `cli/index.ts` and `mcp/index.ts`; portable `pretest`/`build` scripts; `.github/workflows/ci.yml` (`ubuntu-latest` + `windows-latest`, Node 22).
- [x] **Hardcoded Windows paths removed** — zero `c:/` / `C:\` matches remain in `src/` or `tests/`; portable sanitized YAML fixtures in `tests/fixtures/`; dynamic sibling discovery + `HAHA_REPO_ROOTS` in `repoApiPlugin.ts`; configurable `VITE_PORTAL_API_BASE` in `App.tsx`.
- [x] **Actionable error hints** — `RepoScanError` (`UNSUPPORTED_OS_PATH`, `REPO_NOT_FOUND`, `NOT_A_DIRECTORY`), structured `{ error, code, hints }` API responses, static-hosting fallback hints in `IdpPortalView.tsx`, CLI relative-path / published-package hints, `PortalDataAdapter` offline hint, `purity.test.ts` missing-`dist/` hint.
- [x] **Dynamic OSS license inventory** — `scripts/generate-oss-inventory.mjs` generates deterministic `src/web/generated/ossInventory.json` (19 entries) wired to `oss:generate`, `predev`, and `prebuild`; `OssLicensesView.tsx` has zero hardcoded versions/licenses; `PROVENANCE.md` documents all 8 vendored files.
- [x] **Reference Atlas v1, `CUE v0.18.1` Layer M schema & dual-port L4 arch checks (`9334f53`)** — `src/core/atlas.ts` + `AtlasBrowser.tsx` + `ontology/atlas.cue` + zero-dep `IArchRulePort` verified with both `archunit@2.6.0` (4368 ms) and `dependency-cruiser@18.9.1` (1116 ms), 4/4 agreement, 30/30 tests passing on TS `7.1.2`.
- [ ] **Install `cue v0.18.1` in `.github/workflows/ci.yml`** so `tests/ontology.completeness.test.ts` runs unconditionally in CI across Linux/Windows (not just locally).
- [ ] **Align `src/core/atlas.ts` & `src/core/envelope.ts` to `ontology/atlas.cue` v0.3.0** (6 disjoint kinds, `runtimeDeps`, `surfaces`, `role`, `rationaleStatus`, and optional temporal facets).

---

## P1 — Short Hardening & Parity Gaps

- [ ] **Finish `idp-portal` cartridge or explicitly scope its role**
  - **Where:** `src/cartridges/idp-portal/index.ts` (currently 10 lines, metadata only).
  - **Why:** Real IDP logic lives in `src/idp/scanRepo.ts`, `src/server/repoApiPlugin.ts`, and `src/web/IdpPortalView.tsx`. Either wire pure validators / MCP metadata cleanly (without importing `node:fs` into the browser-pure cartridge — remember `purity.test.ts`!) or keep it explicitly documented as a view-binding marker.
- [ ] **Add `FsProfileAdapter` for Git-persisted workbench profiles**
  - **Where:** `src/adapters/workbenches/ProfileAdapters.ts`.
  - **Why:** Plan 02 specified `.haha/workbenches/*.profile.json` sharing in Git; currently only `MemoryWorkbenchProfileAdapter` and `LocalStorageWorkbenchProfileAdapter` exist.
- [ ] **CLI & MCP parity (`--workbench`, `haha_run`, `haha_layout`, `haha_idp_scan`)**
  - **Where:** `src/cli/index.ts`, `src/mcp/index.ts`.
  - **Why:** `implementation_plan.md` §5 lists `haha_run` in MCP, and Plan 02d mentions `haha --workbench`. Agents currently have to shell out to CLI for `run` and `layout`.
- [ ] **Resolve the 3 staged vendored Portal bricks**
  - **Where:** `src/adapters/portal/vendor/{freshnessBanner.js,statsGrid.js,dataTable.js}`.
  - **Why:** They sit on disk and appear in `ossInventory.json`, but have zero imports in `src/`. Wire them into `IdpPortalView` / `MatrixTableView` during Plan 04 *or* remove them to shrink `vendor/`.
- [ ] **Gate external Google Fonts loading in `typeLab.js` for strict offline use**
  - **Where:** `src/adapters/portal/vendor/typeLab.js` (line ~215).
  - **Why:** Dynamically injects `https://fonts.googleapis.com/...`. Fine online, but breaks strict airgapped/offline purity unless made opt-in.
- [ ] **Extract `useWorkspaceState` hook & split `src/web/styles.css` (`1,589` lines)**
  - **Where:** `src/web/App.tsx` (still `615` lines of state/effects/handlers) and `src/web/styles.css`.
  - **Why:** Keeps future edits small and safe for both humans and agents; low urgency now that UI JSX is split out.
- [ ] **Code-split the `2.18 MB` main Vite chunk (warning during `vite build`)**
  - **Where:** `vite.config.ts`, `src/web/components/StageRouter.tsx`.
  - **Why:** `@xyflow/react`, `elkjs`, and `ossInventory` ship eagerly inside `index-*.js` (`685 kB` gzip). Lazy-loading heavy views (`GraphView`, `MatrixTableView`, `SettingsView`, `OssLicensesView`) trims initial load sharply on mobile.
- [ ] **Generate/sync `README.md` dependency table automatically**
  - **Where:** `README.md`, `scripts/generate-oss-inventory.mjs`.
  - **Why:** `OssLicensesView` is now 100% dynamic, so keeping `README.md` manual risks version drift on future upgrades.
- [ ] **Monitor upstream React 19 peer deps & `sliced@1.0.1` deprecation**
  - **Where:** Transitive inside `@excalidraw/excalidraw@0.18.1` (`@radix-ui/*@1.0.x` wants React `16–18`).
  - **Why:** Non-blocking today, but watch Excalidraw releases for React 19 peer alignment; do **not** downgrade React 19 to silence it.
- [ ] **Add `@types/node` vs. `engines.node >= 22` safety check**
  - **Where:** `package.json` (`@types/node: ^26.6.12`, `engines.node: ">=22.0.0"`).
  - **Why:** TypeScript allows Node 24/26 APIs when `@types/node` is `26.x`, while CI currently runs Node `22`. Either avoid post-22 APIs (verified via CI on Node 22) or bump `engines.node` when ready.

---

## P2 — Plan 03 Remaining Ontology & Large-Graph Features

- [ ] **Additional `ElkLayoutAdapter` arrangements** (`nested-wbs`, `swimlanes`, `radial-tree`)
  - **Where:** `src/adapters/layout/ElkLayoutAdapter.ts`.
  - **Why:** Only `RIGHT` (`dag-lr`) and `DOWN` (`dag-tb`) are wired today; Plan 03 calls for multi-arrangement switching.
- [ ] **Custom SVG `<defs>` asymmetric edge markers & parallel multi-edge offset**
  - **Where:** `src/web/GraphView.tsx` (`edgeStyleForSemantic`).
  - **Why:** Currently uses only built-in `MarkerType.Arrow` / `MarkerType.ArrowClosed`. Hollow triangle (`inherits`), diamond (`part_of`), perpendicular bar (`constrains`/`governs`), and offsetting bidirectional edges prevent overlap on dense ontologies.
- [ ] **Encapsulation double-click drill-down + breadcrumb trail**
  - **Where:** `src/web/GraphView.tsx`.
  - **Why:** Collapse/expand (`▸`/`▾`) with `×N` edge rollup already works; zooming inside a container with `Root › Subsystem › Module` breadcrumbs completes Plan 03 §4.4.
- [ ] **Live YAML Source Drawer**
  - **Where:** `src/web/components/SidePanelHost.tsx` / `StageRouter.tsx`.
  - **Why:** Plan 03 §4.5 calls for viewing/editing raw YAML synced with the graph via `YamlOntologyCodec`.
- [ ] **Lift or paginate `DSM_NODE_CAP = 48` for multi-thousand-node graphs**
  - **Where:** `src/web/MatrixTableView.tsx`.
  - **Why:** Great DOM safety guard today, *but* Plan 02 targets `7,342`-node imported Placid graphs. Add paging, clustering/rollup-by-directory, or Canvas2D rendering before retiring bespoke graph explorers.

---

## P3 — Plan 04 Unification, Portability & Future Cartridges

- [ ] **Migrate the 8 Tier 1 standalone HTML dashboards (+ external-JSON pattern for `16.6 MB DASHBOARD.html`)**
  - **Where:** [plans/04-tier1-dashboard-unification.md](plans/04-tier1-dashboard-unification.md).
  - **Why:** Not started yet; each legacy generator should emit clean `.json` consumed by HAHA before retiring its standalone HTML file.
- [ ] **Decide on remaining Portal bricks (`unifiedSearch.js`, `fileExplorer.js`)**
  - **Why:** Custom `SearchPalette.tsx` (`Ctrl+K`) already covers search well; `fileExplorer.js` is still missing if browsing multi-file workspaces directly in the UI matters.
- [ ] **Optional mobile PWA (`vite-plugin-pwa`, manifest, service worker)**
  - **Where:** [portable_android_and_selfhost_plan.md](portable_android_and_selfhost_plan.md).
  - **Why:** Deferred intentionally — Antigravity + single-file HTML snapshot export already covers phone review with zero server/APK overhead. Add PWA only if offline installable mobile editing becomes a daily need.
- [ ] **Optional collaborative editing (`Yjs`)**
  - **Why:** Deferred intentionally — plain Git JSON files + `localStorage` + atomic receipts fit a solo Human ↔ Agent loop better than CRDT server infrastructure.
- [ ] **Future domain cartridges (plug in only when a real project pulls them)**
  - `pack-beer-vsm` (Stafford Beer's Viable System Model)
  - `pack-bond-graph` (physical energy/port bond graphs)
  - `pack-em-fields` (electromagnetic field sims)
  - `pack-bitemporal-geo` (`MapLibre GL JS` / `deck.gl` / `DuckDB-Wasm`)
  - `pack-geom-derive` (`Mafs` / `KaTeX`)
  - **Why:** Proves the IKEA slot stays clean without bloating the core — see [ikea_modular_cybernetic_workbench.md](ikea_modular_cybernetic_workbench.md).

---

## Intentional Non-Goals (Do Not Re-Add)

- **No waste-domain coupling in core** — `waste-sortyard` / `SORTYARD` / `examples/ward04` live under [`docs/archive/seed-origin/`](archive/seed-origin/) for reference only.
- **No commercial SaaS plumbing** — no billing, auth, multi-tenant DB, or forced watermarks (strictly permissive OSS: MIT / Apache-2.0 / EPL-2.0 / ISC).
- **No hardcoded machine paths** — keep repo clones portable across Linux, macOS, and Windows; pass extra scan roots via `HAHA_REPO_ROOTS` or relative paths.
- **No repo-specific ops scripts inside HAHA** — external build/deploy/sync scripts stay outside as JSON/YAML producers.
- **No silent browser-only test dependencies** — `pnpm test` must stay 100% reproducible on a fresh clone with committed fixtures.
