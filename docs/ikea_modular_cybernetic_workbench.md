# The IKEA-Modular Cybernetic Workbench: Unifying All Your Worlds

> **Series Context:** Personal architecture extension connecting:
> - [waste_modeling_standards_and_design_language.md](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/39fb6945-18c0-4705-b52b-ff48edf5a925/waste_modeling_standards_and_design_language.md) (`SORTYARD` + `WasteFlow IR`)
> - [human_agent_bidirectional_canvas_blueprint.md](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/39fb6945-18c0-4705-b52b-ff48edf5a925/human_agent_bidirectional_canvas_blueprint.md) (Bidirectional `H ⇄ S ⇄ M` loop)
> - [grok_oss_canvas_eval_and_first_principles.md](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/39fb6945-18c0-4705-b52b-ff48edf5a925/grok_oss_canvas_eval_and_first_principles.md) (Projectional interface thesis)

---

## 1. It's Not a "Frankenstein" — It's *One* Instrument with IKEA Cartridges

At first glance, **waste flows**, **LinkML schemas**, **geometric derivations**, **existential second-order cybernetics (v2)**, **Stafford Beer's VSM**, **Bond Graphs**, **electromagnetic fields**, **Swarmalators / Kuramoto oscillators**, and **bitemporal geospatial maps** look totally unrelated.

Zoom out one notch — **they are all projections of just FOUR universal primitives:**

| Universal Primitive | What It Holds | Which of Your Domains Need It? |
| :--- | :--- | :--- |
| **1. Attributed Recursive Port-Graph** | Nodes (nestable arbitrarily deep!), typed ports, directed or energy-conjugate edges (`effort`/`flow`, custody, causality, morphisms). | Waste flows, LinkML, **Beer's VSM** (recursive S1–S5!), **Bond Graphs** (`0`/`1`/`TF`/`GY`), Geometric derivation steps. |
| **2. Reflexive Observer Frame** *(2nd-Order Cybernetics!)* | **Who** drew this boundary, **under which lens/distinction**, what **evidence** backs it, what **confidence** applies, and whether a **human or AI agent** patched it. | **Existential 2nd-Order Cybernetics v2**, reality-first waste mapping, tracking your own *v1 → v2* worldview shifts! |
| **3. Bitemporal + Dynamical Clock** | **Two real-world time axes** (`valid_time`: when true in reality; `recorded_time`: when we learned/logged it) **plus** continuous simulation step `dt` (`t → t + dt`). | **Bitemporal Geo**, **Swarmalators / Kuramoto** (phase $\theta_i(t)$), **Bond Graph ODEs**, Stock-and-Flow waste accumulation. |
| **4. Spatial / Field Substrate** | Continuous coordinate space behind or inside the graph: abstract topology, **2D math manifold**, **GPU vector field**, or **real Earth lat/lon**. | **EM Fields** ($\vec{E}, \vec{B}$, flux/curl/div), **Geometric derivations**, **Swarmalators** ($x_i, \theta_i$), **Geospatial** (canals, wards, informal routes). |

> **Why this is so liberating:** You are **NOT** hacking 9 completely different apps together. You build **one tiny immutable Microkernel** carrying those 4 primitives + CLI/MCP + undo/diff — and every interest becomes a **snap-in, snap-out IKEA Cartridge**!

---

## 2. The IKEA Microkernel Architecture

```mermaid
flowchart TB
    subgraph CORE["MICROKERNEL (@workbench/core · Small, Boring, Stable)"]
        P1["Recursive Port-Graph IR<br/>(nodes · ports · edges · groups)"]
        P2["Observer / Provenance Frame<br/>(who · boundary · lens · confidence · v1/v2)"]
        P3["Time Axes<br/>(valid_time × recorded_time × sim dt)"]
        P4["Patch / Undo / Diff / MCP Bus<br/>(atomic ops · selection refs · git files)"]
    end

    subgraph HOSTS["DUAL SURFACES"]
        WEB["Web Canvas Shell<br/>(React Flow + WebGL/Canvas Layer)"]
        CLI["CLI + Auto-Mounted MCP Server<br/>(Agents plug right in!)"]
    end

    subgraph CARTRIDGES["SNAP-IN / DETACHABLE CARTRIDGES (Zero cross-imports!)"]
        C1["pack-waste-sortyard"]
        C2["pack-linkml-schema"]
        C3["pack-cybernetics-2nd"]
        C4["pack-beer-vsm"]
        C5["pack-bond-graph"]
        C6["pack-geom-derive"]
        C7["pack-em-fields"]
        C8["pack-oscillators"]
        C9["pack-bitemporal-geo"]
    end

    CORE <--> WEB
    CORE <--> CLI
    CARTRIDGES -.->|"register via 5-slot contract"| CORE
```

### The Exact 5-Slot Cartridge Contract (`~35 lines of TypeScript`)

Every new interest you discover next year implements **one tiny interface** and drops into `cartridges/<name>/`:

```ts
export interface WorkbenchCartridge<TNodeMeta = unknown, TEdgeMeta = unknown> {
  id: string;                        // e.g. "pack-bond-graph" or "pack-beer-vsm"
  version: string;
  primitives: ("graph" | "observer" | "bitemporal" | "sim" | "field" | "geo")[];

  // 1. Deterministic Schema (agents & validators read this)
  nodeSchema: ZodType<TNodeMeta>;
  edgeSchema: ZodType<TEdgeMeta>;

  // 2. Domain Rules & Invariants (mass balance, causality, viability alerts)
  validate?(doc: KernelDoc): Diagnostic[];

  // 3. Visual Projection / Skin (detachable — kernel falls back cleanly!)
  renderers?: {
    nodes?: Record<string, ComponentType<NodeViewProps<TNodeMeta>>>;
    edges?: Record<string, ComponentType<EdgeViewProps<TEdgeMeta>>>;
    backdrop?: ComponentType<BackdropProps>; // EM field, MapLibre, Mafs grid, swarm canvas
    inspector?: ComponentType<InspectorProps>;
  };

  // 4. Optional Live Simulation / Solver Hook (ODE step, Kuramoto, Bond Graph)
  runtime?: {
    step?(doc: KernelDoc, dt: number, params: Record<string, number>): StateDelta;
    solveRemote?(doc: KernelDoc): Promise<AnalysisResult>; // optional Python/Julia worker
  };

  // 5. Auto-Registered Agent CLI / MCP Tools (vanish cleanly when unplugged!)
  mcpTools?: CartridgeToolSpec[];
}
```

**Notice the magic:**
- Unplug `pack-em-fields` → your EM documents **don't crash**; they simply fall back to clean generic nodes/JSON.
- Snap in `pack-bond-graph` → half-arrow power bonds, causality validators, and `derive_equations` MCP tools **appear automatically**.
- Drop a **brand-new interest** in 2027 → write **one folder** without editing a single line of the kernel!

---

## 3. All 9 Cartridges — Mapped to Verified Permissive OSS

| Cartridge | Your Domain Role | Visual Surface / Interaction | Compute / Math Layer | Verified OSS Building Blocks *(License)* |
| :--- | :--- | :--- | :--- | :--- |
| **`pack-waste-sortyard`** | Reality-first municipal waste, informal pickers, canal leakage | `SORTYARD` dry stamp-card skin; blue quarantined to real water | Mass balance ($\sum\text{in} = \sum\text{out} + \Delta\text{stock}$) | `@xyflow/react` *(MIT)* · `elkjs` *(EPL-2.0)* · `Eupicto` |
| **`pack-linkml-schema`** | Visual steering over deterministic schemas & ontologies | Class boxes, slot ports, inheritance arrows, live YAML preview | Bidirectional LinkML ↔ JSON Schema AST | `Zod` *(MIT)* · YAML parser *(ISC/MIT)* |
| **`pack-cybernetics-2nd`** *(Cross-cutting lens!)* | **Existential 2nd-Order Cybernetics (v2)** — observer-in-the-loop | Dashed **Observer Frame** enclosing model + agent + human; distinction/cut markers; circular-causality loops; *v1 vs. v2* stance toggle | Reflexivity graph checks, provenance audit, lens diffing | Pure Kernel extension *(zero extra deps!)* |
| **`pack-beer-vsm`** | **Stafford Beer's Viable System Model** (S1–S5 recursion!) | Authentic S1–S5 layout with **algedonic alert channel**, S2 oscillation dampers, S3* audit loop, **zoom into any S1 to open nested S1–S5!** | Variety-attenuation/amplification annotations & missing-channel diagnostics | `@xyflow/react` compound/nested views *(MIT)* — fills a real gap (most VSM tools today are static PPT/PDFs!) |
| **`pack-bond-graph`** | **Paynter/Karnopp Bond Graphs** (multi-domain energy conservation) | `0`/`1`-junctions, `TF`/`GY`, `R`/`C`/`I`, `Se`/`Sf`, **half-arrow power bonds** ($e \times f$) + **causality strokes**! | Automated causality assignment (SCAP) + optional symbolic ODE derivation | Browser UI in TS + optional sidecar: **`BondGraphTools`** *(Python, Apache-2.0)* or **`BondGraphs.jl`** *(Julia, MIT)* |
| **`pack-geom-derive`** | Geometric derivations, atomic structures, visual proofs | Interactive draggable geometric cards, vector arrows, phase/manifold sketches + crisp equations right inside nodes! | Symbolic/parametric step links + derivation DAG | **`Mafs`** *(React interactive math, MIT)* · **`KaTeX`** *(MIT)* |
| **`pack-em-fields`** | **Electromagnetic Fields** ($\vec{E}, \vec{B}$, flux, curl, div) | Interactive 2D vector field, equipotential contours, field lines, draggable charges/currents behind the graph layer! | Real-time grid evaluation / WebGL shader overlay | HTML5 Canvas / WebGL2 shaders + **`Mafs`** *(MIT)* or **`deck.gl`** *(MIT)* |
| **`pack-oscillators`** | **Swarmalators & Kuramoto Oscillators** | **Live animated particles/nodes** colored by phase $\theta_i$, coupled spring/phase links, live **order-parameter $r e^{i\psi}$ dial** & sliders ($K, J$)! | Browser RK4 ODE integrator in `requestAnimationFrame` / Web Worker | Custom tiny TS solver (~80 lines!) + Canvas2D / WebGL *(zero extra deps!)* |
| **`pack-bitemporal-geo`** | **Bitemporal Geospatial** (reality time × recorded time × Earth!) | **Dual timeline scrubber** (`Valid Time` × `System/Recorded Time`) + live vector map of canals, wards, informal routes! | Client-side spatial + bitemporal SQL (`valid_from/to` × `tx_from/to`) | **`MapLibre GL JS`** *(BSD-3-Clause)* · **`deck.gl`** *(MIT)* · **`DuckDB-Wasm`** *(MIT)* *(zero server needed!)* |

> **Why `DuckDB-Wasm` + `MapLibre` + `deck.gl` is a superpower:** You can query **true bitemporal geospatial datasets** (`WHERE valid_at BETWEEN ... AND recorded_at <= ... AND ST_Intersects(...)`) **entirely inside a static browser tab with $0 backend!**

---

## 4. Deep Note: Why This Is Literally *Second-Order Cybernetics* In Software

Traditional software is **first-order**: it pretends the model is a neutral picture of an external world, drawn by an invisible God's-eye user.

By making `pack-cybernetics-2nd` a **cross-cutting lens inside the kernel**, your tool actually *embodies* von Foerster, Maturana/Varela, and Stafford Beer:
- **Every diagram explicitly names its observer & cut** (*"Who decided this boundary? You? A municipality? An AI agent?"*).
- **Your *v1 → v2* evolution is inspectable bitemporally** — you can scrub `recorded_time` backward and see *how your own thinking evolved*, not just how the external system changed.
- **Human + AI Agent form an explicit coupled loop** — neither pretends to be infallible; both emit typed, attributable, undoable patches visible inside the same canvas!
- **Cross-domain coupling actually works!** Imagine opening a **single workspace** that overlays:
  - *Bitemporal Geo map* of a Sri Lankan canal ward (`pack-bitemporal-geo`),
  - *`SORTYARD` material flows* (`pack-waste-sortyard`),
  - *Beer's VSM governance layer* showing missing S2/S3* coordination between Local Authority and informal collectors (`pack-beer-vsm`),
  - *Coupled Swarmalator/Kuramoto intuition* for synchronization dynamics of informal collection routes (`pack-oscillators`) — all stamped with your *2nd-order observer frame*!

---

## 5. The 5 "IKEA Anti-Frankenstein" Rules (Non-Negotiable!)

If you follow these five rules, your workspace stays joyful and clean forever instead of rotting into spaghetti:

1. **Zero Cartridge-to-Cartridge Imports:** Cartridges only depend on `@workbench/kernel`. Cross-domain magic happens through the **4 shared primitives** (same node IDs, same time clock, same observer tags), never tangled imports.
2. **Graceful Degradation (Always Detachable):** Every cartridge must be safe to delete. Deleting `pack-bond-graph` still leaves valid, readable, diffable JSON/YAML on disk.
3. **One Data Store, Plain Files in Git:** Canonical models live as deterministic JSON/YAML (with `valid_time` + `recorded_time` + `observer` headers). No hidden proprietary database locking your brain inside one app.
4. **Heavy Math Lives in Optional Sidecars (Only When Needed):** Keep the core **100% browser TypeScript** for instant `$0` static hosting. Connect Python (`BondGraphTools`, `scipy` MFA reconciliation, `geopandas`) or Julia (`BondGraphs.jl`) strictly over JSON when you need heavy symbolic/numerical muscle.
5. **Agent Tool Namespacing:** Each cartridge auto-prefixes its MCP tools (`sortyard_*`, `vsm_*`, `bg_*`, `kuramoto_*`, `geo_*`) so agents always know which lens they are acting through — and unplugging a cartridge cleanly unmounts its tools!

---

## 6. Lean Build Order (So You Actually Enjoy Building It!)

Don't build all 9 cartridges on Day 1 — build the **IKEA frame first**, then snap in rooms as curiosity pulls you:

1. **Step 1 — Kernel (`~1 weekend`):** Recursive Port-Graph + Observer/Provenance header + Bitemporal timestamp fields + `React Flow` shell + `elkjs` auto-layout + **Cartridge Loader** + basic CLI/MCP patch loop (`add/update/connect/delete/validate/diff` + Inkboard-style selection awareness).
2. **Step 2 — First 2 Proof Cartridges (`prove modularity!`):**
   - `pack-waste-sortyard` *(proves custom skinning, mass-balance validator, waterway quarantine)*
   - `pack-cybernetics-2nd` *(proves cross-cutting observer lens works on top of any other pack!)*
3. **Step 3 — One Simulation/Math Cartridge *(fun spark!)*:**
   - Either `pack-oscillators` *(Kuramoto + Swarmalators — ~150 lines, instant visual joy!)* **OR** `pack-bond-graph` *(half-arrow bonds + causality checks!)* — proves the **runtime/sim slot** works cleanly.
4. **Step 4 — Spatial/Time Cartridge:**
   - `pack-bitemporal-geo` (`MapLibre` + `deck.gl` + `DuckDB-Wasm`) — proves continuous spatial backdrops & dual-time scrubbers work cleanly.
5. **Step 5 — Everything Else On Demand:** `pack-beer-vsm`, `pack-geom-derive`, `pack-em-fields`, `pack-linkml-schema` snap in whenever your curiosity calls — zero rewrites required!

---

## Verified OSS References

- **MapLibre GL JS (BSD-3-Clause), deck.gl (MIT), DuckDB-Wasm (MIT):** [DBVisuals Copyrights (verified licenses)](https://stat.ethz.ch/CRAN/web/packages/dbVisuals/COPYRIGHTS) · [Lat × Long — Placemark → MapLibre](https://latlong.blog/archive/tools/)
- **Mafs (Interactive Math for React, MIT):** [GitHub — `stevenpetryk/mafs`](https://github.com/stevenpetryk/mafs)
- **KaTeX (Math Typesetting, MIT):** [GitHub — `KaTeX/KaTeX`](https://github.com/KaTeX/KaTeX)
- **BondGraphTools (Python, Apache-2.0):** [GitHub — `BondGraphTools/BondGraphTools`](https://github.com/BondGraphTools/BondGraphTools) · [Paper (arXiv)](https://arxiv.org/html/1906.10799v1)
- **BondGraphs.jl (Julia, MIT):** [Bioinformatics Paper — `BondGraphs.jl`](https://academic.oup.com/bioinformatics/article/39/10/btad578/7277198)
- **Stafford Beer's Viable System Model (VSM):** [Metaphorum VSM Guide PDF](https://metaphorum.org/wp-content/uploads/2022/11/vsm-coop-walker.pdf) · [Mark Lambertz VSM Templates](https://intelligente-organisationen.de/downloads)
