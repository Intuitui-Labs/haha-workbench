# Plan 03 — Proper Ontology Renderer & Hierarchical Asymmetric DAG

> **Addresses:** `note_1797940188595` (YAML ontology render, reusing existing assets, NOT flat side-by-side boxes — hierarchical, encapsulable, different level sizes, directed asymmetric edges, DAG, etc.).
> **Depends on:** Plan 01 (fluid viewport). Powers the `ontology` and `placid` workbenches in Plan 02.

---

## 1. Existing Assets We Can Reuse Right Now (Explored on Disk)
- **Real LinkML & Pack YAML files ready to test against:**
  - `C:\projects\placid\ontology\meta-kernel.linkml.yaml` (`Holon`, `Relator`, `Stock`, `Flow`, `KnowledgeAtom`, `Ruling`, `ImpactEdge`)
  - `C:\projects\placid\ontology\packs\{placid,sdlc,business-erp}\*.pack.yaml`
  - `C:\x\docs\architecture\ontology\{deps,gurudevi,knowledge-organization,edlove-reality}.linkml.yaml`
  - `C:\x\docs\architecture\ontology\instances\deps-map.yaml` (`206 KB`)
- **Proven layout & edge concepts to harvest from `placid` (without importing Bun/Svelte/Solid/Oxigraph):**
  - `C:\projects\placid\src\canvas-core\layout.ts` (`dag-lr`, `dag-tb`, `nested-wbs`, `swimlanes`, `radial-tree` arrangements!)
  - `C:\projects\placid\src\viewer\renderers\DsmMatrixView.tsx` (N×N matrix avoiding hairballs!)
- **New single dependency (strictly inside `src/adapters/codecs/` — ZERO in `/core`!):**
  - `yaml` (ISC/MIT, tiny pure-JS parser) — NOT in `placid/node_modules` yet, installed cleanly only behind `YamlOntologyCodec`.

---

## 2. Core Model Extensions (Backward-Compatible & Domain-Free!)

Keep `src/core/payloads.ts` tiny and domain-neutral — add only **structural hierarchy & edge semantics** (no ontology jargon forced onto general graphs!):

- **`GraphNode` additions (all optional):**
  - `level?: number` (`0` = macro domain/container, `1` = meso module/holon, `2` = micro atom/slot/property)
  - `archetype?: 'container' | 'entity' | 'relator' | 'stock' | 'flow' | 'atom' | 'rule' | 'enum' | 'slot'`
  - `collapsed?: boolean` (encapsulation: hide descendants inside container, show aggregated edge count badge!)
  - `weight?: number` (drives subtle proportional sizing by child count or degree!)
- **`GraphEdge` additions (all optional):**
  - `semantic?: 'inherits' | 'part_of' | 'defines' | 'constrains' | 'derives' | 'depends_on' | 'governs' | 'relates' | 'coarse_grains_to'`
  - `directed?: boolean` (`true` by default; `asymmetric` visual cue!)
  - `bidir?: boolean` (explicit reciprocal edge styling, distinct from one-way!)
  - `cardinality?: string` (e.g. `"1..*"`, `"0..1"`!)

---

## 3. Real `YamlOntologyCodec` (`src/adapters/codecs/YamlOntologyCodec.ts`)

Supports **both** real YAML ontology shapes automatically behind `ICodecPort`:
1. **LinkML schema (`classes`, `slots`, `enums`, `is_a`, `mixins`, `range`, `multivalued`):**
   - `classes` → `level: 0` or `1` `entity` nodes (with `is_a` → `inherits` directed edges, `slots` → `level: 2` child/slot attributes or encapsulated cards, `range` pointing to another class → asymmetric `relates` typed edge with `cardinality`!).
   - `enums` → distinct compact `enum` nodes.
2. **Meta-Atlas Pack YAML (`rungs`, `holons`, `relators`, `stocks`, `flows`, `atoms`, `rulings`, `impact_edges`):**
   - `rungs` → `level: 0` macro swimlane/container nodes.
   - `holons` → `level: 1` nested inside `parent_id` or `rung_id` (variable sizes scaled by descendant count!).
   - `relators` → diamond/pill `relator` nodes with asymmetric edges to `participant_ids`.
   - `impact_edges` → typed directed edges (`DEFINES`, `CONSTRAINS`, `DERIVES`, `DEPENDS_ON`, `PART_OF`, `GOVERNS`, `COARSE_GRAINS_TO`).

---

## 4. Distinct Visual Grammar & Multi-Level Layout (`src/cartridges/ontology-dag/` + `GraphView` Upgrade)

1. **Variable Level Sizes (NOT flat 210×76 boxes!):**
   - Level 0 (Macro container / Rung): spacious dashed/tinted encapsulation frame sized dynamically from enclosed children (with **Collapse / Expand `▸`/`▾` button** showing child count badge!).
   - Level 1 (Entity / Holon / Class): medium card with archetype glyph, header band, subtle slot preview, and degree/children count.
   - Level 2 (Atom / Slot / Rule): compact chip/row so dense hierarchies stay scannable!
   - Relators: distinct asymmetric pill/diamond shape visually separating *relations-as-objects* from *entities*.
2. **Directed Asymmetric Edge Grammar (custom SVG `<defs>` markers in React Flow):**
   - `inherits` (`is_a`): hollow triangle arrowhead, solid stroke.
   - `part_of`: filled/hollow diamond marker at whole end.
   - `constrains` / `governs`: dashed stroke + perpendicular bar/accent arrow.
   - `derives` / `coarse_grains_to`: dotted/double stroke + open chevron arrow.
   - `depends_on`: solid weighted arrow.
   - Offset parallel multi-edges cleanly so `A → B (defines)` and `B → A (constrains)` **never overlap into one line!**
3. **Arrangement Switcher (upgrading `ElkLayoutAdapter`):**
   - `DAG (Left → Right)` · `DAG (Top → Bottom)` · `Nested Compound (Encapsulated)` · `Swimlanes (by Level/Rung)` · `DSM Matrix` (auto-suggested when visible nodes `> 300`, also manually toggleable anytime!).
4. **Encapsulation Drill-Down:**
   - Double-click any container/group to **zoom/focus inside** (breadcrumb trail at top: `Root › Subsystem › Module`).
   - Toggle `Collapse` on any container to summarize its subtree + roll up crossing edges as weighted macro-edges (`×N` badge!).
5. **Dual View:** Show a **YAML Source Drawer** (read-only or editable live via `SidePanel`!) synced with the visual ontology graph.

---

## 5. Verification Gates
1. Load **3 real YAML files** directly from disk via CLI `haha import` & Web UI with zero hand-conversion:
   - `C:\projects\placid\ontology\meta-kernel.linkml.yaml`
   - `C:\projects\placid\ontology\packs\sdlc\sdlc.pack.yaml`
   - `C:\x\docs\architecture\ontology\deps.linkml.yaml`
2. Verify in Vitest: nested `parentId` hierarchy preserved, `is_a` → `inherits`, slot `range` → asymmetric typed edge with cardinality, subtree collapse rolls up crossing edges cleanly, `purity.test.ts` confirms `yaml` stays strictly inside `dist/adapters/codecs` (NOT in `dist/core` or `dist/ports`!).
3. Verify in live browser: different level sizes clearly visible, hollow triangle vs dashed vs solid edges distinguishable, collapse/expand toggles cleanly, and switching `DAG LR` ↔ `DAG TB` ↔ `DSM Matrix` works with zero console errors.
