/**
 * Domain-free Visual Skin & Ontology-Term Grounding contract.
 * ZERO external dependencies and ZERO domain-specific vocabulary.
 */
import type { ConfidenceLevel, HahaDoc } from './envelope.js';
import type { GraphEdge, GraphNode, GraphPayload, NodeArchetype } from './payloads.js';

export type EpistemicMark = 'measured' | 'reported' | 'estimated' | 'modelled' | 'gap';

export type LocalizedText = Record<string, string>;

export interface SkinPalette {
  paper: string;
  ink: string;
  soft: string;
  rule: string;
  primary: string;
  fill: string;
  accent: string;
  highlight?: string;
}

export interface ArchetypeGlyphSpec {
  /** Safe inline SVG inner markup rendered inside viewBox="0 0 180 90". */
  svgBody: string;
  /** Localized legend label for this archetype in the chosen visual metaphor. */
  legendLabel: LocalizedText;
}

export type MarkFrameStyle = 'cardless' | 'medallion' | 'flag' | 'pill' | 'frame';

/** Channel 1: Mark (Colour + silhouette = what kind it is). */
export interface MarkGlyphSpec {
  /** Safe inline SVG markup for the bespoke drawn icon. */
  svgBody: string;
  /** Source viewBox of svgBody (default "0 0 64 64"). */
  viewBox?: string;
  /** Optional semantic color token or hex representing this kind. */
  color?: string;
  /** Optional visual framing mode ("cardless" lets space & path separate nodes). */
  frame?: MarkFrameStyle;
  /** Optional accent/halo fill color when drawn on warm paper. */
  surface?: string;
  legendLabel: LocalizedText;
}

/** Channel 2: Posture (Modifier glyph / tilt / ring = what happens to it / its state). */
export interface PostureGlyphSpec {
  /** Safe inline SVG overlay rendered inside viewBox="0 0 28 28". */
  svgBody: string;
  /** Optional rotation applied to the drawn mark (e.g. tipped/inactive). */
  rotateDeg?: number;
  /** Optional opacity multiplier applied to the mark (e.g. archived/faded). */
  opacity?: number;
  /** Optional dashed stroke ring around the mark. */
  ringDash?: string;
  /** Optional short textual status stamp. */
  badgeText?: LocalizedText;
  legendLabel: LocalizedText;
}

/** Channel 3: Count (ISOTYPE repeated same-size marks — never a bigger mark). */
export interface CountStyleSpec {
  /** Pixel size of each repeated mini-mark (default 7). */
  markSize?: number;
  /** Marks per row (default 10). */
  perRow?: number;
  /** Optional max marks drawn before showing "+N" (default 20). */
  maxMarks?: number;
  /** Localized fallback tag label when node has countUnit. */
  unitTagLabel?: LocalizedText;
}

/** Channel 4: Ink (Texture / stroke / hatch = how sure we are). */
export interface InkPatternSpec {
  /** Optional fill override (e.g. "url(#skin-hatch)" for estimated). */
  fill?: string;
  fillOpacity?: number;
  stroke?: string;
  strokeDasharray?: string;
  strokeWidth?: number;
}

export type EdgeMarkerKind = 'arrow' | 'open' | 'diamond' | 'dot' | 'flag' | 'none';
export type EdgeCurveKind = 'smooth' | 'arc' | 'loop' | 'orthogonal';

export interface EdgeStyleSpec {
  stroke?: string;
  strokeWidth?: number;
  dash?: string;
  markerEnd?: EdgeMarkerKind;
  curve?: EdgeCurveKind;
  /** Render as subtle double/braided line. */
  double?: boolean;
  /** Animate flow dash when unpaused. */
  animate?: boolean;
  legendLabel?: LocalizedText;
}

export interface SkinLayoutHints {
  nodeWidth?: number;
  nodeHeight?: number;
  rankGap?: number;
  nodeGap?: number;
  /** Prefer open editorial space + footpaths over boxed cards. */
  cardless?: boolean;
  /** Optional subtle paper background texture CSS value (e.g. radial dot grid). */
  paperPattern?: string;
}

export interface VisualSkin {
  schemaVersion: '0.1' | '0.2';
  id: string;
  title: LocalizedText;
  description?: LocalizedText;
  defaultLocale: string;
  availableLocales: string[];
  layoutMode: 'cascade-tb' | 'flow-lr' | 'stacked-cards' | 'strip-lr' | 'strip-tb';
  palette: SkinPalette;
  fontDisplay: string;
  fontBody: string;
  /** Legacy v0.1 per-archetype full-card glyphs (still honored as fallback). */
  archetypes: Partial<Record<NodeArchetype, ArchetypeGlyphSpec>>;
  /** Optional safe inline SVG <defs> (<pattern>, <symbol>, <marker>) for v0.2 skins. */
  defsSvg?: string;
  /** Optional v0.2 per-kind / per-markKey bespoke drawn icons. */
  marks?: Record<string, MarkGlyphSpec>;
  /** Optional v0.2 state/action posture overlays keyed by node.meta.posture. */
  postures?: Record<string, PostureGlyphSpec>;
  /** Optional v0.2 ISOTYPE repeated-mark amount settings. */
  countStyle?: CountStyleSpec;
  /** Optional v0.2 epistemic ink/texture overrides (e.g. url(#hatch) for estimated). */
  inkPatterns?: Partial<Record<EpistemicMark, InkPatternSpec>>;
  /** Optional v0.2 expressive edge styles keyed by meta.edgeKey | kind | semantic. */
  edgeStyles?: Record<string, EdgeStyleSpec>;
  /** Optional v0.2 layout spacing & cardless canvas defaults. */
  layoutHints?: SkinLayoutHints;
  epistemicLabels: Record<EpistemicMark, LocalizedText>;
  /** Explicit disclosures of where the chosen visual metaphor breaks down. */
  metaphorNonClaims: LocalizedText[];
  uiStrings?: Record<string, LocalizedText>;
}

export interface EpistemicInkStyle {
  mark: EpistemicMark;
  defaultLabel: string;
  dash: string;
  width: number;
  fillOpacity: number;
}

export const EPISTEMIC_INK_STYLE: Record<EpistemicMark, EpistemicInkStyle> = {
  measured: { mark: 'measured', defaultLabel: 'Measured', dash: 'none', width: 3.2, fillOpacity: 0.94 },
  reported: { mark: 'reported', defaultLabel: 'Reported', dash: 'none', width: 1.9, fillOpacity: 0.5 },
  estimated: { mark: 'estimated', defaultLabel: 'Estimated', dash: '7 4', width: 2.1, fillOpacity: 0.34 },
  modelled: { mark: 'modelled', defaultLabel: 'Modelled / Assumed', dash: '2 5', width: 2.1, fillOpacity: 0.2 },
  gap: { mark: 'gap', defaultLabel: 'Unknown / Gap', dash: '3 6', width: 1.7, fillOpacity: 0.06 },
};

const VALID_EPISTEMIC_MARKS = new Set<EpistemicMark>(['measured', 'reported', 'estimated', 'modelled', 'gap']);
const VALID_LAYOUT_MODES = new Set(['cascade-tb', 'flow-lr', 'stacked-cards', 'strip-lr', 'strip-tb']);
const UNSAFE_SVG_PATTERN = /<\s*script\b|javascript:|on[a-z]+\s*=|<\s*foreignObject\b/i;

export function resolveEpistemicMark(item: {
  confidence?: ConfidenceLevel;
  meta?: Record<string, unknown>;
}): EpistemicMark {
  const explicit = item.meta?.epistemicMark;
  if (typeof explicit === 'string' && VALID_EPISTEMIC_MARKS.has(explicit as EpistemicMark)) {
    return explicit as EpistemicMark;
  }
  switch (item.confidence) {
    case 'observed':
      return 'measured';
    case 'surveyed':
      return 'reported';
    case 'estimated':
      return 'estimated';
    case 'unknown':
    default:
      return 'gap';
  }
}

export function resolveMarkSpec(skin: VisualSkin, node: GraphNode): { key: string; spec: MarkGlyphSpec } | null {
  if (!skin.marks) return null;
  const markKey = typeof node.meta?.markKey === 'string' ? node.meta.markKey : undefined;
  if (markKey && skin.marks[markKey]) return { key: markKey, spec: skin.marks[markKey]! };
  if (node.kind && skin.marks[node.kind]) return { key: node.kind, spec: skin.marks[node.kind]! };
  if (node.archetype && skin.marks[node.archetype]) return { key: node.archetype, spec: skin.marks[node.archetype]! };
  return null;
}

export function resolvePostureSpec(skin: VisualSkin, node: GraphNode): { key: string; spec: PostureGlyphSpec } | null {
  if (!skin.postures) return null;
  const postureKey = typeof node.meta?.posture === 'string' ? node.meta.posture : undefined;
  if (postureKey && skin.postures[postureKey]) return { key: postureKey, spec: skin.postures[postureKey]! };
  return null;
}

export function resolveEdgeStyle(skin: VisualSkin, edge: GraphEdge): EdgeStyleSpec | null {
  if (!skin.edgeStyles) return null;
  const edgeKey = typeof edge.meta?.edgeKey === 'string' ? edge.meta.edgeKey : undefined;
  if (edgeKey && skin.edgeStyles[edgeKey]) return skin.edgeStyles[edgeKey]!;
  if (edge.kind && skin.edgeStyles[edge.kind]) return skin.edgeStyles[edge.kind]!;
  if (edge.semantic && skin.edgeStyles[edge.semantic]) return skin.edgeStyles[edge.semantic]!;
  return null;
}

/**
 * Returns true only when the graph carries real simulation metadata
 * (`simControls` or node `initialStock`/`inflowRate`) so static ontology
 * graphs never display meaningless stock-flow bars or dead play buttons.
 */
export function isSimulationDoc(doc: HahaDoc<GraphPayload>): boolean {
  if (doc.envelope.meta?.hasSim === false) return false;
  if (Array.isArray(doc.envelope.meta?.simControls) && doc.envelope.meta.simControls.length > 0) return true;
  return doc.payload.nodes.some(
    (n) => typeof n.meta?.initialStock === 'number' || typeof n.meta?.inflowRate === 'number'
  );
}

export function resolveText(
  value: string | LocalizedText | undefined,
  locale: string,
  fallbackLocale = 'en'
): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  const direct = value[locale];
  if (typeof direct === 'string' && direct.length > 0) return direct;
  const fallback = value[fallbackLocale];
  if (typeof fallback === 'string' && fallback.length > 0) return fallback;
  const first = Object.values(value).find((v) => typeof v === 'string' && v.length > 0);
  return first ?? '';
}

export function validateVisualSkin(skin: unknown): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!skin || typeof skin !== 'object' || Array.isArray(skin)) {
    return { ok: false, errors: ['Skin must be a non-null JSON object.'] };
  }
  const s = skin as Partial<VisualSkin>;
  if (s.schemaVersion !== '0.1' && s.schemaVersion !== '0.2') {
    errors.push(`schemaVersion must be "0.1" or "0.2" (got ${JSON.stringify(s.schemaVersion)}).`);
  }
  if (!s.id || typeof s.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(s.id)) {
    errors.push(`id must match ^[a-z0-9][a-z0-9-]*$ (got ${JSON.stringify(s.id)}).`);
  }
  if (!Array.isArray(s.availableLocales) || s.availableLocales.length === 0) {
    errors.push('availableLocales must be a non-empty array of locale codes.');
  } else if (!s.defaultLocale || !s.availableLocales.includes(s.defaultLocale)) {
    errors.push(`defaultLocale (${JSON.stringify(s.defaultLocale)}) must appear in availableLocales.`);
  }
  if (!s.layoutMode || !VALID_LAYOUT_MODES.has(s.layoutMode)) {
    errors.push(`layoutMode must be one of cascade-tb | flow-lr | stacked-cards (got ${JSON.stringify(s.layoutMode)}).`);
  }
  if (!s.palette || typeof s.palette !== 'object') {
    errors.push('palette object is required.');
  } else {
    for (const key of ['paper', 'ink', 'soft', 'rule', 'primary', 'fill', 'accent'] as const) {
      if (typeof s.palette[key] !== 'string' || !s.palette[key].trim()) {
        errors.push(`palette.${key} must be a non-empty CSS color string.`);
      }
    }
  }
  if (s.defsSvg !== undefined) {
    if (typeof s.defsSvg !== 'string') {
      errors.push('defsSvg must be a string.');
    } else if (UNSAFE_SVG_PATTERN.test(s.defsSvg)) {
      errors.push('defsSvg contains disallowed executable markup (script/event/foreignObject).');
    }
  }
  if (!s.archetypes || typeof s.archetypes !== 'object') {
    errors.push('archetypes map is required.');
  } else {
    for (const [arch, spec] of Object.entries(s.archetypes)) {
      if (!spec || typeof spec.svgBody !== 'string') {
        errors.push(`archetypes.${arch}.svgBody must be a string.`);
        continue;
      }
      if (UNSAFE_SVG_PATTERN.test(spec.svgBody)) {
        errors.push(`archetypes.${arch}.svgBody contains disallowed executable markup (script/event/foreignObject).`);
      }
    }
  }
  if (s.marks && typeof s.marks === 'object') {
    for (const [key, spec] of Object.entries(s.marks)) {
      if (!spec || typeof spec.svgBody !== 'string') {
        errors.push(`marks.${key}.svgBody must be a string.`);
        continue;
      }
      if (UNSAFE_SVG_PATTERN.test(spec.svgBody)) {
        errors.push(`marks.${key}.svgBody contains disallowed executable markup (script/event/foreignObject).`);
      }
    }
  }
  if (s.postures && typeof s.postures === 'object') {
    for (const [key, spec] of Object.entries(s.postures)) {
      if (!spec || typeof spec.svgBody !== 'string') {
        errors.push(`postures.${key}.svgBody must be a string.`);
        continue;
      }
      if (UNSAFE_SVG_PATTERN.test(spec.svgBody)) {
        errors.push(`postures.${key}.svgBody contains disallowed executable markup (script/event/foreignObject).`);
      }
    }
  }
  if (!Array.isArray(s.metaphorNonClaims) || s.metaphorNonClaims.length === 0) {
    errors.push('metaphorNonClaims must declare at least one honest limit of the visual metaphor.');
  }
  return { ok: errors.length === 0, errors };
}

export interface SemioticsAuditResult {
  ok: boolean;
  warnings: string[];
  missingTranslations: Array<{ path: string; locale: string }>;
  cvdCollisions: Array<{ keys: [string, string] }>;
}

/**
 * Lightweight semiotic check over a VisualSkin:
 * - every mark/posture carries a legendLabel in defaultLocale
 * - flags marks sharing identical svgBody (colour-only CVD collision)
 * - checks metaphorNonClaims in defaultLocale
 * - reports missing locale translations transparently
 */
export function auditVisualSkinSemiotics(skin: VisualSkin): SemioticsAuditResult {
  const warnings: string[] = [];
  const missingTranslations: SemioticsAuditResult['missingTranslations'] = [];
  const cvdCollisions: SemioticsAuditResult['cvdCollisions'] = [];
  const def = skin.defaultLocale;

  const checkLoc = (path: string, value: LocalizedText | undefined) => {
    if (!value || !value[def]?.trim()) {
      warnings.push(`Missing defaultLocale ("${def}") label at ${path}.`);
      return;
    }
    for (const loc of skin.availableLocales) {
      if (!value[loc]?.trim()) missingTranslations.push({ path, locale: loc });
    }
  };

  const seenSvg = new Map<string, string>();
  for (const [key, spec] of Object.entries(skin.marks ?? {})) {
    checkLoc(`marks.${key}.legendLabel`, spec.legendLabel);
    const norm = spec.svgBody.replace(/\s+/g, ' ').trim();
    const prev = seenSvg.get(norm);
    if (prev) {
      cvdCollisions.push({ keys: [prev, key] });
      warnings.push(`CVD risk: marks "${prev}" and "${key}" share identical silhouette svgBody.`);
    } else {
      seenSvg.set(norm, key);
    }
  }
  for (const [key, spec] of Object.entries(skin.postures ?? {})) {
    checkLoc(`postures.${key}.legendLabel`, spec.legendLabel);
  }
  for (const [key, loc] of Object.entries(skin.epistemicLabels ?? {})) {
    checkLoc(`epistemicLabels.${key}`, loc);
  }
  skin.metaphorNonClaims.forEach((nc, i) => checkLoc(`metaphorNonClaims[${i}]`, nc));

  return {
    ok: warnings.length === 0,
    warnings,
    missingTranslations,
    cvdCollisions,
  };
}

export interface HumanLabelIssue {
  path: string;
  text: string;
  reason: 'internal_id' | 'snake_case_token' | 'debug_value' | 'raw_metric_code';
  match: string;
}

export interface HumanLabelAuditResult {
  ok: boolean;
  checkedCount: number;
  issues: HumanLabelIssue[];
}

const HUMAN_LABEL_RULES: Array<{
  reason: HumanLabelIssue['reason'];
  pattern: RegExp;
}> = [
  // Namespace-prefixed IDs like school:demo-03, teacher:t08, chg:foo, mod:bar (excludes times like 10:30 or ratios like 1:33)
  { reason: 'internal_id', pattern: /\b[a-z][a-z0-9_-]{1,}:[a-z][a-z0-9._-]+\b/ },
  // snake_case enum/code tokens like world_changed, out_of_field, part_of
  { reason: 'snake_case_token', pattern: /\b[a-z][a-z0-9]*_[a-z0-9_]+\b/ },
  // Unrendered debug literals
  { reason: 'debug_value', pattern: /\b(?:NaN|undefined|null|\[object Object\])\b/ },
  // Raw staffing/schema shorthand in plain prose
  { reason: 'raw_metric_code', pattern: /\b(?:FTE|isPartOf|ontologyTermId|rateKind|epistemicMark)\b/ },
];

/**
 * Pure gate rejecting developer/internal labels (namespaced IDs, snake_case tokens,
 * debug literals, raw schema shorthand) inside human-facing UI strings.
 */
export function auditHumanLabels(entries: ReadonlyArray<{ path: string; text: string }>): HumanLabelAuditResult {
  const issues: HumanLabelIssue[] = [];
  let checkedCount = 0;
  for (const entry of entries) {
    const text = entry.text.trim();
    if (!text) continue;
    checkedCount += 1;
    for (const rule of HUMAN_LABEL_RULES) {
      const m = text.match(rule.pattern);
      if (m) {
        issues.push({ path: entry.path, text, reason: rule.reason, match: m[0] });
      }
    }
  }
  return { ok: issues.length === 0, checkedCount, issues };
}

/** Collects all human-facing localized strings declared on a VisualSkin for leak auditing. */
export function collectSkinHumanLabels(skin: VisualSkin): Array<{ path: string; text: string }> {
  const out: Array<{ path: string; text: string }> = [];
  const pushLoc = (path: string, loc: LocalizedText | undefined) => {
    if (!loc) return;
    for (const [lang, text] of Object.entries(loc)) {
      if (typeof text === 'string') out.push({ path: `${path}.${lang}`, text });
    }
  };
  pushLoc('title', skin.title);
  pushLoc('description', skin.description);
  for (const [k, v] of Object.entries(skin.archetypes ?? {})) pushLoc(`archetypes.${k}.legendLabel`, v?.legendLabel);
  for (const [k, v] of Object.entries(skin.marks ?? {})) pushLoc(`marks.${k}.legendLabel`, v?.legendLabel);
  for (const [k, v] of Object.entries(skin.postures ?? {})) {
    pushLoc(`postures.${k}.legendLabel`, v?.legendLabel);
    pushLoc(`postures.${k}.badgeText`, v?.badgeText);
  }
  for (const [k, v] of Object.entries(skin.edgeStyles ?? {})) pushLoc(`edgeStyles.${k}.legendLabel`, v?.legendLabel);
  for (const [k, v] of Object.entries(skin.epistemicLabels ?? {})) pushLoc(`epistemicLabels.${k}`, v);
  for (const [k, v] of Object.entries(skin.uiStrings ?? {})) pushLoc(`uiStrings.${k}`, v);
  skin.metaphorNonClaims.forEach((nc, i) => pushLoc(`metaphorNonClaims[${i}]`, nc));
  return out;
}

export interface VisualTermCheckResult {
  ok: boolean;
  checkedCount: number;
  unknownTerms: Array<{ targetId: string; field: string; termId: string }>;
  ungroundedNodes: string[];
}

/**
 * Verifies every ontologyTermId and modelingRefs[] on a visual GraphDoc resolves
 * against the supplied canonical ontology/glossary ID set. Fails loudly on drift.
 */
export function validateVisualDocTerms(
  doc: HahaDoc<GraphPayload>,
  knownTermIds: ReadonlySet<string>,
  options: { requireAllNodesGrounded?: boolean } = {}
): VisualTermCheckResult {
  const unknownTerms: VisualTermCheckResult['unknownTerms'] = [];
  const ungroundedNodes: string[] = [];
  let checkedCount = 0;

  const checkOne = (targetId: string, field: string, termId: string) => {
    checkedCount += 1;
    if (!knownTermIds.has(termId)) {
      unknownTerms.push({ targetId, field, termId });
    }
  };

  for (const node of doc.payload.nodes) {
    const termId = node.meta?.ontologyTermId;
    if (typeof termId === 'string' && termId.trim()) {
      checkOne(node.id, 'meta.ontologyTermId', termId.trim());
    } else if (options.requireAllNodesGrounded) {
      ungroundedNodes.push(node.id);
    }
    const modelingRefs = node.meta?.modelingRefs;
    if (Array.isArray(modelingRefs)) {
      for (const ref of modelingRefs) {
        if (typeof ref === 'string' && ref.trim()) {
          checkOne(node.id, 'meta.modelingRefs', ref.trim());
        }
      }
    }
  }

  for (const edge of doc.payload.edges) {
    const termId = edge.meta?.ontologyTermId;
    if (typeof termId === 'string' && termId.trim()) {
      checkOne(edge.id, 'meta.ontologyTermId', termId.trim());
    }
  }

  const ok = unknownTerms.length === 0 && ungroundedNodes.length === 0;
  return { ok, checkedCount, unknownTerms, ungroundedNodes };
}

/**
 * Collects local glossary term IDs declared directly on doc.envelope.meta.ontologyTerms
 * so standalone docs can bundle their domain glossary alongside global Arena IDs.
 */
export function collectDeclaredTermIds(doc: HahaDoc<GraphPayload>, externalTermIds: Iterable<string> = []): Set<string> {
  const out = new Set<string>(externalTermIds);
  const terms = doc.envelope.meta?.ontologyTerms;
  if (Array.isArray(terms)) {
    for (const item of terms) {
      if (typeof item === 'string' && item.trim()) out.add(item.trim());
      else if (item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string') {
        out.add((item as { id: string }).id.trim());
      }
    }
  } else if (terms && typeof terms === 'object') {
    for (const key of Object.keys(terms)) out.add(key);
  }
  return out;
}
