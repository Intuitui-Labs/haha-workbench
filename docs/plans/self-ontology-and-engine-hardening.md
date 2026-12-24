# Self-Ontologies (Layer M) & Plug-and-Play Engine Hardening (Layer I)

> Approved implementation plan & architectural rationale (2026-12-24).

## Why This Work Exists (Rationale)

After building `VisualSkin` v0.2 and wiring the 4 broken middle seams (`17f0fea`, `8267f46`), an empirical audit surfaced two remaining structural asymmetries:

1. **Self-ontology asymmetry (Layer M):** Only Verification Tools (Arena #1) and Modeling Systems (Arena #2) had formal ontologies + source/receipt/sensemaking coverage. The workbench itself, pipeline stages/adapters, visual skins, and lens/dimension pairings were still flat lists or TypeScript-only validators.
2. **Plug-and-play & single-renderer debt (Layer I):**
   - `SkinnedModelView.tsx` (React JSX) and `htmlExport.ts` (inline JS string) duplicated SVG/edge-routing code — the exact root cause of both the `markSpec.spec.*` crash and the unescaped `/\s+/` bug caught during browser verification.
   - `BUILTIN_SKINS` / `EXPORT_SKINS` were closed static imports of 3 JSON files (no runtime custom `skin.json` uploader).
   - `src/core/atlasGraph.ts` was missing from `src/core/index.ts`, and `package.json` lacked subpath exports for `./atlas-graph`, `./skin-scene`, `./visual-skin`, and `./cartridges/stock-flow` (`./export` was already present).
   - `LayoutDoc` did not yet carry `edges[].sections` bend-points from `ELK.js`, and compact `strip-lr` / `strip-tb` layout modes did not yet exist in the engine.

## Scope & Guardrails

- **Layer M first (atomic commit A):** `ontology/workbench/workbench.cue`, extended `ontology/pipeline/pipeline.cue` (6 stages + 6 adapters), `ontology/skins/skins.cue` (3 packs + 4 channels), enriched `#CrossCuttingDimension` / `#DisciplineLens` (`evidenceKind`-gated — unread specs stay `"unverified_seed"`), SHACL shapes in `ontology/shapes/haha.shapes.ttl`, and projections in `scripts/build-atlas-projections.mjs` + `scripts/verify-ontology-shacl.py`.
- **Layer I second (atomic commit B):** pure zero-dep `src/core/skinScene.ts` (`strip-lr`/`strip-tb`, exact cubic Bézier `t = 0.5` label evaluation, ELK bend-point passthrough), optional `LayoutDoc.edges` in `envelope.ts` & `ElkLayoutAdapter.ts`, `atlasGraph.ts` (`workbench`, `pipeline`, `skins` scopes), bespoke Knowledge Craft marks, custom `skin.json` uploader (`localStorage`, XSS-validated), fixed `#threadPopover`, `package.json` exports, and bijection/parity tests (`tests/selfOntology.test.ts`, `tests/export.parity.test.ts`, `tests/visualSkin.test.ts`).

## Non-Claims

- Enriched `upstreamStandards` entries carry `evidenceKind: "unverified_seed"` unless the primary specification was read directly in-session.
- Does not introduce any new npm or Python runtime dependencies.
- Does not modify curated Arena #1 / Arena #2 tool records or auto-resolve existing human-review items (`9` `fm-tools` forks, `2` GitHub URL collisions, `w3c`/`re3data` unpulled, `tool:ag-ui` quarantined).
