---
name: visual-craft-pipeline
description: Enforce the 4-gate pipeline separating (1) Skeleton/Data & Standard Notation, (2) Spatial Composition, (3) Meaningful Dressing & Human Language + Nested Temporality & Motion, and (4) Interactive UI & Visual Inspection so human-facing visuals never ship as box-and-text dumps, leak internal IDs, or fake temporal meaning.
---

# Visual Craft Pipeline (4 Mandatory Gates + Queryable Manifest)

Never collapse data schemas, standard notations, spatial layout, visual dressing, nested calendar time, and animation playback into one pass. Every non-trivial dressed visual gets a decoupled `*.visual.json` manifest validated against `ontology/skins/craft.cue` and `src/core/visualCraft.ts`.

## Gate 1 — Skeleton (Data & Standard Notation)
- **Allowed:** Internal IDs (`school:demo-03`, `teacher:t08`), schema keys, `snake_case` enums, conservation laws, `null`/`∞`, standard notations (ISCED, CASE, UIS, UML, BPMN, etc.).
- **Forbidden:** Calling the skeleton "finished UI" or reusing `skeletonRef` as `dressing.artifactPath`.
- **Pass check:** `cue vet`, `vitest`, `pySHACL`.

## Gate 2 — Spatial Composition (Domain Metaphor & Rationale)
- **Required in `*.visual.json`:** `spatial.metaphor`, `spatial.archetype`, `spatial.regions[]`, and structured `spatial.rationale` (`whyChosen`, `preserves[]`, `doesNotClaim[]`, `rejectedAlternative`).
- **Forbidden:** Auto-stacked text boxes, generic bipartite row dumps, or vague placeholder rationales (`"TODO"`, `"looks good"`).
- **Pass check:** *If every word is blurred, does the spatial shape still communicate the problem?*

## Gate 3 — Dressing, Human Language, Nested Temporality & Motion
- **Disjoint time axes (never conflate):**
  1. **Nested calendar/cyclic time** (`src/core/temporalScale.ts`: `second → minute → hour → day → week(7d) → month → year` + anchored `domainCycles[]`).
  2. **Bitemporal record time** (`src/core/timeline.ts`: `validDate` vs `recordedDate`, linked via `linkedChangeEventIds[]`).
  3. **Playback / motion clock** (`motion.mode`: `none` | `ambient_only` | `data_driven`; `data_driven` **requires** `boundTimeLevel ∈ temporality.activeLevels` and `playbackDurationSec > 0`; `ambient_only` may **not** set `boundTimeLevel`).
- **Forbidden in human-facing copy:** Internal IDs (`prefix:slug`), `snake_case` enum tokens (`world_changed`, `unverified_seed`), raw shorthand (`FTE`, `rateKind`, `isPartOf`), unrendered `null`/`NaN`/`undefined`, or external CDN/font links in offline repo HTML.
- **Pass checks (runnable):**
  - `pnpm run visual:check` (audits all `skin.*.json` + `*.visual.json` + linked `changeLog` IDs + linked HTML)
  - `node ./scripts/check-visual-labels.mjs --query reviewStatus=needs_human_review`
  - `cue vet ./skins -d '#VisualCraftManifest' examples/education-system-demo/classroom.visual.json` (run from `ontology/`)
  - `node ./scripts/inspect-source-doc.mjs <file.html>`

## Gate 4 — Interactive UI & Human Visual Inspection
- **Committed baselines:** Keep verified rendered PNG baselines in git (e.g. `examples/education-system-demo/visual-baselines/`), while `.visual-snapshots/` stays gitignored as scratch output for local diff runs.
- **Pass check (pixel regression):**
  - `pnpm run visual:snapshot` (captures current views into `.visual-snapshots/` and compares against committed baselines)
  - `pnpm run visual:snapshot --update-baselines` (only after inspecting updated rendered pixels!)
- **Honest boundary:** Automated checks enforce *structure, linkage, non-placeholder rationales, temporal nesting, motion honesty, and zero ID leaks* — **not** visual beauty or semantic truth.
- **Escalation rule:** Keep `review.status: "needs_human_review"` until a human approves. Schema validation rejects `human_approved` without `reviewer` and ISO `reviewedAt`.
