import { BUILTIN_WORKBENCH_PROFILES } from '../../core/workbenches.js';
import { buildWorkbenchDocEntry, type DocEntry } from '../moduleDocs.js';
import { DownloadIcon, FilePlusIcon, InfoIcon, ScaleIcon, SettingsIcon } from './Icons.js';
import { Button, Drawer, Pill, SectionHeading, ToggleRow } from './ui.js';

export function MenuDrawer({
  open,
  enabledWorkbenches,
  onClose,
  onToggleWorkbench,
  onOpenDocs,
  onImportClick,
  onExportHtml,
  onOpenSettings,
  onOpenOss,
}: {
  open: boolean;
  enabledWorkbenches: string[];
  onClose: () => void;
  onToggleWorkbench: (id: string) => void;
  onOpenDocs: (entry: DocEntry) => void;
  onImportClick: () => void;
  onExportHtml: () => void;
  onOpenSettings: () => void;
  onOpenOss: () => void;
}) {
  return (
    <Drawer open={open} title="HAHA Workbench" onClose={onClose}>
      <div className="menu-group">
        <SectionHeading aside={<Pill tone="accent">{enabledWorkbenches.length} in header</Pill>}>
          Workbenches (Show in Header)
        </SectionHeading>
        {BUILTIN_WORKBENCH_PROFILES.map((wb) => {
          const entry = buildWorkbenchDocEntry(wb);
          return (
            <ToggleRow
              key={wb.id}
              label={wb.label}
              description={wb.description}
              title={entry.summary}
              checked={enabledWorkbenches.includes(wb.id)}
              onChange={() => onToggleWorkbench(wb.id)}
              ariaLabel={`Enable workbench ${wb.label}`}
              accessory={
                <button
                  type="button"
                  className="ui-inline-info-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClose();
                    onOpenDocs(entry);
                  }}
                  aria-label={`Docs for ${wb.label}`}
                  title={`README & inline notes for ${wb.label}`}
                >
                  <InfoIcon size={15} />
                </button>
              }
            />
          );
        })}
      </div>

      <div className="menu-group">
        <SectionHeading>Workspace</SectionHeading>
        <Button
          onClick={() => { onClose(); onImportClick(); }}
          title="Import JSON, YAML, Mermaid (.mmd), or Obsidian .canvas"
        >
          <FilePlusIcon size={15} /> Import File…
        </Button>
        <Button onClick={() => { onClose(); onExportHtml(); }}>
          <DownloadIcon size={15} /> Export HTML
        </Button>
        <Button onClick={() => { onClose(); onOpenSettings(); }}>
          <SettingsIcon size={15} /> Global Settings
        </Button>
        <Button onClick={() => { onClose(); onOpenOss(); }}>
          <ScaleIcon size={15} /> OSS &amp; Licenses
        </Button>
      </div>
    </Drawer>
  );
}
