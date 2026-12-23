import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ATLAS_DOMAINS,
  ATLAS_TERMINOLOGY_GUARDRAILS,
  getAtlasDomainsByKind,
  getAtlasEntryRationaleStatus,
} from '../src/core/atlas.js';
import type { TemporalRange } from '../src/core/envelope.js';
import { BUILTIN_WORKBENCH_PROFILES } from '../src/core/workbenches.js';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const ATLAS_CUE = path.join(REPO_ROOT, 'ontology', 'atlas.cue');

function findCueBinary(): string {
  const candidates = [
    'cue',
    path.join(os.homedir(), '.local', 'bin', 'cue'),
    path.join(os.homedir(), '.local', 'bin', 'cue.exe'),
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
    'CUE binary not found on PATH or ~/.local/bin/cue. Install CUE v0.18.1 (https://github.com/cue-lang/cue/releases) so ontology completeness verification cannot silently pass.'
  );
}

interface CueCatalog {
  schemaVersion: string;
  dimensions: Record<string, { kind: string }>;
  lenses: Record<string, { kind: string }>;
  domains: Record<string, { kind: string }>;
  contexts: Record<string, { kind: string }>;
  workbenches: Record<string, { kind: string; workbenchId: string; implementedBy?: string[] }>;
  entries: Record<string, { kind: string; status: string; implementedBy?: string[]; verifiedBy?: string[] }>;
  indexingSchema: Record<string, { depth: string }>;
  terminologyDisambiguations: Record<string, { canonicalTerm: string; forbiddenForms: string[] }>;
  repoInventory: {
    coreModules: string[];
    ports: string[];
    cartridges: string[];
    workbenchIds: string[];
    webViews: string[];
    webComponents: string[];
    adapters: string[];
    exportModules: string[];
    cliEntrypoints: string[];
    mcpEntrypoints: string[];
    arenas: string[];
    ontologyShapes: string[];
    scripts: string[];
    runtimeDeps: string[];
    devDeps: string[];
    forbiddenPhrases: string[];
  };
}

function listFiles(dir: string, predicate: (name: string) => boolean): string[] {
  return fs.readdirSync(dir).filter(predicate).sort();
}

function walkFiles(dir: string, base: string, predicate: (rel: string) => boolean): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, base, predicate));
    } else {
      const rel = path.relative(base, full).replace(/\\/g, '/');
      if (predicate(rel)) out.push(rel);
    }
  }
  return out.sort();
}

function diffSets(actual: string[], declared: string[]) {
  const actualSet = new Set(actual);
  const declaredSet = new Set(declared);
  return {
    unregisteredInOntology: actual.filter((x) => !declaredSet.has(x)),
    phantomInOntology: declared.filter((x) => !actualSet.has(x)),
  };
}

/** Exported helper so negative counterexample tests exercise the exact same gate. */
export function checkInventoryCompleteness(
  actual: Record<string, string[]>,
  declared: Record<string, string[]>
): string[] {
  const errors: string[] = [];
  for (const key of Object.keys(actual)) {
    const { unregisteredInOntology, phantomInOntology } = diffSets(actual[key] ?? [], declared[key] ?? []);
    if (unregisteredInOntology.length > 0) {
      errors.push(`[${key}] ontology is partial — unregistered implementations: ${unregisteredInOntology.join(', ')}`);
    }
    if (phantomInOntology.length > 0) {
      errors.push(`[${key}] stale ontology declarations not found on disk: ${phantomInOntology.join(', ')}`);
    }
  }
  return errors;
}

describe('Ontology Completeness & Terminology Drift Gate (ontology/atlas.cue)', () => {
  const cueBin = findCueBinary();
  execFileSync(cueBin, ['vet', '-c', ATLAS_CUE], { cwd: REPO_ROOT, stdio: 'pipe' });
  const catalog = JSON.parse(
    execFileSync(cueBin, ['export', ATLAS_CUE, '-e', 'catalog'], { cwd: REPO_ROOT, encoding: 'utf8' })
  ) as CueCatalog;

  it('keeps D1–D5 IndexingDepth strictly capped at <= 5 levels', () => {
    const keys = Object.keys(catalog.indexingSchema).sort();
    expect(keys).toEqual(['D1', 'D2', 'D3', 'D4', 'D5']);
  });

  it('keeps all 6 ontological kind maps strictly disjoint', () => {
    const maps: Array<[string, Record<string, { kind: string }>, string]> = [
      ['dimensions', catalog.dimensions, 'dimension'],
      ['lenses', catalog.lenses, 'lens'],
      ['domains', catalog.domains, 'domain'],
      ['contexts', catalog.contexts, 'research_context'],
      ['workbenches', catalog.workbenches, 'workbench'],
      ['entries', catalog.entries, 'entry'],
    ];
    const seenIds = new Set<string>();
    for (const [name, map, expectedKind] of maps) {
      for (const [id, item] of Object.entries(map)) {
        expect(item.kind, `${name}.${id} kind mismatch`).toBe(expectedKind);
        expect(seenIds.has(id), `duplicate ID across disjoint maps: ${id}`).toBe(false);
        seenIds.add(id);
      }
    }
  });

  it('M -> I: every implementedBy and verifiedBy path declared in atlas.cue exists on disk', () => {
    const missing: string[] = [];
    const checkPaths = (owner: string, paths?: string[]) => {
      for (const raw of paths ?? []) {
        // Strip prose annotations like "path/to/file.ts + other.ts" or "(optional)"
        for (const token of raw.split(/\s+\+\s+/)) {
          const clean = token.trim();
          if (!clean.includes('/') || clean.startsWith('http')) continue;
          const abs = path.join(REPO_ROOT, clean);
          if (!fs.existsSync(abs)) {
            missing.push(`${owner} -> ${clean}`);
          }
        }
      }
    };

    for (const [id, wb] of Object.entries(catalog.workbenches)) {
      checkPaths(id, wb.implementedBy);
    }
    for (const [id, ent] of Object.entries(catalog.entries)) {
      checkPaths(id, ent.implementedBy);
      checkPaths(id, ent.verifiedBy);
    }

    expect(missing, `Missing repo paths referenced by ontology/atlas.cue:\n${missing.join('\n')}`).toEqual([]);
  });

  it('I -> M: fails loudly if any core module, port, cartridge, workbench, view, component, adapter, export, cli, mcp, arena, shape, script, or package dep falls outside ontology/atlas.cue', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };

    const actual = {
      coreModules: listFiles(path.join(REPO_ROOT, 'src/core'), (f) => f.endsWith('.ts') && f !== 'index.ts').map((f) =>
        f.replace(/\.ts$/, '')
      ),
      ports: listFiles(path.join(REPO_ROOT, 'src/ports'), (f) => f.endsWith('.ts') && f !== 'index.ts').map((f) =>
        f.replace(/\.ts$/, '')
      ),
      cartridges: listFiles(path.join(REPO_ROOT, 'src/cartridges'), (f) =>
        fs.statSync(path.join(REPO_ROOT, 'src/cartridges', f)).isDirectory()
      ),
      workbenchIds: BUILTIN_WORKBENCH_PROFILES.map((w) => w.id),
      webViews: listFiles(path.join(REPO_ROOT, 'src/web'), (f) => f.endsWith('View.tsx')).map((f) =>
        f.replace(/\.tsx$/, '')
      ),
      webComponents: listFiles(path.join(REPO_ROOT, 'src/web/components'), (f) => f.endsWith('.tsx')).map((f) =>
        f.replace(/\.tsx$/, '')
      ),
      adapters: walkFiles(
        path.join(REPO_ROOT, 'src/adapters'),
        path.join(REPO_ROOT, 'src/adapters'),
        (f) => f.endsWith('.ts') && f !== 'index.ts' && !f.endsWith('/index.ts') && !f.endsWith('.d.ts')
      ).map((f) => f.replace(/\.ts$/, '')),
      exportModules: listFiles(path.join(REPO_ROOT, 'src/export'), (f) => f.endsWith('.ts')).map((f) =>
        f.replace(/\.ts$/, '')
      ),
      cliEntrypoints: listFiles(path.join(REPO_ROOT, 'src/cli'), (f) => f.endsWith('.ts')).map((f) =>
        f.replace(/\.ts$/, '')
      ),
      mcpEntrypoints: listFiles(path.join(REPO_ROOT, 'src/mcp'), (f) => f.endsWith('.ts')).map((f) =>
        f.replace(/\.ts$/, '')
      ),
      arenas: walkFiles(
        path.join(REPO_ROOT, 'ontology/arenas'),
        path.join(REPO_ROOT, 'ontology/arenas'),
        (f) => f.endsWith('.cue')
      ),
      ontologyShapes: walkFiles(
        path.join(REPO_ROOT, 'ontology/shapes'),
        path.join(REPO_ROOT, 'ontology/shapes'),
        (f) => f.endsWith('.ttl')
      ),
      scripts: walkFiles(
        path.join(REPO_ROOT, 'scripts'),
        path.join(REPO_ROOT, 'scripts'),
        (f) => f.endsWith('.mjs') || f.endsWith('.py')
      ),
      runtimeDeps: Object.keys(pkg.dependencies ?? {}).sort(),
      devDeps: Object.keys(pkg.devDependencies ?? {}).sort(),
    };

    const errors = checkInventoryCompleteness(actual, catalog.repoInventory);
    expect(errors, errors.join('\n')).toEqual([]);
  });

  it('negative proof: rejects an unregistered implementation or phantom ontology entry', () => {
    const errors = checkInventoryCompleteness(
      { coreModules: ['atlas', 'unregisteredRogueModule'] },
      { coreModules: ['atlas', 'ghostDeletedModule'] }
    );
    expect(errors).toHaveLength(2);
    expect(errors[0]).toContain('unregisteredRogueModule');
    expect(errors[1]).toContain('ghostDeletedModule');
  });

  it('blocks forbidden stale phrases in canonical code and top-level docs', () => {
    const targets = ['src/core/workbenches.ts', 'src/core/atlas.ts', 'docs/INTENT.md', 'README.md'];
    const hits: string[] = [];
    for (const rel of targets) {
      const content = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
      for (const phrase of catalog.repoInventory.forbiddenPhrases) {
        if (content.includes(phrase)) {
          hits.push(`${rel} contains forbidden phrase "${phrase}"`);
        }
      }
    }
    expect(hits, hits.join('\n')).toEqual([]);
  });

  it('Layer I <-> M: enforces TemporalRange parity with #TemporalFrame in atlas.cue', () => {
    const sample: Required<TemporalRange> = {
      validFrom: '2026-01-01',
      validTo: '2026-12-31',
      recordedAt: '2026-12-22T00:00:00Z',
      simTime: 0,
      delay: 1,
      timeScale: 'tick',
      serialOrder: 1,
    };
    const cueSrc = fs.readFileSync(ATLAS_CUE, 'utf8');
    const blockMatch = cueSrc.match(/#TemporalFrame:\s*\{([\s\S]*?)\}/);
    expect(blockMatch, '#TemporalFrame missing from ontology/atlas.cue').not.toBeNull();
    const cueFields = [...blockMatch![1]!.matchAll(/^\s*([a-zA-Z0-9_]+)\??:/gm)].map((m) => m[1]!).sort();
    expect(Object.keys(sample).sort()).toEqual(cueFields);
  });

  it('Layer I <-> M: prevents flattening dimensions/lenses into application domains', () => {
    const byKind = getAtlasDomainsByKind();
    const flatCount = Object.values(byKind).reduce((acc, list) => acc + list.length, 0);
    expect(flatCount).toBe(ATLAS_DOMAINS.length);

    expect(byKind.default.map((d) => d.id)).toEqual(['general']);
    expect(byKind.dimension.map((d) => d.id)).toContain('geospatial-temporal');
    expect(byKind.lens.map((d) => d.id).sort()).toEqual([
      'design-a11y-publishing',
      'evaluation-decisions',
      'knowledge-ontology',
      'physics-dynamics',
      'systems-cybernetics',
    ]);
    expect(byKind.domain.map((d) => d.id).sort()).toEqual([
      'business-process',
      'education-learning',
      'software-sdlc',
      'sustainability-mfa',
    ]);

    // Honesty check: entries without explicit rationaleStatus must fall back to unverified_seed
    const unreviewed = ATLAS_DOMAINS[0]!.entries[0]!;
    expect(getAtlasEntryRationaleStatus({ ...unreviewed, rationaleStatus: undefined })).toBe('unverified_seed');
  });

  it('Layer I <-> M: keeps terminology guardrails complete across all disambiguated tokens', () => {
    const tokens = ATLAS_TERMINOLOGY_GUARDRAILS.map((g) => g.token);
    expect(tokens).toEqual(['D1–D5', 'V0–V4+', 'L0–L3', 'E0–E3', 'M / I', 'IDP']);
  });
});
