import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { addNudge, createEmptyNudges, resolveNudge, toWebAnnotationJsonLd, type NudgeAction } from '../src/core/nudges.js';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const VERIFY_SCRIPT = path.join(REPO_ROOT, 'scripts', 'verify-ontology-shacl.py');
const GENERATED_DIR = path.join(REPO_ROOT, 'ontology', 'generated');

function findUvBinary(): string | null {
  const candidates = ['uv', '/opt/pipx/bin/uv', path.join(os.homedir(), '.local', 'bin', 'uv')];
  for (const bin of candidates) {
    try {
      execFileSync(bin, ['--version'], { stdio: 'ignore' });
      return bin;
    } catch {
      // try next candidate
    }
  }
  return null;
}

interface ShaclReport {
  ok: boolean;
  engine: string;
  shapes: string;
  graphsChecked: number;
  totalTriples: number;
  violationCount: number;
  violations: Array<{ file: string; kind: string; message: string }>;
}

function runShaclVerifier(uvBin: string, files: string[] = []): { status: number; report: ShaclReport } {
  const res = spawnSync(
    uvBin,
    ['run', '--with', 'pyshacl', '--with', 'rdflib', 'python3', VERIFY_SCRIPT, ...files],
    { cwd: REPO_ROOT, encoding: 'utf8' }
  );
  if (res.error) throw res.error;
  const stdout = (res.stdout || '').trim();
  if (!stdout) {
    throw new Error(`verify-ontology-shacl.py produced empty stdout (status=${res.status}): ${res.stderr}`);
  }
  return { status: res.status ?? 1, report: JSON.parse(stdout) as ShaclReport };
}

describe('Dual-Port Open-World RDF/SHACL Verification (pySHACL + rdflib)', () => {
  const uvBin = findUvBinary();

  it('emits valid W3C Web Annotation (oa:Annotation) JSON-LD for all 6 nudge actions', () => {
    const actions: NudgeAction[] = ['comment', 'question', 'edit_proposal', 'move_nudge', 'approve', 'reject'];
    let doc = createEmptyNudges('art:demo-annotation');
    actions.forEach((action, idx) => {
      doc = addNudge(doc, {
        id: `ndg_test_${idx}`,
        target: { type: idx % 2 === 0 ? 'node' : 'edge', id: `item:${idx}` },
        action,
        text: `Sample ${action} note`,
        author: 'human:tester',
        createdAt: `2026-12-23T18:0${idx}:00Z`,
        proposedValue: action === 'edit_proposal' ? { flowRate: 0.42 } : undefined,
      }).next;
    });
    doc = resolveNudge(doc, 'ndg_test_0', {
      patchId: 'patch_001',
      resolvedBy: 'agent:test',
      resolvedAt: '2026-12-23T18:10:00Z',
    });

    const jsonld = toWebAnnotationJsonLd(doc) as {
      '@context': Record<string, unknown>;
      '@graph': Array<Record<string, unknown>>;
    };
    expect(jsonld['@graph']).toHaveLength(6);
    expect(jsonld['@context']['oa:motivatedBy']).toEqual({ '@type': '@id' });
    expect(jsonld['@graph'][0]?.['@type']).toBe('oa:Annotation');
    expect(jsonld['@graph'][0]?.['haha:receiptPatchId']).toBe('patch_001');
    expect(jsonld['@graph'][1]?.['oa:motivatedBy']).toBe('oa:questioning');
    expect(jsonld['@graph'][2]?.['oa:motivatedBy']).toBe('oa:editing');
  });

  if (!uvBin) {
    it.skip('skips live pySHACL checks when uv is not installed', () => {});
    return;
  }

  it('validates all generated ontology JSON-LD projections with 0 SHACL violations', () => {
    const files = fs.readdirSync(GENERATED_DIR).filter((f) => f.endsWith('.jsonld')).sort();
    for (const required of [
      'atlas.jsonld',
      'modeling-systems.jsonld',
      'sensemaking.jsonld',
      'sources.jsonld',
      'verification-tools.jsonld',
      'vocab.jsonld',
    ]) {
      expect(files).toContain(required);
    }

    const { status, report } = runShaclVerifier(uvBin);
    expect(status, JSON.stringify(report, null, 2)).toBe(0);
    expect(report.ok).toBe(true);
    expect(report.graphsChecked).toBe(files.length);
    expect(report.totalTriples).toBeGreaterThan(4000);
    expect(report.violationCount).toBe(0);
  }, 30_000);

  it('negative proof: rejects plain-string literal skos:topConceptOf (old RDF typing bug)', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'haha-shacl-neg-'));
    try {
      const badFile = path.join(tmpDir, 'bad-concept.jsonld');
      fs.writeFileSync(
        badFile,
        JSON.stringify({
          '@context': {
            skos: 'http://www.w3.org/2004/02/skos/core#',
            schema: 'https://schema.org/',
            haha: 'https://intuituilabs.dev/haha/arena/verification-tools#',
            'skos:inScheme': { '@type': '@id' },
          },
          '@graph': [
            {
              '@id': 'haha:fam:bad',
              '@type': 'skos:Concept',
              'schema:name': 'Broken Concept',
              'skos:inScheme': 'haha:meta-verification',
              'skos:notation': 'D2.bad',
              // Deliberately plain string literal (no @type: @id in @context)
              'skos:topConceptOf': 'haha:meta-verification',
            },
          ],
        }),
        'utf8'
      );

      const { status, report } = runShaclVerifier(uvBin, [badFile]);
      expect(status).toBe(1);
      expect(report.ok).toBe(false);
      expect(report.violationCount).toBe(1);
      expect(report.violations[0]?.kind).toBe('shacl_violation');
      expect(report.violations[0]?.message).toMatch(/skos:topConceptOf/i);
      expect(report.violations[0]?.message).toMatch(/IRI/i);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }, 30_000);

  it('validates exported oa:Annotation JSON-LD against haha:AnnotationShape and rejects literal oa:motivatedBy', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'haha-shacl-oa-'));
    try {
      const base = createEmptyNudges('art:waste-demo');
      const withQ = addNudge(base, {
        target: { type: 'node', id: 'node:gate-choice' },
        action: 'question',
        text: 'Is the collection rate measured or estimated?',
        author: 'human:reviewer',
      }).next;
      const withP = addNudge(withQ, {
        target: { type: 'edge', id: 'edge:gate-to-council' },
        action: 'edit_proposal',
        text: 'Propose updating flowRate to 0.35 after audit.',
        author: 'human:reviewer',
        proposedValue: { flowRate: 0.35 },
      }).next;

      const validFile = path.join(tmpDir, 'valid-annotations.jsonld');
      fs.writeFileSync(validFile, JSON.stringify(toWebAnnotationJsonLd(withP), null, 2), 'utf8');
      const okRun = runShaclVerifier(uvBin, [validFile]);
      expect(okRun.status, JSON.stringify(okRun.report, null, 2)).toBe(0);
      expect(okRun.report.ok).toBe(true);
      expect(okRun.report.totalTriples).toBeGreaterThan(10);

      const badFile = path.join(tmpDir, 'bad-annotation.jsonld');
      fs.writeFileSync(
        badFile,
        JSON.stringify({
          '@context': {
            oa: 'http://www.w3.org/ns/oa#',
            haha: 'https://intuituilabs.dev/haha/annotations#',
          },
          '@graph': [
            {
              '@id': 'haha:bad1',
              '@type': 'oa:Annotation',
              'oa:hasTarget': { '@id': 'haha:target1' },
              'oa:hasBody': 'Missing IRI motivation',
              // Deliberately string literal instead of @type: @id
              'oa:motivatedBy': 'oa:questioning',
            },
          ],
        }),
        'utf8'
      );
      const badRun = runShaclVerifier(uvBin, [badFile]);
      expect(badRun.status).toBe(1);
      expect(badRun.report.ok).toBe(false);
      expect(badRun.report.violations[0]?.message).toMatch(/motivatedBy/i);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }, 30_000);
});
