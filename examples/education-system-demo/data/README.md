# External Empirical Dataset Slices (Separate Licenses)

> **License boundary:** The MIT license of `haha-workbench` covers **source code only**. Each dataset slice in this directory retains its upstream license and citation below.

| File | Source | Time Scale | License | Caveat |
| --- | --- | --- | --- | --- |
| `primary-2b-40min.json` | SocioPatterns Primary School (Class 2B, 12-student subset) | 20s ticks × 40m | `CC-BY-NC-SA-3.0` | Proximity sensors do not record speech direction or affective warmth. |
| `primary-full-class-2b.json` | SocioPatterns Primary School (full Class 2B, 26 students + break window) | 20s ticks × 2h | `CC-BY-NC-SA-3.0` | `inferredGroups` are simultaneous co-presence components (`G5: inferred_group`), not confirmed shared conversation. |
| `hs13-directed.json` | SocioPatterns High School 2013 (Class MP subset, 10 students) | Directed nominations | `CC-BY-NC-SA-3.0` | Self-reported contact diary weights & unweighted friendships. |
| `oulad-aaa-2013j-weekly.json` | Open University Learning Analytics Dataset (Module `AAA`, `2013J`) | 41 weeks (~9 months) | `CC-BY-4.0` | Distance university VLE clicks by outcome cohort; clicks ≠ understanding or physical classroom warmth. |

See [`receipts.json`](./receipts.json) for SHA-256 digests of raw upstream archives and generated compact slices, and [`scripts/data/fetch-education-datasets.mjs`](../../../scripts/data/fetch-education-datasets.mjs) to reproduce the SocioPatterns pull.

## Citations
- Stehlé J. et al. (2011). *High-Resolution Measurements of Face-to-Face Contact Patterns in a Primary School.* PLoS ONE 6(8):e23176.
- Gemmetto V. et al. (2014). *Mitigation of infectious disease at school: targeted class closure vs school closure.* BMC Infectious Diseases 14:695.
- Mastrandrea R., Fournet J., Barrat A. (2015). *Contact Patterns in a High School: A Comparison between Data Collected Using Wearable Sensors, Contact Diaries and Friendship Surveys.* PLoS ONE 10(9):e0136497.
- Kuzilek J., Hlosta M., Zdrahal Z. (2017). *Open University Learning Analytics dataset.* Scientific Data 4:170171. DOI: `10.24432/C5KK69`.
