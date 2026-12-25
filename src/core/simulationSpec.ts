/**
 * Accountable, Machine-Parseable ABM Specification Contract (ODD + VISA + ODD+LLM aligned).
 *
 * Strictly zero external runtime dependencies and ZERO domain-specific vocabulary.
 * Enforces anti-silent-fallback discipline (UNU Sept 2026 simulation audit):
 *   - `onParseOrBoundsError` MUST be `'fail_loudly'` (no hidden defaults like [1, 0.5]!).
 *   - `seed` MUST be a finite integer so runs remain deterministically reproducible.
 *   - `nonClaims` MUST be non-empty.
 *   - Optional `llmBlock` (ODD+LLM) requires explicit model identity, prompt hash,
 *     strict rejection parser policy, and non-determinism warning.
 */
import { isTemporalLevel, type TemporalLevel } from './temporalScale.js';

export interface OddVisaEntitySpec {
  id: string;
  role: string;
  stateVariables: string[];
}

export interface OddVisaSubmodelSpec {
  id: string;
  ruleSummary: string;
  conserves?: string[];
}

export interface OddVisaLlmBlock {
  modelId: string;
  promptHash: string;
  parserPolicy: 'reject_invalid';
  nondeterminismNote: string;
}

export interface OddVisaSpec {
  specVersion: '0.1';
  id: string;
  title: string;
  purpose: string;
  entities: OddVisaEntitySpec[];
  spatialScale: {
    kind: 'grid' | 'network' | 'hypergraph';
    rows?: number;
    cols?: number;
  };
  temporalScale: {
    activeLevels: TemporalLevel[];
    tickUnit: string;
    horizonSteps: number;
  };
  submodels: OddVisaSubmodelSpec[];
  parameters: Record<string, number | string | boolean>;
  seed: number;
  onParseOrBoundsError: 'fail_loudly';
  llmBlock?: OddVisaLlmBlock;
  nonClaims: string[];
}

export function validateOddVisaSpec(raw: unknown): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['Spec must be a non-null object.'] };
  }
  const s = raw as Record<string, unknown>;

  if (s.specVersion !== '0.1') {
    errors.push(`specVersion must be "0.1" (got ${JSON.stringify(s.specVersion)}).`);
  }
  for (const field of ['id', 'title', 'purpose'] as const) {
    if (typeof s[field] !== 'string' || s[field].trim() === '') {
      errors.push(`${field} must be a non-empty string.`);
    }
  }
  if (!Array.isArray(s.entities) || s.entities.length === 0) {
    errors.push('entities must be a non-empty array.');
  } else {
    s.entities.forEach((ent, i) => {
      if (!ent || typeof ent !== 'object') {
        errors.push(`entities[${i}] must be an object.`);
        return;
      }
      const e = ent as Record<string, unknown>;
      if (typeof e.id !== 'string' || e.id.trim() === '') errors.push(`entities[${i}].id required.`);
      if (typeof e.role !== 'string' || e.role.trim() === '') errors.push(`entities[${i}].role required.`);
      if (!Array.isArray(e.stateVariables) || e.stateVariables.length === 0) {
        errors.push(`entities[${i}].stateVariables must be a non-empty array.`);
      }
    });
  }

  const sp = s.spatialScale as Record<string, unknown> | undefined;
  if (!sp || typeof sp !== 'object') {
    errors.push('spatialScale is required.');
  } else {
    if (!['grid', 'network', 'hypergraph'].includes(String(sp.kind))) {
      errors.push(`spatialScale.kind must be grid | network | hypergraph.`);
    }
    if (sp.kind === 'grid') {
      if (typeof sp.rows !== 'number' || !Number.isInteger(sp.rows) || sp.rows < 1) {
        errors.push('spatialScale.rows must be a positive integer for grid.');
      }
      if (typeof sp.cols !== 'number' || !Number.isInteger(sp.cols) || sp.cols < 1) {
        errors.push('spatialScale.cols must be a positive integer for grid.');
      }
    }
  }

  const ts = s.temporalScale as Record<string, unknown> | undefined;
  if (!ts || typeof ts !== 'object') {
    errors.push('temporalScale is required.');
  } else {
    if (!Array.isArray(ts.activeLevels) || ts.activeLevels.length === 0 || !ts.activeLevels.every((lv) => typeof lv === 'string' && isTemporalLevel(lv))) {
      errors.push('temporalScale.activeLevels must contain valid TemporalLevel values.');
    }
    if (typeof ts.tickUnit !== 'string' || ts.tickUnit.trim() === '') {
      errors.push('temporalScale.tickUnit must be a non-empty string.');
    }
    if (typeof ts.horizonSteps !== 'number' || !Number.isInteger(ts.horizonSteps) || ts.horizonSteps < 1) {
      errors.push('temporalScale.horizonSteps must be a positive integer.');
    }
  }

  if (!Array.isArray(s.submodels) || s.submodels.length === 0) {
    errors.push('submodels must be a non-empty array.');
  }

  if (!s.parameters || typeof s.parameters !== 'object' || Array.isArray(s.parameters)) {
    errors.push('parameters must be a record object.');
  }

  if (typeof s.seed !== 'number' || !Number.isInteger(s.seed)) {
    errors.push('seed must be a finite integer for reproducible runs.');
  }

  if (s.onParseOrBoundsError !== 'fail_loudly') {
    errors.push('onParseOrBoundsError must be "fail_loudly" (silent fallbacks are forbidden).');
  }

  if (!Array.isArray(s.nonClaims) || s.nonClaims.length === 0 || s.nonClaims.some((n) => typeof n !== 'string' || n.trim() === '')) {
    errors.push('nonClaims must be a non-empty array of non-empty strings.');
  }

  if (s.llmBlock !== undefined) {
    const lb = s.llmBlock as Record<string, unknown>;
    if (!lb || typeof lb !== 'object') {
      errors.push('llmBlock must be an object when provided.');
    } else {
      if (typeof lb.modelId !== 'string' || lb.modelId.trim() === '') errors.push('llmBlock.modelId required.');
      if (typeof lb.promptHash !== 'string' || lb.promptHash.trim() === '') errors.push('llmBlock.promptHash required.');
      if (lb.parserPolicy !== 'reject_invalid') errors.push('llmBlock.parserPolicy must be "reject_invalid".');
      if (typeof lb.nondeterminismNote !== 'string' || lb.nondeterminismNote.trim() === '') {
        errors.push('llmBlock.nondeterminismNote required.');
      }
    }
  }

  return { ok: errors.length === 0, errors };
}
