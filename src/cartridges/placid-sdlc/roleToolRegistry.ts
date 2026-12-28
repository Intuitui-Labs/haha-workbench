/**
 * Declarative Role Tool Stack Registry (zero external runtime deps).
 *
 * Maps each SDLC role (pm | ba | architect | dev | qa | ops) to its real tools
 * across the 3-tier integration rule:
 *   - `inline`: pure-TS logic running directly inside HAHA Workbench / placid-sdlc
 *   - `embed`:  lightweight OSS library embedded in the UI shell or backend
 *   - `bridge`: external CLI / sidecar / HTTP / MCP tool bridged by receipts
 */

import type { CycleRoleId } from './cycle.js';

export type ToolIntegrationMode = 'inline' | 'embed' | 'bridge';
export type ToolSourceRepo = 'haha-workbench' | 'placid' | 'external';

export interface RoleToolEntry {
  id: string;
  role: CycleRoleId;
  label: string;
  mode: ToolIntegrationMode;
  repo: ToolSourceRepo;
  summary: string;
  /** Runnable CLI command (for `bridge` tools) or MCP tool name (for `inline` tools). */
  command?: string;
  /** Target HAHA view ID when the tool can open a live stage directly. */
  viewId?: 'placid' | 'graph' | 'matrix' | 'draw' | 'idp' | 'json';
  /** Receipt / artifact kind emitted back onto the shared substrate. */
  emits: string;
}

export const ROLE_TOOL_REGISTRY: readonly RoleToolEntry[] = [
  // PM
  {
    id: 'pm:intake-gate',
    role: 'pm',
    label: 'Scope Intake & Gate',
    mode: 'inline',
    repo: 'haha-workbench',
    summary: 'Capture requirement goal, KPIs, priority, and scope approval on the shared req:* node.',
    command: 'mcp:placid_role_patch',
    emits: 'PatchReceipt',
  },
  {
    id: 'pm:matrix-rtm',
    role: 'pm',
    label: 'Matrix / RTM View',
    mode: 'embed',
    repo: 'haha-workbench',
    summary: 'Inspect requirement/dependency coverage and priorities at high scale.',
    viewId: 'matrix',
    emits: 'selection',
  },
  {
    id: 'pm:gh-issues',
    role: 'pm',
    label: 'GitHub Issues / PRs',
    mode: 'bridge',
    repo: 'external',
    summary: 'Sync requirement intake and delivery status with GitHub via gh CLI.',
    command: 'gh issue list --state open --limit 20',
    emits: 'external_ref',
  },

  // BA
  {
    id: 'ba:ac-gate',
    role: 'ba',
    label: 'Criteria & Rules Gate',
    mode: 'inline',
    repo: 'haha-workbench',
    summary: 'Deterministic check for testable acceptance criteria and edge-case rules.',
    command: 'mcp:placid_role_gate',
    emits: 'RoleGateResult',
  },
  {
    id: 'ba:gorules-jdm',
    role: 'ba',
    label: 'GoRules ZEN JDM',
    mode: 'embed',
    repo: 'placid',
    summary: 'Evaluate business decision tables directly in Placid’s backend/perspectives sandbox.',
    emits: 'decision_receipt',
  },
  {
    id: 'ba:linkml-cue',
    role: 'ba',
    label: 'LinkML & CUE Schemas',
    mode: 'bridge',
    repo: 'placid',
    summary: 'Compile domain ontology schemas and validate formal contract conformance.',
    command: 'pnpm run atlas:generate',
    emits: 'jsonld_graph',
  },

  // Architect
  {
    id: 'arch:lattice-impact',
    role: 'architect',
    label: 'Lattice & Blast Radius',
    mode: 'inline',
    repo: 'haha-workbench',
    summary: 'Slice across Role × Layer × Tool and compute N-hop impact + boundary crossings.',
    command: 'mcp:placid_lattice_impact',
    emits: 'LatticeImpactResult',
  },
  {
    id: 'arch:xyflow-elk',
    role: 'architect',
    label: 'Graph Canvas (ELK)',
    mode: 'embed',
    repo: 'haha-workbench',
    summary: 'Pin-preserving compound architecture canvas powered by @xyflow/react + elkjs.',
    viewId: 'graph',
    emits: 'LayoutDoc',
  },
  {
    id: 'arch:depcruise-archunit',
    role: 'architect',
    label: 'ArchUnit & depcruise',
    mode: 'bridge',
    repo: 'haha-workbench',
    summary: 'Dual-port static import/cycle boundary verification against architecture rules.',
    command: 'pnpm exec vitest run tests/arch/arch.dual.test.ts',
    emits: 'ArchCheckResult',
  },
  {
    id: 'arch:pyshacl',
    role: 'architect',
    label: 'pySHACL / rdflib',
    mode: 'bridge',
    repo: 'haha-workbench',
    summary: 'Open-world RDF/SHACL invariant checks over compiled ontology graphs.',
    command: 'uv run --with pyshacl --with rdflib python3 ./scripts/verify-ontology-shacl.py',
    emits: 'ShaclReport',
  },
  {
    id: 'arch:purity-gate',
    role: 'architect',
    label: 'Zero-Dep Purity Gate',
    mode: 'bridge',
    repo: 'haha-workbench',
    summary: 'Enforce that core, ports, and cartridges import zero UI/layout/schema/Node deps.',
    command: 'pnpm exec vitest run tests/purity.test.ts',
    emits: 'PurityReport',
  },

  // Dev
  {
    id: 'dev:agent-handoff',
    role: 'dev',
    label: 'Agent Handoff Prompt',
    mode: 'inline',
    repo: 'haha-workbench',
    summary: 'Generate a scoped prompt + MCP tool instructions for any role on the same req:* ID.',
    command: 'mcp:placid_agent_handoff',
    emits: 'handoff_prompt',
  },
  {
    id: 'dev:idp-scan',
    role: 'dev',
    label: 'Local IDP Repo Scan',
    mode: 'embed',
    repo: 'haha-workbench',
    summary: 'Inspect local repository structure, dependencies, and docs via /api/haha/idp.',
    viewId: 'idp',
    emits: 'RepoIdpReport',
  },
  {
    id: 'dev:placid-scip',
    role: 'dev',
    label: 'SCIP Code Extract',
    mode: 'bridge',
    repo: 'placid',
    summary: 'Extract symbol/file graphs and SHA-256 provenance manifests from target repos.',
    command: 'pnpm run extract',
    emits: 'graph-full.json',
  },
  {
    id: 'dev:tsc-check',
    role: 'dev',
    label: 'TypeScript Check',
    mode: 'bridge',
    repo: 'haha-workbench',
    summary: 'Run strict TypeScript typechecking across the workspace.',
    command: 'pnpm run check-types',
    emits: 'exit_code',
  },

  // QA
  {
    id: 'qa:rework-router',
    role: 'qa',
    label: 'Gate & Rework Router',
    mode: 'inline',
    repo: 'haha-workbench',
    summary: 'Verify evidence receipts and route rework backward to any earlier role.',
    command: 'mcp:placid_role_patch',
    emits: 'PatchReceipt',
  },
  {
    id: 'qa:vitest',
    role: 'qa',
    label: 'Vitest Suites',
    mode: 'bridge',
    repo: 'haha-workbench',
    summary: 'Run pure-TS, lattice, role cycle, parity, and dual-engine verification suites.',
    command: 'pnpm exec vitest run tests/placid.cycle.test.ts tests/placid.lattice.test.ts tests/purity.test.ts',
    emits: 'test_receipt',
  },
  {
    id: 'qa:playwright-axe',
    role: 'qa',
    label: 'Playwright & Axe',
    mode: 'bridge',
    repo: 'haha-workbench',
    summary: 'Automated browser E2E checks and accessibility audits.',
    command: 'pnpm run test:ui-workbench',
    emits: 'a11y_receipt',
  },

  // Ops
  {
    id: 'ops:next-round',
    role: 'ops',
    label: 'Round N+1 Feedback Loop',
    mode: 'inline',
    repo: 'haha-workbench',
    summary: 'Capture post-release feedback and start the next cyclical round at PM/BA.',
    command: 'mcp:placid_role_patch',
    emits: 'PatchReceipt',
  },
  {
    id: 'ops:html-export',
    role: 'ops',
    label: 'Standalone HTML Receipt',
    mode: 'embed',
    repo: 'haha-workbench',
    summary: 'Export self-contained offline HTML snapshots with anchored annotations.',
    command: 'pnpm run haha -- --help',
    emits: 'offline_html',
  },
  {
    id: 'ops:gh-actions',
    role: 'ops',
    label: 'GitHub Actions CI',
    mode: 'bridge',
    repo: 'external',
    summary: 'Inspect CI verification runs and logs across repos.',
    command: 'gh run list --limit 10',
    emits: 'ci_status',
  },
];

export function listToolsForRole(
  role: CycleRoleId,
  mode?: ToolIntegrationMode
): RoleToolEntry[] {
  return ROLE_TOOL_REGISTRY.filter(
    (entry) => entry.role === role && (!mode || entry.mode === mode)
  );
}

export function summarizeRoleTools(): Record<CycleRoleId, { inline: number; embed: number; bridge: number }> {
  const summary: Record<CycleRoleId, { inline: number; embed: number; bridge: number }> = {
    pm: { inline: 0, embed: 0, bridge: 0 },
    ba: { inline: 0, embed: 0, bridge: 0 },
    architect: { inline: 0, embed: 0, bridge: 0 },
    dev: { inline: 0, embed: 0, bridge: 0 },
    qa: { inline: 0, embed: 0, bridge: 0 },
    ops: { inline: 0, embed: 0, bridge: 0 },
  };
  for (const entry of ROLE_TOOL_REGISTRY) {
    summary[entry.role][entry.mode] += 1;
  }
  return summary;
}
