import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  computeFieldDiffs,
  extractAutoReconciliation,
  normalizeRepoUrl,
  reconcileRecords,
} from '../scripts/pipeline/contract.mjs';
import {
  fetchGithubSnapshot,
  loadGithubDir,
  parseGithubRepoSlug,
} from '../scripts/pipeline/adapters/github.mjs';
import { loadSpdxIdSet, validateSpdxExpression } from '../scripts/pipeline/adapters/spdx.mjs';
import {
  checkReceiptHygiene,
  checkSourcePullLag,
  validateReceiptWithCue,
} from '../scripts/pipeline/check-hygiene.mjs';
import { runPipeline } from '../scripts/pipeline/run.mjs';
import { reconcileFmToolsDir } from '../scripts/reconcile-fm-tools.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const FIXTURE_DIR = path.join(REPO_ROOT, 'tests', 'fixtures', 'fm-tools-sample');
const ARENA_JSON = path.join(REPO_ROOT, 'src', 'web', 'generated', 'verificationTools.json');

describe('Source -> Arena deterministic pipeline & 3-level epistemic hygiene', () => {
  it('reconciles the offline FM-Tools sample into exact triage buckets with SHA-256 and unmappedKeys', async () => {
    const first = await runPipeline({
      source: 'fm-tools',
      dir: FIXTURE_DIR,
      isFixture: true,
      lastPulledAt: '2026-12-23',
    });
    const second = await runPipeline({
      source: 'fm-tools',
      dir: FIXTURE_DIR,
      isFixture: true,
      lastPulledAt: '2026-12-23',
    });

    const receipt = first.receipt;
    expect(receipt.sourceId).toBe('fm-tools');
    expect(receipt.isFixture).toBe(true);
    expect(receipt.snapshotRef).toBe('fixture:fm-tools-sample');
    expect(receipt.snapshotSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(receipt.snapshotSha256).toBe(second.receipt.snapshotSha256);
    expect(receipt.totalScanned).toBe(5);
    expect(receipt.unmappedKeys).toEqual(['custom_experimental_flag']);
    expect(receipt.unmappedKeyCount).toBe(1);

    expect(receipt.mapped.map((m: { externalId: string }) => m.externalId)).toEqual(['cbmc', 'cpachecker']);
    expect(receipt.mapped.every((m: { matchMethod: string }) => m.matchMethod === 'external_ref_id')).toBe(true);

    expect(receipt.candidateNew.map((c: { externalId: string }) => c.externalId)).toEqual(['2ls', 'esbmc-incr']);
    expect(receipt.candidateNew.every((c: { suggestedPool: string }) => c.suggestedPool === 'newcomers')).toBe(true);
    const esbmcIncr = receipt.candidateNew.find((c: { externalId: string }) => c.externalId === 'esbmc-incr');
    expect(esbmcIncr?.variantHint).toBe('esbmc');

    expect(receipt.needsHumanReview.length).toBe(1);
    expect(receipt.needsHumanReview[0]?.externalId).toBe('dup-repo-tool');
    expect(receipt.needsHumanReview[0]?.candidates).toEqual(['tool:antt', 'tool:rattle']);

    // 4A mechanical auto-emission (zero human typing)
    expect(Array.isArray(receipt.autoProvenance)).toBe(true);
    expect(
      receipt.autoProvenance.some(
        (p: { subjectId: string; field: string; state: string }) =>
          p.subjectId === 'tool:cbmc' && p.field === 'spdxLicense' && p.state === 'confirmed'
      )
    ).toBe(true);
    expect(Array.isArray(receipt.openConflicts)).toBe(true);

    // Direct 4A conflict detection proof (local ["C", "C++"] vs upstream ["C"])
    const auto = extractAutoReconciliation(
      [
        {
          externalId: 'cbmc',
          localId: 'tool:cbmc',
          matchMethod: 'external_ref_id',
          diffs: [
            {
              field: 'inputLanguages',
              localValue: ['C', 'C++'],
              upstreamValue: ['C'],
              ownership: 'upstream_owned',
              action: 'propose_update',
            },
          ],
        },
      ],
      [{ externalId: 'cbmc', inputLanguages: ['C'] }],
      { tools: { 'tool:cbmc': { id: 'tool:cbmc', inputLanguages: ['C', 'C++'] } } },
      'fm-tools',
      'snap:test',
      '2026-12-23'
    );
    expect(auto.openConflicts).toEqual([
      {
        subjectId: 'tool:cbmc',
        field: 'inputLanguages',
        sourceId: 'fm-tools',
        snapshotRef: 'snap:test',
        localValue: ['C', 'C++'],
        upstreamValue: ['C'],
        ownership: 'upstream_owned',
      },
    ]);

    // Direct CUE closed-schema check on generated receipt
    const cueCheck = validateReceiptWithCue(receipt);
    expect(cueCheck.ok, cueCheck.error).toBe(true);
  });

  it('keeps legacy reconcile-fm-tools.mjs wrapper backwards-compatible', () => {
    const arenaData = JSON.parse(fs.readFileSync(ARENA_JSON, 'utf8'));
    const legacy = reconcileFmToolsDir(FIXTURE_DIR, arenaData);
    expect(legacy.catalog).toBe('fm-tools');
    expect(legacy.totalScanned).toBe(5);
    expect(legacy.mappedCount).toBe(2);
    expect(legacy.unmappedCount).toBe(2);
    expect(legacy.needsHumanReviewCount).toBe(1);
    expect(legacy.mapped.map((m: { externalId: string }) => m.externalId)).toEqual(['cbmc', 'cpachecker']);
  });

  it('canonicalizes repository URLs deterministically', () => {
    expect(normalizeRepoUrl('http://www.GitHub.com/Org/Repo.git/')).toBe('https://github.com/org/repo');
    expect(normalizeRepoUrl('git+https://github.com/ORG/REPO.git')).toBe('https://github.com/org/repo');
    expect(normalizeRepoUrl('https://github.com/org/repo?tab=readme#top')).toBe('https://github.com/org/repo');
    expect(normalizeRepoUrl('not-a-url')).toBeUndefined();
  });

  it('flags monorepo siblings/forks sharing repositoryUrl with an already-mapped entry for human review', () => {
    const res = reconcileRecords(
      [
        {
          externalId: 'cpa-lockator',
          name: 'CPA-Lockator',
          repositoryUrl: 'https://gitlab.com/sosy-lab/software/cpachecker',
          spdxLicense: 'Apache-2.0',
          inputLanguages: ['C'],
        },
      ],
      {
        tools: {
          'tool:cpachecker': {
            id: 'tool:cpachecker',
            name: 'CPAchecker',
            repositoryUrl: 'https://gitlab.com/sosy-lab/software/cpachecker',
            externalRefs: [{ catalog: 'fm-tools', externalId: 'cpachecker', status: 'mapped' }],
          },
        },
      },
      'fm-tools'
    );

    expect(res.counts.mapped).toBe(0);
    expect(res.counts.needsHumanReview).toBe(1);
    expect(res.needsHumanReview[0]?.externalId).toBe('cpa-lockator');
    expect(res.needsHumanReview[0]?.candidates).toEqual(['tool:cpachecker']);
  });

  it('blocks upstream proposals on LOCAL_ONLY_FIELDS while proposing UPSTREAM_OWNED_FIELDS', () => {
    const diffs = computeFieldDiffs(
      {
        name: 'CBMC',
        spdxLicense: 'BSD-4-Clause',
        nonClaims: 'Curated local non-claim',
        repoAdoption: 'none',
      },
      {
        name: 'CBMC',
        spdxLicense: 'MIT',
        nonClaims: 'Upstream overwrite attempt',
        repoAdoption: 'core_dep',
      }
    );

    const byField = new Map(diffs.map((d: { field: string; ownership: string; action: string }) => [d.field, d]));
    expect(byField.get('spdxLicense')).toMatchObject({ ownership: 'upstream_owned', action: 'propose_update' });
    expect(byField.get('nonClaims')).toMatchObject({ ownership: 'local_only', action: 'conflict_keep_local' });
    expect(byField.get('repoAdoption')).toMatchObject({ ownership: 'local_only', action: 'conflict_keep_local' });
  });

  it('negative hygiene proof: rejects forged suggestedPool="core" via both JS guard and CUE', async () => {
    const { receipt } = await runPipeline({
      source: 'fm-tools',
      dir: FIXTURE_DIR,
      isFixture: true,
      lastPulledAt: '2026-12-23',
    });

    const forged = structuredClone(receipt);
    expect(forged.candidateNew[0]).toBeDefined();
    forged.candidateNew[0]!.suggestedPool = 'core';

    const check = checkReceiptHygiene(forged, { validateCue: true });
    expect(check.ok).toBe(false);
    expect(check.errors.some((e: { kind: string }) => e.kind === 'auto_core_promotion_attempt')).toBe(true);
    expect(check.errors.some((e: { kind: string }) => e.kind === 'cue_schema_violation')).toBe(true);
  });

  it('negative hygiene proof: rejects forged upstream_owned/propose_update on local_only field "nonClaims"', async () => {
    const { receipt } = await runPipeline({
      source: 'fm-tools',
      dir: FIXTURE_DIR,
      isFixture: true,
      lastPulledAt: '2026-12-23',
    });

    const forged = structuredClone(receipt);
    expect(forged.mapped[0]).toBeDefined();
    forged.mapped[0]!.diffs.push({
      field: 'nonClaims',
      localValue: 'keep me',
      upstreamValue: 'clobber me',
      ownership: 'upstream_owned',
      action: 'propose_update',
    });

    const jsCheck = checkReceiptHygiene(forged, { validateCue: false });
    expect(jsCheck.ok).toBe(false);
    expect(jsCheck.errors.some((e: { kind: string }) => e.kind === 'local_only_overwrite_attempt')).toBe(true);

    // Also verify CUE rejects local_only + propose_update directly
    const cueForged = structuredClone(receipt);
    expect(cueForged.mapped[0]).toBeDefined();
    cueForged.mapped[0]!.diffs.push({
      field: 'nonClaims',
      localValue: 'keep me',
      upstreamValue: 'clobber me',
      ownership: 'local_only',
      action: 'propose_update',
    });
    expect(validateReceiptWithCue(cueForged).ok).toBe(false);
  });

  it('detects source pull-lag staleness when sourceModifiedAt > lastPulledAt', () => {
    const res = checkSourcePullLag([
      { id: 'w3c', sourceModifiedAt: '2026-12-20', lastPulledAt: '2026-12-01' },
      { id: 're3data', snapshotRef: 'abc123', sourceModifiedAt: '2023-06-08' },
      { id: 'fm-tools', reconcilerScript: 'scripts/reconcile-fm-tools.mjs' },
    ]);

    expect(res.errors.some((e: { sourceId: string; kind: string }) => e.sourceId === 'w3c' && e.kind === 'pull_lag')).toBe(true);
    expect(res.warnings.some((w: { sourceId: string; kind: string }) => w.sourceId === 're3data' && w.kind === 'unpulled_snapshot_ref')).toBe(true);
    expect(res.warnings.some((w: { sourceId: string; kind: string }) => w.sourceId === 'fm-tools' && w.kind === 'unpulled_reconciler_source')).toBe(true);
  });

  it('runs check-hygiene.mjs CLI cleanly against ontology/sources/sources.cue and a generated fixture receipt', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'haha-pipeline-test-'));
    try {
      const { receiptPath } = await runPipeline({
        source: 'fm-tools',
        dir: FIXTURE_DIR,
        isFixture: true,
        outDir: tmpDir,
        lastPulledAt: '2026-12-23',
      });
      expect(receiptPath).toBeTruthy();

      const out = execFileSync(
        process.execPath,
        [path.join(REPO_ROOT, 'scripts', 'pipeline', 'check-hygiene.mjs'), '--receipt', String(receiptPath)],
        { cwd: REPO_ROOT, encoding: 'utf8' }
      );
      const report = JSON.parse(out) as { ok: boolean; errorCount: number; receiptsChecked: number; sourcesChecked: number };
      expect(report.ok).toBe(true);
      expect(report.errorCount).toBe(0);
      expect(report.receiptsChecked).toBe(1);
      const sourcesJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'src', 'web', 'generated', 'sources.json'), 'utf8')) as {
        sources: Record<string, unknown>;
      };
      expect(report.sourcesChecked).toBe(Object.keys(sourcesJson.sources).length);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('reconciles the offline npm packument fixture through the same pipeline contract and CUE schema', async () => {
    const npmFixtureDir = path.join(REPO_ROOT, 'tests', 'fixtures', 'npm-sample');
    const res = await runPipeline({
      source: 'npm',
      dir: npmFixtureDir,
      isFixture: true,
      lastPulledAt: '2026-12-23',
    });

    expect(res.receipt.sourceId).toBe('npm');
    expect(res.receipt.totalScanned).toBe(1);
    expect(res.receipt.unmappedKeyCount).toBe(0);
    expect(res.receipt.mapped.length).toBe(1);
    expect(res.receipt.mapped[0]?.localId).toBe('tool:zod');
    expect(res.receipt.mapped[0]?.matchMethod).toBe('external_ref_id');
    expect(validateReceiptWithCue(res.receipt).ok).toBe(true);
  });

  it('validates SPDX license expressions strictly against ISO/IEC 5962 IDs', () => {
    const validIds = loadSpdxIdSet(path.join(REPO_ROOT, 'tests', 'fixtures', 'spdx-sample', 'licenses.json'));
    expect(validateSpdxExpression('MIT OR Apache-2.0', validIds).ok).toBe(true);
    expect(validateSpdxExpression('LicenseRef-GitHub-CodeQL', validIds).ok).toBe(true);
    expect(validateSpdxExpression('NOASSERTION', validIds).ok).toBe(true);
    expect(validateSpdxExpression('Apache 2.0', validIds).ok).toBe(false);
    expect(validateSpdxExpression('Apache License', validIds).ok).toBe(false);
  });

  it('reconciles the offline PyPI fixture with 4A autoProvenance and CUE validation', async () => {
    const res = await runPipeline({
      source: 'pypi',
      dir: path.join(REPO_ROOT, 'tests', 'fixtures', 'pypi-sample'),
      isFixture: true,
      lastPulledAt: '2026-12-23',
    });
    expect(res.receipt.sourceId).toBe('pypi');
    expect(res.receipt.totalScanned).toBe(1);
    expect(res.receipt.unmappedKeyCount).toBe(0);
    expect(res.receipt.mapped[0]?.localId).toBe('tool:clingo');
    expect(res.receipt.autoProvenance.length).toBeGreaterThan(0);
    expect(validateReceiptWithCue(res.receipt).ok).toBe(true);
  });

  it('reconciles the offline crates.io fixture with 4A autoProvenance and CUE validation', async () => {
    const res = await runPipeline({
      source: 'crates-io',
      dir: path.join(REPO_ROOT, 'tests', 'fixtures', 'crates-io-sample'),
      isFixture: true,
      lastPulledAt: '2026-12-23',
    });
    expect(res.receipt.sourceId).toBe('crates-io');
    expect(res.receipt.totalScanned).toBe(1);
    expect(res.receipt.unmappedKeyCount).toBe(0);
    expect(res.receipt.mapped[0]?.localId).toBe('tool:ascent');
    expect(res.receipt.autoProvenance.length).toBeGreaterThan(0);
    expect(validateReceiptWithCue(res.receipt).ok).toBe(true);
  });

  it('parses GitHub owner/repo slugs strictly and rejects non-GitHub hosts', () => {
    expect(parseGithubRepoSlug('https://github.com/GreenDelta/olca-app')).toBe('GreenDelta/olca-app');
    expect(parseGithubRepoSlug('git+https://github.com/SDXorg/pysd.git')).toBe('SDXorg/pysd');
    expect(parseGithubRepoSlug('OpenModelica/OpenModelica')).toBe('OpenModelica/OpenModelica');
    expect(parseGithubRepoSlug('https://gitlab.com/sosy-lab/benchmarking/fm-tools')).toBeUndefined();
    expect(parseGithubRepoSlug('https://github.com/only-owner')).toBeUndefined();
  });

  it('reconciles the offline GitHub fixture against Arena #2 with NOASSERTION and tag-only edge cases', async () => {
    const ghFixtureDir = path.join(REPO_ROOT, 'tests', 'fixtures', 'github-sample');
    const loaded = loadGithubDir(ghFixtureDir);
    expect(loaded.totalScanned).toBe(2);
    expect(loaded.unmappedKeys.length).toBe(0);

    const tagOnly = loaded.records.find((r: { externalId: string }) => r.externalId === 'example/tag-only-tool');
    expect(tagOnly?.spdxLicense).toBe('NOASSERTION');
    expect(tagOnly?.latestVersion).toBe('v0.4.0');
    expect(tagOnly?.releaseDate).toBeUndefined();

    const res = await runPipeline({
      source: 'github',
      arena: 'modeling-systems',
      dir: ghFixtureDir,
      isFixture: true,
      lastPulledAt: '2026-12-23',
    });
    expect(res.receipt.sourceId).toBe('github');
    expect(res.receipt.arenaId).toBe('arena:modeling-systems');
    const openlcaMatch = res.receipt.mapped.find((m: { localId: string }) => m.localId === 'mod:openlca');
    expect(openlcaMatch?.matchMethod).toBe('external_ref_id');
    expect(res.receipt.autoProvenance.length).toBeGreaterThan(0);
    expect(validateReceiptWithCue(res.receipt).ok).toBe(true);
  });

  it('fails loudly when GitHub API returns HTTP 403 rate limit exceeded', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'haha-gh-rl-'));
    try {
      const mockFetch = async () => ({
        ok: false,
        status: 403,
        statusText: 'rate limit exceeded',
        headers: new Headers({ 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1800000000' }),
        json: async () => ({ message: 'API rate limit exceeded' }),
      });
      await expect(
        fetchGithubSnapshot(
          tmpDir,
          { tools: { 'mod:openlca': { id: 'mod:openlca', repositoryUrl: 'https://github.com/GreenDelta/olca-app' } } },
          { fetchFn: mockFetch as unknown as typeof globalThis.fetch }
        )
      ).rejects.toThrow(/rate limit/i);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
