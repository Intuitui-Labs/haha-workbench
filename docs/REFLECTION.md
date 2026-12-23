# Reflection — On HAHA Workbench, Our Method & How Issues Actually Got Caught

> **Recorded:** `2026-12-23` at `ac15b33` (`main`).
> **Reasoning modes used:** `empirical` (cited directly from commits, live checks, and bugs hit in this repo), `dialectical` (weaknesses, blind spots, and falsifiers), and `analogical` (explicit preserved vs. dropped structure).

This note captures an honest look back at **what we built**, **why this approach worked where ordinary agent workflows fail**, **every real way issues actually got caught** (including where automation stayed completely blind), and **what is still fragile or unfinished**.

---

## 1. My Honest View of the Work

Most agent-assisted projects fall into one of two traps:
1. **Prompting by vibe:** fast and expressive for humans, but fuzzy, irreproducible, and full of plausible-sounding hallucinations.
2. **Bureaucratic cathedrals:** strict schemas, portals, and gates that agents find tedious and silently route around (the exact failure lesson recorded in [`INTENT.md`](INTENT.md) from `placid`).

**HAHA Workbench** (`Human → Agent → Human → Agent`) hits a genuinely useful middle ground. Its real strength is **not** any single dependency (`CUE`, `pySHACL`, `React Flow`, `AG-UI`, `ArchUnitTS`). Its real strength is **making claims falsifiable and keeping the line between "machine-checked" and "human-judged" visible**:
- Canonical, zero-dep IR (`Graph | Table | Field`) stays separate from **disposable, swappable `VisualSkin`s** — so beauty and domain soul never contaminate core logic.
- Compiled RDF projections are verified from **two independent paradigms** (`CUE` closed-world source checks ↔ `pySHACL + rdflib` closed-shape checks over open-world RDF; `ArchUnitTS` ↔ `dependency-cruiser` on hexagonal layers).
- **4A vs. 4B separation** stops agents from writing bloated prose across 80+ catalog entries: code emits deterministic provenance & conflicts (`4A`), while humans record sparse, decision-scoped trade-offs (`4B`).
- **The Expo / Callstack homomorphism** clarifies the goal cleanly: like mobile simulator loops, HAHA renders structured state over time so humans and agents can inspect and annotate — *except* here the skin is disposable and the **model + constraints + receipts** are the product.

---

## 2. How Issues Actually Got Caught (Not Theory — Real Catches)

Every major mistake we caught fell into one of three detector tiers. Notice how **none** of these tiers alone was enough:

| Issue Hit (Real Repo Example) | Tier That Caught It | What Missed It | Fix Landed |
| :--- | :--- | :--- | :--- |
| **`skos:topConceptOf` / `skos:broader` emitted as plain string literals instead of IRIs** | Machine (dual-port): `pySHACL` + `rdflib` (`b60010c`) | `cue vet`, `tsc`, JSON tests | Fixed `@context` `@type: @id` in `build-atlas-projections.mjs` + negative proof in `tests/shacl.dual.test.ts` |
| **Unregistered new modules (`timeline`, `visualSkin`, `stock-flow`, `AtlasExplorerView`, `SkinnedModelView`)** | Machine (inventory gate): `tests/ontology.completeness.test.ts` (`d93ebcc`) | Manual coding flow | Registered all 5 in `ontology/atlas.cue` |
| **Blind spot in the inventory gate itself** (`AgUiBridgeAdapter.ts`, `verify-ontology-shacl.py`, `haha.shapes.ttl` slipped past CI) | **Human skepticism** asking *"was that work shallow?"* | `tests/ontology.completeness.test.ts` (didn't watch `adapters/`, `shapes/`, `scripts/`) | Expanded `repoInventory` + completeness test (`6d415ba`) |
| **Stale ontology status** (`tool:skos`, `tool:shacl`, `tool:pyshacl` still `defer` / `unverified_seed` after live adoption; `rdflib`, `web-annotation`, `ag-ui` missing) | **Human skepticism** + live repo audit | `cue vet`, `pySHACL`, all 101 Vitest tests | Upgraded `skos`/`shacl`/`pyshacl` with live evidence; added `rdflib`, `web-annotation`, `ag-ui` (`6d415ba`) |
| **Hardcoded domain concept inside core/export plan** (Draft 1 of visual-skin plan) | **Human plan review** | Nothing executable existed yet | Redesigned as 100% domain-free `VisualSkin` + regression guard in `tests/visualSkin.test.ts` |
| **Resurrected rejected `v1` tank-cascade / `වැව` metaphor** buried inside collapsed `<details id="first">` of `Waste_design_plan-k4vcmd.html` | **Human visual inspection** of inline rendered preview | Every single test, schema, build, and `pySHACL` check was green on the *wrong* metaphor | Purged `waste-cascade-demo/`, rebuilt `waste-design-demo/` with real v2 actor icons, added purge regression check (`4f9453f`) |
| **Prefix / hidden-field silent CUE escapes** (`mp:` violating `^p:`, `_bad*` skipping `cue vet -c`) | Machine (closed-world): `cue vet -c ./...` + negative proofs | Happy-path export tests | Renamed to `p:`, made negative proof fields concrete |
| **Source conflicts & API rate limits** (`brightway25` vs `bw2calc` PyPI version clash, `semgrep` `LGPL-2.1-or-later`, unauthenticated GitHub `403`) | Live pipeline adapters (`add3763`, `c8ef30e`, `f3522fc`) | Static hand-maintained tables | Split `mod:bw2calc` via `backend_of`, verified upstream `pyproject.toml`, added `--use-gh` transport |
| **Test assertion coupling** (checking `'නිවාස'` from `model.json` instead of skin title; hardcoded `80` / `4` counts) | Machine: Vitest (`6d415ba`) | TypeScript compilation | Asserted skin-specific title `'චිත්‍රිත පද්ධති සැලසුම'` and updated expected counts (`83` / `5`) |
| **Loose wording flattening SHACL with CUE/Zod** (`atlas.cue:357`) | Manual audit (`dialectical`) | Automated checks | Clarified as *"closed-shape validation over open-world RDF graphs"* (`6d415ba`) |

### The Sharpest Lesson From That Table
> **Automated verification catches *inconsistency*, not *misunderstanding the user's real design*.**

The tank-cascade mistake (`<details id="first">`) is the textbook proof: `cue vet` passed, `pySHACL` passed across `4,480` triples, `ArchUnitTS` and `dependency-cruiser` agreed `4/4`, and `101/101` Vitest tests passed — **all while rendering a metaphor the user had already thrown out.** Only showing the rendered HTML directly to the human exposed it in seconds. That single incident validates why HAHA Workbench puts **human-readable visual rendering + anchored comments** right beside **formal specs and CLI checks**.

---

## 3. What Worked Well in Our Process

1. **Two-layer pause (Layer M before Layer I):** Locking plans and meta-ontology before refactoring code caught architectural drift cheaply (like hardcoding `tank-cascade` before writing code).
2. **Dual-port empirical comparison:** Wiring `ArchUnitTS` + `dependency-cruiser` and `CUE` + `pySHACL/rdflib` turned abstract debates into runnable diffs.
3. **Anti-hallucination honesty (`evidenceKind` + `pool: "newcomers"`):** Refusing to stamp `verified` without live/primary checks kept trust high. Even right now, `62/83` Arena #1 tools (`75%`) are honestly marked `unverified_seed` rather than dressed up with confident prose.
4. **Atomic commits + live runnable checks:** Every slice (`b60010c`, `3562a5c`, `4f9453f`, `6d415ba`, `ac15b33`) stayed revertible and passed all gates before moving on.
5. **Checking live state before speaking:** Inspecting `verification-tools.cue`, `atlas.cue`, and the raw lines of `Waste_design_plan-k4vcmd.html` surfaced real gaps instead of smoothing them over.

---

## 4. Honest Critique — Where We Are Still Weak or Vulnerable

1. **Ceremony creep risk (Placid warning):** The full 7-step + ontology + test ritual pays off on cross-cutting architecture, *but* feels heavy on small tweaks. Keep Depth 0 genuinely lightweight so friction never triggers bypasses.
2. **Brittle magic numbers in tests:** `tests/sensemaking.test.ts` and `tests/atlas.test.ts` hardcode `83` and `5`. Adding any legitimate tool forces manual edits across multiple test files. Prefer structural invariants (or reading totals from the CUE export) while pinning only *specific required IDs*.
3. **File completeness ≠ semantic adoption completeness:** `repoInventory` now tracks `adapters`, `ontologyShapes`, and `scripts` — which catches forgotten *files*, **not** whether an external standard referenced inside code (like `oa:Annotation` or `SHACL`) has accurate `repoAdoption` and `evidenceKind` in `verification-tools.cue`.
4. **Client-side duplication in `htmlExport.ts`:** The standalone offline HTML embeds a plain-JS `toOaJsonLd()` mirror of `src/core/nudges.ts` (and a lightweight stock-flow stepper mirroring `src/cartridges/stock-flow/index.ts`). We verified `toOaJsonLd()` empirically against `pySHACL` (`32` triples, `0` violations), but duplication can still drift if `nudges.ts` changes without a parity test inside Vitest.
5. **Reading full source documents carefully (anchoring trap):** Skimming for familiar IDs (`#v1-top-view`) instead of checking document structure (collapsed `<details id="first">` archive vs. active section) burned an entire cycle on the wrong design.

---

## 5. Exact Snapshot of Open Debt (`2026-12-23`, Post-Remediation `empirical`)

| Area | Current Verified State | Remaining Gap |
| :--- | :--- | :--- |
| **Arena #1 (`verification-tools`)** | `83` tools (`74` `core`, `5` `newcomers`, `4` `archived`); `19` `verified` (`tool:web-annotation` now `REC-20170223` `primary_source_read`; `tool:ag-ui` `api_checked` MIT `release/2026-12-22`, still quarantined in `newcomers/preview`); `github:2026-12-23:36repos` pulled (`33` mapped, `1` `candidateNew`: `nickel-lang/nickel`, `2` `needsHumanReview`) | `64` entries still `rationaleStatus: "unverified_seed"`; resolve `2` GitHub URL collisions (`haha-ontology-gate`/`qca-sets`, `antt`/`rattle`) and `81` auto-emitted GitHub field conflicts |
| **Arena #2 (`modeling-systems`)** | `28` entries (`17` `verified`, `11` `unverified_seed`) | Remaining `11` are specs/notations, closed-source freeware (`stan`), and `system-dynamics-family` |
| **Source Metaregistry (`sources.cue`)** | `30` registered sources (`23` verified, `6` pulled) | `w3c` and `re3data` still unpulled (`check-hygiene.mjs` warnings) |
| **Pipeline Reconciliation (`4A`)** | `5` Arena #1 receipts scanned, **`303` auto-provenance entries**, **`110` auto-open conflicts**, `37/46` linked tools (`80.4%`) | `9` `fm-tools` monorepo forks documented in [`docs/atlas/fm-tools-review-sheet.md`](atlas/fm-tools-review-sheet.md) + `2` GitHub collisions awaiting human review |
| **Systemic Guards (`W1–W5`)** | Derived counts across tests (`W1`), `check-adoption-parity.mjs` (`W2`), `export.parity.test.ts` (`W3`, caught & fixed `toOaJsonLd()` missing 3 fields), `inspect-source-doc.mjs` + `source.guard.test.ts` (`W4`), `test:fast` / `verify:gates` / `verify:all` lanes (`W5`) | Re-export standalone HTML previews anytime `htmlExport.ts` changes |
