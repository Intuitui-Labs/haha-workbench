/**
 * Live Pluggable Visual-Skin & Animated Time View inside the React Workbench.
 * Domain-free engine: consumes any HahaDoc<GraphPayload> + any declarative VisualSkin JSON.
 * Ships with the Sri Lanka Waste System demo & two swappable skins purely as applied example plugins.
 */
import { useEffect, useMemo, useState } from 'react';
import wasteModelJson from '../../examples/waste-design-demo/model.json' with { type: 'json' };
import blueprintSkinJson from '../../examples/waste-design-demo/skin.blueprint.json' with { type: 'json' };
import illustratedSkinJson from '../../examples/waste-design-demo/skin.illustrated.json' with { type: 'json' };
import { initStockFlowState, stepStockFlow, type StockFlowState } from '../cartridges/stock-flow/index.js';
import {
  NUDGE_ACTION_META,
  createEmptyNudges,
  type NudgeAction,
  type NudgeItem,
  type NudgePinShape,
} from '../core/nudges.js';
import type { AnyHahaDoc, GraphPayload } from '../core/payloads.js';
import { extractChangeLog, partitionBitemporal } from '../core/timeline.js';
import {
  EPISTEMIC_INK_STYLE,
  collectDeclaredTermIds,
  resolveEpistemicMark,
  resolveText,
  validateVisualDocTerms,
  type EpistemicMark,
  type LocalizedText,
  type VisualSkin,
} from '../core/visualSkin.js';
import { exportStandaloneHtml } from '../export/htmlExport.js';
import modelingJson from './generated/modelingSystems.json' with { type: 'json' };
import { Button, Card, Pill } from './components/ui.js';

const BUILTIN_SKINS: VisualSkin[] = [
  illustratedSkinJson as unknown as VisualSkin,
  blueprintSkinJson as unknown as VisualSkin,
];
const DEMO_DOC = wasteModelJson as unknown as AnyHahaDoc & { payload: GraphPayload };
const ARENA2_IDS = Object.keys((modelingJson as unknown as { tools: Record<string, unknown> }).tools);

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
  nudges = [],
  onSelect,
  onClose,
}: {
  nudges?: NudgeItem[];
  onSelect?: (ids: string[], type: 'node' | 'edge') => void;
  onClose: () => void;
}) {
  const [skinId, setSkinId] = useState<string>(BUILTIN_SKINS[0]!.id);
  const skin = useMemo(
    () => BUILTIN_SKINS.find((s) => s.id === skinId) ?? BUILTIN_SKINS[0]!,
    [skinId]
  );
  const [locale, setLocale] = useState<string>(skin.defaultLocale);
  const [viewMode, setViewMode] = useState<'dressed' | 'plain'>('dressed');
  const lenses = useMemo(
    () => (Array.isArray(DEMO_DOC.envelope.meta?.lenses) ? (DEMO_DOC.envelope.meta.lenses as LensDef[]) : []),
    []
  );
  const [activeLens, setActiveLens] = useState<string>(lenses[0]?.id ?? 'all');
  const simControls = useMemo(
    () => (Array.isArray(DEMO_DOC.envelope.meta?.simControls) ? (DEMO_DOC.envelope.meta.simControls as SimControlDef[]) : []),
    []
  );
  const [params, setParams] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const c of simControls) init[c.param] = c.defaultValue;
    return init;
  });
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
    const known = collectDeclaredTermIds(DEMO_DOC, ARENA2_IDS);
    return validateVisualDocTerms(DEMO_DOC, known);
  }, []);

  const trajectory = useMemo<StockFlowState[]>(() => {
    const frames: StockFlowState[] = [initStockFlowState(DEMO_DOC, params)];
    for (let i = 0; i < 40; i += 1) {
      frames.push(stepStockFlow(frames[frames.length - 1]!, 0.25, params));
    }
    return frames;
  }, [params]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setCursor((c) => (c < 40 ? c + 1 : 0));
    }, 650);
    return () => window.clearInterval(id);
  }, [playing]);

  const state = trajectory[cursor] ?? trajectory[0]!;
  const changeLog = useMemo(() => partitionBitemporal(extractChangeLog(DEMO_DOC.envelope.meta)), []);

  const positions = useMemo(() => {
    const pos: Record<string, { x: number; y: number; w: number; h: number }> = {};
    const nodes = DEMO_DOC.payload.nodes;
    if (skin.layoutMode === 'flow-lr') {
      nodes.forEach((n, idx) => {
        pos[n.id] = { x: 24 + (idx % 3) * 225, y: 40 + Math.floor(idx / 3) * 175, w: 180, h: 90 };
      });
      return { pos, vw: 720, vh: Math.max(390, 40 + Math.ceil(nodes.length / 3) * 185) };
    }
    nodes.forEach((n, idx) => {
      pos[n.id] = { x: idx % 2 === 0 ? 38 : 260, y: 30 + idx * 128, w: 180, h: 90 };
    });
    return { pos, vw: 520, vh: 30 + nodes.length * 128 + 36 };
  }, [skin.layoutMode]);

  const handleExportHtml = () => {
    const nudgeDoc = { ...createEmptyNudges(DEMO_DOC.envelope.id), items: nudges };
    const html = exportStandaloneHtml(DEMO_DOC, null, nudgeDoc, {
      skin,
      locale,
      knownTermIds: ARENA2_IDS,
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${DEMO_DOC.envelope.id}.${skin.id}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tLoc = (v: string | LocalizedText | undefined) => resolveText(v, locale, skin.defaultLocale);
  const tUi = (k: string, fb: string) => (skin.uiStrings?.[k] ? tLoc(skin.uiStrings[k]) : fb);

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
          <h2 style={{ margin: 0, fontSize: 18, color: skin.palette.ink }}>{tLoc(skin.title)} — {DEMO_DOC.envelope.title}</h2>
          <div style={{ fontSize: 12, color: skin.palette.soft }}>
            Pluggable skin demo · swap skin, language, lens, or scrub time over the exact same IR
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <Pill>{termCheck.ok ? `${termCheck.checkedCount}/${termCheck.checkedCount} terms grounded` : `${termCheck.unknownTerms.length} unknown`}</Pill>
          <Button onClick={handleExportHtml}>Export Offline HTML</Button>
          <Button onClick={onClose}>Back to Stage</Button>
        </div>
      </div>

      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <strong style={{ fontSize: 12 }}>Skin:</strong>
            {BUILTIN_SKINS.map((s) => (
              <Button key={s.id} active={skin.id === s.id} onClick={() => setSkinId(s.id)}>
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

      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <Button variant="primary" onClick={() => setPlaying((p) => !p)}>{playing ? tUi('pause', 'Pause') : tUi('play', 'Play')}</Button>
            <Button onClick={() => { setPlaying(false); setCursor((c) => Math.min(40, c + 1)); }}>{tUi('step', 'Step')}</Button>
            <Button onClick={() => setCursor(0)}>{tUi('reset', 'Reset')}</Button>
            <Pill>{`t = ${state.t.toFixed(2)}`}</Pill>
            <input type="range" min={0} max={40} value={cursor} onChange={(e) => { setPlaying(false); setCursor(Number(e.target.value)); }} aria-label="Simulation timeline" />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            {simControls.map((c) => (
              <label key={c.param} style={{ fontSize: 11, display: 'flex', flexDirection: 'column', minWidth: 120 }}>
                <span>{tLoc(c.label)} ({params[c.param]})</span>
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
        </div>
      </Card>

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

      <div style={{ border: `1.5px solid ${skin.palette.rule}`, borderRadius: 12, padding: 12, background: 'rgba(255,255,255,0.45)', overflow: 'auto' }}>
        {viewMode === 'plain' ? (
          <div style={{ display: 'grid', gap: 6 }}>
            {DEMO_DOC.payload.nodes.map((n) => (
              <div
                key={n.id}
                onClick={() => {
                  setSelectedId(n.id);
                  setPopoverOpen((nudgesByTarget.get(n.id)?.length ?? 0) > 0);
                  onSelect?.([n.id], 'node');
                }}
                style={{ padding: 8, border: `1px solid ${skin.palette.rule}`, borderRadius: 8, cursor: 'pointer' }}
              >
                <strong>{tLoc((n.meta?.i18n as { label?: LocalizedText } | undefined)?.label) || n.label}</strong>{' '}
                <Pill>{n.archetype ?? n.kind} · {Math.round(state.stocks[n.id] ?? 0)}</Pill>
                <div style={{ fontSize: 11, color: skin.palette.soft }}>{n.id} — {tLoc((n.meta?.i18n as { subtitle?: LocalizedText } | undefined)?.subtitle) || n.subtitle}</div>
              </div>
            ))}
          </div>
        ) : (
          <svg viewBox={`0 0 ${positions.vw} ${positions.vh}`} style={{ width: '100%', height: 'auto', display: 'block', maxHeight: 620 }}>
            {DEMO_DOC.payload.edges.map((e) => {
              const a = positions.pos[e.from];
              const b = positions.pos[e.to];
              if (!a || !b) return null;
              const x1 = a.x + a.w / 2;
              const y1 = a.y + a.h / 2;
              const x2 = b.x + b.w / 2;
              const y2 = b.y + b.h / 2;
              const isBack = y2 < y1 || (skin.layoutMode === 'flow-lr' && x2 < x1);
              const cx = isBack ? (skin.layoutMode === 'flow-lr' ? (x1 + x2) / 2 : Math.max(x1, x2) + 125) : (x1 + x2) / 2;
              const cy = isBack ? (skin.layoutMode === 'flow-lr' ? Math.max(y1, y2) + 95 : (y1 + y2) / 2) : (y1 + y2) / 2;
              const byLens = (e.meta?.byLens as Record<string, { display?: string; epistemicMark?: EpistemicMark }> | undefined)?.[activeLens];
              const mk = byLens?.epistemicMark ?? resolveEpistemicMark(e);
              const st = EPISTEMIC_INK_STYLE[mk];
              const isSig = Boolean(e.meta?.isSignal);
              const lbl = byLens?.display ?? (tLoc((e.meta?.i18n as { label?: LocalizedText } | undefined)?.label) || e.label || '');
              const lx = (x1 + 2 * cx + x2) / 4;
              const ly = (y1 + 2 * cy + y2) / 4;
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
                  <path
                    d={`M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`}
                    fill="none"
                    stroke={isSig ? skin.palette.accent : (mk === 'gap' ? skin.palette.soft : skin.palette.primary)}
                    strokeWidth={st.width}
                    strokeDasharray={st.dash === 'none' ? undefined : st.dash}
                    strokeLinecap="round"
                  />
                  <text x={lx} y={ly - 4} textAnchor="middle" fontSize={10.5} fill={skin.palette.ink} style={{ paintOrder: 'stroke', stroke: skin.palette.paper, strokeWidth: 3 }}>
                    {lbl}
                  </text>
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
            {DEMO_DOC.payload.nodes.map((n) => {
              const p = positions.pos[n.id]!;
              const glyph = skin.archetypes[n.archetype ?? 'entity']?.svgBody ??
                '<rect x="16" y="16" width="148" height="58" rx="10" fill="var(--skin-fill)" fill-opacity="0.3" stroke="var(--skin-primary)" stroke-width="2"/>';
              const lvl = state.stocks[n.id] ?? 0;
              const cap = state.capacities[n.id] ?? 100;
              const fillW = Math.round(Math.max(0.03, Math.min(1, lvl / cap)) * 136);
              const mk = resolveEpistemicMark(n);
              const nodePins = groupByAction(nudgesByTarget.get(n.id) ?? []);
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
                    <rect x={-6} y={-6} width={192} height={106} rx={14} fill="none" stroke={skin.palette.accent} strokeWidth={2.5} strokeDasharray="6 4" />
                  )}
                  <g dangerouslySetInnerHTML={{ __html: glyph }} />
                  <rect x={22} y={72} width={136} height={6} rx={3} fill={skin.palette.rule} fillOpacity={0.45} />
                  <rect x={22} y={72} width={fillW} height={6} rx={3} fill={skin.palette.primary} />
                  <text x={90} y={42} textAnchor="middle" fontSize={13} fontWeight={800} fill={skin.palette.ink}>
                    {tLoc((n.meta?.i18n as { label?: LocalizedText } | undefined)?.label) || n.label}
                  </text>
                  <text x={90} y={59} textAnchor="middle" fontSize={10} fill={skin.palette.soft}>
                    {`${Math.round(lvl)} / ${cap} · ${mk}`}
                  </text>
                  {nodePins.map((pin, idx) => (
                    <ActionPinSvg
                      key={pin.action}
                      x={166 - idx * 26}
                      y={12}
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

      <Card>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, fontSize: 12 }}>
          <div>
            <strong>{tUi('timeline', 'World Changed vs. Corrections')}</strong>
            {changeLog.worldChanged.map((c) => (
              <div key={c.id} style={{ marginTop: 4 }}><strong>world_changed:</strong> {c.validDate} — {tLoc(c.summary)}</div>
            ))}
            {changeLog.corrections.map((c) => (
              <div key={c.id} style={{ marginTop: 4 }}><strong>correction:</strong> {c.validDate} — {tLoc(c.summary)}</div>
            ))}
          </div>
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
