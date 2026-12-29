/**
 * Type & Space Lab — Full Granular Typography & Rhythm Tuner.
 *
 * Covers all 8 text roles across the entire Portal:
 *   1. Display / Page Title
 *   2. KPI / Metric Numeral
 *   3. Section Heading (h2, h3, summary)
 *   4. Body / Prose (+ reading measure)
 *   5. Small / Secondary / Subtitles / Meta
 *   6. Navigation / Tabs / Buttons (+ active weight)
 *   7. Tables / Data Rows (+ header size/weight/tracking)
 *   8. Code / Monospace
 *
 * Plus: Global scale & rhythm, presets, optical tracking auto-sync,
 *       and CSS / JSON export. All Portal views share these 8 roles directly.
 * Persists to localStorage (`portal.typeLab`) and loads chosen fonts on boot.
 */

const STORAGE_KEY = 'portal.typeLab';

const DEFAULTS = {
  // Global rhythm & scale
  scaleRatio: 1.25,
  opticalAutoSync: false,
  numericFigures: 'tabular-nums',
  fontSmoothing: 'antialiased',
  spaceRowRem: 0.75,
  spaceSectionRem: 1.75,

  // 1. Display / Page Title
  displayFont: 'Newsreader',
  displaySizePx: 31.25,
  displayWeight: 500,
  displayLeading: 1.15,
  displayTrackingEm: -0.02,
  displayWordSpacingEm: 0,

  // 2. KPI / Metric Numeral
  kpiFont: 'Newsreader',
  kpiSizePx: 40,
  kpiWeight: 500,
  kpiLeading: 1.05,
  kpiTrackingEm: -0.02,

  // 3. Section Heading
  headingFont: 'Outfit',
  headingSizePx: 20,
  headingWeight: 500,
  headingLeading: 1.25,
  headingTrackingEm: -0.01,

  // 4. Body / Prose
  bodyFont: 'Outfit',
  baseSizePx: 16,
  bodyWeight: 400,
  bodyLeading: 1.55,
  bodyTrackingEm: 0,
  bodyWordSpacingEm: 0,
  measureCh: 68,

  // 5. Small / Secondary / Subtitles / Meta
  smFont: 'Outfit',
  smSizePx: 14,
  smWeight: 400,
  smLeading: 1.62,
  smTrackingEm: 0.02,
  smWordSpacingEm: 0,

  // 6. Navigation / Tabs / Buttons
  navFont: 'Outfit',
  navSizePx: 14,
  navWeight: 500,
  navActiveWeight: 600,
  navLeading: 1.5,
  navTrackingEm: 0.02,

  // 7. Tables / Data Rows
  tableFont: 'Outfit',
  tableSizePx: 14,
  tableWeight: 400,
  tableLeading: 1.5,
  tableTrackingEm: 0.01,
  tableHeadSizePx: 14,
  tableHeadWeight: 600,
  tableHeadTrackingEm: 0.02,

  // 8. Code / Monospace
  monoFont: 'JetBrains Mono',
  monoSizePx: 14,
  monoWeight: 400,
  monoLeading: 1.6,
  monoTrackingEm: 0,
};

const PRESETS = {
  editorial: {
    label: 'Editorial Serif',
    values: { ...DEFAULTS },
  },
  swiss: {
    label: 'Swiss Clean',
    values: {
      ...DEFAULTS,
      displayFont: 'Inter',
      kpiFont: 'Inter',
      headingFont: 'Inter',
      bodyFont: 'Inter',
      smFont: 'Inter',
      navFont: 'Inter',
      tableFont: 'Inter',
      displayWeight: 600,
      headingWeight: 600,
      displayTrackingEm: -0.025,
      smTrackingEm: 0.015,
      navTrackingEm: 0.01,
    },
  },
  technical: {
    label: 'Technical Mono',
    values: {
      ...DEFAULTS,
      displayFont: 'Space Grotesk',
      kpiFont: 'JetBrains Mono',
      headingFont: 'Space Grotesk',
      bodyFont: 'Inter',
      smFont: 'Inter',
      navFont: 'Space Grotesk',
      tableFont: 'JetBrains Mono',
      kpiSizePx: 34,
      tableSizePx: 13.5,
      monoSizePx: 13.5,
      smTrackingEm: 0.025,
    },
  },
  relaxed: {
    label: 'Relaxed Reading',
    values: {
      ...DEFAULTS,
      displayFont: 'Lora',
      kpiFont: 'Lora',
      headingFont: 'Lora',
      bodyFont: 'Source Sans 3',
      smFont: 'Source Sans 3',
      navFont: 'Source Sans 3',
      tableFont: 'Source Sans 3',
      baseSizePx: 17,
      bodyLeading: 1.68,
      smSizePx: 15,
      smLeading: 1.65,
      smTrackingEm: 0.02,
      measureCh: 62,
      spaceRowRem: 0.9,
      spaceSectionRem: 2.1,
    },
  },
};

const SANS_SERIF_OPTIONS = [
  'Newsreader',
  'Fraunces',
  'Lora',
  'Outfit',
  'Inter',
  'Source Sans 3',
  'Space Grotesk',
  'IBM Plex Sans',
  'DM Sans',
  'Georgia',
  'system-ui',
];
const MONO_OPTIONS = [
  'JetBrains Mono',
  'IBM Plex Mono',
  'Fira Code',
  'ui-monospace',
];
const WEIGHT_OPTIONS = [300, 400, 500, 600, 700, 800];
const SCALE_RATIOS = [
  [1.125, '1.125 · Major Second'],
  [1.15, '1.15 · Compact'],
  [1.2, '1.20 · Minor Third'],
  [1.25, '1.25 · Major Third'],
  [1.333, '1.333 · Perfect Fourth'],
  [1.414, '1.414 · Augmented Fourth'],
];

const SERIF_SET = new Set(['Newsreader', 'Fraunces', 'Lora', 'Georgia']);
const DEFAULT_LOADED_FONTS = new Set(['Newsreader', 'Outfit', 'JetBrains Mono', 'Georgia', 'system-ui', 'ui-monospace']);

function fontStack(name, isMono = false) {
  if (isMono) {
    return name === 'ui-monospace'
      ? 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
      : `"${name}", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  }
  if (name === 'Georgia') return 'Georgia, "Times New Roman", serif';
  if (name === 'system-ui') return 'system-ui, -apple-system, "Segoe UI", sans-serif';
  return SERIF_SET.has(name) ? `"${name}", Georgia, serif` : `"${name}", system-ui, sans-serif`;
}

function opticalTracking(fontSizePx) {
  // Matches @intuitui-labs/a11y-gate optical curve (positive at small sizes, negative at display)
  if (fontSizePx <= 14) return 0.02;
  if (fontSizePx <= 16) return 0;
  if (fontSizePx <= 22) return -0.01;
  return -0.02;
}

function ensureGoogleFonts() {
  if (document.getElementById('typelab-fonts-link')) return;
  const optIn =
    (typeof window !== 'undefined' && window.__HAHA_ENABLE_GOOGLE_FONTS__ === true) ||
    (() => {
      try {
        return typeof localStorage !== 'undefined' && localStorage.getItem('haha.allowExternalFonts') === '1';
      } catch {
        return false;
      }
    })();
  if (!optIn) return;
  const link = document.createElement('link');
  link.id = 'typelab-fonts-link';
  link.rel = 'stylesheet';
  link.href =
    'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Fira+Code:wght@400;500;600&family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Lora:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;0,6..72,700;1,6..72,400&family=Outfit:wght@300;400;500;600;700&family=Source+Sans+3:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap';
  document.head.appendChild(link);
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const saved = JSON.parse(raw);
    const merged = { ...DEFAULTS, ...saved };
    // Map legacy keys from v1 if present
    if (saved.smTrackingEm !== undefined && saved.navTrackingEm === undefined) merged.navTrackingEm = saved.smTrackingEm;
    if (saved.bodyFont && saved.headingFont === undefined) merged.headingFont = saved.bodyFont;
    if (saved.bodyFont && saved.smFont === undefined) merged.smFont = saved.bodyFont;
    if (saved.bodyFont && saved.navFont === undefined) merged.navFont = saved.bodyFont;
    if (saved.bodyFont && saved.tableFont === undefined) merged.tableFont = saved.bodyFont;
    if (saved.displayFont && saved.kpiFont === undefined) merged.kpiFont = saved.displayFont;
    return merged;
  } catch {
    return { ...DEFAULTS };
  }
}

function applyPrefs(p) {
  const root = document.documentElement;
  const r = Number(p.scaleRatio) || 1.25;
  const base = Number(p.baseSizePx) || 16;

  // Ensure fonts are loaded if user persisted any non-default family
  for (const key of ['displayFont', 'kpiFont', 'headingFont', 'bodyFont', 'smFont', 'navFont', 'tableFont', 'monoFont']) {
    if (!DEFAULT_LOADED_FONTS.has(p[key])) {
      ensureGoogleFonts();
      break;
    }
  }

  const trk = (explicit, sizePx) => (p.opticalAutoSync ? opticalTracking(sizePx) : explicit);

  const vars = {
    '--font-display': fontStack(p.displayFont),
    '--font-kpi': fontStack(p.kpiFont),
    '--font-heading': fontStack(p.headingFont),
    '--font-sans': fontStack(p.bodyFont),
    '--font-sm': fontStack(p.smFont),
    '--font-nav': fontStack(p.navFont),
    '--font-table': fontStack(p.tableFont),
    '--font-mono': fontStack(p.monoFont, true),

    '--text-2xl': `${p.displaySizePx}px`,
    '--text-xl': `${(base * r * r).toFixed(2)}px`,
    '--weight-display': String(p.displayWeight),
    '--leading-2xl': String(p.displayLeading),
    '--tracking-2xl': `${trk(p.displayTrackingEm, p.displaySizePx)}em`,
    '--word-spacing-display': `${p.displayWordSpacingEm}em`,

    '--text-kpi': `${p.kpiSizePx}px`,
    '--weight-kpi': String(p.kpiWeight),
    '--leading-kpi': String(p.kpiLeading),
    '--tracking-kpi': `${trk(p.kpiTrackingEm, p.kpiSizePx)}em`,
    '--numeric-figures': p.numericFigures,

    '--text-lg': `${p.headingSizePx}px`,
    '--weight-heading': String(p.headingWeight),
    '--leading-lg': String(p.headingLeading),
    '--tracking-lg': `${trk(p.headingTrackingEm, p.headingSizePx)}em`,

    '--text-base': `${base}px`,
    '--weight-body': String(p.bodyWeight),
    '--leading-base': String(p.bodyLeading),
    '--tracking-base': `${trk(p.bodyTrackingEm, base)}em`,
    '--word-spacing-base': `${p.bodyWordSpacingEm}em`,
    '--measure-ch': `${p.measureCh}ch`,

    '--text-sm': `${p.smSizePx}px`,
    '--weight-sm': String(p.smWeight),
    '--leading-sm': String(p.smLeading),
    '--tracking-sm': `${trk(p.smTrackingEm, p.smSizePx)}em`,
    '--word-spacing-sm': `${p.smWordSpacingEm}em`,

    '--text-nav': `${p.navSizePx}px`,
    '--weight-nav': String(p.navWeight),
    '--weight-nav-active': String(p.navActiveWeight),
    '--leading-nav': String(p.navLeading),
    '--tracking-nav': `${trk(p.navTrackingEm, p.navSizePx)}em`,

    '--text-table': `${p.tableSizePx}px`,
    '--weight-table': String(p.tableWeight),
    '--leading-table': String(p.tableLeading),
    '--tracking-table': `${trk(p.tableTrackingEm, p.tableSizePx)}em`,
    '--text-table-head': `${p.tableHeadSizePx}px`,
    '--weight-table-head': String(p.tableHeadWeight),
    '--tracking-table-head': `${trk(p.tableHeadTrackingEm, p.tableHeadSizePx)}em`,

    '--text-mono': `${p.monoSizePx}px`,
    '--weight-mono': String(p.monoWeight),
    '--leading-mono': String(p.monoLeading),
    '--tracking-mono': `${p.monoTrackingEm}em`,

    '--space-row': `${p.spaceRowRem}rem`,
    '--space-section': `${p.spaceSectionRem}rem`,
    '--font-smoothing': p.fontSmoothing,
  };

  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }
  return vars;
}

function toCssSnippet(p) {
  const vars = applyPrefs(p);
  return [':root {', ...Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`), '}'].join('\n');
}

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const ROLES = [
  {
    id: 'display',
    title: 'Display / Page Title',
    sample: (p) => `<div style="font-family:var(--font-display); font-size:var(--text-2xl); font-weight:var(--weight-display); line-height:var(--leading-2xl); letter-spacing:var(--tracking-2xl); word-spacing:var(--word-spacing-display);">Platform Map</div>`,
    controls: [
      { key: 'displayFont', type: 'select', label: 'Font', options: SANS_SERIF_OPTIONS },
      { key: 'displaySizePx', type: 'range', label: 'Size', min: 22, max: 52, step: 0.5, unit: 'px' },
      { key: 'displayWeight', type: 'select', label: 'Weight', options: WEIGHT_OPTIONS },
      { key: 'displayLeading', type: 'range', label: 'Line-height', min: 0.95, max: 1.6, step: 0.02, unit: '' },
      { key: 'displayTrackingEm', type: 'range', label: 'Letter-spacing', min: -0.06, max: 0.08, step: 0.005, unit: 'em' },
      { key: 'displayWordSpacingEm', type: 'range', label: 'Word-spacing', min: -0.05, max: 0.2, step: 0.01, unit: 'em' },
    ],
  },
  {
    id: 'kpi',
    title: 'KPI / Metric Numeral',
    sample: () => `<div style="font-family:var(--font-kpi); font-size:var(--text-kpi); font-weight:var(--weight-kpi); line-height:var(--leading-kpi); letter-spacing:var(--tracking-kpi); font-variant-numeric:var(--numeric-figures);">38 · 1,240</div>`,
    controls: [
      { key: 'kpiFont', type: 'select', label: 'Font', options: [...SANS_SERIF_OPTIONS, ...MONO_OPTIONS] },
      { key: 'kpiSizePx', type: 'range', label: 'Size', min: 22, max: 60, step: 1, unit: 'px' },
      { key: 'kpiWeight', type: 'select', label: 'Weight', options: WEIGHT_OPTIONS },
      { key: 'kpiLeading', type: 'range', label: 'Line-height', min: 0.9, max: 1.5, step: 0.02, unit: '' },
      { key: 'kpiTrackingEm', type: 'range', label: 'Letter-spacing', min: -0.06, max: 0.08, step: 0.005, unit: 'em' },
    ],
  },
  {
    id: 'heading',
    title: 'Section Heading',
    sample: () => `<div style="font-family:var(--font-heading); font-size:var(--text-lg); font-weight:var(--weight-heading); line-height:var(--leading-lg); letter-spacing:var(--tracking-lg);">Applications · Banned dialects</div>`,
    controls: [
      { key: 'headingFont', type: 'select', label: 'Font', options: SANS_SERIF_OPTIONS },
      { key: 'headingSizePx', type: 'range', label: 'Size', min: 15, max: 32, step: 0.5, unit: 'px' },
      { key: 'headingWeight', type: 'select', label: 'Weight', options: WEIGHT_OPTIONS },
      { key: 'headingLeading', type: 'range', label: 'Line-height', min: 1.05, max: 1.65, step: 0.02, unit: '' },
      { key: 'headingTrackingEm', type: 'range', label: 'Letter-spacing', min: -0.05, max: 0.08, step: 0.005, unit: 'em' },
    ],
  },
  {
    id: 'body',
    title: 'Body / Prose',
    sample: () => `<div style="font-family:var(--font-sans); font-size:var(--text-base); font-weight:var(--weight-body); line-height:var(--leading-base); letter-spacing:var(--tracking-base); word-spacing:var(--word-spacing-base);">Readable prose balances size, leading, and quiet rhythm without decorative noise.</div>`,
    controls: [
      { key: 'bodyFont', type: 'select', label: 'Font', options: SANS_SERIF_OPTIONS },
      { key: 'baseSizePx', type: 'range', label: 'Size', min: 13, max: 21, step: 0.5, unit: 'px' },
      { key: 'bodyWeight', type: 'select', label: 'Weight', options: WEIGHT_OPTIONS },
      { key: 'bodyLeading', type: 'range', label: 'Line-height', min: 1.25, max: 2.0, step: 0.02, unit: '' },
      { key: 'bodyTrackingEm', type: 'range', label: 'Letter-spacing', min: -0.04, max: 0.08, step: 0.005, unit: 'em' },
      { key: 'bodyWordSpacingEm', type: 'range', label: 'Word-spacing', min: -0.05, max: 0.25, step: 0.01, unit: 'em' },
      { key: 'measureCh', type: 'range', label: 'Reading measure', min: 44, max: 110, step: 2, unit: 'ch' },
    ],
  },
  {
    id: 'small',
    title: 'Small / Subtitles / Meta',
    sample: () => `<div class="ed-row-sub">Astro 7.5.1 (static + React islands) · Static HTML on Cloudflare Pages</div>`,
    controls: [
      { key: 'smFont', type: 'select', label: 'Font', options: SANS_SERIF_OPTIONS },
      { key: 'smSizePx', type: 'range', label: 'Size', min: 12, max: 17, step: 0.5, unit: 'px' },
      { key: 'smWeight', type: 'select', label: 'Weight', options: WEIGHT_OPTIONS },
      { key: 'smLeading', type: 'range', label: 'Line-height', min: 1.25, max: 2.0, step: 0.02, unit: '' },
      { key: 'smTrackingEm', type: 'range', label: 'Letter-spacing', min: -0.02, max: 0.1, step: 0.005, unit: 'em' },
      { key: 'smWordSpacingEm', type: 'range', label: 'Word-spacing', min: -0.05, max: 0.25, step: 0.01, unit: 'em' },
    ],
  },
  {
    id: 'nav',
    title: 'Nav / Tabs / Buttons',
    sample: () => `<div style="display:flex; gap:1rem; font-family:var(--font-nav); font-size:var(--text-nav); line-height:var(--leading-nav); letter-spacing:var(--tracking-nav);"><span style="font-weight:var(--weight-nav-active); border-bottom:2px solid var(--accent);">Overview</span><span style="font-weight:var(--weight-nav); color:var(--text-muted);">Packages</span><span style="font-weight:var(--weight-nav); color:var(--text-muted);">Toolchain</span></div>`,
    controls: [
      { key: 'navFont', type: 'select', label: 'Font', options: SANS_SERIF_OPTIONS },
      { key: 'navSizePx', type: 'range', label: 'Size', min: 12, max: 18, step: 0.5, unit: 'px' },
      { key: 'navWeight', type: 'select', label: 'Weight (normal)', options: WEIGHT_OPTIONS },
      { key: 'navActiveWeight', type: 'select', label: 'Weight (active)', options: WEIGHT_OPTIONS },
      { key: 'navLeading', type: 'range', label: 'Line-height', min: 1.15, max: 1.85, step: 0.02, unit: '' },
      { key: 'navTrackingEm', type: 'range', label: 'Letter-spacing', min: -0.02, max: 0.1, step: 0.005, unit: 'em' },
    ],
  },
  {
    id: 'table',
    title: 'Tables / Data Rows',
    sample: () => `<div style="font-family:var(--font-table); font-size:var(--text-table); font-weight:var(--weight-table); line-height:var(--leading-table); letter-spacing:var(--tracking-table); font-variant-numeric:var(--numeric-figures);"><div style="font-size:var(--text-table-head); font-weight:var(--weight-table-head); letter-spacing:var(--tracking-table-head); color:var(--text-muted);">Package · Current · Latest</div><div>expo · 59.0.5 · 59.0.5</div></div>`,
    controls: [
      { key: 'tableFont', type: 'select', label: 'Font', options: [...SANS_SERIF_OPTIONS, ...MONO_OPTIONS] },
      { key: 'tableSizePx', type: 'range', label: 'Row size', min: 12, max: 18, step: 0.5, unit: 'px' },
      { key: 'tableWeight', type: 'select', label: 'Row weight', options: WEIGHT_OPTIONS },
      { key: 'tableLeading', type: 'range', label: 'Row line-height', min: 1.2, max: 1.9, step: 0.02, unit: '' },
      { key: 'tableTrackingEm', type: 'range', label: 'Row letter-spacing', min: -0.02, max: 0.08, step: 0.005, unit: 'em' },
      { key: 'tableHeadSizePx', type: 'range', label: 'Header size', min: 12, max: 17, step: 0.5, unit: 'px' },
      { key: 'tableHeadWeight', type: 'select', label: 'Header weight', options: WEIGHT_OPTIONS },
      { key: 'tableHeadTrackingEm', type: 'range', label: 'Header letter-spacing', min: -0.02, max: 0.1, step: 0.005, unit: 'em' },
    ],
  },
  {
    id: 'mono',
    title: 'Code / Monospace',
    sample: () => `<code style="font-family:var(--font-mono); font-size:var(--text-mono); font-weight:var(--weight-mono); line-height:var(--leading-mono); letter-spacing:var(--tracking-mono);">scripts/harmonize-dependencies.mjs</code>`,
    controls: [
      { key: 'monoFont', type: 'select', label: 'Font', options: MONO_OPTIONS },
      { key: 'monoSizePx', type: 'range', label: 'Size', min: 11.5, max: 18, step: 0.5, unit: 'px' },
      { key: 'monoWeight', type: 'select', label: 'Weight', options: WEIGHT_OPTIONS },
      { key: 'monoLeading', type: 'range', label: 'Line-height', min: 1.2, max: 2.0, step: 0.02, unit: '' },
      { key: 'monoTrackingEm', type: 'range', label: 'Letter-spacing', min: -0.04, max: 0.08, step: 0.005, unit: 'em' },
    ],
  },
];

function renderControl(c, p) {
  const val = p[c.key];
  if (c.type === 'select') {
    return `
      <label style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; font-family:var(--font-sm); font-size:var(--text-sm); color:var(--text-secondary);">
        <span>${esc(c.label)}</span>
        <select data-tl-key="${c.key}" class="ed-select" style="min-height:36px; font-size:var(--text-sm); padding:0.2rem 0.4rem; min-width:160px;">
          ${c.options.map((opt) => `<option value="${esc(opt)}" ${String(val) === String(opt) ? 'selected' : ''}>${esc(opt)}</option>`).join('')}
        </select>
      </label>
    `;
  }
  return `
    <div style="display:flex; flex-direction:column; gap:0.15rem;">
      <label for="tl-${c.key}" style="display:flex; justify-content:space-between; font-family:var(--font-sm); font-size:var(--text-sm); color:var(--text-secondary);">
        <span>${esc(c.label)}</span>
        <span data-tl-val="${c.key}" style="font-family:var(--font-mono); font-size:var(--text-mono); color:var(--text);">${esc(val)}${esc(c.unit)}</span>
      </label>
      <input id="tl-${c.key}" data-tl-key="${c.key}" type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${val}" style="width:100%;" />
    </div>
  `;
}

export function initTypeLab(sidePanel) {
  // Apply persisted preferences immediately on boot (auto-loads fonts if non-default)
  applyPrefs(loadPrefs());

  const headerRight = document.querySelector('.header-right');
  if (!headerRight || document.getElementById('type-lab-btn')) return;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'type-lab-btn';
  btn.className = 'ed-action';
  btn.setAttribute('aria-label', 'Open Type and Space Lab');
  btn.title = 'Type & Space Lab';
  btn.style.cssText = 'border:0; padding:0.4rem 0.6rem; font-family:var(--font-display); font-size:1.05rem; min-height:36px;';
  btn.textContent = 'Aa';
  headerRight.insertBefore(btn, headerRight.firstChild);

  const openLab = () => {
    ensureGoogleFonts();
    const p = loadPrefs();

    sidePanel.openCustom({
      title: 'Type & Space Lab',
      badge: '8 ROLES',
      meta: 'Live across the entire Portal · auto-saved',
      html: `
        <div id="tl-root" style="display:flex; flex-direction:column; gap:1rem; padding:0.25rem 0; font-family:var(--font-sans);">
          <div style="display:flex; flex-wrap:wrap; gap:0.45rem; padding-bottom:0.75rem; border-bottom:1px solid var(--border);">
            ${Object.entries(PRESETS).map(([id, pr]) => `<button type="button" class="ed-action tl-preset" data-preset="${id}">${esc(pr.label)}</button>`).join('')}
          </div>

          <details class="ed-disclosure" open>
            <summary><span>Scale &amp; Rhythm</span><span class="ed-disclosure-meta">global</span></summary>
            <div class="ed-disclosure-body" style="display:flex; flex-direction:column; gap:0.65rem;">
              <label style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; font-family:var(--font-sm); font-size:var(--text-sm); color:var(--text-secondary);">
                <span>Modular scale</span>
                <select data-tl-key="scaleRatio" class="ed-select" style="min-height:36px; font-size:var(--text-sm);">
                  ${SCALE_RATIOS.map(([v, l]) => `<option value="${v}" ${Number(p.scaleRatio) === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}
                </select>
              </label>
              <label style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; font-family:var(--font-sm); font-size:var(--text-sm); color:var(--text-secondary);">
                <span>Numeric figures</span>
                <select data-tl-key="numericFigures" class="ed-select" style="min-height:36px; font-size:var(--text-sm);">
                  <option value="tabular-nums" ${p.numericFigures === 'tabular-nums' ? 'selected' : ''}>Tabular (aligned)</option>
                  <option value="proportional-nums" ${p.numericFigures === 'proportional-nums' ? 'selected' : ''}>Proportional (classic)</option>
                </select>
              </label>
              <label style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; font-family:var(--font-sm); font-size:var(--text-sm); color:var(--text-secondary);">
                <span>Font smoothing</span>
                <select data-tl-key="fontSmoothing" class="ed-select" style="min-height:36px; font-size:var(--text-sm);">
                  <option value="antialiased" ${p.fontSmoothing === 'antialiased' ? 'selected' : ''}>Antialiased (crisp)</option>
                  <option value="auto" ${p.fontSmoothing === 'auto' ? 'selected' : ''}>Browser default</option>
                </select>
              </label>
              <label style="display:flex; align-items:center; gap:0.5rem; font-family:var(--font-sm); font-size:var(--text-sm); color:var(--text-secondary); cursor:pointer;">
                <input type="checkbox" data-tl-key="opticalAutoSync" ${p.opticalAutoSync ? 'checked' : ''} />
                <span>Auto-sync optical letter-spacing (a11y-gate curve)</span>
              </label>
              ${renderControl({ key: 'spaceRowRem', type: 'range', label: 'Row padding', min: 0.35, max: 1.4, step: 0.05, unit: 'rem' }, p)}
              ${renderControl({ key: 'spaceSectionRem', type: 'range', label: 'Section gap', min: 0.75, max: 3.25, step: 0.1, unit: 'rem' }, p)}
            </div>
          </details>

          ${ROLES.map((role) => `
            <details class="ed-disclosure" ${role.id === 'small' ? 'open' : ''}>
              <summary><span>${esc(role.title)}</span><span class="ed-disclosure-meta">${role.controls.length}</span></summary>
              <div class="ed-disclosure-body" style="display:flex; flex-direction:column; gap:0.65rem;">
                <div style="padding:0.55rem 0; border-bottom:1px solid var(--border-subtle);">${role.sample(p)}</div>
                ${role.controls.map((c) => renderControl(c, p)).join('')}
                <div style="display:flex; justify-content:flex-end;">
                  <button type="button" class="ed-action tl-reset-role" data-role="${role.id}" style="min-height:32px; padding:0.2rem 0.6rem;">Reset ${esc(role.title.split(' / ')[0])}</button>
                </div>
              </div>
            </details>
          `).join('')}

          <div style="display:flex; gap:0.5rem; flex-wrap:wrap; padding-top:0.5rem; border-top:1px solid var(--border);">
            <button type="button" id="tl-copy-css" class="ed-action primary">Copy CSS tokens</button>
            <button type="button" id="tl-copy-json" class="ed-action">Copy JSON</button>
            <button type="button" id="tl-reset-all" class="ed-action">Reset all</button>
          </div>
        </div>
      `,
    });

    const rootEl = document.getElementById('tl-root');
    if (!rootEl) return;

    const persistAndApply = (next) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      applyPrefs(next);
    };

    const readControlValue = (el) => {
      if (el.type === 'checkbox') return el.checked;
      const key = el.dataset.tlKey;
      const def = DEFAULTS[key];
      return typeof def === 'number' ? Number(el.value) : el.value;
    };

    rootEl.querySelectorAll('[data-tl-key]').forEach((el) => {
      const handler = () => {
        const key = el.dataset.tlKey;
        const val = readControlValue(el);
        const next = { ...loadPrefs(), [key]: val };
        const badge = rootEl.querySelector(`[data-tl-val="${key}"]`);
        if (badge) {
          const ctrl = ROLES.flatMap((r) => r.controls).find((c) => c.key === key)
            || (key === 'spaceRowRem' ? { unit: 'rem' } : key === 'spaceSectionRem' ? { unit: 'rem' } : { unit: '' });
          badge.textContent = `${val}${ctrl.unit || ''}`;
        }
        persistAndApply(next);
      };
      el.addEventListener('input', handler);
      el.addEventListener('change', handler);
    });

    rootEl.querySelectorAll('.tl-preset').forEach((b) =>
      b.addEventListener('click', () => {
        const preset = PRESETS[b.dataset.preset];
        if (!preset) return;
        persistAndApply(preset.values);
        openLab();
      })
    );

    rootEl.querySelectorAll('.tl-reset-role').forEach((b) =>
      b.addEventListener('click', () => {
        const role = ROLES.find((r) => r.id === b.dataset.role);
        if (!role) return;
        const next = { ...loadPrefs() };
        for (const c of role.controls) next[c.key] = DEFAULTS[c.key];
        persistAndApply(next);
        openLab();
      })
    );

    document.getElementById('tl-copy-css')?.addEventListener('click', async (e) => {
      try {
        await navigator.clipboard.writeText(toCssSnippet(loadPrefs()));
        e.target.textContent = 'Copied CSS';
        setTimeout(() => { e.target.textContent = 'Copy CSS tokens'; }, 1400);
      } catch {}
    });

    document.getElementById('tl-copy-json')?.addEventListener('click', async (e) => {
      try {
        await navigator.clipboard.writeText(JSON.stringify(loadPrefs(), null, 2));
        e.target.textContent = 'Copied JSON';
        setTimeout(() => { e.target.textContent = 'Copy JSON'; }, 1400);
      } catch {}
    });

    document.getElementById('tl-reset-all')?.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      applyPrefs(DEFAULTS);
      openLab();
    });
  };

  btn.addEventListener('click', openLab);
}
