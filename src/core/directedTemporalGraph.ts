/**
 * Domain-free Directed, Weighted, Asymmetric Temporal Graph Engine.
 *
 * Strictly distinguishes:
 *   - Edge (from -> to) vs Edge (to -> from): never auto-symmetrized!
 *   - Fast temporal event stream (e.g., 20-second intervals inside a 40-min block)
 *     vs aggregated cumulative weights vs top-vs-bottom divergence (never hides
 *     bimodal splits behind a flat mean line!).
 *   - Sensor-proximity undirected events (flagged explicitly) vs true directed
 *     nominations / actions (flagged explicitly).
 *
 * ZERO external runtime dependencies and ZERO domain-specific vocabulary.
 */

export interface DirectedRelationEvent {
  tSec: number;
  from: string;
  to: string;
  weight: number;
  channel: string;
  directed: boolean;
  /** Optional origin flag so empirical vs user-added events never blur silently. */
  origin?: 'empirical' | 'user_added' | 'simulated';
}

export interface DirectedEdgeState {
  from: string;
  to: string;
  weight: number;
  count: number;
  firstSeenSec: number;
  lastSeenSec: number;
  channel: string;
}

export interface DyadAsymmetryPair {
  a: string;
  b: string;
  weightAB: number;
  weightBA: number;
  /** 0 = symmetric equal weight, 1 = strictly one-way (missing reverse edge). */
  asymmetryIndex: number;
  kind: 'one_way_a_to_b' | 'one_way_b_to_a' | 'unequal_bidirectional' | 'symmetric';
}

export interface AsymmetryReport {
  directedEdgeCount: number;
  dyadCount: number;
  oneWayDyadCount: number;
  unequalWeightDyadCount: number;
  symmetricDyadCount: number;
  oneWayFraction: number;
  pairs: DyadAsymmetryPair[];
}

export interface DivergenceSummary {
  /** Weighted incoming degree per node (keeps directed in != out distinct). */
  inWeight: Record<string, number>;
  /** Weighted outgoing degree per node. */
  outWeight: Record<string, number>;
  meanIn: number;
  topQuartileMean: number;
  bottomQuartileMean: number;
  /** Top-minus-bottom gap (never cancels out like a flat mean line!). */
  spreadGap: number;
}

export function aggregateDirectedWindow(
  events: ReadonlyArray<DirectedRelationEvent>,
  fromSec = -Infinity,
  toSec = Infinity,
  channelFilter?: string
): DirectedEdgeState[] {
  const map = new Map<string, DirectedEdgeState>();
  const addOne = (from: string, to: string, ev: DirectedRelationEvent) => {
    const key = `${from}\u0000${to}\u0000${ev.channel}`;
    const prev = map.get(key);
    if (!prev) {
      map.set(key, {
        from,
        to,
        weight: ev.weight,
        count: 1,
        firstSeenSec: ev.tSec,
        lastSeenSec: ev.tSec,
        channel: ev.channel,
      });
    } else {
      prev.weight += ev.weight;
      prev.count += 1;
      prev.firstSeenSec = Math.min(prev.firstSeenSec, ev.tSec);
      prev.lastSeenSec = Math.max(prev.lastSeenSec, ev.tSec);
    }
  };

  for (const ev of events) {
    if (ev.tSec < fromSec || ev.tSec > toSec) continue;
    if (channelFilter && ev.channel !== channelFilter) continue;
    addOne(ev.from, ev.to, ev);
    if (!ev.directed) addOne(ev.to, ev.from, ev);
  }
  return Array.from(map.values()).sort((x, y) => y.weight - x.weight || x.from.localeCompare(y.from));
}

export function computeAsymmetryReport(edges: ReadonlyArray<{ from: string; to: string; weight: number }>): AsymmetryReport {
  const wMap = new Map<string, number>();
  const pairKeys = new Map<string, [string, string]>();

  for (const e of edges) {
    if (e.from === e.to || e.weight <= 0) continue;
    const k = `${e.from}\u0000${e.to}`;
    wMap.set(k, (wMap.get(k) ?? 0) + e.weight);
    const [a, b] = e.from < e.to ? [e.from, e.to] : [e.to, e.from];
    pairKeys.set(`${a}\u0000${b}`, [a, b]);
  }

  const pairs: DyadAsymmetryPair[] = [];
  let oneWayDyadCount = 0;
  let unequalWeightDyadCount = 0;
  let symmetricDyadCount = 0;

  for (const [a, b] of pairKeys.values()) {
    const wAB = wMap.get(`${a}\u0000${b}`) ?? 0;
    const wBA = wMap.get(`${b}\u0000${a}`) ?? 0;
    const total = wAB + wBA;
    const asym = total > 0 ? Math.abs(wAB - wBA) / total : 0;
    let kind: DyadAsymmetryPair['kind'];
    if (wAB > 0 && wBA === 0) {
      kind = 'one_way_a_to_b';
      oneWayDyadCount += 1;
    } else if (wBA > 0 && wAB === 0) {
      kind = 'one_way_b_to_a';
      oneWayDyadCount += 1;
    } else if (Math.abs(wAB - wBA) > 1e-9) {
      kind = 'unequal_bidirectional';
      unequalWeightDyadCount += 1;
    } else {
      kind = 'symmetric';
      symmetricDyadCount += 1;
    }
    pairs.push({ a, b, weightAB: wAB, weightBA: wBA, asymmetryIndex: asym, kind });
  }

  pairs.sort((x, y) => y.asymmetryIndex - x.asymmetryIndex || (y.weightAB + y.weightBA) - (x.weightAB + x.weightBA));
  const dyadCount = pairs.length;
  return {
    directedEdgeCount: wMap.size,
    dyadCount,
    oneWayDyadCount,
    unequalWeightDyadCount,
    symmetricDyadCount,
    oneWayFraction: dyadCount > 0 ? oneWayDyadCount / dyadCount : 0,
    pairs,
  };
}

/** Computes top-vs-bottom quartile divergence so opposing trajectories never cancel into a flat mean. */
export function computeDivergenceSummary(
  nodeIds: ReadonlyArray<string>,
  edges: ReadonlyArray<{ from: string; to: string; weight: number }>
): DivergenceSummary {
  const inWeight: Record<string, number> = {};
  const outWeight: Record<string, number> = {};
  for (const id of nodeIds) {
    inWeight[id] = 0;
    outWeight[id] = 0;
  }
  for (const e of edges) {
    if (e.from in outWeight) outWeight[e.from]! += e.weight;
    if (e.to in inWeight) inWeight[e.to]! += e.weight;
  }
  const sorted = nodeIds.map((id) => inWeight[id] ?? 0).sort((a, b) => a - b);
  const n = sorted.length;
  if (n === 0) return { inWeight, outWeight, meanIn: 0, topQuartileMean: 0, bottomQuartileMean: 0, spreadGap: 0 };
  const q = Math.max(1, Math.floor(n / 4));
  const bottom = sorted.slice(0, q);
  const top = sorted.slice(n - q);
  const mean = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length);
  const topQuartileMean = mean(top);
  const bottomQuartileMean = mean(bottom);
  return {
    inWeight,
    outWeight,
    meanIn: mean(sorted),
    topQuartileMean,
    bottomQuartileMean,
    spreadGap: topQuartileMean - bottomQuartileMean,
  };
}

export function appendRelationEvent(
  events: ReadonlyArray<DirectedRelationEvent>,
  next: DirectedRelationEvent
): DirectedRelationEvent[] {
  return [...events, next].sort((a, b) => a.tSec - b.tSec);
}
