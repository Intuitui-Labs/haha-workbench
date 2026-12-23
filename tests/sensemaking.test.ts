import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  checkSensemakingInvariants,
  findCueBinary,
  findDirectedCycles,
  validateSensemakingWithCue,
} from '../scripts/sensemaking/check-sensemaking.mjs';
import { runCli } from '../src/cli/index.js';
import { createHahaMcpServer } from '../src/mcp/index.js';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const ONTOLOGY_DIR = path.join(REPO_ROOT, 'ontology');

function loadLiveData() {
  const cueBin = findCueBinary();
  const sensemaking = JSON.parse(
    execFileSync(cueBin, ['export', './sensemaking', '-e', 'sensemaking'], { cwd: ONTOLOGY_DIR, encoding: 'utf8' })
  );
  const arena = JSON.parse(
    execFileSync(cueBin, ['export', './arenas/verification-tools.cue', '-e', 'arena'], { cwd: ONTOLOGY_DIR, encoding: 'utf8' })
  );
  const metaReg = JSON.parse(
    execFileSync(cueBin, ['export', './sources/sources.cue', '-e', 'metaregistry'], { cwd: ONTOLOGY_DIR, encoding: 'utf8' })
  );
  return { sensemaking, arena, metaReg };
}

describe('Layer 4 Epistemic Sensemaking & 4-Function Gate (R12)', () => {
  it('validates live ontology/sensemaking/ against CUE schema and cross-file invariants', () => {
    const { sensemaking, arena, metaReg } = loadLiveData();
    const cueRes = validateSensemakingWithCue(sensemaking);
    expect(cueRes.ok, cueRes.error).toBe(true);

    const inv = checkSensemakingInvariants({ sensemaking, arena, metaReg });
    expect(inv.ok, JSON.stringify(inv.errors)).toBe(true);
    expect(inv.errors).toEqual([]);
    expect(inv.fourFunctions.what.totalTools).toBe(Object.keys(arena.tools).length);
    const receiptFiles = fs
      .readdirSync(path.join(ONTOLOGY_DIR, 'imported'))
      .filter((f) => f.endsWith('.receipt.json'))
      .filter((f) => {
        const r = JSON.parse(fs.readFileSync(path.join(ONTOLOGY_DIR, 'imported', f), 'utf8')) as { arenaId?: string };
        return !r.arenaId || r.arenaId === arena.d1Id;
      });
    expect(inv.fourFunctions.reconciliation4A.receiptsScanned).toBe(receiptFiles.length);
    expect(inv.fourFunctions.reconciliation4A.autoProvenanceCount).toBeGreaterThan(0);
    expect(inv.fourFunctions.sensemaking4B.openManualConflicts).toBe(0);
    const expectedResolved = Object.values(sensemaking.conflicts as Record<string, { status: string }>).filter((c) =>
      c.status.startsWith('resolved_')
    ).length;
    expect(inv.fourFunctions.sensemaking4B.resolvedConflicts).toBe(expectedResolved);
  });

  it('negative proof: rejects resolved conflict missing resolutionBasis / decidedBy / decidedAt', () => {
    const { sensemaking } = loadLiveData();
    const forged = structuredClone(sensemaking);
    delete forged.conflicts['conflict:semgrep-lgpl-version'].resolutionBasis;
    delete forged.conflicts['conflict:semgrep-lgpl-version'].decidedBy;
    delete forged.conflicts['conflict:semgrep-lgpl-version'].decidedAt;
    forged.conflicts['conflict:semgrep-lgpl-version'].status = 'resolved_keep_local';
    expect(validateSensemakingWithCue(forged).ok).toBe(false);
  });

  it('negative proof: rejects supported claim colliding with an open conflict (Belnap R12)', () => {
    const { sensemaking, arena, metaReg } = loadLiveData();
    const forged = structuredClone(sensemaking);
    forged.conflicts['conflict:semgrep-lgpl-version'].status = 'open';
    forged.claims['claim:semgrep.spdxLicense'] = {
      id: 'claim:semgrep.spdxLicense',
      subjectId: 'tool:semgrep',
      field: 'spdxLicense',
      value: 'LGPL-2.1-only',
      epistemicState: 'supported',
      reasoningMode: 'empirical',
      evidenceKind: 'api_checked',
      sourceId: 'pypi',
      snapshotRef: 'pypi:2026-12-18:7pkgs',
      recordedAt: '2026-12-23',
      nonClaims: 'Forged claim colliding with open conflict.',
    };
    const inv = checkSensemakingInvariants({ sensemaking: forged, arena, metaReg });
    expect(inv.ok).toBe(false);
    expect(inv.errors.some((e: { kind: string }) => e.kind === 'belnap_conflict_collision')).toBe(true);
  });

  it('negative proof: rejects verified tradeoff card with secondary_only evidence', () => {
    const { sensemaking } = loadLiveData();
    const forged = structuredClone(sensemaking);
    forged.tradeoffs['tradeoff:antt-vs-lean4-vs-rocq'].rationaleStatus = 'verified';
    expect(validateSensemakingWithCue(forged).ok).toBe(false);
  });

  it('negative proof: rejects reasoning trace with empty falsifier', () => {
    const { sensemaking } = loadLiveData();
    const forged = structuredClone(sensemaking);
    forged.traces['trace:four-function-split'].falsifier = '';
    expect(validateSensemakingWithCue(forged).ok).toBe(false);
  });

  it('negative proof: detects cyclic superseded_by chains and dangling subject/source IDs', () => {
    const cycles = findDirectedCycles(
      [
        { from: 'tool:a', to: 'tool:b', type: 'superseded_by' },
        { from: 'tool:b', to: 'tool:a', type: 'superseded_by' },
      ],
      'superseded_by'
    );
    expect(cycles.length).toBeGreaterThan(0);

    const { sensemaking, arena, metaReg } = loadLiveData();
    const forged = structuredClone(sensemaking);
    forged.claims['claim:dangling'] = {
      id: 'claim:dangling',
      subjectId: 'tool:does-not-exist',
      field: 'latestVersion',
      value: '1.0.0',
      epistemicState: 'supported',
      reasoningMode: 'empirical',
      evidenceKind: 'api_checked',
      sourceId: 'nonexistent-source',
      snapshotRef: 'snap:0',
      recordedAt: '2026-12-23',
      nonClaims: 'Should fail referential checks.',
    };
    const inv = checkSensemakingInvariants({ sensemaking: forged, arena, metaReg });
    expect(inv.ok).toBe(false);
    expect(inv.errors.some((e: { kind: string }) => e.kind === 'dangling_subject')).toBe(true);
    expect(inv.errors.some((e: { kind: string }) => e.kind === 'dangling_source')).toBe(true);
  });

  it('exposes CLI --conflicts, --compare, --four-functions, yamlld, and mounts haha_epistemic_check MCP tool', async () => {
    const logs: string[] = [];
    const writes: string[] = [];
    const origLog = console.log;
    const origWrite = process.stdout.write.bind(process.stdout);
    console.log = (...args: unknown[]) => logs.push(args.map(String).join(' '));
    process.stdout.write = ((chunk: string | Uint8Array) => {
      writes.push(String(chunk));
      return true;
    }) as typeof process.stdout.write;

    try {
      expect(await runCli(['atlas', '--conflicts', '--status', 'open'])).toBe(0);
      const cfOut = JSON.parse(logs.join('\n')) as { count: number; conflicts: Array<{ id: string }> };
      expect(cfOut.count).toBe(0);

      logs.length = 0;
      expect(await runCli(['atlas', '--compare', 'tradeoff:archunit-vs-depcruise'])).toBe(0);
      const trOut = JSON.parse(logs.join('\n')) as { tradeoff: { id: string; winsWhen: string[]; failsWhen: string[] } };
      expect(trOut.tradeoff.id).toBe('tradeoff:archunit-vs-depcruise');
      expect(trOut.tradeoff.winsWhen.length).toBeGreaterThan(0);
      expect(trOut.tradeoff.failsWhen.length).toBeGreaterThan(0);

      logs.length = 0;
      expect(await runCli(['atlas', '--four-functions'])).toBe(0);
      const ffOut = JSON.parse(logs.join('\n')) as {
        fourFunctions: {
          what: { totalTools: number };
          reconciliation4A: { autoProvenanceCount: number };
          sensemaking4B: { reasoningTraces: number };
        };
      };
      const vtJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'generated', 'verificationTools.json'), 'utf8')) as {
        tools: Record<string, unknown>;
      };
      const smJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'generated', 'sensemaking.json'), 'utf8')) as {
        traces: Record<string, unknown>;
      };
      expect(ffOut.fourFunctions.what.totalTools).toBe(Object.keys(vtJson.tools).length);
      expect(ffOut.fourFunctions.reconciliation4A.autoProvenanceCount).toBeGreaterThan(0);
      expect(ffOut.fourFunctions.sensemaking4B.reasoningTraces).toBe(Object.keys(smJson.traces).length);

      writes.length = 0;
      expect(await runCli(['atlas', '--sense', '--format', 'yamlld'])).toBe(0);
      expect(writes.join('')).toContain('"@context"');
      expect(writes.join('')).toContain('prov:Activity');

      expect(fs.existsSync(path.join(REPO_ROOT, 'docs/atlas/generated/sensemaking.md'))).toBe(true);
      await expect(runCli(['atlas', '--compare', 'tradeoff:missing'])).rejects.toThrow(/not found/i);
    } finally {
      console.log = origLog;
      process.stdout.write = origWrite;
    }

    const srv = createHahaMcpServer();
    expect(srv).toBeDefined();
  });
});
