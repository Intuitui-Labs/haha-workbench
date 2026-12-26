/**
 * Zero-dependency hexagonal port for auto-generated, critic-verified UI state catalogs.
 * Enforces an explicit quarantine pool so generated fixtures never masquerade as verified
 * until a real runtime + visual critic confirms zero errors and non-blank hydration.
 */

export type FixtureStatus = 'quarantined' | 'verified' | 'failed' | 'needs_mock_seed';

export interface ComponentStateFixture {
  id: string;
  componentId: string;
  file: string;
  stateName: string;
  props: Record<string, unknown>;
  status: FixtureStatus;
  evidenceKind: 'unverified_seed' | 'critic_verified' | 'needs_mock_seed';
  lastError?: string | null;
  verifiedAt?: string | null;
}

export interface IStateCatalogPort {
  readonly id: string;
  scan(repoRoot: string): Promise<ComponentStateFixture[]>;
  verify(fixture: ComponentStateFixture): Promise<ComponentStateFixture>;
}
