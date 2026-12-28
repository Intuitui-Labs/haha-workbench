/**
 * Pure-TS QA & Verification Mini-Workbench Engine (zero external runtime deps).
 *
 * Powers the interactive QA workspace inside HAHA Workbench:
 *   1. Auto-seeds test cases from BA acceptance criteria & decision table rows
 *   2. Summarizes pass/fail/skipped/untested counts and acceptance-criteria coverage
 *   3. Normalizes persisted QA matrices from GraphNode metadata
 */

import type { DecisionTableSpec } from './baWorkbench.js';
import type { RequirementData } from './cycle.js';

export type QaCaseStatus = 'untested' | 'pass' | 'fail' | 'skipped';
export type QaCaseSource = 'criteria' | 'decision_table' | 'manual';

export interface QaTestCase {
  id: string;
  title: string;
  source: QaCaseSource;
  sourceRef?: string;
  expected?: string;
  status: QaCaseStatus;
  note?: string;
}

export interface QaMatrixSummary {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  untested: number;
  criteriaTotal: number;
  criteriaCovered: number;
  coveragePct: number;
  hasFailure: boolean;
  allPassing: boolean;
}

function asStatus(v: unknown): QaCaseStatus {
  return v === 'pass' || v === 'fail' || v === 'skipped' ? v : 'untested';
}

function asSource(v: unknown): QaCaseSource {
  return v === 'criteria' || v === 'decision_table' ? v : 'manual';
}

export function normalizeQaCases(raw: unknown): QaTestCase[] {
  if (!Array.isArray(raw)) return [];
  const out: QaTestCase[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const title = typeof obj.title === 'string' ? obj.title.trim() : '';
    if (!title) continue;
    out.push({
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : `tc:${i + 1}`,
      title,
      source: asSource(obj.source),
      sourceRef: typeof obj.sourceRef === 'string' ? obj.sourceRef : undefined,
      expected: typeof obj.expected === 'string' ? obj.expected : undefined,
      status: asStatus(obj.status),
      note: typeof obj.note === 'string' ? obj.note : undefined,
    });
  }
  return out;
}

/**
 * Seeds QA test cases from BA acceptance criteria and decision table rows,
 * preserving existing status/notes for any ID that is already present.
 */
export function seedQaCasesFromBa(
  data: Pick<RequirementData, 'acceptanceCriteria' | 'decisionTable'>,
  existing: readonly QaTestCase[] = []
): QaTestCase[] {
  const byId = new Map<string, QaTestCase>();
  for (const tc of existing) {
    byId.set(tc.id, { ...tc });
  }

  const seeded: QaTestCase[] = [];

  // 1. From BA Acceptance Criteria (EARS statements)
  const criteria = data.acceptanceCriteria.map((s) => s.trim()).filter(Boolean);
  criteria.forEach((criterion, idx) => {
    const id = `tc:ac-${idx + 1}`;
    const prev = byId.get(id);
    if (prev) {
      seeded.push({ ...prev, title: criterion, source: 'criteria', sourceRef: `AC-${idx + 1}` });
      byId.delete(id);
    } else {
      seeded.push({
        id,
        title: criterion,
        source: 'criteria',
        sourceRef: `AC-${idx + 1}`,
        expected: 'Behavior matches acceptance criterion.',
        status: 'untested',
      });
    }
  });

  // 2. From BA Decision Table rules (if present)
  const dt = data.decisionTable as DecisionTableSpec | undefined;
  if (dt && Array.isArray(dt.rules)) {
    for (const row of dt.rules) {
      const id = `tc:dt-${row.id}`;
      const whenPart = Object.entries(row.inputs ?? {})
        .map(([k, v]) => `${k}=${v}`)
        .join(', ');
      const thenPart = Object.entries(row.outputs ?? {})
        .map(([k, v]) => `${k}=${v}`)
        .join(', ');
      const title = row.description?.trim()
        ? `Rule ${row.id}: ${row.description.trim()}`
        : `Rule ${row.id}: WHEN ${whenPart}`;
      const prev = byId.get(id);
      if (prev) {
        seeded.push({
          ...prev,
          title,
          source: 'decision_table',
          sourceRef: row.id,
          expected: thenPart || prev.expected,
        });
        byId.delete(id);
      } else {
        seeded.push({
          id,
          title,
          source: 'decision_table',
          sourceRef: row.id,
          expected: thenPart || undefined,
          status: 'untested',
        });
      }
    }
  }

  // 3. Preserve any manual test cases (and unmatched prior entries)
  for (const leftover of byId.values()) {
    seeded.push(leftover);
  }

  return seeded;
}

export function summarizeQaMatrix(
  cases: readonly QaTestCase[],
  acceptanceCriteria: readonly string[] = []
): QaMatrixSummary {
  const passed = cases.filter((c) => c.status === 'pass').length;
  const failed = cases.filter((c) => c.status === 'fail').length;
  const skipped = cases.filter((c) => c.status === 'skipped').length;
  const untested = cases.filter((c) => c.status === 'untested').length;
  const total = cases.length;

  const criteriaTotal = acceptanceCriteria.map((s) => s.trim()).filter(Boolean).length;
  const criteriaCovered = cases.filter(
    (c) => c.source === 'criteria' && (c.status === 'pass' || c.status === 'skipped')
  ).length;
  const coveragePct =
    criteriaTotal > 0
      ? Math.min(100, Math.round((criteriaCovered / criteriaTotal) * 100))
      : total > 0
        ? Math.round(((passed + skipped) / total) * 100)
        : 0;

  return {
    total,
    passed,
    failed,
    skipped,
    untested,
    criteriaTotal,
    criteriaCovered,
    coveragePct,
    hasFailure: failed > 0,
    allPassing: total > 0 && failed === 0 && untested === 0 && passed > 0,
  };
}
