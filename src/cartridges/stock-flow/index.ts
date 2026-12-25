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

export type StockFlowRateKind = 'split_share' | 'pass_through_efficiency' | 'velocity_delay';

export interface StockFlowEdgeRule {
  id: string;
  from: string;
  to: string;
  /** Fraction of source stock transferred per unit time (0..1+) when unobstructed. */
  rate: number;
  /** Explicitly tracks whether a rate was authored or omitted (never silently invents 0.12). */
  rateSource: 'explicit' | 'missing';
  /** Optional unit label carried for dimensional consistency checking. */
  unit?: string;
  /** Optional semantic rate classification (split_share sum=1, efficiency 0..1, velocity). */
  rateKind?: StockFlowRateKind;
  /** Must be true when pass_through_efficiency is intentionally defaulted to 1. */
  defaultBadged?: boolean;
  /** Optional tolerance for split_share sum=1 validation (default 0.01). */
  toleranceEpsilon?: number;
  /** Optional parameter name modulating this edge (e.g. a policy gate slider). */
  gateParam?: string;
  /** When true, source stock is NOT drained (e.g. signal/feedback/money arc). */
  isSignal?: boolean;
  /** Optional first-order delay steps (integer >= 0). */
  delaySteps?: number;
}

export interface StockFlowClampEvent {
  t: number;
  nodeId: string;
  requested: number;
  available: number;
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
  /** Recorded proportional outflow clamp events (total requested > available stock). */
  clampedEvents: StockFlowClampEvent[];
}

const VALID_RATE_KINDS = new Set<StockFlowRateKind>(['split_share', 'pass_through_efficiency', 'velocity_delay']);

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
    const isSignal = Boolean(e.meta?.isSignal);
    const explicitRate =
      typeof e.meta?.flowRate === 'number' && Number.isFinite(e.meta.flowRate) && e.meta.flowRate >= 0
        ? e.meta.flowRate
        : typeof e.value === 'number' && Number.isFinite(e.value) && e.value >= 0
          ? e.value
          : undefined;
    const rateSource: 'explicit' | 'missing' = explicitRate !== undefined ? 'explicit' : 'missing';
    const rawRate = explicitRate ?? 0;
    const delaySteps =
      typeof e.meta?.delaySteps === 'number' && e.meta.delaySteps > 0 ? Math.floor(e.meta.delaySteps) : 0;
    const gateParam = typeof e.meta?.gateParam === 'string' ? e.meta.gateParam : undefined;
    const unit =
      typeof e.unit === 'string' && e.unit.trim()
        ? e.unit.trim()
        : typeof e.meta?.unit === 'string' && e.meta.unit.trim()
          ? e.meta.unit.trim()
          : undefined;
    const rateKind =
      typeof e.meta?.rateKind === 'string' && VALID_RATE_KINDS.has(e.meta.rateKind as StockFlowRateKind)
        ? (e.meta.rateKind as StockFlowRateKind)
        : undefined;
    const defaultBadged = e.meta?.defaultBadged === true ? true : undefined;
    const toleranceEpsilon =
      typeof e.meta?.toleranceEpsilon === 'number' && e.meta.toleranceEpsilon >= 0
        ? e.meta.toleranceEpsilon
        : undefined;
    if (delaySteps > 0) {
      delayQueues[e.id] = Array.from({ length: delaySteps }, () => 0);
    }
    const gate = gateParam && typeof params[gateParam] === 'number' ? Math.max(0, params[gateParam]!) : 1;
    flows[e.id] = isSignal ? 0 : rawRate * gate;
    return {
      id: e.id,
      from: e.from,
      to: e.to,
      rate: rawRate,
      rateSource,
      unit,
      rateKind,
      defaultBadged,
      toleranceEpsilon,
      gateParam,
      isSignal,
      delaySteps,
    };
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
    clampedEvents: [],
  };
}

/**
 * Validates stock-flow structural honesty:
 * - missing rates (no silent 0.12 fabrication)
 * - split_share outgoing sum = 1 within toleranceEpsilon
 * - unit mismatches between connected nodes and non-signal edges
 * - unbadged default pass_through_efficiency === 1
 */
export function validateStockFlowGraph(doc: AnyHahaDoc): Diagnostic[] {
  if (doc.payload.kind !== 'graph') return [];
  const graph = doc.payload as GraphPayload;
  const diagnostics: Diagnostic[] = [];
  const nodeById = new Map(graph.nodes.map((n) => [n.id, n]));
  const splitGroups = new Map<string, Array<{ id: string; rate: number; eps: number }>>();

  for (const e of graph.edges) {
    const isSignal = Boolean(e.meta?.isSignal);
    if (isSignal) continue;

    const explicitRate =
      typeof e.meta?.flowRate === 'number' && Number.isFinite(e.meta.flowRate) && e.meta.flowRate >= 0
        ? e.meta.flowRate
        : typeof e.value === 'number' && Number.isFinite(e.value) && e.value >= 0
          ? e.value
          : undefined;
    if (explicitRate === undefined) {
      diagnostics.push({
        severity: 'warn',
        code: 'stockflow:missing_rate',
        targetId: e.id,
        cartridgeId: 'stock-flow',
        message: `Edge "${e.id}" (${e.from} → ${e.to}) omits flowRate/value; treated as 0 instead of inventing a default rate.`,
      });
    }

    const edgeUnit =
      typeof e.unit === 'string' && e.unit.trim()
        ? e.unit.trim()
        : typeof e.meta?.unit === 'string' && e.meta.unit.trim()
          ? e.meta.unit.trim()
          : undefined;
    const fromUnit = typeof nodeById.get(e.from)?.meta?.unit === 'string' ? (nodeById.get(e.from)!.meta!.unit as string).trim() : undefined;
    const toUnit = typeof nodeById.get(e.to)?.meta?.unit === 'string' ? (nodeById.get(e.to)!.meta!.unit as string).trim() : undefined;
    if (edgeUnit && fromUnit && edgeUnit !== fromUnit && edgeUnit !== 'dimensionless') {
      diagnostics.push({
        severity: 'error',
        code: 'stockflow:unit_mismatch',
        targetId: e.id,
        cartridgeId: 'stock-flow',
        message: `Edge "${e.id}" unit "${edgeUnit}" does not match source node "${e.from}" unit "${fromUnit}".`,
      });
    }
    if (edgeUnit && toUnit && edgeUnit !== toUnit && edgeUnit !== 'dimensionless') {
      diagnostics.push({
        severity: 'error',
        code: 'stockflow:unit_mismatch',
        targetId: e.id,
        cartridgeId: 'stock-flow',
        message: `Edge "${e.id}" unit "${edgeUnit}" does not match target node "${e.to}" unit "${toUnit}".`,
      });
    }
    if (!edgeUnit && fromUnit && toUnit && fromUnit !== toUnit) {
      diagnostics.push({
        severity: 'error',
        code: 'stockflow:unit_mismatch',
        targetId: e.id,
        cartridgeId: 'stock-flow',
        message: `Edge "${e.id}" connects incompatible node units "${fromUnit}" (${e.from}) → "${toUnit}" (${e.to}).`,
      });
    }

    const rateKind = e.meta?.rateKind;
    if (rateKind === 'split_share') {
      const eps =
        typeof e.meta?.toleranceEpsilon === 'number' && e.meta.toleranceEpsilon >= 0
          ? e.meta.toleranceEpsilon
          : 0.01;
      const list = splitGroups.get(e.from) ?? [];
      list.push({ id: e.id, rate: explicitRate ?? 0, eps });
      splitGroups.set(e.from, list);
    } else if (rateKind === 'pass_through_efficiency' && explicitRate === 1 && e.meta?.defaultBadged !== true) {
      diagnostics.push({
        severity: 'warn',
        code: 'stockflow:unbadged_default_efficiency',
        targetId: e.id,
        cartridgeId: 'stock-flow',
        message: `Edge "${e.id}" sets pass_through_efficiency = 1 without meta.defaultBadged = true (risks hiding leakage/loss).`,
      });
    }
  }

  for (const [nodeId, items] of splitGroups.entries()) {
    const sum = items.reduce((acc, it) => acc + it.rate, 0);
    const eps = Math.max(...items.map((it) => it.eps));
    if (Math.abs(sum - 1) > eps) {
      diagnostics.push({
        severity: 'error',
        code: 'stockflow:split_share_sum',
        targetId: nodeId,
        cartridgeId: 'stock-flow',
        message: `Outgoing split_share edges from "${nodeId}" sum to ${sum.toFixed(4)} (expected 1.0 ± ${eps}).`,
      });
    }
  }

  return diagnostics;
}

/**
 * Advances a StockFlowState deterministically by `dt` time units.
 * Clamps outgoing transfers proportionally if total outflow exceeds available source stock
 * so stocks never go negative, and records each clamp event explicitly.
 */
export function stepStockFlow(
  prev: StockFlowState,
  dt: number,
  params: Record<string, number> = {}
): StockFlowState {
  const safeDt = Number.isFinite(dt) && dt > 0 ? dt : 0;
  const nextT = Number((prev.t + safeDt).toFixed(4));
  const stocks: Record<string, number> = { ...prev.stocks };
  const exited: Record<string, number> = { ...prev.exited };
  const delayQueues: Record<string, number[]> = {};
  for (const [k, q] of Object.entries(prev.delayQueues)) delayQueues[k] = q.slice();
  const flows: Record<string, number> = {};
  const clampedEvents: StockFlowClampEvent[] = prev.clampedEvents.slice();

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

  // Record any proportional clamping events explicitly
  for (const [nodeId, requested] of Object.entries(totalOutBySource)) {
    const available = Math.max(0, stocks[nodeId] ?? 0);
    if (requested > available + 1e-9 && requested > 0) {
      clampedEvents.push({ t: nextT, nodeId, requested: Number(requested.toFixed(4)), available: Number(available.toFixed(4)) });
    }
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
    t: nextT,
    stepCount: prev.stepCount + 1,
    stocks,
    capacities: prev.capacities,
    flows,
    inflows: prev.inflows,
    delayQueues,
    edges: prev.edges,
    exited,
    clampedEvents,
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
    const diagnostics: Diagnostic[] = [...validateStockFlowGraph(doc)];
    if (Object.keys(initial.inflows).length === 0 && Object.values(initial.stocks).every((v) => v === 0)) {
      diagnostics.push({
        severity: 'warn',
        code: 'NO_INITIAL_MASS',
        message: 'No initialStock or inflowRate defined on any node; simulation trajectory will remain at 0.',
      });
    }
    if (cur.clampedEvents.length > 0) {
      const uniqueNodes = [...new Set(cur.clampedEvents.map((ev) => ev.nodeId))];
      diagnostics.push({
        severity: 'warn',
        code: 'stockflow:outflow_clamped',
        cartridgeId: 'stock-flow',
        message: `Proportional outflow clamping triggered ${cur.clampedEvents.length} time(s) at node(s): ${uniqueNodes.join(', ')}.`,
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
