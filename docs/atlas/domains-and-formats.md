# Domains, Standards & Common Export Formats

> Solo + agents first — **no public SaaS sharing required right now** — while keeping outputs **exportable to standard corporate and OSS formats** appropriate to each domain. Source of truth synced with [`src/core/atlas.ts`](../../src/core/atlas.ts).

| Domain ID | Label | Workbenches | Key Corporate / OSS Formats | High-Signal Precaution |
| :--- | :--- | :--- | :--- | :--- |
| `general` *(default)* | General (Default) | All 5 | `.xlsx`/`.csv`, `.svg`/`.pdf`/`.png`, `.html`, `.json`/`.yaml`, `.canvas`, `.mmd`, `.drawio` | Separate model truth from layout & UI skin; watch late-2026 licenses (`tldraw 4.0+`, `bpmn-js`, `AFFiNE`, `pm4py`). |
| `business-process` | Business & Operations | `canvas`, `ontology`, `math` | `.xlsx`/`.csv`, `.pptx`/`.pdf`, `.bpmn`, `.ocel.json`/`.sqlite`, `.vsdx` | Map As-Is reality before To-Be SOPs; BPMN breaks on many-to-many flows; avoid Flowise (EOL Aug 2026); coexist with M365/Creately SL. |
| `software-sdlc` | Software & SDLC | `canvas`, `ontology`, `idp`, `placid` | `.yaml`/`.json` (OpenAPI, catalog), `.md`/`.mmd`, `.csv`/`.xlsx`, `.c4`/`.puml`, `.sysml` | Use DSM & directory-depth rollup above ~300 nodes; keep meta & impl passes separate (`placid`, `rn-terrain`, SysML v2). |
| `sustainability-mfa` | Waste, MFA & Circularity | `canvas`, `math`, `ontology` | `.xlsx` (WFD), `.geojson`/`.kml`, `.jsonld` (openLCA), `.svg`/`.pdf` | `SORTYARD` quarantines blue to real water; SL MoE Feb 2024 notes cross-boundary informal collectors; SimaPro/Sphera/Umberto are costly corporate suites. |
| `systems-cybernetics` | Systems & Cybernetics | `canvas`, `math`, `ontology` | `.xmile`/`.stmx`, `.csv`/`.xlsx`, `.json` | Always tag observer cut & lens; CLDs are qualitative hypotheses, not ODEs (`anavaratha` research link). |
| `physics-dynamics` | Physics, Fields & Oscillators | `math`, `canvas` | `.tex`, `.csv`/`.xlsx`, `.json` (`FieldPayload`) | Render dense fields on Canvas2D/WebGL2; state which conserved quantities exist before borrowing physics terms. |
| `knowledge-ontology` | Knowledge, Ontology & Sets | `ontology`, `math`, `canvas` | `.yaml` (LinkML), `.csv`/`.xlsx` (QCA), `.jsonld`/`.ttl`/`.owl` | Use closed-world JSON Schema/SHACL for validation errors; OWL is open-world inference. |
| `geospatial-temporal` | Geospatial & Bitemporal | `canvas`, `math` | `.geojson`/`.kml`, `.csv`/`.xlsx`, `.parquet`/`.duckdb` | Always state CRS (`EPSG:4326` default); `MapLibre` (BSD-3) + `deck.gl` (MIT) + `DuckDB-Wasm` (MIT) stay $0 static (`lk-edu-geo`). |
| `education-learning` | Education & Cross-Domain | `canvas`, `ontology`, `math` | `.xlsx`/`.csv`, `.md`/`.html`, `.yaml`/`.canvas` | Mind maps force trees — real curricula need prerequisite DAGs; check Transfer Precision ladder before claiming isomorphism (`lk-edu-geo`). |
| `evaluation-decisions` | Evaluation & Decisions | `math`, `canvas`, `ontology` | `.xlsx`/`.csv`, `.json` (`TablePayload`), `.pdf`/`.html` | Surface weight assumptions & sensitivity flips (`openeval`, Pugh/MCDA, AHP/TOPSIS, Pareto). |
| `design-a11y-publishing` | Design, A11y & Publishing | `canvas`, `idp`, `ontology` | `.css`/`.tokens.json` (DTCG), `.md`/`.txt`/`.json`, `.svg`/`.pdf` | Dual-encode (never color alone); verify APCA/CVD/print (`a11y-gate`, Penpot, `editorial`, `form-builder`, `trube-art`, `intuitui-web`). |

> **Current Export Reality (`v0.1`):** `.json`, `.yaml`, `.canvas`, `.mmd`, and single-file `.html` snapshots are **built** today. `.csv`/`.xlsx` and vector `.svg`/`.pdf` exporters sit as clean context-driven codecs (`ICodecPort`) to add on demand without touching `/core`.
