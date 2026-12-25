import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  aggregateDirectedWindow,
  appendRelationEvent,
  computeAsymmetryReport,
  computeDivergenceSummary,
  type DirectedRelationEvent,
} from '../src/core/directedTemporalGraph.js';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(REPO_ROOT, 'examples/education-system-demo/data');

describe('Directed, Weighted, Asymmetric Temporal Graph Engine (with real SocioPatterns slices)', () => {
  it('keeps src/core/directedTemporalGraph.ts strictly domain-free', () => {
    const src = fs.readFileSync(path.join(REPO_ROOT, 'src/core/directedTemporalGraph.ts'), 'utf8').toLowerCase();
    for (const banned of ['school', 'teacher', 'student', 'classroom', 'sociopatterns', 'waste']) {
      expect(src, `leaked domain term "${banned}"`).not.toContain(banned);
    }
  });

  it('exposes real divergence (12-14 contacts vs 0 contacts) inside the same 40-minute Primary School Class 2B window', () => {
    const raw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'primary-2b-40min.json'), 'utf8')) as {
      teacherId: string;
      studentIds: string[];
      events: Array<{ tSec: number; a: string; b: string; kind: string }>;
    };
    const events: DirectedRelationEvent[] = raw.events
      .filter((e) => e.kind === 'teacher_student')
      .map((e) => ({
        tSec: e.tSec,
        from: e.a,
        to: e.b,
        weight: 1,
        channel: 'teacher_contact',
        directed: false, // sensors measure proximity
        origin: 'empirical',
      }));

    const half = aggregateDirectedWindow(events, 0, 1200);
    const full = aggregateDirectedWindow(events, 0, 2400);
    expect(full.length).toBeGreaterThan(half.length - 1);

    const div = computeDivergenceSummary(raw.studentIds, full.filter((e) => e.from === raw.teacherId));
    expect(div.topQuartileMean).toBeGreaterThanOrEqual(12);
    expect(div.bottomQuartileMean).toBe(0);
    expect(div.spreadGap).toBeGreaterThanOrEqual(12);
  });

  it('preserves real directed asymmetry and one-way ties in High School 2013 Class MP', () => {
    const raw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'hs13-directed.json'), 'utf8')) as {
      nodeIds: string[];
      diaryDirectedEdges: Array<{ from: string; to: string; weight: number }>;
      friendshipDirectedEdges: Array<{ from: string; to: string; weight: number }>;
    };

    const diaryRep = computeAsymmetryReport(raw.diaryDirectedEdges);
    expect(diaryRep.oneWayDyadCount).toBe(8);
    expect(diaryRep.unequalWeightDyadCount).toBe(6);

    const friendRep = computeAsymmetryReport(raw.friendshipDirectedEdges);
    expect(friendRep.oneWayDyadCount).toBe(15);
    expect(friendRep.oneWayFraction).toBeGreaterThan(0.5);
  });

  it('lets callers append new directed, weighted user_added events dynamically without mutating empirical history', () => {
    const base: DirectedRelationEvent[] = [
      { tSec: 120, from: 'A', to: 'B', weight: 1, channel: 'talk', directed: true, origin: 'empirical' },
    ];
    const next = appendRelationEvent(base, {
      tSec: 60,
      from: 'B',
      to: 'A',
      weight: 3,
      channel: 'talk',
      directed: true,
      origin: 'user_added',
    });
    expect(base.length).toBe(1);
    expect(next.length).toBe(2);
    expect(next[0]!.from).toBe('B'); // sorted chronologically
    const rep = computeAsymmetryReport(aggregateDirectedWindow(next));
    expect(rep.unequalWeightDyadCount).toBe(1);
    expect(rep.oneWayDyadCount).toBe(0);
  });
});
