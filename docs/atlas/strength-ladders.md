# Cross-Domain Strength Ladders ("Don't Confuse With")

> **Origin — The "Isomorphism vs. Functor" Precaution (`2026-12-22`):**
> When mapping electromagnetism patterns onto education, an AI handed over *"isomorphism"* — too strong a word — triggering months of pushback and verbal hedging (*"isomorph, as analogy..."*) before neighboring terms like **functor** surfaced. Always check **which rung of the ladder** a claim actually sits on *before* prompting, writing specs, or building models.

---

## 1. Cross-Domain Mapping Strength *(General · Education · Math)*

| Rung | Term | Exact Claim | Best Use | Watch-Out |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Metaphor / Analogy** | Surface or intuitive resemblance | Storytelling, intuition | Don't derive theorems from it |
| 2 | **Structural Correspondence** | Named roles & relations loosely align | Early cross-domain canvases | Name what *doesn't* carry over |
| 3 | **Homomorphism** | One-way structure-preserving map (may merge/lose detail) | Abstraction, coarse-graining | Not reversible |
| 4 | **Functor** | Preserves objects **and** composable arrows/transitions | Mapping processes across domains | Doesn't require 1-to-1 bijection |
| 5 | **Adjunction / Galois Connection** | Best approximate round-trip between rich & simplified domains | Abstraction ⇄ concretization | Check what's lost in the round-trip |
| 6 | **Natural Transformation** | Systematic translation between two functors/lenses | Comparing competing mappings | Must commute cleanly |
| 7 | **Isomorphism / Equivalence** | Strict, reversible, lossless 1-to-1 structural identity | Pure math / exact encodings | Only claim if you can construct the inverse |

## 2. Knowledge Organization Ladder *(Ontology · Canvas)*

`Folksonomy / Tags` → `Glossary / Controlled Vocabulary` → `Taxonomy` → `Schema (JSON Schema / LinkML / ERD)` → `Knowledge Graph (RDF / Property Graph)` → `Formal Ontology (OWL / Logic)` → `Meta-Model (KerML / Meta-Kernel)`

- **Precaution:** Don't call a flat JSON config an "ontology," and prefer closed-world validation (JSON Schema / Zod / SHACL) over open-world OWL inference when you want strict error checks.

## 3. Process Modeling Ladder *(Business · Operations)*

`SOP Narrative` → `Swimlane / Flowchart` → `Value Stream Map (VSM)` → `BPMN 2.0 (Semantic + DI)` → `OCEL 2.0 Object-Centric Event Log`

- **Precaution:** Separate **As-Is Observed** reality from **To-Be Target** SOPs. Single-case BPMN breaks on many-to-many physical flows (use OCEL 2.0 there).

## 4. Diagram Rigor Ladder *(Canvas · All Domains)*

`Freehand Sketch` → `Informal Diagram` → `Notational Diagram` → `Schema-Backed Model` → `Executable / Simulated Model`

## 5. Software Abstraction Ladder *(IDP · Placid)*

`Directory / File Map` → `Context / Container Map (C4)` → `Typed Dependency Graph / DSM` → `Contract Spec (OpenAPI / Schema / Statechart)` → `Formal Invariant Model (Alloy / TLA+)`

- **Precaution:** Work one layer at a time (meta/design ≠ implementation in the same hurried agent prompt).

## 6. Field Data Credibility Ladder *(Waste / MFA · Empirical Research)*

`Unknown / Gap` → `Estimated / Literature` → `Surveyed / Interviewed` → `Observed / Measured` → `Reconciled (STAN)`

## 7. Temporal Tracking Ladder *(Bitemporal Geo · Audits)*

`Static Snapshot` → `Version History (recorded_time)` → `Valid-Time Series (valid_time)` → `Bitemporal (valid_time × recorded_time)`

## 8. Decision Rigor Ladder *(Evaluation & Decisions · `openeval`)*

`Opinion / Gut Feel` → `Pros & Cons List` → `Weighted Rubric / Pugh Matrix` → `Participatory MCDA (AHP / Outranking)` → `Pareto & Sensitivity Analysis`

- **Precaution:** Hidden weights turn evaluations into disguised advocacy; test when recommendations flip.

## 9. Design System Rigor Ladder *(Design, A11y & Publishing · `a11y-gate`)*

`Subjective Styling` → `Brand / Poster Guide` → `Tokenized Design System (W3C DTCG / CSS)` → `Dual-Encoded Accessible Kit (CVD / Print)` → `Automated CI Gate (a11y-gate / APCA)`
