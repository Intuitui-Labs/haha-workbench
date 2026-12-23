/**
 * Generic zero-dependency Stock-and-Flow & Feedback-Loop Simulation Runtime.
 * Implements `IRuntimePort` so ANY GraphPayload carrying `stock` / `rule` / `flow` nodes
 * can animate over simTime with Play / Pause / Step / Scrub and live gate/parameter controls.
 *
 * ZERO React, ZERO Node fs, ZERO domain-specific vocabulary.
 */
import type { Diagnostic } from '../../core/envelope.js';
import type { AnyHahaDoc, GraphPayload } from '../../core/payloads.js';
import type { IRuntimePort, RuntimeResult } from '../../ports/IRuntimePort.js';

export interface StockFlowEdgeRule {
  id: string;
  from: string;
  to: string;
  /** Fraction of source stock transferred per unit time (0..1+) when unobstructed. */
  rate: number;
  /** Optional parameter name modulating this edge (e.g. a policy gate slider). */
  gateParam?: string;
  /** When true, source stock is NOT drained (e.g. signal/feedback/money arc). */
  isSignal?: boolean;
  /** Optional first-order delay steps (integer >= 0). */
  delaySteps?: number;
}

export interface StockFlowState {
  t: number;
  stepCount: number;
  /** Current stock level per node id. */
  stocks: Record<string, number>;
  /** Reference visual capacity per node id (for fill ratio 0..1). */
  capacities: Record<string, number>;
  /** Latest flow rate computed for each edge id during the most recent step. */
  flows: Record<string, number>;
  /** External constant inflow per node id per unit time (source nodes). */
  inflows: Record<string, number>;
  /** Optional bounded delay queue per edge id (head = next emitted flow). */
  delayQueues: Record<string, number[]>;
  /** Edge topology and rate parameters. */
  edges: StockFlowEdgeRule[];
  /** Total accumulated mass/units that exited terminal sinks. */
  exited: Record<string, number>;
}

export function initStockFlowState(
  doc: AnyHahaDoc,
  params: Record<string, number> = {}
): StockFlowState {
  if (doc.payload.kind !== 'graph') {
    throw new Error(`stockFlowRuntime requires graph payload, got "${doc.payload.kind}"`);
  }
  const graph = doc.payload as GraphPayload;
  const stocks: Record<string, number> = {};
  const capacities: Record<string, number> = {};
  const inflows: Record<string, number> = {};
  const exited: Record<string, number> = {};

  for (const node of graph.nodes) {
    const initial = typeof node.meta?.initialStock === 'number' ? Math.max(0, node.meta.initialStock) : 0;
    const cap = typeof node.meta?.capacity === 'number' && node.meta.capacity > 0 ? node.meta.capacity : 100;
    const inflow = typeof node.meta?.inflowRate === 'number' ? Math.max(0, node.meta.inflowRate) : 0;
    stocks[node.id] = initial;
    capacities[node.id] = cap;
    if (inflow > 0) inflows[node.id] = inflow;
    exited[node.id] = 0;
  }

  const delayQueues: Record<string, number[]> = {};
  const flows: Record<string, number> = {};
  const edges: StockFlowEdgeRule[] = graph.edges.map((e) => {
    const rawRate =
      typeof e.meta?.flowRate === 'number'
        ? e.meta.flowRate
        : typeof e.value === 'number' && e.value > 0 && e.value <= 1
          ? e.value
          : 0.12;
    const delaySteps =
      typeof e.meta?.delaySteps === 'number' && e.meta.delaySteps > 0 ? Math.floor(e.meta.delaySteps) : 0;
    const gateParam = typeof e.meta?.gateParam === 'string' ? e.meta.gateParam : undefined;
    const isSignal = Boolean(e.meta?.isSignal);
    if (delaySteps > 0) {
      delayQueues[e.id] = Array.from({ length: delaySteps }, () => 0);
    }
    const gate = gateParam && typeof params[gateParam] === 'number' ? Math.max(0, params[gateParam]!) : 1;
    flows[e.id] = isSignal ? 0 : rawRate * gate;
    return { id: e.id, from: e.from, to: e.to, rate: rawRate, gateParam, isSignal, delaySteps };
  });

  return {
    t: 0,
    stepCount: 0,
    stocks,
    capacities,
    flows,
    inflows,
    delayQueues,
    edges,
    exited,
  };
}

/**
 * Advances a StockFlowState deterministically by `dt` time units.
 * Clamps outgoing transfers proportionally if total outflow exceeds available source stock
 * so stocks never go negative.
 */
export function stepStockFlow(
  prev: StockFlowState,
  dt: number,
  params: Record<string, number> = {}
): StockFlowState {
  const safeDt = Number.isFinite(dt) && dt > 0 ? dt : 0;
  const stocks: Record<string, number> = { ...prev.stocks };
  const exited: Record<string, number> = { ...prev.exited };
  const delayQueues: Record<string, number[]> = {};
  for (const [k, q] of Object.entries(prev.delayQueues)) delayQueues[k] = q.slice();
  const flows: Record<string, number> = {};

  // 1. Add external inflows
  for (const [id, rate] of Object.entries(prev.inflows)) {
    const scale = typeof params.inflowScale === 'number' ? Math.max(0, params.inflowScale) : 1;
    stocks[id] = (stocks[id] ?? 0) + rate * scale * safeDt;
  }

  // 2. Compute desired material outflows per edge (grouped by source for non-negative conservation)
  const desiredByEdge: Record<string, number> = {};
  const totalOutBySource: Record<string, number> = {};

  for (const edge of prev.edges) {
    if (edge.isSignal) {
      flows[edge.id] = 0;
      continue;
    }
    const srcAvail = Math.max(0, stocks[edge.from] ?? 0);
    const gateMul =
      edge.gateParam && typeof params[edge.gateParam] === 'number' ? Math.max(0, params[edge.gateParam]!) : 1;
    const desired = Math.max(0, srcAvail * edge.rate * gateMul * safeDt);
    desiredByEdge[edge.id] = desired;
    totalOutBySource[edge.from] = (totalOutBySource[edge.from] ?? 0) + desired;
  }

  // 3. Apply scaled transfers (respecting delayQueues if configured)
  const deltas: Record<string, number> = {};
  for (const edge of prev.edges) {
    if (edge.isSignal) continue;
    const desired = desiredByEdge[edge.id] ?? 0;
    const srcAvail = Math.max(0, stocks[edge.from] ?? 0);
    const totalOut = totalOutBySource[edge.from] ?? 0;
    const scale = totalOut > srcAvail && totalOut > 0 ? srcAvail / totalOut : 1;
    const leaving = desired * scale;

    deltas[edge.from] = (deltas[edge.from] ?? 0) - leaving;

    let arriving = leaving;
    const q = delayQueues[edge.id];
    if (q && q.length > 0) {
      q.push(leaving);
      arriving = q.shift() ?? 0;
    }

    if (Object.prototype.hasOwnProperty.call(stocks, edge.to)) {
      deltas[edge.to] = (deltas[edge.to] ?? 0) + arriving;
    } else {
      exited[edge.to] = (exited[edge.to] ?? 0) + arriving;
    }
    flows[edge.id] = safeDt > 0 ? arriving / safeDt : 0;
  }

  for (const [id, d] of Object.entries(deltas)) {
    stocks[id] = Math.max(0, (stocks[id] ?? 0) + d);
  }

  return {
    t: Number((prev.t + safeDt).toFixed(4)),
    stepCount: prev.stepCount + 1,
    stocks,
    capacities: prev.capacities,
    flows,
    inflows: prev.inflows,
    delayQueues,
    edges: prev.edges,
    exited,
  };
}

export function totalSystemMass(state: StockFlowState): number {
  let total = 0;
  for (const v of Object.values(state.stocks)) total += v;
  for (const q of Object.values(state.delayQueues)) {
    for (const v of q) total += v;
  }
  for (const v of Object.values(state.exited)) total += v;
  return total;
}

export interface StockFlowTrajectory {
  initial: StockFlowState;
  final: StockFlowState;
  snapshots: StockFlowState[];
}

export const stockFlowRuntime: IRuntimePort<StockFlowTrajectory, StockFlowState> = {
  id: 'stock-flow',
  label: 'Stock-and-Flow / Feedback-Loop Simulator',
  evaluate(doc: AnyHahaDoc, params: Record<string, number> = {}): RuntimeResult<StockFlowTrajectory> {
    const start = performance.now();
    const initial = initStockFlowState(doc, params);
    const steps = typeof params.steps === 'number' && params.steps > 0 ? Math.min(500, Math.floor(params.steps)) : 24;
    const dt = typeof params.dt === 'number' && params.dt > 0 ? params.dt : 0.25;
    const snapshots: StockFlowState[] = [initial];
    let cur = initial;
    for (let i = 0; i < steps; i += 1) {
      cur = stepStockFlow(cur, dt, params);
      snapshots.push(cur);
    }
    const diagnostics: Diagnostic[] = [];
    if (Object.keys(initial.inflows).length === 0 && Object.values(initial.stocks).every((v) => v === 0)) {
      diagnostics.push({
        severity: 'warn',
        code: 'NO_INITIAL_MASS',
        message: 'No initialStock or inflowRate defined on any node; simulation trajectory will remain at 0.',
      });
    }
    return {
      runtimeId: 'stock-flow',
      output: { initial, final: cur, snapshots },
      diagnostics,
      elapsedMs: Number((performance.now() - start).toFixed(2)),
    };
  },
  step(state: StockFlowState, dt: number, params: Record<string, number> = {}): StockFlowState {
    return stepStockFlow(state, dt, params);
  },
};
