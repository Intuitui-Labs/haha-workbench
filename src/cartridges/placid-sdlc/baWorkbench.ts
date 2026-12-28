/**
 * Pure-TS Business Analyst (BA) Workbench Engine (zero external runtime deps).
 *
 * Powers the interactive BA mini-workbench inside HAHA Workbench without
 * adding SaaS bloat or external runtime dependencies:
 *   1. EARS acceptance-criteria linter (`lintEarsCriteria`)
 *   2. Executable first-hit decision table evaluator (`evaluateDecisionTable`)
 *   3. Lightweight AS-IS / TO-BE Mermaid flowchart parser (`parseProcessFlow`)
 *   4. Live Requirements Traceability Matrix (`buildRequirementRtm`)
 */

import type { RequirementData } from './cycle.js';

// ── 1. EARS Acceptance Criteria Linter ───────────────────────────────────────

export type EarsPattern = 'ubiquitous' | 'event_driven' | 'state_driven' | 'unwanted' | 'optional' | 'unmatched';

export interface EarsLintItem {
  index: number;
  text: string;
  pattern: EarsPattern;
  ok: boolean;
  hint: string;
}

export function lintEarsCriteria(criteria: readonly string[]): EarsLintItem[] {
  return criteria
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((text, index) => {
      const hasShall = /\bshall\b/i.test(text);
      const isWhen = /^\s*when\b/i.test(text);
      const isWhile = /^\s*while\b/i.test(text);
      const isIf = /^\s*if\b/i.test(text) && /\bthen\b/i.test(text);
      const isWhere = /^\s*where\b/i.test(text);
      const isThe = /^\s*the\b/i.test(text);

      if (hasShall && isWhen) {
        return { index, text, pattern: 'event_driven', ok: true, hint: 'Event-driven EARS (WHEN … SHALL …)' };
      }
      if (hasShall && isWhile) {
        return { index, text, pattern: 'state_driven', ok: true, hint: 'State-driven EARS (WHILE … SHALL …)' };
      }
      if (hasShall && isIf) {
        return { index, text, pattern: 'unwanted', ok: true, hint: 'Unwanted-behavior EARS (IF … THEN … SHALL …)' };
      }
      if (hasShall && isWhere) {
        return { index, text, pattern: 'optional', ok: true, hint: 'Optional-feature EARS (WHERE … SHALL …)' };
      }
      if (hasShall && isThe) {
        return { index, text, pattern: 'ubiquitous', ok: true, hint: 'Ubiquitous EARS (THE … SHALL …)' };
      }
      return {
        index,
        text,
        pattern: 'unmatched',
        ok: false,
        hint: 'Consider EARS phrasing: "WHEN <trigger>, THE <system> SHALL <response>."',
      };
    });
}

// ── 2. Executable First-Hit Decision Table (DMN / GoRules JDM-compatible) ───

export interface DecisionRuleRow {
  id: string;
  inputs: Record<string, string>;
  outputs: Record<string, string>;
  description?: string;
}

export interface DecisionTableSpec {
  name: string;
  hitPolicy: 'first';
  inputColumns: string[];
  outputColumns: string[];
  rules: DecisionRuleRow[];
}

export interface DecisionEvaluationResult {
  matchedRuleId: string | null;
  matchedIndex: number;
  outputs: Record<string, string>;
  trace: Array<{ ruleId: string; matched: boolean; reason: string }>;
}

export function createStarterDecisionTable(title = 'Approval & Routing Rules'): DecisionTableSpec {
  return {
    name: title,
    hitPolicy: 'first',
    inputColumns: ['priority', 'hasTests'],
    outputColumns: ['route', 'gateDecision'],
    rules: [
      {
        id: 'r1',
        inputs: { priority: 'p0', hasTests: 'true' },
        outputs: { route: 'ops', gateDecision: 'fast_track' },
        description: 'Urgent item with passing tests goes straight to release.',
      },
      {
        id: 'r2',
        inputs: { priority: 'p0', hasTests: 'false' },
        outputs: { route: 'qa', gateDecision: 'block_until_verified' },
        description: 'Urgent item without tests is blocked at QA.',
      },
      {
        id: 'r3',
        inputs: { priority: '*', hasTests: 'true' },
        outputs: { route: 'ops', gateDecision: 'standard_release' },
        description: 'Verified standard item proceeds normally.',
      },
      {
        id: 'r4',
        inputs: { priority: '*', hasTests: '*' },
        outputs: { route: 'dev', gateDecision: 'needs_evidence' },
        description: 'Default fallback: request implementation/test evidence.',
      },
    ],
  };
}

function matchesCell(exprRaw: string, actualRaw: string): boolean {
  const expr = (exprRaw ?? '').trim();
  const actual = (actualRaw ?? '').trim();
  if (expr === '' || expr === '*' || expr.toLowerCase() === 'any') return true;

  const cmpMatch = expr.match(/^(>=|<=|>|<|!=|==)\s*(.+)$/);
  if (cmpMatch) {
    const op = cmpMatch[1]!;
    const rhs = cmpMatch[2]!.trim();
    const aNum = Number(actual);
    const bNum = Number(rhs);
    const bothNumeric = actual !== '' && rhs !== '' && Number.isFinite(aNum) && Number.isFinite(bNum);
    if (op === '==') return bothNumeric ? aNum === bNum : actual.toLowerCase() === rhs.toLowerCase();
    if (op === '!=') return bothNumeric ? aNum !== bNum : actual.toLowerCase() !== rhs.toLowerCase();
    if (!bothNumeric) return false;
    if (op === '>=') return aNum >= bNum;
    if (op === '<=') return aNum <= bNum;
    if (op === '>') return aNum > bNum;
    if (op === '<') return aNum < bNum;
  }

  if (expr.includes(',')) {
    const allowed = expr.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    return allowed.includes(actual.toLowerCase());
  }

  return actual.toLowerCase() === expr.toLowerCase();
}

export function evaluateDecisionTable(
  table: DecisionTableSpec,
  inputs: Record<string, string>
): DecisionEvaluationResult {
  const trace: DecisionEvaluationResult['trace'] = [];

  for (let i = 0; i < table.rules.length; i += 1) {
    const row = table.rules[i]!;
    let allMatch = true;
    let failReason = '';
    for (const col of table.inputColumns) {
      const expr = row.inputs[col] ?? '*';
      const actual = inputs[col] ?? '';
      if (!matchesCell(expr, actual)) {
        allMatch = false;
        failReason = `${col}="${actual}" did not match "${expr}"`;
        break;
      }
    }
    if (allMatch) {
      trace.push({ ruleId: row.id, matched: true, reason: row.description || 'Matched all conditions' });
      return {
        matchedRuleId: row.id,
        matchedIndex: i,
        outputs: { ...row.outputs },
        trace,
      };
    }
    trace.push({ ruleId: row.id, matched: false, reason: failReason });
  }

  return {
    matchedRuleId: null,
    matchedIndex: -1,
    outputs: {},
    trace,
  };
}

// ── 3. Lightweight AS-IS / TO-BE Process Flowchart Parser ───────────────────

export interface ProcessNode {
  id: string;
  label: string;
}

export interface ProcessEdge {
  from: string;
  to: string;
  label?: string;
}

export const PROCESS_PRESETS: Record<string, { label: string; source: string }> = {
  'as-is-to-be': {
    label: 'AS-IS → TO-BE',
    source: [
      'flowchart LR',
      'User[User Request] --> Dev[Dev Intake]',
      'Dev --> BA[BA Spec & Rules]',
      'BA -->|approved| Arch[Architect Review]',
      'Arch --> Impl[Implementation]',
      'Impl --> QA[QA Verify]',
      'QA -->|pass| Ops[Release]',
      'QA -->|fail| Dev',
    ].join('\n'),
  },
  sequence: {
    label: 'Request Flow',
    source: [
      'flowchart LR',
      'UI[HAHA Workbench] -->|PatchOp| Core[GraphPayload]',
      'Core --> Gate[Role Exit Gate]',
      'Gate -->|pass| Next[Next Role]',
      'Gate -->|block| Prompt[Agent Handoff]',
      'Prompt -->|MCP| Core',
    ].join('\n'),
  },
};

function cleanNodeToken(raw: string): ProcessNode {
  const m = raw.trim().match(/^([a-zA-Z0-9_-]+)\s*\[\s*(.+?)\s*\]$/);
  if (m) return { id: m[1]!, label: m[2]! };
  const id = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 24) || 'node';
  return { id, label: raw.trim() || id };
}

export function parseProcessFlow(source: string): { nodes: ProcessNode[]; edges: ProcessEdge[] } {
  const nodeMap = new Map<string, ProcessNode>();
  const edges: ProcessEdge[] = [];

  for (const rawLine of source.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('flowchart') || line.startsWith('graph') || line.startsWith('%%')) continue;
    const match = line.match(/^(.+?)\s*-->\s*(?:\|\s*(.+?)\s*\|\s*)?(.+)$/);
    if (!match) continue;
    const fromNode = cleanNodeToken(match[1]!);
    const toNode = cleanNodeToken(match[3]!);
    const label = match[2]?.trim() || undefined;
    if (!nodeMap.has(fromNode.id)) nodeMap.set(fromNode.id, fromNode);
    else if (fromNode.label !== fromNode.id) nodeMap.set(fromNode.id, fromNode);
    if (!nodeMap.has(toNode.id)) nodeMap.set(toNode.id, toNode);
    else if (toNode.label !== toNode.id) nodeMap.set(toNode.id, toNode);
    edges.push({ from: fromNode.id, to: toNode.id, label });
  }

  return { nodes: [...nodeMap.values()], edges };
}

// ── 4. Requirements Traceability Matrix (RTM) ───────────────────────────────

export interface RtmRow {
  stage: string;
  label: string;
  count: number;
  status: 'complete' | 'missing';
  detail: string;
}

export interface RtmReport {
  rows: RtmRow[];
  covered: number;
  total: number;
  pct: number;
  gaps: string[];
}

export function buildRequirementRtm(
  data: RequirementData,
  extras: { decisionTable?: DecisionTableSpec | null; processFlow?: string | null; hasWireframe?: boolean } = {}
): RtmReport {
  const rulesCount = extras.decisionTable?.rules.length ?? 0;
  const parsedFlow = extras.processFlow ? parseProcessFlow(extras.processFlow) : { nodes: [], edges: [] };
  const rows: RtmRow[] = [
    {
      stage: 'PM',
      label: 'Goal & KPIs',
      count: data.goal.trim() ? data.kpis.length : 0,
      status: data.goal.trim() && data.kpis.length > 0 ? 'complete' : 'missing',
      detail: data.goal.trim() ? `${data.kpis.length} KPI(s), scope ${data.scopeApproved ? 'approved' : 'pending'}` : 'Missing goal',
    },
    {
      stage: 'BA',
      label: 'Acceptance Criteria',
      count: data.acceptanceCriteria.length,
      status: data.acceptanceCriteria.length > 0 ? 'complete' : 'missing',
      detail: `${data.acceptanceCriteria.length} criteria, ${data.businessRules.length} rule(s)`,
    },
    {
      stage: 'BA',
      label: 'Decision Table',
      count: rulesCount,
      status: rulesCount > 0 ? 'complete' : 'missing',
      detail: rulesCount > 0 ? `${rulesCount} executable rule(s)` : 'No decision table saved',
    },
    {
      stage: 'BA',
      label: 'Process Diagram',
      count: parsedFlow.edges.length,
      status: parsedFlow.edges.length > 0 ? 'complete' : 'missing',
      detail: parsedFlow.edges.length > 0 ? `${parsedFlow.nodes.length} steps, ${parsedFlow.edges.length} edges` : 'No process map saved',
    },
    {
      stage: 'BA',
      label: 'Wireframe Sketch',
      count: extras.hasWireframe ? 1 : 0,
      status: extras.hasWireframe ? 'complete' : 'missing',
      detail: extras.hasWireframe ? 'Linked Excalidraw board' : 'No wireframe drawn yet',
    },
    {
      stage: 'Arch',
      label: 'Impacted Modules',
      count: data.impactedModules.length,
      status: data.impactedModules.length > 0 ? 'complete' : 'missing',
      detail: `${data.impactedModules.length} module(s), ${data.invariants.length} invariant(s)`,
    },
    {
      stage: 'Dev',
      label: 'Changed Files',
      count: data.changedFiles.length,
      status: data.changedFiles.length > 0 ? 'complete' : 'missing',
      detail: data.changedFiles.length > 0 ? `${data.changedFiles.length} file(s)` : 'No files logged yet',
    },
    {
      stage: 'QA',
      label: 'Verification Evidence',
      count: data.verificationEvidence.length,
      status: data.verificationEvidence.length > 0 && data.qaPassed ? 'complete' : 'missing',
      detail: data.verificationEvidence.length > 0 ? `${data.verificationEvidence.length} receipt(s), ${data.qaPassed ? 'passed' : 'unverified'}` : 'No test receipt attached',
    },
  ];

  const covered = rows.filter((r) => r.status === 'complete').length;
  const total = rows.length;
  const gaps = rows.filter((r) => r.status === 'missing').map((r) => `${r.stage}: ${r.label}`);
  return { rows, covered, total, pct: Math.round((covered / total) * 100), gaps };
}
