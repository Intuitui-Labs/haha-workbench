import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MesaSidecarAdapter } from '../../src/adapters/simulation/MesaSidecarAdapter.js';
import { TsInteractionTraceAdapter } from '../../src/adapters/simulation/TsInteractionTraceAdapter.js';
import { validateOddVisaSpec, type OddVisaSpec } from '../../src/core/simulationSpec.js';

function findUvBinary(): string | null {
  const candidates = ['uv', '/opt/pipx/bin/uv', path.join(os.homedir(), '.local', 'bin', 'uv')];
  for (const bin of candidates) {
    try {
      execFileSync(bin, ['--version'], { stdio: 'ignore' });
      return bin;
    } catch {
      // try next candidate
    }
  }
  return null;
}

const UV_BIN = findUvBinary();
const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const BASE_SPEC = JSON.parse(
  fs.readFileSync(path.join(REPO_ROOT, 'examples/education-system-demo/classroom.odd-visa.json'), 'utf8')
) as OddVisaSpec;

const SCENARIOS = [
  { label: 'broadcast/fixed', mode: 'broadcast', mobility: 'fixed' },
  { label: 'front_zone/fixed', mode: 'front_zone', mobility: 'fixed' },
  { label: 'front_zone/day_rotate', mode: 'front_zone', mobility: 'day_rotate' },
  { label: 'circulating_all/fixed', mode: 'circulating_all', mobility: 'fixed' },
] as const;

describe('Dual-Engine ABM Comparison (TypeScript Core vs. Real Mesa 3.5.5 Sidecar)', () => {
  it.skipIf(!UV_BIN)('agrees within 1e-6 on conserved budget, Gini, front-zone share, rapport gap, and missed streaks across 4 scenarios', async () => {
    expect(validateOddVisaSpec(BASE_SPEC).ok).toBe(true);
    const tsAdapter = new TsInteractionTraceAdapter();
    const mesaAdapter = new MesaSidecarAdapter(REPO_ROOT, '3.5.5');

    const rows: Array<Record<string, string | number | boolean>> = [];
    for (const sc of SCENARIOS) {
      const spec: OddVisaSpec = {
        ...BASE_SPEC,
        id: `${BASE_SPEC.id}-${sc.label.replace('/', '-')}`,
        parameters: { ...BASE_SPEC.parameters, mode: sc.mode, mobility: sc.mobility },
      };
      const [tsTrace, mesaTrace] = await Promise.all([tsAdapter.run(spec), mesaAdapter.run(spec)]);

      expect(tsTrace.summary.budgetConservationError).toBeLessThan(1e-6);
      expect(mesaTrace.summary.budgetConservationError).toBeLessThan(1e-6);
      expect(mesaTrace.engineVersion).toBe('3.5.5');

      const dGini = Math.abs(tsTrace.summary.finalGini - mesaTrace.summary.finalGini);
      const dFront = Math.abs(tsTrace.summary.finalFrontZoneShare - mesaTrace.summary.finalFrontZoneShare);
      const dGap = Math.abs(tsTrace.summary.finalRapportGap - mesaTrace.summary.finalRapportGap);
      const dStreak = Math.abs(tsTrace.summary.maxMissedStreakDays - mesaTrace.summary.maxMissedStreakDays);
      const agreed = dGini < 1e-6 && dFront < 1e-6 && dGap < 1e-6 && dStreak === 0;

      rows.push({
        scenario: sc.label,
        tsGini: Number(tsTrace.summary.finalGini.toFixed(4)),
        mesaGini: Number(mesaTrace.summary.finalGini.toFixed(4)),
        frontShare: Number(tsTrace.summary.finalFrontZoneShare.toFixed(3)),
        rapportGap: Number(tsTrace.summary.finalRapportGap.toFixed(3)),
        maxStreak: tsTrace.summary.maxMissedStreakDays,
        agreed,
      });

      expect(agreed, `Disagreement on ${sc.label}: dGini=${dGini} dFront=${dFront} dGap=${dGap} dStreak=${dStreak}`).toBe(true);
    }

    console.log('\n[Dual-Engine ABM Comparison: TS zero-dep vs. Mesa 3.5.5]');
    console.table(rows);
  }, 120000);

  it('negative proof: both adapters fail loudly on silent-fallback specs', async () => {
    const bad = { ...BASE_SPEC, onParseOrBoundsError: 'default_zero' } as unknown as OddVisaSpec;
    await expect(new TsInteractionTraceAdapter().run(bad)).rejects.toThrow(/fail_loudly/);
    await expect(new MesaSidecarAdapter(REPO_ROOT).run(bad)).rejects.toThrow(/fail_loudly/);
  });
});
