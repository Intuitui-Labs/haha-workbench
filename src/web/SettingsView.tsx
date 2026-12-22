import { AccessibilityControls } from './components/AccessibilityControls.js';
import { ChevronLeftIcon, MoonIcon, ResetIcon, SunIcon, TypeIcon } from './components/Icons.js';
import { Button, Card, Pill, SectionHeading, Select, ToggleRow } from './components/ui.js';
import {
  BODY_FONT_OPTIONS,
  DEFAULT_CUSTOM_THEME,
  DEFAULT_DESIGN_CONFIG,
  DISPLAY_FONT_OPTIONS,
  MONO_FONT_OPTIONS,
  TYPE_PRESETS,
  type DensityMode,
  type DesignConfig,
  type ThemeMode,
  type TypePresetId,
} from './designTokens.js';

/**
 * Dedicated Global Settings Page consolidating Theme, Typography, reusable Citra-Lab-style
 * Accessibility Controls, and Workspace behavior (`note_1797940981923` & `note_1797943664804`).
 */
export function SettingsView({
  design,
  onUpdateDesign,
  showObserverBanner,
  onToggleObserverBanner,
  headerCollapsed,
  onToggleHeaderCollapsed,
  portalSync,
  onTogglePortalSync,
  defaultRepoPath,
  onChangeDefaultRepoPath,
  onClose,
}: {
  design: DesignConfig;
  onUpdateDesign: (patch: Partial<DesignConfig>) => void;
  showObserverBanner: boolean;
  onToggleObserverBanner: () => void;
  headerCollapsed: boolean;
  onToggleHeaderCollapsed: () => void;
  portalSync: boolean;
  onTogglePortalSync: () => void;
  defaultRepoPath: string;
  onChangeDefaultRepoPath: (path: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="haha-table-wrap" style={{ maxWidth: '820px', margin: '0 auto', width: '100%' }}>
      <Card>
        <SectionHeading
          aside={
            <Button onClick={onClose}>
              <ChevronLeftIcon size={15} /> Back to Workbench
            </Button>
          }
        >
          Global Settings
        </SectionHeading>
        <div className="ui-muted">
          Single home for Theme, Typography, Accessibility, and global workspace defaults. Workbench-specific tools stay inside each workbench&apos;s own header.
        </div>
      </Card>

      {/* Theme Sub-Section */}
      <Card>
        <SectionHeading aside={<Pill tone="accent">{design.theme}</Pill>}>
          Theme
        </SectionHeading>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <Button
            active={design.theme === 'light'}
            onClick={() => onUpdateDesign({ theme: 'light' })}
          >
            <SunIcon size={15} /> Light (Swiss-Silk)
          </Button>
          <Button
            active={design.theme === 'dark'}
            onClick={() => onUpdateDesign({ theme: 'dark' })}
          >
            <MoonIcon size={15} /> Dark (Swiss-Silk)
          </Button>
          <Button
            active={design.theme === 'print-mono'}
            onClick={() => onUpdateDesign({ theme: 'print-mono' })}
          >
            Print Mono
          </Button>
        </div>
        <div className="settings-grid">
          <div className="menu-field">
            <span className="menu-field-label">Theme Palette</span>
            <Select value={design.theme} onChange={(e) => onUpdateDesign({ theme: e.target.value as ThemeMode })} aria-label="Theme palette">
              <option value="light">Swiss-Silk Light (Portal Default)</option>
              <option value="dark">Swiss-Silk Dark (Portal Default)</option>
              <option value="print-mono">Print Mono</option>
            </Select>
          </div>
          <div className="menu-field">
            <span className="menu-field-label">Density</span>
            <Select value={design.density} onChange={(e) => onUpdateDesign({ density: e.target.value as DensityMode })}>
              <option value="comfortable">Comfortable</option>
              <option value="compact">Compact</option>
            </Select>
          </div>
          <div className="menu-field">
            <span className="menu-field-label">Corner Radius: {design.radiusPx}px</span>
            <input
              type="range"
              min={0}
              max={16}
              step={1}
              value={design.radiusPx}
              onChange={(e) => onUpdateDesign({ radiusPx: Number(e.target.value) })}
            />
          </div>
        </div>

        <details className="settings-advanced" style={{ marginTop: '0.85rem' }}>
          <summary>Custom Theme Overrides (optional — separate from presets)</summary>
          <div style={{ display: 'grid', gap: '0.65rem', marginTop: '0.65rem' }}>
            <ToggleRow
              label="Enable Custom Palette"
              description="Overrides the selected preset's surface, text, accent, and border tokens."
              checked={design.customTheme.enabled}
              onChange={() =>
                onUpdateDesign({
                  customTheme: { ...design.customTheme, enabled: !design.customTheme.enabled },
                })
              }
            />
            <div className="custom-theme-grid">
              {([
                ['accent', 'Accent'],
                ['bg', 'Background'],
                ['surface', 'Surface'],
                ['text', 'Text'],
                ['border', 'Border'],
              ] as const).map(([key, label]) => (
                <label key={key} className="custom-color-field">
                  <span className="menu-field-label">{label}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <input
                      type="color"
                      value={design.customTheme[key] ?? DEFAULT_CUSTOM_THEME[key] ?? '#000000'}
                      onChange={(e) =>
                        onUpdateDesign({
                          customTheme: { ...design.customTheme, enabled: true, [key]: e.target.value },
                        })
                      }
                      aria-label={`Custom ${label} color`}
                    />
                    <code>{design.customTheme[key] ?? DEFAULT_CUSTOM_THEME[key]}</code>
                  </div>
                </label>
              ))}
            </div>
            <div>
              <Button onClick={() => onUpdateDesign({ customTheme: { ...DEFAULT_CUSTOM_THEME } })}>
                <ResetIcon size={14} /> Reset Custom Theme
              </Button>
            </div>
          </div>
        </details>
      </Card>

      {/* Typography Sub-Section */}
      <Card>
        <SectionHeading aside={<Pill>Portal Defaults</Pill>}>
          Typography
        </SectionHeading>
        <div className="settings-grid">
          <div className="menu-field">
            <span className="menu-field-label">Typography Preset</span>
            <Select
              value={design.preset}
              onChange={(e) => {
                const preset = e.target.value as TypePresetId;
                onUpdateDesign({ preset, ...TYPE_PRESETS[preset] });
              }}
              aria-label="Typography preset"
            >
              <option value="editorial">Editorial (Newsreader + Outfit)</option>
              <option value="technical">Technical (Outfit + JetBrains Mono)</option>
              <option value="system">System Neutral</option>
            </Select>
          </div>
          <div className="menu-field">
            <span className="menu-field-label">Display / Title Font</span>
            <Select value={design.displayFont} onChange={(e) => onUpdateDesign({ displayFont: e.target.value })}>
              {DISPLAY_FONT_OPTIONS.map((f) => <option key={f.label} value={f.value}>{f.label}</option>)}
            </Select>
          </div>
          <div className="menu-field">
            <span className="menu-field-label">Body / UI Font</span>
            <Select value={design.bodyFont} onChange={(e) => onUpdateDesign({ bodyFont: e.target.value })}>
              {BODY_FONT_OPTIONS.map((f) => <option key={f.label} value={f.value}>{f.label}</option>)}
            </Select>
          </div>
          <div className="menu-field">
            <span className="menu-field-label">Mono / Code Font</span>
            <Select value={design.monoFont} onChange={(e) => onUpdateDesign({ monoFont: e.target.value })}>
              {MONO_FONT_OPTIONS.map((f) => <option key={f.label} value={f.value}>{f.label}</option>)}
            </Select>
          </div>
        </div>
        <div className="menu-field" style={{ marginTop: '0.75rem' }}>
          <span className="menu-field-label">Global UI Scale: {design.scalePct}%</span>
          <input type="range" min={80} max={140} step={5} value={design.scalePct} onChange={(e) => onUpdateDesign({ scalePct: Number(e.target.value) })} />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.85rem' }}>
          <Button onClick={() => document.getElementById('type-lab-btn')?.click()}>
            <TypeIcon size={15} /> Open Portal 8-Role Type &amp; Space Lab
          </Button>
          <Button onClick={() => onUpdateDesign(DEFAULT_DESIGN_CONFIG)}>
            <ResetIcon size={14} /> Reset All Appearance
          </Button>
        </div>
      </Card>

      {/* Reusable Citra-Lab-style Accessibility Controls */}
      <AccessibilityControls design={design} onUpdateDesign={onUpdateDesign} />

      {/* Workspace Behavior */}
      <Card style={{ display: 'grid', gap: '0.65rem' }}>
        <SectionHeading>Workspace Behavior</SectionHeading>
        <ToggleRow
          label="Auto-Hide Header (Hover Top Edge to Reveal)"
          description="Gives maximum canvas height; move mouse to the top edge to expand."
          checked={headerCollapsed}
          onChange={onToggleHeaderCollapsed}
        />
        <div className="menu-field">
          <span className="menu-field-label">Default Repo Path (used by IDP view)</span>
          <input
            className="ui-input"
            value={defaultRepoPath}
            onChange={(e) => onChangeDefaultRepoPath(e.target.value)}
            placeholder=". (leave blank for current repo, or use ../sibling-repo)"
          />
          <span className="ui-muted" style={{ fontSize: '0.75rem' }}>
            Scanned directly by HAHA&apos;s built-in <code>/api/haha/idp</code> middleware (no external server needed). Prefer relative paths or set <code>HAHA_REPO_ROOTS</code> for portability.
          </span>
        </div>

        <details className="settings-advanced">
          <summary>Advanced / Optional (legacy &amp; frame metadata)</summary>
          <div style={{ display: 'grid', gap: '0.55rem', marginTop: '0.55rem' }}>
            <ToggleRow
              label="Show Observer Frame Banner on Stage"
              description="Optional 2nd-order cybernetics chip (v1/v2 lens metadata). Off by default — safely ignore unless comparing observer boundaries."
              checked={showObserverBanner}
              onChange={onToggleObserverBanner}
            />
            <ToggleRow
              label="Sync Audit Pin Notes to External Server"
              description="Optional sync to a Portal-compatible API (configurable via VITE_PORTAL_API_BASE). Leave OFF — HAHA works fully offline using browser localStorage."
              checked={portalSync}
              onChange={onTogglePortalSync}
            />
          </div>
        </details>
      </Card>
    </div>
  );
}
