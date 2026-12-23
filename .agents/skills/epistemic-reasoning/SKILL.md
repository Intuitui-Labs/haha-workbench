---
name: epistemic-reasoning
description: >-
  Externalize and verify reasoning across the 4 epistemic functions (What, Where,
  How, Make Sense) and 5 reasoning modes (deductive, empirical, abductive,
  analogical, dialectical). Activate for Depth-2 architectural/ontological
  decisions, conflicting evidence across sources, comparing overlapping tools,
  or auditing whether a claim is verified vs. fluent token prediction.
---

# Epistemic Reasoning & 4-Function Audit Skill

Use external structure and independent verifiers instead of confident prose.

## 1. Classify Stakes & Reasoning Mode
- **Stake:** `Depth 0` (skip ceremony) · `Depth 1` (one clean check) · `Depth 2` (full protocol below).
- **Mode(s) required:**
  - `deductive` — If premises hold, conclusion must hold -> check with `cue vet`, typechecker, or formal solver (`Alloy`/`Z3` when relational/quantified).
  - `empirical` — Does reality match the claim? -> run live fetch, script, benchmark, or dual-port comparison.
  - `abductive` — Best explanation among >=2 hypotheses -> list competing hypotheses (`ACH`-style); do NOT declare `verified`.
  - `analogical` — Mapping domain A -> B -> list what structure is **preserved** AND what is **dropped**.
  - `dialectical` — Try to break your own conclusion -> write at least one concrete **falsifier** and **non-claim**.

## 2. Audit All 4 Epistemic Functions
Check each explicitly and mark the weakest one instead of smoothing over it:
1. **What** *(ontology/taxonomy)*: disjoint kinds, depth cap (`D1–D5`), lifecycle separation (`core` / `newcomers` / `archived`).
2. **Where** *(source metaregistry)*: authority level, `sourceModifiedAt` vs `lastPulledAt`, `doesNotCover`, uncovered gaps.
3. **How** *(retrieval & discovery)*: distinguish **fetching known IDs** from **discovering unknown items**; record SHA-256 receipts, `unmappedKeys`, and ambiguous-match stops.
4. **Make Sense — split 4A vs. 4B:**
   - **4A (mechanical, pipeline seam):** auto-emit field-level provenance and detected disagreements (`supported` | `refuted` | `both_conflict` | `unknown`) directly from code — zero hand-typing.
   - **4B (contextual, decision-scoped):** write `winsWhen` / `failsWhen` / `rebuttals`, reasoning traces, and conflict **resolutions** only for live decisions — never chase a fake `X/N` catalog completeness score.

## 3. Execute External Checks Before Concluding
- Run applicable repo checks (`cue vet`, `check-hygiene.mjs`, `check-sensemaking.mjs`, tests, dual-port).
- If an external assertion cannot be checked right now, mark it `unverified` / `unknown` and state *what check would resolve it*.
- Escalate ambiguous identity collisions, monorepo forks, grouped-vs-single splits, and value trade-offs to the human.

## 4. Reusable Cross-Agent Prompt Template
See [prompt-template.md](./references/prompt-template.md) for a concise prompt block usable with any LLM or coding agent.
