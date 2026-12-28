import { describe, expect, it } from 'vitest';
import {
  INVARIANT_PRESETS,
  computeModuleBlastRadius,
  createStarterAdr,
  evaluateArchitectureRules,
  normalizeAdr,
  validateAdr,
  validateModulePaths,
} from '../src/cartridges/placid-sdlc/archWorkbench.js';
import type { GraphPayload } from '../src/core/payloads.js';

const sampleGraph: GraphPayload = {
  kind: 'graph',
  nodes: [
    { id: 'mod:core', label: 'Core Engine', kind: 'module', meta: { path: 'src/core/patch.ts' } },
    { id: 'mod:cycle', label: 'Cycle Engine', kind: 'module', meta: { path: 'src/cartridges/placid-sdlc/cycle.ts' } },
    { id: 'mod:ui', label: 'RoleCyclePanel', kind: 'component', meta: { path: 'src/web/components/RoleCyclePanel.tsx' } },
  ],
  edges: [
    { id: 'e1', from: 'mod:core', to: 'mod:cycle', kind: 'depends_on' },
    { id: 'e2', from: 'mod:cycle', to: 'mod:ui', kind: 'renders' },
  ],
};

describe('archWorkbench engine', () => {
  it('validates starter and complete ADRs', () => {
    const starter = createStarterAdr('Offline Export Receipts');
    expect(starter.id).toBe('adr:offline-export-receipts');
    expect(starter.status).toBe('proposed');
    expect(validateAdr(starter).ok).toBe(false);
    expect(validateAdr(starter).warnings.length).toBeGreaterThanOrEqual(2);

    const complete = normalizeAdr({
      ...starter,
      status: 'accepted',
      decision: 'Emit deterministic SHA-256 receipts.',
      consequences: 'Adds slight IO overhead but enables offline audits.',
    });
    expect(complete.status).toBe('accepted');
    expect(validateAdr(complete).ok).toBe(true);
  });

  it('matches module paths against graph nodes by id, label, meta path, or substring', () => {
    const results = validateModulePaths(sampleGraph, [
      'mod:core',
      'Cycle Engine',
      'src/web/components/RoleCyclePanel.tsx',
      'placid-sdlc',
      'nonexistent/file.ts',
    ]);
    expect(results.map((r) => r.matchKind)).toEqual([
      'exact_id',
      'exact_label',
      'meta_path',
      'substring',
      'none',
    ]);
    expect(results.filter((r) => r.matched).length).toBe(4);
  });

  it('computes module blast radius using lattice impact query and caps depth at 5', () => {
    const blast = computeModuleBlastRadius(sampleGraph, 'src/cartridges/placid-sdlc/cycle.ts', 99);
    expect(blast).not.toBeNull();
    expect(blast!.upstream.length).toBe(1);
    expect(blast!.downstream.length).toBe(1);
    expect(computeModuleBlastRadius(sampleGraph, 'missing/path.ts')).toBeNull();
    expect(INVARIANT_PRESETS.length).toBeGreaterThan(0);
  });

  it('evaluates a clean graph as solid', () => {
    const report = evaluateArchitectureRules(sampleGraph, ['src/cartridges/placid-sdlc/cycle.ts']);
    expect(report.verdict).toBe('solid');
    expect(report.failedCount).toBe(0);
    expect(report.scorePct).toBe(100);
  });

  it('detects self-loops, dangling edges, cycles, rule violations, and unmatched modules', () => {
    const badGraph: GraphPayload = {
      kind: 'graph',
      nodes: [
        { id: 'a', label: 'A', kind: 'module' },
        { id: 'b', label: 'B', kind: 'module' },
      ],
      edges: [
        { id: 'self', from: 'a', to: 'a', kind: 'depends_on' },
        { id: 'cyc1', from: 'a', to: 'b', kind: 'depends_on' },
        { id: 'cyc2', from: 'b', to: 'a', kind: 'rule_violation' },
        { id: 'dang', from: 'a', to: 'ghost', kind: 'depends_on' },
      ],
    };
    const report = evaluateArchitectureRules(badGraph, ['missing.ts']);
    expect(report.verdict).toBe('violated');
    expect(report.failedCount).toBe(5);
    expect(report.results.find((r) => r.id === 'no-self-loops')?.passed).toBe(false);
    expect(report.results.find((r) => r.id === 'no-dangling-edges')?.passed).toBe(false);
    expect(report.results.find((r) => r.id === 'no-cycles')?.passed).toBe(false);
    expect(report.results.find((r) => r.id === 'no-rule-violations')?.passed).toBe(false);
    expect(report.results.find((r) => r.id === 'impacted-modules-grounded')?.passed).toBe(false);
  });
});
