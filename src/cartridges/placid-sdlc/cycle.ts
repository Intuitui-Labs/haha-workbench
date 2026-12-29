/**
 * Cyclical SDLC Role Workflow Engine (zero external runtime deps).
 *
 * Implements a shared requirement substrate inside HAHA Workbench's canonical
 * `GraphPayload` + `PatchOp` model so humans (via UI) and agents (via CLI/MCP)
 * collaborate on the exact same requirement nodes across full cyclical rounds:
 *
 *   PM (Intake) -> BA (Spec) -> Architect -> Dev -> QA (Verify) -> Ops (Release)
 *        ^                                                            |
 *        +----------- Feedback / Round N+1 (or Rework to any role) ---+
 */

import type { PatchOp } from '../../core/patch.js';
import type { GraphNode, GraphPayload } from '../../core/payloads.js';

export type CycleRoleId = 'pm' | 'ba' | 'architect' | 'dev' | 'qa' | 'ops';

export const CYCLE_ROLE_ORDER: readonly CycleRoleId[] = ['pm', 'ba', 'architect', 'dev', 'qa', 'ops'];

export interface CycleRoleDefinition {
  id: CycleRoleId;
  label: string;
  shortLabel: string;
  authority: 'scoper' | 'specifier' | 'contractor' | 'implementer' | 'verifier' | 'operator';
  summary: string;
  ownedFields: Array<{ key: keyof RequirementData; label: string; kind: 'text' | 'textarea' | 'boolean' | 'list' }>;
  nextRole: CycleRoleId | null;
  defaultReworkRole: CycleRoleId;
}

export const CYCLE_ROLE_DEFS: Record<CycleRoleId, CycleRoleDefinition> = {
  pm: {
    id: 'pm',
    label: 'Product / Project Manager',
    shortLabel: 'PM',
    authority: 'scoper',
    summary: 'Capture user requirement, goal, measurable KPIs, priority, and approve scope.',
    ownedFields: [
      { key: 'goal', label: 'Goal / Problem Statement', kind: 'textarea' },
      { key: 'kpis', label: 'Success KPIs (one per line)', kind: 'list' },
      { key: 'priority', label: 'Priority (p0 | p1 | p2)', kind: 'text' },
      { key: 'scopeApproved', label: 'Scope Approved', kind: 'boolean' },
    ],
    nextRole: 'ba',
    defaultReworkRole: 'pm',
  },
  ba: {
    id: 'ba',
    label: 'Business Analyst',
    shortLabel: 'BA',
    authority: 'specifier',
    summary: 'Translate intent into testable acceptance criteria (EARS-style) and edge-case rules.',
    ownedFields: [
      { key: 'acceptanceCriteria', label: 'Acceptance Criteria (one per line)', kind: 'list' },
      { key: 'businessRules', label: 'Business Rules / Edge Cases (one per line)', kind: 'list' },
    ],
    nextRole: 'architect',
    defaultReworkRole: 'pm',
  },
  architect: {
    id: 'architect',
    label: 'System Architect',
    shortLabel: 'Architect',
    authority: 'contractor',
    summary: 'Identify affected modules, contracts, invariants, and blast radius before coding.',
    ownedFields: [
      { key: 'impactedModules', label: 'Impacted Modules / Paths (one per line)', kind: 'list' },
      { key: 'invariants', label: 'Invariants / Constraints (one per line)', kind: 'list' },
    ],
    nextRole: 'dev',
    defaultReworkRole: 'ba',
  },
  dev: {
    id: 'dev',
    label: 'Developer',
    shortLabel: 'Dev',
    authority: 'implementer',
    summary: 'Implement changes cleanly within approved scope and record touched files / commits.',
    ownedFields: [
      { key: 'implementationNotes', label: 'Implementation Notes', kind: 'textarea' },
      { key: 'changedFiles', label: 'Changed Files (one per line)', kind: 'list' },
      { key: 'commitRef', label: 'Commit / PR Ref', kind: 'text' },
    ],
    nextRole: 'qa',
    defaultReworkRole: 'architect',
  },
  qa: {
    id: 'qa',
    label: 'QA & Verifier',
    shortLabel: 'QA',
    authority: 'verifier',
    summary: 'Record verification evidence and either pass to Ops or route rework back to any role.',
    ownedFields: [
      { key: 'verificationEvidence', label: 'Verification Evidence / Test Runs (one per line)', kind: 'list' },
      { key: 'qaPassed', label: 'All Checks Passed', kind: 'boolean' },
    ],
    nextRole: 'ops',
    defaultReworkRole: 'dev',
  },
  ops: {
    id: 'ops',
    label: 'Ops & Release',
    shortLabel: 'Ops',
    authority: 'operator',
    summary: 'Publish release notes, confirm rollout, and capture feedback for the next cycle round.',
    ownedFields: [
      { key: 'releaseNotes', label: 'Release Notes', kind: 'textarea' },
      { key: 'feedback', label: 'Post-Release Feedback (seeds next round)', kind: 'textarea' },
    ],
    nextRole: null,
    defaultReworkRole: 'qa',
  },
};

export interface CycleHistoryEntry {
  at: string;
  actor: string;
  role: CycleRoleId;
  action: 'created' | 'updated' | 'advanced' | 'rework' | 'next_round';
  round: number;
  note?: string;
  fromRole?: CycleRoleId;
  toRole?: CycleRoleId;
}

export interface RequirementData {
  title: string;
  summary: string;
  activeRole: CycleRoleId;
  round: number;
  status: 'active' | 'released';
  goal: string;
  kpis: string[];
  priority: string;
  scopeApproved: boolean;
  acceptanceCriteria: string[];
  businessRules: string[];
  impactedModules: string[];
  invariants: string[];
  implementationNotes: string;
  changedFiles: string[];
  commitRef: string;
  verificationEvidence: string[];
  qaPassed: boolean;
  releaseNotes: string;
  feedback: string;
  decisionTable?: unknown;
  processFlow?: string;
  adr?: unknown;
  qaCases?: unknown;
  rice?: unknown;
  history: CycleHistoryEntry[];
}

export interface RequirementItem {
  id: string;
  data: RequirementData;
}

export interface RoleGateCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface RoleGateResult {
  role: CycleRoleId;
  ok: boolean;
  checks: RoleGateCheck[];
}

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function asStringArray(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0) : [];
}

function asRole(v: unknown, fallback: CycleRoleId = 'pm'): CycleRoleId {
  return typeof v === 'string' && (CYCLE_ROLE_ORDER as readonly string[]).includes(v)
    ? (v as CycleRoleId)
    : fallback;
}

export function isRequirementNode(node: GraphNode): boolean {
  return node.kind === 'sdlc:requirement' || node.id.startsWith('req:');
}

export function readRequirement(node: GraphNode): RequirementItem {
  const m = node.meta ?? {};
  const rawHistory = Array.isArray(m.history) ? (m.history as CycleHistoryEntry[]) : [];
  return {
    id: node.id,
    data: {
      title: node.label || node.id,
      summary: asString(m.summary),
      activeRole: asRole(m.activeRole, 'pm'),
      round: typeof m.round === 'number' && m.round >= 1 ? Math.floor(m.round) : 1,
      status: m.status === 'released' ? 'released' : 'active',
      goal: asString(m.goal),
      kpis: asStringArray(m.kpis),
      priority: asString(m.priority, 'p1'),
      scopeApproved: Boolean(m.scopeApproved),
      acceptanceCriteria: asStringArray(m.acceptanceCriteria),
      businessRules: asStringArray(m.businessRules),
      impactedModules: asStringArray(m.impactedModules),
      invariants: asStringArray(m.invariants),
      implementationNotes: asString(m.implementationNotes),
      changedFiles: asStringArray(m.changedFiles),
      commitRef: asString(m.commitRef),
      verificationEvidence: asStringArray(m.verificationEvidence),
      qaPassed: Boolean(m.qaPassed),
      releaseNotes: asString(m.releaseNotes),
      feedback: asString(m.feedback),
      decisionTable: m.decisionTable,
      processFlow: typeof m.processFlow === 'string' ? m.processFlow : undefined,
      adr: m.adr,
      qaCases: m.qaCases,
      rice: m.rice,
      history: rawHistory,
    },
  };
}

export function listRequirements(graph: GraphPayload): RequirementItem[] {
  return graph.nodes.filter(isRequirementNode).map(readRequirement);
}

export function listRequirementsForRole(graph: GraphPayload, role: CycleRoleId): RequirementItem[] {
  return listRequirements(graph).filter((r) => r.data.activeRole === role && r.data.status !== 'released');
}

export function countRequirementsByRole(graph: GraphPayload): Record<CycleRoleId, number> {
  const counts: Record<CycleRoleId, number> = { pm: 0, ba: 0, architect: 0, dev: 0, qa: 0, ops: 0 };
  for (const r of listRequirements(graph)) {
    if (r.data.status !== 'released') counts[r.data.activeRole] += 1;
  }
  return counts;
}

/**
 * Deterministic exit-gate checks for each SDLC role.
 * Mirrors the authority/gate discipline from Placid's `roleProfiles.ts`.
 */
export function evaluateRoleGate(req: RequirementItem, role: CycleRoleId = req.data.activeRole): RoleGateResult {
  const d = req.data;
  let checks: RoleGateCheck[] = [];

  if (role === 'pm') {
    checks = [
      { id: 'pm_goal', label: 'Goal defined', passed: d.goal.trim().length > 0, detail: d.goal ? 'OK' : 'Add a goal/problem statement.' },
      { id: 'pm_kpis', label: 'At least 1 KPI', passed: d.kpis.length >= 1, detail: `${d.kpis.length} KPI(s)` },
      { id: 'pm_scope', label: 'Scope approved', passed: d.scopeApproved, detail: d.scopeApproved ? 'Approved' : 'Toggle Scope Approved to hand off.' },
    ];
  } else if (role === 'ba') {
    checks = [
      { id: 'ba_ac', label: 'Acceptance criteria >= 1', passed: d.acceptanceCriteria.length >= 1, detail: `${d.acceptanceCriteria.length} criteria` },
      { id: 'ba_rules', label: 'Business rules / edge cases noted', passed: d.businessRules.length >= 1, detail: `${d.businessRules.length} rule(s)` },
    ];
  } else if (role === 'architect') {
    checks = [
      { id: 'arch_modules', label: 'Impacted modules listed', passed: d.impactedModules.length >= 1, detail: `${d.impactedModules.length} module(s)` },
      { id: 'arch_invariants', label: 'Invariants / constraints listed', passed: d.invariants.length >= 1, detail: `${d.invariants.length} invariant(s)` },
    ];
  } else if (role === 'dev') {
    checks = [
      { id: 'dev_notes', label: 'Implementation notes present', passed: d.implementationNotes.trim().length > 0, detail: d.implementationNotes ? 'OK' : 'Summarize changes made.' },
      { id: 'dev_files', label: 'Changed files recorded', passed: d.changedFiles.length >= 1, detail: `${d.changedFiles.length} file(s)` },
    ];
  } else if (role === 'qa') {
    checks = [
      { id: 'qa_evidence', label: 'Verification evidence recorded', passed: d.verificationEvidence.length >= 1, detail: `${d.verificationEvidence.length} receipt(s)` },
      { id: 'qa_pass', label: 'Checks marked passed', passed: d.qaPassed, detail: d.qaPassed ? 'Passed' : 'Confirm checks passed or send back for rework.' },
    ];
  } else {
    checks = [
      { id: 'ops_notes', label: 'Release notes ready', passed: d.releaseNotes.trim().length > 0, detail: d.releaseNotes ? 'OK' : 'Add release notes.' },
    ];
  }

  return {
    role,
    ok: checks.every((c) => c.passed),
    checks,
  };
}

function slugifyId(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return base || 'item';
}

function roleToLayer(role: CycleRoleId): string {
  if (role === 'pm') return 'intent';
  if (role === 'ba') return 'spec';
  if (role === 'architect') return 'arch';
  if (role === 'dev') return 'code';
  if (role === 'qa') return 'verify';
  return 'work';
}

function buildRequirementMeta(data: RequirementData): Record<string, unknown> {
  return {
    summary: data.summary,
    activeRole: data.activeRole,
    round: data.round,
    status: data.status,
    goal: data.goal,
    kpis: data.kpis,
    priority: data.priority,
    scopeApproved: data.scopeApproved,
    acceptanceCriteria: data.acceptanceCriteria,
    businessRules: data.businessRules,
    impactedModules: data.impactedModules,
    invariants: data.invariants,
    implementationNotes: data.implementationNotes,
    changedFiles: data.changedFiles,
    commitRef: data.commitRef,
    verificationEvidence: data.verificationEvidence,
    qaPassed: data.qaPassed,
    releaseNotes: data.releaseNotes,
    feedback: data.feedback,
    ...(data.decisionTable !== undefined ? { decisionTable: data.decisionTable } : {}),
    ...(data.processFlow !== undefined ? { processFlow: data.processFlow } : {}),
    history: data.history,
    layer: roleToLayer(data.activeRole),
    tool: 'placid-cycle',
    roles: [data.activeRole],
  };
}

/** Emit deterministic PatchOp to create a new requirement node entering the cycle. */
export function createRequirementOps(
  graph: GraphPayload,
  input: {
    id?: string;
    title: string;
    summary?: string;
    goal?: string;
    initialRole?: CycleRoleId;
    actor?: string;
    now?: string;
  }
): { id: string; ops: PatchOp[] } {
  const now = input.now ?? new Date().toISOString();
  const actor = input.actor ?? 'human:dev';
  const existing = new Set(graph.nodes.map((n) => n.id));
  let id = input.id?.trim() || `req:${slugifyId(input.title)}`;
  if (!id.startsWith('req:')) id = `req:${id}`;
  let suffix = 2;
  while (existing.has(id)) {
    id = `req:${slugifyId(input.title)}-${suffix++}`;
  }

  const activeRole = input.initialRole ?? 'pm';
  const data: RequirementData = {
    title: input.title.trim(),
    summary: input.summary?.trim() ?? '',
    activeRole,
    round: 1,
    status: 'active',
    goal: input.goal?.trim() ?? input.summary?.trim() ?? '',
    kpis: [],
    priority: 'p1',
    scopeApproved: false,
    acceptanceCriteria: [],
    businessRules: [],
    impactedModules: [],
    invariants: [],
    implementationNotes: '',
    changedFiles: [],
    commitRef: '',
    verificationEvidence: [],
    qaPassed: false,
    releaseNotes: '',
    feedback: '',
    history: [
      {
        at: now,
        actor,
        role: activeRole,
        action: 'created',
        round: 1,
        note: `Created via ${actor}`,
      },
    ],
  };

  const node: GraphNode = {
    id,
    kind: 'sdlc:requirement',
    label: data.title,
    subtitle: `R1 · ${CYCLE_ROLE_DEFS[activeRole].shortLabel}`,
    meta: buildRequirementMeta(data),
  };

  return { id, ops: [{ op: 'add_node', node }] };
}

/** Emit deterministic PatchOp to update role-owned fields on an existing requirement. */
export function updateRequirementOps(
  req: RequirementItem,
  patch: Partial<Omit<RequirementData, 'history'>>,
  opts: { role?: CycleRoleId; actor?: string; note?: string; now?: string } = {}
): PatchOp[] {
  const now = opts.now ?? new Date().toISOString();
  const actor = opts.actor ?? 'human:dev';
  const role = opts.role ?? req.data.activeRole;
  const next: RequirementData = {
    ...req.data,
    ...patch,
    history: [
      ...req.data.history,
      {
        at: now,
        actor,
        role,
        action: 'updated',
        round: req.data.round,
        note: opts.note ?? `Updated ${Object.keys(patch).join(', ')}`,
      },
    ],
  };

  return [
    {
      op: 'update_node',
      id: req.id,
      changes: {
        label: next.title,
        subtitle: `R${next.round} · ${next.status === 'released' ? 'Released' : CYCLE_ROLE_DEFS[next.activeRole].shortLabel}`,
        meta: buildRequirementMeta(next),
      },
    },
  ];
}

/** Advance a requirement to the next role in the cycle (or mark released at Ops). */
export function advanceRequirementOps(
  req: RequirementItem,
  opts: { actor?: string; note?: string; force?: boolean; now?: string } = {}
): { ok: boolean; reason?: string; toRole: CycleRoleId; ops: PatchOp[]; gate: RoleGateResult } {
  const fromRole = req.data.activeRole;
  const gate = evaluateRoleGate(req, fromRole);
  if (!gate.ok && !opts.force) {
    const missing = gate.checks.filter((c) => !c.passed).map((c) => c.label).join(', ');
    return {
      ok: false,
      reason: `Exit gate incomplete for ${CYCLE_ROLE_DEFS[fromRole].shortLabel}: ${missing}`,
      toRole: fromRole,
      ops: [],
      gate,
    };
  }

  const now = opts.now ?? new Date().toISOString();
  const actor = opts.actor ?? 'human:dev';
  const nextRole = CYCLE_ROLE_DEFS[fromRole].nextRole;
  const status = nextRole === null ? 'released' : 'active';
  const targetRole = nextRole ?? 'ops';

  const next: RequirementData = {
    ...req.data,
    activeRole: targetRole,
    status,
    history: [
      ...req.data.history,
      {
        at: now,
        actor,
        role: fromRole,
        action: 'advanced',
        round: req.data.round,
        fromRole,
        toRole: targetRole,
        note: opts.note ?? (nextRole ? `Handed off ${fromRole} → ${targetRole}` : 'Released'),
      },
    ],
  };

  return {
    ok: true,
    toRole: targetRole,
    gate,
    ops: [
      {
        op: 'update_node',
        id: req.id,
        changes: {
          subtitle: `R${next.round} · ${status === 'released' ? 'Released' : CYCLE_ROLE_DEFS[targetRole].shortLabel}`,
          meta: buildRequirementMeta(next),
        },
      },
    ],
  };
}

/** Route a requirement backward (or laterally) to any role for rework with reason. */
export function reworkRequirementOps(
  req: RequirementItem,
  toRole: CycleRoleId,
  opts: { actor?: string; reason?: string; now?: string } = {}
): PatchOp[] {
  const now = opts.now ?? new Date().toISOString();
  const actor = opts.actor ?? 'human:dev';
  const fromRole = req.data.activeRole;
  const next: RequirementData = {
    ...req.data,
    activeRole: toRole,
    status: 'active',
    qaPassed: toRole === 'qa' ? req.data.qaPassed : false,
    history: [
      ...req.data.history,
      {
        at: now,
        actor,
        role: fromRole,
        action: 'rework',
        round: req.data.round,
        fromRole,
        toRole,
        note: opts.reason?.trim() || `Routed back ${fromRole} → ${toRole}`,
      },
    ],
  };

  return [
    {
      op: 'update_node',
      id: req.id,
      changes: {
        subtitle: `R${next.round} · ${CYCLE_ROLE_DEFS[toRole].shortLabel} (rework)`,
        meta: buildRequirementMeta(next),
      },
    },
  ];
}

/** Start the next cyclical round (Round N+1) carrying forward feedback. */
export function startNextRoundOps(
  req: RequirementItem,
  opts: { feedback?: string; startRole?: CycleRoleId; actor?: string; now?: string } = {}
): PatchOp[] {
  const now = opts.now ?? new Date().toISOString();
  const actor = opts.actor ?? 'human:dev';
  const startRole = opts.startRole ?? 'pm';
  const nextRound = req.data.round + 1;
  const feedback = opts.feedback?.trim() || req.data.feedback;
  const next: RequirementData = {
    ...req.data,
    round: nextRound,
    activeRole: startRole,
    status: 'active',
    feedback,
    scopeApproved: startRole === 'pm' ? false : req.data.scopeApproved,
    qaPassed: false,
    history: [
      ...req.data.history,
      {
        at: now,
        actor,
        role: req.data.activeRole,
        action: 'next_round',
        round: nextRound,
        fromRole: req.data.activeRole,
        toRole: startRole,
        note: feedback ? `Round ${nextRound}: ${feedback}` : `Started round ${nextRound}`,
      },
    ],
  };

  return [
    {
      op: 'update_node',
      id: req.id,
      changes: {
        subtitle: `R${nextRound} · ${CYCLE_ROLE_DEFS[startRole].shortLabel}`,
        meta: buildRequirementMeta(next),
      },
    },
  ];
}

/**
 * Generates a scoped, copy-pasteable prompt so a human can delegate any role's
 * turn to an agent via UI, CLI (`haha`), or MCP (`haha-mcp`) over the exact same node ID.
 */
export function buildRoleAgentPrompt(req: RequirementItem, role: CycleRoleId = req.data.activeRole): string {
  const def = CYCLE_ROLE_DEFS[role];
  const gate = evaluateRoleGate(req, role);
  const pending = gate.checks.filter((c) => !c.passed).map((c) => `- [ ] ${c.label} (${c.detail})`);
  const fields = def.ownedFields.map((f) => f.key).join(', ');
  return [
    `Act as the ${def.label} (${def.shortLabel}) for requirement ${req.id} (Round ${req.data.round}).`,
    `Title: ${req.data.title}`,
    req.data.goal ? `Goal: ${req.data.goal}` : '',
    `Authority: ${def.authority}. Owned fields: ${fields}.`,
    pending.length > 0 ? `Exit gate checks to satisfy:\n${pending.join('\n')}` : 'All exit gate checks currently pass.',
    `Return PatchOps via MCP tool \`placid_role_patch\` (action: "update" then "advance") or summarize exact JSON values for: ${fields}.`,
  ]
    .filter(Boolean)
    .join('\n');
}
