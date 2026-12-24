# Pipeline Stages & Adapters Self-Ontology

> AUTO-GENERATED from `ontology/pipeline/pipeline.cue` — DO NOT HAND-EDIT.

## Stages
| Order | ID | Name | Owner | Failure Modes |
| --- | --- | --- | --- | --- |
| 1 | `stage:fetch` | 1. Fetch Snapshot | deterministic_code | HTTP 403/429 rate limit; upstream schema rename; network unavailable |
| 2 | `stage:normalize` | 2. Normalize Records | deterministic_code | dropped upstream key; malformed SPDX string; monorepo fork ambiguity |
| 3 | `stage:match` | 3. Three-Way Match | deterministic_code | URL collision across two entries; renamed repo or alias drift |
| 4 | `stage:diff` | 4. Field Diff & Ownership | deterministic_code | local curation accidentally flagged overwrite (blocked by CUE guard) |
| 5 | `stage:emit-4a` | 5. Emit 4A Receipt | deterministic_code | missing snapshotSha256; stale receipt date |
| 6 | `stage:review-4b` | 6. Human 4B Review | human_review | review backlog accumulating unpulled/forked items |

## Adapters
| ID | Script | Source | Failure Modes |
| --- | --- | --- | --- |
| `padp:crates-io` | `scripts/pipeline/adapters/crates-io.mjs` | `crates-io` | API User-Agent requirement; yanked crate versions |
| `padp:fm-tools` | `scripts/pipeline/adapters/fm-tools.mjs` | `fm-tools` | monorepo tool forks (9 flagged); YAML schema drift |
| `padp:github` | `scripts/pipeline/adapters/github.mjs` | `github` | anonymous 403 rate limit (use --use-gh); multi-tool repo URL collisions |
| `padp:npm` | `scripts/pipeline/adapters/npm.mjs` | `npm` | missing repository metadata; unlicensed package |
| `padp:pypi` | `scripts/pipeline/adapters/pypi.mjs` | `pypi` | ambiguous license classifiers; missing SPDX expression |
| `padp:spdx` | `scripts/pipeline/adapters/spdx.mjs` | `spdx` | non-SPDX prose license strings |
