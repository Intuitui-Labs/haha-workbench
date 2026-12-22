# HAHA Workbench

**Human → Agent → Human → Agent**

[![License: MIT](https://img.shields.io/badge/License-MIT-035388.svg)](package.json)
[![Core: Zero Deps](https://img.shields.io/badge/Core%20%26%20Ports-0%20Runtime%20Deps-1f7a5c.svg)](src/core/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.1.2-3178c6.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.3.1-087ea4.svg)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.4.5-646cff.svg)](https://vite.dev/)
[![React Flow](https://img.shields.io/badge/React%20Flow-13.1.0-ff0072.svg)](https://reactflow.dev/)
[![ELK.js](https://img.shields.io/badge/ELK.js-0.12.2%20(EPL--2.0)-8a6300.svg)](https://github.com/kieler/elkjs)
[![Excalidraw](https://img.shields.io/badge/Excalidraw-0.18.1-6965db.svg)](https://github.com/excalidraw/excalidraw)
[![Mermaid](https://img.shields.io/badge/Mermaid-11.17.2%20(transitive)-ff3670.svg)](https://mermaid.js.org/)
[![MCP SDK](https://img.shields.io/badge/MCP%20Server-2.6.0%20(Apache--2.0)-0b5394.svg)](https://modelcontextprotocol.io/)
[![Zod](https://img.shields.io/badge/Zod-4.6.7-3e67b1.svg)](https://zod.dev/)
[![Vitest](https://img.shields.io/badge/Vitest-5.1.2-6e9f18.svg)](https://vitest.dev/)

The general, domain-free, deterministic, executable middle ground between human prompting and agent CLI — built as a **modular, hexagonal, tree-shakable TypeScript workbench** (`@intuitui-labs/haha-workbench`, 27 verified subpath exports).

> **Status:** `v0.1.0` active (`2026-12-22`). Cross-OS portable (`ubuntu-latest` + `windows-latest` CI), zero hardcoded machine paths, zero-dep hexagonal core, split shell UI, dynamic OSS inventory (`src/web/generated/ossInventory.json`), live 4-level Capability Atlas (`buildHahaCapabilityGraph`), `Search… (Ctrl+K)`, inline WYSIWYG `DocsPanel`, Visual PR Diff overlay, N×N DSM Matrix, live clickable csQCA cells, built-in local IDP scanner (`/api/haha/idp`), and actionable error hints.

---

## Quickstart

```bash
pnpm install
pnpm run oss:generate  # refresh src/web/generated/ossInventory.json (also runs on predev/prebuild)
pnpm run check-types   # strict TypeScript 7.1.2 check
pnpm run build         # lib + web build (dist/ & dist-web/)
pnpm test              # pretest lib build + Vitest + zero-dep purity gate (24/24)
pnpm run dev           # web shell + built-in /api/haha/idp middleware (set HAHA_REPO_ROOTS for extra scan roots)
pnpm run haha -- --help
pnpm run mcp           # stdio MCP server
```

---

## Layered Architecture & Live Capability Index

Generated directly from code via [`buildHahaCapabilityGraph()`](src/core/capabilityGraph.ts) (open **Ontology → HAHA Capability Atlas (Live 4-Level)** in the UI):

| Level | Layer | Contents |
| :--- | :--- | :--- |
| **L0** | **Core & Ports** *(0 runtime deps)* | `ArtifactEnvelope` (`Graph` / `Table` / `Field`), `ISchemaValidator` (Standard Schema v1), `IStoragePort`, `ILayoutPort`, `ICodecPort`, `IRuntimePort`, `applyPatchBatch` + `inverseOps`, `diffDocs`, `nudges` |
| **L1** | **Workbenches** *(5 header profiles)* | `Canvas`, `Math & Sets`, `Ontology`, `IDP (Platform)`, `Placid (SDLC)` |
| **L2** | **Modules** *(7 pluggable modules)* | `generic`, `cybernetics-frame`, `qca-sets`, `oscillators`, `ontology-dag`, `placid-sdlc`, `idp-portal` |
| **L3** | **Capabilities** | **Views:** `graph`, `draw`, `matrix/dsm`, `field`, `idp`, `json` · **Codecs:** `haha-json`, `json-canvas`, `mermaid`, `yaml-ontology`, `placid-import`, `table-json` · **Runtimes:** `qca-sets` (csQCA), `oscillators` (RK4 Kuramoto) · **MCP tools** |
| **Shell** | **UI & Agent Spine** | `TopBar` · `StageRouter` · `TrayPanel` · `MenuDrawer` · `SidePanelHost` · `Search… (Ctrl+K)` · inline WYSIWYG `DocsPanel` · `Global Settings` · `AuditPin` (`owner`/`agent`) · Local Repo Scanner (`/api/haha/idp`) · dynamic `OSS & Licenses` · `haha` CLI · `haha-mcp` · HTML snapshot export |

---

## Open-Source Stack & Licenses

Generated dynamically from `package.json`, installed `node_modules/**/package.json`, and `src/adapters/portal/vendor/` into [`src/web/generated/ossInventory.json`](src/web/generated/ossInventory.json) (browsable in-app under **Menu → OSS & Licenses**). Summary snapshot:

| Package | Version | License | Scope | Role |
| :--- | :--- | :--- | :--- | :--- |
| `react` / `react-dom` | `19.3.1` | `MIT` | Runtime | Web UI shell |
| `@xyflow/react` | `13.1.0` | `MIT` | Runtime | Interactive graph canvas |
| `elkjs` | `0.12.2` | `EPL-2.0 OR GPL-3.0-or-later` | Runtime | Hierarchical compound layout *(consumed under `EPL-2.0`)* |
| `@excalidraw/excalidraw` | `0.18.1` | `MIT` | Runtime | Lazy-loaded freehand `Draw` canvas |
| `@modelcontextprotocol/server` | `2.6.0` | `Apache-2.0` | Runtime | Stdio MCP server for agents |
| `zod` | `4.6.7` | `MIT` | Runtime | Validation adapter behind Standard Schema v1 port |
| `yaml` | `2.9.1` | `ISC` | Runtime | YAML / LinkML / Placid pack parsing |
| `mermaid` | `11.17.2` | `MIT` | Transitive | Bundled via Excalidraw *(alongside lightweight `MermaidCodec`)* |
| `@excalidraw/mermaid-to-excalidraw` | `2.2.2` | `MIT` | Transitive | Mermaid-to-Excalidraw conversion |
| `typescript` | `7.1.2` | `Apache-2.0` | Dev | Compiler & type declarations |
| `vite` / `@vitejs/plugin-react` | `8.4.5` / `6.4.0` | `MIT` | Dev | Bundler, dev server & `/api/haha/idp` plugin |
| `vitest` / `tsx` | `5.1.2` / `4.23.16` | `MIT` | Dev | Tests & purity gate |

---

## Document Index

### Active Architecture, Plan & Checklist
| File | Purpose |
| :--- | :--- |
| [docs/REMAINING_CHECKLIST.md](docs/REMAINING_CHECKLIST.md) | **Prioritized remaining-work checklist** (P1–P3 + rationale + intentional non-goals) |
| [docs/INTENT.md](docs/INTENT.md) | Ratified intent, Placid execution lessons, solo+exports scope, and Reference Atlas principle |
| [docs/atlas/README.md](docs/atlas/README.md) | **Reference Atlas (`Domain × Workbench × Level`):** `general` default, strength ladders, corporate/OSS formats & precautions |
| [docs/implementation_plan.md](docs/implementation_plan.md) | v0.1 hexagonal build spec |
| [docs/plans/README.md](docs/plans/README.md) | **Multi-plan roadmap (Plans 01–04):** viewport/collapse, composable workbenches, YAML ontology DAG, dashboard unification |
| [docs/ikea_modular_cybernetic_workbench.md](docs/ikea_modular_cybernetic_workbench.md) | Early universal primitives & detachable module notes |
| [docs/human_agent_bidirectional_canvas_blueprint.md](docs/human_agent_bidirectional_canvas_blueprint.md) | Bidirectional `H ⇄ S ⇄ M` loop & OSS canvas audit |
| [docs/grok_oss_canvas_eval_and_first_principles.md](docs/grok_oss_canvas_eval_and_first_principles.md) | OSS canvas verification & first-principles seam |
| [docs/diagram_platform_architecture_and_stack.md](docs/diagram_platform_architecture_and_stack.md) | Layered architecture, license audit, TS vs. Python |
| [docs/portable_android_and_selfhost_plan.md](docs/portable_android_and_selfhost_plan.md) | Portability, voice-first continuity & `MCP` / `ACP` / `A2A` |

### History & Archived Origin Seed
| Path | Purpose |
| :--- | :--- |
| [docs/history/conversation_chronicle.md](docs/history/conversation_chronicle.md) | Verbatim provenance archive of the original planning session (`39fb6945-18c0-4705-b52b-ff48edf5a925`) |
| [docs/archive/seed-origin/](docs/archive/seed-origin/) | Outdated seed-domain and remote-transfer files preserved strictly for reference (decoupled from HAHA Workbench) |
