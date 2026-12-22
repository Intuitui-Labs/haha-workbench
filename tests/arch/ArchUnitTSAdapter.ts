import path from 'node:path';
import { projectFiles } from 'archunit';
import type {
  ArchAdapterReport,
  ArchRuleCheckResult,
  ArchRuleId,
  ArchRuleViolation,
  IArchRulePort,
} from '../../src/ports/IArchRulePort.js';

const CARTRIDGES = [
  'generic',
  'cybernetics-frame',
  'qca-sets',
  'oscillators',
  'ontology-dag',
  'placid-sdlc',
  'idp-portal',
] as const;

const OUTER_FOLDERS = [
  'src/adapters/**',
  'src/web/**',
  'src/cartridges/**',
  'src/cli/**',
  'src/mcp/**',
] as const;

function normalizeViolation(ruleId: ArchRuleId, v: unknown): ArchRuleViolation {
  const obj = (v ?? {}) as Record<string, unknown>;
  const dep = (obj.dependency ?? {}) as Record<string, unknown>;
  const from = String(dep.source ?? obj.source ?? obj.file ?? 'unknown');
  const to = dep.target ? String(dep.target) : obj.target ? String(obj.target) : undefined;
  return {
    ruleId,
    from,
    to,
    detail: String(obj.message ?? `${from}${to ? ` -> ${to}` : ''}`),
  };
}

/**
 * Adapter A: ArchUnitTS (`archunit` 2.6.0, MIT, real TypeScript compiler API).
 * Lives under tests/arch/ so devDependency never enters dist/ runtime exports.
 */
export class ArchUnitTSAdapter implements IArchRulePort {
  readonly id = 'archunit@2.6.0';

  async runAll(repoRoot: string): Promise<ArchAdapterReport> {
    const t0 = performance.now();
    const tsconfigPath = path.join(repoRoot, 'tsconfig.json');
    const results: ArchRuleCheckResult[] = [];

    const runRule = async (ruleId: ArchRuleId, fn: () => Promise<unknown[]>): Promise<ArchRuleCheckResult> => {
      const s = performance.now();
      const rawViolations = await fn();
      const violations = rawViolations.map((v) => normalizeViolation(ruleId, v));
      return {
        ruleId,
        passed: violations.length === 0,
        durationMs: Math.round(performance.now() - s),
        violations,
      };
    };

    results.push(
      await runRule('core-no-outer-layers', async () => {
        const all: unknown[] = [];
        for (const target of OUTER_FOLDERS) {
          all.push(
            ...(await projectFiles(tsconfigPath)
              .inFolder('src/core/**')
              .shouldNot()
              .dependOnFiles()
              .inFolder(target)
              .check())
          );
        }
        return all;
      })
    );

    results.push(
      await runRule('ports-no-outer-layers', async () => {
        const all: unknown[] = [];
        for (const target of OUTER_FOLDERS) {
          all.push(
            ...(await projectFiles(tsconfigPath)
              .inFolder('src/ports/**')
              .shouldNot()
              .dependOnFiles()
              .inFolder(target)
              .check())
          );
        }
        return all;
      })
    );

    results.push(
      await runRule('no-cross-cartridge-imports', async () => {
        const all: unknown[] = [];
        for (const c of CARTRIDGES) {
          for (const other of CARTRIDGES) {
            if (other === c) continue;
            const found = await projectFiles(tsconfigPath)
              .inFolder(`src/cartridges/${c}/**`)
              .shouldNot()
              .dependOnFiles()
              .inFolder(`src/cartridges/${other}/**`)
              .check();
            all.push(...found);
          }
        }
        return all;
      })
    );

    results.push(
      await runRule('core-cycle-free', async () =>
        projectFiles(tsconfigPath).inFolder('src/core/**').should().haveNoCycles().check()
      )
    );

    return {
      adapterId: this.id,
      totalDurationMs: Math.round(performance.now() - t0),
      results,
    };
  }
}
