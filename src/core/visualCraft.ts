/**
 * Decoupled, Queryable Visual Craft Manifest contract.
 *
 * Links five strictly separate layers without collapsing them:
 *   1. Skeleton & Standard Notations (data model + formal standards)
 *   2. Spatial Composition         (domain metaphor + arrangement rationale)
 *   3. Dressing & Human Language   (SVG/skin pack + leak-checked copy)
 *   4. Nested Temporality          (calendar/cyclic scale + bitemporal refs + rationale)
 *   5. Motion / Playback Clock     (none | ambient_only | data_driven, decoupled from time)
 *
 * Honest boundary: automated validation verifies structure, separation, linkage,
 * consistency, and non-placeholder rationales — NOT visual beauty or human meaning.
 *
 * ZERO external runtime dependencies and ZERO domain-specific vocabulary.
 */
import {
  isTemporalLevel,
  validateTemporalScale,
  type DomainCycleSpec,
  type TemporalLevel,
} from './temporalScale.js';

export type SpatialArchetype =
  | 'floor_plan'
  | 'split_corridor'
  | 'capacity_boundary'
  | 'concentric_orbit'
  | 'side_by_side_layers'
  | 'timeline_strip'
  | 'flow_network'
  | 'custom_map';

export type VisualRendererKind = 'svg_inline' | 'svg_skin_scene' | 'canvas' | 'html_scene';
export type TemporalMode = 'static' | 'snapshot_compare' | 'continuous_nested' | 'bitemporal_events';
export type MotionMode = 'none' | 'ambient_only' | 'data_driven';
export type VisualReviewStatus = 'draft' | 'needs_human_review' | 'human_approved';

export interface DesignRationale {
  whyChosen: string;
  preserves: string[];
  doesNotClaim: string[];
  rejectedAlternative: string;
}

export interface VisualCraftManifest {
  schemaVersion: '0.1';
  id: string;
  title: string;
  /** Canonical data/skeleton file path (must remain separate from dressed artifactPath). */
  skeletonRef: string;
  /** Standard notations/specifications grounding the skeleton (e.g. ISCED, CASE, BPMN, UML, UIS). */
  notationRefs: string[];
  spatial: {
    metaphor: string;
    archetype: SpatialArchetype;
    regions: string[];
    rationale: DesignRationale;
  };
  dressing: {
    renderer: VisualRendererKind;
    artifactPath: string;
    skinId?: string;
    humanLabelCheckRequired: boolean;
    rationale: DesignRationale;
  };
  temporality: {
    mode: TemporalMode;
    activeLevels: TemporalLevel[];
    domainCycles?: DomainCycleSpec[];
    linkedChangeEventIds?: string[];
    rationale: DesignRationale;
  };
  motion: {
    mode: MotionMode;
    enabled: boolean;
    /** Required ONLY when mode === 'data_driven'; must appear in temporality.activeLevels. */
    boundTimeLevel?: TemporalLevel;
    playbackDurationSec?: number;
    loop?: boolean;
    reducedMotionFallback: string;
    ambientNotes?: string;
    rationale: DesignRationale;
  };
  review: {
    status: VisualReviewStatus;
    reviewer?: string;
    reviewedAt?: string;
    openQuestions?: string[];
  };
}

export interface VisualCraftValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
}

const PLACEHOLDER_PATTERN = /^(?:todo|tbd|n\/a|none|placeholder|same|looks good|better|nice|default|wip|\.\.\.)[.!?]*$/i;
const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const MIN_RATIONALE_LEN = 18;

function checkRationale(path: string, r: DesignRationale | undefined, errors: string[]): void {
  if (!r || typeof r !== 'object') {
    errors.push(`${path} rationale object is required.`);
    return;
  }
  const checkSentence = (field: 'whyChosen' | 'rejectedAlternative') => {
    const val = typeof r[field] === 'string' ? r[field].trim() : '';
    if (!val || PLACEHOLDER_PATTERN.test(val) || val.length < MIN_RATIONALE_LEN) {
      errors.push(`${path}.rationale.${field} must be a specific explanation (>=${MIN_RATIONALE_LEN} chars, no placeholder).`);
    }
  };
  checkSentence('whyChosen');
  checkSentence('rejectedAlternative');

  for (const listField of ['preserves', 'doesNotClaim'] as const) {
    const arr = r[listField];
    if (!Array.isArray(arr) || arr.length === 0 || arr.some((x) => typeof x !== 'string' || x.trim().length < 6 || PLACEHOLDER_PATTERN.test(x.trim()))) {
      errors.push(`${path}.rationale.${listField} must list at least one concrete item (>=6 chars, no placeholder).`);
    }
  }
}

export function validateVisualCraftManifest(manifest: unknown): VisualCraftValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    return { ok: false, errors: ['Manifest must be a non-null JSON object.'], warnings };
  }

  const m = manifest as Partial<VisualCraftManifest>;
  if (m.schemaVersion !== '0.1') {
    errors.push(`schemaVersion must be "0.1" (got ${JSON.stringify(m.schemaVersion)}).`);
  }
  if (!m.id || typeof m.id !== 'string' || !ID_PATTERN.test(m.id)) {
    errors.push(`id must match ^[a-z0-9][a-z0-9-]*$ (got ${JSON.stringify(m.id)}).`);
  }
  if (!m.title || typeof m.title !== 'string' || m.title.trim().length < 3) {
    errors.push('title must be a non-empty human-readable string.');
  }
  if (!m.skeletonRef || typeof m.skeletonRef !== 'string') {
    errors.push('skeletonRef is required (decoupled data/skeleton source).');
  }
  if (!Array.isArray(m.notationRefs) || m.notationRefs.length === 0) {
    errors.push('notationRefs must list at least one standard notation or schema reference.');
  }

  // Spatial
  if (!m.spatial || typeof m.spatial !== 'object') {
    errors.push('spatial section is required.');
  } else {
    if (!m.spatial.metaphor || m.spatial.metaphor.trim().length < 5) {
      errors.push('spatial.metaphor must describe the spatial arrangement.');
    }
    if (!Array.isArray(m.spatial.regions) || m.spatial.regions.length === 0) {
      errors.push('spatial.regions must name at least one spatial region.');
    }
    checkRationale('spatial', m.spatial.rationale, errors);
  }

  // Dressing
  if (!m.dressing || typeof m.dressing !== 'object') {
    errors.push('dressing section is required.');
  } else {
    if (!m.dressing.artifactPath || typeof m.dressing.artifactPath !== 'string') {
      errors.push('dressing.artifactPath is required.');
    } else if (m.skeletonRef && m.dressing.artifactPath === m.skeletonRef) {
      errors.push('dressing.artifactPath must be separate from skeletonRef (do not present raw model data as dressed UI).');
    }
    if (m.dressing.humanLabelCheckRequired !== true) {
      warnings.push('dressing.humanLabelCheckRequired is false — human-facing visuals should normally run label-leak checks.');
    }
    checkRationale('dressing', m.dressing.rationale, errors);
  }

  // Temporality
  let activeLevels: TemporalLevel[] = [];
  if (!m.temporality || typeof m.temporality !== 'object') {
    errors.push('temporality section is required.');
  } else {
    activeLevels = Array.isArray(m.temporality.activeLevels) ? m.temporality.activeLevels : [];
    const tVal = validateTemporalScale({
      activeLevels,
      domainCycles: m.temporality.domainCycles,
    });
    errors.push(...tVal.errors);
    warnings.push(...tVal.warnings);
    if (m.temporality.mode === 'static' && activeLevels.length > 0) {
      errors.push('temporality.mode "static" must have empty activeLevels (use snapshot_compare or continuous_nested if time applies).');
    }
    if (m.temporality.mode !== 'static' && activeLevels.length === 0) {
      errors.push(`temporality.mode "${m.temporality.mode}" requires at least one canonical level in activeLevels.`);
    }
    checkRationale('temporality', m.temporality.rationale, errors);
  }

  // Motion / Playback
  if (!m.motion || typeof m.motion !== 'object') {
    errors.push('motion section is required.');
  } else {
    if (m.motion.mode === 'none' && m.motion.enabled) {
      errors.push('motion.enabled must be false when motion.mode is "none".');
    }
    if (m.motion.mode !== 'none' && !m.motion.enabled) {
      warnings.push(`motion.mode is "${m.motion.mode}" while motion.enabled is false.`);
    }
    if (m.motion.enabled && (!m.motion.reducedMotionFallback || m.motion.reducedMotionFallback.trim().length < 10)) {
      errors.push('motion.reducedMotionFallback must explain the static fallback when animation is enabled.');
    }
    if (m.motion.mode === 'data_driven') {
      if (!m.motion.boundTimeLevel || !isTemporalLevel(m.motion.boundTimeLevel)) {
        errors.push('motion.mode "data_driven" requires a canonical boundTimeLevel.');
      } else if (!activeLevels.includes(m.motion.boundTimeLevel)) {
        errors.push(`motion.boundTimeLevel ("${m.motion.boundTimeLevel}") must appear in temporality.activeLevels.`);
      }
      if (typeof m.motion.playbackDurationSec !== 'number' || m.motion.playbackDurationSec <= 0) {
        errors.push('motion.mode "data_driven" requires playbackDurationSec > 0.');
      }
    }
    if (m.motion.mode === 'ambient_only' && m.motion.boundTimeLevel !== undefined) {
      errors.push('motion.mode "ambient_only" must not set boundTimeLevel (decorative motion ≠ temporal data rate).');
    }
    if (m.temporality?.mode === 'continuous_nested' && m.motion.mode === 'none') {
      warnings.push('static_temporal_scene: continuous_nested temporality declared with motion.mode "none" — confirm intentional.');
    }
    checkRationale('motion', m.motion.rationale, errors);
  }

  // Human review escalation boundary
  if (!m.review || typeof m.review !== 'object') {
    errors.push('review section is required.');
  } else if (m.review.status === 'human_approved') {
    if (!m.review.reviewer || m.review.reviewer.trim().length < 2) {
      errors.push('review.status "human_approved" requires reviewer attribution (agents cannot self-approve visual meaning).');
    }
    if (!m.review.reviewedAt || !/^\d{4}-\d{2}-\d{2}/.test(m.review.reviewedAt)) {
      errors.push('review.status "human_approved" requires ISO date reviewedAt (YYYY-MM-DD).');
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

export interface VisualCraftQuery {
  reviewStatus?: VisualReviewStatus;
  motionMode?: MotionMode;
  temporalLevel?: TemporalLevel;
  temporalMode?: TemporalMode;
  spatialArchetype?: SpatialArchetype;
  notationRef?: string;
}

/** Query visual craft manifests across decoupled layers (motion, time scale, notation, review state). */
export function queryVisualManifests(
  manifests: ReadonlyArray<VisualCraftManifest>,
  filter: VisualCraftQuery = {}
): VisualCraftManifest[] {
  return manifests.filter((m) => {
    if (filter.reviewStatus && m.review.status !== filter.reviewStatus) return false;
    if (filter.motionMode && m.motion.mode !== filter.motionMode) return false;
    if (filter.temporalMode && m.temporality.mode !== filter.temporalMode) return false;
    if (filter.temporalLevel && !m.temporality.activeLevels.includes(filter.temporalLevel)) return false;
    if (filter.spatialArchetype && m.spatial.archetype !== filter.spatialArchetype) return false;
    if (filter.notationRef && !m.notationRefs.some((n) => n.toLowerCase().includes(filter.notationRef!.toLowerCase()))) {
      return false;
    }
    return true;
  });
}
