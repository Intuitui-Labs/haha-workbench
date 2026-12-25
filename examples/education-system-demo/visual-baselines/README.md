# Visual Regression Baselines (`classroom-scene.html`)

Committed Gate 4 rendered PNG baselines for [classroom-scene.html](../classroom-scene.html) (illustrated v4 scene backed by [symbols.svg](../symbols.svg), [classroom.visual.json](../classroom.visual.json), [classroom.odd-visa.json](../classroom.odd-visa.json), and attributed real dataset slices under [data/](../data/)).

| Baseline file | View captured |
| --- | --- |
| `classroom-scene_period.png` | Level 5/5 — 40-minute Period (default view, 20-second contact ticks) |
| `classroom-scene_week.png` | Level 3/5 — Week view (seat rotation, attention, accumulating trust curves) |
| `classroom-scene_year.png` | Level 1/5 — Year 2026 overview (3 illustrated term mini-rooms) |
| `classroom-scene_ties.png` | Directed Asymmetric Ties tab (SocioPatterns HS13 subset, `CC-BY-NC-SA-3.0`) |
| `classroom-scene_teacher.png` | Teacher's Week tab (finite capacity across 5 roles) |
| `classroom-scene_compare_dual.png` | Compare & Complexity → Browser TS vs. real Mesa 3.5.5 + Davis–Sumara 5 conditions |
| `classroom-scene_compare_hyper.png` | Compare & Complexity → Higher-order group event vs. lossy pairwise arrows |
| `classroom-scene_compare_oulad.png` | Compare & Complexity → Real 41-week Open University cohort trajectories (`CC-BY-4.0`) |
| `classroom-scene_compare_spec.png` | Compare & Complexity → Accountable Model Card (`ODD + VISA + fail_loudly`) |

## Usage

- **Check against committed baselines** (writes local scratch PNGs to gitignored `.visual-snapshots/` and diffs against this folder):
  ```bash
  pnpm run visual:snapshot
  ```
- **Refresh baselines** (only after visually inspecting updated screenshots):
  ```bash
  pnpm run visual:snapshot --update-baselines
  ```

`.visual-snapshots/` stays gitignored because it holds local scratch captures and superseded drafts; this directory holds the reviewed, version-controlled baseline images.
