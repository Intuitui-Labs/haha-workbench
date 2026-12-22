# Reality-First Waste Modeling Standards & the **SORTYARD** Design System

> **Core Thesis:** Separate **what actually happens on the ground** (a canonical, interoperable, reality-first semantic model) from **how we dress and communicate it** (a playful, tactile, reproducible visual language). Retire the *"cascade"* metaphor so waste flows and real waterways never conflate.

---

## Executive Summary

Your three architectural instincts are strongly validated by both global systems-engineering standards and empirical waste-management science:

1. **Reality-First ("As-Is") Ordering:** Models should be structured by what *actually happens* (observed flows, informal handoffs, temporary stockpiles, uncollected waste, leakage), **not** by a prescriptive ideal ("the waste hierarchy as it should be") or arbitrary preference. Leading global frameworks — **Material Flow Analysis (ÖNORM S 2096 / STAN)**, **GIZ/Eawag Waste Flow Diagram (WFD)**, **Shit Flow Diagram (SFD)**, **BONSAI Make/Use Tables**, and **OCEL 2.0** — all enforce this exact split: *account for reality first; run prescriptive scenarios second.*
2. **Retiring the *"Cascade"* Metaphor:** When waste management intersects with canals, drains, rivers, and marine leakage, using *"cascade"* visually or verbally creates dangerous semantic collision. Water literally cascades; waste is **sorted, bundled, paused, traded, recovered, dumped, or leaked**. We replace *"cascade"* with **SORTYARD** — a civic **parcel-sorting yard + transit switchboard + stamp-card** visual language where **blue/wave motifs are strictly quarantined to real physical waterways**.
3. **Dual-Layer Architecture (Raw Model + Custom UI Dressing):** Yes — keeping a lightweight, standards-aligned **base semantic model** completely decoupled from the **UI presentation/notation layer** is *the* textbook pattern behind **OMG BPMN 2.0 (Semantic + DI)**, **SysML v2 (KerML + Textual + Graphical)**, and **Eclipse Layout Kernel (ELK)**. It lets you share:
   - the **raw machine-readable dataset** (for analysts, municipalities, researchers, openLCA/GIS/Sankey engines),
   - a **plain neutral schematic** (for regulators & engineers), *or*
   - the **dressed SORTYARD experience** (for communities, planners, workshops, and storytelling) — all generated from the **exact same source of truth**.

---

## Part 1 — Reality-First Modeling: Mapping *What Is*, Not *What Should Be*

Prescriptive frameworks (such as the textbook 5-tier Waste Hierarchy or "happy-path" BPMN SOP diagrams) fail when used as primary maps because they **quietly erase real life**. In the real world:
- Waste does not move monotonically "down" a clean ladder; it **loops, pauses in informal yards, gets picked apart twice, gets mixed back together, gets burned openly, or escapes into storm drains**.
- Ordering nodes by *desired rank* hides the biggest mass flows or highest-leakage bottlenecks.
- Ignoring unmeasured or informal flows creates a false mass balance.

### Principles for Reality-Aligned Ordering

| Principle | What It Means in Practice | Anti-Pattern to Avoid |
| :--- | :--- | :--- |
| **Chronological & Custody Order** | Arrange stages left-to-right by **observed physical handoff sequence** (generation → drop/pick → haul → hub/sort → transform/recover → sink/exit), *not* by moral or legal rank. | Ordering by "best" to "worst" policy tier (Prevention → Landfill). |
| **Mass-Conservation Truth** | Every node obeys $\sum \text{in} = \sum \text{out} + \Delta \text{stock}$. If waste sits in a yard or informal pile, show it as a **Stock / Holding Yard**, not a magic disappearance. | Dropping residual rejects, moisture loss, or stockpiles off the diagram. |
| **Explicit Informal & Shadow Actors** | Informal pickers, scrap dealers, community composters, and open burners are **first-class nodes** with their own custody badges — never hidden in "other". | Only modeling licensed municipal trucks and formal MRFs. |
| **Reality vs. Aspiration Separation** | Keep *"As-Is Observed"* models strictly separate from *"To-Be Target"* scenarios (the same pattern as **BONSAI** separating Make/Use accounting tables from analytical Input-Output models). | Drawing proposed bins or ideal recycling loops inside a baseline map. |
| **First-Class Uncertainty** | Unknown quantities, estimated splits, and contested handoffs are displayed honestly with **confidence tiers** (observed / surveyed / estimated / unknown), following **STAN** and **SFD** practice. | Rendering a rough guess with the same crisp solid weight as a weighbridge ticket. |
| **Actual Leakage Only** | Waterways, soils, and open air appear **only where waste physically escapes into them** — never as decorative metaphors. | Using blue wave/cascade shapes for normal recycling or transfer flows. |

---

## Part 2 — Cross-Domain Standards Funnel (General World → Waste Domain)

There is **no single monolithic standard** that simultaneously gives you: (a) lightweight multi-object reality mapping, (b) waste-specific taxonomy & leakage accounting, and (c) a joyful, citizen-friendly visual design system. The right move is to **borrow proven layers from existing standards and funnel them into one thin canonical model**.

```mermaid
flowchart TD
    A["1. General Modeling & Layer Separation<br/>(BPMN 2.0 DI · SysML v2 · ArchiMate · C4/Structurizr · ELK)"]
    B["2. Multi-Object & Flow Accounting<br/>(OCEL 2.0/2.1 · Value Stream Mapping · BONSAI Make/Use)"]
    C["3. Waste, MFA & Circularity Standards<br/>(ÖNORM S 2096/STAN · WFD · SFD · WaCT · Wasteaware · ISO 59000 · openLCA JSON-LD · LoW/R&D)"]
    D["4. Visual Communication & Icon Systems<br/>(Nordic Eupicto · Otto Neurath ISOTYPE · Harry Beck Transit Grammar)"]
    E["CANONICAL LAYER: WasteFlow IR (JSON/YAML)<br/>Reality-first, interoperable, versionable"]
    F["LAYOUT LAYER: Auto / Manual Geometry<br/>(elkjs / Graphviz / custom coordinates)"]
    G["PRESENTATION LAYER: SORTYARD Design System<br/>Playful, tactile, waterway-safe UI dressing"]

    A --> E
    B --> E
    C --> E
    A --> F
    D --> G
    E --> F
    F --> G
```

### Tier A — Semantic vs. Presentation Separation Standards (Architecture Pattern)

| Standard / Tool | Domain | Key Strength We Borrow | Limitation for Waste | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **OMG BPMN 2.0 / ISO 19510** | Business Process | **Explicit split** between semantic layer (`<bpmn:process>`) and Diagram Interchange (`<bpmndi:BPMNDiagram>`). Engines ignore UI coordinates; multiple diagrams can depict one model. | Rigid control-flow mindset (tasks/gateways/tokens); awkward for physical mass conservation, partial splits, blending, and informal systems. | [BPMN 2.0 Spec](https://www.omg.org/spec/BPMN/2.0/) · [JointJS Separation Guide](https://www.jointjs.com/blog/bpmn-modeling-vs-execution) |
| **OMG SysML v2 / KerML** | Systems Engineering | **Single underlying model** projected to **textual syntax**, **graphical views**, and a **standard CRUD API** simultaneously. | Heavyweight aerospace/defense learning curve; overkill for rapid municipal & community waste mapping. | [OMG SysML v2](https://www.omg.org/sysml/SysML-2.htm) · [SysML v2 API Adoption](https://www.omg.org/news/releases/pr2025/07-21-25.htm) |
| **ArchiMate** | Enterprise Architecture | Clean **multi-layer view** thinking (actors/governance vs. physical infrastructure vs. flows). | Corporate IT orientation; lacks material balance & leakage semantics. | [Visual Paradigm ArchiMate](https://guides.visual-paradigm.com/archimate-vs-bpmn-understanding-the-key-differences/) |
| **C4 Model / Structurizr DSL** | Software Architecture | **Progressive zoom levels** (Context → Container → Component) + *"model once, dress/render many views"*. | No mass/stock/substance quantitative attributes natively. | [C4 vs SysML v2](https://arcwoven.ai/guides/c4-vs-sysml-v2) |
| **Eclipse Layout Kernel (ELK / `elkjs`)** | Graph Layout | Open-source **compound graph & port-aware layout engine** (`ElkGraph`) separating semantic topology from computed X/Y geometry. | Purely layout math — supplies no domain semantics or visual styling. | [ELK Paper (arXiv)](https://arxiv.org/html/2311.00533v1) · [Eclipse Graphical](https://eclipse.dev/modeling/group.html?group=graphical) |

### Tier B — Multi-Object & Empirical Flow Standards (Reality Fidelity)

| Standard / Method | Domain | Why It Matters for Reality-First Waste | Reference |
| :--- | :--- | :--- | :--- |
| **OCEL 2.0 / 2.1** *(Object-Centric Event Log)* | Process Mining | Solves BPMN's "single case ID" flaw. In real waste, **one truck** picks up **many bins**, drops **mixed loads** at **one yard**, which splits into **multiple bales** and **one reject skip**. OCEL 2.0 models *many-to-many object relationships* and *state changes* in JSON, XML, SQLite, or CSV/Parquet. | [OCEL 2.0 Standard](https://www.ocel-standard.org/) · [Spec (arXiv)](https://arxiv.org/abs/2403.01975) |
| **Value Stream Mapping (VSM)** | Lean Operations | Pairs **physical material flow** on the bottom with **information/coordination flow** on top, plus **explicit inventory/holding triangles** and wait times. Great for showing *why* waste piles up (missing signal/delay). | [Lean VSM in Waste (ResearchGate)](https://www.researchgate.net/publication/332330258_APPLYING_LEAN_TOOLS_AND_PRINCIPLES_TO_REDUCE_COST_OF_WASTE_MANAGEMENT_AN_EMPIRICAL_RESEARCH_IN_VIETNAM) |
| **BONSAI Make & Use Tables (MUT)** | Footprint / IO Accounting | Explicitly enforces a two-step discipline: **Step 1 (Accounting)** captures reality with minimal assumptions; **Step 2 (Modeling)** applies assumptions for scenario analysis. | [BONSAI-IO Methodology](https://hybrid-sut-bonsamurais-bonsai-build-cc0e2d2fdb158dc91033ff98066.gitlab.io/methodology.html) |

### Tier C — Waste, MFA & Circular Economy Standards (Domain Semantics)

| Standard / Framework | Custody / Scope | Exact Contribution to Our Base Model | Reference |
| :--- | :--- | :--- | :--- |
| **ÖNORM S 2096-1** + **STAN** | Material Flow Analysis (Waste) | Core MFA primitives: **Processes, Flows, Stocks, System Boundaries, Transfer Coefficients, Goods/Substance/Energy layers**, and **uncertainty propagation / data reconciliation**. | [Austrian Standards](https://www.austrian-standards.at/en/shop/onorm-s-2096-1-2005-01-01~p1453654) · [STAN 2 Docs](https://www.stan2web.net/NetHelp/HTMLDocuments/Introduction.htm) |
| **Waste Flow Diagram (WFD)** | GIZ, Eawag, Univ. of Leeds, Wasteaware | Observation-based municipal waste mapping & **plastic leakage into environment/waterways**. Explicitly distinguishes uncollected waste, collection/transport loss, informal picking, disposal leakage, and **aquatic vs. land vs. burned fates**. | [WFD Portal](https://wfd.rwm.global/) · [Eawag WFD](https://www.eawag.ch/en/department/sandec/projects/waste-flow-diagram) · [User Manual PDF](https://www.giz.de/expertise/downloads/giz-waste-flow-diagram-user-manual.pdf) |
| **Shit Flow Diagram (SFD)** | Eawag-Sandec / SuSanA | Brilliant **visual honesty grammar**: left-to-right service chain where **safely managed flows continue straight** and **unsafely managed flows split downward into environmental hazard**, with explicit **data credibility tiers**. | [SFD Manual (SuSanA)](https://www.susana.org/_resources/documents/default/3-2357-7-1529046600.pdf) |
| **UN-Habitat WaCT** *(SDG 11.6.1)* | Municipal Data Collection | 7-step empirical field-data protocol connecting directly into WFD for controlled vs. uncontrolled facilities. | [UN-Habitat WaCT](https://unhabitat.org/knowledge/publications/waste-wise-cities-tool) · [CCAC Data Portal](https://www.ccacoalition.org/resources/waste-wise-cities-wact-data-portal) |
| **Wasteaware (`WABI`)** | ISWM Benchmarking | Pairs **physical system performance** with **governance & inclusivity** (especially **informal sector integration**). | [Wasteaware Tools](https://wasteaware.org/resources/tools/) |
| **ISO 59000 Series** *(TC 323)* | Circular Economy | `59004:2024` (vocabulary & principles), `59010:2024` (value networks), **`59014:2024` (traceability of secondary recovered materials incl. fair labor for subsistence/informal workers)**, `59020:2024` (measurement & indicators), `59040:2025` (Product Circularity Data Sheet). | [ISO 59004 Overview](https://www.repax.io/blog/iso-59004-circular-economy-explained) · [ISO 59014 Summary](https://www.wrforum.org/news/iso-59014-setting-a-new-standard-for-sustainability-and-traceability-in-secondary-materials/) |
| **openLCA Schema (`olca-schema`)** | LCA Data Exchange | Clean **JSON-LD typed Entity graph** unifying ILCD & EcoSpold2 concepts for lossless exchange of processes, exchanges, flows, and units. | [olca-schema Docs](https://greendelta.github.io/olca-schema/) · [Data Formats](https://helpdesk.lifecycleinitiative.org/distribution/data-formats/) |
| **LoW / EWC, Basel Codes & WFD R/D Codes** | Taxonomies & Operations | Standardized **material codes** (842 LoW entries + Basel Y/A/B codes) and **operation codes**: **`R1–R13`** (recovery, incl. `R12` exchange / `R13` storage pending recovery) and **`D1–D15`** (disposal, incl. `D13–D15` intermediate staging). Perfect optional tags on nodes! | [Eurostat Classification](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Waste_shipment_statistics) · [R & D Codes Guide](https://carriernote.co.uk/resources/tools/disposal-recovery-codes) |

### Tier D — Existing Visual & Playful Notation Systems Worth Borrowing

| System | What Exists Today | What We Borrow | Reference |
| :--- | :--- | :--- | :--- |
| **Nordic Waste Pictogram System (`Eupicto`)** | A **free, open, cross-country waste sorting symbol system** used across Denmark, Sweden, Iceland, Norway, Finland, and the Baltic states. Built explicitly on a **"Lego brick concept"**: modular, flexible, uniform fraction symbols linking packaging → bin → recycling station. | **Fraction identity tiles & "Lego brick" modularity.** Free to adopt/extend, instant recognition, zero reinventing the wheel for glass/paper/metal/food/plastic/hazard icons. | [Eupicto Official](https://www.eupicto.com/) · [Design Guidelines PDF](https://www.eupicto.com/media/flll055m/eupicto_design-guidelines-for-packaging.pdf) · [Nordic Report](https://www.norden.org/en/publication/common-waste-sorting-symbols-nordic-countries) |
| **ISOTYPE** *(Otto & Marie Neurath)* | Pioneering civic visual language built to communicate social & material statistics to *everyone* across literacy/language barriers using **repeated same-sized unit icons** rather than distorted scaled giant icons. | **Bale Pips / Unit Multipliers:** Instead of misleading giant/tiny icons, show volume with **stacked unit pips** or proportional lane thickness + discrete icon counts. | [Stanford Encyclopedia: Visual Education](https://plato.stanford.edu/entries/neurath/visual-education.html) · [Isotype Overview](https://en.wikipedia.org/wiki/Isotype_(picture_language)) |
| **Harry Beck's Transit Map Grammar** | Replaced literal geography with **topological clarity**: crisp octilinear lanes, clear interchange stations, line colors per route, and minimal cognitive load. | **Clean topology over messy spaghetti**: waste journeys read like transit lines (Material/Custody Lines) meeting at Interchange Hubs (MRFs, transfer yards, informal scrap shops). | [Beck's 1933 Design Principles](https://study.com/academy/lesson/information-design-definition-types-examples.html) |

> **Finding on Existing "Playful Waste Design Systems":** Outside of **Eupicto** (which excels at *bin & packaging fraction labels* rather than *full system flow diagrams*), there is **no widely adopted, open, playful, reproducible end-to-end waste-system visual design language** in the world. Professional tools (STAN, openLCA, eSankey) look like dry 2000s engineering spreadsheets/CAD boxes; citizen graphics are one-off marketing posters that cannot be generated from structured data. **Inventing an open, reproducible design language on top of a standard semantic base fills a genuine global gap.**

---

## Part 3 — Dual-Layer Architecture: Is "Raw Standard + Custom UI Dressing" Meaningful?

**Emphatically YES.** Decoupling the model from the UI gives you three superpowers that tightly coupled diagram tools (Visio, Figma-only posters, Excel screenshots) never achieve:

```text
┌──────────────────────────────────────────────────────────────────────┐
│  LAYER 1 — SEMANTIC MODEL  ("WasteFlow IR" — JSON / YAML / JSON-LD)  │
│  • Reality-first nodes, flows, stocks, actors (formal & informal)    │
│  • Standards hooks: ÖNORM S 2096, WFD, SFD, ISO 59014, LoW, R/D      │
│  • Optional OCEL 2.0 event-log binding for real operational traces   │
│  • Zero colors, zero fonts, zero X/Y pixel coordinates!              │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
┌───────────────────────────────▼──────────────────────────────────────┐
│  LAYER 2 — LAYOUT / DIAGRAM INTERCHANGE  (DI JSON / elkjs output)    │
│  • Optional coordinates, routing ports, zoom levels (C4-style)       │
│  • Re-generable automatically via elkjs, or hand-tuned & saved       │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
          ┌─────────────────────┼─────────────────────┐
          ▼                     ▼                     ▼
  ┌───────────────┐     ┌───────────────┐     ┌───────────────┐
  │  MODE A: RAW  │     │ MODE B: PLAIN │     │MODE C: DRESSED│
  │ JSON/CSV/LD   │     │ Neutral CAD / │     │   SORTYARD    │
  │ for analysts, │     │ Regulatory    │     │ Playful, civic│
  │ GIS, openLCA, │     │ engineering   │     │ tactile design│
  │ WFD, auditors │     │ schematic     │     │ system & kit  │
  └───────────────┘     └───────────────┘     └───────────────┘
```

### Canonical Schema Starter — `WasteFlow IR v0.1` (JSON)

Here is a minimal, real-world, standards-annotated snippet representing the exact data driving our interactive specimen (note how **zero styling** lives in Layer 1):

```json
{
  "schema": "wasteflow-ir/0.1",
  "meta": {
    "title": "Sample Neighborhood As-Is Waste System",
    "mode": "as_is_observed",
    "system_boundary": "Ward 04 — Monthly Snapshot",
    "unit": "tonnes/month",
    "aligned_with": [
      "ÖNORM S 2096-1",
      "GIZ/Eawag WFD",
      "ISO 59014:2024",
      "EU WFD R/D Codes",
      "Eupicto Fractions"
    ]
  },
  "nodes": [
    {
      "id": "n_households",
      "label": "Households & Shops",
      "role": "origin",
      "sector": "community",
      "stock_change": 0,
      "standards": { "wfd_stage": "generation" }
    },
    {
      "id": "n_informal_pickers",
      "label": "Doorstep Buyers / Pickers",
      "role": "junction",
      "sector": "informal",
      "standards": { "iso59014_labor_context": "subsistence_independent", "op_code": "R12" }
    },
    {
      "id": "n_transfer_yard",
      "label": "Ward Transfer Yard",
      "role": "yard_stock",
      "sector": "municipal",
      "stock_change": 12,
      "standards": { "op_code": "R13/D15", "wfd_stage": "collection_transfer" }
    },
    {
      "id": "n_canal_leak",
      "label": "East Drainage Canal",
      "role": "boundary_leak",
      "compartment": "waterway",
      "standards": { "wfd_fate": "aquatic_environment" }
    }
  ],
  "flows": [
    {
      "id": "f_mixed_to_yard",
      "from": "n_households",
      "to": "n_transfer_yard",
      "amount": 180,
      "fraction": "mixed_residual",
      "custody": "municipal",
      "confidence": "observed",
      "evidence": "weighbridge_tickets"
    },
    {
      "id": "f_dry_to_informal",
      "from": "n_households",
      "to": "n_informal_pickers",
      "amount": 42,
      "fraction": "recyclables_dry",
      "custody": "informal",
      "confidence": "surveyed",
      "evidence": "picker_interviews_n18"
    },
    {
      "id": "f_uncollected_to_canal",
      "from": "n_households",
      "to": "n_canal_leak",
      "amount": 11,
      "fraction": "plastic_film",
      "custody": "unmanaged",
      "confidence": "estimated",
      "evidence": "wfd_visual_transect",
      "leakage_compartment": "waterway"
    }
  ]
}
```

### Key Payoff of Sharing Both Forms
- **Credibility with engineers & agencies:** Hand over the raw `WasteFlow IR` JSON + CSV export mapped to `R/D` codes, `LoW`, `WFD`, and `ÖNORM S 2096` — verifiable, diffable in Git, auditable.
- **Joy & adoption with communities & teams:** Render the *exact same file* in **SORTYARD** for workshops, citizen maps, dashboards, and printed posters — memorable, inviting, and instantly readable.
- **Zero lock-in:** Anyone can fork the design tokens or build a brand-new skin (e.g., high-contrast print, dark ops dashboard, kids' school edition) without touching the underlying reality data.

---

## Part 4 — The **SORTYARD** Waste Design System & Visual Language

### Why We Retire *"Cascade"*

| Problem with "Cascade" | Why **SORTYARD** Fixes It |
| :--- | :--- |
| **Waterway conflation:** *"Cascade"* immediately invokes waterfalls, rivers, and drainage channels — which are *literally part of waste pollution pathways*. | **Zero water metaphor.** The world of SORTYARD is **dry, tactile, physical ground infrastructure**: sorting bays, conveyor belts, pallet yards, parcel stamps, and rail/transit switchboards. |
| **False downward inevitability:** A cascade implies gravity pulling everything irreversibly downward. | Real waste systems **hold, split, bundle, bounce sideways, trade informally, loop back, and occasionally slip past a fence**. |
| **Hard to make joyful without trivializing:** A "waste waterfall" sounds bleak. | A **sorting yard + civic stamp-card** feels *ingenious, honest, hands-on, playful, and lovable* — inspired by miniature rail yards, Studio-friendly Risograph civic guides, **Eupicto** tiles, and **ISOTYPE** counters. |

### The Core Metaphor Rules (Strict!)

1. **Waterway Quarantine Rule:** **Blues, cyans, and wavy lines are STRICTLY BANNED from general waste UI and normal flows.** They are reserved *exclusively* for **actual water bodies** (canals, rivers, storm drains, lagoons, ocean) when waste physically crosses into them. The instant a viewer sees blue water on a SORTYARD map, they know with 100% certainty: *"Real plastic/waste is entering a real waterway here."*
2. **Dry Civic Material Palette:** Normal waste operations live in **warm kraft paper, chalky slate, terracotta, marigold/amber, sage/moss, charcoal ink, and stamped accents** — warm, approachable, and unmistakably distinct from hydrology/GIS water maps.
3. **Dual Encoding (Never Color Alone):** Every node role, flow custody, and confidence state is encoded by **BOTH color AND geometry/pattern** (shape silhouette + stroke style + icon glyph), guaranteeing accessibility for color-blind readers and black-and-white photocopying in field offices.

### 4.1 Node Grammar — Physical Roles (Shape = What Happens There)

| Role ID | Physical Reality | SORTYARD Shape Silhouette | Visual Metaphor | Standards Hook |
| :--- | :--- | :--- | :--- | :--- |
| `origin` | Homes, markets, offices, factories generating waste | **Tag / Ticket** (left-notched card with entry notch) | "Parcel enters the yard" | WFD Generation |
| `junction` | Doorstep pickers, scrap dealers, transfer points, informal sorters | **Rounded Switch Pill** (stadium/hex badge) | "Interchange / handoff" | `R12` / `D13–D14` |
| `yard_stock` | Accumulating piles, transfer stations holding inventory, depots | **Stacked Crate / Hopper** (flat box with inner fill bar & `Δ` badge) | "Material is resting here" | ÖNORM Stock / `R13` / `D15` |
| `processor` | MRF, composter, shredder, baler, recycler, WTE plant | **Stamp-Gears Bay** (chamfered corner rectangle + tool glyph) | "Transformation bay" | `R1–R11` / `D8–D10` |
| `return_loop` | Secondary raw material re-entering shops/industry | **Circular Return Stamp** (double-ring seal) | "Back in circulation" | ISO 59014 / 59020 |
| `land_sink` | Controlled landfill, engineered cell, open dump | **Stepped Basin / Mound** (trapezoid trough) | "Resting ground fate" | `D1` / `D5` / Uncontrolled Dump |
| `boundary_leak` | **Real waterway**, open burning (air), scattered soil | **Fence-Break Strip** — *only waterways use dashed blue waves!* | "Escaped past the system boundary" | WFD Environmental Fate |

### 4.2 Edge / Flow Grammar — Custody & Reality Confidence

**Stroke Pattern = Data Confidence (Honesty Layer, inspired by STAN & SFD):**
- **Solid crisp ribbon** → `observed` (weighbridge, metered receipts, verified logs)
- **Long-dash ribbon (`10 5`)** → `surveyed` (interviews, sample sorting campaigns, field transects)
- **Dotted / stitched ribbon (`2 5`)** → `estimated` (secondary ratios, literature factors, mass-balance residual)
- **Hollow outline + `?` stamp** → `unknown` (confirmed flow exists, volume not yet measured!)

**Track Cap / Color Accent = Custody Sector (Who Actually Touches It):**
- **Municipal / Formal Public:** Slate-ink track (`--sy-formal`)
- **Private Licensed:** Deep terracotta/ochre track (`--sy-private`)
- **Informal / Community / Independent:** Warm marigold-amber track with woven double-edge (`--sy-informal`)
- **Unmanaged / Escaped:** Charcoal cross-hatched alert track (`--sy-leak`) → turns **quarantined waterway blue** *only at the crossing into a water strip*.

**Width / Bale Pips (ISOTYPE Rule):**
- Primary quantitative view scales lane thickness proportionally to mass (`tonnes/period`).
- Summary/poster view adds **discrete Bale Pips** (e.g., `■ = 10 t/mo`) so readers can *count* volume without squinting at pixel widths.

### 4.3 Fraction Badges (Borrowing Eupicto's "Lego Brick" Rule)

Every waste material uses a **compact square stamp tile** (`1:1`, bold geometric glyph, max 2-letter code + optional Eupicto SVG swap-in):

| Code | Fraction | Suggested Accent Token | Glyph Concept |
| :--- | :--- | :--- | :--- |
| `ORG` | Food & Organics | Sage Moss (`#3E7B55`) | Sprout / apple core |
| `PAP` | Paper & Cardboard | Kraft Ochre (`#B97F3A`) | Folded box / sheet |
| `PLS` | Rigid / Film Plastics | Coral Terracotta (`#C95D3A`) | Crinkled pouch / bottle cap |
| `MET` | Metals & Cans | Pewter Steel (`#66707A`) | Ingot / bolt |
| `GLS` | Glass | Olive Teal-Gray (`#5D7A6E` — *not river blue!*) | Bottle silhouette |
| `MIX` | Mixed Residual | Warm Charcoal (`#4A4642`) | Tied sack |
| `HAZ` | Hazardous / E-Waste | Signal Vermilion (`#B83227`) | Lightning / warning diamond |
| `TXL` | Textiles | Plum Clay (`#7C4F6E`) | Spool / weave |

> *Note how Glass uses muted **olive/bottle-green**, NOT bright cyan/blue — keeping blue 100% pure for real waterways.*

### 4.4 Reproducible Design Tokens (Copyable Starter Kit)

Anyone building a web app, Figma library, SVG generator, or print poster can copy these tokens directly:

```css
/* SORTYARD Design System — Base Tokens v0.1 */
:root {
  /* Paper & Ink Surfaces (Light civic field-guide feel) */
  --sy-paper:        #F6F2E9;
  --sy-card:         #FFFDF8;
  --sy-ink:          #23201D;
  --sy-ink-muted:    #635B52;
  --sy-rule:         #D8CFC0;

  /* Custody Accents (Warm, dry, zero water collision) */
  --sy-formal:       #3B4A54; /* Municipal / public utility slate */
  --sy-private:      #9A5236; /* Private contractor terracotta */
  --sy-informal:     #C4881A; /* Informal / community amber-ochre */
  --sy-recovery:     #2F7A4D; /* Verified loop / compost sage */
  --sy-land:         #6E5D4E; /* Land disposal / soil earth */
  --sy-hazard:       #B83227; /* Hazardous / open burning alert */

  /* QUARANTINED WATERWAY TOKENS — ONLY for real water bodies! */
  --sy-water-strip:  #1B6FA8;
  --sy-water-tint:   #D8ECF7;

  /* Geometry & Tactile Stamp Rhythm */
  --sy-radius-bay:   10px;
  --sy-radius-pill:  999px;
  --sy-stroke-base:  2px;
  --sy-shadow-stamp: 2px 2px 0px #23201D; /* crisp screen-print offset */
}
```

### 4.5 Playful, Lovable, Reproducible Touches

- **"Honest Stamp" Badge:** Every diagram carries a small postal-style corner stamp showing `MODE: AS-IS OBSERVED`, `DATE: 2026-12`, `WATERWAYS SHOWN: REAL ONLY`, and `CONFIDENCE: 68% WEIGHED`. It builds immediate trust with a charming visual signature.
- **No-Blame Informal Badges:** Informal pickers get dignified, clear **Interchange Badges** (highlighting economic/recovery value added, aligned with ISO 59014's fair-labor visibility).
- **Composable SVG Sprite Pack:** Every node shape, stamp, and fraction tile snaps to a **24×24 / 48×48 grid** so any municipality, school, NGO, or designer can extend it in minutes without breaking cohesion.
- **Tactile Paper-Stamp Aesthetic:** Slight rounded corners + crisp ink offset shadows (`2px 2px 0`) give the diagram warmth and personality — closer to a beloved transit poster or board game manual than sterile corporate software.

---

## Part 5 — Governance & Adoption Roadmap

| Phase | Deliverable | Success Criterion |
| :--- | :--- | :--- |
| **1. Lock the Canonical Model** | Finalize `WasteFlow IR v0.1` JSON Schema + validation rules (mass balance check + required `confidence` & `custody` fields). | One real neighborhood/ward mapped purely from observation, with formal + informal + leakage flows. |
| **2. Wire Auto-Layout (`elkjs`)** | Pipe `WasteFlow IR` → `elkjs` layered graph with explicit ports → optional manual DI override JSON. | Adding a new informal actor re-flows the diagram cleanly without manual redrawing. |
| **3. Publish SORTYARD Kit** | Ship open CSS/JSON tokens, Eupicto-compatible fraction SVG tiles, and node-shape templates under an open license (e.g., CC BY 4.0 / MIT). | Someone outside your team can feed *their* JSON into the template and immediately get a cohesive, waterway-safe map. |
| **4. Enable Multi-Mode Sharing** | Export buttons for: **(a)** Raw `WasteFlow IR` JSON/CSV, **(b)** Neutral Technical Schematic SVG, **(c)** Dressed SORTYARD Poster SVG/HTML. | Same truth satisfies auditors, engineers, policymakers, *and* neighborhood residents. |

---

## Interactive Companion Artifact

Explore a live working proof-of-concept where **one single underlying JSON model** renders as:
1. **SORTYARD Dressed View** (with quarantined blue waterway strip, custody colors, confidence line patterns, and clickable station inspectors),
2. **Neutral Technical Schematic**, *and*
3. **Raw Canonical `WasteFlow IR` JSON** — plus a **Reality Filter** showing what vanishes when informal/unverified/leakage flows are hidden.

See [sortyard_design_system_specimen.html](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/39fb6945-18c0-4705-b52b-ff48edf5a925/sortyard_design_system_specimen.html).

---

## Verified References

- **OMG BPMN 2.0 / Separation of Semantic & DI Layers:** [BPMN 2.0 Specification](https://www.omg.org/spec/BPMN/2.0/) · [JointJS — BPMN Modeling vs. Execution](https://www.jointjs.com/blog/bpmn-modeling-vs-execution)
- **OMG SysML v2 (Dual Textual + Graphical + API):** [SysML v2 Specification](https://www.omg.org/sysml/SysML-2.htm) · [OMG Final Adoption Press Release (2025)](https://www.omg.org/news/releases/pr2025/07-21-25.htm)
- **Eclipse Layout Kernel (ELK):** [The Eclipse Layout Kernel (arXiv)](https://arxiv.org/html/2311.00533v1) · [Eclipse Graphical Modeling](https://eclipse.dev/modeling/group.html?group=graphical)
- **OCEL 2.0 (Object-Centric Event Logs):** [OCEL Standard Portal](https://www.ocel-standard.org/) · [OCEL 2.0 Spec (arXiv:2403.01975)](https://arxiv.org/abs/2403.01975)
- **ÖNORM S 2096-1 & STAN MFA Software:** [Austrian Standards ÖNORM S 2096-1](https://www.austrian-standards.at/en/shop/onorm-s-2096-1-2005-01-01~p1453654) · [STAN 2 Documentation](https://www.stan2web.net/NetHelp/HTMLDocuments/Introduction.htm)
- **Waste Flow Diagram (WFD):** [WFD Global Portal](https://wfd.rwm.global/) · [Eawag Sandec WFD](https://www.eawag.ch/en/department/sandec/projects/waste-flow-diagram) · [GIZ WFD User Manual PDF](https://www.giz.de/expertise/downloads/giz-waste-flow-diagram-user-manual.pdf)
- **Shit Flow Diagram (SFD):** [SFD Manual (SuSanA)](https://www.susana.org/_resources/documents/default/3-2357-7-1529046600.pdf)
- **UN-Habitat Waste Wise Cities Tool (WaCT):** [UN-Habitat Publication](https://unhabitat.org/knowledge/publications/waste-wise-cities-tool) · [CCAC WaCT Data Portal](https://www.ccacoalition.org/resources/waste-wise-cities-wact-data-portal)
- **Wasteaware Benchmark Indicators (WABI):** [Wasteaware Tools](https://wasteaware.org/resources/tools/)
- **ISO 59000 Circular Economy Series:** [ISO 59004/59010/59020/59014/59040 Guide](https://www.repax.io/blog/iso-59004-circular-economy-explained) · [ISO 59014 Secondary Materials & Fair Labor](https://www.wrforum.org/news/iso-59014-setting-a-new-standard-for-sustainability-and-traceability-in-secondary-materials/)
- **openLCA JSON-LD Schema:** [GreenDelta olca-schema](https://greendelta.github.io/olca-schema/) · [UNEP Life Cycle Initiative Data Formats](https://helpdesk.lifecycleinitiative.org/distribution/data-formats/)
- **EU LoW / Basel / R & D Operation Codes:** [Eurostat Waste Shipment Statistics](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Waste_shipment_statistics) · [R & D Codes Guide](https://carriernote.co.uk/resources/tools/disposal-recovery-codes)
- **BONSAI-IO Make & Use Tables:** [BONSAI Methodology](https://hybrid-sut-bonsamurais-bonsai-build-cc0e2d2fdb158dc91033ff98066.gitlab.io/methodology.html)
- **Nordic Waste Pictogram System (Eupicto):** [Eupicto Home](https://www.eupicto.com/) · [Design Guidelines PDF](https://www.eupicto.com/media/flll055m/eupicto_design-guidelines-for-packaging.pdf) · [Nordic Council Publication](https://www.norden.org/en/publication/common-waste-sorting-symbols-nordic-countries)
- **ISOTYPE (Otto & Marie Neurath):** [Stanford Encyclopedia — Visual Education](https://plato.stanford.edu/entries/neurath/visual-education.html)
