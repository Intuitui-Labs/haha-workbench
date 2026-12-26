# Human Dynamics Analogies, Near-Decomposability, Thresholds & Empirical Test Plan (2026)

> **Epistemic Discipline:** This document records a complete architectural and scientific critique—preserving the user's hypotheses accurately, pairing them with explicit **agreements**, **pushbacks**, **preserved vs. dropped mathematical structures**, **terminology collisions**, **literature findings**, and a **real-world empirical test plan** that welcomes null findings. Every paper indexed from web search abstracts/summaries is marked `secondary_only` unless explicitly verified from primary full text or local execution. MIT license covers `haha-workbench` **code only**.

---

## 1. Thesis Evolution (Faithful Record of the Argument)

Across four refinements, the user's hypothesis sharpened from an intuition into an operational mechanism-modeling program:

1. **Initial intuition:** Each human acts like their own electromagnetic (EM) field and communication occurs as signal transmission between them; simple ABMs fail to capture these properties under agentic control theory.
2. **Structural clarification (analogy, not literal air-gap EM):** The claim is **not** literal meter-scale EM waves between organs/brains, but a **functor / homomorphism** borrowing formal dynamical concepts from EM and circuit theory—specifically **hysteresis** and **reactance** (and related impedance intuitions)—plus:
   - **2nd-order cybernetics** for individual agents (self-observing / self-regulating),
   - **Kuramoto coupled oscillators** for dyads (`N = 2`),
   - **Asymmetric swarmalators** for groups / classrooms (`N > 2`).
3. **Deepening systems & empirical stance:**
   - Add **near-decomposability** (Simon) and **stable attractors + thresholds**—explaining why most underlying dynamics stay **invisible or apparently flat/stable** until a threshold is crossed.
   - Acknowledge that for humans, the load-bearing variables are mostly **mental / psychological** rather than purely biological—making proof harder and **null findings** a realistic, respectable scientific outcome.
   - Aim for **complex yet parsimonious** modeling—not kitchen-sink bloat—and explore real-world empirical grounding.
4. **Operational mechanism & nested ecology clarification:**
   - **Correction recorded:** The user *never* claimed lexical parity between electrical reactance and Brehm's psychological reactance—earlier drafts over-emphasized the word collision as a strawman. The intended question is **homomorphic structural/functional parity** (e.g., frequency-dependent opposition/lag and energy-reflection behavior vs. adaptive resistance in human interaction).
   - **True target:** *Never* test scores—**real human mechanism modeling** aimed at discovering **perturbable points (leverage points) AND their limitations** (dead zones, hysteresis lock-in, backfire risks) using existing computational tools rather than prose explanations or toy scalar ABMs.
   - **Nested ecological layers:** Outer contextual layers (family, peer culture, institutional policy, calendar/chronosystem) sit **mostly dormant / slow** until contextual triggers activate them nonlinearly—often getting *swallowed* inside hysteresis or baseline drift rather than showing up directly at minute-level resolution.

---

## 2. Agreements vs. Pushbacks Ledger

| Topic / User Claim | Reasoning Mode | Agreement (What Is Solid) | Pushback / Risk (Where It Breaks or Overreaches) | Status & Resolution |
| --- | --- | --- | --- | --- |
| **Literal air-gap human EM signaling** (initial phrasing) | `empirical` | Cardiac & brain magnetic fields *are* real and measurable close to the body (~1 nT at heart / ~0.1 nT surface, 10–100 pT at ~3 cm; brain MEG ~100 fT–2 pT). | Weak fields at meter scale are considered biologically irrelevant for direct inter-human signaling against environmental noise (Earth's steady field is orders of magnitude stronger, and magnetic dipoles decay as `1/r³`). *Ephaptic* EM coupling acts *inside* tissue, not across rooms of air. | **Refuted / unsupported as a direct channel** at meter scale; superseded by physical **sensory fields** (acoustic, gaze, prosody, proxemics) + optional SNR-gated test channel. |
| **Inter-brain synchrony (IBS)** | `empirical` + `abductive` | Hyperscanning (EEG/fNIRS/MEG) reliably detects phase alignment (PLV/WTC/PDC) correlated with rapport and closeness. | Correlation ≠ direct field transmission: reviews still treat *causal mechanism vs. shared sensory input* as open. | **Open empirical question**; do not attribute IBS to unmediated EM coupling. |
| **EM "functor / homomorphism"** | `analogical` + `deductive` | Borrowing formal **operator shapes** from physics/engineering (hysteresis, inertia, storage, damping, phase lag) is genuinely productive. | A **functor** must preserve *identities and composition* (`F(g ∘ f) = F(g) ∘ F(f)`), and a **homomorphism** must preserve operations (`h(a * b) = h(a) ⋆ h(b)`). Calling a loose metaphor a functor overclaims. Human systems also break **reciprocity**, **energy conservation**, and **LTI linearity**. | **Operationalize as testable *structural/functional parity*** (candidate *bond-graph* map once effort/flow pairs are measurably defined). |
| **Impedance / Reactance (`X = ωL − 1/(ωC)`)** | `analogical` + `dialectical` | Structural/functional parities exist for *damping/friction* (`R`), *buffering/saturation* (`C`), *inertia / rate-of-change opposition* (`L`), and *frequency-dependent phase lag* (overwhelm when cadence exceeds processing speed). | Linear impedance `Z(ω)` assumes time-invariance and superposition; humans adapt their effective opposition *while* interacting. (Separate note: keep `electrical_reactance_analogy` distinct in code schemas from Brehm's `psychological_reactance`—not implying the user conflated them lexically.) | **Deferred** until effort/flow pairs are operationally measurable and nonlinear adaptation can be tested against simpler lag/saturation models. |
| **Hysteresis** | `analogical` + `empirical` | **Domain-general math** (not EM-specific): path-dependent loops where breaking and rebuilding follow different curves (e.g., trust, depression symptom networks, attitude shifts). | Easy to *assume* qualitatively; **hard to prove statistically** from noisy longitudinal data (requires observing transitions in *both* directions, not just one drop!). | **KEEP — Rung 1 priority.** Minimal 2–3 parameter operator testable against a symmetric linear null. |
| **Near-decomposability** | `deductive` + `empirical` | **Strongest architectural insight.** Fast intra-subsystem equilibration + slow inter-subsystem leakage (Simon 1962; NDH/NDBP 2025) explains why systems *look* cleanly modular and stable over short windows—and aligns directly with `haha-workbench`'s nested `temporalScale.ts`. | **Boundary trap:** assuming subsystems are *fully* decomposable misses slow cross-period / cross-week drift (e.g., unaddressed slights accumulating across weeks). Conversely, coupling *everything* destroys tractability. | **KEEP — core organizing principle.** Separate fast (minute/period), medium (day/week), and slow (month/term) variables explicitly. |
| **Nested ecological layers (dormant / trigger-driven)** | `analogical` + `empirical` | Aligns directly with Bronfenbrenner's nested bioecological systems (micro→meso→exo→macro→chrono) + Simon's slow variables: outer contexts stay quasi-constant/dormant until a trigger switches them on nonlinearly, and their footprint often hides inside local baseline/hysteresis offsets. | **Confounding trap:** if dormant context switches are unlogged, they masquerade as *internal* hysteresis or sudden psychological "jumps"! | **KEEP — explicit contextual trigger layer** (discrete event log + slow parameter modulation in hybrid DDE/ABM tools). |
| **Stable attractors, thresholds & "invisible" dynamics** | `analogical` + `empirical` | Deep basins of attraction keep behavior flat/boring under small pushes—making causal structure look "invisible" until a tipping point is crossed. Matches cusp catastrophe & symptom-network models. | **Empirical fitting risk:** catastrophe models are notoriously hard to distinguish from smooth nonlinearities or unmeasured confounders in noisy human data (`PMC4506274`, Wagenmakers et al. 2005). Absence of Early Warning Signals (EWS) can also mislead decision-makers (`PMC11978447`). | **KEEP as testable hypothesis**—always compete against a smooth/gradual drift null model. |
| **Dyad: Kuramoto → Group: Asymmetric swarmalators** | `analogical` + `empirical` | **Directly grounded in active 2025–2026 physics.** Non-reciprocal swarmalators and asymmetric time-delay structure reshape collective phases (async, phase wave, static `π`, active `π`, unsteady). | **Classroom pushback:** classic swarmalators move *freely* in 2D space. Real students are **seat-pinned** most periods! | **KEEP — Rung 2 priority**, modified to **seat-pinned non-reciprocal swarmalators** (teacher moves freely, students pinned or rotating per period, optional social-affinity coordinate). |
| **2nd-order cybernetics for agents** | `analogical` + `deductive` | Captures recursive self-adjustment: agents respond not just to raw input, but to *how their own prior actions shifted the interaction* (von Foerster's eigenbehavior; 2026 *Agent Cybernetics* framing). | Unbounded recursion ("I think you think I think…") turns into unidentifiable prose soup. | **KEEP — Rung 3 priority**, **strictly capped at 2 levels**: Level 1 controller + Level 2 meta-adaptation of sensitivity/setpoints. |
| **Perturbable points & limits (not test scores)** | `dialectical` + `empirical` | Exactly the right systems goal: locate **controllable, high-sensitivity levers** (Meadows 1999) and map **where interventions fail** (deep basins, hysteresis lock-in, sloppy/unidentifiable knobs, unintended oscillations). | **Controllability ≠ observability ≠ ethics:** a parameter that moves the model isn't automatically ethically, practically, or legally perturbable in real life. | **Use global sensitivity (`SALib`), bifurcation mapping (`BifurcationKit.jl`), and `do`-intervention tests**—never equate correlation with lever power. |
| **Mental / psychological locus & null findings** | `dialectical` + `empirical` | Honest and scientifically mature. Latent psychological states lack Henry/Farad meters; **a well-designed null finding eliminates dead-end complexity** and is real progress. | Risk of **post-hoc rescue** ("the mechanism exists, just below our noise floor / threshold!") making the hypothesis unfalsifiable. | **Pre-register thresholds, sample bounds, and null-acceptance criteria** *before* collecting data. |
| **"Complex yet parsimonious" modeling** | `deductive` | **Generative parsimony** (a few simple coupled rules yielding rich emergent regimes—like Kuramoto or Schelling) is the gold standard of complex systems science. | Danger of confusing *generative parsimony* with *parameter bloat* (stacking hysteresis + RLC + delays + swarmalators + 2nd-order observer = 30+ free knobs that can fit anything). | **Climb one rung at a time.** Every added mechanism must beat the simpler rung on **out-of-sample chronological prediction** (TGB rule). |
| **Standard ABMs lack all this** | `empirical` | True as an **off-the-shelf packaging gap** (Mesa/NetLogo do not ship built-in hysteresis + delayed non-reciprocal swarmalators + 2nd-order self-models). | Not a mathematical wall: per-agent ODEs/DDEs + operators *are* a hybrid dynamical ABM. | Wire proven scientific tools (`BifurcationKit.jl`, `DelayDiffEq.jl`, `RxInfer.jl`, `SALib`, `ewstools`, `ctsem`) behind `ISimulationTracePort`. |

---

## 3. Structure-Preserving Analogies & Parity Notes

### 3.1 Bond-Graph / Circuit Analogy: Preserved vs. Dropped

The established engineering discipline for cross-domain circuit math is **bond graphs** (Paynter 1961): pairing generalized *effort* (`e`) and *flow* (`f`) across domains. Applying it to human interaction reveals exactly what survives and what breaks:

| Concept | Electrical Domain | Candidate Human Analog | Preserved Structure | Dropped / Broken Structure |
| --- | --- | --- | --- | --- |
| **Resistance (`R`)** | Voltage drop per current (dissipation) | Friction, fatigue, distraction, communication decay | Monotonic damping; energy/attention loss | No strict thermal/Joule conservation law |
| **Capacitance (`C`)** | Charge stored per voltage | Emotional/cognitive buffer, rapport reservoir, working memory | Integration over time, saturation, discharge tail | Human capacity shifts dynamically with context/sleep |
| **Inductance (`L`)** | Back-EMF resisting rate of change `dI/dt` | Stance momentum, habit inertia, switching cost | Opposes *rapid* reversals; overshoot after push | Not measurable in Henries; no magnetic flux field coupling |
| **Impedance (`Z = R + jX`)** | Frequency-dependent linear opposition + phase shift | Overwhelm/mismatch when message cadence outpaces processing | Qualitative "mismatch reflects energy / reduces uptake" | **Breaks LTI linearity, superposition, and time-invariance** |
| **Reciprocity / KCL / KVL** | Lorentz reciprocity; energy conservation | — | None | **Completely breaks:** human power, authority, and attention are **non-reciprocal** (`K_ij ≠ K_ji`) and active/open |
| **Hysteresis (B–H / Preisach)** | Residual magnetization after field reverses | Asymmetric trust/rapport, burnout, entrenched beliefs | **Fully preserved** as a general path-dependent operator | Still requires operational input/output variables and two-way reversal data |

### 3.2 Structural/Functional Parity Test for "Reactance" *(Strawman Correction)*
- **Prior draft error corrected:** Earlier text framed this as a "lexical word collision" as though the user confused two English words. **That was a strawman.** The user explicitly intends **homomorphic structural/functional parity**—asking whether **frequency-dependent opposition/lag** (electrical reactance `X = ωL − 1/(ωC)`) maps functionally onto **human rate/cadence resistance and psychological pushback** ([Brehm 1966 / PRPM](https://reaktanz.ifkw.lmu.de/the-pschological-reactance-process-model-a-new-perspective-on-resistance/)).
- **Honest structural comparison (what *does* and *does not* share shape):**
  - *Functional similarity (preserved candidate):* Fast/high-frequency pressure (rapid-fire demands, nagging, overloaded pacing) triggers **disproportionate pushback and phase lag** rather than proportional compliance—whereas slow/buffered pacing passes through with lower resistance.
  - *Structural divergence (breaks homomorphism):* Electrical `jX` is **passive and reversible** (driving frequency reverses cleanly without memory). Psychological resistance is **appraisal-gated, nonlinear, irreversible/hysteretic, and state-modifying** (threatening autonomy once permanently raises future baseline resistance!).
  - *Schema hygiene only:* In code/specs, still use distinct IDs (`freq_opposition_op` vs. `autonomy_reactance_op`) so engineers test the parity explicitly rather than hardcoding them as identical equations.

### 3.3 Bioelectromagnetics Reality Check (Context from Turn 1)
- Heart magnetic field: ~1 nT at the heart, ~0.1 nT at the chest surface (10–100 pT at ~3 cm, [PMC11435997](https://pmc.ncbi.nlm.nih.gov/articles/PMC11435997/)).
- Brain magnetic field (MEG): ~100 fT–2 pT.
- Earth's steady geomagnetic field is roughly **tens of thousands to millions of times stronger** than body-surface/brain biomagnetic fields, and magnetic dipoles decay steeply with distance (`1/r³`).
- Peer-reviewed 2026 review ([Sensors 26(5):1738 / PMC12986840](https://pmc.ncbi.nlm.nih.gov/articles/PMC12986840/)) flags weak HEMF magnitude as a major barrier to direct external biological coupling claims.
- Intrabrain *ephaptic* coupling ([Frontiers 2026](https://www.frontiersin.org/journals/human-neuroscience/articles/10.3389/fnhum.2026.1747899/full)) operates inside tissue over microscopic distances—not across meters of air.

---

## 4. Near-Decomposability, Stable Attractors & Thresholds

### 4.1 Why Most Underlying Dynamics Look "Invisible" or Flat
Combining three established bodies of theory explains the user's observation cleanly:

1. **Near-decomposability & timescale separation** (Simon 1962; Simon & Ando 1961; network formulation [arXiv:2501.12748](https://arxiv.org/abs/2501.12748), Jan 2025):
   - Complex systems exhibit strong, **fast** coupling *inside* subsystems (e.g., moment-to-moment turn-taking within a desk cluster or one 40-min lesson) and weak, **slow** coupling *between* subsystems (e.g., drift in a student's baseline trust in the teacher across weeks).
   - **Consequence for observation:** If you only measure over a short window (one period), subsystems appear independent and static. If you only measure once a semester, fast oscillations average out. You need **nested multi-scale sampling** (aligned with HAHA's `temporalScale.ts`).
2. **Attractors & basins of attraction:**
   - A stable psychological or classroom state (e.g., *"engaged routine"* vs. *"quietly checked out"*) sits in a potential well. Small perturbations decay back to the same equilibrium, making hidden coupling invisible—until either the push exceeds the **basin boundary** or slow parameter drift flattens the well itself.
3. **Bifurcation thresholds, hysteresis & Early Warning Signals (EWS):**
   - **Cusp catastrophe flags** (van der Maas & Molenaar 1992; SFI Press 2024; [ComplexPsych ch. 3](https://santafeinstitute.github.io/ComplexPsych/ch3.html)): *sudden jumps*, *bimodality*, *inaccessibility* (middle states unstable), *hysteresis* (forward and reverse thresholds differ), and *divergence*.
   - **Network hysteresis** (Borsboom & Cramer, [PMC5269502](https://pmc.ncbi.nlm.nih.gov/articles/PMC5269502/) — Principle 5): self-sustaining feedback in **strongly connected** variable networks locks a state in place *even after the triggering stressor disappears*, whereas weakly connected networks recover smoothly.
   - **Critical slowing down (CSD):** as a basin flattens approaching a tipping point, recovery from small bumps slows → **rising variance** and **rising lag-1 autocorrelation** (`AC(1)`).
   - **Critical caution (why not to over-claim EWS):** Empirical fitting of longitudinal cusp models remains statistically fragile ([PMC4506274](https://pmc.ncbi.nlm.nih.gov/articles/PMC4506274/)); EWS appear before *some* non-catastrophic shifts too (Dakos et al. 2024); and in decision systems, *not* seeing an EWS can induce riskier behavior ([PMC11978447](https://pmc.ncbi.nlm.nih.gov/articles/PMC11978447/)).

---

## 5. Dyad → Group Dynamics & Bounded 2nd-Order Cybernetics

- **Dyad (`N = 2`) — Asymmetric delayed Kuramoto:**
  Two coupled phase oscillators `(θ₁, θ₂)` with natural cadences `(ω₁, ω₂)`, non-reciprocal coupling `(K₁₂ ≠ K₂₁)`, and propagation/processing delays `(τ₁₂ ≠ τ₂₁)`. Cleanly captures leader/follower entrainment vs. drift.
- **Classroom (`N = 26`) — Seat-pinned non-reciprocal swarmalators:**
  Inspired by O'Keeffe, Hong & Strogatz (2017), the non-reciprocal swarmalator review ([arXiv:2510.09819](https://arxiv.org/html/2510.09819v1), Oct 2025), and asymmetric time-delay structure ([Phys. Rev. E, Sep 2026](https://journals.aps.org/pre/accepted/10.1103/nvd6-pj1f) / [arXiv:2605.11713](https://arxiv.org/html/2605.11713v1)):
  - **Key adaptation:** Students remain **pinned to assigned seats** (or jump discretely at period/day boundaries), while the **teacher moves freely** in 2D and agents optionally carry a continuous *social affinity / attention distance* coordinate.
  - Key finding from 2026 delay-structure work: the **asymmetry pattern of delays** (not just their magnitude) alters the collective phase diagram (`async`, `phase wave`, `static π`, `active π`, `unsteady`).
  - Readouts: phase order parameter `R(t)`, space–phase correlation `S(t)`, subgroup cluster stability.
- **Bounded 2nd-order cybernetics (exactly 2 levels):**
  - *Level 1 (acting controller):* observes local signals, updates internal state & acts.
  - *Level 2 (self-observing meta-layer):* tracks a compact model of *how its own cadence/style changed the other's responsiveness*, updating its own sensitivity or target cadence (approaching von Foerster's **eigenbehavior** attractor—conceptually compatible with **second-order regulation** in [arXiv:2605.10754](https://arxiv.org/html/2605.10754v1) and **Active Inference / generalized synchrony** in Friston & Frith 2015, without requiring infinite observer stacks).

---

## 6. Critical Realism, Mental Constructs, Ergodicity & Why Null Findings Win

1. **Critical Realism — stratified ontology (Roy Bhaskar, 1975/1979; [CRN](https://criticalrealismnetwork.org/critical-realism/)):**
   The user's explicit philosophical stance aligns cleanly with why open human systems behave unexpectedly:
   - **Empirical** *(what we actually measure/observe)* ⊂ **Actual** *(events that occur, observed or not)* ⊂ **Real** *(enduring generative mechanisms, powers, and liabilities—often active **without** producing manifest surface patterns when counteracted in open systems!)*.
   - **Anti-epistemic fallacy:** Failure to measure a latent mechanism directly does *not* make it unreal—*and* avoids forcing closed-lab physics expectations onto open social systems.
   - **Discipline guardrail (pushback):** Critical Realism must **not** become an unfalsifiable shield. When claiming a Real mechanism was "counteracted," **name and pre-register the specific counteracting ecological mechanism** so the claim stays testable.
2. **The ergodicity / within-person trap** (Bringmann 2021, *Psychopathological Networks*):
   Group-level (between-person) averages across 30 students do **not** guarantee the same dynamical equations hold *within* one student over time. Real-world tests must track **within-person longitudinal trajectories**, not just end-of-term cross-sectional snapshots.
3. **Latent measurement gap:**
   Unlike voltage or magnetic flux, psychological states (*trust*, *rapport*, *load*, *readiness*) are **latent constructs**. Every indicator has measurement error, demand bias, and reactivity (asking a student *"do you feel disengaged?"* every 10 minutes alters the very classroom state being measured!).
4. **Rule against unfalsifiable rescue:**
   When a complex model fails to beat a simpler model on real data, resist saying *"the attractor/hysteresis is just invisible here."* Record a **real null finding for the tested scale, instrument, and logged context**—that protects parsimony and rules out dead-end complexity.

---

## 7. Real-World Empirical Test Plan (Classroom Pilot)

> **Ethics & Governance First:** Any real-world human/classroom study requires informed consent (institutional/school approval, teacher & guardian consent, student assent for minors), strict anonymization, zero punitive grading linkage, and minimal classroom disruption. **Start with non-invasive behavioral logs + ultra-brief EMA—no bio-EM hardware required for H1–H4.**

### 7.1 Measurement Architecture (Nested Burst EMA + Behavioral Logs)
Following established classroom/student EMA methodology ([Frontiers 2023 / PMC10151645](https://pmc.ncbi.nlm.nih.gov/articles/PMC10151645/); validity review [PMC9163273](https://pmc.ncbi.nlm.nih.gov/articles/PMC9163273/); burst-sampling lessons from the TIME Study [PMC12590043](https://pmc.ncbi.nlm.nih.gov/articles/PMC12590043/), Oct 2025; student compliance [PMC11668991](https://pmc.ncbi.nlm.nih.gov/articles/PMC11668991/)):

- **Burst cadence (aligns with Simon's near-decomposability):**
  - *Fast layer (period/minute, observed unobtrusively):* seating map + teacher zone/circulation dwell times + directed interaction counts (teacher→student, student→teacher, peer-group). (Manual observer sheet or simple anonymized zone tally—respecting audio/video privacy rules.)
  - *Medium layer (daily, 15–30 s micro-check):* 2–3 Likert/slider items on current **attention / perceived approachability / mental load** (minimizing survey fatigue & reactivity).
  - *Slow layer (weekly / multi-week bursts across a term):* brief baseline **rapport / psychological safety** + seating-change event log (natural perturbation!).
- **Missingness & reactivity check:** Log response timestamps & compliance rates per burst; compare classrooms/days with vs. without micro-checks if feasible.

### 7.2 Four Pre-Registered Hypotheses vs. Simpler Null Models

| ID | Complex Hypothesis | Simpler Null / Competitor | Observable Prediction | Clear Falsifier (Null Result) |
| --- | --- | --- | --- | --- |
| **H1 (Hysteresis)** | Rapport/engagement shows **asymmetric path dependence**: after a negative friction/neglect episode, recovery requires *stronger or longer* positive attention than the initial drop. | Symmetric linear AR(1) / exponential smoothing (`buildRate == decayRate`). | Held-out **chronological** prediction error is significantly lower for the asymmetric/hysteresis operator, *and* forward-vs-reverse trajectories form distinct curves across comparable attention levels. | Asymmetric/hysteresis parameters do not beat symmetric AR(1) out-of-sample (within pre-registered equivalence margin), or `buildRate ≈ decayRate`. |
| **H2 (Near-decomposability)** | Fast within-period interaction noise decouples from slow multi-week baseline trust, with weak cumulative leakage across weeks. | (a) Single-timescale model, OR (b) memoryless i.i.d. daily shocks. | Variance/autocorrelation structure shows distinct fast (minute/period) and slow (week+) decay constants; cross-timescale coupling improves week-ahead baseline forecasts. | A single relaxation timescale matches out-of-sample forecasting equally well or better. |
| **H3 (Thresholds & EWS)** | Disengagement/rapport shifts occur via **abrupt transitions** preceded by rising rolling variance & lag-1 autocorrelation (CSD). | Smooth gradual drift (linear/spline trend) or random walk. | Regime-change detector finds steeper jumps than gradual trend null, *and* CSD indicators rise above shuffled-time surrogates before transitions (accounting for false positives!). | Transitions look smooth/unimodal, OR CSD indicators fail to outperform time-shuffled surrogates. |
| **H4 (Pinned non-reciprocal coupling)** | Teacher spatial path + asymmetric delays/turn-taking predict subgroup clustering and participation inequality beyond proximity alone. | Distance-only contact model or **random-shuffle baseline** (matching HAHA's RHEM-inspired seeded shuffle). | Actual spatial + delayed-turn sequence predicts subgroup synchrony / missed-student streaks significantly above shuffled baseline (`z`-score & chronological split). | Actual sequence falls inside the random-shuffle distribution (`|z| < 2`) or distance-only explains all variance. |

### 7.3 Pre-Registration & Reproducibility Checklist
Before collecting real data (e.g., OSF preregistration or versioned repo file):
1. **Constructs & exact items locked** (exact wording, scale anchors, units—no post-hoc item dropping).
2. **Sample size & power check** *(to be computed via simulation-based power analysis from pilot variance before preregistering—do not guess numbers)*.
3. **Chronological split locked** (inspired by TGB/TGB-Seq: train on earlier weeks, predict *future* weeks—never random k-fold leakage!).
4. **Parameter bounds & `fail_loudly` rule** (via `OddVisaSpec`—no silent fallback defaults).
5. **Stopping rule & null publication pledge:** Commit to archiving **both positive and null results** (plus anonymized synthetic/aggregated data receipts) regardless of outcome.
6. **Natural perturbations preferred over artificial harm:** Use existing schedule events (exam stress weeks, planned seating rotations, teacher rotation/substitution) rather than artificially ignoring students!

---

## 8. Nested Ecological Systems & Panarchy (Slow–Fast, `Revolt` & `Remember`)

Synthesizing Bronfenbrenner's nested bioecological model (**micro → meso → exo → macro → chronosystem**, [Bronfenbrenner 1994](https://www.ncj.nl/wp-content/uploads/media-import/docs/6a45c1a4-82ad-4f69-957e-1c76966678e2.pdf); [PMC10801006](https://pmc.ncbi.nlm.nih.gov/articles/PMC10801006/)) with Simon's near-decomposability and **Gunderson & Holling's Panarchy (2002; [arXiv:2012.14312](https://arxiv.org/html/2012.14312v1); [PMC10750855](https://pmc.ncbi.nlm.nih.gov/articles/PMC10750855/))** gives both the *rings* and their *cross-scale dynamics*:

| Ecological Ring | Typical Classroom Factor | Default Operational State | Trigger / Wake-Up Event | How It Hides Inside Local Dynamics |
| --- | --- | --- | --- | --- |
| **Microsystem** | Teacher–student & peer interaction, desk layout | Active (fast: sec–min–period) | Daily attendance, seating swap | Directly visible in interaction traces |
| **Mesosystem** | Home ↔ school link, peer cliques across classes | Weakly coupled / slow drift | Parent call, cross-class conflict | Shifts a student's baseline openness/intercept |
| **Exosystem** | School schedule, teacher workload, admin policy | Dormant / quasi-constant | Policy change, timetable crunch, teacher illness | Changes teacher's *available capacity* & circulation rate |
| **Macrosystem** | Cultural norms, exam culture, authority expectations | Frozen parameter on short runs | High-stakes exam season, cultural norm shift | Alters hysteresis **thresholds** & power asymmetry (`K_ij ≠ K_ji`) |
| **Chronosystem** | Term arc, developmental stage, cumulative history | Monotonic slow drift | Year transition, prolonged stress streak | Deepens or flattens **attractor basins** over months |

### Panarchy Cross-Scale Mechanics (`r → K → Ω → α`)
Each nested level cycles through **exploitation/growth (`r`)**, **conservation/rigidity (`K`)**, **release/disruption (`Ω`)**, and **reorganization (`α`)**—linked across slow and fast scales by two explicit pathways:
- **`Revolt` (bottom-up cascade):** Fast, small-scale disturbances (e.g., cumulative student burnout, local classroom refusal, grassroots open-access sharing) propagate **upward** and trigger collapse/release (`Ω`) in a slow upper level that has grown rigid/brittle in its `K` phase.
- **`Remember` (top-down constraint):** Slow, large-scale accumulated memory (institutional habits, cultural norms, policy templates, prior trauma/trust) stabilizes and constrains **how** a fast lower level reorganizes (`α`) after a disruption—explaining why classrooms often snap back to the old pattern after a reform workshop!
- *Empirical caveat:* As recent reviews note (`arXiv:2012.14312`), Panarchy is a powerful **heuristic framework**—it still requires concrete variable mapping before claiming fitted quantitative transitions.

### Complicated Machine vs. Complex Adaptive System
- **Contrast needed everywhere (incl. Systemantics):** Even a *small* classroom is a **complex adaptive living system** (self-organizing, nested, non-additive, path-dependent)—never a **complicated machine** (fixed separable parts, additive scaling). Treating scaling & resource throughput as "success" converts living micro-adaptability into rigid `K`-phase bureaucracy primed for collapse or `Revolt`.

- **Why this matters for operationalization:** Do **not** model all five rings at the same tick rate. Represent dormant outer layers as **quasi-constant slow parameters + discrete event triggers** (switching/modulating inner thresholds, coupling weights `K_ij`, or hysteresis widths `up/down` only when activated), with explicit hooks for `Revolt` (upward threshold crossing) and `Remember` (downward baseline restoration).
- **Confounding guardrail:** Unlogged outer triggers *masquerade* as internal hysteresis or unexplained psychological jumps. Even a simple timestamped context-event log (`exam_week`, `seat_rotation`, `sub_teacher`, `holiday_return`) protects mechanism attribution.

---

## 9. Operationalization & Existing Tool Stack (Do Not Reinvent Wheels)

Instead of hand-coding numerical continuation, Bayesian inference, or sensitivity theory inside prose or toy scripts, wire proven open-source scientific tools behind HAHA Workbench's hexagonal seam (`ISimulationTracePort`):

| Mechanism Needed | Existing Open-Source Tool | Exact Capability | Language / Role | Evidence Status |
| --- | --- | --- | --- | --- |
| **Bifurcations, tipping points & hysteresis loops** | **[`BifurcationKit.jl`](https://github.com/bifurcationkit/BifurcationKit.jl)** + `DDEBifurcationKit.jl` | Automatic continuation of equilibria, fold/cusp points, periodic orbits, and **delay-differential bifurcations** | Julia sidecar (maps exact thresholds!) | `tool_docs_checked` |
| **Delayed ODEs, discontinuous triggers & agents** | **`Agents.jl` + `DelayDiffEq.jl`** (SciML) | Hybrid continuous-space agents + DDE history + event callbacks (dormant ecological layer wake-ups!) | Julia sidecar (Rung 2 engine) | `api_checked` / `secondary_only` |
| **Reactive hierarchical Active Inference / 2nd-order adaptation** | **[`RxInfer.jl`](https://github.com/ReactiveBayes/RxInfer.jl)** ([docs](https://rxinfer.com/)) | Variational free-energy message passing on factor graphs, hierarchical precision estimation, streaming updates | Julia sidecar (Rung 3 engine) | `tool_docs_checked` |
| **Global sensitivity & leverage-point ranking** | **[`SALib`](https://salib.readthedocs.io/)** | Sobol (`S1`/`S2`/`ST`), Morris screening, FAST — tells you *which* knobs move the system vs. dead parameters | Python sidecar (leverage scanner!) | `tool_docs_checked` |
| **Early warning signals (CSD) & bifurcation classification** | **[`ewstools`](https://github.com/ThomasMBury/ewstools)** (Python) / **[`EWSmethods`](https://github.com/duncanobrien/EWSmethods)** (R) | Detrending, rolling variance, lag-1 AC, spectral EWS, multivariate EWS, synthetic bifurcation tests | Python / R analysis sidecar | `tool_docs_checked` |
| **Discovering governing equations from longitudinal traces** | **[`PySINDy`](https://github.com/dynamicslab/pysindy)** | Sparse identification of nonlinear dynamics (`dx/dt = f(x)`) directly from time-series data | Python sidecar (mechanism discovery) | `tool_docs_checked` |
| **Within-person longitudinal latent state-space modeling** | **[`ctsem`](https://cran.r-project.org/package=ctsem)** (Driver et al. 2017) | Continuous-time SDEs for **unequal time intervals**, latent psychological states, within- vs. between-person effects, exogenous shocks (`N=1` or panel) | R sidecar (real-world EMA fitter!) | `tool_docs_checked` |
| **Spatial / multi-level ABM + discrete event triggers** | **Mesa `3.5.5`** (already wired!) + **GAMA `2026.12.1`** | Browser-safe comparison baseline; multi-scale spatial environments & triggerable context layers | Python / Java | Mesa: `executed_locally`; GAMA: `api_checked` |
| **Browser-interactive zero-dep core & UI** | **`haha-workbench` `src/core/`** | Pure deterministic Rung 1–2 kernels + SVG/HTML visual craft scenes & `OddVisaSpec` fail-loudly contracts | TypeScript (zero runtime deps) | `built` / `tested` |

**Recommended minimal pipeline:**
`OddVisaSpec` (contract + ecological trigger schedule) → `TS Core` (fast browser interactivity) **↔** `Julia/Python/R Sidecars` (`DelayDiffEq`/`BifurcationKit` maps attractors & hysteresis loops → `SALib` ranks real levers → `ctsem`/`ewstools` tests against real within-person longitudinal data).

---

## 10. Finding Perturbable Points — and Their Real Limitations

> **Full standalone expansion:** See [leverage-limits-material-symbolic-2026.md](leverage-limits-material-symbolic-2026.md) for the complete **Input/Fulcrum/Beam** mechanics, **Material vs. Symbolic** spectrum, Meadows (1999/2001) re-reading, historical backlash cases, **POSIWID**, unified **10 Hard Limits**, and **Pre-Flight Checklist**.

Since the goal is **real human mechanism modeling (not test scores)**, every candidate intervention must be evaluated across **leverage type, basin resistance, identifiability, and ethical reachability**:

1. **Meadows' Leverage Hierarchy (1999, [archive](https://donellameadows.org/archives/leverage-points-places-to-intervene-in-a-system/)):**
   - *Shallow / often absorbed by basins:* tweaking **parameters/numbers** (e.g., nagging slightly louder or adding 1 extra question inside an entrenched disengagement basin).
   - *Medium:* **buffers/capacities** (rest/cognitive slack), **feedback delays** (cutting response lag *or* avoiding over-fast oscillation!), **reinforcing/balancing loop gains**.
   - *Deep:* **information flows** (who notices whom — seating/circulation rules!), **rules & norms**, **self-organization / distributed control** (Davis & Sumara), and **system goals/paradigms**.
2. **Five Hard Limits on Perturbable Points (Always Model Explicitly):**
   - **Hysteresis lock-in / asymmetry:** A push sufficient to prevent crossing a threshold is *too weak* to pull the system back once flipped. (Prevention lever ≠ recovery lever!)
   - **Dormant ecological veto:** Pushing inside the microsystem (classroom tone) can saturate against an active exosystem/macrosystem constraint (e.g., sleep debt, exam panic, policy rule).
   - **Observability ≠ Controllability:** Some signals are easy to *see* (posture, quietness) without being causal levers; some real levers (latent perceived safety, home stressors) are hard to observe directly.
   - **Sloppy / unidentifiable parameters:** Nonlinear models often have many parameter combinations yielding nearly identical traces—so global sensitivity (`SALib` total-order `ST` + interaction `S2`) must distinguish genuinely dominant levers from redundant curve-fit knobs. *(Note: Gutenkunst et al. 2007 "sloppy models" principle cited as conceptual anchor — `secondary_only`, verify exact citation before formal publication.)*
   - **Backfire / wrong-direction push & ethics:** As Meadows warns, pushing a real leverage point *too fast* or in the *wrong direction* (e.g., shrinking feedback delay until the loop oscillates wildly) worsens instability; and real human interventions face hard consent/autonomy limits (some mathematically high-leverage knobs are ethically off-limits).

---

## 11. Minimal Build Ladder Inside `haha-workbench`

Follow strict **one-rung-at-a-time** verification behind the existing zero-dep seams ([`src/core/index.ts`](../../src/core/index.ts), [`src/core/simulationSpec.ts`](../../src/core/simulationSpec.ts), [`src/ports/ISimulationTracePort.ts`](../../src/ports/ISimulationTracePort.ts)):

1. **Rung 1 — Hysteresis operator (`src/core/hysteresisOperator.ts`, 2–3 params):**
   Zero-dep backlash / dual-threshold / asymmetric build-break operator plugged into classroom rapport/engagement.
   *Gate:* Unit test proving closed hysteresis loop under cycle-up/down/up input + comparison against symmetric linear baseline.
2. **Rung 2 — Dyad Kuramoto → Pinned Non-Reciprocal Swarmalators (`src/core/coupledOscillators.ts`):**
   - `N = 2` dyad mode: asymmetric delayed Kuramoto (`K₁₂ ≠ K₂₁`, `τ₁₂ ≠ τ₂₁`).
   - `N = 26` classroom mode: seat-pinned students (optional period/day seat swaps) + free-moving teacher + asymmetric delay structure + **contextual ecological trigger schedule** (dormant outer parameters waking on discrete events).
   *Gate:* Order parameters `R(t)` and `S(t)` reproduced across symmetric vs. asymmetric delay sweeps; dual-engine numerical check against `DelayDiffEq.jl` / `BifurcationKit.jl` (or Python `scipy`).
3. **Rung 3 — Bounded 2nd-Order Observer (`observerMetaState`):**
   One Level-2 adaptation variable per agent updating its sensitivity/cadence estimate; test for stable **eigenbehavior** attractors vs. runaway oscillation (optional `RxInfer.jl` sidecar).
4. **Rung 4 — Perturbation & Leverage Scanner (`SALib` + `do`-intervention sweep):**
   Run global Sobol/Morris sensitivity + counterfactual intervention pulses (before vs. after threshold crossing) to emit a **Leverage & Limit Map** (effective levers, dead zones, backfire regions, hysteresis lock-in cost).
5. **Deferred (requires measurable effort/flow units first):**
   Nonlinear **bond-graph `R/L/C` impedance** and literal **bio-EM SNR test layer**.
6. **Optional Ontology Sync (Layer M):**
   Enrich `ontology/arenas/modeling-systems/modeling-systems.cue` with `mod:hysteresis-operator`, `mod:bond-graphs`, `mod:non-reciprocal-swarmalators`, `mod:second-order-cybernetics`, `mod:ecological-systems-bronfenbrenner`, and explicit structural-parity notes.

---

## 12. Annotated Literature & Tool Ledger

| Work / Tool | Year & Link | Domain | Core Finding / Takeaway | Evidence Status |
| --- | --- | --- | --- | --- |
| **Simon — *The Architecture of Complexity*** | 1962 ([PDF](https://faculty.sites.iastate.edu/tesfatsi/archive/tesfatsi/ArchitectureOfComplexity.HSimon1962.pdf)) | Complex systems | Near-decomposability: fast intra-subsystem dynamics, slow inter-subsystem coupling. | `secondary_only` |
| **Network Near Decomposability (NDH & NDBP)** | Jan 2025 ([arXiv:2501.12748](https://arxiv.org/abs/2501.12748)) | Network science | Extends Simon's block-diagonal near-decomposability to real-world complex networks. | `secondary_only` |
| **Bronfenbrenner Bioecological Systems** | 1979/1994 ([PDF](https://www.ncj.nl/wp-content/uploads/media-import/docs/6a45c1a4-82ad-4f69-957e-1c76966678e2.pdf), [PMC10801006](https://pmc.ncbi.nlm.nih.gov/articles/PMC10801006/)) | Education / ecology | Nested micro→meso→exo→macro→chronosystem layers; PPCT model. | `secondary_only` |
| **Meadows — *12 Leverage Points*** | 1999 ([archive](https://donellameadows.org/archives/leverage-points-places-to-intervene-in-a-system/)) | Systems dynamics | Ranks intervention power from shallow parameters up to loops, flows, rules, goals & paradigms. | `secondary_only` |
| **Heart's EM Field Review** | Mar 2026 ([Sensors / PMC12986840](https://pmc.ncbi.nlm.nih.gov/articles/PMC12986840/)) | Bioelectromagnetics | Cardiac ~1 nT / ~0.1 nT surface; explicitly notes weak fields are considered biologically irrelevant for external coupling. | `secondary_only` |
| **Magnetocardiography Review** | Sep 2024 ([PMC11435997](https://pmc.ncbi.nlm.nih.gov/articles/PMC11435997/)) | Bioelectromagnetics | Cardiac peak 10–100 pT at ~3 cm; SQUID requires shielding & cm-scale proximity. | `secondary_only` |
| **Ephaptic Field Historical Review** | 2026 ([Frontiers](https://www.frontiersin.org/journals/human-neuroscience/articles/10.3389/fnhum.2026.1747899/full)) | Neuroscience | Local electric/EM fields sculpt activity *inside* neural tissue (not meter-scale air gaps). | `secondary_only` |
| **Inter-Brain Synchrony Systematic Review** | Oct 2025 ([PMC12564765](https://pmc.ncbi.nlm.nih.gov/articles/PMC12564765/)) | Social neuroscience | IBS varies by condition, dyad, and context; causal vs. sensory coupling remains active research. | `secondary_only` |
| **Synchrony Across Brains** | 2025/2026 ([PMC12668431](https://pmc.ncbi.nlm.nih.gov/articles/PMC12668431/)) | Social neuroscience | Open question: when is synchrony a causal mechanism vs. epiphenomenon? | `secondary_only` |
| **Interpersonal Closeness & IBS** | Jan 2026 ([PMC12909909](https://pmc.ncbi.nlm.nih.gov/articles/PMC12909909/)) | Social neuroscience | Causal testing of closeness ↔ IBS. | `secondary_only` |
| **Swarmalators Theory & Application Review** | Oct 2025 ([arXiv:2510.09819](https://arxiv.org/html/2510.09819v1)) | Statistical physics | Comprehensive review incl. non-reciprocal swarmalators (building on O'Keeffe et al. 2017). | `secondary_only` |
| **Asymmetric Time Delay in 1D Swarmalators** | Sep 2026 ([Phys. Rev. E](https://journals.aps.org/pre/accepted/10.1103/nvd6-pj1f) / [arXiv:2605.11713](https://arxiv.org/html/2605.11713v1)) | Nonlinear dynamics | Delay *structure* (not just magnitude) reshapes collective phase diagram (active vs. unsteady states). | `secondary_only` |
| **Active Inference Network / Songbirds** | 2015 / web sim ([Active Inference Inst.](https://activeinference.org/simulations/active_inference_network_v2.html)) | Computational cogsci | Generalized synchrony (Friston & Frith 2015) + Kuramoto threshold + Markov blankets. | `secondary_only` |
| **Collective Behavior via Active Inference** | 2026 ([Entropy 28(5):491](https://www.mdpi.com/1099-4300/28/5/491)) | Multi-agent active inf. | Gaussian belief updating over latent trust/empowerment setpoints. | `secondary_only` |
| **Agent Cybernetics (2nd-Order Regulation)** | May 2026 ([arXiv:2605.10754](https://arxiv.org/html/2605.10754v1)) | Cybernetics / AI | Frames reward-model adaptation as second-order regulation. | `secondary_only` |
| **Psychological Reactance Process Model (PRPM)** | 2024 ([LMU](https://reaktanz.ifkw.lmu.de/the-pschological-reactance-process-model-a-new-perspective-on-resistance/)) | Psychology | Functional parity candidate: appraisal-gated, state-modifying resistance to perceived freedom threats. | `secondary_only` |
| **Network Theory of Mental Disorders** | 2017 ([PMC5269502](https://pmc.ncbi.nlm.nih.gov/articles/PMC5269502/)) | Clinical psychology | Principle 5: Hysteresis in strongly connected networks sustains states after trigger removal. | `secondary_only` |
| **Cusp Catastrophe Cross-Sectional & Longitudinal** | 2015 ([PMC4506274](https://pmc.ncbi.nlm.nih.gov/articles/PMC4506274/)) | Quantitative psych | Explains hysteresis/bifurcation *and* documents severe empirical fitting difficulties. | `secondary_only` |
| **Complex-Systems Research in Psychology** | 2024 (van der Maas, SFI Press; [review](https://www.researchgate.net/publication/397954227_Review_of_Complex-Systems_Research_in_Psychology_by_Han_L_J_van_der_Maas_2024_SFI_Press_310_pages_Paperback_ISBN_978-1-947864-63-4)) | Psychology | Consolidates catastrophe, Ising/network, and phase-transition approaches in psychology. | `secondary_only` |
| **Early Warning Signals in Decision-Making** | Apr 2025 ([PMC11978447](https://pmc.ncbi.nlm.nih.gov/articles/PMC11978447/)) | Socio-ecological | Missing EWS can encourage riskier actions; EWS are imperfect decision triggers. | `secondary_only` |
| **EWS Review (Dakos et al.)** | 2024 ([HAL PDF](https://hal.science/hal-04792138v1/file/Dakos2024.pdf)) | Tipping points | Generic EWS (CSD) also precede some *non-catastrophic* transitions. | `secondary_only` |
| **EMA in Classroom Emotions / TIME Burst Study** | 2023–2025 ([PMC10151645](https://pmc.ncbi.nlm.nih.gov/articles/PMC10151645/), [PMC12590043](https://pmc.ncbi.nlm.nih.gov/articles/PMC12590043/), [PMC11668991](https://pmc.ncbi.nlm.nih.gov/articles/PMC11668991/)) | EdTech / psychometrics | Practical blueprint for longitudinal burst EMA, compliance tracking, and reactivity limits. | `secondary_only` |
| **`BifurcationKit.jl` + `DDEBifurcationKit.jl`** | Current ([GitHub](https://github.com/bifurcationkit/BifurcationKit.jl)) | Bifurcation analysis | Continuation, fold/cusp points, periodic orbits & DDE bifurcations. | `tool_docs_checked` |
| **`RxInfer.jl`** | Current ([site](https://rxinfer.com/)) | Active inference | Reactive message-passing Bayesian inference & hierarchical precision estimation. | `tool_docs_checked` |
| **`SALib`** | Current ([docs](https://salib.readthedocs.io/)) | Sensitivity analysis | Sobol (`S1`/`S2`/`ST`), Morris & FAST global sensitivity for lever ranking. | `tool_docs_checked` |
| **`ewstools` / `EWSmethods`** | Current ([Py](https://github.com/ThomasMBury/ewstools) / [R](https://github.com/duncanobrien/EWSmethods)) | Tipping point EWS | Temporal/spectral/multivariate CSD & deep-learning bifurcation checks. | `tool_docs_checked` |
| **`PySINDy`** | Current ([GitHub](https://github.com/dynamicslab/pysindy)) | System identification | Sparse identification of governing ODEs from time-series trajectories. | `tool_docs_checked` |
| **`ctsem`** | 2017–2026 ([CRAN](https://cran.r-project.org/package=ctsem)) | Longitudinal psych | Continuous-time SDE state-space modeling for unequal intervals & within-person dynamics. | `tool_docs_checked` |

