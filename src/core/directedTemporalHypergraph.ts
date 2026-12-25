/**
 * Domain-free Directed Temporal Hypergraph, Motif Counter, RHEM-Inspired Null Baseline,
 * Chronological Split (TGB/TGB-Seq aligned), and Davis–Sumara 5-Condition Diagnostics.
 *
 * Promotes three provisional Layer M foundations (`ontology/foundations/`) into concrete code:
 *   - G5 (`eventKind`): distinguishes `'ground_event' | 'inferred_group' | 'partial_record'`
 *   - G6 (`timeArrow`): distinguishes `'crystallized_past' | 'simulated_future'`
 *   - G7 (`observerId`): preserves observer-specific records without erasing asymmetry
 *
 * ZERO external runtime dependencies and ZERO domain-specific vocabulary.
 */
import type { DirectedRelationEvent } from './directedTemporalGraph.js';
import { giniCoefficient } from './interactionDynamics.js';

export type FoundationEventKind = 'ground_event' | 'inferred_group' | 'partial_record';
export type FoundationTimeArrow = 'crystallized_past' | 'simulated_future';

export interface DirectedHyperEvent {
  tSec: number;
  /** Group of initiating nodes (length >= 1). */
  sources: string[];
  /** Group of receiving nodes (length >= 1). */
  targets: string[];
  weight: number;
  channel: string;
  directed: boolean;
  origin: 'empirical' | 'user_added' | 'simulated';
  /** G5: separates raw observation from inferred co-presence or partial archival record. */
  eventKind: FoundationEventKind;
  /** G6: separates observed history from simulated projection. */
  timeArrow: FoundationTimeArrow;
  /** G7: keeps different observer streams distinguishable. */
  observerId?: string;
}

export interface PairwiseProjectionResult {
  edges: DirectedRelationEvent[];
  higherOrderEventCount: number;
  lossinessWarnings: string[];
}

export interface TemporalMotifCounts {
  windowSec: number;
  groupBroadcast: number;
  reciprocalPair: number;
  relayChain: number;
  unreciprocatedSinkNodes: string[];
}

export interface RhemNullBaselineReport {
  seed: number;
  permutations: number;
  observedGini: number;
  nullMeanGini: number;
  nullStdGini: number;
  giniZScore: number;
  observedTopBottomGap: number;
  nullMeanGap: number;
  nullStdGap: number;
  gapZScore: number;
  verdict: 'worse_than_chance' | 'indistinguishable_from_chance' | 'more_equitable_than_chance';
  note: string;
}

export interface ChronologicalSplitResult<T extends { tSec: number }> {
  train: T[];
  val: T[];
  test: T[];
  trainEndSec: number;
  valEndSec: number;
  edgeRepetitionRateInTest: number;
  leakageWarning?: string;
}

/**
 * Domain-free structural proxy indicators inspired by the 5 enabling conditions
 * of Davis & Sumara (2006) for self-organizing nested adaptive systems.
 * Diagnostic proxies only — NEVER sufficient guarantees of collective emergence.
 */
export interface ComplexityConditionsReport {
  internalDiversity: number;
  internalRedundancy: number;
  enablingConstraintBalance: number;
  neighborInteractionRatio: number;
  distributedControlIndex: number;
  doesNotClaim: string;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizedEntropy(counts: ReadonlyArray<number>): number {
  const pos = counts.filter((c) => c > 0);
  if (pos.length <= 1) return 0;
  const total = pos.reduce((a, b) => a + b, 0);
  let h = 0;
  for (const c of pos) {
    const p = c / total;
    h -= p * Math.log(p);
  }
  return clamp01(h / Math.log(pos.length));
}

/**
 * Expands directed hyperedges into pairwise directed edges WITHOUT hiding lossiness.
 * Flags every event where |sources| > 1 or |targets| > 1.
 */
export function expandHyperToPairwise(events: ReadonlyArray<DirectedHyperEvent>): PairwiseProjectionResult {
  const edges: DirectedRelationEvent[] = [];
  let higherOrderEventCount = 0;
  for (const ev of events) {
    if (ev.sources.length > 1 || ev.targets.length > 1) {
      higherOrderEventCount += 1;
    }
    for (const from of ev.sources) {
      for (const to of ev.targets) {
        if (from === to) continue;
        edges.push({
          tSec: ev.tSec,
          from,
          to,
          weight: ev.weight,
          channel: ev.channel,
          directed: ev.directed,
          origin: ev.origin,
        });
      }
    }
  }
  const lossinessWarnings: string[] = [];
  if (higherOrderEventCount > 0) {
    lossinessWarnings.push(
      `Flattened ${higherOrderEventCount} higher-order group event(s) into pairwise edges; simultaneous group context was lost.`
    );
  }
  return { edges, higherOrderEventCount, lossinessWarnings };
}

/** Groups simultaneous undirected pairwise events at the same tick into inferred hyperedges (G5: inferred_group). */
export function inferSimultaneousHyperEvents(
  events: ReadonlyArray<DirectedRelationEvent>,
  observerId = 'inferred:co_occurrence'
): DirectedHyperEvent[] {
  const buckets = new Map<string, DirectedRelationEvent[]>();
  for (const ev of events) {
    const key = `${ev.tSec}\u0000${ev.channel}\u0000${ev.directed ? 'd' : 'u'}`;
    const list = buckets.get(key) ?? [];
    list.push(ev);
    buckets.set(key, list);
  }
  const out: DirectedHyperEvent[] = [];
  for (const list of buckets.values()) {
    const first = list[0]!;
    if (first.directed) {
      // Group same source emitting multiple targets at exact same tick
      const bySource = new Map<string, DirectedRelationEvent[]>();
      for (const ev of list) {
        const sub = bySource.get(ev.from) ?? [];
        sub.push(ev);
        bySource.set(ev.from, sub);
      }
      for (const [src, sub] of bySource.entries()) {
        const targets = [...new Set(sub.map((e) => e.to))].sort();
        const totalW = sub.reduce((a, e) => a + e.weight, 0);
        out.push({
          tSec: first.tSec,
          sources: [src],
          targets,
          weight: targets.length > 0 ? totalW / targets.length : first.weight,
          channel: first.channel,
          directed: true,
          origin: first.origin ?? 'empirical',
          eventKind: targets.length > 1 ? 'inferred_group' : 'ground_event',
          timeArrow: first.origin === 'simulated' ? 'simulated_future' : 'crystallized_past',
          observerId,
        });
      }
    } else {
      // Connected components of undirected co-occurring edges at same timestamp
      const adj = new Map<string, Set<string>>();
      for (const ev of list) {
        if (!adj.has(ev.from)) adj.set(ev.from, new Set());
        if (!adj.has(ev.to)) adj.set(ev.to, new Set());
        adj.get(ev.from)!.add(ev.to);
        adj.get(ev.to)!.add(ev.from);
      }
      const seen = new Set<string>();
      for (const node of adj.keys()) {
        if (seen.has(node)) continue;
        const comp: string[] = [];
        const stack = [node];
        seen.add(node);
        while (stack.length > 0) {
          const cur = stack.pop()!;
          comp.push(cur);
          for (const nb of adj.get(cur) ?? []) {
            if (!seen.has(nb)) {
              seen.add(nb);
              stack.push(nb);
            }
          }
        }
        comp.sort();
        out.push({
          tSec: first.tSec,
          sources: comp,
          targets: comp,
          weight: first.weight,
          channel: first.channel,
          directed: false,
          origin: first.origin ?? 'empirical',
          eventKind: comp.length > 2 ? 'inferred_group' : 'ground_event',
          timeArrow: first.origin === 'simulated' ? 'simulated_future' : 'crystallized_past',
          observerId,
        });
      }
    }
  }
  return out.sort((a, b) => a.tSec - b.tSec);
}

/** Counts short-window temporal motifs without collapsing the event stream into static averages. */
export function countTemporalMotifs(
  events: ReadonlyArray<DirectedHyperEvent>,
  nodeIds: ReadonlyArray<string>,
  windowSec: number
): TemporalMotifCounts {
  const sorted = [...events].sort((a, b) => a.tSec - b.tSec);
  const groupBroadcast = sorted.filter((ev) => ev.sources.length === 1 && ev.targets.length >= 2).length;

  const pairEvents = sorted.flatMap((ev) =>
    ev.sources.flatMap((s) =>
      ev.targets.filter((t) => t !== s).map((t) => ({ tSec: ev.tSec, from: s, to: t }))
    )
  );

  let reciprocalPair = 0;
  let relayChain = 0;
  const incomingCount = new Map<string, number>();
  const outgoingCount = new Map<string, number>();
  for (const id of nodeIds) {
    incomingCount.set(id, 0);
    outgoingCount.set(id, 0);
  }
  for (const p of pairEvents) {
    outgoingCount.set(p.from, (outgoingCount.get(p.from) ?? 0) + 1);
    incomingCount.set(p.to, (incomingCount.get(p.to) ?? 0) + 1);
  }

  for (let i = 0; i < pairEvents.length; i += 1) {
    const a = pairEvents[i]!;
    for (let j = i + 1; j < pairEvents.length; j += 1) {
      const b = pairEvents[j]!;
      if (b.tSec - a.tSec > windowSec) break;
      if (b.from === a.to && b.to === a.from) {
        reciprocalPair += 1;
      } else if (b.from === a.to && b.to !== a.from) {
        relayChain += 1;
      }
    }
  }

  const unreciprocatedSinkNodes = nodeIds.filter(
    (id) => (incomingCount.get(id) ?? 0) > 0 && (outgoingCount.get(id) ?? 0) === 0
  );

  return { windowSec, groupBroadcast, reciprocalPair, relayChain, unreciprocatedSinkNodes };
}

function incomingTotals(events: ReadonlyArray<DirectedHyperEvent>, nodeIds: ReadonlyArray<string>): number[] {
  const map = new Map<string, number>();
  for (const id of nodeIds) map.set(id, 0);
  for (const ev of events) {
    for (const t of ev.targets) {
      if (map.has(t)) map.set(t, (map.get(t) ?? 0) + ev.weight);
    }
  }
  return nodeIds.map((id) => map.get(id) ?? 0);
}

function topBottomGap(vals: ReadonlyArray<number>): number {
  if (vals.length === 0) return 0;
  const s = [...vals].sort((a, b) => a - b);
  const q = Math.max(1, Math.floor(s.length / 4));
  const mean = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length);
  return mean(s.slice(s.length - q)) - mean(s.slice(0, q));
}

/**
 * Deterministic seeded permutation null baseline inspired by Relational Hyperevent Models (RHEM).
 * Preserves each hyperedge's cardinality (|targets|) and weight while randomly reassigning targets
 * across `nodeIds` to test whether observed inequality exceeds random repetition chance.
 */
export function computeRhemNullBaseline(
  events: ReadonlyArray<DirectedHyperEvent>,
  nodeIds: ReadonlyArray<string>,
  opts: { seed?: number; permutations?: number } = {}
): RhemNullBaselineReport {
  const seed = opts.seed ?? 42;
  const permutations = Math.max(20, opts.permutations ?? 120);
  const obsTotals = incomingTotals(events, nodeIds);
  const observedGini = giniCoefficient(obsTotals);
  const observedTopBottomGap = topBottomGap(obsTotals);

  const rand = mulberry32(seed);
  const nullGinis: number[] = [];
  const nullGaps: number[] = [];

  for (let p = 0; p < permutations; p += 1) {
    const totals = new Array<number>(nodeIds.length).fill(0);
    for (const ev of events) {
      const k = Math.min(ev.targets.length, nodeIds.length);
      // Partial Fisher–Yates pick k distinct random recipients
      const picked = new Set<number>();
      let guard = 0;
      while (picked.size < k && guard < nodeIds.length * 4) {
        picked.add(Math.floor(rand() * nodeIds.length));
        guard += 1;
      }
      for (const idx of picked) totals[idx]! += ev.weight;
    }
    nullGinis.push(giniCoefficient(totals));
    nullGaps.push(topBottomGap(totals));
  }

  const stat = (arr: number[]) => {
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    const variance = arr.reduce((a, v) => a + (v - mean) ** 2, 0) / arr.length;
    return { mean, std: Math.sqrt(variance) };
  };
  const gStat = stat(nullGinis);
  const dStat = stat(nullGaps);
  const giniZScore = gStat.std > 1e-9 ? (observedGini - gStat.mean) / gStat.std : 0;
  const gapZScore = dStat.std > 1e-9 ? (observedTopBottomGap - dStat.mean) / dStat.std : 0;

  let verdict: RhemNullBaselineReport['verdict'] = 'indistinguishable_from_chance';
  if (giniZScore > 2.0) verdict = 'worse_than_chance';
  else if (giniZScore < -2.0) verdict = 'more_equitable_than_chance';

  return {
    seed,
    permutations,
    observedGini,
    nullMeanGini: gStat.mean,
    nullStdGini: gStat.std,
    giniZScore,
    observedTopBottomGap,
    nullMeanGap: dStat.mean,
    nullStdGap: dStat.std,
    gapZScore,
    verdict,
    note: 'Seeded hyperedge-size-preserving permutation null inspired by RHEM (not full Cox regression).',
  };
}

/**
 * TGB / TGB-Seq aligned strict chronological split preventing future leakage
 * and flagging high repeated-edge memorization risk.
 */
export function computeChronologicalSplit(
  events: ReadonlyArray<DirectedHyperEvent>,
  trainFrac = 0.7,
  valFrac = 0.15
): ChronologicalSplitResult<DirectedHyperEvent> {
  const sorted = [...events].sort((a, b) => a.tSec - b.tSec);
  if (sorted.length === 0) {
    return { train: [], val: [], test: [], trainEndSec: 0, valEndSec: 0, edgeRepetitionRateInTest: 0 };
  }
  const iTrain = Math.max(1, Math.floor(sorted.length * trainFrac));
  const iVal = Math.max(iTrain, Math.floor(sorted.length * (trainFrac + valFrac)));
  const train = sorted.slice(0, iTrain);
  const val = sorted.slice(iTrain, iVal);
  const test = sorted.slice(iVal);

  const trainEndSec = train[train.length - 1]!.tSec;
  const valEndSec = val.length > 0 ? val[val.length - 1]!.tSec : trainEndSec;

  const sig = (ev: DirectedHyperEvent) =>
    `${[...ev.sources].sort().join(',')}->${[...ev.targets].sort().join(',')}:${ev.channel}`;
  const seenTrain = new Set(train.map(sig));
  const repeated = test.filter((ev) => seenTrain.has(sig(ev))).length;
  const edgeRepetitionRateInTest = test.length > 0 ? repeated / test.length : 0;

  return {
    train,
    val,
    test,
    trainEndSec,
    valEndSec,
    edgeRepetitionRateInTest,
    ...(edgeRepetitionRateInTest > 0.6
      ? { leakageWarning: `High edge repetition (${Math.round(edgeRepetitionRateInTest * 100)}%) in test split — beware TGB-Seq memorization bias.` }
      : {}),
  };
}

/**
 * Computes structural proxy indicators for Davis & Sumara's (2006) 5 enabling conditions
 * of nested self-organizing complex adaptive systems. Domain-free & non-prescriptive.
 */
export function computeComplexityConditions(
  events: ReadonlyArray<DirectedHyperEvent>,
  nodeIds: ReadonlyArray<string>,
  opts: { hubIds?: ReadonlyArray<string>; targetActiveRatio?: number } = {}
): ComplexityConditionsReport {
  const hubs = new Set(opts.hubIds ?? []);
  const targetRatio = opts.targetActiveRatio ?? 0.65;

  // 1. Internal diversity: entropy across (channel) interaction modes + recipient coverage
  const channelCounts = new Map<string, number>();
  const initiatorCounts = new Map<string, number>();
  const receivedCount = new Map<string, number>();
  for (const id of nodeIds) receivedCount.set(id, 0);

  let peerEvents = 0;
  let sharedHyperedges = 0;
  for (const ev of events) {
    channelCounts.set(ev.channel, (channelCounts.get(ev.channel) ?? 0) + 1);
    for (const s of ev.sources) initiatorCounts.set(s, (initiatorCounts.get(s) ?? 0) + ev.weight);
    for (const t of ev.targets) {
      if (receivedCount.has(t)) receivedCount.set(t, (receivedCount.get(t) ?? 0) + 1);
    }
    const allFromNonHub = ev.sources.every((s) => !hubs.has(s));
    const hasPeerTarget = ev.targets.some((t) => !hubs.has(t) && !ev.sources.includes(t));
    if (allFromNonHub && hasPeerTarget) peerEvents += 1;
    if (ev.targets.length >= 2) sharedHyperedges += 1;
  }

  const activeNodes = nodeIds.filter((id) => (receivedCount.get(id) ?? 0) > 0).length;
  const activeRatio = nodeIds.length > 0 ? activeNodes / nodeIds.length : 0;
  const channelDiversity = normalizedEntropy([...channelCounts.values()]);
  const internalDiversity = clamp01(0.5 * activeRatio + 0.5 * channelDiversity);

  // 2. Internal redundancy: fraction of events involving shared multi-node overlap
  const internalRedundancy = events.length > 0 ? clamp01(sharedHyperedges / events.length) : 0;

  // 3. Enabling-constraint balance: peaks when activity is bounded & inclusive (neither dead nor chaotic uniform)
  const totals = nodeIds.map((id) => receivedCount.get(id) ?? 0);
  const spread = 1 - giniCoefficient(totals);
  const distFromTarget = Math.abs(activeRatio - targetRatio);
  const enablingConstraintBalance = clamp01(0.6 * spread + 0.4 * Math.max(0, 1 - distFromTarget));

  // 4. Neighbor interaction ratio: local peer-to-peer interactions vs single-hub broadcast
  const neighborInteractionRatio = events.length > 0 ? clamp01(peerEvents / events.length) : 0;

  // 5. Distributed control: entropy across who initiates interactions
  const distributedControlIndex = normalizedEntropy([...initiatorCounts.values()]);

  return {
    internalDiversity,
    internalRedundancy,
    enablingConstraintBalance,
    neighborInteractionRatio,
    distributedControlIndex,
    doesNotClaim:
      'Structural proxy indicators inspired by Davis & Sumara (2006) — necessary-enabling conditions do NOT guarantee collective emergence or learning.',
  };
}
