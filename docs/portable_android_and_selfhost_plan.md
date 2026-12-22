# Portable Android & Personal Self-Hosting Plan

> **Series Context:** Final operational layer for [ikea_modular_cybernetic_workbench.md](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/39fb6945-18c0-4705-b52b-ff48edf5a925/ikea_modular_cybernetic_workbench.md) — keeping **one codebase** reachable from your **Android phone**, your **laptop**, and your **AI agents**, with **$0 SaaS cost** and **no commercialization**.

---

## 1. Yes — The Exact Same Codebase Runs Everywhere

Because our core (`@workbench/core` + `React Flow` + `elkjs` + cartridges + `DuckDB-Wasm`) is **100% client-side TypeScript/Web**, Android portability and personal remote access are **deployment modes**, *not* a second rewrite.

```mermaid
flowchart LR
    PHONE["Android Phone<br/>(Installable PWA or Capacitor APK)<br/>Field capture · Review · Visual PR approve"]
    LAPTOP["Laptop / Home Box<br/>(Full Authoring Canvas + Local Git Repo)"]
    SYNC["Sync Fabric<br/>(Option A: GitHub Repo<br/>Option B: Tailscale $0 Mesh + Hocuspocus)"]
    AGENT["AI Agents<br/>(CLI / MCP over Streamable HTTP or GitHub)"]

    PHONE <-->|"Offline IndexedDB / Yjs"| SYNC
    LAPTOP <--> SYNC
    AGENT <-->|"Typed patch ops · selection refs"| SYNC
```

---

## 2. The 4 Delivery Paths Compared *(Personal Use Only)*

| Path | How It Works | Cost *(2026)* | Android UX | Agent Access | When to Pick |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Offline-First PWA** *(`vite-plugin-pwa`, MIT)* | Static site + Service Worker + IndexedDB. Tap **Add to Home Screen** in Chrome on Android. | **$0** *(GitHub Pages / Cloudflare Pages)* | Standalone full-screen icon, works offline on bus/field! | Via GitHub repo sync (or local export/import) | **START HERE.** Zero APK builds, zero Play Store, instant updates. |
| **2. PWA + Private GitHub Repo as Sync Bus** | Same static PWA stores your `*.model.json` / `*.layout.json` files directly via GitHub API (fine-grained PAT kept locally on phone). | **$0** | Every field edit = clean Git commit! | **Best for remote chats / agents** with GitHub access — pull, validate, push Visual PR branch! | **Best zero-server setup** (no laptop needs to stay powered on!). |
| **3. Private Sync Hub + [Tailscale](https://tailscale.com/pricing)** | Run tiny local server (Node/Hocuspocus + SQLite/Git folder + token-protected `/mcp`) on your laptop, Pi, or mini-PC. Join phone + laptop to your private WireGuard mesh. | **$0** *(Tailscale Personal: up to 6 users, **unlimited user devices**, 50 tagged resources)* | **True pocket Antigravity feel!** Live sync over 4G/5G/Wi-Fi with **zero public port forwarding**. | Direct live HTTP **MCP** endpoint from local or tunneled agents! | **Upgrade to this** once you want live realtime sync + direct private MCP calls. |
| **4. Native Android APK via [Capacitor](https://capacitorjs.com/)** *(MIT)* | Wraps the **exact same bundled Vite build** into a sideloadable `.apk` *(no Play Store needed)*. | **$0** | Adds real **Android Share Sheet** *(WhatsApp/photo/link → new node!)*, camera, native GPS, biometrics, local files. | Same sync fabric (GitHub or Tailscale) | **Only when you want** Share Sheet, native GPS logging, or offline camera field capture. |

*(Optional: If you ever want a 100% self-hosted control plane instead of Tailscale's hosted coordinator, **[Headscale](https://www.vpnsmith.com/en/blog/is-tailscale-free)** is the open-source replacement compatible with official Tailscale Android/desktop apps.)*

---

## 3. Crucial Design Rule: Split *Phone Ergonomics* From *Desktop Ergonomics*

Do **not** cram a 50-node port-graph wiring IDE onto a 6-inch screen and call it "mobile-friendly." Give Android **first-class pocket modes** over the exact same data:

| Task | **Desktop (Wide Screen)** | **Android Phone (Pocket Mode)** |
| :--- | :--- | :--- |
| **Heavy wiring / layout / Bond Graphs / VSM recursion** | Primary authoring canvas (`React Flow` + `elkjs`) | Read + pinch-zoom + tap node to inspect |
| **Field capture** *(waste audits, photos, canal spots, GPS)* | Import/review later | **Quick-Capture Card** → auto-tags `valid_time`, `recorded_time`, GPS, photo & `observer_id`! |
| **Agent steering ("like Antigravity on mobile")** | Full IDE + CLI + live MCP side-by-side | **Prompt + Selection Ref + Visual PR Approve/Reject** buttons! |
| **Bitemporal Geo / Kuramoto / EM preview** | Full multi-panel workbench | Clean touch scrubber (`valid_time` × `recorded_time`) + play/pause sliders |
| **Offline resilience** | Git on disk | **IndexedDB queue** → auto-commits/syncs once signal returns |

---

## 4. Calling It From Remote Agent Conversations (Like This One)

There are two clean ways an AI agent (local *or* remote!) can work with your personal workbench:

1. **Git-Native Bridge *(Simplest, Zero Exposed Servers)*:**
   - Your workbench files live in one **private GitHub repo** (`my-cybernetic-workbench/`).
   - Remote agent sessions clone/read your `.model.json` / `.canvas` / LinkML files, run validators/simulations, commit **proposed changes on a branch**, and render self-contained HTML previews (just like our [sortyard_design_system_specimen.html](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/39fb6945-18c0-4705-b52b-ff48edf5a925/sortyard_design_system_specimen.html)).
   - Your Android PWA fetches that branch and shows the **Visual PR diff overlay** for 1-tap Approve/Reject!
2. **Live Private MCP Bridge *(Fastest Realtime Loop)*:**
   - Add a **Streamable HTTP `/mcp` route** (authenticated with a single bearer secret) to your lightweight sync hub.
   - Desktop agents hit it directly over `localhost` or **Tailscale**; any tool-calling client gets instant access to all active cartridge tools (`sortyard_*`, `vsm_*`, `bg_*`, `geo_*`, `kuramoto_*`).

---

## 5. Recommended 3-Step Personal Rollout

1. **Day 1 (Free Static PWA):** Build the `React Flow` + `elkjs` + Cartridge Loader Vite app with **`vite-plugin-pwa`** (MIT). Deploy free as a static site → install on Android Chrome in 10 seconds.
2. **Week 2 (GitHub Sync + Pocket Mode):** Add a **Phone Quick-Capture + Visual PR Review** view + optional private GitHub PAT sync (zero servers to keep running!).
3. **Whenever Wanted (Tailscale or Capacitor):**
   - Want live phone ↔ laptop ↔ local MCP magic? Install **Tailscale** (`$0`) on both devices + run the tiny sync hub.
   - Want Android Share Sheet / background GPS / offline camera? Run `npx cap add android` (**Capacitor**, MIT) and sideload the APK — **still the exact same codebase!**

---

## 6. Simplification Update: Voice/Antigravity-First & Zero-Friction Continuity

> **Core Realization:** Typing or speaking inside an agent chat (like **Antigravity** on phone or desktop) is already smoother than dragging boxes on a 6-inch screen. When moving between devices, **you shouldn't have to babysit Tailscale, APKs, or home servers** — just stay logged into your account and keep working.

### The Minimalist "Drop Complexity" Stack

| Layer | Keep This (Simple & Account-Anchored) | Drop Until Truly Needed |
| :--- | :--- | :--- |
| **Primary Interface** | **Antigravity chat (keyboard or voice)** — say what changed, inspect live HTML/canvas artifacts right in chat! | Custom mobile drag-and-drop canvas editor, native APK |
| **Single Source of Truth** | **One Private GitHub Repo** (`*.model.json`, `*.layout.json`, `*.canvas`, `cartridges/`) tied to your account | Tailscale mesh, always-on home mini-PC, cloud DB |
| **Agent Portability** | **Thin CLI + MCP Server + `SKILL.md`** — works identically in Antigravity, Claude Code, Cursor, Zed, or Codex | Custom multi-agent orchestration frameworks |
| **Visual Inspection** | **Self-contained interactive HTML artifact** rendered per snapshot (openable on phone *or* desktop immediately) | Complex real-time CRDT multiplayer server |

### Untangling the Protocols: **MCP vs. ACP vs. A2A** *(Dec 2026)*

These three do **not** compete — they sit on different seams:

| Protocol | Seam | Do We Need It? |
| :--- | :--- | :--- |
| **MCP** *(Model Context Protocol)* | **Agent ↔ Tools & Data** (`read`, `validate`, `patch`, `render`) — Linux Foundation standard (`2026-07-28`) | **YES — Core.** One thin MCP server (+ CLI) exposes your workbench & cartridge tools to *any* compatible agent. |
| **ACP** *(Agent Client Protocol, Zed + JetBrains)* | **Editor/IDE ↔ Coding Agent** (sessions, prompts, **visual diffs**, approval gates) | **Optional later.** Only relevant if you embed/drive agents inside an ACP-supporting IDE like Zed or JetBrains. *(Note: IBM's older Agent Communication Protocol merged into A2A in Aug 2025.)* |
| **A2A** *(Agent2Agent)* | **Independent Agent ↔ Agent** delegation | **Skip for now.** Overkill for a single-user personal workbench. |

### Exact "Move & Continue" Workflow
1. **At your desk (keyboard or canvas):** Edit directly or tell Antigravity to patch a model; open the rich interactive canvas artifact to inspect visually.
2. **Walk away (phone, typing or voice):** Speak the update in Antigravity → agent reads your repo/files, runs cartridge validators, applies a clean typed patch, saves the updated interactive preview, and commits back cleanly.
3. **Switch agents or devices:** Log into your account anywhere — **repo + `SKILL.md` + MCP/CLI** means every tool, model, and cartridge works immediately without fragile local glue.

---

## Verified References

- **vite-plugin-pwa (MIT):** [Official Docs](https://vite-pwa-org.netlify.app/guide/)
- **Capacitor by Ionic (MIT):** [Capacitor Official](https://capacitorjs.com/) · [React Setup](https://capacitorjs.com/solution/react)
- **Tailscale Personal Plan ($0, unlimited user devices, April 2026 pricing):** [Tailscale Pricing](https://tailscale.com/pricing) · [Tailscale Free Plan Details & Headscale](https://www.vpnsmith.com/en/blog/is-tailscale-free)
- **MCP vs. ACP vs. A2A (Dec 2026):** [Context Studios — ACP vs. MCP](https://www.contextstudios.ai/blog/acp-vs-mcp-agent-client-protocol-vs-model-context-protocol) · [CircleCI — ACP vs. MCP](https://circleci.com/blog/acp-vs-mcp-whats-the-difference-for-agentic-coding/) · [Agent Client Protocol Official](https://agentclientprotocol.com/get-started/introduction)
