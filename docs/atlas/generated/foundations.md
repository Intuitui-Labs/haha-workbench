# Provisional Foundations Registry (`G1–G19`)

> AUTO-GENERATED from `ontology/foundations/` (`0.1.0-provisional`, status: `provisional`) — DO NOT HAND-EDIT.

## Gap & Solution Matrix
| ID | Phase | Domain | Status | Evidence | Title | Layer I Target | Dogfood Target |
| --- | :-: | --- | --- | --- | --- | --- | --- |
| `G1` | P1 | `order_lattice` | `provisional` | `unverified_seed` | Order, Poset, Semilattice & Bounded Lattice (Hasse reduction) | `src/foundations/order.ts, src/foundations/lattice.ts` | D1-D5 & atlasGraph transitive reduction; ConfidenceLevel weakest-link meet. |
| `G2` | P1 | `order_lattice` | `provisional` | `unverified_seed` | Bilattice & Belnap 4-Valued Algebra (<=t truth x <=k knowledge) | `src/foundations/bilattice.ts` | scripts/sensemaking/check-sensemaking.mjs conflict propagation. |
| `G3` | P1 | `order_lattice` | `provisional` | `unverified_seed` | Formal Concept Analysis (FCA) & Galois Connection | `src/foundations/fca.ts` | Derive concept lattice from qca-sets truth tables & verification-tools facet matrix. |
| `G4` | P2 | `provenance_events` | `provisional` | `unverified_seed` | Unified Provenance (W3C PROV-O core + lineage traversal) | `src/foundations/prov.ts` | Lift ontology/imported/*.receipt.json, patch.ts batches, and oa:Annotation into PROV-O JSON-LD. |
| `G5` | P2 | `provenance_events` | `provisional` | `unverified_seed` | Ground Event vs. Partial Record & (Time, Space, Actor) Tuple | `src/foundations/events.ts` | Separate raw pipeline snapshots from curated partial arena records & timeline.ts. |
| `G6` | P2 | `provenance_events` | `provisional` | `unverified_seed` | Directional Time: Forward (Uncrystallized) vs. Rewind (Crystallized) | `src/foundations/events.ts` | Tag stock-flow & timeline projections so future horizons cannot claim crystallized certainty. |
| `G7` | P2 | `provenance_events` | `provisional` | `unverified_seed` | Asymmetric Observer Memory (A->B != B->A) & Unknown vs. Zero | `src/foundations/perspectives.ts` | Compare multi-source pipeline views of the same tool without erasing asymmetry. |
| `G8` | P3 | `semantics_mereology` | `provisional` | `unverified_seed` | Formal Relation Algebra & Graph Semantics | `src/foundations/semantics.ts` | Validate GraphPayload, atlasGraph.ts, and ontology/workbench/workbench.cue edges. |
| `G9` | P3 | `semantics_mereology` | `provisional` | `unverified_seed` | Mereology (Part-Whole Subtypes: component/member/portion/contained/role/coarse_grain) | `src/foundations/mereology.ts` | Distinguish HAHA L0-L3 containment vs. cartridge membership vs. rollup edges. |
| `G10` | P3 | `semantics_mereology` | `provisional` | `unverified_seed` | BFO-lite Entity Kinds (continuant / relational_system / occurrent / record / symbolic_carrier) | `src/foundations/semantics.ts` | Classify HAHA files, running workbenches, patch batches, receipts, and skins. |
| `G11` | P3 | `semantics_mereology` | `provisional` | `unverified_seed` | Ontogeny (Developmental Lifecycle) != Ontology (Structural Types) | `src/foundations/semantics.ts` | Track component/arena lifecycle separately from D1-D5 and L0-L3. |
| `G12` | P3 | `semantics_mereology` | `provisional` | `unverified_seed` | 5-Layer Semantic Stack + 4 Diagnostic Metrics + Contextual Predicates | `src/foundations/semanticStack.ts` | Map HAHA's own 5-layer stack & enforce contextDimensions on relational predicates. |
| `G13` | P4 | `semiotics_visual` | `provisional` | `unverified_seed` | Semiotics (Morris: Syntactics/Semantics/Pragmatics) + Peirce + Bertin Channel Rules | `src/foundations/semiotics.ts` | Audit all 3 real skins (waste-illustrated, knowledge-craft, engineering-blueprint) + NudgeAction pins. |
| `G14` | P4 | `semiotics_visual` | `provisional` | `unverified_seed` | Umwelt / Perceptive-Range Framing & Multiscale Coarse-Graining | `src/foundations/semiotics.ts` | Annotate Atlas/Skinned views with range + droppedDetail while keeping background state live. |
| `G15` | P5 | `dynamics_units` | `provisional` | `unverified_seed` | Units & 3 Distinct Rate Kinds (split_share / pass_through_efficiency / velocity_delay) | `src/foundations/units.ts` | Validate stock-flow rates in examples/waste-design-demo and examples/system-loop. |
| `G16` | P5 | `order_lattice` | `provisional` | `unverified_seed` | Query-as-Lattice-Projection (DB / API / UI tap share one LatticeQuery) | `src/foundations/query.ts` | Unify atlas lookup & atlasGraph scope slicing behind LatticeQuery. |
| `G17` | P5 | `morphisms_argumentation` | `provisional` | `unverified_seed` | Defeasible Argumentation & Conditional Causality (Toulmin + Dung + INUS-style context) | `src/foundations/argumentation.ts` | Evaluate verification-tools-sense.cue conflicts & trade-offs into grounded extensions. |
| `G18` | P5 | `morphisms_argumentation` | `provisional` | `unverified_seed` | Morphisms & Preserved-vs-Dropped Strength Contract (Analogy -> Isomorphism) | `src/foundations/morphisms.ts` | Codify Callstack/Expo<->HAHA, skinScene SSR<->DOM, atlas.cue<->pySHACL homomorphisms. |
| `G19` | P4 | `semiotics_visual` | `provisional` | `unverified_seed` | Pragmatic Contract (purpose, forWhom, nonClaims — Coordination Tool != Master Theory) | `src/foundations/semiotics.ts` | Require pragmatics metadata on exported views/skins/reports. |

## Legacy Meta / Foundation Audit
| ID | Path | Verdict | Action |
| --- | --- | --- | --- |
| `audit:ikea-doc` | `docs/ikea_modular_cybernetic_workbench.md` | `early_vision_doc` | Keep as historical vision context; superseded in code by INTENT.md, src/core/, and ontology/foundations/. |
| `audit:meta-kernel-fixture` | `tests/fixtures/meta-kernel.linkml.yaml` | `fixture_only` | Keep strictly as a YamlOntologyCodec test fixture; do not promote as foundation schema. |
| `audit:meta-registry` | `ontology/meta/registry.cue` | `active_reused` | Reuse directly via CUE import in ontology/foundations/. |
| `audit:meta-verification-doc` | `docs/atlas/meta-verification-arena.md` | `partially_stale` | Refresh stale prose lines during Phase 0/6 cleanup; canonical tool state stays in ontology/arenas/verification-tools.cue. |

## Disjointness Rules
| ID | Left | Right | Enforced By |
| --- | --- | --- | --- |
| `disjoint:continuant-vs-system` | continuant (persistent entity) | relational_system (role-stabilized pattern) | `ontology/foundations/semantics.cue` |
| `disjoint:event-vs-record` | ground_event | captured_record | `ontology/foundations/layers.cue` |
| `disjoint:forward-vs-rewind` | forward (uncrystallized horizon) | rewind (crystallized past trace) | `ontology/foundations/layers.cue` |
| `disjoint:ontology-vs-ontogeny` | Ontology (structural types & invariants) | Ontogeny (developmental lifecycle over elapsed time) | `ontology/foundations/semantics.cue` |
| `disjoint:semantics-vs-semiotics` | Semantics (sign <-> referent/meaning) | Semiotics (syntactics + semantics + pragmatics) | `ontology/foundations/semiotics.cue` |

## Seed Morphisms (Preserved vs. Dropped)
| ID | Strength | Preserved | Dropped |
| --- | --- | --- | --- |
| `morph:cue-to-shacl` | `homomorphism` | entity IDs & typed IRIs; required properties & nonClaims; D1-D5 SKOS links | CUE evalv3 conditional unification & closed-world negation; disjunction rules not mirrored in Turtle shapes |
| `morph:expo-haha` | `homomorphism` | spec -> IR -> live visual surface -> annotate -> patch loop; theme/skin vs state separation; ID-anchored feedback | pixel fidelity & native OS APIs; touch gestures & frame timing; UI-as-product |
| `morph:skinscene-ssr-dom` | `homomorphism` | node geometry & cubic edge midpoints; 4-channel marks/postures/counts/ink; layout coordinates | React interactivity & popover state machine; DOM event listeners |
