/**
 * Default Nested Temporal Scaffolding (Calendar / Cyclic Time).
 *
 * Strictly disjoint from:
 *   - Bitemporal record time (`src/core/timeline.ts`: validDate vs recordedDate)
 *   - Presentation playback clock (animation phase, speed, reducedMotion)
 *
 * ZERO external runtime dependencies and ZERO domain-specific vocabulary.
 */

export type TemporalLevel = 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year';

export interface TemporalLevelSpec {
  level: TemporalLevel;
  rank: number; // 0 (finest) -> 6 (coarsest)
  label: string;
  parentLevel?: TemporalLevel;
  /** Nominal count inside parentLevel (exact when exact===true, calendar average when exact===false). */
  unitsPerParent?: number;
  exact: boolean;
  note?: string;
}

export const CANONICAL_TEMPORAL_LEVELS: readonly TemporalLevel[] = [
  'second',
  'minute',
  'hour',
  'day',
  'week',
  'month',
  'year',
] as const;

export const TEMPORAL_LEVEL_SPECS: Record<TemporalLevel, TemporalLevelSpec> = {
  second: { level: 'second', rank: 0, label: 'Second', parentLevel: 'minute', unitsPerParent: 60, exact: true },
  minute: { level: 'minute', rank: 1, label: 'Minute', parentLevel: 'hour', unitsPerParent: 60, exact: true },
  hour: { level: 'hour', rank: 2, label: 'Hour', parentLevel: 'day', unitsPerParent: 24, exact: true, note: 'Civil DST days may have 23 or 25 hours.' },
  day: { level: 'day', rank: 3, label: 'Day', parentLevel: 'week', unitsPerParent: 7, exact: true },
  week: { level: 'week', rank: 4, label: 'Week (7 days)', parentLevel: 'month', unitsPerParent: 4.3452, exact: false, note: 'Average weeks per Gregorian month; exact year ratio is ~52.1775 weeks.' },
  month: { level: 'month', rank: 5, label: 'Month', parentLevel: 'year', unitsPerParent: 12, exact: true, note: 'Variable length: 28, 29, 30, or 31 days.' },
  year: { level: 'year', rank: 6, label: 'Year', exact: true, note: '365 days common, 366 days leap year.' },
};

/** Optional domain-specific cycle anchored cleanly onto canonical nested levels (e.g. quarter, semester, shift). */
export interface DomainCycleSpec {
  id: string;
  label: string;
  parentLevel: TemporalLevel;
  childLevel: TemporalLevel;
  countPerParent: number;
  exact: boolean;
  note?: string;
}

export interface TemporalScaleSelection {
  activeLevels: TemporalLevel[];
  domainCycles?: DomainCycleSpec[];
}

export interface TemporalValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
}

export function isTemporalLevel(value: unknown): value is TemporalLevel {
  return typeof value === 'string' && value in TEMPORAL_LEVEL_SPECS;
}

export function temporalRank(level: TemporalLevel): number {
  return TEMPORAL_LEVEL_SPECS[level].rank;
}

/**
 * Validates that chosen nested levels follow canonical finest->coarsest order
 * and that any domain cycles anchor cleanly onto coarser->finer canonical levels.
 */
export function validateTemporalScale(selection: TemporalScaleSelection): TemporalValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!Array.isArray(selection.activeLevels)) {
    return { ok: false, errors: ['activeLevels must be an array of canonical temporal levels.'], warnings };
  }

  const seen = new Set<TemporalLevel>();
  let prevRank = -1;
  for (const lvl of selection.activeLevels) {
    if (!isTemporalLevel(lvl)) {
      errors.push(`Unknown temporal level "${String(lvl)}". Allowed: ${CANONICAL_TEMPORAL_LEVELS.join(', ')}.`);
      continue;
    }
    if (seen.has(lvl)) {
      errors.push(`Duplicate temporal level "${lvl}" in activeLevels.`);
      continue;
    }
    seen.add(lvl);
    const r = temporalRank(lvl);
    if (r < prevRank) {
      errors.push(`activeLevels must be ordered finest-to-coarsest (saw "${lvl}" after coarser level).`);
    }
    prevRank = r;
  }

  for (const cyc of selection.domainCycles ?? []) {
    if (!cyc.id || !cyc.label) {
      errors.push('Every domainCycle must declare non-empty id and label.');
      continue;
    }
    if (!isTemporalLevel(cyc.parentLevel) || !isTemporalLevel(cyc.childLevel)) {
      errors.push(`domainCycle "${cyc.id}" must reference canonical parentLevel and childLevel.`);
      continue;
    }
    if (temporalRank(cyc.parentLevel) <= temporalRank(cyc.childLevel)) {
      errors.push(
        `domainCycle "${cyc.id}" parentLevel ("${cyc.parentLevel}") must be strictly coarser than childLevel ("${cyc.childLevel}").`
      );
    }
    if (typeof cyc.countPerParent !== 'number' || !Number.isFinite(cyc.countPerParent) || cyc.countPerParent <= 0) {
      errors.push(`domainCycle "${cyc.id}" countPerParent must be a finite number > 0.`);
    }
    if (!cyc.exact && (!cyc.note || cyc.note.trim().length < 8)) {
      warnings.push(`domainCycle "${cyc.id}" is approximate (exact: false) — add a short note stating the rounding/calendar rule.`);
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * Pure decomposition of a normalized fraction [0, 1] inside a calendar year
 * into repeating nested coordinates (month, week, dayOfWeek, hour, minute, second).
 * Explicitly decoupled from animation playback clocks!
 */
export interface NestedYearPosition {
  yearFraction: number;
  monthIndex: number;   // 0..11
  weekOfYear: number;   // 1..52
  dayOfWeek: number;    // 0..6 (Mon=0..Sun=6)
  hourOfDay: number;    // 0..23
  minuteOfHour: number; // 0..59
  secondOfMinute: number; // 0..59
}

export function decomposeYearFraction(fraction: number, daysInYear = 365): NestedYearPosition {
  const f = Math.max(0, Math.min(0.9999999, Number.isFinite(fraction) ? fraction : 0));
  const totalSeconds = Math.floor(f * daysInYear * 86400);
  const secondOfMinute = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const minuteOfHour = totalMinutes % 60;
  const totalHours = Math.floor(totalMinutes / 60);
  const hourOfDay = totalHours % 24;
  const totalDays = Math.floor(totalHours / 24);
  const dayOfWeek = totalDays % 7;
  const weekOfYear = Math.min(52, Math.floor(totalDays / 7) + 1);
  const monthIndex = Math.min(11, Math.floor(f * 12));
  return {
    yearFraction: f,
    monthIndex,
    weekOfYear,
    dayOfWeek,
    hourOfDay,
    minuteOfHour,
    secondOfMinute,
  };
}

/** Nominal conversion factor between two canonical levels (marks approx conversions explicitly). */
export function nominalRatio(fromLevel: TemporalLevel, toLevel: TemporalLevel): { factor: number; exact: boolean } {
  const secondsPer: Record<TemporalLevel, { s: number; exact: boolean }> = {
    second: { s: 1, exact: true },
    minute: { s: 60, exact: true },
    hour: { s: 3600, exact: true },
    day: { s: 86400, exact: true },
    week: { s: 7 * 86400, exact: true },
    month: { s: (365.2425 / 12) * 86400, exact: false },
    year: { s: 365.2425 * 86400, exact: false },
  };
  const a = secondsPer[fromLevel];
  const b = secondsPer[toLevel];
  const pairExact =
    (fromLevel === 'month' && toLevel === 'year') ||
    (fromLevel === 'year' && toLevel === 'month') ||
    (a.exact && b.exact);
  return {
    factor: fromLevel === 'month' && toLevel === 'year'
      ? 1 / 12
      : fromLevel === 'year' && toLevel === 'month'
        ? 12
        : a.s / b.s,
    exact: pairExact,
  };
}

export interface NestingNode {
  id: string;
  label: string;
  kind: 'canonical' | 'domain_cycle';
  rank: number;
  parentId?: string;
  unitsPerParent?: number;
  exact: boolean;
  note?: string;
}

/**
 * Resolves an ordered finest->coarsest nesting chain combining canonical calendar
 * levels with anchored domain cycles (e.g. `minute -> period -> day -> week -> month -> term -> year`).
 */
export function resolveNestingChain(
  activeLevels: ReadonlyArray<TemporalLevel>,
  domainCycles: ReadonlyArray<DomainCycleSpec> = []
): NestingNode[] {
  const ordered = activeLevels
    .filter(isTemporalLevel)
    .slice()
    .sort((a, b) => temporalRank(a) - temporalRank(b));

  const nodes: NestingNode[] = ordered.map((lvl) => ({
    id: lvl,
    label: TEMPORAL_LEVEL_SPECS[lvl].label,
    kind: 'canonical',
    rank: temporalRank(lvl),
    exact: TEMPORAL_LEVEL_SPECS[lvl].exact,
    note: TEMPORAL_LEVEL_SPECS[lvl].note,
  }));

  for (const cyc of domainCycles) {
    if (!isTemporalLevel(cyc.parentLevel) || !isTemporalLevel(cyc.childLevel)) continue;
    if (temporalRank(cyc.parentLevel) <= temporalRank(cyc.childLevel)) continue;
    const midRank = (temporalRank(cyc.parentLevel) + temporalRank(cyc.childLevel)) / 2;
    nodes.push({
      id: cyc.id,
      label: cyc.label,
      kind: 'domain_cycle',
      rank: midRank,
      parentId: cyc.parentLevel,
      unitsPerParent: cyc.countPerParent,
      exact: cyc.exact,
      note: cyc.note,
    });
  }

  nodes.sort((a, b) => a.rank - b.rank || (a.kind === 'domain_cycle' ? 1 : -1));
  for (let i = 0; i < nodes.length - 1; i += 1) {
    if (!nodes[i]!.parentId) nodes[i]!.parentId = nodes[i + 1]!.id;
  }
  return nodes;
}

/**
 * General Nested Time Drill-Down / Drill-Up Cursor.
 * Works over ANY ordered finest->coarsest NestingNode[] chain (e.g.
 * `second -> minute -> period -> day -> week -> month -> term -> year`).
 * Keeps selected indices anchored when drilling down into a child bucket or
 * drilling back up to an ancestor container, and computes the exact normalized
 * [startFraction, endFraction] interval of the active bucket for cross-view filtering.
 */
export interface NestedTimeCursor {
  /** Active node ID in the nesting chain (e.g. "year", "quarter", "week", "day", "block", "minute"). */
  activeLevelId: string;
  /** Selected 0-based bucket index at each level from coarsest down to activeLevelId. */
  selectedIndexByLevel: Record<string, number>;
}

export interface NestedTimeWindow {
  activeLevelId: string;
  /** Normalized [0, 1] start within the coarsest level of the chain. */
  startFraction: number;
  /** Normalized [0, 1] end within the coarsest level of the chain. */
  endFraction: number;
  /** Ordered breadcrumb from coarsest -> activeLevelId with selected index & child count. */
  breadcrumb: Array<{ levelId: string; label: string; index: number; count: number }>;
}

function defaultChildCount(child: NestingNode, parent?: NestingNode): number {
  if (typeof child.unitsPerParent === 'number' && child.unitsPerParent > 0) return Math.round(child.unitsPerParent);
  if (!parent) return 1;
  if (child.kind === 'canonical' && parent.kind === 'canonical') {
    const r = nominalRatio(parent.id as TemporalLevel, child.id as TemporalLevel);
    return Math.max(1, Math.round(r.factor));
  }
  return 1;
}

export function createNestedCursor(chain: ReadonlyArray<NestingNode>, startAtLevelId?: string): NestedTimeCursor {
  if (chain.length === 0) return { activeLevelId: '', selectedIndexByLevel: {} };
  const coarsestFirst = chain.slice().reverse();
  const target = startAtLevelId && coarsestFirst.some((n) => n.id === startAtLevelId)
    ? startAtLevelId
    : coarsestFirst[0]!.id;
  const selectedIndexByLevel: Record<string, number> = {};
  for (const n of coarsestFirst) {
    selectedIndexByLevel[n.id] = 0;
    if (n.id === target) break;
  }
  return { activeLevelId: target, selectedIndexByLevel };
}

/** Zooms IN one level (or directly to a finer descendant level) selecting childIndex. */
export function drillDownCursor(
  cursor: NestedTimeCursor,
  chain: ReadonlyArray<NestingNode>,
  childIndex = 0,
  targetLevelId?: string
): NestedTimeCursor {
  const coarsestFirst = chain.slice().reverse();
  const curIdx = coarsestFirst.findIndex((n) => n.id === cursor.activeLevelId);
  if (curIdx < 0 || curIdx >= coarsestFirst.length - 1) return cursor;
  const nextIdx = targetLevelId
    ? coarsestFirst.findIndex((n) => n.id === targetLevelId)
    : curIdx + 1;
  if (nextIdx <= curIdx || nextIdx >= coarsestFirst.length) return cursor;

  const nextSelected: Record<string, number> = { ...cursor.selectedIndexByLevel };
  for (let i = curIdx + 1; i <= nextIdx; i += 1) {
    const node = coarsestFirst[i]!;
    const parent = coarsestFirst[i - 1];
    const maxCount = defaultChildCount(node, parent);
    const chosen = i === nextIdx ? Math.max(0, Math.min(maxCount - 1, Math.floor(childIndex))) : (nextSelected[node.id] ?? 0);
    nextSelected[node.id] = Math.max(0, Math.min(maxCount - 1, chosen));
  }
  return { activeLevelId: coarsestFirst[nextIdx]!.id, selectedIndexByLevel: nextSelected };
}

/** Zooms OUT one level (or directly to a coarser ancestor level) preserving ancestor selections. */
export function drillUpCursor(
  cursor: NestedTimeCursor,
  chain: ReadonlyArray<NestingNode>,
  targetLevelId?: string
): NestedTimeCursor {
  const coarsestFirst = chain.slice().reverse();
  const curIdx = coarsestFirst.findIndex((n) => n.id === cursor.activeLevelId);
  if (curIdx <= 0) return cursor;
  const nextIdx = targetLevelId
    ? coarsestFirst.findIndex((n) => n.id === targetLevelId)
    : curIdx - 1;
  if (nextIdx < 0 || nextIdx >= curIdx) return cursor;

  const nextSelected: Record<string, number> = {};
  for (let i = 0; i <= nextIdx; i += 1) {
    const id = coarsestFirst[i]!.id;
    nextSelected[id] = cursor.selectedIndexByLevel[id] ?? 0;
  }
  return { activeLevelId: coarsestFirst[nextIdx]!.id, selectedIndexByLevel: nextSelected };
}

/** Computes the exact normalized [startFraction, endFraction] interval + breadcrumb for a nested cursor. */
export function getCursorWindow(cursor: NestedTimeCursor, chain: ReadonlyArray<NestingNode>): NestedTimeWindow {
  const coarsestFirst = chain.slice().reverse();
  const curIdx = coarsestFirst.findIndex((n) => n.id === cursor.activeLevelId);
  if (curIdx < 0) {
    return { activeLevelId: cursor.activeLevelId, startFraction: 0, endFraction: 1, breadcrumb: [] };
  }
  let start = 0;
  let span = 1;
  const breadcrumb: NestedTimeWindow['breadcrumb'] = [];
  for (let i = 0; i <= curIdx; i += 1) {
    const node = coarsestFirst[i]!;
    const parent = i > 0 ? coarsestFirst[i - 1] : undefined;
    const count = defaultChildCount(node, parent);
    const idx = Math.max(0, Math.min(count - 1, cursor.selectedIndexByLevel[node.id] ?? 0));
    span = span / count;
    start = start + idx * span;
    breadcrumb.push({ levelId: node.id, label: node.label, index: idx, count });
  }
  return {
    activeLevelId: cursor.activeLevelId,
    startFraction: start,
    endFraction: Math.min(1, start + span),
    breadcrumb,
  };
}

/** Generic filter returning items whose timestamp falls inside a nested cursor window mapped to [0, totalDuration]. */
export function filterByNestedWindow<T>(
  items: ReadonlyArray<T>,
  getTime: (item: T) => number,
  window: NestedTimeWindow,
  totalDuration: number
): T[] {
  const lo = window.startFraction * totalDuration;
  const hi = window.endFraction * totalDuration;
  return items.filter((item) => {
    const t = getTime(item);
    return t >= lo && t <= hi;
  });
}


