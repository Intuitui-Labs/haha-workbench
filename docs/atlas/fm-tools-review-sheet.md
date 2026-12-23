# Human Review Sheet — `fm-tools` Monorepo / Variant Forks (`9` items)

> **Source:** `ontology/imported/fm-tools.receipt.json` (`needsHumanReview[]`, generated from live FM-Tools pull).
> **Policy (`AGENTS.md` human escalation boundary):** Ambiguous identity matches and grouped-vs-single splits are **never auto-resolved**. Pick one option per row below.

| # | FM-Tools ID | Matching Local Entry | Shared Upstream Repository | Likely Relationship | Options (Human Decision) |
| ---: | :--- | :--- | :--- | :--- | :--- |
| 1 | `fm-tools:coveritest` | `tool:cpachecker` | https://gitlab.com/sosy-lab/software/cpachecker | Monorepo sibling / harness inside CPAchecker | `☐ split (variant_of tool:cpachecker)` · `☐ group (alias_of)` · `☐ exclude` |
| 2 | `fm-tools:cpa-bam-bnb` | `tool:cpachecker` | https://gitlab.com/sosy-lab/software/cpachecker | Algorithm configuration / variant fork | `☐ split (variant_of tool:cpachecker)` · `☐ group (alias_of)` · `☐ exclude` |
| 3 | `fm-tools:cpa-bam-smg` | `tool:cpachecker` | https://gitlab.com/sosy-lab/software/cpachecker | Algorithm configuration / variant fork | `☐ split (variant_of tool:cpachecker)` · `☐ group (alias_of)` · `☐ exclude` |
| 4 | `fm-tools:cpa-lockator` | `tool:cpachecker` | https://gitlab.com/sosy-lab/software/cpachecker | Algorithm configuration / variant fork | `☐ split (variant_of tool:cpachecker)` · `☐ group (alias_of)` · `☐ exclude` |
| 5 | `fm-tools:cpa-witness2test` | `tool:cpachecker` | https://gitlab.com/sosy-lab/software/cpachecker | Companion tool / witness validator | `☐ split (variant_of tool:cpachecker)` · `☐ group (alias_of)` · `☐ exclude` |
| 6 | `fm-tools:hybridtiger` | `tool:cpachecker` | https://gitlab.com/sosy-lab/software/cpachecker | Hybrid-analysis variant built on CPAchecker | `☐ split (variant_of tool:cpachecker)` · `☐ group (alias_of)` · `☐ exclude` |
| 7 | `fm-tools:esbmc-incr` | `tool:esbmc` | https://github.com/esbmc/esbmc | Incremental configuration / variant fork | `☐ split (variant_of tool:esbmc)` · `☐ group (alias_of)` · `☐ exclude` |
| 8 | `fm-tools:fshell-witness2test` | `tool:cbmc` | https://github.com/diffblue/cbmc | Companion witness validator sharing CBMC repo | `☐ split (variant_of tool:cbmc)` · `☐ group (alias_of)` · `☐ exclude` |
| 9 | `fm-tools:jbmc` | `tool:cbmc` | https://github.com/diffblue/cbmc | Java frontend inside Diffblue CBMC monorepo | `☐ split (variant_of tool:cbmc)` · `☐ group (alias_of)` · `☐ exclude` |

## Practical Recommendation *(for your approval — not applied)*
- **Pattern:** Treat standalone frontends/harnesses (`coveritest`, `cpa-witness2test`, `fshell-witness2test`, `jbmc`) either as **separate `D5` entries linked via `variant_of`**, or **exclude config-only competition wrappers** (`cpa-bam-bnb`, `cpa-bam-smg`, `cpa-lockator`, `esbmc-incr`, `hybridtiger`) with an explicit `status: "excluded"` + `reason` on the parent entry so `needs_human_review` clears honestly without losing SV-COMP traceability.
