import { describe, expect, it } from 'vitest';
import { findReachableNodes, validateOntologyGraph } from '../src/cartridges/ontology-dag/index.js';
import { qcaSetsRuntime, runCsQca } from '../src/cartridges/qca-sets/index.js';
import { initStockFlowState, stockFlowRuntime, validateStockFlowGraph } from '../src/cartridges/stock-flow/index.js';
import type { AnyHahaDoc, GraphPayload, TablePayload } from '../src/core/payloads.js';

function makeDoc<T extends GraphPayload | TablePayload>(payload: T, id = 'test:doc'): AnyHahaDoc {
  return {
    envelope: {
      schemaVersion: '0.1',
      id,
      title: id,
      kind: payload.kind,
      evidence: [],
      meta: {},
    },
    payload,
  };
}

describe('Phase 1 silent data-lying bug regressions', () => {
  it('excludes missing/unknown QCA cells instead of coercing them to 0', () => {
    const table: TablePayload = {
      kind: 'table',
      columns: [
        { key: 'lab', label: 'Lab', type: 'set', role: 'condition' },
        { key: 'teachers', label: 'Teachers', type: 'set', role: 'condition' },
        { key: 'pass', label: 'Pass', type: 'set', role: 'outcome' },
      ],
      rows: [
        { id: 's1', cells: { lab: 1, teachers: 1, pass: 1 } },
        { id: 's2', cells: { lab: 0, teachers: 0, pass: 0 } },
        { id: 's3', cells: { lab: null, teachers: 1, pass: 1 } },
        { id: 's4', cells: { lab: 'unknown', teachers: 1, pass: 0 } },
        { id: 's5', cells: { lab: '', teachers: 0, pass: 0 } },
      ],
    };

    const res = runCsQca(table, 0.8);
    expect(res.totalInputRows).toBe(5);
    expect(res.caseCount).toBe(2);
    expect(res.excludedCaseIds).toEqual(['s3', 's4', 's5']);
    expect(res.missingCells.length).toBe(3);

    const evalRes = qcaSetsRuntime.evaluate(makeDoc(table));
    expect(evalRes.diagnostics.some((d) => d.code === 'qca:missing_values')).toBe(true);
  });

  it('never silently invents 0.12 for missing stock-flow rates and validates split_share, units, and clamping', () => {
    const doc = makeDoc<GraphPayload>({
      kind: 'graph',
      nodes: [
        { id: 'g9', kind: 'stock', label: 'Grade 9', meta: { initialStock: 100, unit: 'students' } },
        { id: 'g10', kind: 'stock', label: 'Grade 10', meta: { unit: 'students' } },
        { id: 'budget', kind: 'stock', label: 'Budget', meta: { unit: 'LKR' } },
        { id: 'drop', kind: 'stock', label: 'Dropout', meta: { unit: 'students' } },
      ],
      edges: [
        { id: 'e:missing', from: 'g9', to: 'g10', meta: { rateKind: 'split_share' } },
        { id: 'e:drop', from: 'g9', to: 'drop', value: 0.2, unit: 'students', meta: { rateKind: 'split_share' } },
        { id: 'e:unit-bad', from: 'g9', to: 'budget', value: 0.1, unit: 'LKR' },
        { id: 'e:eff-unbadged', from: 'g10', to: 'drop', value: 1, unit: 'students', meta: { rateKind: 'pass_through_efficiency' } },
      ],
    });

    const state = initStockFlowState(doc);
    const missingEdge = state.edges.find((e) => e.id === 'e:missing')!;
    expect(missingEdge.rate).toBe(0);
    expect(missingEdge.rateSource).toBe('missing');

    const diags = validateStockFlowGraph(doc);
    const codes = new Set(diags.map((d) => d.code));
    expect(codes.has('stockflow:missing_rate')).toBe(true);
    expect(codes.has('stockflow:split_share_sum')).toBe(true);
    expect(codes.has('stockflow:unit_mismatch')).toBe(true);
    expect(codes.has('stockflow:unbadged_default_efficiency')).toBe(true);

    // Trigger proportional clamping explicitly (rate sum * dt = 1.6 > 1)
    const clampDoc = makeDoc<GraphPayload>({
      kind: 'graph',
      nodes: [
        { id: 'a', kind: 'stock', label: 'A', meta: { initialStock: 50, unit: 'students' } },
        { id: 'b', kind: 'stock', label: 'B', meta: { unit: 'students' } },
        { id: 'c', kind: 'stock', label: 'C', meta: { unit: 'students' } },
      ],
      edges: [
        { id: 'e1', from: 'a', to: 'b', meta: { flowRate: 0.9 } },
        { id: 'e2', from: 'a', to: 'c', meta: { flowRate: 0.7 } },
      ],
    });
    const run = stockFlowRuntime.evaluate(clampDoc, { steps: 3, dt: 1 });
    expect(run.output.final.clampedEvents.length).toBeGreaterThan(0);
    expect(run.diagnostics.some((d) => d.code === 'stockflow:outflow_clamped')).toBe(true);
  });

  it('catches part_of and depends_on cycles and computes downstream/upstream reachability', () => {
    const cyclic = makeDoc<GraphPayload>({
      kind: 'graph',
      nodes: [
        { id: 'a', kind: 'concept', label: 'A' },
        { id: 'b', kind: 'concept', label: 'B' },
        { id: 'c', kind: 'concept', label: 'C' },
      ],
      edges: [
        { id: 'e1', from: 'a', to: 'b', semantic: 'depends_on' },
        { id: 'e2', from: 'b', to: 'a', semantic: 'depends_on' },
        { id: 'e3', from: 'a', to: 'c', semantic: 'part_of' },
        { id: 'e4', from: 'c', to: 'a', semantic: 'part_of' },
      ],
    });
    const diags = validateOntologyGraph(cyclic);
    expect(diags.filter((d) => d.code === 'ontology:cycle').length).toBe(2);

    const dag: GraphPayload = {
      kind: 'graph',
      nodes: [
        { id: 'frac', kind: 'topic', label: 'Fractions' },
        { id: 'ratio', kind: 'topic', label: 'Ratios' },
        { id: 'alg', kind: 'topic', label: 'Algebra' },
        { id: 'phys', kind: 'topic', label: 'Motion' },
      ],
      edges: [
        { id: 'p1', from: 'frac', to: 'ratio', semantic: 'depends_on' },
        { id: 'p2', from: 'ratio', to: 'alg', semantic: 'depends_on' },
        { id: 'p3', from: 'alg', to: 'phys', semantic: 'depends_on' },
      ],
    };
    const downstream = findReachableNodes(dag, 'frac', 'downstream', ['depends_on']);
    expect(downstream.visited).toEqual(['ratio', 'alg', 'phys']);
    expect(downstream.depthByNode.phys).toBe(3);
    const upstream = findReachableNodes(dag, 'phys', 'upstream', ['depends_on']);
    expect(upstream.visited).toEqual(['alg', 'ratio', 'frac']);
  });
});
