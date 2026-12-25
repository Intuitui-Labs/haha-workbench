import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CsvCodec } from '../src/adapters/codecs/CsvCodec.js';
import { validateBundleLinks, type WorkspaceBundle } from '../src/core/bundle.js';
import type { AnyHahaDoc, GraphPayload, TablePayload } from '../src/core/payloads.js';
import { buildSkinScene, renderSceneSvgInner } from '../src/core/skinScene.js';
import type { VisualSkin } from '../src/core/visualSkin.js';

const DEMO_DIR = join(import.meta.dirname, '..', 'examples/education-system-demo');

interface StaffingRow {
  term: string;
  schoolId: string;
  classId: string;
  subject: string;
  enrolledStudents: number;
  teacherId: string | null;
  assignedFte: number;
  periodsAssigned: number;
  teacherCapacityPeriods: number;
  isQualified: boolean;
  assignmentStatus: string;
}

function computeTsr(students: number, fte: number): number | null {
  return fte > 0 ? Number((students / fte).toFixed(2)) : null; // null => UNSTAFFED (infinity), never 0 or NaN
}

function findOverAllocations(rows: StaffingRow[]) {
  const byTeacherTerm = new Map<string, { fte: number; periods: number; cap: number }>();
  for (const r of rows) {
    if (!r.teacherId) continue;
    const k = `${r.term}|${r.teacherId}`;
    const cur = byTeacherTerm.get(k) ?? { fte: 0, periods: 0, cap: r.teacherCapacityPeriods };
    cur.fte += r.assignedFte;
    cur.periods += r.periodsAssigned;
    byTeacherTerm.set(k, cur);
  }
  return [...byTeacherTerm.entries()]
    .filter(([, v]) => v.fte > 1.0 + 1e-9 || (v.cap > 0 && v.periods > v.cap))
    .map(([key, v]) => ({ key, ...v }));
}

describe('Teacher × Class × Subject × Term TSR & skinScene fixes', () => {
  const staffingDoc = JSON.parse(readFileSync(join(DEMO_DIR, 'staffing-tsr.model.json'), 'utf8')) as AnyHahaDoc & {
    payload: TablePayload;
  };
  const rows = staffingDoc.payload.rows.map((r) => r.cells as unknown as StaffingRow);

  it('round-trips staffing-tsr.csv preserving vacant null teacherId', () => {
    const raw = readFileSync(join(DEMO_DIR, 'staffing-tsr.csv'), 'utf8');
    const decoded = new CsvCodec().decode(raw, { originPath: 'staffing-tsr.csv' });
    expect(decoded.payload.kind).toBe('table');
    if (decoded.payload.kind === 'table') {
      expect(decoded.payload.rows.length).toBe(24);
      const vacant = decoded.payload.rows.find(
        (r) => r.cells.term === 'T2' && r.cells.schoolId === 'school:demo-03' && r.cells.subject === 'Science'
      )!;
      expect(vacant.cells.teacherId).toBeNull();
      expect(vacant.cells.assignedFte).toBe(0);
    }
  });

  it('distinguishes raw vs qualified class-subject TSR and returns null (never 0/NaN) on vacancies', () => {
    const sciT1 = rows.find((r) => r.term === 'T1' && r.schoolId === 'school:demo-03' && r.subject === 'Science')!;
    const sciT2 = rows.find((r) => r.term === 'T2' && r.schoolId === 'school:demo-03' && r.subject === 'Science')!;
    const sciT3 = rows.find((r) => r.term === 'T3' && r.schoolId === 'school:demo-03' && r.subject === 'Science')!;

    // Term 1: staffed (1.0 FTE, qualified)
    expect(computeTsr(sciT1.enrolledStudents, sciT1.assignedFte)).toBe(38);
    // Term 2: vacant after transfer (0 FTE => null / UNSTAFFED)
    expect(computeTsr(sciT2.enrolledStudents, sciT2.assignedFte)).toBeNull();
    // Term 3: visiting out-of-field (0.5 FTE raw => 76, qualified => null / UNSTAFFED!)
    expect(computeTsr(sciT3.enrolledStudents, sciT3.assignedFte)).toBe(76);
    expect(computeTsr(sciT3.enrolledStudents, sciT3.isQualified ? sciT3.assignedFte : 0)).toBeNull();

    // School-wide headline TSR at demo-03 in T3 masks the Science shortage!
    const demo03T3 = rows.filter((r) => r.term === 'T3' && r.schoolId === 'school:demo-03');
    const uniqueStudents = 38 + 28; // class:10A (38) + class:10B (28)
    const totalFte = demo03T3.reduce((s, r) => s + r.assignedFte, 0); // 2.0 FTE
    expect(computeTsr(uniqueStudents, totalFte)).toBe(33); // looks comfortable while 10A Science is 76 raw / ∞ qualified!
  });

  it('flags teacher over-allocation (>1.0 FTE / >capacity periods) loudly', () => {
    const over = findOverAllocations(rows);
    expect(over.length).toBe(1);
    expect(over[0]?.key).toBe('T2|teacher:t04');
    expect(over[0]?.fte).toBeCloseTo(1.2, 4);
    expect(over[0]?.periods).toBe(40);
  });

  it('keeps WorkspaceBundle links valid with staffing-tsr added', () => {
    const manifest = JSON.parse(readFileSync(join(DEMO_DIR, 'bundle.json'), 'utf8')) as WorkspaceBundle;
    const docFiles = (manifest.meta?.docFiles as string[]) ?? [];
    const docs = docFiles.map((f) => JSON.parse(readFileSync(join(DEMO_DIR, f), 'utf8')) as AnyHahaDoc);
    const val = validateBundleLinks({ ...manifest, docs });
    expect(val.ok, val.errors.join('; ')).toBe(true);
  });

  it('fixes skinScene custom markerPrefix defs and self-loop cubic arc rendering', () => {
    const skin = JSON.parse(readFileSync(join(DEMO_DIR, 'skin.education.json'), 'utf8')) as VisualSkin;
    const cohort = JSON.parse(readFileSync(join(DEMO_DIR, 'cohort-flow.model.json'), 'utf8')) as AnyHahaDoc & {
      payload: GraphPayload;
    };
    const scene = buildSkinScene(cohort, null, skin, { locale: 'en', markerPrefix: 'edu' });
    const inner = renderSceneSvgInner(scene, skin);

    // Custom markerPrefix matches emitted <marker> defs
    expect(inner).toContain('marker-end="url(#edu-arrow)"');
    expect(inner).toContain('<marker id="edu-arrow"');

    // Self-loops (RR 0.06, RR 0.08) emit real cubic arcs instead of zero-length points
    const g6Loop = scene.edges.find((e) => e.id === 'f:g6-rep')!;
    expect(g6Loop.pathD).toContain(' C');
  });
});
