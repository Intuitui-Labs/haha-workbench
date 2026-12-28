import { useEffect, useMemo, useRef, useState } from 'react';
import knowledgeCraftSkinJson from '../../examples/knowledge-craft-skin/skin.knowledge-craft.json' with { type: 'json' };
import blueprintSkinJson from '../../examples/waste-design-demo/skin.blueprint.json' with { type: 'json' };
import illustratedSkinJson from '../../examples/waste-design-demo/skin.illustrated.json' with { type: 'json' };
import { createDefaultCodecs, detectCodec } from '../adapters/codecs/index.js';
import { MermaidCodec } from '../adapters/codecs/MermaidCodec.js';
import { ElkLayoutAdapter } from '../adapters/layout/ElkLayoutAdapter.js';
import { applyPin, ManualPinnedLayoutAdapter } from '../adapters/layout/ManualPinnedLayoutAdapter.js';
import { AuditPinPortAdapter } from '../adapters/portal/AuditPinPortAdapter.js';
import { SidePanelPortAdapter } from '../adapters/portal/SidePanelPortAdapter.js';
import { LocalStorageWorkbenchProfileAdapter } from '../adapters/workbenches/ProfileAdapters.js';
import {
  BUILTIN_EXTENSION_MANIFESTS,
  DEFAULT_ENABLED_EXTENSION_IDS,
  LocalStorageExtensionConfigAdapter,
  RemoteHttpProbeLoader,
} from '../adapters/extensions/index.js';
import { cyberneticsFrameCartridge } from '../cartridges/cybernetics-frame/index.js';
import { genericCartridge } from '../cartridges/generic/index.js';
import { ontologyDagCartridge } from '../cartridges/ontology-dag/index.js';
import type { AtlasGraphScope } from '../core/atlasGraph.js';
import { diffDocs } from '../core/diff.js';
import { createEmptyLayout, type LayoutDoc } from '../core/envelope.js';
import { createExtensionHost, type ExtensionRecord } from '../core/extensions.js';
import { addNudge, buildNudgeBundle, dismissNudge, formatAgentRef, type NudgeAction, type NudgeDoc } from '../core/nudges.js';
import { applyPatchBatch, type PatchOp, type PatchReceipt } from '../core/patch.js';
import { isGraphDoc, isTableDoc, recommendedViewForDoc, type AnyHahaDoc } from '../core/payloads.js';
import { createPortRegistry } from '../core/portRegistry.js';
import { createCartridgeRegistry, type HahaCartridge } from '../core/registry.js';
import { canonicalStringify } from '../core/serialize.js';
import { validateVisualSkin, type VisualSkin } from '../core/visualSkin.js';
import {
  BUILTIN_WORKBENCH_PROFILES,
  composeWorkbenches,
  type WorkbenchViewId,
} from '../core/workbenches.js';
import { exportStandaloneHtml } from '../export/htmlExport.js';
import { buildSearchItems } from './buildSearchItems.js';
import { DocsPanel } from './components/DocsPanel.js';
import { MenuDrawer } from './components/MenuDrawer.js';
import { SearchPalette } from './components/SearchPalette.js';
import { SidePanelHost } from './components/SidePanelHost.js';
import { StageRouter } from './components/StageRouter.js';
import { TopBar, type ActiveStageView } from './components/TopBar.js';
import { TrayPanel, type RightTrayTab } from './components/TrayPanel.js';
import {
  applyDesignConfig,
  loadDesignConfig,
  saveDesignConfig,
  type DesignConfig,
} from './designTokens.js';
import { loadPlacidInspectorSlot, sortInspectorSlots, type InspectorPanelSlot } from './extensionSlots.js';
import type { DocEntry } from './moduleDocs.js';
import { SAMPLE_WORKSPACES } from './samples.js';
import { loadShellPrefs, saveShellPrefs, type ShellPrefs } from './shellPrefs.js';
import type { SkinSourceId } from './SkinnedModelView.js';

const EXPORT_SKINS: Record<string, VisualSkin> = {
  'knowledge-craft': knowledgeCraftSkinJson as unknown as VisualSkin,
  'waste-illustrated': illustratedSkinJson as unknown as VisualSkin,
  'engineering-blueprint': blueprintSkinJson as unknown as VisualSkin,
};

export function App() {
  const [extraCartridges, setExtraCartridges] = useState<HahaCartridge[]>([]);
  const registry = useMemo(
    () => createCartridgeRegistry([cyberneticsFrameCartridge, ontologyDagCartridge, ...extraCartridges], genericCartridge),
    [extraCartridges]
  );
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
  const [skinSourceId, setSkinSourceId] = useState<SkinSourceId>('atlas');
  const [activeSkinId, setActiveSkinId] = useState<string | null>(null);
  const [customSkins, setCustomSkins] = useState<VisualSkin[]>(() => {
    try {
      const raw = window.localStorage.getItem('haha.customSkins.v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((s): s is VisualSkin => validateVisualSkin(s).ok) : [];
    } catch {
      return [];
    }
  });
  const handleAddCustomSkin = (skin: VisualSkin) => {
    setCustomSkins((prev) => {
      const next = [...prev.filter((s) => s.id !== skin.id), skin];
      try { window.localStorage.setItem('haha.customSkins.v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    notify(`Loaded custom skin "${skin.id}"`);
  };
  const handleRemoveCustomSkin = (skinId: string) => {
    setCustomSkins((prev) => {
      const next = prev.filter((s) => s.id !== skinId);
      try { window.localStorage.setItem('haha.customSkins.v1', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    if (activeSkinId === skinId) setActiveSkinId(null);
  };

  const portRegistry = useMemo(() => createPortRegistry('reject'), []);
  const extensionConfig = useMemo(() => new LocalStorageExtensionConfigAdapter([...DEFAULT_ENABLED_EXTENSION_IDS]), []);
  const extensionHost = useMemo(() => {
    const host = createExtensionHost({ coreApiVersion: '0.1.0', portRegistry, defaultConflictPolicy: 'reject' });
    host.declareMany(BUILTIN_EXTENSION_MANIFESTS);
    host.registerLoader(new RemoteHttpProbeLoader());
    host.registerLoader({
      name: 'builtin-workbench-loader',
      canLoad: (m) => m.origin.kind === 'builtin',
      load: async (m) => {
        const loaded: HahaCartridge[] = [];
        if (m.id === 'placid') {
          const { placidSdlcCartridge } = await import('../cartridges/placid-sdlc/index.js');
          loaded.push(placidSdlcCartridge);
        } else if (m.id === 'math') {
          const [{ qcaSetsCartridge }, { oscillatorsCartridge }] = await Promise.all([
            import('../cartridges/qca-sets/index.js'),
            import('../cartridges/oscillators/index.js'),
          ]);
          loaded.push(qcaSetsCartridge, oscillatorsCartridge);
        } else if (m.id === 'idp') {
          const { idpPortalCartridge } = await import('../cartridges/idp-portal/index.js');
          loaded.push(idpPortalCartridge);
        } else {
          const defaults: Record<string, HahaCartridge> = {
            generic: genericCartridge,
            'cybernetics-frame': cyberneticsFrameCartridge,
            'ontology-dag': ontologyDagCartridge,
          };
          for (const cid of m.provides?.cartridges ?? []) {
            if (defaults[cid]) loaded.push(defaults[cid]!);
          }
        }
        if (loaded.length > 0) {
          setExtraCartridges((prev) => {
            const byId = new Map(prev.map((c) => [c.id, c]));
            for (const c of loaded) byId.set(c.id, c);
            return [...byId.values()];
          });
        }
        return { id: m.id, version: m.version, cartridges: loaded };
      },
    });
    return host;
  }, [portRegistry]);
  const [extensionRecords, setExtensionRecords] = useState<ExtensionRecord[]>(() => extensionHost.getSnapshot().extensions);
  const [inspectorSlots, setInspectorSlots] = useState<InspectorPanelSlot[]>([]);

  const [enabledWorkbenches, setEnabledWorkbenches] = useState<string[]>([...DEFAULT_ENABLED_EXTENSION_IDS]);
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
  const [rightTab, setRightTab] = useState<RightTrayTab>('inspector');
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
    if (view !== 'settings' && view !== 'oss' && view !== 'atlas' && view !== 'skin' && view !== 'sim' && !composed.views.includes(view)) {
      setView(composed.defaultView);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWorkbenchId]);

  useEffect(() => {
    const apiBase = portalSync ? (import.meta.env.VITE_PORTAL_API_BASE || 'http://localhost:4242') : null;
    auditPinPort.mount({
      apiBase,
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

  const syncExtensionsSnapshot = () => {
    setExtensionRecords(extensionHost.getSnapshot().extensions);
  };

  useEffect(() => {
    let alive = true;
    void (async () => {
      const externals = await extensionConfig.loadExternalManifests();
      for (const m of externals) extensionHost.declare(m, 'keep_existing');
      const savedIds = await extensionConfig.loadEnabledIds();
      for (const id of savedIds) {
        if (id === 'placid') {
          const slot = await loadPlacidInspectorSlot();
          if (alive) {
            setInspectorSlots((prev) => sortInspectorSlots([...prev.filter((s) => s.id !== slot.id), slot]));
          }
        }
        await extensionHost.activate(id);
      }
      if (alive) {
        syncExtensionsSnapshot();
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleExtension = async (id: string) => {
    const rec = extensionHost.getRecord(id);
    if (!rec) return;
    if (rec.status === 'active') {
      await extensionHost.deactivate(id);
      setInspectorSlots((prev) => prev.filter((s) => s.extensionId !== id));
      setEnabledWorkbenches((prev) => prev.filter((x) => x !== id));
      const nextEnabled = extensionHost.getSnapshot().activeIds;
      void extensionConfig.saveEnabledIds(nextEnabled);
      notify(`Disabled extension "${id}"`);
    } else {
      const res = await extensionHost.activate(id);
      if (res.ok && id === 'placid') {
        const slot = await loadPlacidInspectorSlot();
        setInspectorSlots((prev) => sortInspectorSlots([...prev.filter((s) => s.id !== slot.id), slot]));
        setEnabledModules((prev) => [...new Set([...prev, 'placid-sdlc'])]);
      }
      if (res.ok) {
        setEnabledWorkbenches((prev) => [...new Set([...prev, id])]);
        const nextEnabled = extensionHost.getSnapshot().activeIds;
        void extensionConfig.saveEnabledIds(nextEnabled);
        notify(`Enabled extension "${id}"`);
      } else {
        notify(`Extension "${id}" ${res.status}: ${res.error?.message ?? 'unknown error'}`);
      }
    }
    syncExtensionsSnapshot();
  };

  const handleRetryExtension = async (id: string) => {
    const res = await extensionHost.retry(id);
    if (res.ok && id === 'placid') {
      const slot = await loadPlacidInspectorSlot();
      setInspectorSlots((prev) => sortInspectorSlots([...prev.filter((s) => s.id !== slot.id), slot]));
      setEnabledModules((prev) => [...new Set([...prev, 'placid-sdlc'])]);
    }
    notify(res.ok ? `Retried "${id}" — active` : `Retry "${id}" failed: ${res.error?.message ?? res.status}`);
    syncExtensionsSnapshot();
  };

  const missingRequirements = useMemo(
    () => extensionHost.resolveMissingForDoc(doc),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [extensionHost, doc, extensionRecords]
  );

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

  const switchWorkbench = (wbId: string) => {
    setActiveWorkbenchId(wbId);
    const prof = BUILTIN_WORKBENCH_PROFILES.find((p) => p.id === wbId);
    if (!prof) return;
    setView(prof.defaultView);
    const match = SAMPLE_WORKSPACES.find((s) => s.workbench === wbId);
    if (match) loadSample(match.id, false);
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
    const selectedSkin =
      activeSkinId && doc.payload.kind === 'graph'
        ? customSkins.find((s) => s.id === activeSkinId) ?? EXPORT_SKINS[activeSkinId]
        : undefined;
    const html = exportStandaloneHtml(doc, layout, nudges, selectedSkin ? { skin: selectedSkin } : {});
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.envelope.id}${selectedSkin ? `.${selectedSkin.id}` : '.snapshot'}.html`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${doc.envelope.id}${selectedSkin ? ` (${selectedSkin.id})` : '.snapshot'}.html`);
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

  const handleCopyMermaid = async () => {
    if (!isGraphDoc(doc)) return;
    const mmd = new MermaidCodec().encode(doc);
    await navigator.clipboard.writeText(mmd);
    notify('Copied Mermaid flowchart');
  };

  const headerViewTabs: Array<{ id: WorkbenchViewId; label: string }> = [
    { id: 'graph', label: 'Graph' },
    { id: 'draw', label: 'Draw' },
    { id: 'matrix', label: 'Matrix/Table' },
    { id: 'field', label: 'Field/Sim' },
    { id: 'idp', label: 'IDP' },
    { id: 'placid', label: 'Lattice' },
    { id: 'json', label: 'JSON' },
  ].filter((t) => composed.views.includes(t.id as WorkbenchViewId)) as Array<{ id: WorkbenchViewId; label: string }>;

  const menuProfiles = BUILTIN_WORKBENCH_PROFILES.filter((p) => enabledWorkbenches.includes(p.id));
  const resolvedTheme: 'light' | 'dark' = design.a11y.lightBackground
    ? 'light'
    : design.theme === 'dark'
      ? 'dark'
      : 'light';

  const searchItems = useMemo(
    () =>
      buildSearchItems({
        doc,
        registry,
        view,
        headerViewTabs,
        onSwitchWorkbench: switchWorkbench,
        onOpenDocs: setActiveDocEntry,
        onSelectSample: (wb, id) => {
          setActiveWorkbenchId(wb);
          loadSample(id, true);
        },
        onSelectElement: (id, type) => {
          setSelectedIds([id]);
          setSelectedType(type);
        },
        onChangeView: setView,
        onImportClick: () => fileInputRef.current?.click(),
        onExportHtml: handleExportHtml,
        onOpenRawJson: openSidePanelRaw,
        onPreviewDemoDiff: handlePreviewDemoDiff,
        onRelayout: () => void handleRelayout(),
        onCopyMermaid: () => void handleCopyMermaid(),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [doc, headerViewTabs, registry, view]
  );

  return (
    <div className="haha-app">
      <TopBar
        headerCollapsed={shell.headerCollapsed}
        headerHover={headerHover}
        rightPanelOpen={shell.rightPanelOpen}
        view={view}
        defaultView={composed.defaultView}
        doc={doc}
        activeWorkbenchId={activeWorkbenchId}
        menuProfiles={menuProfiles}
        sampleId={sampleId}
        workbenchSamples={workbenchSamples}
        headerViewTabs={headerViewTabs}
        fileInputRef={fileInputRef}
        onHeaderHover={setHeaderHover}
        onToggleHeaderCollapsed={(collapsed) => setShell((p) => ({ ...p, headerCollapsed: collapsed }))}
        onOpenMenu={() => setMenuOpen(true)}
        onSwitchWorkbench={switchWorkbench}
        onLoadSample={(id) => loadSample(id)}
        onChangeView={setView}
        onRelayout={() => void handleRelayout()}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleRightPanel={() => setShell((p) => ({ ...p, rightPanelOpen: !p.rightPanelOpen }))}
        onImportFile={(f) => void handleImportFile(f)}
      />

      <div className="haha-body">
        <div className="haha-middle">
          <StageRouter
            view={view}
            defaultView={composed.defaultView}
            doc={doc}
            layout={layout}
            selectedIds={selectedIds}
            nudgeCounts={nudgeCounts}
            nudgeItems={nudges.items}
            direction={direction}
            docDiff={docDiff}
            removedNodes={removedNodes}
            removedEdges={removedEdges}
            showDiff={showDiff}
            qcaActive={qcaActive}
            oscActive={oscActive}
            resolvedTheme={resolvedTheme}
            design={design}
            showObserverBanner={shell.showObserverBanner}
            headerCollapsed={shell.headerCollapsed}
            portalSync={portalSync}
            defaultRepoPath={shell.defaultRepoPath}
            skinSourceId={skinSourceId}
            activeSkinId={activeSkinId}
            customSkins={customSkins}
            onAddCustomSkin={handleAddCustomSkin}
            onRemoveCustomSkin={handleRemoveCustomSkin}
            onOpenDressedGraph={(scope: AtlasGraphScope) => {
              setSkinSourceId(scope);
              setActiveSkinId('knowledge-craft');
              setView('skin');
            }}
            onSelectSkin={setActiveSkinId}
            onUpdateDesign={updateDesign}
            onToggleObserverBanner={() => setShell((p) => ({ ...p, showObserverBanner: !p.showObserverBanner }))}
            onToggleHeaderCollapsed={() => setShell((p) => ({ ...p, headerCollapsed: !p.headerCollapsed }))}
            onTogglePortalSync={() => {
              setPortalSync((s) => !s);
              notify(!portalSync ? 'External Portal sync ON (reload to rebind)' : 'Offline localStorage mode');
            }}
            onChangeDefaultRepoPath={(p) => setShell((prev) => ({ ...prev, defaultRepoPath: p }))}
            onChangeView={setView}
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
            onToggleTableCell={handleToggleTableCell}
            onOpenIdpSample={(id) => {
              setActiveWorkbenchId('ontology');
              loadSample(id, true);
            }}
            onApplyOps={(ops, note) => {
              applyDocOps(ops, note);
            }}
            onLoadDoc={(nextDoc, label) => {
              setDoc(nextDoc);
              setBaselineDoc(nextDoc);
              setLayout(createEmptyLayout(nextDoc.envelope.id));
              setNudges({ schemaVersion: '0.1', artifactId: nextDoc.envelope.id, items: [] });
              setSelectedIds([]);
              setUndoStack([]);
              setLastReceipt(null);
              if (label) notify(label);
            }}
          />

          {shell.rightPanelOpen && (
            <TrayPanel
              rightTab={rightTab}
              doc={doc}
              activeProfileLabel={activeProfile.label}
              registry={registry}
              enabledModules={enabledModules}
              diagnostics={diagnostics}
              nudges={nudges}
              openNudgeCount={openNudgeCount}
              selectedIds={selectedIds}
              nudgeAction={nudgeAction}
              nudgeText={nudgeText}
              inspectorSlots={inspectorSlots}
              extensionRecords={extensionRecords}
              missingRequirements={missingRequirements}
              docDiff={docDiff}
              undoCount={undoStack.length}
              lastReceipt={lastReceipt}
              onStartResize={startResize('x')}
              onSelectTab={setRightTab}
              onClose={() => setShell((p) => ({ ...p, rightPanelOpen: false }))}
              onOpenRawJson={openSidePanelRaw}
              onExportHtml={handleExportHtml}
              onCopyMermaid={() => void handleCopyMermaid()}
              onPreviewDemoDiff={handlePreviewDemoDiff}
              onPinBaseline={() => {
                setBaselineDoc(doc);
                setShowDiff(false);
                notify('Baseline updated to current state');
              }}
              onUndo={handleUndo}
              onToggleModule={toggleModule}
              onToggleExtension={(id) => void handleToggleExtension(id)}
              onRetryExtension={(id) => void handleRetryExtension(id)}
              onOpenDocs={setActiveDocEntry}
              onChangeNudgeAction={setNudgeAction}
              onChangeNudgeText={setNudgeText}
              onAddNudge={handleAddNudge}
              onCopyBundle={() => void handleCopyBundle()}
              onCopyAgentRef={() => void handleCopyAgentRef()}
              onDismissNudge={(id) => setNudges((prev) => dismissNudge(prev, id, 'human:self'))}
            />
          )}
        </div>
      </div>

      <MenuDrawer
        open={menuOpen}
        enabledWorkbenches={enabledWorkbenches}
        onClose={() => setMenuOpen(false)}
        onToggleWorkbench={toggleEnabledWorkbench}
        onOpenDocs={setActiveDocEntry}
        onImportClick={() => fileInputRef.current?.click()}
        onExportHtml={handleExportHtml}
        onOpenSettings={() => setView('settings')}
        onOpenOss={() => setView('oss')}
      />

      <SearchPalette open={searchOpen} items={searchItems} onClose={() => setSearchOpen(false)} />
      <DocsPanel entry={activeDocEntry} onClose={() => setActiveDocEntry(null)} onNotify={notify} />
      <SidePanelHost onClose={() => sidePanelPort.close()} />

      {toast && <div className="haha-toast">{toast}</div>}
    </div>
  );
}
