# Implementation Plan: `haha-workbench` v0.1

> **Status:** Ready for review & build approval (post-`/grill-me` `2026-12-22`).
> **Intent:** See [INTENT.md](INTENT.md) — **zero waste coupling**, real hexagonal ports, tree-shakable umbrella package, Portal Lego reuse, runnable QCA/math support, and low-friction agent rails with verifiable receipts.

---

## 1. Architecture Overview (3 Orthogonal Axes + Real Hexagonal Core)

```mermaid
flowchart TB
    subgraph CORE["Zero-Dep Kernel (@intuitui-labs/haha-workbench/core & /ports)"]
        ENV["ArtifactEnvelope<br/>(id · kind · observer? · time? · confidence? · evidence? · source?)"]
        P_GRAPH["Graph Payload<br/>(recursive parentId · ports · nodes · edges)"]
        P_TABLE["Table / Relation Payload<br/>(columns · rows · matrix — QCA, sets, DSM, evals)"]
        P_FIELD["Field / State Payload<br/>(params · entities · grid/phase — sims, EM)"]
        OPS["Patch + Inverse Undo · Semantic Diff · Nudge Queue + Receipts · Canonical JSON"]
        PORTS["Hexagonal Ports (zero vendor types!)<br/>ISchemaValidator · IStoragePort · ILayoutPort · ICodecPort<br/>IRuntimePort · ICanvasViewPort · INudgePinPort · ISidePanelPort · IAgentBridgePort"]
    end

    subgraph ADAPTERS["Swappable Adapters (≥2 per port in v0.1!)"]
        SCHEMA["PureSchemaAdapter · StandardSchemaAdapter (Zod/Valibot/ArkType)"]
        STORE["MemoryStorageAdapter · FsGitStorageAdapter · LocalStorageAdapter"]
        LAYOUT["ManualPinnedLayoutAdapter · ElkLayoutAdapter (parent-relative pins!)"]
        CODEC["HahaJsonCodec · JsonCanvasCodec · MermaidCodec · TableJsonCodec · PlacidImportCodec"]
        RUNTIME["QcaSetsRuntime (pure TS!) · KuramotoRuntime (pure TS RK4!)"]
        PORTAL_BRICKS["Vendored Portal Lego Bricks<br/>auditPin.js · sidePanel.js · Swiss-Silk theme.css"]
    end

    subgraph SHELL["Unified Host & Agent Spine"]
        WEB["Web Shell (React + Vite + Tailwind)<br/>View: Graph / Matrix-Table / Field-Sim / JSON-Diff<br/>Skin: Swiss-Silk Light · Blueprint Dark · Print Mono"]
        CLI["CLI (`haha`) + stdio MCP Server + Lean Single-File HTML Export + SKILL.md"]
    end

    subgraph CARTRIDGES["Detachable IKEA Cartridges (Zero cross-imports!)"]
        C1["generic (always-on fallback)"]
        C2["cybernetics-frame (2nd-order observer boundary, v1/v2 diff, provenance)"]
        C3["qca-sets (csQCA truth table, consistency, coverage, Boolean minimization)"]
        C4["oscillators (Canvas2D/rAF Kuramoto ring over Field/State)"]
    end

    CORE <--> PORTS
    PORTS <--> ADAPTERS
    PORTS <--> SHELL
    CARTRIDGES -.->|"snap in / unplug"| CORE
```

### The 3 Orthogonal Axes (Never Blurred)
| Axis | Question | v0.1 Options |
| :--- | :--- | :--- |
| **View (Projection)** | *What geometry & scale fit this artifact?* | `Graph` (`@xyflow/react`, auto-warns `>300` nodes), `Matrix / Table` (scales to thousands of rows/edges), `Field / Sim` (Canvas2D/`rAF`), `Raw JSON / Diff` |
| **Skin (Dressing)** | *How should it look?* | `Swiss-Silk Light` (vendored Portal tokens), `Blueprint Dark`, `Print Mono` |
| **Cartridge (Domain)** | *What schemas, adapters, validators, runtimes & MCP tools are mounted?* | `generic`, `cybernetics-frame`, `qca-sets`, `oscillators` |

---

## 2. Package Shape & Tree-Shakable Subpath Exports

**Monorepo (`pnpm` workspaces) + single flagship umbrella package `@intuitui-labs/haha-workbench`** (`"sideEffects": false`), matching `rn-terrain`'s proven consumption model.

```text
haha-workbench/
├── package.json                  # Umbrella exports map + pnpm workspace root scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── vitest.config.ts
├── portal.config.json            # Sovereign Dev Portal (C:\x:4242) config for this repo
├── src/
│   ├── core/                     # Zero external deps! ArtifactEnvelope, 3 payload IRs, canonical JSON
│   │   ├── envelope.ts
│   │   ├── payloads.ts           # Graph, Table/Relation, Field/State
│   │   ├── patch.ts              # Atomic batch ops + inverseOps + hash receipt
│   │   ├── diff.ts               # Semantic field-level diff (Visual PR overlay)
│   │   ├── nudges.ts             # Anchored nudges (node/edge/cell/row/region/view/doc) + receipts
│   │   ├── registry.ts           # Cartridge registry + guaranteed generic fallback
│   │   └── serialize.ts          # Canonical sorted-key JSON + FNV/SHA content hash
│   ├── ports/                    # Zero external deps! Pure hexagonal port interfaces
│   │   ├── ISchemaValidator.ts   # Standard Schema v1 (~standard) compatible — zero Zod imports!
│   │   ├── IStoragePort.ts       # load/save/list/watch for model/layout/nudges
│   │   ├── ILayoutPort.ts        # computeLayout(graph, layout) honoring parent-relative pins
│   │   ├── ICodecPort.ts         # decode/encode external formats <-> ArtifactEnvelope
│   │   ├── IRuntimePort.ts       # pure deterministic evaluate(artifact, params) / step(state, dt)
│   │   ├── ICanvasViewPort.ts    # view mount/update/selection contract (decouples @xyflow/react!)
│   │   ├── INudgePinPort.ts      # contextual DOM comment pin adapter contract (auditPin.js!)
│   │   ├── ISidePanelPort.ts     # slide-out inspector adapter contract (sidePanel.js!)
│   │   └── IAgentBridgePort.ts   # CLI / MCP / clipboard bundle transport contract
│   ├── adapters/
│   │   ├── schema/
│   │   │   ├── PureSchemaAdapter.ts       # 0-dep built-in structural validator
│   │   │   └── StandardSchemaAdapter.ts   # Accepts ANY Standard Schema v1 (Zod, Valibot, ArkType, etc.)
│   │   ├── storage/
│   │   │   ├── MemoryStorageAdapter.ts
│   │   │   ├── FsGitStorageAdapter.ts     # Plain Git JSON files + safe path containment
│   │   │   └── LocalStorageAdapter.ts     # Browser offline fallback
│   │   ├── layout/
│   │   │   ├── ManualPinnedLayoutAdapter.ts # 0-dep passthrough + grid fallback honoring pins
│   │   │   └── ElkLayoutAdapter.ts          # elkjs compound layout with parent-relative pin reconciliation
│   │   ├── codecs/
│   │   │   ├── HahaJsonCodec.ts
│   │   │   ├── JsonCanvasCodec.ts         # Bidirectional Obsidian .canvas (MIT)
│   │   │   ├── MermaidCodec.ts            # Mermaid flowchart <-> GraphPayload
│   │   │   ├── TableJsonCodec.ts          # Generic JSON array <-> TablePayload (replaces 1-off HTML reports!)
│   │   │   └── PlacidImportCodec.ts       # Read-only import of placid graphs & YAML/JSON packs
│   │   └── portal/                        # Vendored zero-dep bricks from C:\x\tooling\portal\ui\
│   │       ├── vendor/auditPin.js         # Vendored verbatim + source header/commit note
│   │       ├── vendor/sidePanel.js        # Vendored verbatim + source header/commit note
│   │       ├── vendor/theme.css           # Swiss-Silk APCA design tokens
│   │       ├── AuditPinPortAdapter.ts     # Implements INudgePinPort (apiBase: null or :4242!)
│   │       └── SidePanelPortAdapter.ts    # Implements ISidePanelPort with required DOM mount
│   ├── cartridges/               # Zero cross-cartridge imports! Only import ../core & ../ports
│   │   ├── generic/              # Always-on Graph + Table/Matrix + JSON/Diff fallback
│   │   ├── cybernetics-frame/    # Observer boundary overlay, v1/v2 stance diff, provenance check, cyber_set_frame
│   │   ├── qca-sets/             # Pure-TS csQCA truth table, consistency/coverage, Quine-McCluskey minimization
│   │   └── oscillators/          # Pure-TS Kuramoto RK4 solver + Canvas2D view over Field/State
│   ├── cli/                      # `haha` binary (init, import, validate, run, patch, layout, diff, nudges, export)
│   ├── mcp/                      # Stdio MCP server (`haha_*` + auto-mounted cartridge tools)
│   ├── export/                   # Lean single-file HTML snapshot bundler (sanitized JSON payload + nudge composer)
│   └── web/                      # Vite + React + Tailwind shell (@xyflow/react behind ICanvasViewPort!)
├── examples/
│   ├── system-loop/              # Neutral Graph demo + observer frame + open nudges + diff fixture
│   ├── qca-policy-cases/         # Crisp-set QCA truth table runnable from CLI, /runtime, AND Web Table view
│   └── kuramoto-ring/            # Live Kuramoto Field/State demo
└── skills/
    └── haha-workbench/
        └── SKILL.md              # Low-friction agent guidance (single entry + receipt contract)
```

### Subpath Exports Map (`package.json`)
| Subpath | Pulls in React / DOM? | Pulls in `elkjs` / `@xyflow/react`? | Pulls in Node `fs`? |
| :--- | :---: | :---: | :---: |
| `.` / `./core` | No | No | No |
| `./ports` | No | No | No |
| `./schema` | No | No | No |
| `./patch` · `./diff` · `./nudges` | No | No | No |
| `./runtime` *(incl. `qca-sets`, `kuramoto` math!)* | No | No | No |
| `./codecs` *(browser-pure)* | No | No | No |
| `./layout` | No | `elkjs` only | No |
| `./canvas` / `./web` | Yes | Yes | No |
| `./portal-bricks` | DOM only | No | No |
| `./storage-fs` · `./cli` · `./mcp` | No | Optional | Yes |

*(A pure math/QCA script importing `@intuitui-labs/haha-workbench/runtime` + `/core` gets **zero** UI, layout, or Node FS dependencies!)*

---

## 3. Exact Companion File Contract (3 Plain Git Files)

1. **`<name>.model.json`** — `ArtifactEnvelope` wrapping one payload:
   - `envelope`: `{ schemaVersion, id, title, kind: 'graph' | 'table' | 'field', observer?, time?: { validFrom?, validTo?, recordedAt }, confidence?, evidence: [{ label, ref }], source?: { codec, originPath? } }`
   - `payload`: discriminated union (`graph` | `table` | `field`)
2. **`<name>.layout.json`** — geometry **strictly separated** from truth:
   - `nodes[id]`: `{ x, y, w?, h?, pinned: boolean, pinMode: 'none' | 'pos' | 'size' | 'pos+size' }`
   - **Parent-relative coordinates:** children inside a `parentId` group store coordinates relative to that parent, so `elkjs` relayout preserves pinned children accurately.
3. **`<name>.nudges.json`** — human-to-agent steering + verifiable closure:
   - `target`: `{ type: 'node' | 'edge' | 'cell' | 'row' | 'region' | 'view' | 'doc', id, field? }`
   - `action`: `'comment' | 'move_nudge' | 'edit_proposal' | 'question' | 'approve' | 'reject'`
   - `status`: `'open' | 'addressed' | 'dismissed'`
   - `receipt?`: `{ patchId, beforeHash, afterHash, resolvedBy, resolvedAt, note? }`

---

## 4. Portal (`C:\x:4242`) Integration Plan

1. **Immediate repo visibility (`portal.config.json`):** Add `haha-workbench/portal.config.json` mirroring `C:\x\portal.config.json`'s schema (port `4242`, `adapters: ["pnpm-node"]`, `apps: [{ id: "haha-workbench", path: "package.json", ecosystem: "npm" }]`, auto-enabled tabs: `walkthrough`, `deps`, `drift`, `docs`, `intel`).
2. **Direct Lego brick reuse (no duplicate code):** Vendor `auditPin.js`, `sidePanel.js`, and `theme.css` into `src/adapters/portal/vendor/` with explicit provenance header comments (`Source: C:\x\tooling\portal\ui\...` + date).
   - `AuditPinPortAdapter` mounts `initAuditPin({ apiBase: configuredOrNull, storagePrefix: 'haha.notes' })` — works pure-local offline in standalone HAHA, *or* syncs straight to Portal's `/api/portal/notes` when Portal is running!
   - `SidePanelPortAdapter` mounts the required DOM IDs cleanly inside the shell so `SidePanel` works unmodified behind `ISidePanelPort`.
   - `theme.css` supplies the default **Swiss-Silk Light/Dark** APCA tokens so HAHA and Portal look cohesive from Day 1.
3. **Standalone safety:** Zero runtime imports pointing at `C:\x`. Deleting/stopping Portal never breaks HAHA.

---

## 5. Low-Friction Agent Rails & Receipts (Anti-Bypass)

Directly addresses `placid`'s `observed-process-bypass.md` without recreating a bureaucratic cathedral:

1. **Single obvious entry (`haha` CLI + stdio MCP):**
   - CLI: `haha init`, `haha import <file> --from <codec>`, `haha validate <file>`, `haha run <file> [--cartridge qca-sets]`, `haha patch <file> --ops <json|->`, `haha layout <file>`, `haha diff <base> <next>`, `haha nudges <file>`, `haha resolve-nudge <file> --id <id> --patch <patchId>`, `haha export <file> --format html|json-canvas|mermaid`.
   - MCP tools: `haha_read`, `haha_import`, `haha_validate`, `haha_run`, `haha_patch_batch` (atomic single undo + hash receipt), `haha_get_nudges`, `haha_resolve_nudge`, `haha_diff`, `haha_list_cartridges`, plus auto-mounted namespaced cartridge tools (`cyber_set_frame`, `qca_analyze`, `osc_step`).
2. **Verifiable receipts, zero blocking on reads:** Quick reads/inspections require zero ceremony. Mutations via `patch` emit `{ patchId, beforeHash, afterHash, inverseOps, validationSummary }` — and `resolve-nudge` links directly to that `patchId` so the human sees **closed-loop proof** on canvas.
3. **Portable `skills/haha-workbench/SKILL.md`:** Concise 4-step workflow (*read + open nudges → atomic patch/run → validate + layout → export/render snapshot + resolve receipt*).

---

## 6. Hexagonal Proof Rule (Every Port Ships With ≥2 Real Adapters)

| Port | Adapter A | Adapter B (+ extras) |
| :--- | :--- | :--- |
| `ISchemaValidator` | `PureSchemaAdapter` (0-dep) | `StandardSchemaAdapter` (tested with Zod v4 *and* a custom mock Standard Schema v1 object!) |
| `IStoragePort` | `MemoryStorageAdapter` | `FsGitStorageAdapter` + `LocalStorageAdapter` |
| `ILayoutPort` | `ManualPinnedLayoutAdapter` | `ElkLayoutAdapter` (parent-relative pin test!) |
| `ICodecPort` | `HahaJsonCodec` | `JsonCanvasCodec`, `MermaidCodec`, `TableJsonCodec`, `PlacidImportCodec` |
| `IRuntimePort` | `QcaSetsRuntime` | `KuramotoRuntime` |
| `ICanvasViewPort` | `ReactFlowGraphView` (`<300` nodes) | `MatrixTableView` (scales large graphs & QCA/tables) + `KuramotoCanvasView` |
| `INudgePinPort` | `AuditPinPortAdapter` (vendored Portal brick) | `InMemoryNudgePinAdapter` (tests + headless HTML) |
| `ISidePanelPort` | `SidePanelPortAdapter` (vendored Portal brick) | `NullSidePanelAdapter` (tests / narrow mobile) |

---

## 7. Phased Build & Verification Plan

### Build Sequence
1. **Phase A — Core, Ports, Adapters & Tree-Shake Purity:** `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `portal.config.json`, `src/core/*`, `src/ports/*`, `src/adapters/{schema,storage,layout,codecs}/*`.
2. **Phase B — Detachable Cartridges & Examples:** `generic`, `cybernetics-frame`, `qca-sets`, `oscillators`, plus `examples/{system-loop,qca-policy-cases,kuramoto-ring}`.
3. **Phase C — CLI, MCP, Single-File HTML Export & `SKILL.md`:** `src/cli/*`, `src/mcp/*`, `src/export/*`, `skills/haha-workbench/SKILL.md`.
4. **Phase D — Web Shell & Vendored Portal Bricks:** `src/adapters/portal/*`, `src/web/*` (View/Skin/Overlay/Cartridge switchers, Nudge & Receipt tray, Selection-to-Agent-Ref, `<300` node scale hint → Matrix/Table).

### Verification Gates
1. **TypeScript strict check (PowerShell UTF-8 output):**
   ```powershell
   pnpm run check-types 2>&1 | Out-File -Encoding utf8 .\tsc_haha.txt; Get-Content -Encoding utf8 .\tsc_haha.txt
   ```
2. **Unit & hexagonal-swap suite (`Vitest`):**
   - Core IR, canonical JSON hash, atomic batch undo, semantic diff, nudge receipts.
   - **Swap tests** exercising ≥2 real adapters for every port (including custom Standard Schema v1 object with zero Zod!).
   - Parent-relative pin-lock preservation across `ElkLayoutAdapter` relayout with nested `parentId` groups.
   - `qca-sets` csQCA math verification (known textbook truth table: consistency, coverage, prime implicants, minimization).
   - `PlacidImportCodec` test against a real sample extracted graph/pack shape (confirming auto-route hint to `Matrix/Table` when `>300` nodes).
   - **Detached-cartridge test:** removing `cybernetics-frame`, `qca-sets`, `oscillators` leaves all example docs valid in `generic`.
3. **Tree-shaking & browser purity check:**
   - Static import graph check on built `dist/core/*`, `dist/ports/*`, `dist/runtime/*` confirming **zero** imports of `react`, `@xyflow/react`, `elkjs`, `zod`, `@modelcontextprotocol/*`, or `node:*`.
4. **Build + CLI end-to-end smoke:**
   - `pnpm run build`
   - `haha validate`, `haha run examples/qca-policy-cases/policy.model.json`, `haha layout`, `haha export --format html|json-canvas|mermaid`, `haha import` on Mermaid + `.canvas` + sample JSON table + sample `placid` graph.
   - Verify exported HTML snapshot size stays lean (no multi-MB data bloat) and script-tag escaping holds.
5. **Live Browser Verification:**
   - Open built Web Shell + exported standalone HTML snapshot: test View switcher (`Graph` / `Matrix-Table` / `Field-Sim` / `JSON-Diff`), Skin switcher (`Swiss-Silk Light` / `Blueprint Dark` / `Print Mono`), drag-to-pin + relayout preservation, `cybernetics-frame` overlay toggle, runnable `qca-sets` truth table, live `oscillators` Kuramoto ring, vendored `auditPin.js` comment pin + Nudge Bundle copy, and live Cartridge Manager detach/re-attach.
