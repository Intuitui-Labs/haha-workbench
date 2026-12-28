import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { projectAtlasGraph, type AtlasGraphInput } from '../src/core/atlasGraph.js';
import { validateVisualSkin } from '../src/core/visualSkin.js';
import atlasJson from '../src/web/generated/atlas.json' with { type: 'json' };
import pipelineJson from '../src/web/generated/pipeline.json' with { type: 'json' };
import skinsJson from '../src/web/generated/skins.json' with { type: 'json' };
import workbenchJson from '../src/web/generated/workbench.json' with { type: 'json' };

const REPO_ROOT = join(import.meta.dirname, '..');

describe('Self-Ontology Bijection & Grounding Guards', () => {
  it('covers every repoInventory key in atlas.json with a workbench.json component', () => {
    const inv = (atlasJson as unknown as { repoInventory: Record<string, string[]> }).repoInventory;
    const comps = Object.values(
      (workbenchJson as unknown as { components: Record<string, { id: string; inventoryKey?: string; repoPath: string }> }).components
    );
    const keys = new Set(comps.map((c) => c.inventoryKey).filter(Boolean));
    const COMPONENT_GROUPS = new Set([
      'coreModules',
      'ports',
      'cartridges',
      'adapters',
      'webViews',
      'exportModules',
      'cliEntrypoints',
      'mcpEntrypoints',
    ]);
    const missing: string[] = [];
    for (const [group, items] of Object.entries(inv)) {
      if (!COMPONENT_GROUPS.has(group) || !Array.isArray(items)) continue;
      for (const item of items) {
        if (!keys.has(item)) missing.push(`${group}:${item}`);
      }
    }
    expect(missing).toEqual([]);
    for (const c of comps) {
      expect(existsSync(join(REPO_ROOT, c.repoPath)), `missing repoPath ${c.repoPath} for ${c.id}`).toBe(true);
    }
  });

  it('registers every scripts/pipeline/adapters/*.mjs file in pipeline.json with non-empty failureModes', () => {
    const diskAdapters = readdirSync(join(REPO_ROOT, 'scripts/pipeline/adapters'))
      .filter((f) => f.endsWith('.mjs'))
      .map((f) => `scripts/pipeline/adapters/${f}`)
      .sort();
    const adapters = Object.values(
      (pipelineJson as unknown as { adapters: Record<string, { id: string; scriptPath: string; failureModes?: string[] }> }).adapters
    );
    const registered = adapters.map((a) => a.scriptPath).sort();
    expect(registered).toEqual(diskAdapters);
    for (const a of adapters) {
      expect((a.failureModes ?? []).length, `adapter ${a.id} must declare failureModes`).toBeGreaterThan(0);
    }
  });

  it('matches every registered skin pack in skins.json to a valid disk VisualSkin JSON', () => {
    const packs = Object.values(
      (skinsJson as unknown as { packs: Record<string, { id: string; schemaVersion: string; filePath: string }> }).packs
    );
    expect(packs.length).toBeGreaterThanOrEqual(3);
    for (const p of packs) {
      const full = join(REPO_ROOT, p.filePath);
      expect(existsSync(full), `missing skin file ${p.filePath}`).toBe(true);
      const parsed = JSON.parse(readFileSync(full, 'utf8')) as { id: string; schemaVersion: string };
      const check = validateVisualSkin(parsed);
      expect(check.ok, `skin ${p.id} invalid: ${check.errors.join('; ')}`).toBe(true);
      expect(parsed.id).toBe(p.id);
      expect(parsed.schemaVersion).toBe(p.schemaVersion);
    }
  });

  it('projects workbench, pipeline, and skins scopes with zero dropped edges', () => {
    const input = {
      atlas: atlasJson,
      workbench: workbenchJson,
      pipeline: pipelineJson,
      skins: skinsJson,
    } as unknown as AtlasGraphInput;

    const wbDoc = projectAtlasGraph(input, 'workbench');
    const wbExpected = ((workbenchJson as unknown as { edges: unknown[] }).edges ?? []).length;
    expect(wbDoc.payload.edges.length).toBe(wbExpected);

    const pipeDoc = projectAtlasGraph(input, 'pipeline');
    const pipeExpected = ((pipelineJson as unknown as { edges: unknown[] }).edges ?? []).length;
    expect(pipeDoc.payload.edges.length).toBe(pipeExpected);

    const skinsDoc = projectAtlasGraph(input, 'skins');
    const skinsExpected = ((skinsJson as unknown as { edges: unknown[] }).edges ?? []).length;
    expect(skinsDoc.payload.edges.length).toBe(skinsExpected);
  });

  it('rejects a skin pack missing nonClaims via CUE schema (negative proof)', () => {
    const ontologyDir = join(REPO_ROOT, 'ontology');
    const skinsDir = join(ontologyDir, 'skins');
    const tmpDir = mkdtempSync(join(ontologyDir, '.tmp-neg-skins-'));
    try {
      for (const file of readdirSync(skinsDir)) {
        if (file.endsWith('.cue')) {
          copyFileSync(join(skinsDir, file), join(tmpDir, file));
        }
      }
      writeFileSync(
        join(tmpDir, 'neg_proof_missing_nonclaims.cue'),
        `package skins
registry: packs: "bad-skin": {
  id: "bad-skin"
  schemaVersion: "0.2"
  name: "Bad Skin"
  filePath: "examples/bad.json"
  layoutMode: "flow-lr"
  targetDomains: ["dom:general"]
  channelsUsed: ["colour"]
  iconProvenance: "hand_authored"
  license: "MIT"
  rationaleStatus: "unverified_seed"
}
`,
        'utf8'
      );
      expect(() =>
        execFileSync('cue', ['vet', '-c', `./${basename(tmpDir)}`], {
          cwd: ontologyDir,
          stdio: 'pipe',
        })
      ).toThrow();
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
