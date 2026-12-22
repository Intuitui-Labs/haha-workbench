import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { IArchRulePort } from '../../src/ports/IArchRulePort.js';
import { ArchUnitTSAdapter } from './ArchUnitTSAdapter.js';
import { DependencyCruiserAdapter } from './DependencyCruiserAdapter.js';

describe('Dual-Port L4 Architecture Verification (ArchUnitTS vs. dependency-cruiser)', () => {
  const repoRoot = path.resolve('.');
  const adapters: IArchRulePort[] = [new ArchUnitTSAdapter(), new DependencyCruiserAdapter()];

  it('runs both independent adapters over the real repo and confirms full agreement', async () => {
    const reports = await Promise.all(adapters.map((a) => a.runAll(repoRoot)));
    const [arch, dep] = reports as [typeof reports[0], typeof reports[1]];

    const comparison = arch.results.map((aRes) => {
      const dRes = dep.results.find((r) => r.ruleId === aRes.ruleId)!;
      return {
        ruleId: aRes.ruleId,
        archUnitPassed: aRes.passed,
        archUnitViolations: aRes.violations.length,
        depCruisePassed: dRes.passed,
        depCruiseViolations: dRes.violations.length,
        agreed: aRes.passed === dRes.passed,
      };
    });

    // Surface live comparative benchmark data clearly in test output
    console.log('\n[Dual-Port L4 Comparison]');
    console.log(`  ${arch.adapterId}: ${arch.totalDurationMs} ms`);
    console.log(`  ${dep.adapterId}: ${dep.totalDurationMs} ms`);
    console.table(comparison);

    for (const row of comparison) {
      expect(row.agreed, `Adapters disagreed on ${row.ruleId}`).toBe(true);
    }

    // Also report any actual violations transparently (fail loudly if real drift exists)
    const archFails = arch.results.filter((r) => !r.passed);
    const depFails = dep.results.filter((r) => !r.passed);
    expect(archFails, JSON.stringify(archFails, null, 2)).toEqual([]);
    expect(depFails, JSON.stringify(depFails, null, 2)).toEqual([]);
  }, 30_000);
});
