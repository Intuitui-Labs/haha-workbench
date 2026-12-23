import fs from 'node:fs';
import path from 'node:path';
import { loadFmToolsDir } from './pipeline/adapters/fm-tools.mjs';
import { reconcileRecords } from './pipeline/contract.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const DEFAULT_ARENA_JSON = path.join(REPO_ROOT, 'src/web/generated/verificationTools.json');

function getFlag(args, name) {
  const idx = args.indexOf(name);
  return idx === -1 ? undefined : args[idx + 1];
}

/**
 * Thin backwards-compatible wrapper delegating to scripts/pipeline/adapters/fm-tools.mjs
 * and scripts/pipeline/contract.mjs.
 */
export function reconcileFmToolsDir(fmToolsDir, arenaData) {
  const { records, totalScanned } = loadFmToolsDir(fmToolsDir);
  const res = reconcileRecords(records, arenaData, 'fm-tools');

  return {
    catalog: 'fm-tools',
    snapshotDir: fmToolsDir,
    totalScanned,
    mappedCount: res.counts.mapped,
    excludedCount: res.counts.excluded,
    unmappedCount: res.counts.candidateNew,
    needsHumanReviewCount: res.counts.needsHumanReview,
    coverageRatio: totalScanned === 0 ? 1 : Number(((res.counts.mapped + res.counts.excluded) / totalScanned).toFixed(4)),
    mapped: res.mapped.map((m) => ({ externalId: m.externalId, localId: m.localId, status: 'mapped', matchMethod: m.matchMethod })),
    excluded: res.excluded,
    unmappedToImport: res.candidateNew.map((c) => ({
      externalId: c.externalId,
      name: c.name,
      spdxLicense: c.spdxLicense,
      inputLanguages: c.inputLanguages,
      ...(c.variantHint ? { variantHint: c.variantHint } : {}),
    })),
    needsHumanReview: res.needsHumanReview,
  };
}

if (process.argv[1]) {
  const { pathToFileURL } = await import('node:url');
  if (import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    const args = process.argv.slice(2);
    const dir = getFlag(args, '--dir');
    const arenaPath = getFlag(args, '--arena-json') ?? DEFAULT_ARENA_JSON;
    if (!dir) {
      console.error('Usage: node ./scripts/reconcile-fm-tools.mjs --dir <fm-tools-yaml-dir> [--arena-json <path>]');
      process.exit(1);
    }
    const arenaData = JSON.parse(fs.readFileSync(path.resolve(arenaPath), 'utf8'));
    const receipt = reconcileFmToolsDir(path.resolve(dir), arenaData);
    console.log(JSON.stringify(receipt, null, 2));
  }
}
