# Local Antigravity Handoff Pack (`loopboard` / Cybernetic Workbench)

> **Why this file exists:** Remote Agent session `39fb6945-18c0-4705-b52b-ff48edf5a925` runs in an isolated cloud VM, so a local Antigravity instance returns `404 not_found` when querying `ConversationService` or local `brain/`. Drop **this file** (and optionally the other 10 artifacts via GitHub or manual download) into a new local thread to continue with **zero context loss**.

---

## Paste-Ready Bootstrap Prompt for Your Local Antigravity Thread

Copy everything inside the fenced block below as your **first message** in a new local Antigravity thread:

````markdown
I am continuing a design & architecture session from an isolated Remote Agent thread (`39fb6945-18c0-4705-b52b-ff48edf5a925`). All research and decisions are already settled — do NOT restart from scratch.

### What We Are Building (`loopboard` — working name)
A **lean, personal, non-commercial, IKEA-modular Human ↔ Agent Visual Loop** in TypeScript (MIT / EPL-2.0 only):
> Core loop: **Visualize what the agent codes quickly → I edit, drag (pin), comment & nudge → the agent works again → repeat.** Toolsets (cartridges) snap in and out cleanly without breaking the core.

### Core Decisions Already Settled
1. **Reality-First ("As-Is") Modeling:** Order/map what *actually happens* on the ground (informal actors, uncollected waste, holding stocks, unknown volumes, real leakage) rather than prescriptive "should-be" hierarchies.
2. **Retire "Cascade" Metaphor → Use `SORTYARD`:** Avoid waterway conflation. `SORTYARD` is a dry, tactile civic sorting-yard + transit-switchboard + stamp-card skin where **blues/waves are strictly quarantined to real physical waterways**. Borrow fraction modularity from **Nordic `Eupicto`**, unit counters from **ISOTYPE**, and topological clarity from **Harry Beck's transit grammar**.
3. **Projectional Dual-Layer Architecture (`H ⇄ S ⇄ M`):**
   - Plain Git files on disk (no DB, no auth, no billing, no Tailscale/APK complexity for v1):
     - `<name>.model.json` — semantic truth (nodes, ports, recursive `parentId`, edges, `time` [`validFrom`/`validTo`/`recordedAt`], `observer` frame, `confidence`, `evidence`)
     - `<name>.layout.json` — coordinates + `pinned: boolean` flags (re-generable via `elkjs` without wiping manual drags)
     - `<name>.nudges.json` — ID-anchored comments, move-nudges, edit requests (`open`/`addressed`/`dismissed`)
4. **Verified Stack (Dec 2026 License Audit):**
   - Core: TypeScript monorepo (`npm` workspaces, Node 22, Vite, React, Tailwind, Vitest)
   - Canvas: `@xyflow/react` (**MIT**) — *avoid* `tldraw` SDK 4.0+ (license key required in prod), `bpmn-js` (forced watermark), `Flowise` (archived Aug 2026), `pm4py` (AGPL-3.0), `AFFiNE` (split EE/MPL/MIT license), `D2 TALA` (paid token).
   - Layout: `elkjs` (**EPL-2.0**) with manual pin-lock preservation.
   - Schema / Validation: `Zod` (**MIT**) + deterministic canonical JSON serializer + `.canvas` (**JSON Canvas**, MIT) export.
   - Agent Bridge: Thin CLI + **MCP** server (`@modelcontextprotocol/sdk`) adopting **Inkboard's** best ideas (atomic batch undo, selection awareness, delta tracking) + portable `SKILL.md`.
   - Mobile / Continuity: Voice/keyboard in Antigravity + **self-contained interactive HTML snapshots** (`export --format html`) + private GitHub repo as the single account-anchored home. (`ACP` optional later; `A2A` skipped.)
5. **4 Universal Primitives (IKEA Microkernel):**
   Every future interest plugs into a **5-slot Cartridge Contract** (`schemas`, `validate`, `renderers`, `runtime`, `mcpTools`) with **zero cross-cartridge imports** and **graceful fallback to `generic`**:
   1. Attributed Recursive Port-Graph
   2. Reflexive Observer Frame (*Existential 2nd-Order Cybernetics v2* — observer/cut/stance inside the model!)
   3. Bitemporal + Dynamical Clock (`valid_time` × `recorded_time` × `dt`)
   4. Spatial / Field Substrate
6. **Verified Future Cartridges (deferred until core loop works):**
   - `pack-beer-vsm` (recursive S1–S5 + algedonic channels)
   - `pack-bond-graph` (half-arrow power bonds + causality + optional `BondGraphTools` Apache-2.0 / `BondGraphs.jl` MIT)
   - `pack-geom-derive` (`Mafs` MIT + `KaTeX` MIT)
   - `pack-em-fields` (Canvas/WebGL2 + `deck.gl` MIT)
   - `pack-oscillators` (live RK4 Kuramoto & Swarmalators)
   - `pack-bitemporal-geo` (`MapLibre GL JS` BSD-3-Clause + `deck.gl` MIT + `DuckDB-Wasm` MIT)
   - `pack-linkml-schema` (visual steering over deterministic LinkML YAML)
7. **Sri Lanka Context Noted:** Local realities include USD seat sensitivity, M365/Visio/Excel dominance, **Creately** (Colombo R&D roots), and the **MoE Feb 2024 National Plastic Waste Inventory MFA report** (`env.gov.lk`) flagging non-uniform LA record-keeping and **informal collectors crossing municipal boundaries**.

### First 2 Proof Cartridges Planned
- `cartridges/generic` (always-on fallback)
- `cartridges/waste-sortyard` (SORTYARD skin, mass-balance validator, waterway quarantine rule)
- `cartridges/cybernetics-2nd` (cross-cutting observer/boundary-cut/v1-v2 lens)

### Pending Decisions (Help Me Confirm & Start Building)
1. Working name: `loopboard` (or pick another)
2. First 2 proof cartridges: `waste-sortyard` + `cybernetics-2nd` (or swap one for `oscillators`)
3. Standalone HTML export: self-contained **read + comment + nudge** HTML (recommended)
4. Target local directory / GitHub repo

Please review any attached docs/artifacts from this session if present, then confirm these 4 choices and scaffold `v0.1` cleanly (monorepo: `packages/core`, `packages/layout`, `packages/cli-mcp`, `packages/web`, `cartridges/*`, `examples/ward04`, `skills/loopboard/SKILL.md`).
````

---

## Complete Artifact Bundle Checklist (11 Files in Remote Thread)

If you transfer the folder (via GitHub repo or manual export), these are all files from this session:

| # | Filename | Purpose |
| :--- | :--- | :--- |
| 1 | `waste_modeling_standards_and_design_language.md` | Cross-domain → waste standards funnel + `WasteFlow IR` + **SORTYARD** design system |
| 2 | `sortyard_design_system_specimen.html` | Live interactive 3-view specimen (SORTYARD / Neutral / Raw JSON + Formal-Only filter) |
| 3 | `diagram_platform_architecture_and_stack.md` | 12-layer architecture, 2026 OSS license audit, TypeScript vs. Python |
| 4 | `commercial_tools_global_vs_sri_lanka.md` | Global vs. Sri Lanka commercial tools, USPs, Creately & MoE Feb 2024 MFA context |
| 5 | `human_agent_bidirectional_canvas_blueprint.md` | Personal `npx`/MCP/static-site canvas blueprint + `JSON Canvas` / Figma MCP parallel |
| 6 | `grok_oss_canvas_eval_and_first_principles.md` | Saved Grok picks + Dec 2026 fact-check (`Quickdraw`, `Inkboard`) + first-principles seam |
| 7 | `ikea_modular_cybernetic_workbench.md` | 4 universal primitives + 9 detachable IKEA cartridges |
| 8 | `portable_android_and_selfhost_plan.md` | Android PWA / GitHub sync / Tailscale / Capacitor + Voice-first & MCP/ACP/A2A |
| 9 | `conversation_chronicle.md` | **Full verbatim turn-by-turn archive** of every prompt & evolution |
| 10 | `implementation_plan.md` | Detailed `loopboard` `/plan` (schemas, file tree, verification commands) |
| 11 | `local_handoff_pack.md` | This portable bootstrap prompt & transfer checklist |

---

## Quick Key Links Mentioned in Earlier Research
- Standards: [ÖNORM S 2096-1](https://www.austrian-standards.at/en/shop/onorm-s-2096-1-2005-01-01~p1453654) · [WFD](https://wfd.rwm.global/) · [SFD Manual](https://www.susana.org/_resources/documents/default/3-2357-7-1529046600.pdf) · [ISO 59014](https://www.wrforum.org/news/iso-59014-setting-a-new-standard-for-sustainability-and-traceability-in-secondary-materials/) · [Eupicto](https://www.eupicto.com/) · [SL MoE MFA 2024](https://www.env.gov.lk/web/images/pdf/divisions/PollutionControl/Publications/National_plastic_waste_inventory_for_Sri_Lanka_-_MFA_FEB_2024_Final_0509.pdf)
- OSS Tools: [React Flow](https://reactflow.dev/) · [ELK / `elkjs`](https://arxiv.org/html/2311.00533v1) · [JSON Canvas](https://dev.to/benriemer/json-canvas-how-to-build-interoperable-infinite-canvas-apps-with-an-open-format-1187) · [Quickdraw](https://github.com/quickdrawjs/quickdraw) · [Inkboard](https://glama.ai/mcp/servers/VictorLetirand/inkboard) · [LikeC4](https://likec4.dev/) · [Yjs](https://github.com/yjs/yjs) · [Hocuspocus](https://github.com/ueberdosis/hocuspocus)
- Domain Libs: [MapLibre](https://latlong.blog/archive/tools/) · [Mafs](https://github.com/stevenpetryk/mafs) · [KaTeX](https://github.com/KaTeX/KaTeX) · [BondGraphTools](https://github.com/BondGraphTools/BondGraphTools) · [BondGraphs.jl](https://academic.oup.com/bioinformatics/article/39/10/btad578/7277198)
- Protocols: [ACP](https://agentclientprotocol.com/get-started/introduction) · [ACP vs MCP](https://www.contextstudios.ai/blog/acp-vs-mcp-agent-client-protocol-vs-model-context-protocol)
