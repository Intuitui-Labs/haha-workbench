import { searchAtlasIndex } from '../core/atlas.js';
import { isGraphDoc, type AnyHahaDoc } from '../core/payloads.js';
import type { CartridgeRegistry } from '../core/registry.js';
import { BUILTIN_WORKBENCH_PROFILES, type WorkbenchViewId } from '../core/workbenches.js';
import type { SearchItem } from './components/SearchPalette.js';
import type { ActiveStageView } from './components/TopBar.js';
import { buildAtlasDocEntry, buildModuleDocEntry, type DocEntry } from './moduleDocs.js';
import { SAMPLE_WORKSPACES } from './samples.js';

export function buildSearchItems({
  doc,
  registry,
  view,
  headerViewTabs,
  onSwitchWorkbench,
  onOpenDocs,
  onSelectSample,
  onSelectElement,
  onChangeView,
  onImportClick,
  onExportHtml,
  onOpenRawJson,
  onPreviewDemoDiff,
  onRelayout,
  onCopyMermaid,
}: {
  doc: AnyHahaDoc;
  registry: CartridgeRegistry;
  view: ActiveStageView;
  headerViewTabs: Array<{ id: WorkbenchViewId; label: string }>;
  onSwitchWorkbench: (wbId: string) => void;
  onOpenDocs: (entry: DocEntry) => void;
  onSelectSample: (workbench: string, sampleId: string) => void;
  onSelectElement: (id: string, type: 'node' | 'edge') => void;
  onChangeView: (view: ActiveStageView) => void;
  onImportClick: () => void;
  onExportHtml: () => void;
  onOpenRawJson: () => void;
  onPreviewDemoDiff: () => void;
  onRelayout: () => void;
  onCopyMermaid: () => void;
}): SearchItem[] {
  const list: SearchItem[] = [];

  for (const wb of BUILTIN_WORKBENCH_PROFILES) {
    list.push({
      id: `wb:${wb.id}`,
      group: 'Workbenches',
      label: wb.label,
      subtitle: wb.description,
      keywords: `${wb.views.join(' ')} ${wb.codecs.join(' ')}`,
      run: () => onSwitchWorkbench(wb.id),
    });
  }

  for (const mod of registry.list()) {
    list.push({
      id: `mod:${mod.id}`,
      group: 'Modules',
      label: mod.label,
      subtitle: mod.description,
      keywords: `${mod.id} ${(mod.handlesKinds ?? []).join(' ')}`,
      run: () => onOpenDocs(buildModuleDocEntry(mod)),
    });
  }

  for (const hit of searchAtlasIndex()) {
    list.push({
      id: hit.id,
      group: 'Atlas',
      label: hit.label,
      subtitle: hit.subtitle,
      keywords: hit.keywords,
      run: () => onOpenDocs(buildAtlasDocEntry(hit.domainId)),
    });
  }

  for (const s of SAMPLE_WORKSPACES) {
    list.push({
      id: `sample:${s.id}`,
      group: 'Artifacts',
      label: s.label,
      subtitle: `workbench: ${s.workbench} · id: ${s.doc.envelope.id}`,
      run: () => onSelectSample(s.workbench, s.id),
    });
  }

  if (isGraphDoc(doc)) {
    for (const n of doc.payload.nodes.slice(0, 120)) {
      list.push({
        id: `node:${n.id}`,
        group: 'Nodes & Edges',
        label: n.label,
        subtitle: `@${n.id}${n.subtitle ? ` · ${n.subtitle}` : ''}`,
        keywords: n.kind,
        run: () => {
          onSelectElement(n.id, 'node');
          if (view !== 'graph' && view !== 'matrix') onChangeView('graph');
        },
      });
    }
    for (const e of doc.payload.edges.slice(0, 80)) {
      list.push({
        id: `edge:${e.id}`,
        group: 'Nodes & Edges',
        label: e.label ?? e.semantic ?? e.id,
        subtitle: `${e.from} → ${e.to} (@${e.id})`,
        run: () => {
          onSelectElement(e.id, 'edge');
          if (view !== 'graph' && view !== 'matrix') onChangeView('graph');
        },
      });
    }
  }

  for (const t of headerViewTabs) {
    list.push({
      id: `view:${t.id}`,
      group: 'Views & Actions',
      label: `View: ${t.label}`,
      run: () => onChangeView(t.id),
    });
  }

  list.push(
    { id: 'act:import', group: 'Views & Actions', label: 'Import / Add File…', subtitle: 'JSON, YAML, Mermaid (.mmd), .canvas', run: onImportClick },
    { id: 'act:export', group: 'Views & Actions', label: 'Export Standalone HTML Snapshot', run: onExportHtml },
    { id: 'act:settings', group: 'Views & Actions', label: 'Open Global Settings', subtitle: 'Theme, Typography, Accessibility', run: () => onChangeView('settings') },
    { id: 'act:oss', group: 'Views & Actions', label: 'OSS & Licenses', subtitle: 'Verified runtime, dev & vendored credits', run: () => onChangeView('oss') },
    { id: 'act:raw', group: 'Views & Actions', label: 'Inspect Raw JSON', run: onOpenRawJson }
  );

  if (isGraphDoc(doc)) {
    list.push(
      { id: 'act:diff', group: 'Views & Actions', label: 'Preview Visual Diff', run: onPreviewDemoDiff },
      { id: 'act:relayout', group: 'Views & Actions', label: 'Relayout Graph (Preserve Pins)', run: onRelayout },
      { id: 'act:mermaid', group: 'Views & Actions', label: 'Copy Mermaid Flowchart', run: onCopyMermaid }
    );
  }

  return list;
}
