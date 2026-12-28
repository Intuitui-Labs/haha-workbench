import { describe, expect, it } from 'vitest';
import {
  INVARIANT_PRESETS,
  computeModuleBlastRadius,
  createStarterAdr,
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
});
