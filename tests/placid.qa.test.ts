import { describe, expect, it } from 'vitest';
import { createStarterDecisionTable } from '../src/cartridges/placid-sdlc/baWorkbench.js';
import {
  normalizeQaCases,
  seedQaCasesFromBa,
  summarizeQaMatrix,
} from '../src/cartridges/placid-sdlc/qaWorkbench.js';

describe('qaWorkbench engine', () => {
  it('seeds test cases from BA acceptance criteria and decision table rows', () => {
    const dt = createStarterDecisionTable();
    const cases = seedQaCasesFromBa({
      acceptanceCriteria: [
        'WHEN a user saves, THE system SHALL emit a receipt.',
        'IF invalid THEN THE system SHALL block advancing.',
      ],
      decisionTable: dt,
    });
    expect(cases.length).toBe(2 + dt.rules.length);
    expect(cases.filter((c) => c.source === 'criteria').length).toBe(2);
    expect(cases.filter((c) => c.source === 'decision_table').length).toBe(dt.rules.length);
    expect(cases[0]?.id).toBe('tc:ac-1');
    expect(cases[2]?.id).toBe('tc:dt-r1');
  });

  it('preserves existing statuses and manual cases when re-seeding from BA', () => {
    const initial = [
      { id: 'tc:ac-1', title: 'Old AC', source: 'criteria' as const, status: 'pass' as const },
      { id: 'tc:m-1', title: 'Manual exploratory check', source: 'manual' as const, status: 'fail' as const },
    ];
    const reseeded = seedQaCasesFromBa(
      {
        acceptanceCriteria: ['WHEN updated, THE system SHALL preserve pass status.'],
        decisionTable: undefined,
      },
      initial
    );
    expect(reseeded.find((c) => c.id === 'tc:ac-1')?.status).toBe('pass');
    expect(reseeded.find((c) => c.id === 'tc:ac-1')?.title).toBe('WHEN updated, THE system SHALL preserve pass status.');
    expect(reseeded.find((c) => c.id === 'tc:m-1')?.status).toBe('fail');
  });

  it('summarizes coverage, failure blocking, and normalizes persisted arrays', () => {
    const normalized = normalizeQaCases([
      { id: 'tc:ac-1', title: 'AC 1', source: 'criteria', status: 'pass' },
      { id: 'tc:ac-2', title: 'AC 2', source: 'criteria', status: 'fail' },
      { title: '' }, // dropped
    ]);
    expect(normalized.length).toBe(2);
    const summary = summarizeQaMatrix(normalized, ['AC 1', 'AC 2']);
    expect(summary.passed).toBe(1);
    expect(summary.failed).toBe(1);
    expect(summary.coveragePct).toBe(50);
    expect(summary.hasFailure).toBe(true);
    expect(summary.allPassing).toBe(false);
  });
});
