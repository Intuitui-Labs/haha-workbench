import { useEffect, useMemo, useRef, useState } from 'react';
import { createDefaultCodecs, detectCodec } from '../adapters/codecs/index.js';
import { MermaidCodec } from '../adapters/codecs/MermaidCodec.js';
import { ElkLayoutAdapter } from '../adapters/layout/ElkLayoutAdapter.js';
import { applyPin, ManualPinnedLayoutAdapter } from '../adapters/layout/ManualPinnedLayoutAdapter.js';
import { AuditPinPortAdapter } from '../adapters/portal/AuditPinPortAdapter.js';
import { SidePanelPortAdapter } from '../adapters/portal/SidePanelPortAdapter.js';
import { LocalStorageWorkbenchProfileAdapter } from '../adapters/workbenches/ProfileAdapters.js';
import { queryBlastRadius } from '../cartridges/placid-sdlc/index.js';
import { createDefaultRegistry } from '../cartridges/runtime.js';
import { diffDocs } from '../core/diff.js';
import { createEmptyLayout, type LayoutDoc } from '../core/envelope.js';
import { addNudge, buildNudgeBundle, dismissNudge, formatAgentRef, type NudgeAction, type NudgeDoc } from '../core/nudges.js';
import { applyPatchBatch, type PatchOp, type PatchReceipt } from '../core/patch.js';
import { isFieldDoc, isGraphDoc, isTableDoc, recommendedViewForDoc, type AnyHahaDoc } from '../core/payloads.js';
import { canonicalStringify } from '../core/serialize.js';
import {
  BUILTIN_WORKBENCH_PROFILES,
  composeWorkbenches,
  type WorkbenchViewId,
} from '../core/workbenches.js';
import { exportStandaloneHtml } from '../export/htmlExport.js';
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  CloseIcon,
  DownloadIcon,
  FilePlusIcon,
  InfoIcon,
  MenuIcon,
  PanelRightIcon,
  ScaleIcon,
  SearchIcon,
  SettingsIcon,
} from './components/Icons.js';
import { DocsPanel } from './components/DocsPanel.js';
import { JsonTreeView } from './components/JsonTreeView.js';
import { SearchPalette, type SearchItem } from './components/SearchPalette.js';
import { Button, Card, Drawer, Pill, SectionHeading, Select, ToggleRow } from './components/ui.js';
import { buildModuleDocEntry, buildWorkbenchDocEntry, type DocEntry } from './moduleDocs.js';
import {
  applyDesignConfig,
  loadDesignConfig,
  saveDesignConfig,
  type DesignConfig,
} from './designTokens.js';
import { DrawView } from './DrawView.js';
import { FieldSimView } from './FieldSimView.js';
import { GraphView } from './GraphView.js';
import { IdpPortalView } from './IdpPortalView.js';
import { MatrixTableView } from './MatrixTableView.js';
import { OssLicensesView } from './OssLicensesView.js';
import { SAMPLE_WORKSPACES } from './samples.js';
import { SettingsView } from './SettingsView.js';
import { loadShellPrefs, saveShellPrefs, type ShellPrefs } from './shellPrefs.js';

type ActiveStageView = WorkbenchViewId | 'settings' | 'oss';

export function App() {
  const registry = useMemo(() => createDefaultRegistry(), []);
  const codecs = useMemo(() => createDefaultCodecs(), []);
  const elkLayout = useMemo(() => new ElkLayoutAdapter(), []);
  const manualLayout = useMemo(() => new ManualPinnedLayoutAdapter(), []);
  const auditPinPort = useMemo(() => new AuditPinPortAdapter(), []);
  const sidePanelPort = useMemo(() => new SidePanelPortAdapter(), []);
  const profilePort = useMemo(() => new LocalStorageWorkbenchProfileAdapter(), []);

  const [design, setDesign] = useState<DesignConfig>(() => loadDesignConfig());
  const [shell, setShell] = useState<ShellPrefs>(() => loadShellPrefs());
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeDocEntry, setActiveDocEntry] = useState<DocEntry | null>(null);
  const [headerHover, setHeaderHover] = useState(false);
  const [portalSync, setPortalSync] = useState(false);
  const [direction, setDirection] = useState<'RIGHT' | 'DOWN'>('RIGHT');

  const [enabledWorkbenches, setEnabledWorkbenches] = useState<string[]>(['canvas', 'ontology', 'math', 'idp', 'placid']);
  const [activeWorkbenchId, setActiveWorkbenchId] = useState<string>('canvas');
  const activeProfile = useMemo(
    () => BUILTIN_WORKBENCH_PROFILES.find((p) => p.id === activeWorkbenchId) ?? BUILTIN_WORKBENCH_PROFILES[0]!,
    [activeWorkbenchId]
  );
  const composed = useMemo(() => composeWorkbenches([activeWorkbenchId], BUILTIN_WORKBENCH_PROFILES), [activeWorkbenchId]);

  const [sampleId, setSampleId] = useState(SAMPLE_WORKSPACES[0]!.id);
  const [doc, setDoc] = useState<AnyHahaDoc>(SAMPLE_WORKSPACES[0]!.doc);
  const [baselineDoc, setBaselineDoc] = useState<AnyHahaDoc>(SAMPLE_WORKSPACES[0]!.doc);
  const [showDiff, setShowDiff] = useState(false);
  const [undoStack, setUndoStack] = useState<PatchOp[][]>([]);
  const [lastReceipt, setLastReceipt] = useState<PatchReceipt | null>(null);
  const [layout, setLayout] = useState<LayoutDoc>(() => createEmptyLayout(SAMPLE_WORKSPACES[0]!.doc.envelope.id));
  const [nudges, setNudges] = useState<NudgeDoc>(SAMPLE_WORKSPACES[0]!.nudges);
  const [view, setView] = useState<ActiveStageView>(() => activeProfile.defaultView);
  const [enabledModules, setEnabledModules] = useState<string[]>(() => composed.cartridges);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState<'node' | 'edge' | 'row' | 'cell' | 'entity' | 'doc'>('doc');
  const [rightTab, setRightTab] = useState<'inspector' | 'modules' | 'nudges' | 'checks'>('inspector');
  const [nudgeAction, setNudgeAction] = useState<NudgeAction>('comment');
  const [nudgeText, setNudgeText] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  };

  useEffect(() => {
    void profilePort.getActiveIds().then((ids) => {
      if (ids.length > 0) {
        setEnabledWorkbenches(ids);
        if (!ids.includes(activeWorkbenchId)) {
          setActiveWorkbenchId(ids[0]!);
        }
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profilePort]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--haha-right-w', `clamp(310px, ${shell.rightPanelWidthVw}vw, 560px)`);
    root.style.setProperty('--haha-bottom-h', `clamp(150px, ${shell.bottomPanelHeightVh}dvh, 480px)`);
    saveShellPrefs(shell);
  }, [shell]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setShell((p) => ({ ...p, rightPanelOpen: !p.rightPanelOpen }));
      } else if (e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setRightTab('nudges');
        setShell((p) => ({ ...p, rightPanelOpen: true }));
      } else if (e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    applyDesignConfig(design);
    saveDesignConfig(design);
  }, [design]);

  useEffect(() => {
    setEnabledModules(composed.cartridges);
    if (view !== 'settings' && view !== 'oss' && !composed.views.includes(view)) {
      setView(composed.defaultView);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWorkbenchId]);

  useEffect(() => {
    auditPinPort.mount({
      apiBase: portalSync ? 'http://localhost:4242' : null,
      storagePrefix: `haha.notes.${doc.envelope.id}`,
      author: 'owner',
      replyAuthor: 'owner',
    });
    return () => auditPinPort.unmount();
  }, [auditPinPort, doc.envelope.id, portalSync]);

  // Mount Portal's vendored Type & Space Lab silently so Global Settings triggers it cleanly
  useEffect(() => {
    let active = true;
    void Promise.all([
      import('../adapters/portal/vendor/sidePanel.js'),
      import('../adapters/portal/vendor/typeLab.js'),
    ]).then(([{ SidePanel }, { initTypeLab }]) => {
      if (!active || !document.getElementById('side-panel')) return;
      initTypeLab(new SidePanel());
      const btn = document.getElementById('type-lab-btn');
      if (btn) {
        btn.style.display = 'none';
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isGraphDoc(doc)) return;
    let active = true;
    const engine = doc.payload.nodes.length > 300 ? manualLayout : elkLayout;
    void engine
      .computeLayout(doc.envelope.id, doc.payload, layout, { direction })
      .catch(() => manualLayout.computeLayout(doc.envelope.id, doc.payload, layout, { direction }))
      .then((next) => {
        if (active) setLayout(next);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.envelope.id, direction, isGraphDoc(doc) ? doc.payload.nodes.length : 0]);

  const diagnostics = useMemo(() => registry.validateDoc(doc, enabledModules), [registry, doc, enabledModules]);
  const qcaActive = enabledModules.includes('qca-sets');
  const oscActive = enabledModules.includes('oscillators');
  const placidActive = enabledModules.includes('placid-sdlc');

  const docDiff = useMemo(() => diffDocs(baselineDoc, doc), [baselineDoc, doc]);
  const removedNodes = useMemo(() => {
    if (!isGraphDoc(baselineDoc) || !isGraphDoc(doc)) return [];
    const curIds = new Set(doc.payload.nodes.map((n) => n.id));
    return baselineDoc.payload.nodes.filter((n) => !curIds.has(n.id));
  }, [baselineDoc, doc]);
  const removedEdges = useMemo(() => {
    if (!isGraphDoc(baselineDoc) || !isGraphDoc(doc)) return [];
    const curIds = new Set(doc.payload.edges.map((e) => e.id));
    return baselineDoc.payload.edges.filter((e) => !curIds.has(e.id));
  }, [baselineDoc, doc]);

  const blastRadius = useMemo(() => {
    if (!placidActive || !isGraphDoc(doc) || !selectedIds[0]) return null;
    return queryBlastRadius(doc.payload, selectedIds[0], 2);
  }, [placidActive, doc, selectedIds]);

  const nudgeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const i of nudges.items) if (i.status === 'open') counts[i.target.id] = (counts[i.target.id] ?? 0) + 1;
    return counts;
  }, [nudges.items]);

  const openNudgeCount = useMemo(() => nudges.items.filter((i) => i.status === 'open').length, [nudges.items]);
  const updateDesign = (patch: Partial<DesignConfig>) => setDesign((prev) => ({ ...prev, ...patch }));

  const toggleEnabledWorkbench = (id: string) => {
    setEnabledWorkbenches((prev) => {
      const next = prev.includes(id)
        ? prev.length > 1 ? prev.filter((x) => x !== id) : prev
        : [...prev, id];
      void profilePort.setActiveIds(next);
      if (!next.includes(activeWorkbenchId)) {
        setActiveWorkbenchId(next[0]!);
      }
      return next;
    });
  };

  const switchWorkbench = (wbId: string) => {
    setActiveWorkbenchId(wbId);
    const prof = BUILTIN_WORKBENCH_PROFILES.find((p) => p.id === wbId);
    if (!prof) return;
    setView(prof.defaultView);
    const match = SAMPLE_WORKSPACES.find((s) => s.workbench === wbId);
    if (match) loadSample(match.id, false);
  };

  const loadSample = (id: string, switchView = true) => {
    const s = SAMPLE_WORKSPACES.find((x) => x.id === id);
    if (!s) return;
    setSampleId(id);
    setDoc(s.doc);
    setBaselineDoc(s.doc);
    setShowDiff(false);
    setUndoStack([]);
    setLastReceipt(null);
    setLayout(s.layout ?? createEmptyLayout(s.doc.envelope.id));
    setNudges(s.nudges);
    setSelectedIds([]);
    setSelectedType('doc');
    if (switchView) setView(recommendedViewForDoc(s.doc));
  };

  const workbenchSamples = useMemo(
    () => SAMPLE_WORKSPACES.filter((s) => s.workbench === activeWorkbenchId),
    [activeWorkbenchId]
  );

  const handleImportFile = async (file: File) => {
    const raw = await file.text();
    const codec = detectCodec(raw, codecs, { originPath: file.name });
    if (!codec) {
      notify(`No codec matched ${file.name}`);
      return;
    }
    const imported = codec.decode(raw, {
      originPath: file.name,
      id: file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9._-]/g, '-'),
      title: file.name,
    });
    setSampleId('imported');
    setDoc(imported);
    setBaselineDoc(imported);
    setShowDiff(false);
    setUndoStack([]);
    setLastReceipt(null);
    setLayout(createEmptyLayout(imported.envelope.id));
    setNudges({ schemaVersion: '0.1', artifactId: imported.envelope.id, items: [] });
    setView(recommendedViewForDoc(imported));
    notify(`Imported via ${codec.id}`);
  };

  const handleRelayout = async () => {
    if (!isGraphDoc(doc)) return;
    const next = await elkLayout.computeLayout(doc.envelope.id, doc.payload, layout, { direction });
    setLayout(next);
    notify(`Relayout complete (${Object.values(next.nodes).filter((n) => n.pinned).length} pinned)`);
  };

  const startResize = (axis: 'x' | 'y') => (e: React.PointerEvent) => {
    e.preventDefault();
    const onMove = (ev: PointerEvent) => {
      if (axis === 'x') {
        const pct = ((window.innerWidth - ev.clientX) / window.innerWidth) * 100;
        setShell((p) => ({ ...p, rightPanelWidthVw: Math.max(18, Math.min(46, Math.round(pct * 10) / 10)) }));
      } else {
        const pct = ((window.innerHeight - ev.clientY) / window.innerHeight) * 100;
        setShell((p) => ({ ...p, bottomPanelHeightVh: Math.max(16, Math.min(50, Math.round(pct * 10) / 10)) }));
      }
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleAddNudge = () => {
    const txt = nudgeText.trim();
    if (!txt) return;
    const targetId = selectedIds[0] ?? doc.envelope.id;
    const res = addNudge(nudges, {
      target: { type: selectedIds[0] ? selectedType : 'doc', id: targetId },
      action: nudgeAction,
      text: txt,
      author: 'human:self',
    });
    setNudges(res.next);
    setNudgeText('');
    notify(`Added nudge on @${targetId}`);
  };

  const handleCopyBundle = async () => {
    const bundle = buildNudgeBundle(nudges, selectedIds);
    await navigator.clipboard.writeText(JSON.stringify(bundle, null, 2));
    notify(`Copied Nudge Bundle (${bundle.openCount} open)`);
  };

  const handleCopyAgentRef = async () => {
    const ref = formatAgentRef(selectedIds.length > 0 ? selectedIds : [doc.envelope.id]);
    await navigator.clipboard.writeText(ref);
    notify(`Copied ${ref}`);
  };

  const handleExportHtml = () => {
    const html = exportStandaloneHtml(doc, layout, nudges);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.envelope.id}.snapshot.html`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${doc.envelope.id}.snapshot.html`);
  };

  const openSidePanelRaw = () => {
    sidePanelPort.open({
      title: doc.envelope.title,
      badge: doc.envelope.kind,
      meta: `id=${doc.envelope.id} · workbench=${activeWorkbenchId}`,
      content: canonicalStringify(doc, 2),
      mode: 'raw',
    });
  };

  const toggleModule = (id: string) => {
    if (id === 'generic') return;
    setEnabledModules((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const applyDocOps = (ops: PatchOp[], note: string) => {
    const res = applyPatchBatch(doc, ops, { author: 'owner', note });
    setDoc(res.nextDoc);
    setUndoStack((prev) => [res.inverseOps, ...prev]);
    setLastReceipt(res.receipt);
    return res.receipt;
  };

  const handleUndo = () => {
    const [top, ...rest] = undoStack;
    if (!top) return;
    const res = applyPatchBatch(doc, top, { author: 'owner', note: 'undo last patch' });
    setDoc(res.nextDoc);
    setUndoStack(rest);
    setLastReceipt(res.receipt);
    notify(`Undid last patch (${res.receipt.patchId})`);
  };

  const handleToggleTableCell = (rowId: string, colKey: string, nextValue: number) => {
    if (!isTableDoc(doc)) return;
    const row = doc.payload.rows.find((r) => r.id === rowId);
    if (!row) return;
    const receipt = applyDocOps(
      [{ op: 'upsert_row', row: { ...row, cells: { ...row.cells, [colKey]: nextValue } } }],
      `toggle ${rowId}.${colKey} -> ${nextValue}`
    );
    notify(`Updated ${rowId}.${colKey}=${nextValue} (${receipt.patchId})`);
  };

  const handlePreviewDemoDiff = () => {
    if (!isGraphDoc(doc)) return;
    const ops: PatchOp[] = [];
    const targetNode = doc.payload.nodes.find((n) => !n.parentId && n.kind !== 'generic:group') ?? doc.payload.nodes[0];
    if (targetNode) {
      ops.push({
        op: 'update_node',
        id: targetNode.id,
        changes: { subtitle: `${targetNode.subtitle ?? ''} [edited]`.trim() },
      });
    }
    const newId = `n_draft_${doc.payload.nodes.length + 1}`;
    ops.push({
      op: 'add_node',
      node: {
        id: newId,
        kind: 'generic:node',
        label: 'Proposed Revision',
        subtitle: 'Previewed via diffDocs()',
        confidence: 'estimated',
      },
    });
    if (targetNode) {
      ops.push({
        op: 'add_edge',
        edge: { id: `e_draft_${doc.payload.edges.length + 1}`, from: targetNode.id, to: newId, label: 'proposes' },
      });
    }
    const receipt = applyDocOps(ops, 'preview visual diff');
    setShowDiff(true);
    notify(`Diff preview active (${receipt.patchId})`);
  };

  const headerViewTabs: Array<{ id: WorkbenchViewId; label: string }> = [
    { id: 'graph', label: 'Graph' },
    { id: 'draw', label: 'Draw' },
    { id: 'matrix', label: 'Matrix/Table' },
    { id: 'field', label: 'Field/Sim' },
    { id: 'idp', label: 'IDP' },
    { id: 'json', label: 'JSON' },
  ].filter((t) => composed.views.includes(t.id as WorkbenchViewId)) as Array<{ id: WorkbenchViewId; label: string }>;

  const menuProfiles = BUILTIN_WORKBENCH_PROFILES.filter((p) => enabledWorkbenches.includes(p.id));
  const resolvedTheme: 'light' | 'dark' = design.a11y.lightBackground
    ? 'light'
    : design.theme === 'dark'
      ? 'dark'
      : 'light';

  const handleCopyMermaid = async () => {
    if (!isGraphDoc(doc)) return;
    const mmd = new MermaidCodec().encode(doc);
    await navigator.clipboard.writeText(mmd);
    notify('Copied Mermaid flowchart');
  };

  const searchItems: SearchItem[] = useMemo(() => {
    const list: SearchItem[] = [];
    for (const wb of BUILTIN_WORKBENCH_PROFILES) {
      list.push({
        id: `wb:${wb.id}`,
        group: 'Workbenches',
        label: wb.label,
        subtitle: wb.description,
        keywords: `${wb.views.join(' ')} ${wb.codecs.join(' ')}`,
        run: () => switchWorkbench(wb.id),
      });
    }
    for (const mod of registry.list()) {
      list.push({
        id: `mod:${mod.id}`,
        group: 'Modules',
        label: mod.label,
        subtitle: mod.description,
        keywords: `${mod.id} ${(mod.handlesKinds ?? []).join(' ')}`,
        run: () => setActiveDocEntry(buildModuleDocEntry(mod)),
      });
    }
    for (const s of SAMPLE_WORKSPACES) {
      list.push({
        id: `sample:${s.id}`,
        group: 'Artifacts',
        label: s.label,
        subtitle: `workbench: ${s.workbench} · id: ${s.doc.envelope.id}`,
        run: () => {
          setActiveWorkbenchId(s.workbench);
          loadSample(s.id, true);
        },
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
            setSelectedIds([n.id]);
            setSelectedType('node');
            if (view !== 'graph' && view !== 'matrix') setView('graph');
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
            setSelectedIds([e.id]);
            setSelectedType('edge');
            if (view !== 'graph' && view !== 'matrix') setView('graph');
          },
        });
      }
    }
    for (const t of headerViewTabs) {
      list.push({
        id: `view:${t.id}`,
        group: 'Views & Actions',
        label: `View: ${t.label}`,
        run: () => setView(t.id),
      });
    }
    list.push(
      { id: 'act:import', group: 'Views & Actions', label: 'Import / Add File…', subtitle: 'JSON, YAML, Mermaid (.mmd), .canvas', run: () => fileInputRef.current?.click() },
      { id: 'act:export', group: 'Views & Actions', label: 'Export Standalone HTML Snapshot', run: () => handleExportHtml() },
      { id: 'act:settings', group: 'Views & Actions', label: 'Open Global Settings', subtitle: 'Theme, Typography, Accessibility', run: () => setView('settings') },
      { id: 'act:oss', group: 'Views & Actions', label: 'OSS & Licenses', subtitle: 'Verified runtime, dev & vendored credits', run: () => setView('oss') },
      { id: 'act:raw', group: 'Views & Actions', label: 'Inspect Raw JSON', run: () => openSidePanelRaw() }
    );
    if (isGraphDoc(doc)) {
      list.push(
        { id: 'act:diff', group: 'Views & Actions', label: 'Preview Visual Diff', run: () => handlePreviewDemoDiff() },
        { id: 'act:relayout', group: 'Views & Actions', label: 'Relayout Graph (Preserve Pins)', run: () => void handleRelayout() },
        { id: 'act:mermaid', group: 'Views & Actions', label: 'Copy Mermaid Flowchart', run: () => void handleCopyMermaid() }
      );
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, headerViewTabs, registry, view]);

  return (
    <div className="haha-app">
      {/* Collapsible Auto-Show Header (`note_1797943563843`) + Crisp SVG Icons (`note_1797943536884`) */}
      <div
        className={`haha-header-shell${shell.headerCollapsed ? ' is-collapsed' : ''}${headerHover ? ' is-hovered' : ''}`}
        onMouseEnter={() => { if (shell.headerCollapsed) setHeaderHover(true); }}
        onMouseLeave={() => { if (shell.headerCollapsed) setHeaderHover(false); }}
      >
        {shell.headerCollapsed && !headerHover && (
          <div className="haha-header-reveal-strip">
            <button
              type="button"
              className="haha-header-reveal-pill"
              onClick={() => setShell((p) => ({ ...p, headerCollapsed: false }))}
              aria-label="Expand header"
              title="Hover top edge or click to expand header"
            >
              <ChevronDownIcon size={13} />
            </button>
          </div>
        )}

        <header className="haha-topbar">
          <div className="header-left">
            <Button variant="icon" onClick={() => setMenuOpen(true)} aria-label="Open menu" title="Menu">
              <MenuIcon />
            </Button>

            <div className="haha-brand" title="HAHA Workbench">
              <div className="haha-brand-mark">H</div>
              <span className="haha-brand-title">HAHA Workbench</span>
            </div>

            <Select value={activeWorkbenchId} onChange={(e) => switchWorkbench(e.target.value)} aria-label="Active workbench">
              {menuProfiles.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </Select>

            {view !== 'settings' && view !== 'oss' && workbenchSamples.length > 1 && (
              <Select value={sampleId} onChange={(e) => loadSample(e.target.value)} aria-label="Workbench item">
                {workbenchSamples.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
                {sampleId === 'imported' && <option value="imported">{doc.envelope.title}</option>}
              </Select>
            )}

            <span className="haha-sep" />

            <div className="haha-tabs" role="tablist" aria-label="Workbench views">
              {headerViewTabs.map((t) => (
                <Button key={t.id} active={view === t.id} onClick={() => setView(t.id)}>
                  {t.label}
                </Button>
              ))}
            </div>

            {view === 'graph' && isGraphDoc(doc) && (
              <Button onClick={() => void handleRelayout()} title="Auto-layout preserving pinned nodes">
                Relayout
              </Button>
            )}
          </div>

          {/* Minimal icon-only header-right: Theme, Typography & Accessibility all live inside Global Settings */}
          <div className="header-right">
            <button
              type="button"
              className="search-trigger"
              onClick={() => setSearchOpen(true)}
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
              variant={shell.rightPanelOpen ? 'primary' : 'icon'}
              onClick={() => setShell((p) => ({ ...p, rightPanelOpen: !p.rightPanelOpen }))}
              aria-label={shell.rightPanelOpen ? 'Close side panel' : 'Open side panel'}
              title="Toggle Side Panel — Inspector, Modules, Nudges & Checks (Ctrl+B)"
            >
              <PanelRightIcon size={16} />
            </Button>
            <Button
              variant={view === 'settings' ? 'primary' : 'icon'}
              onClick={() => setView(view === 'settings' ? composed.defaultView : 'settings')}
              aria-label="Global settings (Theme, Typography, Accessibility)"
              title="Settings — Theme, Typography & Accessibility"
            >
              <SettingsIcon />
            </Button>
            <Button
              variant="icon"
              onClick={() => {
                setHeaderHover(false);
                setShell((p) => ({ ...p, headerCollapsed: !p.headerCollapsed }));
              }}
              aria-label={shell.headerCollapsed ? 'Pin header open' : 'Collapse header'}
              title={shell.headerCollapsed ? 'Pin header open' : 'Auto-hide header (hover top edge to reveal)'}
            >
              {shell.headerCollapsed ? <ChevronDownIcon /> : <ChevronUpIcon />}
            </Button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.canvas,.mmd,.mermaid,.yaml,.yml"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleImportFile(f);
              e.target.value = '';
            }}
          />
        </header>
      </div>

      <div className="haha-body">
        <div className="haha-middle">
          <section className="haha-stage">
            {shell.showObserverBanner && view !== 'settings' && view !== 'oss' && doc.envelope.observer && (
              <div className="haha-observer-banner">
                <div className="haha-observer-chip">
                  <strong>Observer ({doc.envelope.observer.versionTag ?? 'v1'})</strong>:{' '}
                  <code>{doc.envelope.observer.observerId}</code>
                  {doc.envelope.observer.lens ? ` · ${doc.envelope.observer.lens}` : ''}
                </div>
                <Button variant="icon" onClick={() => setShell((p) => ({ ...p, showObserverBanner: false }))} aria-label="Hide observer banner">
                  <CloseIcon size={14} />
                </Button>
              </div>
            )}

            {view === 'settings' && (
              <SettingsView
                design={design}
                onUpdateDesign={updateDesign}
                showObserverBanner={shell.showObserverBanner}
                onToggleObserverBanner={() => setShell((p) => ({ ...p, showObserverBanner: !p.showObserverBanner }))}
                headerCollapsed={shell.headerCollapsed}
                onToggleHeaderCollapsed={() => setShell((p) => ({ ...p, headerCollapsed: !p.headerCollapsed }))}
                portalSync={portalSync}
                onTogglePortalSync={() => {
                  setPortalSync((s) => !s);
                  notify(!portalSync ? 'External :4242 sync ON (reload to rebind)' : 'Offline localStorage mode');
                }}
                defaultRepoPath={shell.defaultRepoPath}
                onChangeDefaultRepoPath={(p) => setShell((prev) => ({ ...prev, defaultRepoPath: p }))}
                onClose={() => setView(composed.defaultView)}
              />
            )}

            {view === 'oss' && (
              <OssLicensesView onClose={() => setView(composed.defaultView)} />
            )}

            {view === 'graph' && isGraphDoc(doc) && (
              <GraphView
                graph={doc.payload}
                layout={layout}
                selectedIds={selectedIds}
                nudgeCounts={nudgeCounts}
                direction={direction}
                diff={docDiff}
                removedNodes={removedNodes}
                removedEdges={removedEdges}
                showDiff={showDiff}
                onToggleDiff={() => setShowDiff((s) => !s)}
                onToggleDirection={() => setDirection((d) => (d === 'RIGHT' ? 'DOWN' : 'RIGHT'))}
                onSelect={(ids, t) => {
                  setSelectedIds(ids);
                  setSelectedType(t);
                }}
                onNodeMoved={(id, x, y) => {
                  setLayout((prev) => applyPin(prev, id, x, y));
                  notify(`Pinned @${id}`);
                }}
                onSwitchToMatrix={() => setView('matrix')}
              />
            )}

            {view === 'graph' && !isGraphDoc(doc) && (
              <div className="haha-table-wrap">
                <Card>
                  Current item is <code>{doc.envelope.kind}</code>. Open{' '}
                  <Button variant="primary" onClick={() => setView(isFieldDoc(doc) ? 'field' : 'matrix')}>
                    {isFieldDoc(doc) ? 'Field/Sim' : 'Matrix/Table'}
                  </Button>.
                </Card>
              </div>
            )}

            {view === 'draw' && <DrawView artifactId={doc.envelope.id} theme={resolvedTheme} />}

            {view === 'matrix' && (
              <MatrixTableView
                doc={doc}
                qcaEnabled={qcaActive}
                selectedIds={selectedIds}
                onSelect={(ids, t) => {
                  setSelectedIds(ids);
                  setSelectedType(t);
                }}
                onToggleTableCell={handleToggleTableCell}
              />
            )}

            {view === 'field' && isFieldDoc(doc) && (
              <FieldSimView
                field={doc.payload}
                oscEnabled={oscActive}
                onSelect={(ids) => {
                  setSelectedIds(ids);
                  setSelectedType('entity');
                }}
              />
            )}

            {view === 'field' && !isFieldDoc(doc) && (
              <div className="haha-table-wrap">
                <Card>Select the Kuramoto Ring item to run live RK4 dynamics.</Card>
              </div>
            )}

            {view === 'idp' && (
              <IdpPortalView
                defaultRepoPath={shell.defaultRepoPath}
                onOpenSample={(id) => {
                  setActiveWorkbenchId('ontology');
                  loadSample(id, true);
                }}
              />
            )}

            {view === 'json' && <JsonTreeView data={doc} title={`${doc.envelope.title} — JSON`} />}
          </section>

          {shell.rightPanelOpen && (
            <>
              <div className="haha-splitter-v" onPointerDown={startResize('x')} role="separator" aria-label="Resize side panel" />
              <aside className="haha-right-dock" aria-label="Right Side Panel">
                <div className="haha-tray-tabs">
                  <button className={`haha-tray-tab${rightTab === 'inspector' ? ' active' : ''}`} onClick={() => setRightTab('inspector')}>
                    Inspector
                  </button>
                  <button className={`haha-tray-tab${rightTab === 'modules' ? ' active' : ''}`} onClick={() => setRightTab('modules')}>
                    Modules
                  </button>
                  <button className={`haha-tray-tab${rightTab === 'nudges' ? ' active' : ''}`} onClick={() => setRightTab('nudges')}>
                    Nudges{openNudgeCount > 0 ? ` (${openNudgeCount})` : ''}
                  </button>
                  <button className={`haha-tray-tab${rightTab === 'checks' ? ' active' : ''}`} onClick={() => setRightTab('checks')}>
                    Checks{diagnostics.length > 0 ? ` (${diagnostics.length})` : ''}
                  </button>
                  <Button
                    variant="ghost"
                    style={{ borderRadius: 0, padding: '0 0.45rem' }}
                    onClick={() => setShell((p) => ({ ...p, rightPanelOpen: false }))}
                    aria-label="Close side panel"
                    title="Close Side Panel (Ctrl+B)"
                  >
                    <ChevronRightIcon size={15} />
                  </Button>
                </div>
                <div className="haha-tray-body">
                  {rightTab === 'inspector' && (
                    <>
                      <Card>
                        <SectionHeading>{doc.envelope.title}</SectionHeading>
                        <div className="ui-muted">
                          kind: <code>{doc.envelope.kind}</code> · id: <code>{doc.envelope.id}</code>
                        </div>
                        {doc.envelope.observer && (
                          <div className="ui-muted" style={{ marginTop: '0.35rem' }}>
                            observer: <code>{doc.envelope.observer.observerId}</code> ({doc.envelope.observer.versionTag ?? 'v1'})
                            {doc.envelope.observer.lens ? ` · ${doc.envelope.observer.lens}` : ''}
                          </div>
                        )}
                        {doc.envelope.observer?.boundaryNote && (
                          <div className="ui-muted" style={{ marginTop: '0.25rem' }}>
                            boundary: {doc.envelope.observer.boundaryNote}
                          </div>
                        )}
                      </Card>

                      {blastRadius && (
                        <Card tone="info">
                          <SectionHeading>Blast Radius (2-hop): <code>@{blastRadius.centerId}</code></SectionHeading>
                          <div className="ui-muted">Upstream ({blastRadius.upstream.length}): {blastRadius.upstream.map((u) => u.id).join(', ') || 'none'}</div>
                          <div className="ui-muted">Downstream ({blastRadius.downstream.length}): {blastRadius.downstream.map((d) => d.id).join(', ') || 'none'}</div>
                        </Card>
                      )}

                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <Button onClick={openSidePanelRaw}>Raw JSON</Button>
                        <Button onClick={handleExportHtml}>Export HTML</Button>
                        {isGraphDoc(doc) && (
                          <>
                            <Button onClick={() => void handleCopyMermaid()}>Copy Mermaid</Button>
                            <Button onClick={handlePreviewDemoDiff}>Preview Diff</Button>
                          </>
                        )}
                        <Button
                          onClick={() => {
                            setBaselineDoc(doc);
                            setShowDiff(false);
                            notify('Baseline updated to current state');
                          }}
                          disabled={!docDiff.hasChanges}
                        >
                          Pin Baseline
                        </Button>
                        <Button onClick={handleUndo} disabled={undoStack.length === 0}>
                          Undo ({undoStack.length})
                        </Button>
                      </div>

                      {lastReceipt && (
                        <Card>
                          <SectionHeading aside={<Pill tone="success">receipt</Pill>}>
                            Last Patch
                          </SectionHeading>
                          <div className="ui-muted">
                            id: <code>{lastReceipt.patchId}</code> · author: <code>{lastReceipt.author}</code>
                          </div>
                          <div className="ui-muted">
                            note: {lastReceipt.note ?? '—'}
                          </div>
                          <div className="ui-muted">
                            hash: <code>{lastReceipt.beforeHash.slice(6, 14)}</code> → <code>{lastReceipt.afterHash.slice(6, 14)}</code>
                          </div>
                        </Card>
                      )}
                    </>
                  )}

                  {rightTab === 'modules' && (
                    <>
                      <div className="ui-muted">Active modules for <strong>{activeProfile.label}</strong>:</div>
                      {registry.list().map((c) => {
                        const on = c.id === 'generic' || enabledModules.includes(c.id);
                        const entry = buildModuleDocEntry(c);
                        return (
                          <ToggleRow
                            key={c.id}
                            label={c.label}
                            description={c.description}
                            title={entry.summary}
                            checked={on}
                            disabled={c.id === 'generic'}
                            onChange={() => toggleModule(c.id)}
                            accessory={
                              <button
                                type="button"
                                className="ui-inline-info-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveDocEntry(entry);
                                }}
                                aria-label={`Docs for ${c.label}`}
                                title={`README & inline notes for ${c.label}`}
                              >
                                <InfoIcon size={15} />
                              </button>
                            }
                          />
                        );
                      })}
                    </>
                  )}
                  {rightTab === 'nudges' && (
                    <div style={{ display: 'grid', gap: '0.6rem' }}>
                      <Card style={{ display: 'grid', gap: '0.4rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <span className="ui-muted">
                            Target:{' '}
                            <code>
                              {selectedIds.length > 0 ? formatAgentRef(selectedIds) : `@${doc.envelope.id}`}
                            </code>
                            {selectedIds.length > 1 ? ` (${selectedIds.length})` : ''}
                          </span>
                          <Button onClick={() => void handleCopyAgentRef()}>
                            {selectedIds.length > 1 ? `Copy ${selectedIds.length} Refs` : 'Copy Ref'}
                          </Button>
                        </div>
                        <Select value={nudgeAction} onChange={(e) => setNudgeAction(e.target.value as NudgeAction)}>
                          <option value="comment">comment</option>
                          <option value="question">question</option>
                          <option value="edit_proposal">edit_proposal</option>
                          <option value="move_nudge">move_nudge</option>
                          <option value="approve">approve</option>
                          <option value="reject">reject</option>
                        </Select>
                        <textarea
                          className="ui-textarea"
                          rows={2}
                          placeholder="Write an ID-anchored nudge for the agent..."
                          value={nudgeText}
                          onChange={(e) => setNudgeText(e.target.value)}
                        />
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <Button variant="primary" style={{ flex: 1 }} onClick={handleAddNudge}>Add Nudge</Button>
                          <Button onClick={() => void handleCopyBundle()}>Copy Bundle</Button>
                        </div>
                      </Card>
                      {nudges.items.map((item) => (
                        <Card key={item.id}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }} className="ui-muted">
                            <span><code>@{item.target.id}</code> · {item.action}</span>
                            <Pill tone={item.status === 'addressed' ? 'success' : 'neutral'}>{item.status}</Pill>
                          </div>
                          <div style={{ fontSize: 'var(--text-sm)', marginTop: '0.25rem' }}>{item.text}</div>
                          {item.status === 'open' && (
                            <Button style={{ marginTop: '0.35rem' }} onClick={() => setNudges((prev) => dismissNudge(prev, item.id, 'human:self'))}>Dismiss</Button>
                          )}
                        </Card>
                      ))}
                      {nudges.items.length === 0 && <div className="ui-muted">No nudges yet. Select a node/edge/row to anchor one.</div>}
                    </div>
                  )}

                  {rightTab === 'checks' && (
                    <div style={{ display: 'grid', gap: '0.5rem' }}>
                      {diagnostics.map((d, idx) => (
                        <Card key={idx} tone={d.severity}>
                          <strong style={{ fontSize: '0.8rem' }}>[{d.cartridgeId}] {d.code}</strong>
                          <div className="ui-muted">{d.message}</div>
                        </Card>
                      ))}
                      {diagnostics.length === 0 && <div className="ui-muted">All checks clean — no diagnostics.</div>}
                    </div>
                  )}
                </div>
              </aside>
            </>
          )}
        </div>
      </div>

      <Drawer open={menuOpen} title="HAHA Workbench" onClose={() => setMenuOpen(false)}>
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
                onChange={() => toggleEnabledWorkbench(wb.id)}
                ariaLabel={`Enable workbench ${wb.label}`}
                accessory={
                  <button
                    type="button"
                    className="ui-inline-info-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(false);
                      setActiveDocEntry(entry);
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
            onClick={() => { setMenuOpen(false); fileInputRef.current?.click(); }}
            title="Import JSON, YAML, Mermaid (.mmd), or Obsidian .canvas"
          >
            <FilePlusIcon size={15} /> Import File…
          </Button>
          <Button onClick={() => { setMenuOpen(false); handleExportHtml(); }}>
            <DownloadIcon size={15} /> Export HTML
          </Button>
          <Button onClick={() => { setMenuOpen(false); setView('settings'); }}>
            <SettingsIcon size={15} /> Global Settings
          </Button>
          <Button onClick={() => { setMenuOpen(false); setView('oss'); }}>
            <ScaleIcon size={15} /> OSS &amp; Licenses
          </Button>
        </div>
      </Drawer>

      <SearchPalette open={searchOpen} items={searchItems} onClose={() => setSearchOpen(false)} />
      <DocsPanel entry={activeDocEntry} onClose={() => setActiveDocEntry(null)} onNotify={notify} />

      <div id="side-panel" aria-label="Inspector Side Panel">
        <div id="side-panel-resize" />
        <div className="haha-sp-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <strong id="panel-title">Inspector</strong>
            <span id="panel-badge" className="ui-pill" />
          </div>
          <Button variant="icon" onClick={() => sidePanelPort.close()} aria-label="Close side panel">
            <CloseIcon size={15} />
          </Button>
        </div>
        <div id="panel-meta-info" className="ui-muted" style={{ padding: '0.4rem 0.95rem', borderBottom: '1px solid var(--border)' }} />
        <div id="panel-content" />
      </div>

      {toast && <div className="haha-toast">{toast}</div>}
    </div>
  );
}
