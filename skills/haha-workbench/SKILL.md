---
name: haha-workbench
description: Drive the Human -> Agent -> Human -> Agent visual & executable loop using HAHA Workbench CLI/MCP with atomic patches, parent-relative pin safety, runnable QCA/sim runtimes, and verifiable receipts.
---

# HAHA Workbench Skill

## Core 4-Step Loop (Low Friction, Verifiable Receipts)

1. **Read + inspect open nudges** (zero ceremony for reads):
   - MCP: `haha_read` + `haha_get_nudges`
   - CLI: `haha nudges <file.model.json>`
2. **Apply atomic patch or run evaluator** (never blindly overwrite whole model JSON):
   - MCP: `haha_patch_batch` (returns `{ receipt: { patchId, beforeHash, afterHash }, inverseOps }`)
   - CLI: `haha patch <file.model.json> --ops ops.json --note "..."`
   - Runnable modules: `haha run <file.model.json> [--module qca-sets|oscillators]`
3. **Validate & preserve human pins**:
   - `haha validate <file.model.json>`
   - `haha layout <file.model.json>` *(never wipes `pinned: true` parent-relative coordinates!)*
4. **Close the loop with a receipt & preview**:
   - `haha resolve-nudge <file.model.json> --id <nudgeId> --patch <receipt.patchId>`
   - `haha export <file.model.json> --format html --out preview.html`

## Rules
- Keep `<name>.model.json`, `<name>.layout.json`, and `<name>.nudges.json` separate.
- When importing external artifacts (`mermaid`, `json-canvas`, `table-json`, `placid-import`), use `haha import` — do not hand-rewrite large graphs.
- Respect the DOM scale hint: graphs with `>300` nodes project to `Matrix/Table` instead of forcing React Flow DOM nodes.
