import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkAdoptionParity, extractUvPackages } from '../scripts/check-adoption-parity.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');

function walkFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'dist-web' || entry.name === 'generated') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else if (/\.(ts|tsx|mjs|js|py|ttl)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe('Semantic Code <-> Ontology Adoption Parity (W2)', () => {
  it('passes on the real repo with zero missing or stale adoption entries', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
    const vt = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'src/web/generated/verificationTools.json'), 'utf8'));
    const ms = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'src/web/generated/modelingSystems.json'), 'utf8'));
    const files = [
      ...walkFiles(path.join(REPO_ROOT, 'src')),
      ...walkFiles(path.join(REPO_ROOT, 'scripts')),
      ...walkFiles(path.join(REPO_ROOT, 'ontology', 'shapes')),
      ...walkFiles(path.join(REPO_ROOT, 'tests')),
    ].filter((f) => !f.endsWith('check-adoption-parity.mjs') && !f.endsWith('adoption.parity.test.ts'));

    const scannedTexts = files.map((file) => ({ file, text: fs.readFileSync(file, 'utf8') }));
    const report = checkAdoptionParity({ pkg, toolsMap: vt.tools, modelingToolsMap: ms.tools, scannedTexts });
    expect(report.ok, JSON.stringify(report.errors, null, 2)).toBe(true);
    expect(report.checkedCount).toBeGreaterThanOrEqual(8);
  });

  it('extracts uv --with packages from both shell commands and spawnSync arrays', () => {
    expect(extractUvPackages('uv run --with pyshacl --with rdflib python3 x.py')).toEqual(['pyshacl', 'rdflib']);
    expect(extractUvPackages("spawnSync(uvBin, ['run', '--with', 'z3-solver', 'python3'])")).toEqual(['z3-solver']);
  });

  it('negative proof: fails loudly on unregistered uv tool, stale defer status, and warns on adopted unverified_seed', () => {
    const report = checkAdoptionParity({
      pkg: { dependencies: { zod: '4.6.7' }, devDependencies: {} },
      toolsMap: {
        'tool:zod': { repoAdoption: 'defer', evidenceKind: 'primary_source_read', rationaleStatus: 'verified' },
        'tool:demo-new': { repoAdoption: 'adopted', evidenceKind: 'unverified_seed', rationaleStatus: 'unverified_seed' },
      },
      scannedTexts: [{ file: 'x.ts', text: "spawnSync(uvBin, ['run', '--with', 'mystery-validator'])" }],
    });
    expect(report.ok).toBe(false);
    expect(report.errors.some((e: { kind: string }) => e.kind === 'stale_adoption_status')).toBe(true);
    expect(report.errors.some((e: { kind: string }) => e.kind === 'missing_uv_entry')).toBe(true);
    expect(report.warnings.some((w: { kind: string; toolId: string }) => w.kind === 'adopted_unverified_seed' && w.toolId === 'tool:demo-new')).toBe(true);
  });
});
