# Universal UI Workbench — Architecture, Arc & Ecosystem Guide

> **Core rule:** `haha-workbench` is a thin, zero-dependency orchestrator over mature OSS tools and each target repo's **own real runtime**. It never rebuilds a custom React Native/Flutter bundler, WCAG engine, pixel-diff loop, token compiler, or canvas editor.

---

## 1. The Arc We Walked (3 Load-Bearing Pivots)

1. **Host real runtimes, never custom bundlers.**
   Early single-file `esbuild` rendering hit dependency whack-a-mole (`pg`, `dns`, `AssetRegistry`, `expo-modules-core`, `reanimated`, `gesture-handler`). We retired it completely and host each repo's own live web runtime (Expo Web, Storybook, Flutter Web / Widgetbook, Vite/Next).
2. **Keep `haha-workbench` universal (not inverted into one app).**
   The workbench lives in `Intuitui-Labs/haha-workbench` and imports any external repo cleanly via `--repo <path>` or `POST /api/repo`. Zero-dep hexagonal ports live in `src/ports/` (enforced by `tests/purity.test.ts`).
3. **Thin OSS adapters over bespoke mini-tools.**
   We retired 9 custom scripts (`audit-script.py`, `dom-layout.critic.mjs`, `flow-script.py`, `flow-runner.mjs`, `pixel-diff.mjs`, `export-html.mjs`, `matrix-runner.mjs`, `token-bridge.mjs`, and sample `*.flow.json`) and replaced them with thin wrappers over mature OSS tools so there is zero per-screen boilerplate.

---

## 2. What `haha-workbench` Owns vs. Delegates

| Concern | Owned by `haha-workbench` | Delegated to Mature OSS Tool |
|---|---|---|
| **Runtime hosting** | Frame presets (`:8081`, `:6006`, `:8082`, `:8083`), viewport switcher, Spatial Branch Canvas (`/canvas`) | Target repo's Expo Web, Storybook, Flutter Web / Widgetbook, Vite, Next.js |
| **Capture & agent browsing** | `IUiCapturePort` registry, realtime driver switcher, empirical compare | `chrome-headless`, `playwright`, `@playwright/cli`, `agent-browser` (`lightpanda` honestly marked `canScreenshot: false`) |
| **Accessibility & layout audit** | `IUiCriticPort` normalized output | `@axe-core/playwright` (+ minimal blank-hydration & horizontal-overflow checks) |
| **Flows, video, filmstrips, traces** | `POST /api/trace` + auto-discovered link crawl | **Playwright Trace Viewer** (`trace.zip`, WebM video, built-in filmstrip & DOM snapshots) |
| **Design tokens** | `ITokenBridgePort` diff/apply API | **Style Dictionary v5** (W3C DTCG JSON → CSS custom properties & Flutter Dart `AppTokens`) |
| **Component catalogs** | `IStateCatalogPort` quarantined index + scaffolder (`add-catalog.mjs`) | **Storybook** (Web/RN Web, MCP + Agent Skills) & **Widgetbook** (Flutter) |
| **Review pins & design contract** | Git-persisted `reviews.json` + `sourceHint` resolution + `DESIGN.md` generator | Standard Markdown & JSON tracked in Git |

---

## 3. Late-2026 Ecosystem Alignment

Tools developers actually combine instead of building monolithic visual IDEs:
- **`@playwright/cli` + Agent Skills:** Microsoft's concise terminal browser interface for coding agents (`open → snapshot → act via ref → trace/video`), keeping context lean compared to large MCP dumps.
- **`agent-browser` (Vercel):** Rust CLI alternative with accessibility-tree snapshots and screenshot support.
- **Penpot 2.20 (MPL-2.0):** Self-hostable Figma alternative with native W3C DTCG tokens and a free MCP server.
- **Onlook / Open Pencil / Open Design / Desigma:** Code-first and AI-native design editors exploring live-app editing and agent integration.
- **Storybook 11 Agent Skills & MCP:** Treats coding agents as first-class consumers of components, stories, and screenshots.
- **`DESIGN.md` pattern (`VoltAgent/awesome-design-md`):** Plain-text, Git-tracked design contract agents read before editing UI.

---

## 4. Layer M Ports (`src/ports/` — Zero External Deps)

- `IUiCapturePort.ts` — Multi-driver capture contract (`waitForSelector`, `waitMs`, `domReport`, `cropRect`)
- `IUiCriticPort.ts` — Deterministic visual/a11y audit contract
- `IUiPinStorePort.ts` — Spatial review pin contract (`rect`, `selector`, `textSnippet`, `sourceHint`, `computedStyles`, `tokenBindings`)
- `ITokenBridgePort.ts` — Bidirectional DTCG ↔ CSS ↔ Dart ↔ TS diff/apply contract
- `IStateCatalogPort.ts` — Quarantined fixture catalog contract (`unverified_seed` / `needs_mock_seed` / `verified`)

---

## 5. Layer I Layout & API (`scripts/ui-workbench/`)

- `serve.mjs` — Zero-dep HTTP server (`--repo <path> --port <port>`)
- `scan-repo.mjs` — Repo-agnostic project/route/UI/token scanner
- `drivers.mjs` — Hexagonal capture driver registry, probe, switcher, and side-by-side compare
- `adapters/chrome-headless.adapter.mjs` — Zero-dep system Chrome screenshot baseline
- `adapters/playwright.adapter.mjs` — Playwright Node/CLI/Python fallback with `waitForSelector` + `waitMs`
- `adapters/alt-browsers.adapter.mjs` — `agent-browser`, `playwright-cli`, and `lightpanda` adapters
- `adapters/browser-launch.mjs` — Shared Playwright Chromium launcher reusing system Chrome when available
- `critics/axe.critic.mjs` + `critics/runner.mjs` — `@axe-core/playwright` critic
- `flows/trace-crawler.mjs` — Zero-config Playwright Trace & route auto-crawler
- `tokens/style-dictionary.adapter.mjs` — Style Dictionary v5 DTCG → CSS & Dart compiler
- `tokens/design-md.mjs` — Generates Git-tracked `DESIGN.md` contract from workspace tokens & manifest
- `pins/pin-store.mjs` + `pins/inspector-bridge.js` — Spatial pin store, `sourceHint` resolution, patch ticket formatter
- `catalog/extract-props.mjs` + `catalog/generate-fixtures.mjs` — Quarantined state catalog scanner
- `canvas/canvas-store.mjs` + `canvas/branch-pool.mjs` + `public/canvas.html` — Live multi-runtime Spatial Branch Canvas
- `add-catalog.mjs` — Zero-dep Storybook / Widgetbook scaffolder

### Key HTTP Endpoints
- `GET /api/health`, `POST /api/repo`, `GET /api/manifest`
- `GET /api/drivers`, `POST /api/drivers/active`, `POST /api/capture`, `POST /api/compare`
- `POST /api/audit` (`@axe-core/playwright`)
- `POST /api/trace` (Playwright `trace.zip` + WebM video + auto-discovered links)
- `GET /api/tokens`, `/api/tokens/css`, `/api/tokens/dart`, `POST /api/tokens/diff`, `POST /api/tokens/apply`
- `GET /api/design-md`, `POST /api/design-md/generate`
- `GET /api/reviews`, `POST /api/reviews`, `PATCH /api/reviews/status`, `GET /api/reviews/ticket`, `POST /api/pins/resolve-source`
- `GET /api/catalog`, `POST /api/catalog/scan`
- `GET /api/canvas`, `POST /api/canvas`, `GET /api/canvas/worktrees`, `GET /canvas`

---

## 6. Explicit Non-Claims & Boundaries

- **Native 120fps gesture physics:** Web previews approximate motion via CSS/WAAPI; final native iOS/Android gesture feel requires a simulator or real device.
- **Cross-origin DOM inspection:** Click-to-source pin overlays require same-origin proxying or loading `/inspector-bridge.js` in the target dev app; otherwise pins fall back to `coord-only` / `text-index` resolution.
- **No auto-push or auto-merge:** Branch writes, repo token edits, and pushes always require explicit human approval.
- **No fake verification:** `lightpanda` cannot render pixels (`canScreenshot: false`); `chrome-headless` CLI cannot wait on CSS selectors (uses `--virtual-time-budget`); generated catalog fixtures remain quarantined until proven by a real runtime critic.

---

## 7. Empirical Verification & E2E Suite

Run the full happy + edge/failure integration suite anytime with:
```bash
node scripts/ui-workbench/test-e2e.mjs
```
Verified **16 / 16 passing** (10 happy paths + 6 edge/failure paths: path traversal `404`, missing `repoPath` `400`, missing pin ticket `404`, unknown driver rejection without crash, `lightpanda` `no_graphical_rendering`, and unreachable-port clean failure).

### Live 5-Driver Benchmark (`390×844` mobile, real hydrated SPA)
| Driver | Status | Time | Bytes | Notes |
| --- | --- | --- | --- | --- |
| `playwright` (Node `launchChromium`) | `ok: true` | `4568 ms` | `57,863 B` | Supports `waitForSelector` + `waitMs`; `1485 ms` on `/preview` |
| `agent-browser` (`0.45.1`) | `ok: true` | `4574 ms` | `57,863 B` | Sets viewport + waits for selector + closes session cleanly |
| `chrome-headless` (zero-dep) | `ok: true` | `6097 ms` | `57,863 B` | Selector wait unsupported (uses `--virtual-time-budget`) |
| `playwright-cli` (`0.1.27`) | `ok: true` | `6399 ms` | `57,863 B` | Resizes viewport + waits + closes session (selector wait unsupported in CLI) |
| `lightpanda` | `ok: false` | `0 ms` | `0 B` | Honestly reports `no_graphical_rendering` |
