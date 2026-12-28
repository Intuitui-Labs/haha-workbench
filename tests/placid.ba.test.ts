import { describe, expect, it } from 'vitest';
import {
  PROCESS_PRESETS,
  buildRequirementRtm,
  createStarterDecisionTable,
  evaluateDecisionTable,
  lintEarsCriteria,
  parseProcessFlow,
  type RequirementData,
} from '../src/cartridges/placid-sdlc/index.js';

describe('BA Workbench Engine (pure TS, zero deps)', () => {
  it('lints EARS acceptance criteria accurately', () => {
    const res = lintEarsCriteria([
      'WHEN a user clicks export, THE system SHALL emit a SHA-256 receipt.',
      'IF the input is empty THEN THE system SHALL show an inline warning.',
      'WHILE offline, THE workbench SHALL persist changes in localStorage.',
      'Make it fast and clean',
    ]);
    expect(res).toHaveLength(4);
    expect(res[0]?.pattern).toBe('event_driven');
    expect(res[1]?.pattern).toBe('unwanted');
    expect(res[2]?.pattern).toBe('state_driven');
    expect(res[3]?.ok).toBe(false);
    expect(res[3]?.pattern).toBe('unmatched');
  });

  it('evaluates first-hit decision tables with wildcards, equality, and numeric comparisons', () => {
    const table = createStarterDecisionTable('Routing');
    const r1 = evaluateDecisionTable(table, { priority: 'p0', hasTests: 'true' });
    expect(r1.matchedRuleId).toBe('r1');
    expect(r1.outputs).toEqual({ route: 'ops', gateDecision: 'fast_track' });

    const r2 = evaluateDecisionTable(table, { priority: 'p0', hasTests: 'false' });
    expect(r2.matchedRuleId).toBe('r2');
    expect(r2.outputs.route).toBe('qa');

    const r4 = evaluateDecisionTable(table, { priority: 'p2', hasTests: 'false' });
    expect(r4.matchedRuleId).toBe('r4');
    expect(r4.outputs.gateDecision).toBe('needs_evidence');

    const numeric = evaluateDecisionTable(
      {
        name: 'Risk',
        hitPolicy: 'first',
        inputColumns: ['score'],
        outputColumns: ['level'],
        rules: [
          { id: 'high', inputs: { score: '>= 80' }, outputs: { level: 'critical' } },
          { id: 'low', inputs: { score: '*' }, outputs: { level: 'normal' } },
        ],
      },
      { score: '92' }
    );
    expect(numeric.matchedRuleId).toBe('high');
    expect(numeric.outputs.level).toBe('critical');
  });

  it('parses AS-IS / TO-BE Mermaid flowchart presets cleanly', () => {
    const parsed = parseProcessFlow(PROCESS_PRESETS['as-is-to-be']!.source);
    expect(parsed.nodes.length).toBeGreaterThanOrEqual(6);
    expect(parsed.edges.length).toBeGreaterThanOrEqual(7);
    expect(parsed.edges.some((e) => e.label === 'approved')).toBe(true);
    expect(parsed.edges.some((e) => e.label === 'fail')).toBe(true);
  });

  it('computes live RTM coverage and missing gaps', () => {
    const data: RequirementData = {
      title: 'Offline receipts',
      summary: '',
      activeRole: 'ba',
      round: 1,
      status: 'active',
      goal: 'Export deterministic receipts offline',
      kpis: ['100% hash match'],
      priority: 'p0',
      scopeApproved: true,
      acceptanceCriteria: ['WHEN export runs, THE system SHALL emit a receipt.'],
      businessRules: ['Must work offline'],
      impactedModules: ['src/export/htmlExport.ts'],
      invariants: ['Zero network calls'],
      implementationNotes: '',
      changedFiles: [],
      commitRef: '',
      verificationEvidence: [],
      qaPassed: false,
      releaseNotes: '',
      feedback: '',
      history: [],
    };
    const rtm = buildRequirementRtm(data, {
      decisionTable: createStarterDecisionTable(),
      processFlow: PROCESS_PRESETS['as-is-to-be']!.source,
      hasWireframe: false,
    });
    expect(rtm.total).toBe(8);
    expect(rtm.covered).toBe(5);
    expect(rtm.gaps).toContain('BA: Wireframe Sketch');
    expect(rtm.gaps).toContain('Dev: Changed Files');
    expect(rtm.gaps).toContain('QA: Verification Evidence');
  });
});
