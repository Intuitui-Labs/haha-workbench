import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { runCli } from '../src/cli/index.js';
import { queryModelingSystems, type ModelingSystemsArena } from '../src/core/atlas.js';
import { runPipeline } from '../scripts/pipeline/run.mjs';
import { validateReceiptWithCue } from '../scripts/pipeline/check-hygiene.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const ONTOLOGY_DIR = path.join(REPO_ROOT, 'ontology');

function findCue(): string {
  const candidates = ['cue', path.join(os.homedir(), '.local', 'bin', 'cue')];
  for (const bin of candidates) {
    try {
      execFileSync(bin, ['version'], { stdio: 'ignore' });
      return bin;
    } catch {
      // try next
    }
  }
  throw new Error('CUE binary not found on PATH or ~/.local/bin/cue.');
}

function vetNegativeModelingCue(snippet: string): { ok: boolean; error: string } {
  const cueBin = findCue();
  const srcDir = path.join(ONTOLOGY_DIR, 'arenas', 'modeling-systems');
  const tmpDir = fs.mkdtempSync(path.join(ONTOLOGY_DIR, '.tmp-neg-modeling-'));
  try {
    for (const file of fs.readdirSync(srcDir)) {
      if (file.endsWith('.cue')) {
        fs.copyFileSync(path.join(srcDir, file), path.join(tmpDir, file));
      }
    }
    fs.writeFileSync(path.join(tmpDir, 'bad.cue'), `package modelingsystems\n\n${snippet}\n`, 'utf8');
    execFileSync(cueBin, ['vet', '-c', `./${path.basename(tmpDir)}`], { cwd: ONTOLOGY_DIR, stdio: 'pipe' });
    return { ok: true, error: '' };
  } catch (err: unknown) {
    const stderr = (err as { stderr?: Buffer }).stderr?.toString() ?? String(err);
    return { ok: false, error: stderr };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

describe('Arena #2: modeling-systems & cross-arena generalization', () => {
  const cueBin = findCue();
  const modeling = JSON.parse(
    fs.readFileSync(path.join(REPO_ROOT, 'src/web/generated/modelingSystems.json'), 'utf8')
  ) as ModelingSystemsArena;
  const verification = JSON.parse(
    fs.readFileSync(path.join(REPO_ROOT, 'src/web/generated/verificationTools.json'), 'utf8')
  ) as { tools: Record<string, { id: string }> };
  const catalog = JSON.parse(
    execFileSync(cueBin, ['export', './atlas.cue', '-e', 'catalog'], { cwd: ONTOLOGY_DIR, encoding: 'utf8' })
  ) as {
    domains: Record<string, { id: string }>;
    lenses: Record<string, { id: string }>;
    terminologyDisambiguations: Record<string, { canonicalTerm: string }>;
  };
  const sources = JSON.parse(
    execFileSync(cueBin, ['export', './sources', '-e', 'metaregistry.sources'], { cwd: ONTOLOGY_DIR, encoding: 'utf8' })
  ) as Record<string, { id: string }>;

  it('passes cue vet -c across the entire ontology tree', () => {
    expect(() => execFileSync(cueBin, ['vet', '-c', './...'], { cwd: ONTOLOGY_DIR, stdio: 'pipe' })).not.toThrow();
  });

  it('keeps entry IDs disjoint across Arena #1, Arena #2, and atlas.cue', () => {
    const modIds = Object.keys(modeling.tools);
    const vtIds = new Set(Object.keys(verification.tools));
    const atlasIds = new Set([...Object.keys(catalog.domains), ...Object.keys(catalog.lenses)]);

    expect(modIds.length).toBeGreaterThanOrEqual(28);
    for (const id of modIds) {
      expect(vtIds.has(id), `collision with Arena #1: ${id}`).toBe(false);
      expect(atlasIds.has(id), `collision with atlas.cue: ${id}`).toBe(false);
    }
    expect(catalog.lenses['lens:modeling-simulation']).toBeDefined();
    expect(catalog.terminologyDisambiguations['term:arena-vs-domain']).toBeDefined();
  });

  it('validates every appliesLenses[], servesDomains[], externalRefs[].catalog, and cross-arena bridge edge', () => {
    for (const entry of Object.values(modeling.tools)) {
      expect(entry.appliesLenses.length).toBeGreaterThan(0);
      for (const lens of entry.appliesLenses) {
        expect(catalog.lenses[lens], `${entry.id} unknown lens ${lens}`).toBeDefined();
      }
      expect(entry.servesDomains.length).toBeGreaterThan(0);
      for (const dom of entry.servesDomains) {
        expect(catalog.domains[dom], `${entry.id} unknown domain ${dom}`).toBeDefined();
      }
      for (const ref of entry.externalRefs ?? []) {
        expect(sources[ref.catalog], `${entry.id} unknown source catalog ${ref.catalog}`).toBeDefined();
      }
    }

    for (const edge of modeling.edges) {
      expect(modeling.tools[edge.from], `edge from missing: ${edge.from}`).toBeDefined();
      if (edge.to.startsWith('tool:')) {
        expect(verification.tools[edge.to], `cross-arena edge target missing: ${edge.to}`).toBeDefined();
      } else {
        expect(modeling.tools[edge.to], `intra-arena edge target missing: ${edge.to}`).toBeDefined();
      }
    }
  });

  it('compiles accurate reverseIndex views (byDomain, byLens) without duplicating entries', () => {
    const waste = modeling.reverseIndex?.byDomain['dom:waste-mfa'] ?? [];
    for (const id of ['mod:stan', 'mod:openlca', 'mod:brightway25', 'mod:bw2calc', 'mod:pysd', 'mod:pm4py']) {
      expect(waste).toContain(id);
    }

    const simLens = modeling.reverseIndex?.byLens['lens:modeling-simulation'] ?? [];
    const familiesCovered = new Set(simLens.map((id) => modeling.tools[id]?.d2Family));
    expect(familiesCovered).toEqual(new Set(['D2.1', 'D2.2', 'D2.3', 'D2.4', 'D2.5', 'D2.6']));

    const viaQuery = queryModelingSystems(modeling, { forDomain: 'dom:waste-mfa', modelingPurpose: 'analytical' });
    expect(viaQuery.tools.some((t) => t.id === 'mod:stan')).toBe(true);
    expect(viaQuery.tools.every((t) => t.modelingPurpose === 'analytical' && t.servesDomains.includes('dom:waste-mfa'))).toBe(true);
  });

  it('G5 negative proof: rejects missing servesDomains', () => {
    const res = vetNegativeModelingCue(`badNoDom: #ModelingEntry & {
      id: "mod:neg-nodom", name: "NoDom", summary: "x"
      d1Arena: "arena:modeling-systems", d2Family: "D2.1", d3Paradigms: ["p:des"], depth: "D4"
      modelingPurpose: "predictive", formalismKind: "discrete_event"
      appliesLenses: ["lens:modeling-simulation"], servesDomains: []
      pool: "core", maturity: "active", spdxLicense: "MIT", surfaces: ["library"], runtimes: ["python"]
      recordedAt: "2026-12-23", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
    }`);
    expect(res.ok).toBe(false);
    expect(res.error).toContain('servesDomains');
  });

  it('G5 negative proof: rejects missing appliesLenses', () => {
    const res = vetNegativeModelingCue(`badNoLens: #ModelingEntry & {
      id: "mod:neg-nolens", name: "NoLens", summary: "x"
      d1Arena: "arena:modeling-systems", d2Family: "D2.1", d3Paradigms: ["p:des"], depth: "D4"
      modelingPurpose: "predictive", formalismKind: "discrete_event"
      appliesLenses: [], servesDomains: ["dom:waste-mfa"]
      pool: "core", maturity: "active", spdxLicense: "MIT", surfaces: ["library"], runtimes: ["python"]
      recordedAt: "2026-12-23", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
    }`);
    expect(res.ok).toBe(false);
    expect(res.error).toContain('appliesLenses');
  });

  it('G5 negative proof: rejects invalid modelingPurpose', () => {
    const res = vetNegativeModelingCue(`badPurpose: #ModelingEntry & {
      id: "mod:neg-purpose", name: "BadPurpose", summary: "x"
      d1Arena: "arena:modeling-systems", d2Family: "D2.1", d3Paradigms: ["p:des"], depth: "D4"
      modelingPurpose: "magical", formalismKind: "discrete_event"
      appliesLenses: ["lens:modeling-simulation"], servesDomains: ["dom:waste-mfa"]
      pool: "core", maturity: "active", spdxLicense: "MIT", surfaces: ["library"], runtimes: ["python"]
      recordedAt: "2026-12-23", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
    }`);
    expect(res.ok).toBe(false);
    expect(res.error).toContain('modelingPurpose');
  });

  it('G5 negative proof: rejects core non-spec-only entry missing spdxLicense', () => {
    const res = vetNegativeModelingCue(`badLic: #ModelingEntry & {
      id: "mod:neg-lic", name: "NoSpdx", summary: "x"
      d1Arena: "arena:modeling-systems", d2Family: "D2.1", d3Paradigms: ["p:des"], depth: "D4"
      modelingPurpose: "predictive", formalismKind: "discrete_event"
      appliesLenses: ["lens:modeling-simulation"], servesDomains: ["dom:waste-mfa"]
      pool: "core", maturity: "active", surfaces: ["library"], runtimes: ["python"]
      recordedAt: "2026-12-23", evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
    }`);
    expect(res.ok).toBe(false);
    expect(res.error).toContain('spdxLicense');
  });

  it('runs the offline pipeline targeting arena: modeling-systems without clobbering Arena #1 receipts', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'haha-mod-pipe-'));
    try {
      const res = await runPipeline({
        source: 'pypi',
        arena: 'modeling-systems',
        dir: path.join(REPO_ROOT, 'tests', 'fixtures', 'pypi-modeling-sample'),
        isFixture: true,
        outDir: tmpDir,
        lastPulledAt: '2026-12-23',
      });
      expect(res.receipt.arenaId).toBe('arena:modeling-systems');
      expect(res.receipt.mapped.length).toBe(1);
      expect(res.receipt.mapped[0]?.localId).toBe('mod:simpy');
      expect(path.basename(String(res.receiptPath))).toBe('modeling-systems.pypi.receipt.json');
      expect(validateReceiptWithCue(res.receipt).ok).toBe(true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('serves CLI queries for --arena modeling-systems (--for-domain and --format yamlld)', async () => {
    const logs: string[] = [];
    const spyLog = vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
      logs.push(args.join(' '));
    });
    const writes: string[] = [];
    const spyWrite = vi.spyOn(process.stdout, 'write').mockImplementation(((chunk: string | Uint8Array) => {
      writes.push(String(chunk));
      return true;
    }) as typeof process.stdout.write);

    try {
      expect(await runCli(['atlas', '--arena', 'modeling-systems', '--for-domain', 'dom:waste-mfa'])).toBe(0);
      const parsed = JSON.parse(logs.join('\n')) as { arena: string; tools: Array<{ id: string }> };
      expect(parsed.arena).toBe('arena:modeling-systems');
      expect(parsed.tools.some((t) => t.id === 'mod:stan')).toBe(true);

      expect(await runCli(['atlas', '--arena', 'modeling-systems', '--format', 'yamlld'])).toBe(0);
      const yamlText = writes.join('');
      expect(yamlText).toContain('"@context"');
      expect(yamlText).toContain('mod:openlca');
    } finally {
      spyLog.mockRestore();
      spyWrite.mockRestore();
    }
  });
});
