/**
 * Live Pluggable 4-Channel Visual-Skin & Animated Time View inside the React Workbench.
 * Domain-free engine: consumes ANY HahaDoc<GraphPayload> + optional LayoutDoc + ANY declarative VisualSkin (v0.1 / v0.2).
 * Built-in sources & skins are loaded purely as external example/ontology plugins.
 */
import { useEffect, useMemo, useState } from 'react';
import knowledgeCraftSkinJson from '../../examples/knowledge-craft-skin/skin.knowledge-craft.json' with { type: 'json' };
import wasteModelJson from '../../examples/waste-design-demo/model.json' with { type: 'json' };
import blueprintSkinJson from '../../examples/waste-design-demo/skin.blueprint.json' with { type: 'json' };
import illustratedSkinJson from '../../examples/waste-design-demo/skin.illustrated.json' with { type: 'json' };
import { initStockFlowState, stepStockFlow, type StockFlowState } from '../cartridges/stock-flow/index.js';
import {
  computeGraphGeometry,
  projectAtlasGraph,
  type AtlasGraphInput,
  type AtlasGraphScope,
  type ComputedNodeBox,
} from '../core/atlasGraph.js';
import type { LayoutDoc } from '../core/envelope.js';
import {
  NUDGE_ACTION_META,
  createEmptyNudges,
  type NudgeAction,
  type NudgeItem,
  type NudgePinShape,
} from '../core/nudges.js';
import type { AnyHahaDoc, GraphNode, GraphPayload } from '../core/payloads.js';
import { extractChangeLog, partitionBitemporal } from '../core/timeline.js';
import {
  EPISTEMIC_INK_STYLE,
  collectDeclaredTermIds,
  isSimulationDoc,
  resolveEdgeStyle,
  resolveEpistemicMark,
  resolveMarkSpec,
  resolvePostureSpec,
  resolveText,
  validateVisualDocTerms,
  type EdgeMarkerKind,
  type EpistemicMark,
  type LocalizedText,
  type VisualSkin,
} from '../core/visualSkin.js';
import { exportStandaloneHtml } from '../export/htmlExport.js';
import atlasJson from './generated/atlas.json' with { type: 'json' };
import modelingJson from './generated/modelingSystems.json' with { type: 'json' };
import sourcesJson from './generated/sources.json' with { type: 'json' };
import verificationJson from './generated/verificationTools.json' with { type: 'json' };
import { Button, Card, Pill } from './components/ui.js';

export type SkinSourceId = 'active' | 'waste-demo' | AtlasGraphScope;

const BUILTIN_SKINS: VisualSkin[] = [
  knowledgeCraftSkinJson as unknown as VisualSkin,
  illustratedSkinJson as unknown as VisualSkin,
  blueprintSkinJson as unknown as VisualSkin,
];

const WASTE_DEMO_DOC = wasteModelJson as unknown as AnyHahaDoc & { payload: GraphPayload };
const ARENA2_IDS = Object.keys((modelingJson as unknown as { tools: Record<string, unknown> }).tools);
const ATLAS_INPUT = {
  atlas: atlasJson,
  verificationTools: verificationJson,
  modelingSystems: modelingJson,
  sources: sourcesJson,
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

function anchorOnBox(box: ComputedNodeBox, tx: number, ty: number): { x: number; y: number } {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const dx = tx - cx;
  const dy = ty - cy;
  if (dx === 0 && dy === 0) return { x: cx, y: cy };
  const rx = box.w / 2 + 4;
  const ry = box.h / 2 + 4;
  const scale = 1 / Math.max(Math.abs(dx) / rx, Math.abs(dy) / ry);
  return { x: cx + dx * scale, y: cy + dy * scale };
}

function markerUrlFor(kind?: EdgeMarkerKind): string | undefined {
  if (!kind || kind === 'none') return undefined;
  switch (kind) {
    case 'open':
      return 'url(#sk-open)';
    case 'diamond':
      return 'url(#sk-diamond)';
    case 'dot':
      return 'url(#sk-dot)';
    case 'flag':
      return 'url(#sk-flag)';
    default:
      return 'url(#sk-arrow)';
  }
}

function wrapLines(text: string, maxLen: number): string[] {
  const s = text.trim();
  if (!s) return [];
  const words = s.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w;
    if (cand.length > maxLen && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = cand;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 2).map((l, idx) =>
    idx === 1 && lines.length > 2 ? `${l.slice(0, Math.max(0, maxLen - 1))}…` : l
  );
}

function truncateText(text: string, maxLen: number): string {
  const s = text.trim();
  if (s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen);
  const lastSp = cut.lastIndexOf(' ');
  return `${(lastSp > Math.floor(maxLen * 0.55) ? cut.slice(0, lastSp) : cut).replace(/[.,;:—-]+$/, '')}…`;
}

function defaultSkinForSource(src: SkinSourceId): string {
  if (src === 'waste-demo') return 'waste-illustrated';
  return 'knowledge-craft';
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
  onSelectSkin,
  onSelect,
  onClose,
}: {
  doc?: AnyHahaDoc;
  layout?: LayoutDoc | null;
  nudges?: NudgeItem[];
  initialSourceId?: SkinSourceId;
  activeSkinId?: string | null;
  onSelectSkin?: (skinId: string) => void;
  onSelect?: (ids: string[], type: 'node' | 'edge') => void;
  onClose: () => void;
}) {
  const stageGraphDoc =
    activeStageDoc && activeStageDoc.payload.kind === 'graph'
      ? (activeStageDoc as AnyHahaDoc & { payload: GraphPayload })
      : null;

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

  const skin = useMemo(
    () => BUILTIN_SKINS.find((s) => s.id === skinId) ?? BUILTIN_SKINS[0]!,
    [skinId]
  );

  const activeDoc = useMemo<AnyHahaDoc & { payload: GraphPayload }>(() => {
    if (sourceId === 'active' && stageGraphDoc) return stageGraphDoc;
    if (sourceId === 'waste-demo') return WASTE_DEMO_DOC;
    const scope: AtlasGraphScope =
      sourceId === 'atlas' || sourceId === 'verification' || sourceId === 'modeling' || sourceId === 'sources' || sourceId === 'all'
        ? sourceId
        : 'atlas';
    return projectAtlasGraph(ATLAS_INPUT, scope) as unknown as AnyHahaDoc & { payload: GraphPayload };
  }, [sourceId, stageGraphDoc]);

  const activeLayout = sourceId === 'active' ? activeStageLayout : null;
  const hasSim = useMemo(() => isSimulationDoc(activeDoc), [activeDoc]);

  const [locale, setLocale] = useState<string>(skin.defaultLocale);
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
  const changeLog = useMemo(() => partitionBitemporal(extractChangeLog(activeDoc.envelope.meta)), [activeDoc]);

  const geom = useMemo(
    () =>
      computeGraphGeometry(activeDoc.payload, activeLayout, {
        direction:
          skin.layoutMode === 'flow-lr' || activeDoc.payload.arrangement === 'dag-lr'
            ? 'LR'
            : 'TB',
        nodeWidth: skin.layoutHints?.nodeWidth ?? 196,
        nodeHeight: skin.layoutHints?.nodeHeight ?? 132,
        rankGap: skin.layoutHints?.rankGap ?? 86,
        nodeGap: skin.layoutHints?.nodeGap ?? 36,
      }),
    [activeDoc, activeLayout, skin.layoutMode, skin.layoutHints]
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
  const isCardlessSkin = Boolean(skin.layoutHints?.cardless);
  const countCfg = skin.countStyle ?? {};
  const markSz = countCfg.markSize ?? 6;
  const perRow = countCfg.perRow ?? 6;
  const maxMarks = countCfg.maxMarks ?? 12;

  const sourceButtons: Array<{ id: SkinSourceId; label: string }> = [
    ...(stageGraphDoc ? [{ id: 'active' as const, label: 'Active Doc' }] : []),
    { id: 'atlas', label: 'Core Atlas' },
    { id: 'modeling', label: 'Arena #2: Modeling' },
    { id: 'verification', label: 'Arena #1: Verification' },
    { id: 'sources', label: 'Sources & Gaps' },
    { id: 'waste-demo', label: 'Waste v2 Demo' },
  ];

  const pairIdx = new Map<string, number>();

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
            4-channel dressing engine ({activeDoc.payload.nodes.length} nodes · {activeDoc.payload.edges.length} typed edges
            {geom.usedLayoutDoc ? ' · ELK/pinned layout' : ' · layered DAG layout'})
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
            {BUILTIN_SKINS.map((s) => (
              <Button key={s.id} active={skin.id === s.id} onClick={() => chooseSkin(s.id)}>
                {s.id}
              </Button>
            ))}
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
          <svg viewBox={`0 0 ${geom.vw} ${geom.vh}`} style={{ width: '100%', height: 'auto', display: 'block', maxHeight: 760 }}>
            <defs>
              <pattern id="skin-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(42)">
                <line x1="0" y1="0" x2="0" y2="8" stroke={skin.palette.ink} strokeOpacity={0.22} strokeWidth={1.6} />
              </pattern>
              <pattern id="skin-dots" width="7" height="7" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="0.9" fill={skin.palette.ink} fillOpacity={0.2} />
              </pattern>
              <marker id="sk-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
                <path d="M1 1.5L9 5L1 8.5Z" fill="context-stroke" />
              </marker>
              <marker id="sk-open" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M1.5 1.5L8.5 5L1.5 8.5" fill="none" stroke="context-stroke" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </marker>
              <marker id="sk-diamond" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse">
                <polygon points="1,6 6,1.5 11,6 6,10.5" fill={skin.palette.paper} stroke="context-stroke" strokeWidth="1.5" />
              </marker>
              <marker id="sk-dot" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                <circle cx="5" cy="5" r="3.4" fill="context-stroke" />
              </marker>
              <marker id="sk-flag" viewBox="0 0 14 14" refX="10" refY="7" markerWidth="8" markerHeight="8" orient="auto">
                <line x1="3" y1="2" x2="3" y2="12" stroke="context-stroke" strokeWidth="1.5" />
                <path d="M3 2.5L11 5L3 7.5Z" fill={skin.palette.accent} />
              </marker>
              {skin.defsSvg && <g dangerouslySetInnerHTML={{ __html: skin.defsSvg }} />}
            </defs>

            {activeDoc.payload.edges.map((e) => {
              const a = geom.pos[e.from];
              const b = geom.pos[e.to];
              if (!a || !b) return null;
              const es = resolveEdgeStyle(skin, e);
              const byLens = (e.meta?.byLens as Record<string, { display?: string; epistemicMark?: EpistemicMark }> | undefined)?.[activeLens];
              const mk = byLens?.epistemicMark ?? resolveEpistemicMark(e);
              const st = EPISTEMIC_INK_STYLE[mk];
              const inkOv = skin.inkPatterns?.[mk];
              const isSig = Boolean(e.meta?.isSignal);
              const acx = a.x + a.w / 2;
              const acy = a.y + a.h / 2;
              const bcx = b.x + b.w / 2;
              const bcy = b.y + b.h / 2;
              const isLR = skin.layoutMode === 'flow-lr' || activeDoc.payload.arrangement === 'dag-lr';
              const key = [e.from, e.to].sort().join('|');
              const mult = pairIdx.get(key) ?? 0;
              pairIdx.set(key, mult + 1);
              const isBack = isLR ? bcx < acx - 10 : bcy < acy - 10;
              const span = isLR ? Math.abs(bcx - acx) : Math.abs(bcy - acy);
              const isSkip = !isBack && span > (isLR ? 420 : 320);

              let pathD = '';
              let lx = 0;
              let ly = 0;
              if (!isLR && (isBack || isSkip)) {
                const useRight = isBack ? mult % 2 === 1 : true;
                const sx = useRight ? a.x + a.w + 4 : a.x - 4;
                const ex = useRight ? b.x + b.w + 4 : b.x - 4;
                const laneX = useRight ? geom.vw - 16 : 16;
                pathD = `M${sx.toFixed(1)} ${acy.toFixed(1)} C${laneX.toFixed(1)} ${acy.toFixed(1)} ${laneX.toFixed(1)} ${bcy.toFixed(1)} ${ex.toFixed(1)} ${bcy.toFixed(1)}`;
                lx = laneX + (useRight ? -10 : 10);
                ly = (acy + bcy) / 2;
              } else {
                const p1 = anchorOnBox(a, bcx, bcy);
                const p2 = anchorOnBox(b, acx, acy);
                const canon = e.from < e.to ? 1 : -1;
                const cdx = (p2.x - p1.x) * canon;
                const cdy = (p2.y - p1.y) * canon;
                const dist = Math.hypot(cdx, cdy) || 1;
                const nx = -cdy / dist;
                const ny = cdx / dist;
                const bow = isBack
                  ? Math.min(110, dist * 0.25 + 42) * (mult % 2 === 0 ? 1 : -1)
                  : mult === 0 && !isLR
                    ? 0
                    : (18 + mult * 18) * (mult % 2 === 0 ? canon : -canon);
                const cx = (p1.x + p2.x) / 2 + nx * bow;
                const cy = (p1.y + p2.y) / 2 + ny * bow;
                pathD = `M${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
                lx = (p1.x + 2 * cx + p2.x) / 4;
                ly = (p1.y + 2 * cy + p2.y) / 4;
              }
              const stroke = es?.stroke ?? (isSig ? skin.palette.accent : inkOv?.stroke ?? (mk === 'gap' ? skin.palette.soft : skin.palette.primary));
              const sw = es?.strokeWidth ?? inkOv?.strokeWidth ?? st.width;
              const dashVal = es?.dash ?? inkOv?.strokeDasharray ?? (st.dash === 'none' ? undefined : st.dash);
              const lbl = byLens?.display ?? (tLoc((e.meta?.i18n as { label?: LocalizedText } | undefined)?.label) || e.label || '');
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
                  {es?.double && (
                    <path d={pathD} fill="none" stroke={stroke} strokeWidth={sw + 3.6} strokeOpacity={0.22} strokeLinecap="round" />
                  )}
                  <path
                    d={pathD}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={sw}
                    strokeDasharray={dashVal}
                    strokeLinecap="round"
                    markerEnd={e.directed === false ? undefined : markerUrlFor(es?.markerEnd ?? (isSig ? 'flag' : 'arrow'))}
                  />
                  {lbl && (
                    <text
                      x={lx}
                      y={ly - 5}
                      textAnchor="middle"
                      fontSize={10}
                      fontWeight={600}
                      fill={skin.palette.ink}
                      style={{ paintOrder: 'stroke', stroke: skin.palette.paper, strokeWidth: 3.5, strokeLinejoin: 'round' }}
                    >
                      {lbl}
                    </text>
                  )}
                  {edgePins.map((pin, idx) => (
                    <ActionPinSvg
                      key={pin.action}
                      x={lx + 26 + idx * 26}
                      y={ly - 10}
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

            {activeDoc.payload.nodes.map((n: GraphNode) => {
              const p = geom.pos[n.id];
              if (!p) return null;
              const cx = p.w / 2;
              const mk = resolveEpistemicMark(n);
              const st = EPISTEMIC_INK_STYLE[mk];
              const inkOv = skin.inkPatterns?.[mk];
              const markRes = resolveMarkSpec(skin, n);
              const postureRes = resolvePostureSpec(skin, n);
              const nodePins = groupByAction(nudgesByTarget.get(n.id) ?? []);
              const label = tLoc((n.meta?.i18n as { label?: LocalizedText } | undefined)?.label) || n.label;
              const sub = truncateText(tLoc((n.meta?.i18n as { subtitle?: LocalizedText } | undefined)?.subtitle) || n.subtitle || '', 36);

              if (markRes) {
                const mColor = markRes.spec.color ?? skin.palette.primary;
                const mFill = inkOv?.fill ?? (mk === 'gap' ? 'none' : markRes.spec.surface ?? mColor);
                const mFillOp = inkOv?.fill ? 1 : inkOv?.fillOpacity ?? (mk === 'measured' ? 0.14 : mk === 'reported' ? 0.08 : 0.04);
                const mDash = inkOv?.strokeDasharray ?? (mk === 'gap' ? '4 4' : postureRes?.spec.ringDash);
                const frameStyle = markRes.spec.frame ?? (isCardlessSkin ? 'cardless' : 'frame');
                const titleLines = wrapLines(label, 24);
                const subY = 76 + titleLines.length * 13.5 + 1;
                const rawCnt = typeof n.meta?.count === 'number' ? Math.floor(n.meta.count) : 0;
                const drawn = Math.min(rawCnt, maxMarks);
                const rowWidth = Math.min(drawn, perRow) * (markSz + 2.5);
                const baseX = cx - rowWidth / 2;
                const baseY = subY + 8;
                const lvl = state.stocks[n.id] ?? 0;
                const cap = state.capacities[n.id] ?? 100;
                const fillW = Math.round(Math.max(0.03, Math.min(1, lvl / cap)) * 124);
                const by = Math.max(subY + (rawCnt > 0 ? 18 : 6), p.h - 14);

                return (
                  <g
                    key={n.id}
                    transform={`translate(${p.x},${p.y})`}
                    opacity={postureRes?.spec.opacity ?? 1}
                    onClick={() => {
                      setSelectedId(n.id);
                      setPopoverOpen(nodePins.length > 0);
                      onSelect?.([n.id], 'node');
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    {selectedId === n.id && (
                      <rect x={-6} y={-6} width={p.w + 12} height={p.h + 12} rx={16} fill="none" stroke={skin.palette.accent} strokeWidth={2.5} strokeDasharray="6 4" />
                    )}
                    {frameStyle === 'cardless' || frameStyle === 'medallion' ? (
                      <>
                        <circle cx={cx} cy={36} r={29} fill={skin.palette.paper} stroke={mColor} strokeWidth={mk === 'measured' ? 2.2 : 1.7} strokeDasharray={mDash} />
                        <circle cx={cx} cy={36} r={25} fill={mFill} fillOpacity={mFillOp} />
                      </>
                    ) : frameStyle === 'flag' ? (
                      <>
                        <rect x={cx - 32} y={9} width={64} height={52} rx={10} fill={skin.palette.paper} stroke={mColor} strokeWidth={mk === 'measured' ? 2.2 : 1.7} strokeDasharray={mDash} />
                        <rect x={cx - 28} y={13} width={56} height={44} rx={7} fill={mFill} fillOpacity={mFillOp} />
                      </>
                    ) : (
                      <>
                        <rect x={8} y={6} width={p.w - 16} height={p.h - 12} rx={12} fill={skin.palette.paper} stroke={mColor} strokeWidth={mk === 'measured' ? 2.2 : 1.7} strokeDasharray={mDash} />
                        <rect x={12} y={10} width={p.w - 24} height={p.h - 20} rx={9} fill={mFill} fillOpacity={mFillOp} />
                      </>
                    )}
                    <g transform={postureRes?.spec.rotateDeg ? `rotate(${postureRes.spec.rotateDeg} ${cx} 36)` : undefined}>
                      <svg
                        x={cx - 22}
                        y={14}
                        width={44}
                        height={44}
                        viewBox={markRes.spec.viewBox ?? '0 0 64 64'}
                        style={{ color: mColor }}
                        dangerouslySetInnerHTML={{ __html: markRes.spec.svgBody }}
                      />
                    </g>
                    {postureRes?.spec.svgBody && (
                      <svg
                        x={cx + 12}
                        y={4}
                        width={26}
                        height={26}
                        viewBox="0 0 28 28"
                        dangerouslySetInnerHTML={{ __html: postureRes.spec.svgBody }}
                      />
                    )}
                    {titleLines.map((line, li) => (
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
                    {sub && (
                      <text
                        x={cx}
                        y={subY}
                        textAnchor="middle"
                        fontSize={9.2}
                        fill={skin.palette.soft}
                        style={{ paintOrder: 'stroke', stroke: skin.palette.paper, strokeWidth: 2.5 }}
                      >
                        {sub}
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
                              fill={mColor}
                              fillOpacity={0.78}
                            />
                          );
                        })}
                        <text x={baseX + rowWidth + 4} y={baseY + markSz} fontSize={8.5} fill={skin.palette.soft}>
                          {`${rawCnt}${rawCnt > maxMarks ? `+${rawCnt - maxMarks}` : ''}${typeof n.meta?.countUnit === 'string' ? ` ${n.meta.countUnit}` : ''}`}
                        </text>
                      </>
                    )}
                    {hasSim && (
                      <>
                        <rect x={cx - 62} y={by} width={124} height={5} rx={2.5} fill={skin.palette.rule} fillOpacity={0.5} />
                        <rect x={cx - 62} y={by} width={fillW} height={5} rx={2.5} fill={mColor} fillOpacity={Math.max(0.4, st.fillOpacity)} />
                        <text x={cx} y={by + 13} textAnchor="middle" fontSize={8.5} fill={skin.palette.soft}>
                          {`${Math.round(lvl)}/${cap} · ${mk}`}
                        </text>
                      </>
                    )}
                    {nodePins.map((pin, idx) => (
                      <ActionPinSvg
                        key={pin.action}
                        x={p.w - 14 - idx * 24}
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

              // Legacy v0.1 archetype box fallback (e.g. skin.blueprint.json)
              const glyph =
                skin.archetypes[n.archetype ?? 'entity']?.svgBody ??
                '<rect x="16" y="16" width="148" height="58" rx="10" fill="var(--skin-fill)" fill-opacity="0.3" stroke="var(--skin-primary)" stroke-width="2"/>';
              const lvl = state.stocks[n.id] ?? 0;
              const cap = state.capacities[n.id] ?? 100;
              const fillW = Math.round(Math.max(0.03, Math.min(1, lvl / cap)) * 136);
              return (
                <g
                  key={n.id}
                  transform={`translate(${p.x},${p.y})`}
                  onClick={() => {
                    setSelectedId(n.id);
                    setPopoverOpen(nodePins.length > 0);
                    onSelect?.([n.id], 'node');
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  {selectedId === n.id && (
                    <rect x={-6} y={-6} width={p.w + 12} height={p.h + 12} rx={14} fill="none" stroke={skin.palette.accent} strokeWidth={2.5} strokeDasharray="6 4" />
                  )}
                  <svg width={p.w} height={Math.min(p.h, 96)} viewBox="0 0 180 90" dangerouslySetInnerHTML={{ __html: glyph }} />
                  {hasSim && (
                    <>
                      <rect x={22} y={72} width={136} height={6} rx={3} fill={skin.palette.rule} fillOpacity={0.45} />
                      <rect x={22} y={72} width={fillW} height={6} rx={3} fill={skin.palette.primary} />
                    </>
                  )}
                  <text x={cx} y={42} textAnchor="middle" fontSize={12} fontWeight={800} fill={skin.palette.ink} style={{ fontFamily: skin.fontDisplay }}>
                    {label.slice(0, 26)}
                  </text>
                  <text x={cx} y={59} textAnchor="middle" fontSize={9.5} fill={skin.palette.soft}>
                    {hasSim ? `${Math.round(lvl)} / ${cap} · ${mk}` : mk}
                  </text>
                  <text x={cx} y={96} textAnchor="middle" fontSize={9.5} fill={skin.palette.soft}>
                    {sub}
                  </text>
                  {nodePins.map((pin, idx) => (
                    <ActionPinSvg
                      key={pin.action}
                      x={p.w - 14 - idx * 24}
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
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, fontSize: 12 }}>
          {(changeLog.worldChanged.length > 0 || changeLog.corrections.length > 0) && (
            <div>
              <strong>{tUi('timeline', 'World Changed vs. Corrections')}</strong>
              {changeLog.worldChanged.map((c) => (
                <div key={c.id} style={{ marginTop: 4 }}><strong>world_changed:</strong> {c.validDate} — {tLoc(c.summary)}</div>
              ))}
              {changeLog.corrections.map((c) => (
                <div key={c.id} style={{ marginTop: 4 }}><strong>correction:</strong> {c.validDate} — {tLoc(c.summary)}</div>
              ))}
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
