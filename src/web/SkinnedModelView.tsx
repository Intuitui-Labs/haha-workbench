/**
 * Live Pluggable 4-Channel Visual-Skin & Animated Time View inside the React Workbench.
 * Domain-free engine: consumes ANY HahaDoc<GraphPayload> + optional LayoutDoc + ANY declarative VisualSkin (v0.1 / v0.2).
 * Built-in sources & skins are loaded purely as external example/ontology plugins.
 * Users can load custom VisualSkin JSON files at runtime (validated via validateVisualSkin() + persisted in localStorage).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import eduCohortJson from '../../examples/education-system-demo/cohort-flow.model.json' with { type: 'json' };
import eduCurriculumJson from '../../examples/education-system-demo/curriculum.model.json' with { type: 'json' };
import eduInstitutionsJson from '../../examples/education-system-demo/institutions.model.json' with { type: 'json' };
import eduSkinJson from '../../examples/education-system-demo/skin.education.json' with { type: 'json' };
import knowledgeCraftSkinJson from '../../examples/knowledge-craft-skin/skin.knowledge-craft.json' with { type: 'json' };
import wasteModelJson from '../../examples/waste-design-demo/model.json' with { type: 'json' };
import blueprintSkinJson from '../../examples/waste-design-demo/skin.blueprint.json' with { type: 'json' };
import illustratedSkinJson from '../../examples/waste-design-demo/skin.illustrated.json' with { type: 'json' };
import { initStockFlowState, stepStockFlow, type StockFlowState } from '../cartridges/stock-flow/index.js';
import {
  projectAtlasGraph,
  type AtlasGraphInput,
  type AtlasGraphScope,
} from '../core/atlasGraph.js';
import type { LayoutDoc } from '../core/envelope.js';
import {
  NUDGE_ACTION_META,
  createEmptyNudges,
  type NudgeAction,
  type NudgeItem,
  type NudgePinShape,
} from '../core/nudges.js';
import type { AnyHahaDoc, GraphPayload } from '../core/payloads.js';
import { BUILTIN_DEFS_SVG, buildSkinScene } from '../core/skinScene.js';
import { extractChangeLog, filterTimelineEvents, partitionBitemporal } from '../core/timeline.js';
import {
  EPISTEMIC_INK_STYLE,
  collectDeclaredTermIds,
  isSimulationDoc,
  resolveEpistemicMark,
  resolveText,
  validateVisualDocTerms,
  validateVisualSkin,
  type LocalizedText,
  type VisualSkin,
} from '../core/visualSkin.js';
import { exportStandaloneHtml } from '../export/htmlExport.js';
import atlasJson from './generated/atlas.json' with { type: 'json' };
import modelingJson from './generated/modelingSystems.json' with { type: 'json' };
import pipelineJson from './generated/pipeline.json' with { type: 'json' };
import skinsJson from './generated/skins.json' with { type: 'json' };
import sourcesJson from './generated/sources.json' with { type: 'json' };
import verificationJson from './generated/verificationTools.json' with { type: 'json' };
import workbenchJson from './generated/workbench.json' with { type: 'json' };
import { Button, Card, Pill } from './components/ui.js';

export type SkinSourceId = 'active' | 'waste-demo' | 'edu-inst' | 'edu-curr' | 'edu-flow' | AtlasGraphScope;

const CUSTOM_SKINS_STORAGE_KEY = 'haha.customSkins.v1';

const BUILTIN_SKINS: VisualSkin[] = [
  knowledgeCraftSkinJson as unknown as VisualSkin,
  illustratedSkinJson as unknown as VisualSkin,
  blueprintSkinJson as unknown as VisualSkin,
  eduSkinJson as unknown as VisualSkin,
];

const WASTE_DEMO_DOC = wasteModelJson as unknown as AnyHahaDoc & { payload: GraphPayload };
const EDU_INST_DOC = eduInstitutionsJson as unknown as AnyHahaDoc & { payload: GraphPayload };
const EDU_CURR_DOC = eduCurriculumJson as unknown as AnyHahaDoc & { payload: GraphPayload };
const EDU_FLOW_DOC = eduCohortJson as unknown as AnyHahaDoc & { payload: GraphPayload };
const ARENA2_IDS = Object.keys((modelingJson as unknown as { tools: Record<string, unknown> }).tools);
const ATLAS_INPUT = {
  atlas: atlasJson,
  verificationTools: verificationJson,
  modelingSystems: modelingJson,
  sources: sourcesJson,
  workbench: workbenchJson,
  pipeline: pipelineJson,
  skins: skinsJson,
} as unknown as AtlasGraphInput;

interface LensDef {
  id: string;
  label: string | LocalizedText;
}

interface SimControlDef {
  param: string;
  label: string | LocalizedText;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

function loadStoredCustomSkins(): VisualSkin[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_SKINS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s): s is VisualSkin => validateVisualSkin(s).ok);
  } catch {
    return [];
  }
}

function saveStoredCustomSkins(skins: VisualSkin[]): void {
  try {
    window.localStorage.setItem(CUSTOM_SKINS_STORAGE_KEY, JSON.stringify(skins));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

function groupByAction(items: NudgeItem[]): Array<{ action: NudgeAction; count: number; shape: NudgePinShape; glyph: string; label: string }> {
  const counts = new Map<NudgeAction, number>();
  for (const i of items) {
    if (i.status === 'dismissed') continue;
    counts.set(i.action, (counts.get(i.action) ?? 0) + 1);
  }
  return [...counts.entries()].map(([action, count]) => {
    const m = NUDGE_ACTION_META[action] ?? NUDGE_ACTION_META.comment;
    return { action, count, shape: m.shape, glyph: m.glyph, label: m.label };
  });
}

function defaultSkinForSource(src: SkinSourceId): string {
  if (src === 'waste-demo') return 'waste-illustrated';
  if (src === 'edu-inst' || src === 'edu-curr' || src === 'edu-flow') return 'education-atlas';
  return 'knowledge-craft';
}

function isAtlasScope(src: SkinSourceId): src is AtlasGraphScope {
  return (
    src === 'atlas' ||
    src === 'verification' ||
    src === 'modeling' ||
    src === 'sources' ||
    src === 'workbench' ||
    src === 'pipeline' ||
    src === 'skins' ||
    src === 'all'
  );
}

function ActionPinSvg({
  x,
  y,
  shape,
  glyph,
  label,
  count,
  paper,
  ink,
  accent,
  primary,
  onClick,
}: {
  x: number;
  y: number;
  shape: NudgePinShape;
  glyph: string;
  label: string;
  count: number;
  paper: string;
  ink: string;
  accent: string;
  primary: string;
  onClick: () => void;
}) {
  return (
    <g
      transform={`translate(${x},${y})`}
      style={{ cursor: 'pointer' }}
      onClick={(ev) => {
        ev.stopPropagation();
        onClick();
      }}
    >
      <title>{`${label} (${count})`}</title>
      {shape === 'circle' && <circle r={11} fill={paper} stroke={ink} strokeWidth={1.8} />}
      {shape === 'diamond' && <polygon points="0,-12 12,0 0,12 -12,0" fill={paper} stroke={accent} strokeWidth={1.8} />}
      {shape === 'triangle' && <polygon points="0,-12 12,9 -12,9" fill={paper} stroke={ink} strokeWidth={1.8} />}
      {shape === 'square' && <rect x={-10} y={-10} width={20} height={20} rx={2} fill={paper} stroke={ink} strokeWidth={1.8} />}
      {shape === 'rounded' && <rect x={-11} y={-10} width={22} height={20} rx={6} fill={paper} stroke={primary} strokeWidth={1.8} />}
      <text x={0} y={4} textAnchor="middle" fontSize={11.5} fontWeight={800} fill={ink}>{glyph}</text>
      {count > 1 && (
        <>
          <circle cx={10} cy={-10} r={6.5} fill={ink} />
          <text x={10} y={-7} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={paper}>{count}</text>
        </>
      )}
    </g>
  );
}

export function SkinnedModelView({
  doc: activeStageDoc,
  layout: activeStageLayout = null,
  nudges = [],
  initialSourceId = 'atlas',
  activeSkinId,
  customSkins: externalCustomSkins,
  onAddCustomSkin,
  onRemoveCustomSkin,
  onSelectSkin,
  onSelect,
  onClose,
}: {
  doc?: AnyHahaDoc;
  layout?: LayoutDoc | null;
  nudges?: NudgeItem[];
  initialSourceId?: SkinSourceId;
  activeSkinId?: string | null;
  customSkins?: VisualSkin[];
  onAddCustomSkin?: (skin: VisualSkin) => void;
  onRemoveCustomSkin?: (skinId: string) => void;
  onSelectSkin?: (skinId: string) => void;
  onSelect?: (ids: string[], type: 'node' | 'edge') => void;
  onClose: () => void;
}) {
  const stageGraphDoc =
    activeStageDoc && activeStageDoc.payload.kind === 'graph'
      ? (activeStageDoc as AnyHahaDoc & { payload: GraphPayload })
      : null;

  const [localCustomSkins, setLocalCustomSkins] = useState<VisualSkin[]>(() =>
    externalCustomSkins ? [] : loadStoredCustomSkins()
  );
  const customSkins = externalCustomSkins ?? localCustomSkins;
  const allSkins = useMemo(() => {
    const merged = [...BUILTIN_SKINS];
    for (const cs of customSkins) {
      const idx = merged.findIndex((s) => s.id === cs.id);
      if (idx >= 0) merged[idx] = cs;
      else merged.push(cs);
    }
    return merged;
  }, [customSkins]);

  const [skinUploadError, setSkinUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [sourceId, setSourceId] = useState<SkinSourceId>(() =>
    initialSourceId === 'active' && !stageGraphDoc ? 'atlas' : initialSourceId
  );
  useEffect(() => {
    setSourceId(initialSourceId === 'active' && !stageGraphDoc ? 'atlas' : initialSourceId);
  }, [initialSourceId, stageGraphDoc]);

  const [skinId, setSkinId] = useState<string>(() => activeSkinId ?? defaultSkinForSource(initialSourceId));
  useEffect(() => {
    if (!activeSkinId) setSkinId(defaultSkinForSource(sourceId));
  }, [sourceId, activeSkinId]);

  const chooseSkin = (id: string) => {
    setSkinId(id);
    onSelectSkin?.(id);
  };

  const handleLoadSkinFile = async (file: File | undefined) => {
    if (!file) return;
    setSkinUploadError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateVisualSkin(parsed);
      if (!check.ok) {
        setSkinUploadError(`Invalid VisualSkin "${file.name}": ${check.errors.join(' ')}`);
        return;
      }
      const nextSkin = parsed as VisualSkin;
      if (onAddCustomSkin) {
        onAddCustomSkin(nextSkin);
      } else {
        setLocalCustomSkins((prev) => {
          const next = [...prev.filter((s) => s.id !== nextSkin.id), nextSkin];
          saveStoredCustomSkins(next);
          return next;
        });
      }
      chooseSkin(nextSkin.id);
    } catch (err) {
      setSkinUploadError(`Failed to parse "${file.name}": ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveSkin = (id: string) => {
    if (onRemoveCustomSkin) {
      onRemoveCustomSkin(id);
    } else {
      setLocalCustomSkins((prev) => {
        const next = prev.filter((s) => s.id !== id);
        saveStoredCustomSkins(next);
        return next;
      });
    }
    if (skinId === id) chooseSkin(defaultSkinForSource(sourceId));
  };

  const skin = useMemo(
    () => allSkins.find((s) => s.id === skinId) ?? BUILTIN_SKINS[0]!,
    [allSkins, skinId]
  );

  const activeDoc = useMemo<AnyHahaDoc & { payload: GraphPayload }>(() => {
    if (sourceId === 'active' && stageGraphDoc) return stageGraphDoc;
    if (sourceId === 'waste-demo') return WASTE_DEMO_DOC;
    if (sourceId === 'edu-inst') return EDU_INST_DOC;
    if (sourceId === 'edu-curr') return EDU_CURR_DOC;
    if (sourceId === 'edu-flow') return EDU_FLOW_DOC;
    const scope: AtlasGraphScope = isAtlasScope(sourceId) ? sourceId : 'atlas';
    return projectAtlasGraph(ATLAS_INPUT, scope) as unknown as AnyHahaDoc & { payload: GraphPayload };
  }, [sourceId, stageGraphDoc]);

  const activeLayout = sourceId === 'active' ? activeStageLayout : null;
  const hasSim = useMemo(() => isSimulationDoc(activeDoc), [activeDoc]);

  const [locale, setLocale] = useState<string>(skin.defaultLocale);
  useEffect(() => {
    if (!skin.availableLocales.includes(locale)) setLocale(skin.defaultLocale);
  }, [skin, locale]);
  const [asOfValid, setAsOfValid] = useState<string>('');
  const [asOfRecorded, setAsOfRecorded] = useState<string>('');
  const [viewMode, setViewMode] = useState<'dressed' | 'plain'>('dressed');
  const lenses = useMemo(
    () => (Array.isArray(activeDoc.envelope.meta?.lenses) ? (activeDoc.envelope.meta.lenses as LensDef[]) : []),
    [activeDoc]
  );
  const [activeLens, setActiveLens] = useState<string>(lenses[0]?.id ?? 'all');
  useEffect(() => {
    setActiveLens(lenses[0]?.id ?? 'all');
  }, [lenses]);

  const simControls = useMemo(
    () => (Array.isArray(activeDoc.envelope.meta?.simControls) ? (activeDoc.envelope.meta.simControls as SimControlDef[]) : []),
    [activeDoc]
  );
  const [params, setParams] = useState<Record<string, number>>({});
  useEffect(() => {
    const init: Record<string, number> = {};
    for (const c of simControls) init[c.param] = c.defaultValue;
    setParams(init);
  }, [simControls]);

  const [playing, setPlaying] = useState(true);
  const [cursor, setCursor] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [threadFilter, setThreadFilter] = useState<'all' | 'open' | 'questions' | 'proposals'>('all');

  const nudgesByTarget = useMemo(() => {
    const m = new Map<string, NudgeItem[]>();
    for (const item of nudges) {
      const list = m.get(item.target.id) ?? [];
      list.push(item);
      m.set(item.target.id, list);
    }
    return m;
  }, [nudges]);

  useEffect(() => {
    if (!skin.availableLocales.includes(locale)) setLocale(skin.defaultLocale);
  }, [skin, locale]);

  const termCheck = useMemo(() => {
    const known = collectDeclaredTermIds(activeDoc, ARENA2_IDS);
    return validateVisualDocTerms(activeDoc, known);
  }, [activeDoc]);

  const trajectory = useMemo<StockFlowState[]>(() => {
    if (!hasSim) return [];
    const frames: StockFlowState[] = [initStockFlowState(activeDoc, params)];
    for (let i = 0; i < 40; i += 1) {
      frames.push(stepStockFlow(frames[frames.length - 1]!, 0.25, params));
    }
    return frames;
  }, [activeDoc, params, hasSim]);

  useEffect(() => {
    if (!hasSim || !playing) return;
    const id = window.setInterval(() => {
      setCursor((c) => (c < 40 ? c + 1 : 0));
    }, 650);
    return () => window.clearInterval(id);
  }, [hasSim, playing]);

  const state: { t: number; stocks: Record<string, number>; capacities: Record<string, number> } =
    trajectory[cursor] ?? trajectory[0] ?? { t: 0, stocks: {}, capacities: {} };
  const allChangeEvents = useMemo(() => extractChangeLog(activeDoc.envelope.meta), [activeDoc]);
  const changeLog = useMemo(
    () =>
      partitionBitemporal(
        filterTimelineEvents(allChangeEvents, {
          ...(asOfValid ? { asOfValid } : {}),
          ...(asOfRecorded ? { asOfRecorded } : {}),
        })
      ),
    [allChangeEvents, asOfValid, asOfRecorded]
  );
  const futureProjected = useMemo(
    () =>
      asOfValid
        ? allChangeEvents.filter((e) => e.validDate > asOfValid)
        : [],
    [allChangeEvents, asOfValid]
  );

  const scene = useMemo(
    () =>
      buildSkinScene(activeDoc, activeLayout, skin, {
        locale,
        activeLens,
        markerPrefix: 'haha',
      }),
    [activeDoc, activeLayout, skin, locale, activeLens]
  );

  const handleExportHtml = () => {
    const nudgeDoc = { ...createEmptyNudges(activeDoc.envelope.id), items: nudges };
    const html = exportStandaloneHtml(activeDoc, activeLayout, nudgeDoc, {
      skin,
      locale,
      knownTermIds: ARENA2_IDS,
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDoc.envelope.id.replace(/[:/]/g, '-')}.${skin.id}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tLoc = (v: string | LocalizedText | undefined) => resolveText(v, locale, skin.defaultLocale);
  const tUi = (k: string, fb: string) => (skin.uiStrings?.[k] ? tLoc(skin.uiStrings[k]) : fb);
  const countCfg = skin.countStyle ?? {};
  const markSz = countCfg.markSize ?? 6;
  const perRow = countCfg.perRow ?? 6;
  const maxMarks = countCfg.maxMarks ?? 12;

  const sourceButtons: Array<{ id: SkinSourceId; label: string }> = [
    ...(stageGraphDoc ? [{ id: 'active' as const, label: 'Active Doc' }] : []),
    { id: 'atlas', label: 'Core Atlas' },
    { id: 'workbench', label: 'Workbench' },
    { id: 'pipeline', label: 'Pipeline' },
    { id: 'skins', label: 'Skins' },
    { id: 'modeling', label: 'Arena #2: Modeling' },
    { id: 'verification', label: 'Arena #1: Verification' },
    { id: 'sources', label: 'Sources & Gaps' },
    { id: 'waste-demo', label: 'Waste v2 Demo' },
    { id: 'edu-inst', label: 'Edu: Institutions' },
    { id: 'edu-curr', label: 'Edu: Curriculum' },
    { id: 'edu-flow', label: 'Edu: Cohort Flow' },
  ];

  const customSkinIds = useMemo(() => new Set(customSkins.map((s) => s.id)), [customSkins]);

  return (
    <div
      className="haha-table-wrap"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        background: skin.palette.paper,
        color: skin.palette.ink,
        ['--skin-paper' as string]: skin.palette.paper,
        ['--skin-ink' as string]: skin.palette.ink,
        ['--skin-soft' as string]: skin.palette.soft,
        ['--skin-rule' as string]: skin.palette.rule,
        ['--skin-primary' as string]: skin.palette.primary,
        ['--skin-fill' as string]: skin.palette.fill,
        ['--skin-accent' as string]: skin.palette.accent,
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, color: skin.palette.ink, fontFamily: skin.fontDisplay }}>
            {tLoc(skin.title)} — {activeDoc.envelope.title}
          </h2>
          <div style={{ fontSize: 12, color: skin.palette.soft }}>
            4-channel dressing engine ({scene.nodes.length} nodes · {scene.edges.length} typed edges
            {scene.usedEdgeBends ? ' · ELK bend-points' : scene.usedLayoutDoc ? ' · ELK/pinned layout' : ' · layered DAG layout'})
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <Pill>{termCheck.ok ? `${termCheck.checkedCount}/${termCheck.checkedCount} terms grounded` : `${termCheck.unknownTerms.length} unknown`}</Pill>
          <Button onClick={handleExportHtml}>Export Offline HTML</Button>
          <Button onClick={onClose}>Back to Stage</Button>
        </div>
      </div>

      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
            <strong style={{ fontSize: 12 }}>Graph:</strong>
            {sourceButtons.map((b) => (
              <Button key={b.id} active={sourceId === b.id} onClick={() => setSourceId(b.id)}>
                {b.label}
              </Button>
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <strong style={{ fontSize: 12 }}>Skin:</strong>
            {allSkins.map((s) => (
              <span key={s.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                <Button active={skin.id === s.id} onClick={() => chooseSkin(s.id)}>
                  {s.id}
                </Button>
                {customSkinIds.has(s.id) && (
                  <button
                    type="button"
                    aria-label={`Remove custom skin ${s.id}`}
                    title={`Remove ${s.id}`}
                    onClick={() => handleRemoveSkin(s.id)}
                    style={{
                      border: `1px solid ${skin.palette.rule}`,
                      background: 'transparent',
                      color: skin.palette.soft,
                      borderRadius: 4,
                      cursor: 'pointer',
                      fontSize: 11,
                      padding: '2px 5px',
                    }}
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={(e) => {
                void handleLoadSkinFile(e.target.files?.[0]);
              }}
            />
            <Button onClick={() => fileInputRef.current?.click()}>Load Skin (.json)</Button>
            <span style={{ opacity: 0.4 }}>|</span>
            <Button active={viewMode === 'dressed'} onClick={() => setViewMode('dressed')}>{tUi('dressed', 'Dressed')}</Button>
            <Button active={viewMode === 'plain'} onClick={() => setViewMode('plain')}>{tUi('plain', 'Plain IR')}</Button>
            {skin.availableLocales.length > 1 && (
              <>
                <span style={{ opacity: 0.4 }}>|</span>
                {skin.availableLocales.map((l) => (
                  <Button key={l} active={locale === l} onClick={() => setLocale(l)}>{l.toUpperCase()}</Button>
                ))}
              </>
            )}
          </div>
        </div>
        {skinUploadError && (
          <div style={{ marginTop: 8, padding: '6px 10px', borderRadius: 6, background: '#fef3c7', color: '#92400e', fontSize: 12, border: '1px solid #d97706' }}>
            {skinUploadError}
          </div>
        )}
      </Card>

      {(lenses.length > 0 || hasSim) && (
        <Card>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
            {hasSim && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                <Button variant="primary" onClick={() => setPlaying((p) => !p)}>{playing ? tUi('pause', 'Pause') : tUi('play', 'Play')}</Button>
                <Button onClick={() => { setPlaying(false); setCursor((c) => Math.min(40, c + 1)); }}>{tUi('step', 'Step')}</Button>
                <Button onClick={() => setCursor(0)}>{tUi('reset', 'Reset')}</Button>
                <Pill>{`t = ${state.t.toFixed(2)}`}</Pill>
                <input type="range" min={0} max={40} value={cursor} onChange={(e) => { setPlaying(false); setCursor(Number(e.target.value)); }} aria-label="Simulation timeline" />
              </div>
            )}
            {hasSim && simControls.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                {simControls.map((c) => (
                  <label key={c.param} style={{ fontSize: 11, display: 'flex', flexDirection: 'column', minWidth: 120 }}>
                    <span>{tLoc(c.label)} ({params[c.param] ?? c.defaultValue})</span>
                    <input
                      type="range"
                      min={c.min}
                      max={c.max}
                      step={c.step}
                      value={params[c.param] ?? c.defaultValue}
                      onChange={(e) => setParams((prev) => ({ ...prev, [c.param]: Number(e.target.value) }))}
                    />
                  </label>
                ))}
              </div>
            )}
            {lenses.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
                <strong style={{ fontSize: 12 }}>Lens:</strong>
                {lenses.map((l) => (
                  <Button key={l.id} active={activeLens === l.id} onClick={() => setActiveLens(l.id)}>
                    {tLoc(l.label)}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </Card>
      )}

      {popoverOpen && selectedId && (nudgesByTarget.get(selectedId)?.length ?? 0) > 0 && (() => {
        const items = nudgesByTarget.get(selectedId) ?? [];
        const filtered = items.filter((i) => {
          if (threadFilter === 'open') return i.status === 'open';
          if (threadFilter === 'questions') return i.action === 'question';
          if (threadFilter === 'proposals') return i.action === 'edit_proposal' || i.action === 'move_nudge';
          return true;
        });
        return (
          <Card>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <div>
                <strong>@{selectedId}</strong> <span style={{ fontSize: 11, color: skin.palette.soft }}>({items.length} annotation{items.length === 1 ? '' : 's'})</span>
              </div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {(['all', 'open', 'questions', 'proposals'] as const).map((f) => (
                  <Button key={f} active={threadFilter === f} onClick={() => setThreadFilter(f)}>{f}</Button>
                ))}
                <Button onClick={() => setPopoverOpen(false)}>Close</Button>
              </div>
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              {filtered.map((item) => {
                const m = NUDGE_ACTION_META[item.action] ?? NUDGE_ACTION_META.comment;
                return (
                  <div key={item.id} style={{ padding: 8, border: `1px solid ${skin.palette.rule}`, borderRadius: 8, fontSize: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: skin.palette.soft, fontSize: 11 }}>
                      <span><strong>{m.glyph} {m.label}</strong> · {item.author} · {item.createdAt.slice(0, 19).replace('T', ' ')}</span>
                      <span>{item.status}{item.receipt ? ` · receipt:${item.receipt.patchId}` : ''}</span>
                    </div>
                    <div style={{ marginTop: 4 }}>{item.text}</div>
                  </div>
                );
              })}
              {filtered.length === 0 && <div style={{ fontSize: 12, color: skin.palette.soft }}>No annotations match this filter.</div>}
            </div>
          </Card>
        );
      })()}

      <div
        style={{
          border: `1.5px solid ${skin.palette.rule}`,
          borderRadius: 14,
          padding: 14,
          background: skin.layoutHints?.paperPattern ?? 'rgba(255,255,255,0.48)',
          overflow: 'auto',
        }}
      >
        {viewMode === 'plain' ? (
          <div style={{ display: 'grid', gap: 6 }}>
            {activeDoc.payload.nodes.map((n) => (
              <div
                key={n.id}
                onClick={() => {
                  setSelectedId(n.id);
                  setPopoverOpen((nudgesByTarget.get(n.id)?.length ?? 0) > 0);
                  onSelect?.([n.id], 'node');
                }}
                style={{ padding: 8, border: `1px solid ${skin.palette.rule}`, borderRadius: 8, cursor: 'pointer', background: skin.palette.paper }}
              >
                <strong>{tLoc((n.meta?.i18n as { label?: LocalizedText } | undefined)?.label) || n.label}</strong>{' '}
                <Pill>{n.kind || n.archetype}{hasSim ? ` · ${Math.round(state.stocks[n.id] ?? 0)}` : ` · ${resolveEpistemicMark(n)}`}</Pill>
                <div style={{ fontSize: 11, color: skin.palette.soft }}>{n.id} — {tLoc((n.meta?.i18n as { subtitle?: LocalizedText } | undefined)?.subtitle) || n.subtitle}</div>
              </div>
            ))}
          </div>
        ) : (
          <svg
            viewBox={`${scene.vbX} ${scene.vbY} ${scene.vbW} ${scene.vbH}`}
            style={{ width: '100%', height: 'auto', display: 'block', maxHeight: 760 }}
          >
            <defs dangerouslySetInnerHTML={{ __html: `${BUILTIN_DEFS_SVG}${skin.defsSvg ?? ''}` }} />

            {scene.edges.map((e) => {
              const edgePins = groupByAction(nudgesByTarget.get(e.id) ?? []);
              return (
                <g
                  key={e.id}
                  onClick={() => {
                    setSelectedId(e.id);
                    setPopoverOpen(edgePins.length > 0);
                    onSelect?.([e.id], 'edge');
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  {e.double && (
                    <path d={e.pathD} fill="none" stroke={e.stroke} strokeWidth={e.strokeWidth + 3.6} strokeOpacity={0.22} strokeLinecap="round" />
                  )}
                  <path
                    d={e.pathD}
                    fill="none"
                    stroke={e.stroke}
                    strokeWidth={e.strokeWidth}
                    strokeDasharray={e.dash}
                    strokeLinecap="round"
                    markerEnd={e.markerEnd}
                  />
                  {e.label && (
                    <text
                      x={e.lx}
                      y={e.ly - 5}
                      textAnchor="middle"
                      fontSize={10}
                      fontWeight={600}
                      fill={skin.palette.ink}
                      style={{ paintOrder: 'stroke', stroke: skin.palette.paper, strokeWidth: 3.5, strokeLinejoin: 'round' }}
                    >
                      {e.label}
                    </text>
                  )}
                  {edgePins.map((pin, idx) => (
                    <ActionPinSvg
                      key={pin.action}
                      x={e.lx + 26 + idx * 26}
                      y={e.ly - 10}
                      shape={pin.shape}
                      glyph={pin.glyph}
                      label={pin.label}
                      count={pin.count}
                      paper={skin.palette.paper}
                      ink={skin.palette.ink}
                      accent={skin.palette.accent}
                      primary={skin.palette.primary}
                      onClick={() => {
                        setSelectedId(e.id);
                        setPopoverOpen(true);
                        onSelect?.([e.id], 'edge');
                      }}
                    />
                  ))}
                </g>
              );
            })}

            {scene.nodes.map((n) => {
              const cx = n.w / 2;
              const nodePins = groupByAction(nudgesByTarget.get(n.id) ?? []);
              const st = EPISTEMIC_INK_STYLE[n.epistemicMark];

              if (n.iconSvg) {
                const subY = 76 + n.labelLines.length * 13.5 + 1;
                const drawn = Math.min(n.count, maxMarks);
                const rowWidth = Math.min(drawn, perRow) * (markSz + 2.5);
                const baseX = cx - rowWidth / 2;
                const baseY = subY + 8;
                const lvl = state.stocks[n.id] ?? 0;
                const cap = state.capacities[n.id] ?? 100;
                const fillW = Math.round(Math.max(0.03, Math.min(1, lvl / cap)) * 124);
                const by = Math.max(subY + (n.count > 0 ? 18 : 6), n.h - 14);

                return (
                  <g
                    key={n.id}
                    transform={`translate(${n.x},${n.y})`}
                    opacity={n.opacity}
                    onClick={() => {
                      setSelectedId(n.id);
                      setPopoverOpen(nodePins.length > 0);
                      onSelect?.([n.id], 'node');
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    {selectedId === n.id && (
                      <rect x={-6} y={-6} width={n.w + 12} height={n.h + 12} rx={16} fill="none" stroke={skin.palette.accent} strokeWidth={2.5} strokeDasharray="6 4" />
                    )}
                    {n.frame === 'cardless' || n.frame === 'medallion' ? (
                      <>
                        <circle cx={cx} cy={36} r={29} fill={skin.palette.paper} stroke={n.color} strokeWidth={n.strokeWidth} strokeDasharray={n.strokeDash} />
                        <circle cx={cx} cy={36} r={25} fill={n.fill} fillOpacity={n.fillOpacity} />
                      </>
                    ) : n.frame === 'flag' ? (
                      <>
                        <rect x={cx - 32} y={9} width={64} height={52} rx={10} fill={skin.palette.paper} stroke={n.color} strokeWidth={n.strokeWidth} strokeDasharray={n.strokeDash} />
                        <rect x={cx - 28} y={13} width={56} height={44} rx={7} fill={n.fill} fillOpacity={n.fillOpacity} />
                      </>
                    ) : (
                      <>
                        <rect x={8} y={6} width={n.w - 16} height={n.h - 12} rx={12} fill={skin.palette.paper} stroke={n.color} strokeWidth={n.strokeWidth} strokeDasharray={n.strokeDash} />
                        <rect x={12} y={10} width={n.w - 24} height={n.h - 20} rx={9} fill={n.fill} fillOpacity={n.fillOpacity} />
                      </>
                    )}
                    <g transform={n.rotateDeg ? `rotate(${n.rotateDeg} ${cx} 36)` : undefined}>
                      <svg
                        x={cx - 22}
                        y={14}
                        width={44}
                        height={44}
                        viewBox={n.iconViewBox}
                        style={{ color: n.color }}
                        dangerouslySetInnerHTML={{ __html: n.iconSvg }}
                      />
                    </g>
                    {n.postureSvg && (
                      <svg
                        x={cx + 12}
                        y={4}
                        width={26}
                        height={26}
                        viewBox="0 0 28 28"
                        dangerouslySetInnerHTML={{ __html: n.postureSvg }}
                      />
                    )}
                    {n.labelLines.map((line, li) => (
                      <text
                        key={li}
                        x={cx}
                        y={76 + li * 13.5}
                        textAnchor="middle"
                        fontSize={11.5}
                        fontWeight={800}
                        fill={skin.palette.ink}
                        style={{ fontFamily: skin.fontDisplay, paintOrder: 'stroke', stroke: skin.palette.paper, strokeWidth: 3, strokeLinejoin: 'round' }}
                      >
                        {line}
                      </text>
                    ))}
                    {n.subtitle && (
                      <text
                        x={cx}
                        y={subY}
                        textAnchor="middle"
                        fontSize={9.2}
                        fill={skin.palette.soft}
                        style={{ paintOrder: 'stroke', stroke: skin.palette.paper, strokeWidth: 2.5 }}
                      >
                        {n.subtitle}
                      </text>
                    )}
                    {drawn > 0 && (
                      <>
                        {Array.from({ length: drawn }).map((_, di) => {
                          const rr = Math.floor(di / perRow);
                          const cc = di % perRow;
                          return (
                            <rect
                              key={di}
                              x={baseX + cc * (markSz + 2.5)}
                              y={baseY + rr * (markSz + 2.5)}
                              width={markSz}
                              height={markSz}
                              rx={1.5}
                              fill={n.color}
                              fillOpacity={0.78}
                            />
                          );
                        })}
                        <text x={baseX + rowWidth + 4} y={baseY + markSz} fontSize={8.5} fill={skin.palette.soft}>
                          {`${n.count}${n.count > maxMarks ? `+${n.count - maxMarks}` : ''}${n.countUnit ? ` ${n.countUnit}` : ''}`}
                        </text>
                      </>
                    )}
                    {scene.hasSim && (
                      <>
                        <rect x={cx - 62} y={by} width={124} height={5} rx={2.5} fill={skin.palette.rule} fillOpacity={0.5} />
                        <rect x={cx - 62} y={by} width={fillW} height={5} rx={2.5} fill={n.color} fillOpacity={Math.max(0.4, st.fillOpacity)} />
                        <text x={cx} y={by + 13} textAnchor="middle" fontSize={8.5} fill={skin.palette.soft}>
                          {`${Math.round(lvl)}/${cap} · ${n.epistemicMark}`}
                        </text>
                      </>
                    )}
                    {nodePins.map((pin, idx) => (
                      <ActionPinSvg
                        key={pin.action}
                        x={n.w - 14 - idx * 24}
                        y={14}
                        shape={pin.shape}
                        glyph={pin.glyph}
                        label={pin.label}
                        count={pin.count}
                        paper={skin.palette.paper}
                        ink={skin.palette.ink}
                        accent={skin.palette.accent}
                        primary={skin.palette.primary}
                        onClick={() => {
                          setSelectedId(n.id);
                          setPopoverOpen(true);
                          onSelect?.([n.id], 'node');
                        }}
                      />
                    ))}
                  </g>
                );
              }

              const lvl = state.stocks[n.id] ?? 0;
              const cap = state.capacities[n.id] ?? 100;
              const fillW = Math.round(Math.max(0.03, Math.min(1, lvl / cap)) * 136);
              return (
                <g
                  key={n.id}
                  transform={`translate(${n.x},${n.y})`}
                  onClick={() => {
                    setSelectedId(n.id);
                    setPopoverOpen(nodePins.length > 0);
                    onSelect?.([n.id], 'node');
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  {selectedId === n.id && (
                    <rect x={-6} y={-6} width={n.w + 12} height={n.h + 12} rx={14} fill="none" stroke={skin.palette.accent} strokeWidth={2.5} strokeDasharray="6 4" />
                  )}
                  <svg width={n.w} height={Math.min(n.h, 96)} viewBox="0 0 180 90" dangerouslySetInnerHTML={{ __html: n.legacyGlyphSvg ?? '' }} />
                  {scene.hasSim && (
                    <>
                      <rect x={22} y={72} width={136} height={6} rx={3} fill={skin.palette.rule} fillOpacity={0.45} />
                      <rect x={22} y={72} width={fillW} height={6} rx={3} fill={skin.palette.primary} />
                    </>
                  )}
                  <text x={cx} y={42} textAnchor="middle" fontSize={12} fontWeight={800} fill={skin.palette.ink} style={{ fontFamily: skin.fontDisplay }}>
                    {n.labelLines[0] ?? ''}
                  </text>
                  <text x={cx} y={59} textAnchor="middle" fontSize={9.5} fill={skin.palette.soft}>
                    {scene.hasSim ? `${Math.round(lvl)} / ${cap} · ${n.epistemicMark}` : n.epistemicMark}
                  </text>
                  <text x={cx} y={96} textAnchor="middle" fontSize={9.5} fill={skin.palette.soft}>
                    {n.subtitle}
                  </text>
                  {nodePins.map((pin, idx) => (
                    <ActionPinSvg
                      key={pin.action}
                      x={n.w - 14 - idx * 24}
                      y={14}
                      shape={pin.shape}
                      glyph={pin.glyph}
                      label={pin.label}
                      count={pin.count}
                      paper={skin.palette.paper}
                      ink={skin.palette.ink}
                      accent={skin.palette.accent}
                      primary={skin.palette.primary}
                      onClick={() => {
                        setSelectedId(n.id);
                        setPopoverOpen(true);
                        onSelect?.([n.id], 'node');
                      }}
                    />
                  ))}
                </g>
              );
            })}
          </svg>
        )}
      </div>

      {(skin.marks || skin.postures || skin.edgeStyles) && (
        <Card>
          <div style={{ display: 'grid', gap: 8, fontSize: 11.5, color: skin.palette.soft }}>
            {skin.marks && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', alignItems: 'center' }}>
                <strong style={{ color: skin.palette.ink }}>Marks:</strong>
                {Object.entries(skin.marks).map(([k, ms]) => (
                  <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <svg width={18} height={18} viewBox={ms.viewBox ?? '0 0 64 64'} dangerouslySetInnerHTML={{ __html: ms.svgBody }} />
                    {tLoc(ms.legendLabel)}
                  </span>
                ))}
              </div>
            )}
            {skin.postures && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', alignItems: 'center' }}>
                <strong style={{ color: skin.palette.ink }}>Postures:</strong>
                {Object.entries(skin.postures).map(([k, ps]) => (
                  <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <svg width={18} height={18} viewBox="0 0 28 28" dangerouslySetInnerHTML={{ __html: ps.svgBody }} />
                    {tLoc(ps.legendLabel)}
                  </span>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', alignItems: 'center' }}>
              <strong style={{ color: skin.palette.ink }}>{tUi('legend', 'Ink (Confidence)')}:</strong>
              {(['measured', 'reported', 'estimated', 'modelled', 'gap'] as const).map((k) => {
                const st = EPISTEMIC_INK_STYLE[k];
                const ov = skin.inkPatterns?.[k];
                const useHatch = ov?.fill?.includes('skin-hatch');
                return (
                  <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <svg width={24} height={13} viewBox="0 0 24 13">
                      {useHatch && (
                        <defs>
                          <pattern id={`lg-h-${k}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(42)">
                            <line x1="0" y1="0" x2="0" y2="6" stroke={skin.palette.ink} strokeOpacity={0.3} strokeWidth={1.4} />
                          </pattern>
                        </defs>
                      )}
                      <rect
                        x={1.5}
                        y={1.5}
                        width={21}
                        height={10}
                        rx={3}
                        fill={useHatch ? `url(#lg-h-${k})` : k === 'gap' ? 'none' : skin.palette.primary}
                        fillOpacity={useHatch ? 1 : st.fillOpacity}
                        stroke={skin.palette.ink}
                        strokeWidth={1.4}
                        strokeDasharray={ov?.strokeDasharray ?? (st.dash === 'none' ? undefined : st.dash)}
                      />
                    </svg>
                    {tLoc(skin.epistemicLabels[k]) || st.defaultLabel}
                  </span>
                );
              })}
            </div>
          </div>
        </Card>
      )}

      <Card>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, fontSize: 12 }}>
          {allChangeEvents.length > 0 && (
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <strong>{tUi('timeline', 'World Changed vs. Corrections')}</strong>
                <Pill tone={futureProjected.length > 0 ? 'warning' : 'neutral'}>
                  {asOfValid ? `asOf ${asOfValid}` : 'All dates'}
                </Pill>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span>valid ≤</span>
                  <input
                    type="date"
                    value={asOfValid}
                    onChange={(e) => setAsOfValid(e.target.value)}
                    aria-label="Filter valid time as of"
                    style={{ fontSize: 11, padding: '2px 4px', borderRadius: 4, border: `1px solid ${skin.palette.rule}` }}
                  />
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span>recorded ≤</span>
                  <input
                    type="date"
                    value={asOfRecorded}
                    onChange={(e) => setAsOfRecorded(e.target.value)}
                    aria-label="Filter recorded time as of"
                    style={{ fontSize: 11, padding: '2px 4px', borderRadius: 4, border: `1px solid ${skin.palette.rule}` }}
                  />
                </label>
                {(asOfValid || asOfRecorded) && (
                  <Button
                    onClick={() => {
                      setAsOfValid('');
                      setAsOfRecorded('');
                    }}
                  >
                    Reset
                  </Button>
                )}
              </div>
              {changeLog.worldChanged.map((c) => (
                <div key={c.id} style={{ marginTop: 4 }}>
                  <strong>world_changed:</strong> {c.validDate} — {tLoc(c.summary)}
                </div>
              ))}
              {changeLog.corrections.map((c) => (
                <div key={c.id} style={{ marginTop: 4, color: skin.palette.accent }}>
                  <strong>correction:</strong> {c.validDate} (rec {c.recordedDate}) — {tLoc(c.summary)}
                </div>
              ))}
              {futureProjected.length > 0 && (
                <div style={{ marginTop: 6, padding: '4px 8px', borderRadius: 4, border: `1px dashed ${skin.palette.rule}`, color: skin.palette.soft }}>
                  <strong>forward (uncrystallized / modelled):</strong> {futureProjected.length} event(s) after {asOfValid} ({futureProjected.map((f) => f.validDate).join(', ')}).
                </div>
              )}
              {changeLog.worldChanged.length === 0 && changeLog.corrections.length === 0 && (
                <div style={{ marginTop: 4, color: skin.palette.soft }}>No recorded events at this bitemporal slice.</div>
              )}
            </div>
          )}
          <div>
            <strong>{tUi('limits', 'Where this metaphor stops')}</strong>
            <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
              {skin.metaphorNonClaims.map((m, i) => (
                <li key={i}>{tLoc(m)}</li>
              ))}
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}
