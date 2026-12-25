/**
 * Pure, zero-dependency, domain-free 4-channel SVG Scene Builder.
 * Single source of truth for SkinnedModelView (React) and htmlExport (offline HTML):
 *   - Supports strip-lr / strip-tb compact editorial strips, flow-lr / cascade-tb / stacked-cards
 *   - Honors ELK LayoutDoc node coordinates AND LayoutDoc.edges[].sections bend-points
 *   - Evaluates exact cubic Bezier point at t = 0.5 so labels sit ON the curve apex
 *   - Single TypeScript copy of wrapLines() and truncateText() (zero template-escaping bugs)
 */
import { computeGraphGeometry, type ComputedNodeBox } from './atlasGraph.js';
import type { HahaDoc, LayoutDoc, LayoutPoint } from './envelope.js';
import type { GraphEdge, GraphNode, GraphPayload } from './payloads.js';
import {
  EPISTEMIC_INK_STYLE,
  isSimulationDoc,
  resolveEdgeStyle,
  resolveEpistemicMark,
  resolveMarkSpec,
  resolvePostureSpec,
  resolveText,
  type EdgeMarkerKind,
  type EpistemicMark,
  type LocalizedText,
  type MarkFrameStyle,
  type VisualSkin,
} from './visualSkin.js';

export function buildBuiltinDefsSvg(markerPrefix = 'haha'): string {
  const p = escXml(markerPrefix);
  return (
    '<pattern id="skin-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(42)">' +
    '<line x1="0" y1="0" x2="0" y2="8" stroke="var(--skin-ink)" stroke-opacity="0.22" stroke-width="1.6"/>' +
    '</pattern>' +
    '<pattern id="skin-dots" width="7" height="7" patternUnits="userSpaceOnUse">' +
    '<circle cx="2" cy="2" r="0.9" fill="var(--skin-ink)" fill-opacity="0.2"/>' +
    '</pattern>' +
    `<marker id="${p}-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">` +
    '<path d="M1 1.5L9 5L1 8.5Z" fill="context-stroke"/>' +
    '</marker>' +
    `<marker id="${p}-open" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">` +
    '<path d="M1.5 1.5L8.5 5L1.5 8.5" fill="none" stroke="context-stroke" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</marker>' +
    `<marker id="${p}-diamond" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse">` +
    '<polygon points="1,6 6,1.5 11,6 6,10.5" fill="var(--skin-paper)" stroke="context-stroke" stroke-width="1.5"/>' +
    '</marker>' +
    `<marker id="${p}-dot" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">` +
    '<circle cx="5" cy="5" r="3.4" fill="context-stroke"/>' +
    '</marker>' +
    `<marker id="${p}-flag" viewBox="0 0 14 14" refX="10" refY="7" markerWidth="8" markerHeight="8" orient="auto">` +
    '<line x1="3" y1="2" x2="3" y2="12" stroke="context-stroke" stroke-width="1.5"/>' +
    '<path d="M3 2.5L11 5L3 7.5Z" fill="var(--skin-accent)"/>' +
    '</marker>'
  );
}

export const BUILTIN_DEFS_SVG = buildBuiltinDefsSvg('haha');

export interface SceneEdge {
  id: string;
  from: string;
  to: string;
  pathD: string;
  label: string;
  lx: number;
  ly: number;
  stroke: string;
  strokeWidth: number;
  dash?: string;
  markerEnd?: string;
  double: boolean;
  animate: boolean;
  epistemicMark: EpistemicMark;
}

export interface SceneNode {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  labelLines: string[];
  subtitle: string;
  epistemicMark: EpistemicMark;
  color: string;
  fill: string;
  fillOpacity: number;
  strokeDash?: string;
  strokeWidth: number;
  frame: MarkFrameStyle;
  opacity: number;
  rotateDeg?: number;
  iconSvg?: string;
  iconViewBox: string;
  postureSvg?: string;
  legacyGlyphSvg?: string;
  count: number;
  countUnit?: string;
}

export interface SkinScene {
  vbX: number;
  vbY: number;
  vbW: number;
  vbH: number;
  hasSim: boolean;
  usedLayoutDoc: boolean;
  usedEdgeBends: boolean;
  markerPrefix?: string;
  nodes: SceneNode[];
  edges: SceneEdge[];
}

export interface BuildSkinSceneOptions {
  locale?: string;
  activeLens?: string;
  markerPrefix?: string;
}

export function escXml(s: string): string {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function wrapLines(text: string, maxLen: number): string[] {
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

export function truncateText(text: string, maxLen: number): string {
  const s = text.trim();
  if (s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen);
  const lastSp = cut.lastIndexOf(' ');
  return `${(lastSp > Math.floor(maxLen * 0.55) ? cut.slice(0, lastSp) : cut).replace(/[.,;:—-]+$/, '')}…`;
}

/** Exact point on a cubic Bezier curve at parameter t in [0, 1]. */
export function cubicPointAt(
  p0: LayoutPoint,
  p1: LayoutPoint,
  p2: LayoutPoint,
  p3: LayoutPoint,
  t = 0.5
): LayoutPoint {
  const u = 1 - t;
  const u2 = u * u;
  const t2 = t * t;
  return {
    x: u2 * u * p0.x + 3 * u2 * t * p1.x + 3 * u * t2 * p2.x + t2 * t * p3.x,
    y: u2 * u * p0.y + 3 * u2 * t * p1.y + 3 * u * t2 * p2.y + t2 * t * p3.y,
  };
}

/** Exact point on a quadratic Bezier curve at parameter t in [0, 1]. */
export function quadPointAt(p0: LayoutPoint, p1: LayoutPoint, p2: LayoutPoint, t = 0.5): LayoutPoint {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
}

export function anchorOnBox(box: ComputedNodeBox, tx: number, ty: number): LayoutPoint {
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

function markerUrlFor(kind: EdgeMarkerKind | undefined, prefix: string): string | undefined {
  if (!kind || kind === 'none') return undefined;
  return `url(#${prefix}-${kind})`;
}

export function buildSkinScene(
  doc: HahaDoc<GraphPayload>,
  layout: LayoutDoc | null | undefined,
  skin: VisualSkin,
  options: BuildSkinSceneOptions = {}
): SkinScene {
  const locale = options.locale ?? skin.defaultLocale;
  const activeLens = options.activeLens ?? 'all';
  const markerPrefix = options.markerPrefix ?? 'haha';
  const hasSim = isSimulationDoc(doc);
  const tLoc = (v: string | LocalizedText | undefined) => resolveText(v, locale, skin.defaultLocale);

  const isStripLR = skin.layoutMode === 'strip-lr';
  const isStripTB = skin.layoutMode === 'strip-tb';

  let pos: Record<string, ComputedNodeBox> = {};
  let vw = 640;
  let vh = 280;
  let usedLayoutDoc = false;

  if (isStripLR) {
    const w = skin.layoutHints?.nodeWidth ?? 156;
    const h = skin.layoutHints?.nodeHeight ?? 124;
    const gap = skin.layoutHints?.nodeGap ?? 36;
    const padX = 36;
    const topY = 66;
    doc.payload.nodes.forEach((n, idx) => {
      pos[n.id] = { x: padX + idx * (w + gap), y: topY, w, h };
    });
    vw = Math.max(480, padX * 2 + doc.payload.nodes.length * w + Math.max(0, doc.payload.nodes.length - 1) * gap);
    vh = topY + h + 74;
  } else if (isStripTB) {
    const w = skin.layoutHints?.nodeWidth ?? 210;
    const h = skin.layoutHints?.nodeHeight ?? 118;
    const gap = skin.layoutHints?.nodeGap ?? 44;
    const padY = 44;
    const x = 90;
    doc.payload.nodes.forEach((n, idx) => {
      pos[n.id] = { x, y: padY + idx * (h + gap), w, h };
    });
    vw = x * 2 + w;
    vh = Math.max(360, padY * 2 + doc.payload.nodes.length * h + Math.max(0, doc.payload.nodes.length - 1) * gap);
  } else {
    const geom = computeGraphGeometry(doc.payload, layout, {
      direction: skin.layoutMode === 'flow-lr' || doc.payload.arrangement === 'dag-lr' ? 'LR' : 'TB',
      nodeWidth: skin.layoutHints?.nodeWidth ?? 186,
      nodeHeight: skin.layoutHints?.nodeHeight ?? 124,
      rankGap: skin.layoutHints?.rankGap ?? 70,
      nodeGap: skin.layoutHints?.nodeGap ?? 26,
    });
    pos = geom.pos;
    vw = geom.vw;
    vh = geom.vh;
    usedLayoutDoc = geom.usedLayoutDoc;
  }

  const isLR = isStripLR || skin.layoutMode === 'flow-lr' || doc.payload.arrangement === 'dag-lr';
  const layoutEdges = layout?.edges ?? {};
  let usedEdgeBends = false;

  // Compute node-shift offset if layout.nodes was shifted to padding
  let shiftX = 0;
  let shiftY = 0;
  if (usedLayoutDoc && layout?.nodes) {
    let minX = Infinity;
    let minY = Infinity;
    for (const n of doc.payload.nodes) {
      const ln = layout.nodes[n.id];
      if (ln && typeof ln.x === 'number' && typeof ln.y === 'number') {
        minX = Math.min(minX, ln.x);
        minY = Math.min(minY, ln.y);
      }
    }
    if (minX !== Infinity) {
      shiftX = 48 - minX;
      shiftY = 48 - minY;
    }
  }

  const pairIdx = new Map<string, number>();
  let backCount = 0;
  let skipCount = 0;
  let minXShift = 0;
  let maxXExtra = 0;
  let minYShift = 0;
  let maxYExtra = 0;

  const edges: SceneEdge[] = [];
  for (const e of doc.payload.edges) {
    const a = pos[e.from];
    const b = pos[e.to];
    if (!a || !b) continue;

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
    const key = [e.from, e.to].sort().join('|');
    const mult = pairIdx.get(key) ?? 0;
    pairIdx.set(key, mult + 1);

    let pathD = '';
    let lx = 0;
    let ly = 0;

    // 1) Prefer real ELK.js LayoutDoc edge bend-points when available
    const section = usedLayoutDoc ? layoutEdges[e.id]?.sections?.[0] : undefined;
    if (section?.startPoint && section?.endPoint) {
      usedEdgeBends = true;
      const pts: LayoutPoint[] = [
        section.startPoint,
        ...(section.bendPoints ?? []),
        section.endPoint,
      ].map((pt) => ({ x: pt.x + shiftX, y: pt.y + shiftY }));
      pathD = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
      const mid = pts[Math.floor(pts.length / 2)]!;
      const prev = pts[Math.max(0, Math.floor(pts.length / 2) - 1)]!;
      lx = (mid.x + prev.x) / 2;
      ly = (mid.y + prev.y) / 2;
    } else if (e.from === e.to) {
      const p0 = { x: acx - 28, y: a.y - 2 };
      const p1 = { x: acx - 32, y: a.y - 54 };
      const p2 = { x: acx + 32, y: a.y - 54 };
      const p3 = { x: acx + 28, y: a.y - 2 };
      pathD = `M${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)} ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`;
      const mid = cubicPointAt(p0, p1, p2, p3, 0.5);
      lx = mid.x;
      ly = mid.y - 4;
      if (a.y - 56 < -minYShift) minYShift = Math.max(minYShift, 56 - a.y);
    } else {
      const isBack = isLR ? bcx < acx - 10 : bcy < acy - 10;
      const span = isLR ? Math.abs(bcx - acx) : Math.abs(bcy - acy);
      const isSkip = !isBack && span > (isLR ? 400 : 320);

      if (isStripLR && (isBack || isSkip)) {
        const useBottom = isSig || backCount % 2 === 1;
        const lane = Math.floor(backCount / 2);
        backCount += 1;
        const sy = useBottom ? a.y + a.h + 4 : a.y - 4;
        const ey = useBottom ? b.y + b.h + 4 : b.y - 4;
        const laneY = useBottom ? vh - 18 + lane * 26 : 18 - lane * 26;
        if (!useBottom) minYShift = Math.max(minYShift, 22 + lane * 26);
        else maxYExtra = Math.max(maxYExtra, 22 + lane * 26);
        const p0 = { x: acx, y: sy };
        const p1 = { x: acx, y: laneY };
        const p2 = { x: bcx, y: laneY };
        const p3 = { x: bcx, y: ey };
        pathD = `M${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)} ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`;
        const mid = cubicPointAt(p0, p1, p2, p3, 0.5);
        lx = mid.x;
        ly = mid.y;
      } else if (!isLR && (isBack || isSkip)) {
        const useRight = isBack ? backCount % 2 === 1 : skipCount % 2 === 0;
        const lane = isBack ? Math.floor(backCount / 2) : Math.floor(skipCount / 2);
        if (isBack) backCount += 1;
        else skipCount += 1;
        const sx = useRight ? a.x + a.w + 4 : a.x - 4;
        const ex = useRight ? b.x + b.w + 4 : b.x - 4;
        const laneX = useRight ? vw - 16 + lane * 48 : 16 - lane * 48;
        if (!useRight) minXShift = Math.max(minXShift, 48 + lane * 48);
        else maxXExtra = Math.max(maxXExtra, 48 + lane * 48);
        const p0 = { x: sx, y: acy };
        const p1 = { x: laneX, y: acy };
        const p2 = { x: laneX, y: bcy };
        const p3 = { x: ex, y: bcy };
        pathD = `M${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)} ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`;
        const mid = cubicPointAt(p0, p1, p2, p3, 0.5);
        lx = mid.x;
        ly = mid.y;
      } else if (isLR && isBack) {
        const useTop = backCount % 2 === 1;
        const lane = Math.floor(backCount / 2);
        backCount += 1;
        const laneY = useTop ? 18 - lane * 34 : vh - 18 + lane * 34;
        if (useTop) minYShift = Math.max(minYShift, 34 + lane * 34);
        else maxYExtra = Math.max(maxYExtra, 34 + lane * 34);
        const p0 = { x: acx, y: useTop ? a.y - 4 : a.y + a.h + 4 };
        const p1 = { x: acx, y: laneY };
        const p2 = { x: bcx, y: laneY };
        const p3 = { x: bcx, y: useTop ? b.y - 4 : b.y + b.h + 4 };
        pathD = `M${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)} ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`;
        const mid = cubicPointAt(p0, p1, p2, p3, 0.5);
        lx = mid.x;
        ly = mid.y;
      } else {
        const p1 = anchorOnBox(a, bcx, bcy);
        const p2 = anchorOnBox(b, acx, acy);
        const canon = e.from < e.to ? 1 : -1;
        const cdx = (p2.x - p1.x) * canon;
        const cdy = (p2.y - p1.y) * canon;
        const dist = Math.hypot(cdx, cdy) || 1;
        const nx = -cdy / dist;
        const ny = cdx / dist;
        const bow = mult === 0 && !isLR ? 0 : (18 + mult * 18) * (mult % 2 === 0 ? canon : -canon);
        const ctrl = { x: (p1.x + p2.x) / 2 + nx * bow, y: (p1.y + p2.y) / 2 + ny * bow };
        pathD = `M${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q${ctrl.x.toFixed(1)} ${ctrl.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
        const mid = quadPointAt(p1, ctrl, p2, 0.5);
        lx = mid.x;
        ly = mid.y;
      }
    }

    const stroke = es?.stroke ?? (isSig ? skin.palette.accent : inkOv?.stroke ?? (mk === 'gap' ? skin.palette.soft : skin.palette.primary));
    const sw = es?.strokeWidth ?? inkOv?.strokeWidth ?? st.width;
    const dash = es?.dash ?? inkOv?.strokeDasharray ?? (st.dash === 'none' ? undefined : st.dash);
    const animate = Boolean(es?.animate || (hasSim && !isSig && mk !== 'gap'));
    const label = byLens?.display ?? (tLoc((e.meta?.i18n as { label?: LocalizedText } | undefined)?.label) || e.label || '');

    edges.push({
      id: e.id,
      from: e.from,
      to: e.to,
      pathD,
      label,
      lx,
      ly,
      stroke,
      strokeWidth: sw,
      dash,
      markerEnd: e.directed === false ? undefined : markerUrlFor(es?.markerEnd ?? (isSig ? 'flag' : 'arrow'), markerPrefix),
      double: Boolean(es?.double),
      animate,
      epistemicMark: mk,
    });
  }

  const isCardlessSkin = Boolean(skin.layoutHints?.cardless);
  const nodes: SceneNode[] = [];
  for (const n of doc.payload.nodes) {
    const p = pos[n.id];
    if (!p) continue;
    const mk = resolveEpistemicMark(n);
    const inkOv = skin.inkPatterns?.[mk];
    const markRes = resolveMarkSpec(skin, n);
    const postureRes = resolvePostureSpec(skin, n);
    const rawLabel = tLoc((n.meta?.i18n as { label?: LocalizedText } | undefined)?.label) || n.label;
    const rawSub = tLoc((n.meta?.i18n as { subtitle?: LocalizedText } | undefined)?.subtitle) || n.subtitle || '';
    const count = typeof n.meta?.count === 'number' ? Math.max(0, Math.floor(n.meta.count)) : 0;
    const countUnit = typeof n.meta?.countUnit === 'string' ? n.meta.countUnit : undefined;

    if (markRes) {
      const mColor = markRes.spec.color ?? skin.palette.primary;
      const mFill = inkOv?.fill ?? (mk === 'gap' ? 'none' : markRes.spec.surface ?? mColor);
      const mFillOp = inkOv?.fill ? 1 : inkOv?.fillOpacity ?? (mk === 'measured' ? 0.14 : mk === 'reported' ? 0.08 : 0.04);
      nodes.push({
        id: n.id,
        x: p.x,
        y: p.y,
        w: p.w,
        h: p.h,
        labelLines: wrapLines(rawLabel, isStripLR ? 18 : 24),
        subtitle: truncateText(rawSub, isStripLR ? 22 : 36),
        epistemicMark: mk,
        color: mColor,
        fill: mFill,
        fillOpacity: mFillOp,
        strokeDash: inkOv?.strokeDasharray ?? (mk === 'gap' ? '4 4' : postureRes?.spec.ringDash),
        strokeWidth: mk === 'measured' ? 2.2 : 1.7,
        frame: markRes.spec.frame ?? (isCardlessSkin ? 'cardless' : 'frame'),
        opacity: postureRes?.spec.opacity ?? 1,
        rotateDeg: postureRes?.spec.rotateDeg,
        iconSvg: markRes.spec.svgBody,
        iconViewBox: markRes.spec.viewBox ?? '0 0 64 64',
        postureSvg: postureRes?.spec.svgBody,
        count,
        countUnit,
      });
    } else {
      nodes.push({
        id: n.id,
        x: p.x,
        y: p.y,
        w: p.w,
        h: p.h,
        labelLines: [truncateText(rawLabel, 28)],
        subtitle: truncateText(rawSub, 36),
        epistemicMark: mk,
        color: skin.palette.primary,
        fill: skin.palette.fill,
        fillOpacity: 0.3,
        strokeWidth: 2,
        frame: 'frame',
        opacity: 1,
        iconViewBox: '0 0 180 90',
        legacyGlyphSvg:
          skin.archetypes[n.archetype ?? 'entity']?.svgBody ??
          '<rect x="16" y="16" width="148" height="58" rx="10" fill="var(--skin-fill)" fill-opacity="0.3" stroke="var(--skin-primary)" stroke-width="2"/>',
        count: 0,
      });
    }
  }

  return {
    vbX: -minXShift,
    vbY: -minYShift,
    vbW: vw + minXShift + maxXExtra,
    vbH: vh + minYShift + maxYExtra,
    hasSim,
    usedLayoutDoc,
    usedEdgeBends,
    markerPrefix,
    nodes,
    edges,
  };
}

/**
 * Pure SVG inner markup generator used directly by htmlExport.ts SSR initial render
 * (single source of truth alongside SkinnedModelView.tsx).
 */
export function renderSceneSvgInner(
  scene: SkinScene,
  skin: VisualSkin,
  options: { stocks?: Record<string, number>; caps?: Record<string, number>; selectedId?: string | null } = {}
): string {
  const countCfg = skin.countStyle ?? {};
  const markSz = countCfg.markSize ?? 6;
  const perRow = countCfg.perRow ?? 6;
  const maxMarks = countCfg.maxMarks ?? 12;

  const edgesMarkup = scene.edges
    .map((e) => {
      const doubleUnder = e.double
        ? `<path d="${e.pathD}" fill="none" stroke="${e.stroke}" stroke-width="${e.strokeWidth + 3.6}" stroke-opacity="0.22" stroke-linecap="round"/>`
        : '';
      const dash = e.dash ? ` stroke-dasharray="${escXml(e.dash)}"` : '';
      const anim = e.animate ? ' class="flow-anim"' : '';
      const mEnd = e.markerEnd ? ` marker-end="${e.markerEnd}"` : '';
      const lbl = e.label
        ? `<text x="${e.lx.toFixed(1)}" y="${(e.ly - 5).toFixed(1)}" text-anchor="middle" font-size="9.8" font-weight="600" fill="var(--skin-ink)" style="paint-order:stroke;stroke:var(--skin-paper);stroke-width:4;stroke-linejoin:round">${escXml(e.label)}</text>`
        : '';
      return `<g data-sel-type="edge" data-sel-id="${escXml(e.id)}" style="cursor:pointer">${doubleUnder}<path d="${e.pathD}" fill="none" stroke="${e.stroke}" stroke-width="${e.strokeWidth}" stroke-linecap="round"${dash}${anim}${mEnd}/>${lbl}</g>`;
    })
    .join('');

  const nodesMarkup = scene.nodes
    .map((n) => {
      const cx = n.w / 2;
      const selCls = `node-g${options.selectedId === n.id ? ' selected' : ''}`;
      let body = '';
      if (n.iconSvg) {
        const dash = n.strokeDash ? ` stroke-dasharray="${escXml(n.strokeDash)}"` : '';
        const halo =
          n.frame === 'cardless' || n.frame === 'medallion'
            ? `<circle cx="${cx}" cy="36" r="29" fill="var(--skin-paper)" stroke="${n.color}" stroke-width="${n.strokeWidth}"${dash}/><circle cx="${cx}" cy="36" r="25" fill="${n.fill}" fill-opacity="${n.fillOpacity}"/>`
            : n.frame === 'flag'
              ? `<rect x="${cx - 32}" y="9" width="64" height="52" rx="10" fill="var(--skin-paper)" stroke="${n.color}" stroke-width="${n.strokeWidth}"${dash}/><rect x="${cx - 28}" y="13" width="56" height="44" rx="7" fill="${n.fill}" fill-opacity="${n.fillOpacity}"/>`
              : `<rect x="8" y="6" width="${n.w - 16}" height="${n.h - 12}" rx="12" fill="var(--skin-paper)" stroke="${n.color}" stroke-width="${n.strokeWidth}"${dash}/><rect x="12" y="10" width="${n.w - 24}" height="${n.h - 20}" rx="9" fill="${n.fill}" fill-opacity="${n.fillOpacity}"/>`;
        const rot = n.rotateDeg ? ` transform="rotate(${n.rotateDeg} ${cx} 36)"` : '';
        const icon = `<g${rot}><svg x="${cx - 22}" y="14" width="44" height="44" viewBox="${escXml(n.iconViewBox)}" style="color:${n.color}">${n.iconSvg}</svg></g>`;
        const posture = n.postureSvg ? `<svg x="${cx + 12}" y="4" width="26" height="26" viewBox="0 0 28 28">${n.postureSvg}</svg>` : '';
        const titles = n.labelLines
          .map(
            (line, li) =>
              `<text x="${cx}" y="${76 + li * 13.5}" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--skin-ink)" style="font-family:var(--skin-font-display);paint-order:stroke;stroke:var(--skin-paper);stroke-width:3;stroke-linejoin:round">${escXml(line)}</text>`
          )
          .join('');
        const subY = 76 + n.labelLines.length * 13.5 + 1;
        const sub = n.subtitle
          ? `<text x="${cx}" y="${subY}" text-anchor="middle" font-size="9.2" fill="var(--skin-soft)" style="paint-order:stroke;stroke:var(--skin-paper);stroke-width:2.5">${escXml(n.subtitle)}</text>`
          : '';
        let dots = '';
        if (n.count > 0) {
          const drawn = Math.min(n.count, maxMarks);
          const rowW = Math.min(drawn, perRow) * (markSz + 2.5);
          const bx = cx - rowW / 2;
          const by = subY + 8;
          for (let i = 0; i < drawn; i += 1) {
            dots += `<rect x="${(bx + (i % perRow) * (markSz + 2.5)).toFixed(1)}" y="${(by + Math.floor(i / perRow) * (markSz + 2.5)).toFixed(1)}" width="${markSz}" height="${markSz}" rx="1.5" fill="${n.color}" fill-opacity="0.78"/>`;
          }
          const overflow = n.count > maxMarks ? `+${n.count - maxMarks}` : '';
          dots += `<text x="${(bx + rowW + 4).toFixed(1)}" y="${(by + markSz).toFixed(1)}" font-size="8.5" fill="var(--skin-soft)">${escXml(`${n.count}${overflow}${n.countUnit ? ` ${n.countUnit}` : ''}`)}</text>`;
        }
        let bar = '';
        if (scene.hasSim) {
          const lvl = options.stocks?.[n.id] ?? 0;
          const cap = options.caps?.[n.id] ?? 100;
          const fillW = Math.round(Math.max(0.03, Math.min(1, lvl / cap)) * 124);
          const by = Math.max(subY + (n.count > 0 ? 18 : 6), n.h - 14);
          bar = `<rect x="${cx - 62}" y="${by}" width="124" height="5" rx="2.5" fill="var(--skin-rule)" fill-opacity="0.5"/><rect x="${cx - 62}" y="${by}" width="${fillW}" height="5" rx="2.5" fill="${n.color}" fill-opacity="0.85"/><text x="${cx}" y="${by + 13}" text-anchor="middle" font-size="8.5" fill="var(--skin-soft)">${escXml(`${Math.round(lvl)}/${cap} · ${n.epistemicMark}`)}</text>`;
        }
        body = `<g opacity="${n.opacity}">${halo}${icon}${posture}${titles}${sub}${dots}${bar}</g>`;
      } else {
        const meta = scene.hasSim
          ? `${Math.round(options.stocks?.[n.id] ?? 0)} / ${options.caps?.[n.id] ?? 100} · ${n.epistemicMark}`
          : n.epistemicMark;
        body = `<svg width="${n.w}" height="${Math.min(n.h, 96)}" viewBox="0 0 180 90">${n.legacyGlyphSvg ?? ''}</svg><text x="${cx}" y="42" text-anchor="middle" font-size="12" font-weight="800" fill="var(--skin-ink)">${escXml(n.labelLines[0] ?? '')}</text><text x="${cx}" y="59" text-anchor="middle" font-size="9.5" fill="var(--skin-soft)">${escXml(meta)}</text><text x="${cx}" y="96" text-anchor="middle" font-size="9.5" fill="var(--skin-soft)">${escXml(n.subtitle)}</text>`;
      }
      return `<g class="${selCls}" transform="translate(${n.x.toFixed(1)},${n.y.toFixed(1)})" data-sel-type="node" data-sel-id="${escXml(n.id)}"><rect class="sel-ring" x="-6" y="-6" width="${n.w + 12}" height="${n.h + 12}" rx="16" fill="none" stroke="var(--skin-accent)" stroke-width="2.5" stroke-dasharray="6 4"/>${body}</g>`;
    })
    .join('');

  return `<defs>${buildBuiltinDefsSvg(scene.markerPrefix ?? 'haha')}${skin.defsSvg ?? ''}</defs>${edgesMarkup}${nodesMarkup}`;
}
