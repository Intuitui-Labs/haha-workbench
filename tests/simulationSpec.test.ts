import { describe, expect, it } from 'vitest';
import { validateOddVisaSpec, type OddVisaSpec } from '../src/core/simulationSpec.js';

const VALID_SPEC: OddVisaSpec = {
  specVersion: '0.1',
  id: 'spatial-interaction-pilot',
  title: 'Spatial Attention & Mobility Pilot',
  purpose: 'Compare broadcast, front-zone, and circulating modes over conserved session attention.',
  entities: [
    { id: 'facilitator', role: 'budget_allocator', stateVariables: ['mode', 'attentionBudget'] },
    { id: 'participant', role: 'seat_occupant', stateVariables: ['seatIndex', 'rapportBaseline', 'engagement'] },
  ],
  spatialScale: { kind: 'grid', rows: 3, cols: 4 },
  temporalScale: { activeLevels: ['minute', 'day', 'week'], tickUnit: 'session', horizonSteps: 20 },
  submodels: [
    { id: 'budget_allocation', ruleSummary: 'Distribute finite per-session attention across seats.', conserves: ['attentionBudget'] },
    { id: 'delayed_rapport', ruleSummary: 'Exponentially smooth daily rapport toward experienced attention.' },
  ],
  parameters: {
    mode: 'front_zone',
    mobility: 'fixed',
    sessionsPerDay: 6,
    daysPerWeek: 5,
    totalDays: 20,
    attentionBudgetPerSession: 12,
    missedThreshold: 0.75,
    rapportTauDays: 5,
    neighborContagion: 0.1,
  },
  seed: 42,
  onParseOrBoundsError: 'fail_loudly',
  nonClaims: ['Stylized mechanism scaffold, not a calibrated predictive forecast.'],
};

describe('OddVisaSpec (ODD + VISA + ODD+LLM aligned)', () => {
  it('accepts a valid deterministic specification', () => {
    const res = validateOddVisaSpec(VALID_SPEC);
    expect(res.ok).toBe(true);
    expect(res.errors).toEqual([]);
  });

  it('negative proof: rejects silent fallback policies (UNU Sept 2026 audit)', () => {
    const bad = { ...VALID_SPEC, onParseOrBoundsError: 'default_zero' };
    const res = validateOddVisaSpec(bad);
    expect(res.ok).toBe(false);
    expect(res.errors.some((e) => e.includes('fail_loudly'))).toBe(true);
  });

  it('negative proof: rejects missing nonClaims or non-integer seed', () => {
    const res = validateOddVisaSpec({ ...VALID_SPEC, nonClaims: [], seed: 3.14 });
    expect(res.ok).toBe(false);
    expect(res.errors.some((e) => e.includes('nonClaims'))).toBe(true);
    expect(res.errors.some((e) => e.includes('seed'))).toBe(true);
  });

  it('enforces ODD+LLM strict parserPolicy when llmBlock is supplied', () => {
    const badLlm = {
      ...VALID_SPEC,
      llmBlock: { modelId: 'gpt-test', promptHash: 'sha256:abc', parserPolicy: 'clamp_default', nondeterminismNote: 'varies' },
    };
    expect(validateOddVisaSpec(badLlm).ok).toBe(false);

    const goodLlm = {
      ...VALID_SPEC,
      llmBlock: { modelId: 'gpt-test', promptHash: 'sha256:abc', parserPolicy: 'reject_invalid', nondeterminismNote: 'provider drift possible' },
    };
    expect(validateOddVisaSpec(goodLlm).ok).toBe(true);
  });
});
