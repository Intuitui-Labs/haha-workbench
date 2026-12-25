# Visual Regression Baselines (`classroom-scene.html`)

Committed Gate 4 rendered PNG baselines for [classroom-scene.html](../classroom-scene.html) (illustrated v3 scene backed by [symbols.svg](../symbols.svg) and [classroom.visual.json](../classroom.visual.json)).

| Baseline file | View captured |
| --- | --- |
| `classroom-scene_period.png` | Level 5/5 — 40-minute Period (default view, 20-second contact ticks) |
| `classroom-scene_week.png` | Level 3/5 — Week view (seat rotation, attention, accumulating rapport curves) |
| `classroom-scene_year.png` | Level 1/5 — Year 2026 overview (3 illustrated term mini-rooms) |
| `classroom-scene_ties.png` | Directed Asymmetric Ties tab (real SocioPatterns High School 2013 subset) |
| `classroom-scene_teacher.png` | Teacher's Week tab (finite capacity across classroom, corridor, marking, home) |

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
