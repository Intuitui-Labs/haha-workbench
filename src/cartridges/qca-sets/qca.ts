import type { TablePayload } from '../../core/payloads.js';

export interface QcaTruthRow {
  pattern: string;
  values: Record<string, 0 | 1>;
  caseIds: string[];
  n: number;
  outcomeOnes: number;
  consistency: number;
  classification: 'positive' | 'negative' | 'contradictory';
}

export interface QcaNecessityStat {
  term: string;
  consistency: number;
  coverage: number;
}

export interface QcaMissingCell {
  caseId: string;
  column: string;
  rawValue: unknown;
}

export interface QcaAnalysisResult {
  conditions: string[];
  outcome: string;
  threshold: number;
  totalInputRows: number;
  caseCount: number;
  excludedCaseIds: string[];
  missingCells: QcaMissingCell[];
  positiveCases: number;
  truthTable: QcaTruthRow[];
  necessity: QcaNecessityStat[];
  primeImplicants: string[];
  solutionFormula: string;
  solutionConsistency: number;
  solutionCoverage: number;
}

const MISSING_TOKENS = new Set(['', 'unknown', 'na', 'n/a', 'null', 'undefined', '?', '-']);

function toBit(val: unknown): 0 | 1 | null {
  if (val === 1 || val === true || val === '1') return 1;
  if (val === 0 || val === false || val === '0') return 0;
  if (typeof val === 'string') {
    const norm = val.trim().toLowerCase();
    if (norm === 'true' || norm === 'yes') return 1;
    if (norm === 'false' || norm === 'no') return 0;
    if (MISSING_TOKENS.has(norm)) return null;
  }
  return null;
}

/** Combine two ternary implicant strings (chars: '0' | '1' | '-') if they differ in exactly one position. */
function combineImplicants(a: string, b: string): string | null {
  let diffIdx = -1;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      if (diffIdx !== -1) return null;
      diffIdx = i;
    }
  }
  if (diffIdx === -1) return null;
  return a.slice(0, diffIdx) + '-' + a.slice(diffIdx + 1);
}

function coversPattern(implicant: string, pattern: string): boolean {
  for (let i = 0; i < implicant.length; i++) {
    if (implicant[i] !== '-' && implicant[i] !== pattern[i]) return false;
  }
  return true;
}

function formatImplicant(implicant: string, conditions: string[]): string {
  const literals: string[] = [];
  for (let i = 0; i < implicant.length; i++) {
    const ch = implicant[i];
    const cond = conditions[i]!;
    if (ch === '1') literals.push(cond);
    else if (ch === '0') literals.push(`~${cond}`);
  }
  return literals.length > 0 ? literals.join(' * ') : '1';
}

/**
 * Pure-TS conservative Quine-McCluskey minimization over positive truth-table patterns.
 * Returns a minimal covering set of prime implicants (greedy essential-first).
 */
function minimizePatterns(positivePatterns: string[]): string[] {
  if (positivePatterns.length === 0) return [];
  let current = [...new Set(positivePatterns)];
  const primes = new Set<string>();

  while (current.length > 0) {
    const used = new Set<string>();
    const next = new Set<string>();
    for (let i = 0; i < current.length; i++) {
      for (let j = i + 1; j < current.length; j++) {
        const combined = combineImplicants(current[i]!, current[j]!);
        if (combined !== null) {
          used.add(current[i]!);
          used.add(current[j]!);
          next.add(combined);
        }
      }
    }
    for (const term of current) {
      if (!used.has(term)) primes.add(term);
    }
    current = [...next];
  }

  // Greedy essential-first set cover
  const remaining = new Set(positivePatterns);
  const allPrimes = [...primes].sort((a, b) => {
    const dashesA = [...a].filter((c) => c === '-').length;
    const dashesB = [...b].filter((c) => c === '-').length;
    return dashesB - dashesA || a.localeCompare(b);
  });
  const chosen: string[] = [];

  // 1. Pick essential prime implicants
  for (const pat of positivePatterns) {
    const covering = allPrimes.filter((p) => coversPattern(p, pat));
    if (covering.length === 1 && !chosen.includes(covering[0]!)) {
      chosen.push(covering[0]!);
      for (const r of [...remaining]) {
        if (coversPattern(covering[0]!, r)) remaining.delete(r);
      }
    }
  }

  // 2. Cover any remaining patterns greedily
  while (remaining.size > 0) {
    let best: string | null = null;
    let bestCount = -1;
    for (const p of allPrimes) {
      if (chosen.includes(p)) continue;
      let count = 0;
      for (const r of remaining) if (coversPattern(p, r)) count++;
      if (count > bestCount) {
        bestCount = count;
        best = p;
      }
    }
    if (!best || bestCount <= 0) break;
    chosen.push(best);
    for (const r of [...remaining]) {
      if (coversPattern(best, r)) remaining.delete(r);
    }
  }

  return chosen;
}

/**
 * Pure TypeScript Crisp-Set Qualitative Comparative Analysis (csQCA).
 * Zero DOM, zero React, zero Node deps — runs identically in CLI, MCP, browser, and tests.
 */
export function runCsQca(table: TablePayload, threshold = 0.8): QcaAnalysisResult {
  const conditionCols = table.columns.filter((c) => c.role === 'condition');
  const outcomeCol = table.columns.find((c) => c.role === 'outcome');

  const conditions =
    conditionCols.length > 0
      ? conditionCols.map((c) => c.key)
      : table.columns.filter((c) => c.type === 'set' || c.type === 'boolean').slice(0, -1).map((c) => c.key);
  const outcome =
    outcomeCol?.key ??
    table.columns.filter((c) => c.type === 'set' || c.type === 'boolean').slice(-1)[0]?.key ??
    '';

  if (conditions.length === 0 || !outcome) {
    return {
      conditions,
      outcome,
      threshold,
      totalInputRows: table.rows.length,
      caseCount: 0,
      excludedCaseIds: [],
      missingCells: [],
      positiveCases: 0,
      truthTable: [],
      necessity: [],
      primeImplicants: [],
      solutionFormula: '∅',
      solutionConsistency: 0,
      solutionCoverage: 0,
    };
  }

  const groups = new Map<string, QcaTruthRow>();
  let totalY = 0;
  const excludedCaseIds: string[] = [];
  const missingCells: QcaMissingCell[] = [];
  const parsedCases: Array<{ id: string; pattern: string; values: Record<string, 0 | 1>; y: 0 | 1 }> = [];

  for (const row of table.rows) {
    const values: Record<string, 0 | 1> = {};
    let pattern = '';
    let rowHasMissing = false;

    for (const cond of conditions) {
      const bit = toBit(row.cells[cond]);
      if (bit === null) {
        missingCells.push({ caseId: row.id, column: cond, rawValue: row.cells[cond] });
        rowHasMissing = true;
      } else {
        values[cond] = bit;
        pattern += String(bit);
      }
    }

    const y = toBit(row.cells[outcome]);
    if (y === null) {
      missingCells.push({ caseId: row.id, column: outcome, rawValue: row.cells[outcome] });
      rowHasMissing = true;
    }

    if (rowHasMissing || y === null) {
      excludedCaseIds.push(row.id);
      continue;
    }

    totalY += y;

    const existing = groups.get(pattern);
    if (!existing) {
      groups.set(pattern, {
        pattern,
        values,
        caseIds: [row.id],
        n: 1,
        outcomeOnes: y,
        consistency: y,
        classification: y === 1 ? 'positive' : 'negative',
      });
    } else {
      existing.caseIds.push(row.id);
      existing.n += 1;
      existing.outcomeOnes += y;
    }
    parsedCases.push({ id: row.id, pattern, values, y });
  }

  const truthTable = [...groups.values()]
    .map((g) => {
      const consistency = Number((g.outcomeOnes / g.n).toFixed(4));
      const classification: QcaTruthRow['classification'] =
        consistency >= threshold ? 'positive' : consistency === 0 ? 'negative' : 'contradictory';
      return { ...g, consistency, classification };
    })
    .sort((a, b) => b.consistency - a.consistency || a.pattern.localeCompare(b.pattern));

  // Necessity for each condition & negation
  const necessity: QcaNecessityStat[] = [];
  for (const cond of conditions) {
    for (const negated of [false, true]) {
      let countX = 0;
      let countXY = 0;
      for (const c of parsedCases) {
        const hit = negated ? c.values[cond] === 0 : c.values[cond] === 1;
        if (hit) {
          countX += 1;
          if (c.y === 1) countXY += 1;
        }
      }
      necessity.push({
        term: negated ? `~${cond}` : cond,
        consistency: totalY === 0 ? 0 : Number((countXY / totalY).toFixed(4)),
        coverage: countX === 0 ? 0 : Number((countXY / countX).toFixed(4)),
      });
    }
  }

  const positivePatterns = truthTable.filter((r) => r.classification === 'positive').map((r) => r.pattern);
  const minimized = minimizePatterns(positivePatterns);
  const primeImplicants = minimized.map((m) => formatImplicant(m, conditions));
  const solutionFormula = primeImplicants.length > 0 ? `${primeImplicants.join(' + ')} → ${outcome}` : `∅ → ${outcome}`;

  let solCases = 0;
  let solY = 0;
  for (const c of parsedCases) {
    if (minimized.some((m) => coversPattern(m, c.pattern))) {
      solCases += 1;
      if (c.y === 1) solY += 1;
    }
  }

  return {
    conditions,
    outcome,
    threshold,
    totalInputRows: table.rows.length,
    caseCount: parsedCases.length,
    excludedCaseIds,
    missingCells,
    positiveCases: totalY,
    truthTable,
    necessity,
    primeImplicants,
    solutionFormula,
    solutionConsistency: solCases === 0 ? 0 : Number((solY / solCases).toFixed(4)),
    solutionCoverage: totalY === 0 ? 0 : Number((solY / totalY).toFixed(4)),
  };
}
