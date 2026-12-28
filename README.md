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

The general, domain-free, deterministic, executable middle ground between human prompting and agent CLI — built as a **modular, hexagonal, tree-shakable TypeScript workbench** (`@intuitui-labs/haha-workbench`, 39 verified subpath exports).

> **Status:** `v0.1.0` active (`2026-12-23`). Cross-OS portable (`ubuntu-latest` + `windows-latest` CI), zero hardcoded machine paths, zero-dep hexagonal core, split shell UI, multi-arena CUE/SKOS/SHACL ontology (`84` Arena #1 tools · `36` Arena #2 modeling systems · `38` registered sources · `11` compiled JSON-LD graphs validated via dual-port `CUE` + `pySHACL/rdflib`), pluggable domain-free `VisualSkin` + animated `stock-flow` + bitemporal `timeline`, W3C `oa:Annotation` anchored pins/popovers, `AG-UI 1.0` bridge adapter seam, dynamic OSS inventory, `Search… (Ctrl+K)`, inline WYSIWYG `DocsPanel`, Visual PR Diff overlay, N×N DSM Matrix, live clickable csQCA cells, and built-in local IDP scanner (`/api/haha/idp`).

---

## Why the Name "HAHA" & How It Emerged

**HAHA = Human → Agent → Human → Agent** — named directly after the bidirectional turn-taking loop between human intent/judgment and agent precision/execution.

It grew out of four concrete frictions:
1. **Prompting alone** is expressive for humans, but fuzzy and unenforceable.
2. **Ontologies & CLIs alone** give exact rails for agents, but stay opaque and soulless for humans.
3. **Standard modeling boxes lack soul:** separating canonical IR (`Graph | Table | Field`) from **swappable, domain-free `VisualSkin`s** lets any domain attach meaningful icons, palettes, and bilingual labels without hardcoding a single domain inside the kernel (e.g., [examples/waste-design-demo/](examples/waste-design-demo/) plugs real illustrated actor icons alongside a rectilinear engineering blueprint skin over the exact same model).
4. **Static snapshots hide change:** adding **time/animation** (`stock-flow`), **bitemporal logs** (`world_changed` vs. `correction`), **anchored W3C `oa:Annotation` pins**, and **dual-port verification** (`CUE` ↔ `pySHACL`+`rdflib`, `ArchUnitTS` ↔ `dependency-cruiser`) turns the workbench into a **visual verification & steering simulator** for models.

### Structural Parallel: Mobile Visual Verification (Expo / Callstack) — a Homomorphism, Not an Isomorphism

There is a real structure-preserving **homomorphism** between mobile simulator loops (e.g., **Expo** / **Callstack** testing & preview stacks) and HAHA Workbench:

| Preserved Structure (Homomorphism) | Dropped Structure (Why NOT an Isomorphism) |
| :--- | :--- |
| **Spec → IR → Live visual surface → Annotate → Patch loop** | Mobile simulators verify pixel fidelity, OS APIs, gestures, and frame timing where the **UI is the product**; HAHA verifies epistemic honesty, constraints, conservation, and steering where the **model + receipts are the product**. |
| **Swappable theme/skin over shared state** | Mobile simulators execute real native/JS bundles on device runtimes; HAHA's offline HTML stage is a deterministic IR projection/simulator, not a native OS emulator. |
| **ID-anchored feedback/diffs** (screen/component ID ↔ `node:*` / `edge:*` ID) | Skins are intentionally disposable and interchangeable (`waste-illustrated` ↔ `engineering-blueprint`). |

---

## Quickstart

```bash
pnpm install
pnpm run oss:generate     # refresh src/web/generated/ossInventory.json (also runs on predev/prebuild)
pnpm run atlas:generate   # compile CUE arenas, sources, atlas & vocab -> JSON / JSON-LD / YAML-LD
pnpm run check-types      # strict TypeScript 7.1.2 check
pnpm run build            # lib + web build (dist/ & dist-web/)
pnpm test                 # pretest lib build + Vitest (13 test files, purity + completeness + dual-port ArchUnit/depcruise + pySHACL)
pnpm run dev              # web shell + built-in /api/haha/idp middleware (set HAHA_REPO_ROOTS for extra scan roots)
pnpm run haha -- --help
pnpm run mcp              # stdio MCP server
```

Dual-port open-world RDF/SHACL validation (zero `package.json` runtime deps; runs via `uv`):

```bash
uv run --with pyshacl --with rdflib python3 ./scripts/verify-ontology-shacl.py
```

---

## Layered Architecture & Live Capability Index

Generated directly from code via [`buildHahaCapabilityGraph()`](src/core/capabilityGraph.ts) (open **Ontology → HAHA Capability Atlas (Live 4-Level)** in the UI) and guarded against drift by [`ontology/atlas.cue`](ontology/atlas.cue) + [`tests/ontology.completeness.test.ts`](tests/ontology.completeness.test.ts):

| Level | Layer | Contents |
| :--- | :--- | :--- |
| **L0** | **Core & Ports** *(0 runtime deps)* | `ArtifactEnvelope` (`Graph` / `Table` / `Field`), `ISchemaValidator` (Standard Schema v1), `IAgentBridgePort`, `IArchRulePort`, `ILayoutPort`, `ICodecPort`, `IRuntimePort`, `applyPatchBatch` + `inverseOps`, `diffDocs`, `nudges` + `toWebAnnotationJsonLd`, `visualSkin`, `timeline`, `atlas` |
| **L1** | **Workbenches** *(5 header profiles)* | `Canvas`, `Math & Sets`, `Ontology`, `IDP (Internal Developer Platform)`, `Placid (SDLC)` |
| **L2** | **Modules** *(8 pluggable modules)* | `generic`, `cybernetics-frame`, `qca-sets`, `oscillators`, `stock-flow`, `ontology-dag`, `placid-sdlc`, `idp-portal` |
| **L3** | **Capabilities** | **Views:** `graph`, `draw`, `matrix/dsm`, `field`, `atlas`, `skin`, `idp`, `json`, `oss`, `settings` · **Codecs:** `haha-json`, `json-canvas`, `mermaid`, `yaml-ontology`, `placid-import`, `table-json` · **Adapters:** `AgUiBridgeAdapter` (AG-UI 1.0 seam), ELK/Manual layout, Zod/Pure schema, Git/localStorage/memory · **Runtimes:** `qca-sets`, `oscillators`, `stock-flow` · **MCP & CLI** |
| **Layer M** | **Meta-Ontology & Verification** | `ontology/atlas.cue`, `ontology/meta/registry.cue`, `ontology/arenas/` (Arena #1 Verification Tools, Arena #2 Modeling Systems), `ontology/sources/sources.cue`, `ontology/sensemaking/`, `ontology/shapes/haha.shapes.ttl`, dual-port `CUE` + `pySHACL/rdflib` & `ArchUnitTS` + `dependency-cruiser` |
| **Shell** | **UI & Agent Spine** | `TopBar` · `StageRouter` · `TrayPanel` · `MenuDrawer` · `SidePanelHost` · `AtlasExplorerView` · `SkinnedModelView` · `Search… (Ctrl+K)` · inline WYSIWYG `DocsPanel` · `Global Settings` · CVD-safe `oa:Annotation` pins/popovers · Local Repo Scanner (`/api/haha/idp`) · dynamic `OSS & Licenses` · `haha` CLI · `haha-mcp` · offline HTML skin export |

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
| `vitest` / `tsx` | `5.1.2` / `4.23.16` | `MIT` | Dev | Tests, purity & completeness gates |
| `archunit` / `dependency-cruiser` | `2.6.0` / `18.9.1` | `MIT` | Dev | Dual-port hexagonal architecture checks |
| `pyshacl` / `rdflib` *(via `uv`)* | `0.40.2` / `7.6.0` | `Apache-2.0` / `BSD-3-Clause` | External | Dual-port open-world RDF/SHACL verifier (0 npm runtime footprint) |

---

## Document Index

### Active Architecture, Plan & Checklist
| File | Purpose |
| :--- | :--- |
| [docs/INTENT.md](docs/INTENT.md) | Ratified intent, origin arc, Callstack/Expo homomorphism, Placid lessons, and Reference Atlas principle |
| [docs/REFLECTION.md](docs/REFLECTION.md) | Honest reflection on the workbench, approach, real bug catches across 3 detector tiers, critiques, and open debt |
| [docs/REMAINING_CHECKLIST.md](docs/REMAINING_CHECKLIST.md) | **Prioritized remaining-work checklist** (P1–P3 + rationale + intentional non-goals) |
| [docs/atlas/README.md](docs/atlas/README.md) | **Reference Atlas (`Domain × Workbench × Level`):** `general` default, strength ladders, corporate/OSS formats & precautions |
| [examples/waste-design-demo/](examples/waste-design-demo/) | Applied external plugin demo (real v2 illustrated actor icons + rectilinear blueprint contrast skin over the exact same IR) |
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
