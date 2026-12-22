import { cruise, type IForbiddenRuleType, type ICruiseResult } from 'dependency-cruiser';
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

const OUTER_RE = '^src/(adapters|web|cartridges|cli|mcp)/';

/**
 * Adapter B: dependency-cruiser (`dependency-cruiser` 18.9.1, MIT).
 * Lives under tests/arch/ so devDependency never enters dist/ runtime exports.
 */
export class DependencyCruiserAdapter implements IArchRulePort {
  readonly id = 'dependency-cruiser@18.9.1';

  async runAll(repoRoot: string): Promise<ArchAdapterReport> {
    const t0 = performance.now();

    const rules: IForbiddenRuleType[] = [
      {
        name: 'core-no-outer-layers',
        severity: 'error',
        from: { path: '^src/core/' },
        to: { path: OUTER_RE },
      },
      {
        name: 'ports-no-outer-layers',
        severity: 'error',
        from: { path: '^src/ports/' },
        to: { path: OUTER_RE },
      },
      {
        name: 'core-cycle-free',
        severity: 'error',
        from: { path: '^src/core/' },
        to: { circular: true, path: '^src/core/' },
      },
      ...CARTRIDGES.map<IForbiddenRuleType>((c) => ({
        name: `no-cross-cartridge:${c}`,
        severity: 'error',
        from: { path: `^src/cartridges/${c}/` },
        to: { path: `^src/cartridges/(${CARTRIDGES.filter((o) => o !== c).join('|')})/` },
      })),
    ];

    const res = await cruise(['src'], {
      baseDir: repoRoot,
      doNotFollow: { path: 'node_modules' },
      tsPreCompilationDeps: false,
      ruleSet: { forbidden: rules },
    });

    const cruiseOut = res.output as ICruiseResult;
    if (!cruiseOut.modules || cruiseOut.modules.length === 0) {
      throw new Error('dependency-cruiser scanned 0 modules — check baseDir/include path');
    }
    const rawViolations = cruiseOut.summary?.violations ?? [];
    const totalDurationMs = Math.round(performance.now() - t0);

    const byRule: Record<ArchRuleId, ArchRuleViolation[]> = {
      'core-no-outer-layers': [],
      'ports-no-outer-layers': [],
      'no-cross-cartridge-imports': [],
      'core-cycle-free': [],
    };

    for (const v of rawViolations) {
      const ruleName = v.rule.name;
      const mapped: ArchRuleId = ruleName.startsWith('no-cross-cartridge:')
        ? 'no-cross-cartridge-imports'
        : (ruleName as ArchRuleId);
      if (byRule[mapped]) {
        byRule[mapped].push({
          ruleId: mapped,
          from: v.from,
          to: v.to,
          detail: `${v.from} -> ${v.to} (${ruleName})`,
        });
      }
    }

    const order: ArchRuleId[] = [
      'core-no-outer-layers',
      'ports-no-outer-layers',
      'no-cross-cartridge-imports',
      'core-cycle-free',
    ];

    const results: ArchRuleCheckResult[] = order.map((ruleId) => ({
      ruleId,
      passed: byRule[ruleId].length === 0,
      durationMs: Math.round(totalDurationMs / order.length),
      violations: byRule[ruleId],
    }));

    return {
      adapterId: this.id,
      totalDurationMs,
      results,
    };
  }
}
