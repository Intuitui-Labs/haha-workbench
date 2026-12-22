# HAHA Workbench — Multi-Plan Roadmap (Post-Exploration, `2026-12-22`)

Rather than cramming 4 distinct architectural upgrades into one fragile mega-plan, the work surfaced by your 4 live `auditPin.js` comments and our `C:\x` + `C:\projects` disk exploration is split into **4 independent, sequenced plans**.

---

## 1. Your Logic & Rationale — In My Own Words (`note_1797940092771`)

What you're actually designing is **a modular workbench OS where you switch *modes of thought*, not apps:**
- One moment you're sketching a general diagram (**Canvas**); the next you're running a set-theoretic proof (**Math & Sets**); the next you're modeling nested conceptual structures (**Ontology**); the next you're inspecting repo health/deps (**IDP**); the next you're reviewing code topology & specs (**Placid / SDLC**).
- In real work, those modes **overlap** (`IDP + Placid`, `Ontology + Math`, `Canvas + Cybernetics Frame`). So you don't want 5 isolated apps, *and* you don't want 1 rigid monolith with 40 cluttered tabs.
- You want **one calm shell** where **composable Workbench Profiles** live inside the **`☰` menu** — pick one, or **toggle two together**, and the shell mounts only the matching cartridges, codecs, views, and commands.

That matches the exact Lesson from Placid: *same small substrate underneath, zero duplicate plumbing, zero forced bloat when a mode isn't active.*

---

## 2. Comment-to-Plan Traceability

| Audit Pin ID | Target | Verbatim Comment Summary | Plan |
| :--- | :--- | :--- | :--- |
| `note_1797939916988` | `button.haha-tray-tab.active` | *"how to this full buttom tab cooalpse can find it"* | [Plan 01 — Viewport Shell & Collapse](01-viewport-shell-and-collapse.md) |
| `note_1797939991835` | `header.haha-topbar` | *"total page seems unaware of viewport size… proportionate, not hardcoded sizes"* | [Plan 01 — Viewport Shell & Collapse](01-viewport-shell-and-collapse.md) |
| `note_1797940092771` | `div.ui-drawer-head` (`☰`) | *"add idp, placid, canvas, math… different workbenches… combine things… real implementations"* | [Plan 02 — Composable Workbenches](02-composable-workbenches.md) |
| `note_1797940188595` | `div.ui-section-head` | *"ontology render (yaml)… hierarchical, encapsulable, different level sizes, directed asymmetric edges, DAG"* | [Plan 03 — Ontology & Hierarchical DAG](03-ontology-and-hierarchical-dag.md) |
| *(Chat request)* | `C:\x` + `C:\projects` | *"explore HTML dashboards & scripts… consolidate what's viable"* | [Plan 04 — Tier 1 Dashboard Unification](04-tier1-dashboard-unification.md) |

---

## 3. Recommended Execution Order

```mermaid
flowchart LR
    P1["Plan 01: Viewport & Collapse<br/>(Fastest daily UX win)"]
    P3["Plan 03: Ontology & Hierarchical DAG<br/>(YAML codec + nested levels + typed edges)"]
    P2["Plan 02: Composable Workbenches<br/>(Canvas · Math · Ontology · IDP · Placid)"]
    P4["Plan 04: Tier 1 Dashboard Unification<br/>(Retire bespoke HTML reports)"]

    P1 --> P3 --> P2 --> P4
```

- **Start with Plan 01** (`~1 small session`): fixes viewport proportionality, `ResizeObserver` canvas scaling, draggable splitter, and obvious tray collapse immediately.
- **Next Plan 03**: gives **Ontology** and **Placid** real hierarchical rendering, YAML/LinkML ingestion, variable level sizes, and directed asymmetric edges before bundling them into Workbench Profiles.
- **Then Plan 02**: introduces declarative `WorkbenchProfile` configs + multi-select composition inside `☰` menu, wiring **real** implementations for all 5 workbenches (Canvas, Math & Sets, Ontology, IDP, Placid).
- **Then Plan 04**: migrates the 8 measured standalone HTML dashboards into JSON-backed HAHA codecs/views and retires the old HTML dumps cleanly.
