import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { basename, join } from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = join(import.meta.dirname, '..');
const FOUNDATIONS_DIR = join(REPO_ROOT, 'ontology/foundations');

function findCueBinary(): string {
  const candidates = [
    'cue',
    join(os.homedir(), '.local', 'bin', 'cue'),
    join(os.homedir(), '.local', 'bin', 'cue.exe'),
  ];
  for (const bin of candidates) {
    try {
      execFileSync(bin, ['version'], { stdio: 'ignore' });
      return bin;
    } catch {
      // try next candidate
    }
  }
  throw new Error(
    'CUE binary not found on PATH or ~/.local/bin/cue. Install CUE v0.18.1 so foundations ontology verification cannot silently pass.'
  );
}

const CUE_BIN = findCueBinary();

function loadFoundationsCatalog() {
  return JSON.parse(
    execFileSync(CUE_BIN, ['export', './foundations', '-e', 'catalog'], {
      cwd: join(REPO_ROOT, 'ontology'),
      encoding: 'utf8',
    })
  ) as {
    status: string;
    gaps: Record<
      string,
      {
        id: string;
        status: string;
        phase: number;
        evidenceKind: string;
        rationaleStatus: string;
        nonClaims: string;
        layerMSchema: string;
        layerITarget: string;
        dogfoodTarget: string;
      }
    >;
    legacyAudit: Record<string, { id: string; path: string; verdict: string }>;
    disjointness: Record<string, { id: string; left: string; right: string; rationale: string }>;
    morphisms: Record<string, { id: string; strength: string; preserved: string[]; dropped: string[]; nonClaims: string }>;
    semanticStack: Record<string, { id: string; order: number }>;
    diagnosticMetrics: Record<string, { id: string }>;
    channelRules: Record<string, { channel: string; cvdSafeAlone: boolean; dualEncodingHint?: string }>;
  };
}

function expectCueRejects(fileName: string, body: string) {
  const ontologyDir = join(REPO_ROOT, 'ontology');
  const tmpDir = mkdtempSync(join(ontologyDir, '.tmp-neg-foundations-'));
  try {
    for (const file of readdirSync(FOUNDATIONS_DIR)) {
      if (file.endsWith('.cue')) {
        copyFileSync(join(FOUNDATIONS_DIR, file), join(tmpDir, file));
      }
    }
    writeFileSync(join(tmpDir, fileName), body, 'utf8');
    expect(() =>
      execFileSync(CUE_BIN, ['vet', '-c', `./${basename(tmpDir)}`], {
        cwd: ontologyDir,
        stdio: 'pipe',
      })
    ).toThrow();
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

describe('Provisional Foundations Ontology (Phase 0 Layer M)', () => {
  it('validates ontology/foundations cleanly with cue vet -c', () => {
    execFileSync(CUE_BIN, ['vet', '-c', './foundations'], {
      cwd: join(REPO_ROOT, 'ontology'),
      stdio: 'pipe',
    });
  });

  it('maps every gap G1-G19 provisionally with nonClaims and valid legacy audit paths', () => {
    const catalog = loadFoundationsCatalog();
    expect(catalog.status).toBe('provisional');
    const gapIds = Object.keys(catalog.gaps).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
    const expectedIds = Array.from({ length: 19 }, (_, i) => `G${i + 1}`);
    expect(gapIds).toEqual(expectedIds);

    for (const g of Object.values(catalog.gaps)) {
      expect(g.nonClaims.length).toBeGreaterThan(0);
      expect(g.layerMSchema.length).toBeGreaterThan(0);
      expect(g.layerITarget.length).toBeGreaterThan(0);
      expect(g.dogfoodTarget.length).toBeGreaterThan(0);
      if (g.rationaleStatus === 'verified') {
        expect(['api_checked', 'primary_source_read']).toContain(g.evidenceKind);
      }
    }

    for (const entry of Object.values(catalog.legacyAudit)) {
      expect(existsSync(join(REPO_ROOT, entry.path)), `missing legacy audit path ${entry.path}`).toBe(true);
    }

    expect(Object.keys(catalog.semanticStack).sort()).toEqual(['models', 'questions', 'records', 'views', 'words']);
    expect(Object.keys(catalog.diagnosticMetrics).sort()).toEqual(['capture', 'completeness', 'coverage', 'mechanism']);
    expect(catalog.channelRules.colour?.cvdSafeAlone).toBe(false);
    expect(catalog.channelRules.colour?.dualEncodingHint?.length).toBeGreaterThan(0);
    expect(Object.keys(catalog.disjointness).length).toBeGreaterThanOrEqual(5);
    expect(Object.keys(catalog.morphisms).length).toBeGreaterThanOrEqual(3);
  });

  it('rejects isomorphism without inverse and roundTripProof (negative proof)', () => {
    expectCueRejects(
      'neg_proof_iso.cue',
      `package foundations
_badMorph: #MorphismSpec & {
  id: "morph:bad-iso"
  label: "Fake Isomorphism"
  sourceDomain: "a"
  targetDomain: "b"
  strength: "isomorphism"
  preserved: ["shape"]
  dropped: []
  nonClaims: "none"
}
badMorph: _badMorph
`
    );
  });

  it('rejects forward horizon marked crystallized: true (negative proof)', () => {
    expectCueRejects(
      'neg_proof_forward.cue',
      `package foundations
badEv: #EventRecordSpec & {
  id: "evrec:bad-forward"
  kind: "captured_record"
  label: "Fake crystallized future"
  immutable: false
  sourceRef: "sim"
  partialityNote: "projected"
  direction: "forward"
  crystallized: true
  nonClaims: "none"
}
`
    );
  });

  it('rejects relational_contextual predicate missing contextDimensions (negative proof)', () => {
    expectCueRejects(
      'neg_proof_contextual.cue',
      `package foundations
badPred: #ContextualPredicateSpec & {
  id: "pred:recyclable"
  label: "Recyclable"
  predicateClass: "relational_contextual"
  contextDimensions: []
  nonClaims: "none"
}
`
    );
  });

  it('rejects verified rationaleStatus on unverified_seed gap (G4 negative proof)', () => {
    expectCueRejects(
      'neg_proof_g4.cue',
      `package foundations
badGap: #GapMapping & {
  id: "G99"
  title: "Fake Verified"
  domain: "order_lattice"
  phase: 1
  status: "provisional"
  origin: "test"
  currentState: "none"
  layerMSchema: "none"
  layerITarget: "none"
  dogfoodTarget: "none"
  verifier: "none"
  evidenceKind: "unverified_seed"
  rationaleStatus: "verified"
  nonClaims: "none"
}
`
    );
  });
});
