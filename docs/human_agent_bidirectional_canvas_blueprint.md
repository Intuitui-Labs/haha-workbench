# The Personal Human ↔ Agent Bidirectional Canvas Blueprint

> **Series Context:** Final synthesis tying together [waste_modeling_standards_and_design_language.md](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/39fb6945-18c0-4705-b52b-ff48edf5a925/waste_modeling_standards_and_design_language.md), [diagram_platform_architecture_and_stack.md](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/39fb6945-18c0-4705-b52b-ff48edf5a925/diagram_platform_architecture_and_stack.md), and [commercial_tools_global_vs_sri_lanka.md](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/39fb6945-18c0-4705-b52b-ff48edf5a925/commercial_tools_global_vs_sri_lanka.md).

---

## 1. You Just Named the Real Problem (and 2026 Validated It)

Most tools force an ugly trade-off:
- **Deterministic code / schemas (`LinkML`, YAML, JSON, CLI)** → **Agents love it; humans suffer reading walls of text.**
- **Visual whiteboards (`Figma`, `Miro`)** → **Humans love it; agents either cannot read/write it reliably or only produce throwaway pictures.**

What you are actually designing is a **Human ↔ Agent Bidirectional Surface**:
- **You** look at a clean, interactive, versatile canvas (waste maps, LinkML data models, system flows, SOPs, anything), drag nodes, circle things, inspect properties, and approve changes.
- **Agents** read, validate, query, and patch the **exact same deterministic files** via **CLI + MCP**.

**Proof you're right on the money:** In **March 2026**, Figma launched **`use_figma` MCP + Code Connect** specifically to stop being a one-way drawing app and let AI agents *read and write directly to live canvas models using real design-system components and tokens* ([goremy.ai](https://goremy.ai/blog/articles/ai-agents-that-write-code-from-diagrams-explained) · [Figma MCP Docs](https://developers.figma.com/docs/figma-mcp-server/)). You are building the **open, personal, domain-general, zero-lock-in version of that exact pattern** — without being trapped inside Figma's paid seats or UI-only world.

---

## 2. Do Existing GitHub OSS / Agentic Canvases Give Us This? (Honest 2026 Audit)

When you drop commercialization (no SaaS resale), more tools become usable for **personal/internal** use — yet **none of them give you the full "deterministic schema (LinkML-grade) + versatile human canvas + CLI/MCP + pluggable skins (`SORTYARD`)" out of the box.**

### A. Infinite Canvas, Whiteboard & Architecture Tools (+ Agent MCPs)

| Project | License *(2026)* | Personal / npm-Friendly? | Agent CLI / MCP? | Why It's Close — and Where It Falls Short |
| :--- | :--- | :--- | :--- | :--- |
| **[JSON Canvas](https://dev.to/benriemer/json-canvas-how-to-build-interoperable-infinite-canvas-apps-with-an-open-format-1187)** *(`.canvas` spec by Obsidian)* | **MIT** ✅ | **YES — best open file spec** | Multiple community MCP servers + `obsidian-skills` | **Borrow this format as an export/interop target!** Clean, git-diffable JSON for nodes/edges/groups. *Shortfall:* generic boxes/text only — no typed domain schemas, mass balance, or custom node skins natively. |
| **[Excalidraw](https://github.com/excalidraw/excalidraw)** + **[`mcp_excalidraw`](https://github.com/yctimlin/mcp_excalidraw)** | **MIT** ✅ | **YES** (zero key, zero watermark) | Yes (live MCP + CLI + Claude Skill!) | Closest ready-made live AI whiteboard today. *Shortfall:* raw drawing primitives (rects/arrows/lines), **not** a typed deterministic schema editor like LinkML or WasteFlow IR. |
| **[`tldraw` + Agent Starter Kit](https://tldraw.dev/starter-kits/agent)** | Source-available *(key required in prod)* | Free **Hobby Key** for non-commercial only (keeps watermark!) | Built-in Agent Starter Kit! | Incredible canvas feel & persistent agent loop. *Shortfall:* watermark + discretionary license key makes clean MIT npm republishing awkward. |
| **[Drawnix](https://github.com/plait-board/drawnix)** *(Plait framework)* | **MIT** ✅ | **YES** (static single container, no DB!) | No native MCP yet | Combines mind maps + flowcharts + Mermaid/Markdown import + freehand. *Shortfall:* single-user browser storage; no typed schema/validation layer. |
| **[LikeC4](https://likec4.dev/)** | **MIT** ✅ | **YES** (static web build!) | **Built-in `likec4 mcp`!** | Best **model-once → multi-view drill-down** + exports draw.io/Mermaid/D2/DOT/JSON/React. *Shortfall:* text-DSL-first (not drag-to-author canvas). |
| **[Penpot](https://penpot.app/)** | Open source | Self-hostable | Community Penpot MCP | Great for **UI/icon/token design** (like Figma), *not* typed graph/flow/LinkML modeling. |

### B. Agentic Workflow Canvases (`n8n` & Alternatives)

| Project | License *(2026)* | Personal Use OK? | Why It's NOT Your Core Canvas |
| :--- | :--- | :--- | :--- |
| **[n8n](https://octomind.run/blog/open-source-ai-agents)** | **Sustainable Use License** *(fair-code, NOT OSI OSS)* | **YES** for personal/internal/non-commercial | Built tightly around **runtime API triggers & executions** (great UX inspiration, terrible base to repurpose for LinkML schemas or waste MFA). |
| **[Langflow](https://medium.com/@ezinneanne/top-7-open-source-automation-tools-for-workflow-automation-f5f1eec67492)** | **MIT** ✅ | **YES** (Python + deploys flows as MCP!) | Purpose-built for LLM/LangChain pipelines — heavy Python backend baggage for a lightweight general canvas. |
| **[Node-RED](https://www.sim.ai/library/n8n-alternatives)** | **Apache-2.0** ✅ | **YES** (stores flows as JSON!) | Best proof that simple **JSON-backed browser node editors** last 13+ years — dated visual aesthetic, IoT execution semantics. |
| **[Activepieces](https://heym.run/blog/best-n8n-alternatives-2026)** | **MIT** *(core outside `/ee`)* | **YES** | SaaS trigger-action automation UI, not a freeform/domain-modeling canvas. |
| **`Flowise`** | **ARCHIVED / EOL (Aug 2026)** ⚠️ | **NO — AVOID** | Repo frozen & archived Aug 2026 with unpatched advisories. |

### Why Nothing Directly Fits Your Exact Need
There is a clear **white space** right between these ecosystems:
- **LinkML / JSON Schema** → ultra-deterministic, agent-friendly, **zero visual human joy**.
- **Excalidraw / Drawnix / JSON Canvas** → great visual freedom, **weak semantic schema rigor**.
- **n8n / Node-RED / Langflow** → typed nodes + JSON, **trapped inside runtime automation assumptions**.
- **Your Opportunity:** A **tiny, MIT, schema-agnostic Bidirectional Canvas (`npm` + CLI + MCP + static web prototype)** where *any* typed schema pack (`LinkML`, `WasteFlow IR`, `BPMN-lite`, `system-arch`) plugs right in!

---

## 3. Why Stripping Commercialization Makes Building It *Much* Easier

You noticed the exact cheat code: **85% of the pain in building "Figma/Miro" is commercial SaaS infrastructure — NOT the canvas itself!**

| Commercial SaaS Bloat (**Delete All of This!**) | Tiny Personal / OSS Core (**Keep Only This!**) |
| :--- | :--- |
| Billing, seats, metered credits, license keys | Plain local files in Git (`*.model.json`, `*.layout.json`) |
| Multi-tenant auth, SSO/SAML, SCIM, RBAC, SOC2 | Zero login (local mode) or static read-only share URL |
| 1,000-user distributed OT/WebSocket scaling | Single `localhost` file watcher + optional WebSocket push |
| Enterprise audit databases & cloud storage | **Git commits & diffs** already do this for free! |
| Backward compat for 10M legacy enterprise boards | Clean versioned JSON Schema (`v0.1`) + tiny migrations |

What remains is genuinely buildable as a **clean, hackable, weekend-to-two-week personal project** published as an **MIT GitHub repo + `npm` package** (`npx your-canvas`).

---

## 4. The Clean Architecture: Local-First Bidirectional Canvas

```mermaid
flowchart LR
    A["AI Agent<br/>(Claude / Codex / Gemini / Local)"] <-->|"CLI + MCP<br/>read · query · validate · patch"| B["Core Engine (TS / Zod)<br/>Deterministic Files on Disk"]
    B --- F1["model.json / .yaml<br/>(Semantic Truth / LinkML-friendly)"]
    B --- F2["layout.json / .canvas<br/>(X/Y, Pins, Groups, Zoom)"]
    B --- F3["skin.tokens.css/json<br/>(SORTYARD · Neutral · Custom)"]
    B <-->|"Live WS / File Watcher<br/>(Local mode)"| C["Web Canvas App<br/>(React Flow + elkjs)"]
    D["Human<br/>(You / Collaborators)"] <-->|"Drag · Edit · Select · Approve Diff"| C
    C -->|"Same static build<br/>$0 hosting"| E["Public Prototype Website<br/>(GitHub Pages / Cloudflare Pages)"]
```

### The 4-File Contract (So It Works With *Anything*)

1. **`model.json` (or LinkML-compatible YAML)** — Pure deterministic entities, relations, attributes, validation rules, confidence, evidence links. **Zero coordinates. Zero colors.**
2. **`layout.json` (or `.canvas` interop!)** — Node positions, pin-locks (`pinned: true`), group frames, viewport, edge waypoints. Regenerable via `elkjs` without touching `model.json`!
3. **`pack.json` (Domain Schema Pack)** — Plug in *any* vocabulary: `waste-sortyard`, `linkml-er`, `bpmn-lite`, `system-c4`, or `blank-notes`.
4. **`skin.json` / `.css` (UI Dressing)** — Maps semantic roles → shapes, strokes, colors, badges (like **SORTYARD**!).

### The Magical Human ↔ Agent Loop (Smooth Integration!)
1. **Agent → Human:** You say *"Map this LinkML schema"* or *"Add the informal scrap buyers to Ward 04."* Agent calls `canvas_patch` (MCP/CLI) → runs validation → updates `model.json` → **browser canvas animates the change immediately.**
2. **Human → Agent:** You drag 3 messy nodes where your brain expects them (sets `pinned: true` in `layout.json`), **click/box-select two nodes**, press **"Copy Agent Ref"**, and paste `[@n_transfer_yard, @n_canal_leak]` into chat: *"Split the plastic loss here based on the survey."* **No describing X/Y coordinates or pasting 300 lines of YAML!**
3. **Human Review ("Visual PR"):** Agent edits arrive in a **pending diff overlay** — added nodes glow green, modified flows highlight amber, deleted edges strike dashed red. You click **Accept / Reject** *visually*!

---

## 5. "What Else For Us?" — 5 High-Leverage Features Worth Having

Even in a minimal personal tool, these five tiny features unlock *10×* more power than raw Miro/Figma:

1. **Patch Ops Only (Never Blind Full-File Regenerations):** Both CLI and MCP expose granular commands: `add-node`, `connect`, `update-prop`, `delete`, `pin-layout`, `validate`, `diff`. That guarantees agents never silently wipe out your manual tweaks or notes.
2. **Visual Diff / "Accept-Reject" Overlay:** Like GitHub PR diffs, except **drawn directly on the canvas**. Turns human-in-the-loop review into a 5-second glance instead of reading a 200-line JSON diff.
3. **Deterministic Canonical Serialization:** Sort keys, normalize formatting, keep stable IDs — so **every canvas drag or agent edit makes a tiny, readable Git diff**.
4. **Selection-to-Prompt Bridge (`Copy Selection Context`):** Select nodes/edges visually → copies compact JSON/IDs + attached notes/errors straight to clipboard for any chat/agent.
5. **Multi-Format Export Without Lock-In:**
   - **`.canvas`** → open straight in Obsidian!
   - **`.json` / `.yaml` (LinkML-friendly)** → feed back to Python/data scripts!
   - **`.svg` / `.png` / standalone `.html`** → drop into docs, slides, WhatsApp, or websites!

---

## 6. Putting Up a Website as a Small Prototype? (Yes — Super Easy!)

Because the entire editor (`React Flow` + `elkjs` + `Zod` + CSS skins) runs **100% client-side in the browser**, you get **both modes from one single codebase** with **\$0 hosting**:

| Mode | How It Runs | Storage | Cost |
| :--- | :--- | :--- | :--- |
| **Local Studio (`npx` + MCP)** | `npx your-canvas open ./ward04.model.json` opens local browser + file watcher + MCP server for Claude/Cursor/Gemini | Real local files in your **Git repo** | **$0** |
| **Public Prototype Website** | Same `vite build` deployed to **GitHub Pages / Cloudflare Pages / Vercel** | Demo gallery + **drag-and-drop any `.json`/`.canvas` file** + browser `localStorage` + Chrome **File System Access API** (edit local files *even from the hosted site!*) + Share via compressed URL hash (`#data=...`) | **$0/month** |

That means **zero backend server to babysit**, instant public prototype link for friends/stakeholders, AND a real local power-tool for your own daily agent workflows!

---

## 7. Recommended Tiny First Prototype (`v0.1` — Zero Bloat)

If you want to actually build this instead of researching forever, keep `v0.1` ruthlessly small:

- **Stack (100% MIT / EPL-2.0):** `Vite` + `React` + `TypeScript` + `Tailwind` + **`@xyflow/react`** (MIT) + **`elkjs`** (EPL-2.0) + **`Zod`** (MIT) + **`Commander`** (CLI) + **`@modelcontextprotocol/sdk`** (MCP).
- **3 Shipped Domain Packs:**
  1. `generic-graph` (replaces quick Miro/diagram sketches)
  2. `waste-sortyard` (uses our exact **SORTYARD** skin + quarantined blue waterway rule!)
  3. `schema-linkml` (visualizes classes, slots, and relations straight from LinkML YAML!)
- **Repo shape (publishable straight to GitHub + `npm`):**
  ```text
  your-canvas/
  ├── packages/core/       # Zod IR + patch ops + diff + LinkML/JSON-Canvas adapters
  ├── packages/web/        # React Flow + elkjs + pluggable skins (builds static site!)
  ├── packages/cli-mcp/    # npx CLI + MCP server + local live file watcher
  └── packs/               # waste-sortyard · schema-linkml · generic-graph
  ```

---

## Verified References

- **JSON Canvas (MIT Open Spec by Obsidian):** [DEV Guide — Interoperable Infinite Canvas](https://dev.to/benriemer/json-canvas-how-to-build-interoperable-infinite-canvas-apps-with-an-open-format-1187) · [Obsidian Agent Skills & CLI (2026)](https://linkly.ai/blog/obsidian-mcp)
- **Figma Bidirectional MCP (`use_figma` + Code Connect, 2026):** [Figma MCP Developer Docs](https://developers.figma.com/docs/figma-mcp-server/) · [AI Agents Writing to Live Diagrams (Oct 2026)](https://goremy.ai/blog/articles/ai-agents-that-write-code-from-diagrams-explained)
- **Excalidraw MCP & `tldraw` Agent Starter Kit:** [GitHub — `yctimlin/mcp_excalidraw`](https://github.com/yctimlin/mcp_excalidraw) · [tldraw Agent Starter Kit](https://tldraw.dev/starter-kits/agent)
- **Drawnix (MIT) & LikeC4 (MIT + MCP):** [GitHub — `plait-board/drawnix`](https://github.com/plait-board/drawnix/blob/develop/README_en.md) · [LikeC4](https://likec4.dev/)
- **Workflow Canvases (n8n SUL, Langflow MIT, Node-RED Apache-2.0, Flowise EOL Aug 2026):** [Octomind — 34 OSS AI Agents Checked (Oct 2026)](https://octomind.run/blog/open-source-ai-agents) · [Sim — n8n Alternatives](https://www.sim.ai/library/n8n-alternatives) · [Langflow Overview](https://medium.com/@ezinneanne/top-7-open-source-automation-tools-for-workflow-automation-f5f1eec67492)
