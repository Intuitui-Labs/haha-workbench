import { describe, expect, it } from 'vitest';
import {
  computeChronologicalSplit,
  computeComplexityConditions,
  computeRhemNullBaseline,
  countTemporalMotifs,
  expandHyperToPairwise,
  inferSimultaneousHyperEvents,
  type DirectedHyperEvent,
} from '../src/core/directedTemporalHypergraph.js';

const NODES = ['H', 'A', 'B', 'C', 'D', 'E', 'F'];

const SKEWED_EVENTS: DirectedHyperEvent[] = Array.from({ length: 24 }, (_, i) => ({
  tSec: i * 20,
  sources: ['H'],
  targets: ['A', 'B'], // permanently concentrates on A & B while C..F get 0!
  weight: 1,
  channel: 'prompt',
  directed: true,
  origin: 'simulated',
  eventKind: 'ground_event',
  timeArrow: 'simulated_future',
  observerId: 'sim:test',
}));

describe('directedTemporalHypergraph (G5/G6/G7 + motifs + RHEM null + TGB split + complexity)', () => {
  it('flags lossiness when flattening group hyperedges into pairwise edges', () => {
    const res = expandHyperToPairwise(SKEWED_EVENTS);
    expect(res.higherOrderEventCount).toBe(24);
    expect(res.edges.length).toBe(48);
    expect(res.lossinessWarnings.length).toBe(1);
    expect(res.lossinessWarnings[0]).toContain('higher-order group event');
  });

  it('infers simultaneous undirected groups as eventKind=inferred_group (G5)', () => {
    const inferred = inferSimultaneousHyperEvents([
      { tSec: 20, from: 'A', to: 'B', weight: 1, channel: 'proximity', directed: false, origin: 'empirical' },
      { tSec: 20, from: 'B', to: 'C', weight: 1, channel: 'proximity', directed: false, origin: 'empirical' },
      { tSec: 40, from: 'D', to: 'E', weight: 1, channel: 'proximity', directed: false, origin: 'empirical' },
    ]);
    expect(inferred.length).toBe(2);
    expect(inferred[0]?.eventKind).toBe('inferred_group');
    expect(inferred[0]?.sources).toEqual(['A', 'B', 'C']);
    expect(inferred[0]?.timeArrow).toBe('crystallized_past');
    expect(inferred[1]?.eventKind).toBe('ground_event');
  });

  it('counts broadcast, reciprocal pair, relay chain, and unreciprocated sink motifs', () => {
    const stream: DirectedHyperEvent[] = [
      { tSec: 0, sources: ['H'], targets: ['A', 'B'], weight: 1, channel: 'c', directed: true, origin: 'empirical', eventKind: 'ground_event', timeArrow: 'crystallized_past' },
      { tSec: 10, sources: ['A'], targets: ['H'], weight: 1, channel: 'c', directed: true, origin: 'empirical', eventKind: 'ground_event', timeArrow: 'crystallized_past' },
      { tSec: 20, sources: ['A'], targets: ['C'], weight: 1, channel: 'c', directed: true, origin: 'empirical', eventKind: 'ground_event', timeArrow: 'crystallized_past' },
    ];
    const m = countTemporalMotifs(stream, ['H', 'A', 'B', 'C'], 30);
    expect(m.groupBroadcast).toBe(1);
    expect(m.reciprocalPair).toBeGreaterThanOrEqual(1);
    expect(m.relayChain).toBeGreaterThanOrEqual(1);
    expect(m.unreciprocatedSinkNodes).toContain('B');
    expect(m.unreciprocatedSinkNodes).toContain('C');
  });

  it('detects chronic lock-in as worse_than_chance under deterministic RHEM-style null baseline', () => {
    const r1 = computeRhemNullBaseline(SKEWED_EVENTS, ['A', 'B', 'C', 'D', 'E', 'F'], { seed: 42, permutations: 120 });
    const r2 = computeRhemNullBaseline(SKEWED_EVENTS, ['A', 'B', 'C', 'D', 'E', 'F'], { seed: 42, permutations: 120 });
    expect(r1).toEqual(r2); // deterministic!
    expect(r1.verdict).toBe('worse_than_chance');
    expect(r1.giniZScore).toBeGreaterThan(2.0);
  });

  it('keeps strict chronological order and flags TGB-Seq style edge repetition', () => {
    const split = computeChronologicalSplit(SKEWED_EVENTS, 0.7, 0.15);
    expect(split.train.every((e) => e.tSec <= split.trainEndSec)).toBe(true);
    expect(split.val.every((e) => e.tSec >= split.trainEndSec && e.tSec <= split.valEndSec)).toBe(true);
    expect(split.test.every((e) => e.tSec >= split.valEndSec)).toBe(true);
    expect(split.edgeRepetitionRateInTest).toBe(1);
    expect(split.leakageWarning).toContain('TGB-Seq');
  });

  it('distinguishes peer-distributed events from hub-only broadcasts via Davis-Sumara 5 conditions', () => {
    const peerEvents: DirectedHyperEvent[] = [
      { tSec: 0, sources: ['A'], targets: ['B', 'C'], weight: 1, channel: 'peer', directed: true, origin: 'simulated', eventKind: 'ground_event', timeArrow: 'simulated_future' },
      { tSec: 20, sources: ['C'], targets: ['D', 'E'], weight: 1, channel: 'talk', directed: true, origin: 'simulated', eventKind: 'ground_event', timeArrow: 'simulated_future' },
      { tSec: 40, sources: ['E'], targets: ['F', 'A'], weight: 1, channel: 'pair', directed: true, origin: 'simulated', eventKind: 'ground_event', timeArrow: 'simulated_future' },
    ];
    const hub = computeComplexityConditions(SKEWED_EVENTS, NODES, { hubIds: ['H'] });
    const peer = computeComplexityConditions(peerEvents, NODES, { hubIds: ['H'] });
    expect(peer.neighborInteractionRatio).toBeGreaterThan(hub.neighborInteractionRatio);
    expect(peer.distributedControlIndex).toBeGreaterThan(hub.distributedControlIndex);
    expect(peer.doesNotClaim).toContain('NOT guarantee');
  });
});
