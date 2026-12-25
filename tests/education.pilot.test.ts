import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CsvCodec } from '../src/adapters/codecs/CsvCodec.js';
import { findReachableNodes, validateOntologyGraph } from '../src/cartridges/ontology-dag/index.js';
import { qcaSetsRuntime } from '../src/cartridges/qca-sets/index.js';
import { stockFlowRuntime, totalSystemMass, validateStockFlowGraph } from '../src/cartridges/stock-flow/index.js';
import {
  queryBundleByEntity,
  sliceBundleByTime,
  validateBundleLinks,
  type WorkspaceBundle,
} from '../src/core/bundle.js';
import type { AnyHahaDoc, GraphPayload, TablePayload } from '../src/core/payloads.js';
import {
  auditVisualSkinSemiotics,
  validateVisualSkin,
  type VisualSkin,
} from '../src/core/visualSkin.js';

const DEMO_DIR = join(import.meta.dirname, '..', 'examples/education-system-demo');

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(DEMO_DIR, name), 'utf8')) as T;
}

describe('Education System Pilot (standards, CsvCodec, bundle, skin, temporality)', () => {
  const institutions = readJson<AnyHahaDoc & { payload: GraphPayload }>('institutions.model.json');
  const curriculum = readJson<AnyHahaDoc & { payload: GraphPayload }>('curriculum.model.json');
  const cohortFlow = readJson<AnyHahaDoc & { payload: GraphPayload }>('cohort-flow.model.json');
  const outcomes = readJson<AnyHahaDoc & { payload: TablePayload }>('school-outcomes.model.json');
  const staffing = readJson<AnyHahaDoc & { payload: TablePayload }>('staffing-tsr.model.json');
  const manifest = readJson<WorkspaceBundle>('bundle.json');
  const skin = readJson<VisualSkin>('skin.education.json');

  const bundle: WorkspaceBundle = {
    ...manifest,
    docs: [institutions, curriculum, cohortFlow, outcomes, staffing],
  };

  it('round-trips UTF-8 Sinhala/Tamil CSV and preserves empty cells as null', () => {
    const rawCsv = readFileSync(join(DEMO_DIR, 'school-outcomes.csv'), 'utf8');
    const codec = new CsvCodec();
    expect(codec.canDecode(rawCsv, { originPath: 'school-outcomes.csv' })).toBe(true);
    const decoded = codec.decode(rawCsv, { originPath: 'school-outcomes.csv' });
    expect(decoded.payload.kind).toBe('table');
    if (decoded.payload.kind === 'table') {
      expect(decoded.payload.rows.length).toBe(12);
      const demo07 = decoded.payload.rows.find((r) => r.id === 'school:demo-07')!;
      expect(demo07.cells.labAvailable).toBeNull();
      const demo01 = decoded.payload.rows.find((r) => r.id === 'school:demo-01')!;
      expect(String(demo01.cells.noteLocal)).toContain('සිංහල');
      expect(String(demo01.cells.noteLocal)).toContain('தமிழ்');
      const reencoded = codec.encode(decoded);
      const roundTripped = codec.decode(reencoded, { originPath: 'school-outcomes.csv' });
      if (roundTripped.payload.kind === 'table') {
        expect(roundTripped.payload.rows.find((r) => r.id === 'school:demo-07')?.cells.labAvailable).toBeNull();
      }
    }
  });

  it('validates WorkspaceBundle cross-artifact links, entity lookup, and bitemporal slicing', () => {
    const val = validateBundleLinks(bundle);
    expect(val.ok, val.errors.join('; ')).toBe(true);
    expect(val.checkedLinks).toBeGreaterThanOrEqual(6);

    const match = queryBundleByEntity(bundle, 'school:demo-03');
    expect(match.nodes.length).toBe(1);
    expect(match.rows.length).toBe(1);
    expect(match.links.length).toBeGreaterThanOrEqual(2);

    const before2026 = sliceBundleByTime(bundle, { asOfValid: '2025-12-31' });
    const after2027 = sliceBundleByTime(bundle, { asOfValid: '2027-12-31' });
    const through2033 = sliceBundleByTime(bundle, { asOfValid: '2033-12-31' });
    expect(before2026.some((e) => e.event.kind === 'correction')).toBe(true);
    expect(before2026.length).toBeLessThan(after2027.length);
    expect(after2027.length).toBeLessThan(through2033.length);
  });

  it('passes UNESCO UIS PR+RR+DR=1 checks and conserves student totals in cohort flow', () => {
    const diags = validateStockFlowGraph(cohortFlow);
    expect(diags.filter((d) => d.severity === 'error')).toEqual([]);
    expect(diags.some((d) => d.code === 'stockflow:missing_rate')).toBe(false);

    const res = stockFlowRuntime.evaluate(cohortFlow, { steps: 8, dt: 0.5 });
    const expectedMass =
      totalSystemMass(res.output.initial) + 250 * (8 * 0.5);
    expect(totalSystemMass(res.output.final)).toBeCloseTo(expectedMass, 3);
  });

  it('passes CASE 1.1 curriculum DAG acyclicity and computes blocked downstream topics', () => {
    expect(validateOntologyGraph(curriculum).filter((d) => d.severity === 'error')).toEqual([]);
    const blocked = findReachableNodes(curriculum.payload, 'topic:fractions', 'downstream', ['depends_on']);
    expect(blocked.visited).toContain('topic:ratios');
    expect(blocked.visited).toContain('exam:ol');
    expect(blocked.visited).toContain('exam:al');
  });

  it('flags intentional missing cell in school-outcomes csQCA and preserves EMIS/survey conflict', () => {
    const evalRes = qcaSetsRuntime.evaluate(outcomes, { threshold: 0.8 });
    expect(evalRes.output.excludedCaseIds).toEqual(['school:demo-07']);
    expect(evalRes.diagnostics.some((d) => d.code === 'qca:missing_values')).toBe(true);

    const demo03 = outcomes.payload.rows.find((r) => r.id === 'school:demo-03')!;
    const conflicts = (demo03.meta?.conflicts as Record<string, unknown[]> | undefined)?.attendanceRate;
    expect(conflicts?.length).toBe(2);
  });

  it('validates trilingual education-atlas VisualSkin v0.2 with zero semiotic warnings and zero CDN URLs', () => {
    const val = validateVisualSkin(skin);
    expect(val.ok, val.errors.join('; ')).toBe(true);
    const audit = auditVisualSkinSemiotics(skin);
    expect(audit.ok, audit.warnings.join('; ')).toBe(true);
    expect(audit.missingTranslations).toEqual([]);
    expect(audit.cvdCollisions).toEqual([]);
    expect(JSON.stringify(skin)).not.toContain('fonts.googleapis.com');
  });
});
