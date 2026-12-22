/**
 * Zero-dependency hexagonal port for static architecture & drift checking.
 * Enables dual-port comparative evaluation (e.g., ArchUnitTS vs. dependency-cruiser)
 * over the exact same rule contract without coupling core/ports to any checker.
 */

export type ArchRuleId =
  | 'core-no-outer-layers'
  | 'ports-no-outer-layers'
  | 'no-cross-cartridge-imports'
  | 'core-cycle-free';

export interface ArchRuleViolation {
  ruleId: ArchRuleId;
  from: string;
  to?: string;
  detail: string;
}

export interface ArchRuleCheckResult {
  ruleId: ArchRuleId;
  passed: boolean;
  durationMs: number;
  violations: ArchRuleViolation[];
}

export interface ArchAdapterReport {
  adapterId: string;
  totalDurationMs: number;
  results: ArchRuleCheckResult[];
}

export interface IArchRulePort {
  readonly id: string;
  runAll(repoRoot: string): Promise<ArchAdapterReport>;
}
