# Plan 01 — Viewport-Aware Shell, Fluid Proportions & Collapsible Tray

> **Addresses:** `note_1797939916988` (bottom/side tray collapse missing) and `note_1797939991835` (page unaware of viewport size; hardcoded pixel dimensions).
> **Scope:** Small, surgical UX fix. Zero schema changes, zero new runtime dependencies.

---

## 1. Current Hardcoded Traps Found
- `src/web/styles.css`: fixed `grid-template-columns: 1fr 336px` (desktop) and `grid-template-rows: 1fr 290px` (mobile `<= 920px`).
- `src/web/styles.css`: `#side-panel` fixed fallback `460px`; `.ui-drawer` fixed `360px`; `.haha-node-box` fixed `min-width: 190px`.
- `src/web/FieldSimView.tsx`: fixed `<canvas width={420} height={360} />` (does not resize with viewport).
- `src/web/App.tsx`: **zero collapse/expand button** for the `Nudges | Inspector | Cartridges` tray (right dock on wide screens, bottom dock on narrow screens).
- Topbar `.haha-topbar` scrolls horizontally instead of adapting gracefully across narrow/tablet/desktop viewports.

---

## 2. Exact Changes

1. **Full Viewport Frame (`100dvh` / `100dvw`):**
   - Root `.haha-app` uses `height: 100dvh; width: 100dvw; overflow: hidden;` (handles mobile dynamic browser chrome properly).
   - Replace hardcoded tray sizes with CSS custom properties controlled from viewport-relative defaults:
     - Desktop (`> 920px`): `--haha-tray-w: clamp(260px, 24vw, 440px)` (resizable by dragging vertical divider!).
     - Narrow/portrait (`<= 920px`): `--haha-tray-h: clamp(180px, 34dvh, 420px)` (resizable by dragging horizontal divider!).
   - Persist user's drag-resized split % and `trayCollapsed` boolean in `localStorage` (`haha.layoutPrefs`) — single place inside `designTokens.ts` or new `src/web/shellPrefs.ts`.

2. **Obvious Tray Collapse / Expand Everywhere:**
   - Add a **persistent Collapse button** (`›` / `⌄` with tooltip `"Collapse panel (Ctrl+B)"`) directly inside `.haha-tray-tabs` header row (impossible to miss on both desktop right-dock and mobile bottom-dock!).
   - When collapsed, render a slim clickable **Expand handle tab** (`‹ Nudges (N)` on desktop right edge, `⌃ Nudges (N)` on narrow bottom edge) — canvas automatically expands to **100% of viewport width/height**!
   - Wire `Ctrl+B` / `Cmd+B` keyboard shortcut via central `src/web/commands.ts`.
   - Clicking a tray tab while collapsed re-opens straight to that tab.

3. **Fluid `ResizeObserver` Scaling for Stage Views:**
   - **`FieldSimView.tsx`:** Wrap `<canvas>` in a flex-1 container measured by `ResizeObserver`; scale `<canvas>` width/height with `devicePixelRatio` so the Kuramoto ring stays razor-sharp and proportional at any viewport (phone, split pane, 4K!).
   - **`GraphView.tsx`:** Trigger `fitView({ padding: 0.12 })` when container resizes (debounced via `ResizeObserver` + tray collapse toggle) so nodes always sit framed cleanly.
   - **`.haha-topbar`:** Compact responsive padding via `clamp()`, hide secondary text labels on narrow screens while keeping icons/accessible names, keep `☰` + Brand + View tabs + `Aa` + Theme toggle crisp without horizontal scroll clipping.
   - **Drawers & SidePanel:** Width uses `min(clamp(280px, 28vw, 480px), 92vw)`.

---

## 3. Verification Gates
1. `tsc --noEmit` (UTF-8) + `pnpm run build` + `pnpm test` pass.
2. Live browser check across **3 viewports**: `1440×900` (desktop), `1024×768` (split laptop), and `390×844` (phone):
   - Confirm tray collapses cleanly to 100% canvas and re-expands on desktop & narrow bottom-dock.
   - Confirm dragging splitter updates `--haha-tray-w` / `--haha-tray-h` proportionally and persists across reload.
   - Confirm Kuramoto ring `<canvas>` scales crisply with viewport size (no fixed `420×360` box).
   - Confirm zero horizontal overflow on `.haha-topbar` at `1024px+` and clean scrolling/stacking at `390px`.
