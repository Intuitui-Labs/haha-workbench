# Implementation Plan: `loopboard` — Atomic Human ↔ Agent Visual Loop

## Goal Description

Build the **smallest, cleanest, genuinely reusable version** of the vision distilled across Turns 1–10:

> **Core loop:** *"Visualize what the agent codes quickly → I edit, comment, change & nudge → the agent works again → repeat. Toolsets (cartridges) snap in and out cleanly."*

Nothing bloated. **No auth, no billing, no Tailscale daemon, no database server, no mobile APK.** Just a **100% permissive TypeScript monorepo** (MIT core + EPL-2.0 `elkjs`) that runs:
1. **Locally** via CLI (`npx`/bin) + **MCP server** + live file watcher,
2. **In any agent chat** (Antigravity phone/desktop, Claude Code, Cursor, Zed) via `SKILL.md` + **self-contained single-file HTML snapshot export** (`render --html`), *and*
3. **As a `$0` static website** (Vite build) where you can drag-drop files, edit/drag/comment/nudge, and export a compact **Nudge Bundle** back to the agent!

```mermaid
flowchart LR
    AGENT["Any Agent (Antigravity / Voice / CLI / MCP)"]
    FILES["Plain Git Files on Disk<br/>doc.model.json · doc.layout.json · doc.nudges.json"]
    CORE["@loopboard/core (Tiny Immutable Kernel)<br/>Schema · Patch · Diff · Bitemporal · Observer · Cartridge Registry"]
    VIEW["@loopboard/web + HTML Export<br/>(React Flow + elkjs + Pluggable Cartridge Skins)"]
    PACKS["Detachable Cartridges (Zero cross-imports!)<br/>generic · waste-sortyard · cybernetics-2nd · (+ future VSM, BondGraph, Oscillators, Geo)"]

    AGENT <-->|"CLI / MCP patch · validate · read_nudges · render"| CORE
    CORE <--> FILES
    CORE <--> VIEW
    VIEW -->|"Edit · Drag (pin) · Comment · Nudge"| FILES
    PACKS -.->|"snap in / unplug"| CORE
```

---

## User Review Required

> [!IMPORTANT]
> **Minimalist scope guard:** This plan builds ONLY **Phase 1 (the Atomic Core Loop + 2 proof cartridges + single-file HTML export + CLI/MCP/`SKILL.md`)**. Heavy future cartridges (`pack-beer-vsm`, `pack-bond-graph`, `pack-em-fields`, `pack-oscillators`, `pack-bitemporal-geo`, `pack-linkml-schema`) are intentionally deferred — *we prove the IKEA slot works first by cleanly attaching and detaching our 2 starter cartridges plus a smoke-test `pack-hello`!*

> [!NOTE]
> **Plain Git Files (No Database):** Every workspace is a folder of 3 readable, deterministic JSON files:
> - `<name>.model.json` — semantic truth (nodes, ports, edges, groups, observer frame, `valid_time`/`recorded_time`, domain meta)
> - `<name>.layout.json` — positions, `pinned: boolean` flags, viewport (disposable & re-generable via `elkjs`)
> - `<name>.nudges.json` — ID-anchored comments, drag-nudges, and human review status (`open` / `addressed` / `rejected`)

> [!WARNING]
> **No code has been written yet.** Please review and approve this plan (and answer the open questions below) before any files are created in `/home/antigravity`.

---

## Open Questions

> [!IMPORTANT]
> **Q1. Repo / Package Name:** Is **`loopboard`** (at `/home/antigravity/loopboard`) a good working name, or do you prefer another name (e.g., `loom`, `workbench`, `sortyard-lab`, `lensboard`)?

> [!IMPORTANT]
> **Q2. First 2 Proof Cartridges:** I propose starting with:
> 1. **`pack-waste-sortyard`** (custom SVG silhouettes, dry palette, **quarantined blue waterways**, mass-balance validator, Eupicto-style fraction badges)
> 2. **`pack-cybernetics-2nd`** (cross-cutting **Observer Frame** badge/enclosure, boundary-cut note, `v1`/`v2` stance tag — proves one cartridge can decorate *another*!)
>
> Would you like to swap either of those for a tiny **`pack-oscillators`** (live Kuramoto preview) or keep those two first?

> [!NOTE]
> **Q3. GitHub Repository:** After scaffolding and verifying locally in `/home/antigravity/loopboard`, should we leave it purely local until you're ready, or do you plan to attach/connect GitHub later so Antigravity can sync directly to your private repo?

> [!NOTE]
> **Q4. Static Standalone HTML Renderer:** Should `loopboard render <doc> --out preview.html` emit a **read+comment+nudge self-contained HTML file** (so you can literally *tap nodes, add comments/nudges, and copy the Nudge JSON back into Antigravity on your phone* even without a running server)? **Recommended: YES** — it makes mobile voice/chat + visual loop work instantly with zero hosting!

---

## Proposed Changes

Clean **npm workspaces** TypeScript monorepo at `/home/antigravity/loopboard` (zero build-system bloat: Node 22 + TypeScript + Vite + Vitest + Zod + `@xyflow/react` + `elkjs` + `@modelcontextprotocol/sdk`).

```text
/home/antigravity/loopboard/
├── package.json
├── tsconfig.base.json
├── packages/
│   ├── core/          # @loopboard/core — Kernel IR, Patch Ops, Diff, Nudges, Cartridge Contract, Canonical Serializer
│   ├── layout/        # @loopboard/layout — elkjs auto-layout + manual pin-lock reconciliation
│   ├── cli-mcp/       # @loopboard/cli-mcp — CLI commands + stdio/HTTP MCP server + standalone HTML bundler
│   └── web/           # @loopboard/web — Vite + React Flow interactive canvas + visual diff + nudge tray
├── cartridges/
│   ├── generic/       # Always-on fallback cartridge (plain boxes, edges, notes)
│   ├── waste-sortyard/# Detachable SORTYARD cartridge + mass-balance validator + waterway rule
│   └── cybernetics-2nd/# Detachable cross-cutting 2nd-order observer/boundary lens
├── examples/
│   └── ward04/        # Sample doc (.model.json + .layout.json + .nudges.json)
└── skills/
    └── loopboard/
        └── SKILL.md   # Portable agent skill (works in Antigravity, Claude Code, Cursor, etc.)
```

---

### Component 1 — `@loopboard/core` (The Tiny Immutable Kernel)

Defines the **4 universal primitives**, atomic patch ops, deterministic JSON serialization, semantic diffing, ID-anchored nudge queue, and the **5-slot Cartridge Contract**. Zero React, zero DOM, zero cartridge imports.

#### [NEW] [package.json](file:///home/antigravity/loopboard/packages/core/package.json)
#### [NEW] [schema.ts](file:///home/antigravity/loopboard/packages/core/src/schema.ts)
Core `Zod` schemas producing runtime validators, TypeScript types, and exportable JSON Schema:

```ts
export const TemporalRangeSchema = z.object({
  validFrom: z.string().optional(),     // ISO date/time when true in reality
  validTo: z.string().optional(),
  recordedAt: z.string(),               // ISO timestamp when recorded/patched
});

export const ObserverFrameSchema = z.object({
  observerId: z.string(),               // e.g. "human:self" | "agent:antigravity"
  versionTag: z.string().optional(),    // e.g. "v2"
  lens: z.string().optional(),          // e.g. "as_is_observed"
  boundaryNote: z.string().optional(),  // explicit 2nd-order distinction/cut
});

export const KernelNodeSchema = z.object({
  id: z.string().min(1),
  kind: z.string(),                     // namespaced e.g. "sortyard:yard_stock" | "generic:box"
  label: z.string(),
  parentId: z.string().optional(),      // recursive nesting (VSM, sub-processes, groups!)
  ports: z.array(z.object({ id: z.string(), side: z.enum(["l","r","t","b"]).optional(), role: z.string().optional() })).default([]),
  meta: z.record(z.unknown()).default({}),
  time: TemporalRangeSchema.optional(),
  observer: ObserverFrameSchema.optional(),
  confidence: z.enum(["observed", "surveyed", "estimated", "unknown"]).optional(),
  evidence: z.array(z.object({ label: z.string(), ref: z.string() })).default([]),
});

export const KernelEdgeSchema = z.object({
  id: z.string().min(1),
  from: z.string(),
  fromPort: z.string().optional(),
  to: z.string(),
  toPort: z.string().optional(),
  kind: z.string().default("generic:flow"),
  label: z.string().optional(),
  value: z.number().optional(),
  unit: z.string().optional(),
  meta: z.record(z.unknown()).default({}),
  confidence: z.enum(["observed", "surveyed", "estimated", "unknown"]).optional(),
  observer: ObserverFrameSchema.optional(),
});

export const NudgeSchema = z.object({
  id: z.string(),
  targetType: z.enum(["node", "edge", "doc"]),
  targetId: z.string(),
  action: z.enum(["comment", "move_nudge", "edit_request", "question", "approve", "reject"]),
  text: z.string(),
  author: z.string(),
  createdAt: z.string(),
  status: z.enum(["open", "addressed", "dismissed"]).default("open"),
  hintPos: z.object({ x: z.number(), y: z.number() }).optional(),
});
```

#### [NEW] [cartridge.ts](file:///home/antigravity/loopboard/packages/core/src/cartridge.ts)
Defines `LoopboardCartridge` (the 5-slot IKEA contract: `schemas`, `validate`, `renderers` [optional], `runtime` [optional], `mcpTools` [optional]) + `createRegistry()` that **always falls back to `generic`** when a requested cartridge is detached or absent.

#### [NEW] [patch.ts](file:///home/antigravity/loopboard/packages/core/src/patch.ts)
Atomic, reversible patch operations (never blind full-file rewrites!):
- `add_node`, `update_node`, `remove_node`
- `add_edge`, `update_edge`, `remove_edge`
- `set_meta`, `add_nudge`, `resolve_nudge`
- `applyBatch(doc, ops, observer)` → validates via `Zod`, bumps `recordedAt`, returns `{ nextDoc, inverseOps, diff }` (atomic single undo step, borrowing Inkboard's best MCP idea!).

#### [NEW] [diff.ts](file:///home/antigravity/loopboard/packages/core/src/diff.ts)
Semantic diffing (`added`, `modified`, `removed` nodes/edges with field-level deltas) powering the **Visual PR Overlay** on the canvas.

#### [NEW] [serialize.ts](file:///home/antigravity/loopboard/packages/core/src/serialize.ts)
Canonical sorted-key JSON serializer + **`JSON Canvas` (`.canvas`, MIT)** exporter so every diagram also opens in Obsidian or diffs cleanly in Git.

#### [NEW] [core.test.ts](file:///home/antigravity/loopboard/packages/core/src/core.test.ts)
Vitest suite covering schema validation, atomic batch apply + inverse undo, semantic diffing, detached-cartridge fallback, and deterministic serialization / `.canvas` export.

---

### Component 2 — `@loopboard/layout` (Hybrid `elkjs` + Manual Pin Locks)

Separates geometry completely from semantic truth so dragging a node **never** corrupts `model.json` and auto-layout **never** overwrites pinned nodes.

#### [NEW] [layout.ts](file:///home/antigravity/loopboard/packages/layout/src/layout.ts)
- Converts `KernelDoc` → `ElkGraph` (`layered`, left-to-right, compound parent groups, ports).
- Honors `layout.nodes[id].pinned === true` — preserves user X/Y coordinates while placing newly added unpinned nodes cleanly.
- Exports `applyPin(layout, id, x, y)` and `unpinAll(layout)`.

#### [NEW] [layout.test.ts](file:///home/antigravity/loopboard/packages/layout/src/layout.test.ts)
Verifies deterministic layout output and confirms pinned nodes retain exact coordinates when new nodes are inserted.

---

### Component 3 — Detachable Cartridges (`cartridges/*`)

Zero cross-cartridge imports — every cartridge imports **only** `@loopboard/core`!

#### [NEW] [cartridges/generic](file:///home/antigravity/loopboard/cartridges/generic)
Minimal always-on fallback renderer, inspector, and validator so **any** document renders cleanly even if all domain cartridges are deleted.

#### [NEW] [cartridges/waste-sortyard](file:///home/antigravity/loopboard/cartridges/waste-sortyard)
- `nodeSchema` / `edgeSchema` for `origin`, `junction`, `yard_stock`, `processor`, `return_loop`, `land_sink`, `boundary_leak` (with `compartment: "waterway" | "air" | "soil"`), `custody`, `fraction`, `evidence`.
- **Mass-balance validator** (`sortyard:mass_balance`) emitting warnings (never hard crashes!) when `sum(in) != sum(out) + stock_change`.
- **Waterway Quarantine validator** (`sortyard:waterway_blue_check`) ensuring water compartment flags stay strictly on real water leakage.
- **SORTYARD SVG/HTML theme tokens** + node shapes + confidence stroke dashes + ISOTYPE bale pips.
- Namespaced MCP tool: `sortyard_check_balance`.

#### [NEW] [cartridges/cybernetics-2nd](file:///home/antigravity/loopboard/cartridges/cybernetics-2nd)
- Cross-cutting **Observer Frame** overlay (draws subtle dashed distinction boundary enclosing the active doc, displaying `observerId`, `versionTag`, `lens`, `boundaryNote`, and count of `open` nudges!).
- **Observer-completeness validator** flagging nodes/flows missing `observer` or `confidence` provenance.
- Namespaced MCP tool: `cyber_set_frame`.

---

### Component 4 — `@loopboard/web` (Versatile Canvas + Nudge Loop + Static Export)

Single Vite + React + TypeScript + Tailwind app built on **`@xyflow/react` (MIT)** with **graceful cartridge loading**.

#### [NEW] [src/App.tsx](file:///home/antigravity/loopboard/packages/web/src/App.tsx)
- **Top Bar:** Document title, Skin/Lens switcher (`SORTYARD` / `Neutral` / `Raw JSON`), **Observer Frame toggle** (from `cybernetics-2nd`), **Visual PR Diff toggle** (when a `base` doc is loaded), **Cartridge Manager drawer** (toggle cartridges on/off live to prove IKEA detachability!).
- **Canvas:** `@xyflow/react` with drag-to-move (auto-sets `pinned: true` in `layout.json`), node/edge click selection, **box-select → "Copy Agent Ref"**, and Visual PR coloring (`+added` green, `~changed` amber, `-removed` dashed red).
- **Right Drawer:** Node/Edge Inspector + **ID-Anchored Comment / Nudge Composer** + **Open Nudges Queue** with 1-click **"Copy Nudge Bundle for Agent"** button (and optional save-to-file via File System Access API or download).
- **Mobile / Narrow Responsive Layout:** Clean tabbed Inspector + Nudge tray so phone review stays crisp and usable without desktop drag friction!

---

### Component 5 — `@loopboard/cli-mcp` + Portable `SKILL.md`

Turns the exact same core into an **agent-native CLI & MCP server** + zero-server HTML snapshot generator.

#### [NEW] [src/cli.ts](file:///home/antigravity/loopboard/packages/cli-mcp/src/cli.ts)
Commands:
- `loopboard init <dir>` — creates a clean starter `.model.json` / `.layout.json` / `.nudges.json`
- `loopboard validate <file>` — runs kernel + active cartridge validators (shows warnings/errors)
- `loopboard patch <file> --ops <ops.json|->` — applies atomic batch ops with provenance
- `loopboard layout <file>` — runs `elkjs` respecting pinned nodes
- `loopboard diff <base> <next>` — prints semantic diff JSON or summary
- `loopboard nudges <file>` — lists open human comments/nudges for the agent
- `loopboard export <file> --format json-canvas|html` — exports Obsidian `.canvas` OR **self-contained interactive HTML snapshot** (click nodes, leave comments/nudges, copy JSON back into chat!)

#### [NEW] [src/mcp.ts](file:///home/antigravity/loopboard/packages/cli-mcp/src/mcp.ts)
Stdio MCP server exposing:
- `lb_read_doc`, `lb_validate`, `lb_patch_batch`, `lb_get_nudges`, `lb_resolve_nudge`, `lb_diff`, `lb_export_canvas`, `lb_list_cartridges`, plus **auto-mounted cartridge tools** (`sortyard_check_balance`, `cyber_set_frame`).

#### [NEW] [skills/loopboard/SKILL.md](file:///home/antigravity/loopboard/skills/loopboard/SKILL.md)
Teaches **any** agent (Antigravity, Claude Code, Cursor, Codex) the exact 4-step loop: *read doc + open nudges → propose atomic patch → validate & layout → render updated interactive HTML preview*.

---

### Component 6 — Example Workspace (`examples/ward04`)

#### [NEW] [ward04.model.json](file:///home/antigravity/loopboard/examples/ward04/ward04.model.json)
Realistic Sri Lanka–inspired Ward 04 sample (households, cross-boundary informal doorstep buyers, transfer yard with stock delta, compost bay, scrap baler, dump, open burn, **real drainage canal leakage**).
#### [NEW] [ward04.nudges.json](file:///home/antigravity/loopboard/examples/ward04/ward04.nudges.json)
Sample open nudges demonstrating the exact human → agent steering loop!

---

## Verification Plan

### Automated Tests
1. Install dependencies & type-check across all workspaces:
   ```bash
   npm install
   npm run typecheck
   ```
2. Run unit tests (`core` schema/patch/undo/diff/detachable-fallback/JSON-Canvas export + `layout` `elkjs` pin-lock preservation + `waste-sortyard` mass-balance & waterway checks):
   ```bash
   npm test
   ```
3. Build static web app + CLI/MCP bundle:
   ```bash
   npm run build
   ```
4. End-to-end CLI smoke test on `examples/ward04`:
   ```bash
   node packages/cli-mcp/dist/cli.js validate examples/ward04/ward04.model.json
   node packages/cli-mcp/dist/cli.js layout examples/ward04/ward04.model.json
   node packages/cli-mcp/dist/cli.js export examples/ward04/ward04.model.json --format json-canvas --out /tmp/ward04.canvas
   node packages/cli-mcp/dist/cli.js export examples/ward04/ward04.model.json --format html --out /tmp/ward04.html
   ```

### Manual Verification
1. Open the built `@loopboard/web` app (and `/tmp/ward04.html` standalone export) in the browser subagent to verify:
   - `SORTYARD` skin renders cleanly with **blue strictly quarantined to the East Drainage Canal**.
   - **IKEA detachability test:** Toggle `waste-sortyard` and `cybernetics-2nd` **OFF** inside the Cartridge Manager → confirm the exact same `ward04` doc falls back gracefully to `generic` with **zero errors/crashes**, then toggle back ON.
   - **Loop test:** Select a node, add a comment/nudge, drag a node (marks `pinned`), click **"Copy Nudge Bundle"** → apply via CLI `patch` → re-open diff view to confirm **Visual PR highlights** appear properly.
   - Verify clean **responsive layout** at narrow/mobile width (~390px) and both light/dark themes.
2. Create a `walkthrough.md` summarizing built files, test outputs, and screenshots of the live loop.
