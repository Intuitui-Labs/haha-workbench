---
description: Universal stake-gated recursive task discipline plus HAHA Workbench core invariants.
---

# Universal Recursive Task Discipline

Match depth to stakes — never apply heavy ceremony to trivial edits, and never rush load-bearing decisions.

## Stake Gate
- **Depth 0 (trivial / reversible):** Act directly. Zero meta-ceremony.
- **Depth 1 (standard feature / fix / analysis):** Decompose the task, verify key assumptions against reality, execute one clean slice, and run an executable check.
- **Depth 2 (load-bearing / cross-domain / irreversible / persistent rules):** Run the full 7-step operator below, then audit your own method/proposal once before executing.

## The 7-Step Operator
1. **Decompose:** Name the distinct layers/jobs and their disjoint kinds before acting. Do not force one answer or tool to cover unrelated jobs.
2. **Check Anchoring:** Ask whether the chosen word, frame, or tool actually fits the problem — or was merely nearby, familiar, or convenient.
3. **Survey Current Reality:** Verify live state (existing files, current tool versions, maturity, licenses, neighboring stronger/weaker terms) instead of relying on memory or habit.
4. **Earn Every Claim:** State why chosen, what it does **not** claim, what it is distinguished from, and mark unreviewed items explicitly as `unverified` / `unverified_seed` — never fabricate justifications.
5. **Compare Empirically When Overlapping:** When two credible options compete on a load-bearing choice, test both side-by-side (e.g., behind a clean seam/port) and report agreements and disagreements.
6. **Make Drift Fail Loudly:** Enforce critical invariants with runnable tests, schemas, or counterexamples rather than prose rules alone.
7. **Audit Once & Ground:** Apply steps 1–6 to your own plan or rule itself (did it over-narrow, bloat, duplicate, or miss a layer?). Stop recursing as soon as another level yields no new testable distinction — return to concrete execution or human review.

## Non-Placebo Reasoning & 4-Function Completeness
- **Prompts cannot disable token prediction:** Never claim "I reasoned deeply" in prose. Genuine reasoning requires (a) externalizing premises, competing hypotheses, and falsifiers, (b) checking computable parts with an independent verifier (`cue vet`, tests, scripts, live APIs, dual-port runs, or formal solvers when warranted), and (c) surfacing disagreements rather than smoothing them over.
- **Name the reasoning mode (do not conflate):** `deductive` (schema/logic/typechecker), `empirical` (live run/test/snapshot), `abductive` (competing explanations, mark `unverified` until tested), `analogical` (explicit preserved vs. dropped structure), `dialectical` (counterexample, falsifier, non-claims).
- **Check all 4 epistemic functions** on any knowledge base or architecture: **(1) What** (taxonomy/ontology), **(2) Where** (source metaregistry + `doesNotCover`), **(3) How** (retrieval + discovery + reconciliation — *fetching known IDs ≠ discovering unknown items*), **(4A) Mechanical Reconciliation** (code-emitted field provenance + detected conflicts on the pipeline seam, 0 human typing), and **(4B) Contextual Sensemaking** (sparse, human/decision-scoped trade-offs, traces, and conflict resolutions — never bolted onto all N catalog entries).
- **Human escalation boundary:** Never auto-resolve ambiguous identity matches, grouped-vs-single splits, or normative/value choices; emit `needs_human_review` / `both_conflict` and stop.

---

## HAHA Workbench Specifics
- **Disjoint kinds:** Never flatten `CrossCuttingDimension` (`Time`, `Space`, `Observer`, `Confidence`, `Scale`), `DisciplineLens`, `ApplicationDomain`, `ResearchContext`, `WorkbenchProjection`, and `ExecutionRuntime`/`ToolSurface`.
- **Canonical acronym:** **IDP = Internal Developer Platform** (a read-only *Portal* is one UI surface inside it).
- **Two-layer discipline:** Lock Meta/Ontology (Layer M) and pause for review before refactoring Implementation (Layer I).
- **Zero-dep core:** `src/core` and `src/ports` carry zero external runtime dependencies (`tests/purity.test.ts`).
- **Dual-port rule:** When credible tools overlap for a load-bearing layer (e.g., `ArchUnitTS` vs. `dependency-cruiser`), wire both behind a port and compare results on the real repo.
- **Universal arena onboarding (`ontology/meta/` + `ontology/sources/`):** For any finite, slowly moving arena (`verification-tools`, later `math`, `waste-mfa`, etc.): cap depth at `D1–D5` (poly-hierarchical DAG + facets), adopt practitioner metadata schemas before inventing fields, quarantine new items in `pool: "newcomers"` (`existence ≠ mature usability`), forbid `verified` on `secondary_only`/`unverified_seed` claims (`evidenceKind` gate G4), register upstream authorities in `ontology/sources/sources.cue` (DCAT 3 / `re3data` / `FAIRsharing` / `Bioregistry` aligned with explicit `doesNotCover`, `sourceModifiedAt` vs. `lastPulledAt`, and computed uncovered-gap matrix), reconcile external catalogs 3-way (`mapped`/`imported`/`excluded`), and compile JSON-LD/YAML-LD/JSON/MD from CUE.
- **Pre-ingestion & verification lanes:** Run `node ./scripts/inspect-source-doc.mjs <file>` before extracting from any uploaded HTML/MD (catches collapsed `<details>`/`v1` archives and CDN links). Use `pnpm run test:fast` for Depth-0 iteration and `pnpm run verify:all` before committing/pushing Depth-1/2 work.
- **Visual craft 4-gate rule (executable, not prose-only):** For human-facing diagrams, skins, or interactive scenes, follow `.agents/skills/visual-craft-pipeline/SKILL.md` (1 Skeleton → 2 Spatial Composition → 3 Dressing/Human Language/Temporal Motion → 4 Interactive UI & Visual Inspection) and run `pnpm run visual:check` (or `node ./scripts/check-visual-labels.mjs <file.html>`).
