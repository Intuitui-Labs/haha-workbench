/**
 * Single Source of Truth for HAHA Workbench visual tokens, typefaces, theme, scale, density,
 * AND reusable Citra-Lab-style Accessibility Controls (`note_1797943664804`).
 * Zero hardcoded font families, colors, or radii inside components.
 */

export type ThemeMode = 'light' | 'dark' | 'print-mono';
export type TypePresetId = 'editorial' | 'technical' | 'system';
export type DensityMode = 'comfortable' | 'compact';

export interface AccessibilityPrefs {
  grayscale: boolean;
  highContrast: boolean;
  negativeContrast: boolean;
  lightBackground: boolean;
  underlineLinks: boolean;
  readableFont: boolean;
  reduceMotion: boolean;
}

export const DEFAULT_A11Y_PREFS: AccessibilityPrefs = {
  grayscale: false,
  highContrast: false,
  negativeContrast: false,
  lightBackground: false,
  underlineLinks: false,
  readableFont: false,
  reduceMotion: false,
};

export interface CustomThemeOverrides {
  enabled: boolean;
  accent?: string;
  bg?: string;
  surface?: string;
  text?: string;
  border?: string;
}

export interface DesignConfig {
  theme: ThemeMode;
  preset: TypePresetId;
  displayFont: string;
  bodyFont: string;
  monoFont: string;
  scalePct: number; // 80..140
  density: DensityMode;
  radiusPx: number;
  customTheme: CustomThemeOverrides;
  a11y: AccessibilityPrefs;
}

export const DISPLAY_FONT_OPTIONS = [
  { label: 'Newsreader (Portal Editorial)', value: '"Newsreader", Georgia, "Times New Roman", serif' },
  { label: 'Georgia (Classic Serif)', value: 'Georgia, "Times New Roman", serif' },
  { label: 'Outfit (Geometric Sans)', value: '"Outfit", "Segoe UI Variable Text", system-ui, sans-serif' },
  { label: 'JetBrains Mono (Technical)', value: '"JetBrains Mono", ui-monospace, SFMono-Regular, Consolas, monospace' },
];

export const BODY_FONT_OPTIONS = [
  { label: 'Outfit (Portal Default)', value: '"Outfit", "Segoe UI Variable Text", system-ui, sans-serif' },
  { label: 'Newsreader (Reading Serif)', value: '"Newsreader", Georgia, "Times New Roman", serif' },
  { label: 'System UI (Neutral)', value: 'system-ui, -apple-system, "Segoe UI", sans-serif' },
  { label: 'JetBrains Mono (Data)', value: '"JetBrains Mono", ui-monospace, SFMono-Regular, Consolas, monospace' },
];

export const MONO_FONT_OPTIONS = [
  { label: 'JetBrains Mono (Portal Default)', value: '"JetBrains Mono", ui-monospace, SFMono-Regular, Consolas, monospace' },
  { label: 'System Monospace', value: 'ui-monospace, SFMono-Regular, Consolas, monospace' },
];

export const TYPE_PRESETS: Record<TypePresetId, Pick<DesignConfig, 'displayFont' | 'bodyFont' | 'monoFont' | 'radiusPx'>> = {
  editorial: {
    displayFont: DISPLAY_FONT_OPTIONS[0]!.value,
    bodyFont: BODY_FONT_OPTIONS[0]!.value,
    monoFont: MONO_FONT_OPTIONS[0]!.value,
    radiusPx: 8,
  },
  technical: {
    displayFont: DISPLAY_FONT_OPTIONS[2]!.value,
    bodyFont: BODY_FONT_OPTIONS[0]!.value,
    monoFont: MONO_FONT_OPTIONS[0]!.value,
    radiusPx: 6,
  },
  system: {
    displayFont: BODY_FONT_OPTIONS[2]!.value,
    bodyFont: BODY_FONT_OPTIONS[2]!.value,
    monoFont: MONO_FONT_OPTIONS[1]!.value,
    radiusPx: 6,
  },
};

export const DEFAULT_CUSTOM_THEME: CustomThemeOverrides = {
  enabled: false,
  accent: '#035388',
  bg: '#faf8f5',
  surface: '#f2eee8',
  text: '#14171a',
  border: '#d6d0c4',
};

export const DEFAULT_DESIGN_CONFIG: DesignConfig = {
  theme: 'light',
  preset: 'editorial',
  ...TYPE_PRESETS.editorial,
  scalePct: 100,
  density: 'comfortable',
  customTheme: { ...DEFAULT_CUSTOM_THEME },
  a11y: { ...DEFAULT_A11Y_PREFS },
};

const STORAGE_KEY = 'haha.designConfig';

export function loadDesignConfig(): DesignConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DESIGN_CONFIG;
    const parsed = JSON.parse(raw) as Partial<DesignConfig>;
    return {
      ...DEFAULT_DESIGN_CONFIG,
      ...parsed,
      customTheme: { ...DEFAULT_CUSTOM_THEME, ...(parsed.customTheme ?? {}) },
      a11y: { ...DEFAULT_A11Y_PREFS, ...(parsed.a11y ?? {}) },
    };
  } catch {
    return DEFAULT_DESIGN_CONFIG;
  }
}

export function saveDesignConfig(config: DesignConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
}

/** Applies ALL theme, typography, density, and accessibility variables on `:root` in one single place. */
export function applyDesignConfig(config: DesignConfig): void {
  const root = document.documentElement;
  const a11y = config.a11y ?? DEFAULT_A11Y_PREFS;
  const portalTheme = a11y.lightBackground ? 'light' : config.theme === 'dark' ? 'dark' : 'light';

  root.setAttribute('data-theme', portalTheme);
  root.setAttribute('data-skin', a11y.lightBackground ? 'light' : config.theme);
  root.setAttribute('data-density', config.density);

  root.toggleAttribute('data-a11y-grayscale', a11y.grayscale);
  root.toggleAttribute('data-a11y-high-contrast', a11y.highContrast);
  root.toggleAttribute('data-a11y-negative-contrast', a11y.negativeContrast);
  root.toggleAttribute('data-a11y-underline-links', a11y.underlineLinks);
  root.toggleAttribute('data-a11y-readable-font', a11y.readableFont);
  root.toggleAttribute('data-a11y-reduce-motion', a11y.reduceMotion);

  const readableStack = 'Verdana, "Segoe UI", system-ui, -apple-system, sans-serif';
  root.style.setProperty('--font-display', a11y.readableFont ? readableStack : config.displayFont);
  root.style.setProperty('--font-kpi', a11y.readableFont ? readableStack : config.displayFont);
  root.style.setProperty('--font-heading', a11y.readableFont ? readableStack : config.bodyFont);
  root.style.setProperty('--font-sans', a11y.readableFont ? readableStack : config.bodyFont);
  root.style.setProperty('--font-sm', a11y.readableFont ? readableStack : config.bodyFont);
  root.style.setProperty('--font-nav', a11y.readableFont ? readableStack : config.bodyFont);
  root.style.setProperty('--font-table', a11y.readableFont ? readableStack : config.bodyFont);
  root.style.setProperty('--font-mono', config.monoFont);

  root.style.setProperty('--haha-scale', `${config.scalePct}%`);
  root.style.fontSize = `${config.scalePct}%`;

  const pad = config.density === 'compact' ? '0.45rem 0.65rem' : '0.65rem 0.85rem';
  const btnPad = config.density === 'compact' ? '0.28rem 0.55rem' : '0.38rem 0.72rem';
  const radius = config.theme === 'print-mono' ? '0px' : `${config.radiusPx}px`;

  root.style.setProperty('--haha-card-pad', pad);
  root.style.setProperty('--haha-btn-pad', btnPad);
  root.style.setProperty('--haha-radius', radius);

  const custom = config.customTheme;
  const customKeys: Array<[string, string | undefined]> = [
    ['--accent', custom?.accent],
    ['--bg', custom?.bg],
    ['--surface', custom?.surface],
    ['--text', custom?.text],
    ['--border', custom?.border],
  ];
  for (const [cssVar, val] of customKeys) {
    if (custom?.enabled && val && !a11y.lightBackground) {
      root.style.setProperty(cssVar, val);
    } else {
      root.style.removeProperty(cssVar);
    }
  }
}
