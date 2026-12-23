/**
 * Domain-free Visual Skin & Ontology-Term Grounding contract.
 * ZERO external dependencies and ZERO domain-specific vocabulary.
 */
import type { ConfidenceLevel, HahaDoc } from './envelope.js';
import type { GraphPayload, NodeArchetype } from './payloads.js';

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

export interface VisualSkin {
  schemaVersion: '0.1';
  id: string;
  title: LocalizedText;
  description?: LocalizedText;
  defaultLocale: string;
  availableLocales: string[];
  layoutMode: 'cascade-tb' | 'flow-lr' | 'stacked-cards';
  palette: SkinPalette;
  fontDisplay: string;
  fontBody: string;
  archetypes: Partial<Record<NodeArchetype, ArchetypeGlyphSpec>>;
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
  measured: { mark: 'measured', defaultLabel: 'Measured', dash: 'none', width: 3.5, fillOpacity: 0.92 },
  reported: { mark: 'reported', defaultLabel: 'Reported', dash: 'none', width: 1.8, fillOpacity: 0.45 },
  estimated: { mark: 'estimated', defaultLabel: 'Estimated', dash: '7 4', width: 2.2, fillOpacity: 0.28 },
  modelled: { mark: 'modelled', defaultLabel: 'Modelled / Assumed', dash: '2 5', width: 2.2, fillOpacity: 0.16 },
  gap: { mark: 'gap', defaultLabel: 'Unknown / Gap', dash: '3 7', width: 1.6, fillOpacity: 0.04 },
};

const VALID_EPISTEMIC_MARKS = new Set<EpistemicMark>(['measured', 'reported', 'estimated', 'modelled', 'gap']);
const VALID_LAYOUT_MODES = new Set(['cascade-tb', 'flow-lr', 'stacked-cards']);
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
  if (s.schemaVersion !== '0.1') {
    errors.push(`schemaVersion must be "0.1" (got ${JSON.stringify(s.schemaVersion)}).`);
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
  if (!Array.isArray(s.metaphorNonClaims) || s.metaphorNonClaims.length === 0) {
    errors.push('metaphorNonClaims must declare at least one honest limit of the visual metaphor.');
  }
  return { ok: errors.length === 0, errors };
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
