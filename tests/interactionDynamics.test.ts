import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  computeSeatAttentionWeights,
  runInteractionSimulation,
  buildSeatGrid,
} from '../src/core/interactionDynamics.js';
import {
  createNestedCursor,
  drillDownCursor,
  drillUpCursor,
  filterByNestedWindow,
  getCursorWindow,
  resolveNestingChain,
} from '../src/core/temporalScale.js';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');

describe('Multi-Scale Interaction, Mobility & Delayed-Feedback Dynamics', () => {
  it('keeps src/core/interactionDynamics.ts strictly domain-free', () => {
    const src = fs.readFileSync(path.join(REPO_ROOT, 'src/core/interactionDynamics.ts'), 'utf8').toLowerCase();
    for (const banned of ['school', 'teacher', 'student', 'classroom', 'chalkboard', 'waste', 'wewa']) {
      expect(src, `leaked domain term "${banned}"`).not.toContain(banned);
    }
  });

  it('interleaves canonical levels and domain cycles into an ordered nesting chain (minute -> period -> day -> week -> month -> term -> year)', () => {
    const chain = resolveNestingChain(
      ['minute', 'day', 'week', 'month', 'year'],
      [
        { id: 'period', label: 'Period (40 min)', parentLevel: 'day', childLevel: 'minute', countPerParent: 8, exact: false, note: '40-min lesson blocks inside a school day.' },
        { id: 'term', label: 'Term', parentLevel: 'year', childLevel: 'month', countPerParent: 3, exact: false, note: 'Approx 4 months per term.' },
      ]
    );
    expect(chain.map((n) => n.id)).toEqual(['minute', 'period', 'day', 'week', 'month', 'term', 'year']);
    expect(chain[0]!.parentId).toBe('period');
    expect(chain[1]!.parentId).toBe('day');
    expect(chain[5]!.parentId).toBe('year');
  });

  it('drills down and back up a nested temporal cursor preserving ancestor selections and filtering events accurately', () => {
    const chain = resolveNestingChain(
      ['minute', 'day', 'week', 'year'],
      [
        { id: 'period', label: 'Period', parentLevel: 'day', childLevel: 'minute', countPerParent: 6, exact: true },
        { id: 'term', label: 'Term', parentLevel: 'year', childLevel: 'week', countPerParent: 3, exact: false, note: '3 school terms' },
      ]
    );
    let cur = createNestedCursor(chain); // starts at coarsest: year
    expect(cur.activeLevelId).toBe('year');
    cur = drillDownCursor(cur, chain, 1, 'term'); // Term 2 (index 1 of 3 -> [1/3, 2/3])
    const wTerm2 = getCursorWindow(cur, chain);
    expect(wTerm2.startFraction).toBeCloseTo(1 / 3, 4);
    expect(wTerm2.endFraction).toBeCloseTo(2 / 3, 4);

    cur = drillDownCursor(cur, chain, 2, 'day');
    expect(cur.selectedIndexByLevel.term).toBe(1); // ancestor preserved!
    expect(cur.selectedIndexByLevel.day).toBe(2);

    const up = drillUpCursor(cur, chain, 'term');
    expect(up.activeLevelId).toBe('term');
    expect(up.selectedIndexByLevel.term).toBe(1);
    expect(up.selectedIndexByLevel.day).toBeUndefined();

    const items = [{ t: 10 }, { t: 50 }, { t: 90 }];
    const filtered = filterByNestedWindow(items, (x) => x.t, wTerm2, 100);
    expect(filtered).toEqual([{ t: 50 }]);
  });

  it('conserves finite attention budget across all seats in every interaction mode', () => {
    const seats = buildSeatGrid(3, 4);
    for (const mode of ['broadcast', 'front_zone', 'circulating_all'] as const) {
      const weights = computeSeatAttentionWeights(seats, 3, 4, mode, 2);
      const sum = weights.reduce((a, b) => a + b, 0);
      expect(sum).toBeCloseTo(1, 8);
      expect(weights.every((w) => w >= 0)).toBe(true);
    }
  });

  it('exposes action-zone lock-in and chronic exclusion under front_zone + fixed seating', () => {
    const res = runInteractionSimulation({
      rows: 3,
      cols: 4,
      mode: 'front_zone',
      mobility: 'fixed',
      sessionsPerDay: 6,
      daysPerWeek: 5,
      totalDays: 20,
      attentionBudgetPerSession: 12,
      missedThreshold: 0.75,
      rapportTauDays: 6,
      neighborContagion: 0.15,
    });
    const kinds = res.patterns.map((p) => p.kind);
    expect(kinds).toContain('action_zone_lock_in');
    expect(kinds).toContain('chronic_exclusion');
    expect(res.final.giniAttention).toBeGreaterThan(0.35);
    // Delayed baseline rapport starts neutral on day 1 and diverges only after elapsed days
    const day1 = res.snapshots[0]!;
    const day20 = res.final;
    const spreadDay1 = Math.max(...day1.participants.map((p) => p.rapportBaseline)) - Math.min(...day1.participants.map((p) => p.rapportBaseline));
    const spreadDay20 = Math.max(...day20.participants.map((p) => p.rapportBaseline)) - Math.min(...day20.participants.map((p) => p.rapportBaseline));
    expect(spreadDay20).toBeGreaterThan(spreadDay1 * 3);
  });

  it('proves seat rotation breaks chronic exclusion even when interaction style remains front_zone', () => {
    const fixed = runInteractionSimulation({
      rows: 3,
      cols: 4,
      mode: 'front_zone',
      mobility: 'fixed',
      sessionsPerDay: 6,
      daysPerWeek: 5,
      totalDays: 20,
      attentionBudgetPerSession: 12,
      missedThreshold: 0.75,
      rapportTauDays: 6,
      neighborContagion: 0.15,
    });
    const rotating = runInteractionSimulation({
      rows: 3,
      cols: 4,
      mode: 'front_zone',
      mobility: 'day_rotate',
      sessionsPerDay: 6,
      daysPerWeek: 5,
      totalDays: 20,
      attentionBudgetPerSession: 12,
      missedThreshold: 0.75,
      rapportTauDays: 6,
      neighborContagion: 0.15,
    });
    expect(rotating.final.giniAttention).toBeLessThan(fixed.final.giniAttention * 0.4);
    expect(rotating.patterns.map((p) => p.kind)).toContain('rotation_equalizer');
  });

  it('contrasts low-dialogue broadcast against circulating_all equity and delayed rapport', () => {
    const broadcast = runInteractionSimulation({
      rows: 3,
      cols: 4,
      mode: 'broadcast',
      mobility: 'fixed',
      sessionsPerDay: 6,
      daysPerWeek: 5,
      totalDays: 20,
      attentionBudgetPerSession: 12,
      missedThreshold: 0.55,
      rapportTauDays: 6,
      neighborContagion: 0.1,
    });
    const circulating = runInteractionSimulation({
      rows: 3,
      cols: 4,
      mode: 'circulating_all',
      mobility: 'fixed',
      sessionsPerDay: 6,
      daysPerWeek: 5,
      totalDays: 20,
      attentionBudgetPerSession: 12,
      missedThreshold: 0.55,
      rapportTauDays: 6,
      neighborContagion: 0.1,
    });
    expect(broadcast.final.meanRapport).toBeLessThan(circulating.final.meanRapport);
    expect(broadcast.patterns.map((p) => p.kind)).toContain('rapport_decay_spiral');
    expect(circulating.patterns.map((p) => p.kind)).toContain('equitable_climate');
  });
});
