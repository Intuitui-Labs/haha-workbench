/**
 * Pure-TS Product / Project Manager (PM) Mini-Workbench Engine (zero external runtime deps).
 *
 * Powers the interactive PM workspace inside HAHA Workbench:
 *   1. Live RICE prioritization scorer (`computeRiceScore`, `normalizeRiceScore`)
 *   2. Priority normalization & scope approval guard (`validatePmScope`)
 *   3. Starter KPI presets (`KPI_PRESETS`)
 */

export type PmPriority = 'p0' | 'p1' | 'p2';

export interface RiceScoreInput {
  reach: number;
  impact: number;
  /** Percentage 0–100 */
  confidence: number;
  /** Person-weeks (>= 0.5) */
  effort: number;
}

export interface RiceScoreResult {
  score: number;
  suggestedPriority: PmPriority;
  formula: string;
}

export interface PmScopeValidation {
  ok: boolean;
  warnings: string[];
}

export const KPI_PRESETS: readonly string[] = [
  'Time from raw user ask to scoped req < 2 min',
  '100% of active reqs have >= 1 measurable KPI',
  'Zero unverified regressions in CI',
  'Every requirement carries at least one receipt',
];

export const DEFAULT_RICE: RiceScoreInput = {
  reach: 10,
  impact: 2,
  confidence: 80,
  effort: 1,
};

function clampFinite(v: unknown, fallback: number, min: number, max: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function normalizePriority(raw: unknown): PmPriority {
  if (raw === 'p0' || raw === 'p1' || raw === 'p2') return raw;
  return 'p1';
}

export function normalizeRiceScore(raw: unknown): RiceScoreInput {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_RICE };
  const obj = raw as Record<string, unknown>;
  return {
    reach: clampFinite(obj.reach, DEFAULT_RICE.reach, 0, 1_000_000),
    impact: clampFinite(obj.impact, DEFAULT_RICE.impact, 0.25, 3),
    confidence: clampFinite(obj.confidence, DEFAULT_RICE.confidence, 0, 100),
    effort: clampFinite(obj.effort, DEFAULT_RICE.effort, 0.5, 1000),
  };
}

export function computeRiceScore(input: RiceScoreInput): RiceScoreResult {
  const reach = clampFinite(input.reach, 0, 0, 1_000_000);
  const impact = clampFinite(input.impact, 0.25, 0.25, 3);
  const confidence = clampFinite(input.confidence, 0, 0, 100);
  const effort = Math.max(0.5, clampFinite(input.effort, 1, 0.5, 1000));
  const rawScore = (reach * impact * (confidence / 100)) / effort;
  const score = Math.round(rawScore * 10) / 10;
  const suggestedPriority: PmPriority = score >= 15 ? 'p0' : score >= 5 ? 'p1' : 'p2';
  return {
    score,
    suggestedPriority,
    formula: `(${reach} × ${impact} × ${confidence}%) ÷ ${effort} = ${score}`,
  };
}

export function validatePmScope(input: {
  goal: string;
  kpis: readonly string[];
  priority: string;
  scopeApproved: boolean;
}): PmScopeValidation {
  const warnings: string[] = [];
  if (input.priority !== 'p0' && input.priority !== 'p1' && input.priority !== 'p2') {
    warnings.push(`Priority "${input.priority}" should be p0, p1, or p2.`);
  }
  const hasGoal = input.goal.trim().length > 0;
  const hasKpi = input.kpis.some((k) => k.trim().length > 0);
  if (input.scopeApproved && !hasGoal) {
    warnings.push('Scope Approved requires a Goal / Problem Statement.');
  }
  if (input.scopeApproved && !hasKpi) {
    warnings.push('Scope Approved requires at least one measurable KPI.');
  }
  return { ok: warnings.length === 0, warnings };
}
