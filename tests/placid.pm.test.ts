import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RICE,
  KPI_PRESETS,
  computeRiceScore,
  normalizePriority,
  normalizeRiceScore,
  validatePmScope,
} from '../src/cartridges/placid-sdlc/pmWorkbench.js';

describe('pmWorkbench engine', () => {
  it('computes RICE score and enforces minimum effort >= 0.5', () => {
    const high = computeRiceScore({ reach: 20, impact: 3, confidence: 100, effort: 2 });
    expect(high.score).toBe(30);
    expect(high.suggestedPriority).toBe('p0');

    const clamped = computeRiceScore({ reach: 5, impact: 1, confidence: 80, effort: 0 });
    expect(clamped.score).toBe(8);
    expect(clamped.suggestedPriority).toBe('p1');

    const low = computeRiceScore({ reach: 2, impact: 0.5, confidence: 50, effort: 2 });
    expect(low.score).toBe(0.3);
    expect(low.suggestedPriority).toBe('p2');
  });

  it('normalizes RICE and priority fallbacks safely', () => {
    expect(normalizeRiceScore(null)).toEqual(DEFAULT_RICE);
    expect(normalizeRiceScore({ reach: 50, impact: 99, confidence: -10, effort: 0 })).toEqual({
      reach: 50,
      impact: 3,
      confidence: 0,
      effort: 0.5,
    });
    expect(normalizePriority('p0')).toBe('p0');
    expect(normalizePriority('urgent')).toBe('p1');
    expect(KPI_PRESETS.length).toBeGreaterThan(0);
  });

  it('blocks approving scope without goal or KPIs and validates priority', () => {
    const bad = validatePmScope({ goal: '', kpis: [], priority: 'invalid', scopeApproved: true });
    expect(bad.ok).toBe(false);
    expect(bad.warnings.length).toBe(3);

    const ok = validatePmScope({
      goal: 'Ship deterministic receipts',
      kpis: ['100% of reqs have KPIs'],
      priority: 'p0',
      scopeApproved: true,
    });
    expect(ok.ok).toBe(true);
    expect(ok.warnings).toEqual([]);
  });
});
