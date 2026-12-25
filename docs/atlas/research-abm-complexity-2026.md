# Cutting-Edge ABM, Hypergraph & Complexity Research (2025–2026) + Local Replication Guide

> **Epistemic Discipline:** Every entry below separates **what we verified directly** (`api_checked` / `primary_source_read` / executed locally) from **literature indexed via search summaries** (`secondary_only` / `unverified_seed`). MIT license covers `haha-workbench` **code only**; external datasets retain their own upstream licenses.

---

## 1. Research Landscape Mapped onto HAHA Workbench

### 1.1 Brent Davis & Dennis Sumara — Complex Adaptive Learning Systems (2006–2026)
- **Canonical anchor:** Davis, B., & Sumara, D. (2006), *Complexity and Education: Inquiries Into Learning, Teaching, and Research* (Routledge); Davis & Simmt (2003); recent 2026 work (*Asia-Pacific Journal of Teacher Education*, [DOI 10.1080/1359866X.2026.2667783](https://www.tandfonline.com/doi/full/10.1080/1359866X.2026.2667783); Davis's Dec 12, 2026 talk *"From the School Bell to the Heartbeat"*).
- **Core distinctions we operationalized:**
  - *Complicated* (clockwork machine, sum of parts, perfectly regular = healthy) vs. *Complex* (living adaptive system, variability = healthy, emerges from local interactions).
  - *Nested learning systems:* learner → class collective → school → culture (analogous to our nested temporal scale and Beer's VSM recursion).
  - **5 enabling conditions** (diagnostic proxies in [`src/core/directedTemporalHypergraph.ts`](../../src/core/directedTemporalHypergraph.ts)):
    1. **Internal diversity** (range of active channels & participation profiles)
    2. **Internal redundancy** (shared multi-person overlap enabling coherence)
    3. **Enabling constraints** (proscriptive boundaries that bound without dictating outcomes)
    4. **Neighbor interactions** (local peer-to-peer talk vs. single-hub broadcasts)
    5. **Distributed control** (shared initiation entropy vs. top-down only)
- **Non-claim:** These 5 conditions are *necessary-enabling diagnostics*, **not** sufficient guarantees of learning or emergence. Registered as `mod:davis-sumara-cas` (`secondary_only` / interpretive conceptual frame — **not** executable software).

### 1.2 Accountable & Machine-Parseable ABM Specifications
| Work | Year & Ref | Core Idea | HAHA Mapping | Evidence Status |
| --- | --- | --- | --- | --- |
| **ODD Protocol** (Grimm et al.) | 2006/2010/2020 | Overview, Design concepts, Details narrative spec for ABMs | `mod:odd-protocol` | `secondary_only` |
| **ODD+LLM** | Nov 2026 ([arXiv:2611.08932](https://arxiv.org/html/2611.08932v1)) | Adds 5 LLM-agent blocks (model, context, parsing, stochasticity); audited 28 LLM simulations | `mod:odd-plus-llm`, `llmBlock` in `simulationSpec.ts` | `secondary_only` |
| **VISA** | Jul 2026 ([arXiv:2607.28027](https://arxiv.org/html/2607.28027v1)) | Table-based, symbol-driven, machine-parseable ABM spec replacing ambiguous prose | `mod:visa-abm`, [`classroom.odd-visa.json`](../../examples/education-system-demo/classroom.odd-visa.json) | `secondary_only` |
| **UNU Accountable Simulation Audit** | Sept 2026 ([PDF](https://unu.edu/sites/default/files/2026-09/From_Plausible_Agents_to_Accountable_Simulation_Jiaan.pdf)) | Found public LLM simulators silently substituting hardcoded defaults (e.g. `[1, 0.5]`) when JSON parsing fails | Hard rule `onParseOrBoundsError: "fail_loudly"` in [`src/core/simulationSpec.ts`](../../src/core/simulationSpec.ts) | `secondary_only` (rule implemented & tested locally) |

### 1.3 Higher-Order Temporal Networks & Leakage-Free Evaluation
| Work | Year & Ref | Core Idea | HAHA Mapping | Evidence Status |
| --- | --- | --- | --- | --- |
| **RHEM** (Relational Hyperevent Models) | Jun 2025 ([arXiv:2506.01408](https://arxiv.org/html/2506.01408v1)) | Cox-regression null distributions for time-stamped hyperedges | `mod:rhem`; HAHA implements a **deterministic seeded permutation null** (not full Cox regression!) | `secondary_only` (permutation null tested locally) |
| **DHyperNodeTPP** | AAAI 2025 ([paper](https://ojs.aaai.org/index.php/AAAI/article/view/33856/36011)) | Forecasting directional group-to-group hyperedges over time | Motivates `sources[] → targets[]` in `DirectedHyperEvent` | `secondary_only` |
| **Temporal Network Motifs** | *Discover Data* 2025; ICALP 2025 | Short-window recurrent subgraphs instead of collapsed averages | `countTemporalMotifs()` (`groupBroadcast`, `reciprocalPair`, `relayChain`, `unreciprocatedSinkNodes`) | Implemented locally |
| **TGB / TGB 2.0 / TGB-Seq** | 2023–2025 ([site](https://tgb.complexdatalab.com/)) | Strict chronological splits; flags repeated-edge memorization bias | `tgb-benchmark` source + `computeChronologicalSplit()` | `secondary_only` (split checker tested locally) |

### 1.4 ABM Frameworks & Generative Classroom Simulation
| Framework | Verified Release / License (2026-12-25) | Evidence Status | Local Status |
| --- | --- | --- | --- |
| **Mesa** (`mod:mesa`) | `3.5.5`, `Apache-2.0` (`2026-12-21`) | `api_checked` + **executed locally** | Dual-engine sidecar via `uv run --with mesa==3.5.5` |
| **NetLogo** (`mod:netlogo`) | `v7.0.4`, `GPL-2.0-only` (`2026-05-01`) | `primary_source_read` | Indexed in Arena #2 (`netlogo-center` source) |
| **GAMA Platform** (`mod:gama`) | `2026.12.1`, `GPL-3.0-only` (`2026-12-15`) | `api_checked` | Indexed in Arena #2 (`gama-platform` source) |
| **Agents.jl** (`mod:agents-jl`) | `v7.1.3`, `MIT` (`2026-12-10`) | `api_checked` | Indexed in Arena #2 (Julia not installed locally) |
| **Concordia** (`mod:concordia`) | `v2.4.0`, `Apache-2.0` (`2026-03-06`) | `api_checked` | Quarantined in `newcomers` (Beta, non-deterministic LLM) |
| **AgentSchool / LLM Classroom Sims** | NAACL 2025; arXiv:2510.11290; arXiv:2605.30144 | `secondary_only` | Literature reference only (not integrated) |
| **CMITM / MCCD / EDM 2026** | Multimodal classroom video/audio datasets (2026) | `secondary_only` | Not pulled (heavy / restricted access) |

### 1.5 Public Datasets (Separate Licenses from MIT Code)
| Dataset | License | Local Slice | SHA-256 Receipt? | Key Caveat |
| --- | --- | --- | :-: | --- |
| **[SocioPatterns Primary School](https://sociopatterns.org/datasets/primary-school-temporal-network-data/)** | `CC-BY-NC-SA-3.0` | `primary-2b-40min.json` (29 KB) + `primary-full-class-2b.json` (57 KB, 26 students, 405 inferred groups) | Yes ([`receipts.json`](../../examples/education-system-demo/data/receipts.json)) | Sensors log 20s face-to-face proximity, NOT speech direction or warmth. |
| **[SocioPatterns High School 2013](https://sociopatterns.org/datasets/high-school-contact-and-friendship-networks/)** | `CC-BY-NC-SA-3.0` | `hs13-directed.json` (5.3 KB, 10-student Class MP subset) | In-file citation | Self-reported diary weights & unweighted friendships. |
| **[OULAD (Open University)](https://archive.ics.uci.edu/dataset/349/open+university+learning+analytics+dataset)** | `CC-BY-4.0` | `oulad-aaa-2013j-weekly.json` (3.8 KB, 383 learners × 41 weeks) | Yes ([`receipts.json`](../../examples/education-system-demo/data/receipts.json)) | Online VLE clicks across outcome cohorts ≠ comprehension or classroom warmth. |
| **EdNet** (`CC-BY-NC 4.0`) | `CC-BY-NC-4.0` | Not bundled (multi-GB archive) | No | Registered in `sources.cue` only. |
| **CoMSES Net / OpenABM** | Per-model | Not pulled | No | Registered in `sources.cue` (`unverified_seed`). |

---

## 2. Local Replication Guide (Run Everything Yourself)

### Prerequisites
- Node.js `>=20`, `pnpm`
- `cue` CLI (`v0.18+`, e.g., on `PATH` or `~/.local/bin/cue`)
- `uv` (`uv run` downloads isolated Python packages without touching your global environment)
- Optional for PNG screenshots: Python Playwright + Chromium (`playwright`, `Pillow`)

### Step 1 — Validate Ontology, Sources & Generated Projections (Layer M)
```bash
pnpm run atlas:generate
(cd ontology && cue vet -c ./...)
cue vet ./ontology/skins -d '#VisualCraftManifest' ./examples/education-system-demo/classroom.visual.json
uv run --with pyshacl --with rdflib python3 ./scripts/verify-ontology-shacl.py
```

### Step 2 — Run the Real Dual-Engine ABM Comparison (`TypeScript` vs. `Mesa 3.5.5`)
```bash
# Run standalone Mesa 3.5.5 sidecar on the accountable OddVisaSpec
uv run --with mesa==3.5.5 python3 ./scripts/sim/mesa_classroom_sidecar.py \
  --spec examples/education-system-demo/classroom.odd-visa.json \
  --out .tmp/mesa-trace.json

# Run automated side-by-side comparison across all 4 scenarios (asserts <= 1e-6 agreement)
pnpm exec vitest run tests/sim/simulation.dual.test.ts
```

### Step 3 — Run Core Hypergraph, Motif, RHEM Null, TGB Split & Spec Tests
```bash
pnpm exec vitest run \
  tests/simulationSpec.test.ts \
  tests/directedTemporalHypergraph.test.ts \
  tests/interactionDynamics.test.ts \
  tests/directedTemporalGraph.test.ts \
  tests/purity.test.ts
```

### Step 4 — Reproduce the Public Dataset Fetch & SHA-256 Receipts
```bash
node ./scripts/data/fetch-education-datasets.mjs
cat examples/education-system-demo/data/receipts.json
```
*(Note: SocioPatterns downloads `primaryschool.csv.gz` from `/assets/data/primaryschool.csv.gz` and slices full Class 2B. OULAD is probed via `HEAD`; its 46.7 MB raw zip is intentionally kept out of git.)*

### Step 5 — Rebuild & Inspect the Offline Illustrated Scene + Visual Regression Baselines
```bash
python3 ./scripts/build-classroom-scene.py
pnpm run visual:check
pnpm run visual:snapshot
```
Open `examples/education-system-demo/classroom-scene.html` directly in any browser — works completely offline with zero CDN dependencies.

### Step 6 — Run the Live React Workbench (**Live ABM** Tab)
```bash
pnpm dev
```
Open the local URL printed by Vite and click **Live ABM** in the top bar to switch teaching style (`Broadcast only` / `Front few` / `Walk room`), seating rotation (`Fixed` / `Daily` / `Weekly`), live trust divergence, Mesa 3.5.5 comparison table, Davis–Sumara 5-condition bars, and the 41-week **OULAD** course data view.

### Step 7 — Full Repository Verification Gate
```bash
pnpm run verify:all
```
Checks `tsc`, `build`, all `vitest` suites (incl. Dual-Port V1 `ArchUnitTS` vs. `dependency-cruiser`), pipeline hygiene, sensemaking 4A/4B, adoption parity (`mesa → mod:mesa`), visual craft leak/anti-placeholder gates, and `pyshacl+rdflib`.

---

## 3. What Remains Unverified or Deferred (Honest Next Steps)
- Full **RHEM Cox partial-likelihood** estimation (we implemented a fast seeded permutation null, not full Cox regression).
- Live **LLM-driven agents** (`Concordia` / `ODD+LLM` classroom replay) — intentionally deferred because external LLM APIs introduce non-determinism and cost.
- **CoMSES Net** automated API/catalog pull and **Utah WREN** middle-school proximity dataset audit.
- **OULAD** standalone reproducible Node/Python slicer flag inside `fetch-education-datasets.mjs` (currently SocioPatterns slices directly while OULAD was sliced once to `oulad-aaa-2013j-weekly.json` with its SHA-256 receipt recorded).
