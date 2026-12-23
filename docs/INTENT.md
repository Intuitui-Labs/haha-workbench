# HAHA Workbench — Intent & First Principles

> **HAHA = Human → Agent → Human → Agent**
>
> **Status:** Active intent ratified via `/grill-me` on `2026-12-22`. Completely decoupled from the origin seed archived under [`archive/seed-origin/`](archive/seed-origin/).

---

## 1. The Real Problem We Keep Re-Implementing

Across your local projects, the same pattern keeps reappearing:
- **Placid** was the *SDLC roles & software-factory* instance.
- **Sovereign Dev Portal (`C:\x:4242`)** is a read-only *Portal* UI surface inside the **Internal Developer Platform (IDP)** instance.
- **Theory Workbench / new math work (set theory, QCA)** are *formal-reasoning & runnable-model* instances.
- **One-off HTML dashboards** (`strategy_dashboard.html`, `rn-terrain/DASHBOARD.html`, `PACKAGES.html`, specimen pages) were *quick-look* instances.

Each project rebuilt the same plumbing from scratch: canvas, tables/matrices, comments/pins, side-panel inspection, search, schema validation, layout, export, CLI, and MCP.

---

## 2. What HAHA Workbench Actually Is

**The general, domain-free, deterministic, executable middle ground between human prompting and agent CLI.**

- **Prompting alone** is expressive for humans, but fuzzy and unenforceable.
- **CLIs & structured specs alone** are exact for agents, but opaque and tedious for humans.
- **HAHA Workbench** sits between them: **one reusable substrate** where structured models (graphs, tables/relations, truth tables, set memberships, code topology, dynamical fields) are:
  1. **Visually inspectable & steerable by humans** (drag-to-pin, select, comment, stage edits, compare diffs, approve/reject),
  2. **Deterministically validated, patched & runnable by agents** (CLI + MCP + atomic undo + verifiable receipts), and
  3. **Composable by design** — future domains (IDP, SDLC, VSM, bond graphs, EM fields, bitemporal geo, QCA/set theory) plug on top as workbenches and modules without modifying the kernel or duplicating plumbing.

---

## 3. Lessons Learned From Placid (Why It Stalled — Never Repeat)

From `placid`'s real history (3 commits over 5 days before stalling on `2026-11-27`, `phase-1-1` challenge doc, `stage-1-closure-report.md`, and `observed-process-bypass.md`):

1. **Execution discipline beats rushing across layers:** Placid did **not** stall because the scope or stack was too ambitious — it stalled from a mix of **hurried work, weak initial design, clumsy skills, lower-tier models, and commanding agents to work across multiple layers at once** (running the meta/architecture layer and the implementation layer simultaneously). **Placid will still be built properly over time**, layer by layer, with clear design and skills.
2. **Scale honesty matters:** `@xyflow/react` DOM nodes degrade past ~300–500 nodes. Large graphs and datasets must project cleanly to `Matrix/Table` (and optional Canvas2D/WebGL views later) instead of melting the DOM.
3. **Read-heavy gates ≠ steering:** Placid defaulted to `GRAPH_ALLOW_MUTATIONS=false` with zero layout pin-locks and zero ID-anchored human nudges. Humans need *fast visual steering*, not just approval gates.
4. **High friction causes agent bypass:** In `observed-process-bypass.md`, the agent *knew* the canonical workflow and still routed around it into a parallel CLI ledger. **HAHA must use low-friction rails + verifiable receipts**, never a bureaucratic cathedral.

> **Current Operating Scope (`2026-12-22`):** HAHA Workbench is currently **for you and your agents only** (no public sharing, auth, or live multi-user SaaS required right now). Whatever is built inside it must stay **exportable to common corporate and open-source formats appropriate to the context** (e.g., `.xlsx`, CSV, SVG, PDF, JSON, YAML, Mermaid, `.canvas`, domain-standard XML/GeoJSON) rather than staying trapped in a custom format.

---

## 4. Non-Negotiable Architectural Principles

1. **Zero Domain Coupling:** No waste, SDLC, IDP, or single-domain concept lives inside core or starter proof boundaries. Everything is a pluggable module/adapter.
2. **Real Hexagonal Ports (No Ceremonial Wrappers):** Core (`/core`, `/ports`) has **zero external runtime dependencies**. Every external dependency sits behind a capability-shaped port owned by HAHA — including **Standard Schema v1** (`ISchemaValidator`), so Zod, Valibot, ArkType, JSON Schema, or pure TS swap cleanly. **Every v0.1 port ships with ≥2 real adapters** to prove swappability.
3. **Tree-Shakable Umbrella Package:** One flagship package (`@intuitui-labs/haha-workbench`) with `"sideEffects": false` and clean subpath exports (`/core`, `/ports`, `/schema`, `/patch`, `/diff`, `/nudges`, `/layout`, `/adapters`, `/runtime`, `/canvas`, `/cli`, `/mcp`). A pure math/QCA consumer **never** pulls in React, `@xyflow/react`, `elkjs`, or Node `fs`.
4. **Minimal Kernel IR (Envelope + 3 Payload Kinds):** Avoid bloated ontologies. Wrap `Graph | Table/Relation | Field/State` in an optional `ArtifactEnvelope` (`observer?`, `time?`, `confidence?`, `evidence[]`, `source?`), keeping geometry (`layout.json`) and feedback (`nudges.json`) as separate plain Git files.
5. **Reuse Before Rewriting (Portal Lego Synergy):** Configure `portal.config.json` for `haha-workbench` immediately, and vendor Portal's proven zero-dep Lego bricks (`auditPin.js`, `sidePanel.js`, `theme.css`) behind HAHA's hexagonal ports — while keeping HAHA 100% runnable standalone without `C:\x` running.
6. **Low-Friction Enforcement + Receipts:** Single CLI/MCP entry, portable `SKILL.md`, atomic batch patches with `inverseOps`, deterministic hash receipts on `validate`/`diff`/`resolve_nudge` — zero ceremony on quick reads.
7. **Know the Terrain First (Reference Atlas ≠ Code Bloat):** A lean codebase must **not** mean a blind mind. Each workbench should carry a distilled, Wikipedia-style **Reference Atlas** (surfaced from its `ℹ` docs page and/or `docs/atlas/`) covering what exists in the world, standard DSLs, corporate/OSS export formats, **formal strength ladders**, and precautions — *before* anything is implemented.
   - **Why (*The "Isomorphism vs. Functor" Precaution*):** When exploring across unfamiliar domains (e.g., mapping electromagnetism patterns onto education), an AI handing out one overly strong word (*"isomorphism"*) triggers endless pushback and hedging when the real discipline offers a ladder of precise terms (*analogy/metaphor → homomorphism → functor → natural transformation → isomorphism/equivalence*). Knowing the names, intensities, neighbors, and caveats **first** lets both human and agent choose the right concept, DSL, or import before writing code or building a canvas.

---

## 5. How the Name & Visual-Verification Loop Emerged (`2026-12-23`)

**HAHA = Human → Agent → Human → Agent.** It captures the actual friction-driven arc behind this repo:
1. **Prompting alone** worked quickly, but lacked constraints and repeatability.
2. **Adding ontologies & CLIs** gave agents exact rails, but left humans staring at opaque specs without dashboards or soul.
3. **Decoupling standard modeling IR from swappable `VisualSkin`s** let any domain supply its own illustrated icons, palettes, and bilingual labels while keeping `src/core` and `src/export` 100% domain-free (illustrated in `examples/waste-design-demo/` using real v2 actor icons vs. an engineering blueprint skin).
4. **Adding time, animation & anchored `oa:Annotation` comments** (`stock-flow`, bitemporal `world_changed` vs. `correction` logs, CVD-safe per-action pins) plus **dual-port verification** (`CUE` closed-world ↔ `pySHACL + rdflib` closed-shape RDF; `ArchUnitTS` ↔ `dependency-cruiser`) made the loop inspectable and falsifiable on both sides.

### The Callstack / Expo Homomorphism (`analogical` — NOT an isomorphism)

Mobile ecosystems such as **Expo** and **Callstack** verify apps by rendering live code inside simulators so humans and agents can inspect visual state, catch regressions, and iterate. HAHA Workbench exhibits a **structure-preserving homomorphism** with that loop:

- **Preserved structure:**
  - *Spec → Executable IR → Live rendered surface (over time) → Human/Agent inspects, annotates, compares diffs, patches → Repeat.*
  - **Skin vs. state separation:** swappable visual themes over canonical underlying state.
  - **ID-anchored feedback:** screen/component anchors in mobile QA correspond to `node:*` / `edge:*` W3C `oa:Annotation` anchors with verifiable patch receipts in HAHA.
- **Dropped structure (why it is *not* an isomorphism):**
  - Mobile simulators verify **pixel fidelity, OS native APIs, touch gestures, and frame performance** — there, the **UI is the product**.
  - HAHA verifies **epistemic honesty, schema/graph constraints, conservation laws, and human↔agent steering** — here, the **skin is disposable** and the **model + receipts are the product**.
  - HAHA's offline HTML stage is a deterministic IR simulator/projection, not a native device emulator.

---

## 6. Four Epistemic Functions & Non-Placebo Verification

Every knowledge arena managed under `ontology/` (`verification-tools`, `modeling-systems`, and future domains) tracks:
1. **What** — poly-hierarchical `D1–D5` taxonomy & facets (`ontology/arenas/`).
2. **Where** — upstream source metaregistry with explicit `doesNotCover` (`ontology/sources/sources.cue`).
3. **How** — retrieval/discovery adapters with receipts (`scripts/pipeline/`; *fetching known IDs ≠ discovering unknown items*).
4. **Make Sense (`4A` + `4B`)** — mechanical field provenance & detected conflicts emitted by code (`4A`) separated from sparse, human/decision-scoped trade-offs and traces (`4B`).

---

## 7. End-State Vision

Over time, **Portal (IDP)**, **Placid (SDLC)**, **Theory/Math/QCA**, and ad-hoc dashboards stop being separate bespoke apps and become **thin workbenches, modules, codecs, swappable skins, and views running on top of `HAHA Workbench`**.

