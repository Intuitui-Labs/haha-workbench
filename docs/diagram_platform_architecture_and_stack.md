# Generalized Diagramming & Modeling Platform: Architecture, OSS Audit & TypeScript vs. Python

> **Companion to:** [waste_modeling_standards_and_design_language.md](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/39fb6945-18c0-4705-b52b-ff48edf5a925/waste_modeling_standards_and_design_language.md) & [sortyard_design_system_specimen.html](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/39fb6945-18c0-4705-b52b-ff48edf5a925/sortyard_design_system_specimen.html)

---

## Step Back — What Are We *Actually* Doing? (Intent Check)

Before picking a single library or writing a single line of platform code, step back and name the real trap: **it is dangerously easy to accidentally spend 6–12 months building a worse Miro + Figma + Camunda clone** when your actual goal is *mapping lots of real-world systems clearly, collaboratively, and honestly.*

### The True Intent
You are **not** trying to build a generic blank-box drawing app. You are trying to build a **Living System-Model Workbench** with three defining properties:

1. **The Diagram Is *Not* the File — The Canonical Model Is.** Every node, flow, stock, actor, evidence link, and standard code lives in structured data. Canvases are just *interactive windows* into that truth.
2. **Standards Are Interchange Adapters, Not Visual Prisons.** BPMN 2.0, ÖNORM S 2096 (MFA), WFD, OCEL 2.0, C4, or your own custom domain pack all plug into the same core — while the UI dressing (like **SORTYARD**) makes it lovable and legible.
3. **Collaborative Trust Without Re-Drawing Everything.** People need to drag, annotate, comment, question numbers, switch views, and share *either* the raw data *or* the clean visual story without breaking layout or losing history.

### Which Archetype Fits Best?

| Archetype | What You Actually Need | Best Move |
| :--- | :--- | :--- |
| **A. Fast Mapper** | Draw lots of diagrams occasionally, share links, add comments. | **Don't build.** Use OSS SaaS (`Excalidraw`, `draw.io`, `LikeC4`, or `Mermaid`). |
| **B. Domain Modeling Studio *(Sweet Spot)*** | Map many real-world waste/civic/ops systems using a **canonical model + custom skins (SORTYARD) + comments + evidence + clean exports**. | **Build thin on permissive MIT SDKs** (`React Flow` + `elkjs` + `Yjs`/`Hocuspocus`). |
| **C. Universal Multi-Notation IDE** | Full formal BPMN execution + SysML + custom DSL + plugin marketplace for external developers. | Only attempt after Archetype B proves real adoption (`Eclipse GLSP` / heavy engine territory). |

> **Key Reality Check:** Build for **Archetype B**. Keep a thin, clean domain-agnostic graph core with **domain packs** (starting with Waste/`SORTYARD`, later adding BPMN, Water/Drainage, Supply Chain, etc. as separate packs).

---

## Part 1 — The Complete 12-Layer Architecture ("And What Else?")

You already named **canvas**, **standards/systems**, **online editability/commentability/movability**, **formatting**, and **sharing**. Here are the **critical missing layers** that turn a fragile prototype into a real, durable tool:

```mermaid
flowchart TB
    subgraph L_SHARE["Distribution & Trust"]
        L11["11. Permissions, Public Links & Static Embeds"]
        L12["12. Offline-First Field Mode, i18n & AI Ops"]
    end
    subgraph L_UX["Interactive Experience"]
        L7["7. Canvas & Direct Manipulation (Pan/Zoom/Ports/Undo)"]
        L8["8. Pluggable Skins / UI Dressing (SORTYARD · Neutral · Print)"]
        L9["9. Multi-View Lenses & Progressive Zoom (As-Is / To-Be / Formal-Only)"]
        L10["10. Collaboration, Anchored Comments & Review Sign-Off"]
    end
    subgraph L_LAYOUT["Geometry & Formatting"]
        L6["6. Hybrid Layout Engine + Manual Pin Reconciliation"]
    end
    subgraph L_DATA["Semantic Truth & Evidence"]
        L1["1. Canonical Graph IR + Pluggable Domain Packs"]
        L2["2. Schema, Unit & Mass-Balance Validation"]
        L3["3. Import / Export Adapters (BPMN · OCEL · WFD · JSON-LD · SVG/PDF)"]
        L4["4. Evidence & Field Context (Photos · CSVs · GPS · Citations)"]
        L5["5. Versioning, Diffs, Branches & Audit Trail"]
    end

    L1 --> L2 --> L6 --> L7
    L1 --> L3
    L4 --> L1
    L5 --> L1
    L8 --> L7
    L9 --> L7
    L10 --> L7
    L7 --> L11
    L12 --> L1
```

### Every Layer Explained (Especially the "What Else?")

| # | Layer | What It Does | Why Skipping It Hurts Later |
| :--- | :--- | :--- | :--- |
| **1** | **Canonical Graph IR + Domain Packs** | Domain-agnostic nodes/edges/groups/ports/attributes + swappable packs (`waste-ir`, `bpmn-lite`, `waterways`, `c4`). | Hard-coding "waste" fields into the core forces a rewrite the moment you draw a second domain. |
| **2** | **Validation & Rules Engine** | Structural validity, unit conversions (`kg` ↔ `tonnes/month`), **mass-balance checks** ($\sum \text{in} = \sum \text{out} + \Delta\text{stock}$), required `confidence` tags. | Without validation, diagrams drift into pretty pictures with contradictory math. |
| **3** | **Import / Export Adapters** | Lossless JSON/YAML/CSV, BPMN 2.0 XML, OCEL 2.0, WFD spreadsheets, GeoJSON/KML (for real canal/ward links), plus crisp **SVG, PDF, PNG, and self-contained HTML**. | Lock-in kills adoption with municipalities, researchers, and partner teams. |
| **4** | **Evidence & Field Attachments *(Often Missed!)*** | Pin photos, weighbridge tickets, interview notes, PDF citations, and GPS coords directly to a node or flow edge. | In reality-first work, *"Why does this arrow say 11 t?"* MUST be one click away. |
| **5** | **Versioning, Diffs & Scenarios *(Often Missed!)*** | Snapshot history, **As-Is vs. To-Be branch comparison**, semantic diffs (*"Informal share changed 42t → 55t"*), full audit log. | Without semantic diffs, updating a city map overwrites last year's baseline forever. |
| **6** | **Hybrid Layout + Pin Reconciliation *(The Hard Problem!)*** | Auto-layout (`elkjs`) for initial & regenerated views **PLUS per-node "pinned" manual overrides** stored separately in Diagram Interchange (DI). | *Classic failure:* auto-layout wipes out 20 minutes of human nudging whenever someone adds 1 node! |
| **7** | **Canvas & Direct Manipulation** | Pan/zoom, multi-select, drag, port-to-port wiring, edge waypoints, keyboard shortcuts, undo/redo stack, virtualization for large maps. | Poor canvas physics makes editors miserable to use, even with great data underneath. |
| **8** | **Pluggable Skins / UI Dressing** | Swap visual themes (`SORTYARD`, Neutral Engineering, High-Contrast B&W Print, Dark Ops) purely via renderers + CSS/JSON design tokens. | Keeps presentation taste completely independent from underlying truth. |
| **9** | **Multi-View Lenses & Drill-Down *(Often Missed!)*** | One model, many filtered views: C4-style zoom (Ward → Station → Process), *Formal-only vs. Reality*, *Fraction filter* (Plastics only), *Time slider*. | Big real-world systems turn into unreadable spaghetti without progressive disclosure! |
| **10** | **Collaboration, Comments & Review** | Distinguish **(a) realtime multiplayer editing** from **(b) async pinned comment threads, `@mentions`, resolve states, and review sign-off**. | Many teams only need *async comments & edits* first — adding heavy realtime cursors too early triples complexity. |
| **11** | **Permissions, Sharing & Embeds** | Role levels (Owner / Editor / Commenter / Viewer), passwordless read-only share links, `iframe` embeds, static zero-server HTML export. | Sharing a poster in a WhatsApp group or council slide deck should take 1 click. |
| **12** | **Offline-First, i18n & Incremental AI Ops *(Often Missed!)*** | Local IndexedDB persistence for patchy field connectivity; RTL/local-script label support (e.g., Sinhala/Tamil/multilingual); AI assistant outputting **patch ops** (`add_node`, `update_flow`), never regenerating whole diagrams blindly. | Essential for real community workshops, low-connectivity fieldwork, and reliable AI editing. |

> **Critical Insight on "Comments & Editability":** Treat **anchored comments** (attached to a `node_id` or `edge_id`, *NOT* fragile raw X/Y canvas pixels!) as non-negotiable. If a node moves or auto-relayout runs, pixel-anchored comments drift into nowhere; **ID-anchored comments follow the truth**.

---

## Part 2 — Verified OSS Audit: SaaS vs. Embeddable SDKs vs. DIY Dependencies

*(Licenses and status verified as of late 2026 — watch the red-flag traps!)*

### Category A — Freely Usable OSS SaaS & Self-Hosted Apps *(Zero/Low Code)*

| Tool | License | Self-Host? | Live Collab & Comments? | Best Fit | Trade-off / Catch |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **[Excalidraw](https://github.com/excalidraw/excalidraw)** | **MIT** | Yes (free, no watermark) | Live rooms (separate room server); no structured comment threads | Rapid workshops, sketching, playful hand-drawn style | Unstructured drawing — **no semantic model**, no mass balance, no standards export. |
| **[draw.io](https://www.drawio.com/)** *(diagrams.net)* | **Apache-2.0** editor *(GPL-3.0 Docker)* | Yes | **No** live multiplayer when self-hosted | Detailed BPMN/technical shapes & offline files | Great drawing tool, weak semantic separation & no live co-editing. |
| **[LikeC4](https://likec4.dev/)** | **MIT** | Yes (static build!) | Git/PR comments; interactive viewer | **Model-once → multi-view drill-down** + built-in **MCP server** + exports to draw.io/Mermaid/D2/DOT/JSON/React | DSL-first (requires text editing; not drag-to-edit canvas for non-coders). |
| **[Structurizr](https://docs.structurizr.com/server)** | Open source (on-prem server) | Yes (Docker) | Workspace viewing & publishing | C4 multi-view discipline from one DSL model | Focused on software architecture; limited custom visual dressing. |
| **[D2](https://github.com/d2lang/d2)** | **MPL-2.0** | Yes (CLI / WASM) | No (static/playground) | Crisp text-to-diagram generation & custom themes | Flagship **`TALA`** layout engine is commercial/separate token (free ELK/dagre included). |
| **[Mermaid](https://mermaid.js.org/)** | **MIT** | Yes (in-browser) | Embeds in GitHub/Notion/Markdown | Quick inline docs diagrams (`@mermaid-js/layout-elk`) | Hard to customize into rich playful design systems; weak interactive editing. |
| **[Penpot](https://penpot.app/)** | Open source | Yes | Yes (Figma-style multiplayer + comments!) | **Designing** the reusable `SORTYARD` icon/token/poster kit! | Design tool, **not** a data-driven graph/flow engine. |
| **[AFFiNE](https://github.com/toeverything/AFFiNE)** | **Split License ⚠️** | Partial CE | Yes (docs + edgeless whiteboard) | Notion + Miro style hybrid workspace | **License caution:** frontend MIT, CE backend MPL-2.0, EE proprietary features; check exact release before commercial self-hosting. |

### Category B — Embeddable Canvas & Diagramming SDKs *(Build Your Own Studio)*

| SDK / Library | License | Custom Skins (SORTYARD)? | Model vs. View Separation | Strengths | Gotchas / Watch-Outs |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **[React Flow (`@xyflow/react`)](https://reactflow.dev/)** | **MIT** ✅ | **10/10** (full HTML/SVG/React/Tailwind custom nodes & edges!) | Good (controlled graph state; bring your own semantic IR) | Best DX & ecosystem, v12 SSR support, virtualization, easy comments/overlays, huge community | Deeper graph logic (ports, routing, undo/redo, persistence) you wire yourself (MIT examples help; Pro tier sells extra examples/support). |
| **[AntV X6](https://github.com/antvis/x6)** | **MIT** ✅ | **9/10** (SVG + HTML rendering) | Strong built-in graph/cell model | Built-in ports, DAG/lineage helpers, snaplines, history, stencil, export plugins | Smaller English-language community than React Flow. |
| **[JointJS (`@joint/react`)](https://neoteric.eu/blog/jointjs-vs-react-flow-comparison/)** | **MPL-2.0** *(file-level copyleft)* | **8/10** | **9/10** (genuine independent cell/delta model layer!) | Strongest free diagramming intelligence (ports, routing, geometry, incremental deltas) | Polished editor chrome/advanced widgets live in paid **`JointJS+`**. |
| **[Cytoscape.js](https://github.com/cytoscape/cytoscape.js)** | **MIT** ✅ | **6/10** (canvas-heavy; less flexible rich UI cards) | Strong graph-theory model | Incredible for huge networks (10k+ nodes), compound nodes, built-in `cytoscape.js-elk` | Feels analytical rather than playful/tactile civic card UI. |
| **[Excalidraw (`@excalidraw/excalidraw`)](https://github.com/excalidraw/excalidraw)** | **MIT** ✅ | **7/10** (sketchy style) | Scene JSON of shapes (not typed semantic graph) | Drop-in freehand whiteboard component, zero watermark/key | Collab backend is **not** in the npm package (BYO); harder for structured typed nodes/ports. |
| **[`bpmn-js` / `diagram-js`](https://bpmn.io/blog/)** | Custom **`bpmn.io` License ⚠️** | Moderate (extendable renderers) | Excellent BPMN 2.0 XML + DI | Gold standard if strict **OMG BPMN 2.0 XML** round-trip is mandatory | **Must keep visible `bpmn.io` watermark** — forbidden to remove or hide without commercial license. |
| **[`tldraw` SDK 4.0+](https://www.pkgpulse.com/guides/excalidraw-vs-tldraw-vs-miro-sdk-collaborative-2026)** | **Source-Available ⚠️** | 10/10 | Strong `Editor` + `ShapeUtil` API | Best raw infinite-canvas polish | **NO longer free commercial OSS** since Sept 2025 (v4.0): production requires a license key (hobby key = non-commercial + watermark; commercial = paid). |
| **[Eclipse GLSP / Sprotty](https://www.researchgate.net/publication/383868003_KIELER_A_Text-First_Framework_for_Automatic_Diagramming_of_Complex_Systems)** | EPL-2.0 | Moderate | Client/server Language Server Protocol | Built for formal DSLs / IDE-grade modeling | Steep setup complexity; heavy for a fast web-first studio. |

### Category C — Core Infrastructure Dependencies *(The Glue)*

| Concern | Recommended OSS Library | License | Role in Stack |
| :--- | :--- | :--- | :--- |
| **Auto-Layout** | **[ELK / `elkjs`](https://arxiv.org/html/2311.00533v1)** | **EPL-2.0** *(weak copyleft; avoid LGPL `libavoid` unless needed)* | Layered flow layout, compound groups, explicit ports, stable node order. |
| **Realtime Sync / Offline CRDT** | **[Yjs](https://github.com/yjs/yjs)** + **[Hocuspocus v4](https://github.com/ueberdosis/hocuspocus)** | **MIT** ✅ | Conflict-free maps (`Y.Map` for nodes/edges/comments), offline IndexedDB sync, cursors, auth hooks, WebSockets (runs on Node/Bun/Deno/Cloudflare). |
| **Local-First Alt CRDT** | **[Automerge](https://github.com/nmndwivedi/awesome-whiteboard)** | **MIT** ✅ | Strong option if heavy Git-like offline branching matters most. |
| **Schema Validation (TS)** | **`Zod`** *(JSON Schema export)* | MIT | Runtime validation + auto-generated TypeScript types + publishable JSON Schema from one definition. |
| **Export (Vector / Print)** | Native SVG DOM + headless Playwright/Chromium (for PDF/PNG) | Apache-2.0 | Pixel-faithful vector export with custom web fonts & print CSS. |
| **Process Mining (Python, Optional)** | **`pm4py`** *(OCEL 2.0 support)* | **AGPL-3.0 ⚠️** | Great for internal research / separate sidecar; **do NOT embed directly** in a closed-source SaaS without legal review! |

> **2026 License Red-Flag Summary (Read Before Picking!):**
> 1. **`tldraw 4.0+`** → Requires a production license key; *not* free MIT OSS for commercial apps.
> 2. **`bpmn-js` / `diagram-js`** → Forbids removing the visible `bpmn.io` watermark.
> 3. **`AFFiNE`** → Split MIT/MPL-2.0/EE licensing on server & enterprise features.
> 4. **`pm4py`** → **AGPL-3.0** network copyleft if served unmodified/modified to external users.
> 5. **`D2 TALA`** → Separate commercial token (use D2's bundled ELK/dagre if staying 100% OSS).

---

## Part 3 — TypeScript vs. Python: Which Is Better?

### Head-to-Head Matrix

| Concern | TypeScript (Full-Stack) | Python (Backend/Core) | Winner |
| :--- | :--- | :--- | :--- |
| **Interactive Web Canvas** (`React Flow`, `AntV X6`, `JointJS`, `Excalidraw`) | **Native.** All world-class editable canvases live in JS/TS. | Cannot run natively in browser (Streamlit/Dash wrappers are clunky for direct dragging/wiring). | **TypeScript (by a mile)** |
| **Auto-Layout (`elkjs`)** | Runs client-side in browser & Web Worker with zero round-trip latency! | Must shell out to Java/Node/Graphviz server-side. | **TypeScript** |
| **Realtime Multiplayer & Offline CRDT (`Yjs` + `Hocuspocus`)** | Native first-class ecosystem (`y-indexeddb`, `y-protocols`, `Hocuspocus v4`). | `pycrdt` exists via Rust bindings, but frontend still needs TS/JS anyway. | **TypeScript** |
| **Single Shared Schema & Type Safety** | One `Zod` schema validates **client drag, server save, AI patches, AND exports JSON Schema**. | Requires duplicating models (Pydantic ↔ TS) via OpenAPI/code-gen. | **TypeScript** |
| **Async Comments, Permissions, Webhooks** | Seamless with React/Next.js/Hono/Postgres. | Equally easy with FastAPI, but adds a second runtime. | **Tie** |
| **Static Site / Zero-Server Sharing** | Compiles directly to static HTML/SVG/JSON (host free on GitHub Pages / Cloudflare / S3). | Requires a running backend server for interactive apps. | **TypeScript** |
| **MFA Math, Uncertainty Reconciliation & Optimization (`STAN`-style)** | Possible (`mathjs`), weaker ecosystem. | **Unmatched:** `numpy`, `scipy` (weighted least-squares reconciliation!), `pandas`. | **Python** |
| **OCEL 2.0 / Process Mining / ETL / GeoJSON** | Basic libraries only. | **Unmatched:** `pm4py` (AGPL-3.0), `networkx`, `geopandas`, `shapely`, `duckdb`. | **Python** |
| **AI / Data Pipelines / Field-Survey Ingestion** | Strong SDKs (Vercel AI SDK, LangGraph JS, MCP TS SDK). | Strongest research/NLP/OCR/table-extraction ecosystem. | **Slight edge Python** |
| **Solo Developer Operational Cost** | **1 language, 1 repo, 1 deploy** (very fast iteration!). | 2 languages + API glue if paired with a real web canvas. | **TypeScript** |

### Clear Verdict

- **For the Core Platform → TypeScript wins decisively.** Every single layer users *touch* — canvas, dragging, ports, `elkjs` auto-layout, `SORTYARD` rendering, `Yjs` offline/realtime sync, comments, SVG/PDF export — is browser-native TypeScript. Starting in TS eliminates split-brain serialization bugs and lets you deploy free static viewers + lightweight sync servers.
- **When to Add Python → Only as an Optional Analytics Sidecar** (isolated REST/CLI worker). Add Python *only* when you genuinely hit:
  1. **STAN-style mathematical data reconciliation & error propagation** (`scipy.optimize`),
  2. **OCEL 2.0 process discovery** from raw truck/weighbridge logs (`pm4py` — mind AGPL-3.0!), or
  3. **Heavy Excel/PDF/GIS ingestion** (e.g., parsing municipal WFD workbooks & spatial canal shapefiles via `pandas`/`geopandas`).

Because **Layer 1 (`WasteFlow IR`) is plain JSON Schema**, Python can read and write the *exact same files* effortlessly whenever you need it — no tight coupling required!

---

## Part 4 — Recommended Pragmatic Stack (100% Free & Permissive OSS)

```text
┌────────────────────────────────────────────────────────────────────────┐
│  RECOMMENDED CORE  (Single TypeScript Monorepo — MIT / EPL-2.0 only)   │
├────────────────────────────────────────────────────────────────────────┤
│  Canonical Schema   : WasteFlow IR (Zod → JSON Schema + TS types)      │
│  Canvas & Editing   : React Flow (@xyflow/react, MIT)                  │
│  Alternative Core   : AntV X6 (MIT) or JointJS (@joint/react, MPL-2.0) │
│  Auto-Layout        : elkjs (EPL-2.0, Web Worker) + manual pin locks   │
│  UI Dressing        : SORTYARD Design Tokens + Eupicto SVG tiles       │
│  Offline + Collab   : Yjs (MIT) + IndexedDB + Hocuspocus v4 (MIT)      │
│  Comments           : ID-anchored threads in Y.Map / Postgres JSONB    │
│  Storage            : Postgres (or SQLite/JSON files for static mode)  │
│  Static Share Export: Self-contained SVG / PDF / HTML + raw JSON/CSV   │
└───────────────────────────────┬────────────────────────────────────────┘
                                │ (Optional later — JSON Schema contract!)
┌───────────────────────────────▼────────────────────────────────────────┐
│  OPTIONAL PYTHON ANALYTICS WORKER  (Add only when data gets heavy)     │
│  • FastAPI + Pydantic (reads/writes WasteFlow IR JSON)                 │
│  • scipy / numpy (STAN-style mass-balance reconciliation & uncertainty)│
│  • pandas / geopandas (WFD Excel import, GIS canal/ward overlays)      │
│  • pm4py (optional isolated OCEL 2.0 mining — check AGPL-3.0 policy!)  │
└────────────────────────────────────────────────────────────────────────┘
```

### Why This Stack Beats Heavy All-in-One Alternatives
1. **Zero license bombs:** Every core piece is MIT or weak-copyleft EPL-2.0 — free forever for personal, civic, academic, *or* commercial use, with **zero forced watermarks**.
2. **Design freedom:** React Flow renders real HTML/SVG/Tailwind nodes, so **SORTYARD** (stamps, Eupicto tiles, ISOTYPE bale pips, quarantined blue waterways) works effortlessly with crisp web typography.
3. **Graceful offline fieldwork:** `Yjs` + IndexedDB means a field mapper can edit a ward diagram on a tablet with spotty connectivity and merge cleanly later — no lost work.
4. **Standards-safe:** Keep a thin **Domain Pack** folder (`packs/waste-sortyard`, `packs/bpmn-lite`, `packs/waterways`) so the platform itself stays cleanly reusable for *any* system diagram.

---

## Part 5 — Phased Build Strategy (Avoid Over-Building!)

| Phase | Ship This (Lean Scope) | Deliberately Defer | Outcome |
| :--- | :--- | :--- | :--- |
| **Phase 0 — Prove the Model** *(1–2 weeks)* | Finalize `WasteFlow IR v0.1` JSON Schema (`Zod`) + map **3 real systems** in JSON; render via `elkjs` + static `SORTYARD` SVG/HTML exporter (like our specimen). | Auth, live multiplayer, database, mobile editor. | Validates reality-first schema & `SORTYARD` clarity with real stakeholders immediately. |
| **Phase 1 — Editable Single-User Studio** *(3–4 weeks)* | `React Flow` editor with `SORTYARD` + `Neutral` skin toggle, drag/wire/edit Inspector, **manual pin locks** over `elkjs`, undo/redo, evidence links, local save + **export raw JSON / SVG / PNG / read-only HTML**. | Realtime cursors, complex RBAC. | You can draw & publish unlimited living diagrams with zero server costs. |
| **Phase 2 — Async Collaboration & Sharing** *(3–4 weeks)* | Add auth, Postgres storage, **ID-anchored comment threads**, **As-Is vs. To-Be snapshots**, semantic diff view, public share links (`iframe` embed). | Heavy live multiplayer *unless* teams actively co-edit simultaneously. | Full stakeholder review loop without rebuilding Miro. |
| **Phase 3 — Live Multiplayer & Python Sidecar** *(As needed)* | Turn on `Hocuspocus v4` + `Yjs` live sync/offline; plug in Python sidecar for WFD Excel import, `scipy` mass-balance reconciliation, or `OCEL 2.0` log discovery. | — | Scales smoothly into a full collaborative civic/research platform. |

---

## Verified References

- **React Flow (`@xyflow/react`, MIT):** [React Flow](https://reactflow.dev/) · [JointJS vs. React Flow Comparison (2026)](https://neoteric.eu/blog/jointjs-vs-react-flow-comparison/)
- **AntV X6 (MIT):** [GitHub — antvis/X6](https://github.com/antvis/x6)
- **Cytoscape.js (MIT):** [GitHub — cytoscape/cytoscape.js](https://github.com/cytoscape/cytoscape.js/)
- **Excalidraw (MIT) vs. `tldraw` SDK 4.0+ License Shift:** [PkgPulse 2026 Guide](https://www.pkgpulse.com/guides/excalidraw-vs-tldraw-vs-miro-sdk-collaborative-2026) · [Meetrix 2026 Whiteboard Review](https://meetrix.io/blogs/open-source-whiteboard-tools/)
- **`bpmn-js` Watermark Constraint:** [JointJS — BPMN Modeling vs. Execution](https://www.jointjs.com/blog/bpmn-modeling-vs-execution) · [bpmn.io Blog](https://bpmn.io/blog/)
- **LikeC4 (MIT), Structurizr, D2 (MPL-2.0), Mermaid (MIT):** [LikeC4](https://likec4.dev/) · [Repowise IcePanel Alternatives](https://repowise.dev/blog/comparisons/icepanel-alternatives) · [GitHub — d2lang/d2](https://github.com/d2lang/d2) · [Mermaid](https://mermaid.js.org/)
- **Open-Source Miro/Design Alternatives & AFFiNE License Audit:** [Onethread OSS Miro Alternatives (2026)](https://www.onethreadapp.com/blog/open-source-miro-alternatives/) · [AFFiNE Pricing & Component Licenses](https://affine.pro/pricing) · [OpenTechHub AFFiNE Risk Assessment](https://www.opentechhub.io/affine/) · [Penpot](https://penpot.app/)
- **ELK / `elkjs` (EPL-2.0):** [The Eclipse Layout Kernel (arXiv)](https://arxiv.org/html/2311.00533v1)
- **Yjs & Hocuspocus v4 (MIT):** [GitHub — yjs/yjs](https://github.com/yjs/yjs) · [GitHub — ueberdosis/hocuspocus](https://github.com/ueberdosis/hocuspocus) · [React Flow + Yjs Guide (Synergy Codes)](https://www.synergycodes.com/webbook/real-time-collaboration-for-multiple-users-in-react-flow-projects-with-yjs)
- **Python `pm4py` AGPL-3.0 Verification:** [IBM AgenticHarvest Contributing Guide (notes pm4py AGPL-3.0)](https://github.com/IBM/agenticharvest/blob/main/CONTRIBUTING.md)
