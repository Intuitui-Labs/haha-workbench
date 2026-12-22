# HAHA Workbench — Intent & First Principles

> **HAHA = Human → Agent → Human → Agent**
>
> **Status:** Active intent ratified via `/grill-me` on `2026-12-22`. Completely decoupled from the origin seed archived under [`archive/seed-origin/`](archive/seed-origin/).

---

## 1. The Real Problem We Keep Re-Implementing

Across your local projects, the same pattern keeps reappearing:
- **Placid** was the *SDLC roles & software-factory* instance.
- **Sovereign Dev Portal (`C:\x:4242`)** is the *Internal Developer Portal (IDP)* instance.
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

1. **Over-consolidation kills momentum:** Packing LinkML + RDF/Oxigraph + SHACL + Alloy 6 + CUE + GoRules ZEN + PySD + Bun + Node + Python + 3 UI frameworks (React/Svelte/Solid) into one repo buried the core loop under infrastructure.
2. **Scale honesty matters:** `@xyflow/react` DOM nodes degrade past ~300–500 nodes. Large graphs and datasets must project cleanly to `Matrix/Table` (and optional Canvas2D/WebGL views later) instead of melting the DOM.
3. **Read-heavy gates ≠ steering:** Placid defaulted to `GRAPH_ALLOW_MUTATIONS=false` with zero layout pin-locks and zero ID-anchored human nudges. Humans need *fast visual steering*, not just approval gates.
4. **High friction causes agent bypass:** In `observed-process-bypass.md`, the agent *knew* the canonical workflow and still routed around it into a parallel CLI ledger. **HAHA must use low-friction rails + verifiable receipts**, never a bureaucratic cathedral.

---

## 4. Non-Negotiable Architectural Principles

1. **Zero Domain Coupling:** No waste, SDLC, IDP, or single-domain concept lives inside core or starter proof boundaries. Everything is a pluggable module/adapter.
2. **Real Hexagonal Ports (No Ceremonial Wrappers):** Core (`/core`, `/ports`) has **zero external runtime dependencies**. Every external dependency sits behind a capability-shaped port owned by HAHA — including **Standard Schema v1** (`ISchemaValidator`), so Zod, Valibot, ArkType, JSON Schema, or pure TS swap cleanly. **Every v0.1 port ships with ≥2 real adapters** to prove swappability.
3. **Tree-Shakable Umbrella Package:** One flagship package (`@intuitui-labs/haha-workbench`) with `"sideEffects": false` and clean subpath exports (`/core`, `/ports`, `/schema`, `/patch`, `/diff`, `/nudges`, `/layout`, `/adapters`, `/runtime`, `/canvas`, `/cli`, `/mcp`). A pure math/QCA consumer **never** pulls in React, `@xyflow/react`, `elkjs`, or Node `fs`.
4. **Minimal Kernel IR (Envelope + 3 Payload Kinds):** Avoid bloated ontologies. Wrap `Graph | Table/Relation | Field/State` in an optional `ArtifactEnvelope` (`observer?`, `time?`, `confidence?`, `evidence[]`, `source?`), keeping geometry (`layout.json`) and feedback (`nudges.json`) as separate plain Git files.
5. **Reuse Before Rewriting (Portal Lego Synergy):** Configure `portal.config.json` for `haha-workbench` immediately, and vendor Portal's proven zero-dep Lego bricks (`auditPin.js`, `sidePanel.js`, `theme.css`) behind HAHA's hexagonal ports — while keeping HAHA 100% runnable standalone without `C:\x` running.
6. **Low-Friction Enforcement + Receipts:** Single CLI/MCP entry, portable `SKILL.md`, atomic batch patches with `inverseOps`, deterministic hash receipts on `validate`/`diff`/`resolve_nudge` — zero ceremony on quick reads.

---

## 5. End-State Vision

Over time, **Portal (IDP)**, **Placid (SDLC)**, **Theory/Math/QCA**, and ad-hoc dashboards stop being separate bespoke apps and become **thin workbenches, modules, codecs, and views running on top of `HAHA Workbench`**.
