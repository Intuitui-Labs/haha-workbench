# Vendored Portal Lego Bricks

Vendored verbatim from Sovereign Dev Portal on `2026-12-22` to share exact proven primitives without duplicating code or creating a hard runtime coupling to `C:\x`.

| File | Origin Path | Purpose |
| :--- | :--- | :--- |
| `theme.css` | `C:\x\tooling\portal\ui\styles\theme.css` | APCA-verified Swiss-Silk Editorial tokens (`Newsreader`, `Outfit`, `JetBrains Mono`, 8 typographic roles, light/dark palettes) |
| `base.css` | `C:\x\tooling\portal\ui\styles\base.css` | Shared base layout & font import rules |
| `typeLab.js` | `C:\x\tooling\portal\ui\components\typeLab.js` | Live 8-role Type & Space Lab (`portal.typeLab`) |
| `auditPin.js` | `C:\x\tooling\portal\ui\components\auditPin.js` | Zero-dep contextual right-click comment pins (`apiBase: null` offline or `http://localhost:4242`). **Local patch (2026-12-22):** added `replyAuthor` option, `owner`/`agent` reply author `<select>`, and clickable per-reply role toggle (`apiPatch({ id, replyId, replyAuthor })`) so human (`owner`) vs. AI (`agent`) replies stay clearly attributed. |
| `sidePanel.js` | `C:\x\tooling\portal\ui\components\sidePanel.js` | Zero-dep resizable slide-out inspector |

Wrapped behind HAHA's hexagonal ports (`INudgePinPort`, `ISidePanelPort`) in `../AuditPinPortAdapter.ts` and `../SidePanelPortAdapter.ts`.
