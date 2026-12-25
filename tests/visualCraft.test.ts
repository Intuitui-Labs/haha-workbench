import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CANONICAL_TEMPORAL_LEVELS,
  decomposeYearFraction,
  nominalRatio,
  validateTemporalScale,
} from '../src/core/temporalScale.js';
import {
  queryVisualManifests,
  validateVisualCraftManifest,
  type VisualCraftManifest,
} from '../src/core/visualCraft.js';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const CLASSROOM_MANIFEST_PATH = path.join(REPO_ROOT, 'examples/education-system-demo/classroom.visual.json');
const classroomManifest = JSON.parse(fs.readFileSync(CLASSROOM_MANIFEST_PATH, 'utf8')) as VisualCraftManifest;

function findCueBinary(): string {
  for (const bin of ['cue', path.join(os.homedir(), '.local', 'bin', 'cue'), path.join(os.homedir(), '.local', 'bin', 'cue.exe')]) {
    try {
      execFileSync(bin, ['version'], { stdio: 'ignore' });
      return bin;
    } catch {
      // try next candidate
    }
  }
  throw new Error('CUE binary not found on PATH or ~/.local/bin/cue.');
}

describe('Default Nested Temporal Scale & Decoupled Visual Craft Manifest', () => {
  it('keeps src/core/temporalScale.ts and src/core/visualCraft.ts strictly domain-free', () => {
    for (const rel of ['src/core/temporalScale.ts', 'src/core/visualCraft.ts']) {
      const src = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8').toLowerCase();
      for (const banned of ['school', 'teacher', 'student', 'waste', 'wewa', 'sri lanka']) {
        expect(src, `${rel} leaked domain term "${banned}"`).not.toContain(banned);
      }
    }
  });

  it('defines canonical finest->coarsest nested calendar time with explicit exactness flags', () => {
    expect(CANONICAL_TEMPORAL_LEVELS).toEqual(['second', 'minute', 'hour', 'day', 'week', 'month', 'year']);
    expect(nominalRatio('week', 'day')).toEqual({ factor: 7, exact: true });
    expect(nominalRatio('year', 'month')).toEqual({ factor: 12, exact: true });
    expect(nominalRatio('month', 'day').exact).toBe(false);

    const mid = decomposeYearFraction(0.5);
    expect(mid.monthIndex).toBe(6);
    expect(mid.weekOfYear).toBeGreaterThanOrEqual(26);
    expect(mid.dayOfWeek).toBeGreaterThanOrEqual(0);
    expect(mid.dayOfWeek).toBeLessThanOrEqual(6);
    expect(mid.hourOfDay).toBeGreaterThanOrEqual(0);
    expect(mid.hourOfDay).toBeLessThanOrEqual(23);

    expect(validateTemporalScale({ activeLevels: ['day', 'week', 'month', 'year'] }).ok).toBe(true);
    expect(validateTemporalScale({ activeLevels: ['year', 'week'] }).ok).toBe(false);
    expect(
      validateTemporalScale({
        activeLevels: ['week', 'year'],
        domainCycles: [{ id: 'bad', label: 'Bad', parentLevel: 'week', childLevel: 'year', countPerParent: 2, exact: true }],
      }).ok
    ).toBe(false);
  });

  it('validates examples/education-system-demo/classroom.visual.json with both TypeScript and CUE', () => {
    const tsRes = validateVisualCraftManifest(classroomManifest);
    expect(tsRes.errors).toEqual([]);
    expect(tsRes.ok).toBe(true);

    const cue = findCueBinary();
    execFileSync(cue, ['vet', '-c', './skins'], { cwd: path.join(REPO_ROOT, 'ontology'), stdio: 'pipe' });
    execFileSync(cue, ['vet', './skins', '-d', '#VisualCraftManifest', CLASSROOM_MANIFEST_PATH], {
      cwd: path.join(REPO_ROOT, 'ontology'),
      stdio: 'pipe',
    });
  });

  it('rejects placeholder rationales, collapsed skeleton/dressing, out-of-order time, dishonest motion, and self-approved review', () => {
    const clone = () => JSON.parse(JSON.stringify(classroomManifest)) as VisualCraftManifest;

    const badRationale = clone();
    badRationale.spatial.rationale.whyChosen = 'looks good';
    expect(validateVisualCraftManifest(badRationale).ok).toBe(false);

    const collapsed = clone();
    collapsed.dressing.artifactPath = collapsed.skeletonRef;
    expect(validateVisualCraftManifest(collapsed).errors.some((e) => /separate from skeletonRef/.test(e))).toBe(true);

    const badOrder = clone();
    badOrder.temporality.activeLevels = ['year', 'week'];
    expect(validateVisualCraftManifest(badOrder).ok).toBe(false);

    const unboundMotion = clone();
    unboundMotion.motion.boundTimeLevel = 'second'; // not in activeLevels
    expect(validateVisualCraftManifest(unboundMotion).errors.some((e) => /must appear in temporality\.activeLevels/.test(e))).toBe(true);

    const dishonestAmbient = clone();
    dishonestAmbient.motion.mode = 'ambient_only';
    dishonestAmbient.motion.boundTimeLevel = 'week';
    expect(validateVisualCraftManifest(dishonestAmbient).errors.some((e) => /must not set boundTimeLevel/.test(e))).toBe(true);

    const selfApproved = clone();
    selfApproved.review = { status: 'human_approved' };
    expect(validateVisualCraftManifest(selfApproved).errors.some((e) => /requires reviewer attribution/.test(e))).toBe(true);
  });

  it('supports querying manifests across decoupled layers', () => {
    expect(queryVisualManifests([classroomManifest], { motionMode: 'data_driven', temporalLevel: 'week' }).length).toBe(1);
    expect(queryVisualManifests([classroomManifest], { reviewStatus: 'needs_human_review' }).length).toBe(1);
    expect(queryVisualManifests([classroomManifest], { notationRef: 'UIS' }).length).toBe(1);
    expect(queryVisualManifests([classroomManifest], { motionMode: 'ambient_only' }).length).toBe(0);
    expect(queryVisualManifests([classroomManifest], { temporalLevel: 'second' }).length).toBe(0);
  });
});
