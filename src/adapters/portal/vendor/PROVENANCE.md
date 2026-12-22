# Vendored Portal Lego Bricks

Vendored from Sovereign Dev Portal on `2026-12-22` to share proven zero-dep primitives without creating a hard runtime coupling to any external directory or server.

| File | Status in `src/` | Purpose |
| :--- | :--- | :--- |
| `theme.css` | Active | APCA-verified Swiss-Silk Editorial tokens (`Newsreader`, `Outfit`, `JetBrains Mono`, light/dark palettes) |
| `base.css` | Active | Shared base layout & font import rules |
| `typeLab.js` | Active | Live 8-role Type & Space Lab (`portal.typeLab`) |
| `auditPin.js` | Active | Zero-dep contextual right-click comment pins (`apiBase: null` offline or configurable via `VITE_PORTAL_API_BASE`). **Local patch (2026-12-22):** added `replyAuthor` option, `owner`/`agent` reply author `<select>`, and clickable per-reply role toggle (`apiPatch({ id, replyId, replyAuthor })`). |
| `sidePanel.js` | Active | Zero-dep resizable slide-out inspector |
| `freshnessBanner.js` | Staged (Plan 04) | Present in `vendor/`, not yet wired into `src/web/` |
| `statsGrid.js` | Staged (Plan 04) | Present in `vendor/`, not yet wired into `src/web/` |
| `dataTable.js` | Staged (Plan 04) | Present in `vendor/`, not yet wired into `src/web/` |

Wrapped behind HAHA's hexagonal ports (`INudgePinPort`, `ISidePanelPort`) in `../AuditPinPortAdapter.ts` and `../SidePanelPortAdapter.ts`.
