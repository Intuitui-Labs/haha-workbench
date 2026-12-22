/**
 * Single-place persistence for viewport-proportional shell layout & global behavior prefs.
 * Separates Right Inspector Side Panel from Bottom Nudges/Diagnostics Panel cleanly (`note_1797941403580`).
 */
export interface ShellPrefs {
  headerCollapsed: boolean;    // auto-show on top-edge mouse hover (`note_1797943563843`)
  rightPanelOpen: boolean;
  rightPanelWidthVw: number;   // 18..46
  bottomPanelOpen: boolean;
  bottomPanelHeightVh: number; // 16..50
  showObserverBanner: boolean; // default OFF (`note_1797942852091`)
  defaultRepoPath: string;
}

export const DEFAULT_SHELL_PREFS: ShellPrefs = {
  headerCollapsed: false,
  rightPanelOpen: true,
  rightPanelWidthVw: 24,
  bottomPanelOpen: false,
  bottomPanelHeightVh: 28,
  showObserverBanner: false,
  defaultRepoPath: 'c:/projects/haha-workbench',
};

const KEY = 'haha.shellPrefs.v2';

export function loadShellPrefs(): ShellPrefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SHELL_PREFS;
    return { ...DEFAULT_SHELL_PREFS, ...(JSON.parse(raw) as Partial<ShellPrefs>) };
  } catch {
    return DEFAULT_SHELL_PREFS;
  }
}

export function saveShellPrefs(prefs: ShellPrefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // ignore quota errors
  }
}
