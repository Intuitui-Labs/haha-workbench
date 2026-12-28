# Placid × HAHA Workbench: Lattice Integration Plan

**Status:** Active (`2026-12-27`)  
**Scope:** Personal engineering workbench — strictly dogfooded on **`Intuitui-Labs/haha-workbench`** and **`Intuitui-Labs/placid`** themselves.

---

## 1. Core Thesis

### 1.1 Lattice, Not Strict Hierarchy
A strict tree (`apps → modules → files → symbols`) forces every SDLC role to view the system through a single code-folder axis. In real software delivery, roles work on **overlapping layers and cross-cutting slices of the same underlying entities**:

- Product & BA care about intent, rules, and decision tables (GoRules / specs / docs).
- Architects care about boundaries, ports, invariants, and dependency directions (CUE / SHACL / ArchUnit / `dependency-cruiser`).
- Developers care about modules, symbols, call graphs, and blast radius (SCIP / tree-sitter / git).
- QA & Security care about test coverage, contract parity, provenance, and gate receipts (Vitest / Playwright / pySHACL).
- Agents (MCP) operate over the **same canonical IDs** across all of the above.

Therefore, the canonical substrate is a **multi-axis graph/lattice** — and hierarchies (directory rollup, WBS, ontology rungs, swimlanes) are **temporary projections** computed on demand, never rigid containers.

### 1.2 Bridge & Broker, Not Tool-Hoarder
Placid does **not** rebuild or own every tool in the SDLC ecosystem. Its role is to:
1. **Bridge** existing tools each role already uses into one canonical ID space with provenance metadata.
2. **Pull in inline** only the lightweight deterministic engines that benefit from live co-viewing (blast radius, lattice slicing, directory rollup, contract checks, decision sandboxes).
3. **Eliminate scatteredness** by keeping links, diagnostics, and human⇄agent annotations anchored to the same node/edge IDs inside one workspace.

### 1.3 Clean Scope Containment
- **`haha-workbench`** = the general, domain-free H⇄A workbench (shell UI, canonical IR `Graph | Table | Field`, layout/pin engine, `oa:Annotation` nudges, `VisualSkin`, dual-port verification, and single `haha-mcp` entrypoint). Zero heavy runtime deps enter L0 core or pure cartridges.
- **`placid`** = the **SDLC domain owner inside HAHA Workbench** (code extraction pipelines, SCIP/`dependency-cruiser`/tree-sitter adapters, SHA-256 provenance manifests, LinkML/SHACL/GoRules/PySD verification, and CPM/EVM metrics).

---

## 2. Lattice Axes

Every node in the `placid-sdlc` lattice can project across three orthogonal axes (plus optional directory/group rollups):

| Axis | Values | Purpose |
| :--- | :--- | :--- |
| **Role** (`LatticeRole`) | `product`, `architect`, `dev`, `qa`, `ops`, `agent` | Which SDLC perspectives touch this artifact |
| **Layer** (`LatticeLayer`) | `intent`, `spec`, `work`, `arch`, `code`, `verify` | Abstraction / lifecycle plane (multiple roles overlap on each plane) |
| **Tool** (`tool` / bridge) | `scip`, `dependency-cruiser`, `cue`, `shacl`, `vitest`, `mcp`, `cli`, `docs`, `git`, `gorules`, `pysd`, `external`, … | Which external tool or adapter owns/emits the fact |

Any projection is just a **view over the same `GraphPayload`**:
- `projectLatticeSlice(graph, filter)` — pivot by any combination of `roles`, `layers`, `tools`, or `groupPrefix`.
- `queryLatticeImpact(graph, centerId, opts)` — N-hop upstream/downstream blast radius **plus** affected roles, layers, and tool bridges.
- `rollupByDirectory(graph, depth)` — repo-agnostic grouping (`src/*`, `services/*`, `ontology/*`, `packages/*`, `apps/*`, flat root files).
- `queryBlastRadius(graph, centerId, maxDepth)` — focused pure-TS topological reachability.

---

## 3. Phased Integration & Dogfooding Roadmap

### Phase 1 — Pure Lattice Kernel & Dogfood Bridge *(Implemented)*
- Fix `placid`'s hardcoded `apps/*` / `packages/*` assumptions (`resolvePackageName` in `src/pipeline/query/rollup.ts`, generalized lanes in `src/pipeline/query/layers.ts`, fallback scope discovery in `src/viewer/App.tsx`).
- Add `src/cartridges/placid-sdlc/lattice.ts` in `haha-workbench` (zero external runtime deps; passes `tests/purity.test.ts`).
- Add `buildWorkbenchLatticeDoc()` to project `haha-workbench`'s own `src/web/generated/workbench.json` (including `verifiedBy` test links) into the same lattice IR.
- Extend `placidSdlcCartridge` MCP tools:
  - `placid_blast_radius`
  - `placid_directory_rollup`
  - `placid_lattice_slice`
  - `placid_lattice_impact`
- Add `tests/placid.lattice.test.ts` dogfooding both:
  1. `haha-workbench`'s own real `workbench.json`.
  2. A realistic `placid` extracted graph shape imported via `PlacidImportCodec`.

### Phase 2 — First-Class Placid Stage & Coordinated Layouts *(Next)*
- Add a dedicated `placid` stage view (peer to `IdpPortalView`, `AtlasExplorerView`, `SimulationTraceView`) with:
  - **Lattice facet filter bar** (toggle Roles, Layers, Tool Sources).
  - **Coordinated layout switcher**: Rollup (`packages → modules → files → symbols`), Swimlanes (`system | tiers | boundary` via `ElkLayoutAdapter`), Blast-Radius Ego Focus (1–6 hops), and DSM Matrix.
  - **Cross-linked Tray Inspector** showing affected roles, layers, tool provenance, and quick-pin `oa:Annotation` actions.
- Normalize `placid`'s extracted edge schema (`from`/`to` vs. overloaded `source` analyzer name) so `PlacidImportCodec` requires zero heuristics.

### Phase 3 — Live Bridge Middleware & Cross-Repo Dogfood Loop
- Add read-only `/api/haha/placid` dev middleware (mirroring `/api/haha/idp`) reading `graph-<target>.json` + `.provenance.json` SHA-256 manifests from local `placid` output.
- Map `placid` rule violations, circular deps, SHACL checks, and contract diffs directly into `haha-workbench` diagnostics and ID-anchored `oa:Annotation` pins.
- Register new views/adapters/commands in `ontology/workbench/workbench.cue` and `ontology/atlas.cue`, and regenerate `src/web/generated/*.json`.

---

## 4. Non-Claims & Guardrails
- The lattice infers coordinates heuristically when explicit metadata (`meta.roles`, `meta.layer`, `meta.tool`) is absent; explicit metadata always wins.
- Topological blast radius measures structural reachability only, not semantic regression certainty.
- `haha-workbench` L0 core and `cartridges/placid-sdlc` must remain **zero external runtime dependencies** (enforced by `tests/purity.test.ts`).
