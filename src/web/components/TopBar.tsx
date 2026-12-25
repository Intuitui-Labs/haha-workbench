import type { RefObject } from 'react';
import { isGraphDoc, type AnyHahaDoc } from '../../core/payloads.js';
import type { WorkbenchProfile, WorkbenchViewId } from '../../core/workbenches.js';
import type { SampleWorkspace } from '../samples.js';
import {
  ChevronDownIcon,
  ChevronUpIcon,
  FilePlusIcon,
  MenuIcon,
  PanelRightIcon,
  SearchIcon,
  SettingsIcon,
} from './Icons.js';
import { Button, Select } from './ui.js';

export type ActiveStageView = WorkbenchViewId | 'settings' | 'oss' | 'atlas' | 'skin' | 'sim';

export function TopBar({
  headerCollapsed,
  headerHover,
  rightPanelOpen,
  view,
  defaultView,
  doc,
  activeWorkbenchId,
  menuProfiles,
  sampleId,
  workbenchSamples,
  headerViewTabs,
  fileInputRef,
  onHeaderHover,
  onToggleHeaderCollapsed,
  onOpenMenu,
  onSwitchWorkbench,
  onLoadSample,
  onChangeView,
  onRelayout,
  onOpenSearch,
  onToggleRightPanel,
  onImportFile,
}: {
  headerCollapsed: boolean;
  headerHover: boolean;
  rightPanelOpen: boolean;
  view: ActiveStageView;
  defaultView: WorkbenchViewId;
  doc: AnyHahaDoc;
  activeWorkbenchId: string;
  menuProfiles: WorkbenchProfile[];
  sampleId: string;
  workbenchSamples: SampleWorkspace[];
  headerViewTabs: Array<{ id: WorkbenchViewId; label: string }>;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onHeaderHover: (hovered: boolean) => void;
  onToggleHeaderCollapsed: (collapsed: boolean) => void;
  onOpenMenu: () => void;
  onSwitchWorkbench: (wbId: string) => void;
  onLoadSample: (id: string) => void;
  onChangeView: (view: ActiveStageView) => void;
  onRelayout: () => void;
  onOpenSearch: () => void;
  onToggleRightPanel: () => void;
  onImportFile: (file: File) => void;
}) {
  return (
    <div
      className={`haha-header-shell${headerCollapsed ? ' is-collapsed' : ''}${headerHover ? ' is-hovered' : ''}`}
      onMouseEnter={() => { if (headerCollapsed) onHeaderHover(true); }}
      onMouseLeave={() => { if (headerCollapsed) onHeaderHover(false); }}
    >
      {headerCollapsed && !headerHover && (
        <div className="haha-header-reveal-strip">
          <button
            type="button"
            className="haha-header-reveal-pill"
            onClick={() => onToggleHeaderCollapsed(false)}
            aria-label="Expand header"
            title="Hover top edge or click to expand header"
          >
            <ChevronDownIcon size={13} />
          </button>
        </div>
      )}

      <header className="haha-topbar">
        <div className="header-left">
          <Button variant="icon" onClick={onOpenMenu} aria-label="Open menu" title="Menu">
            <MenuIcon />
          </Button>

          <div className="haha-brand" title="HAHA Workbench">
            <div className="haha-brand-mark">H</div>
            <span className="haha-brand-title">HAHA Workbench</span>
          </div>

          <Select value={activeWorkbenchId} onChange={(e) => onSwitchWorkbench(e.target.value)} aria-label="Active workbench">
            {menuProfiles.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </Select>

          {view !== 'settings' && view !== 'oss' && workbenchSamples.length > 1 && (
            <Select value={sampleId} onChange={(e) => onLoadSample(e.target.value)} aria-label="Workbench item">
              {workbenchSamples.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
              {sampleId === 'imported' && <option value="imported">{doc.envelope.title}</option>}
            </Select>
          )}

          <span className="haha-sep" />

          <div className="haha-tabs" role="tablist" aria-label="Workbench views">
            {headerViewTabs.map((t) => (
              <Button key={t.id} active={view === t.id} onClick={() => onChangeView(t.id)}>
                {t.label}
              </Button>
            ))}
            <Button active={view === 'atlas'} onClick={() => onChangeView(view === 'atlas' ? defaultView : 'atlas')} title="Browse Arena #1, Arena #2 reverse index, Sources, and 4-Function Scorecard">
              Atlas
            </Button>
            <Button active={view === 'skin'} onClick={() => onChangeView(view === 'skin' ? defaultView : 'skin')} title="Preview pluggable Visual Skins & animated stock-flow simulation">
              Skins
            </Button>
            <Button active={view === 'sim'} onClick={() => onChangeView(view === 'sim' ? defaultView : 'sim')} title="Run live browser ABM alongside Mesa 3.5.5 traces and open longitudinal data">
              Live ABM
            </Button>
          </div>

          {view === 'graph' && isGraphDoc(doc) && (
            <Button onClick={onRelayout} title="Auto-layout preserving pinned nodes">
              Relayout
            </Button>
          )}
        </div>

        {/* Minimal icon-only header-right: Theme, Typography & Accessibility all live inside Global Settings */}
        <div className="header-right">
          <button
            type="button"
            className="search-trigger"
            onClick={onOpenSearch}
            aria-label="Search HAHA Workbench (Ctrl+K)"
            title="Search workbenches, modules, nodes, actions (Ctrl+K)"
          >
            <SearchIcon size={15} />
            <span className="search-trigger-text">Search…</span>
            <kbd className="search-trigger-kbd">Ctrl+K</kbd>
          </button>
          <Button
            variant="icon"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Add or import file"
            title="Add / Import file (JSON, YAML, Mermaid .mmd, .canvas)"
          >
            <FilePlusIcon size={16} />
          </Button>
          <Button
            variant={rightPanelOpen ? 'primary' : 'icon'}
            onClick={onToggleRightPanel}
            aria-label={rightPanelOpen ? 'Close side panel' : 'Open side panel'}
            title="Toggle Side Panel — Inspector, Modules, Nudges & Checks (Ctrl+B)"
          >
            <PanelRightIcon size={16} />
          </Button>
          <Button
            variant={view === 'settings' ? 'primary' : 'icon'}
            onClick={() => onChangeView(view === 'settings' ? defaultView : 'settings')}
            aria-label="Global settings (Theme, Typography, Accessibility)"
            title="Settings — Theme, Typography & Accessibility"
          >
            <SettingsIcon />
          </Button>
          <Button
            variant="icon"
            onClick={() => {
              onHeaderHover(false);
              onToggleHeaderCollapsed(!headerCollapsed);
            }}
            aria-label={headerCollapsed ? 'Pin header open' : 'Collapse header'}
            title={headerCollapsed ? 'Pin header open' : 'Auto-hide header (hover top edge to reveal)'}
          >
            {headerCollapsed ? <ChevronDownIcon /> : <ChevronUpIcon />}
          </Button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.canvas,.mmd,.mermaid,.yaml,.yml"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImportFile(f);
            e.target.value = '';
          }}
        />
      </header>
    </div>
  );
}
