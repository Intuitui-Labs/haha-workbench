import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const DEFAULT_ARENA_JSON = path.join(REPO_ROOT, 'src/web/generated/verificationTools.json');

function getFlag(args, name) {
  const idx = args.indexOf(name);
  return idx === -1 ? undefined : args[idx + 1];
}

export function reconcileFmToolsDir(fmToolsDir, arenaData) {
  const files = fs
    .readdirSync(fmToolsDir)
    .filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'))
    .sort();

  const mapped = [];
  const excluded = [];
  const unmappedToImport = [];

  const refsByExternalId = new Map();
  for (const tool of Object.values(arenaData.tools)) {
    for (const ref of tool.externalRefs ?? []) {
      if (ref.catalog === 'fm-tools') {
        refsByExternalId.set(ref.externalId.toLowerCase(), { toolId: tool.id, status: ref.status, reason: ref.reason });
      }
    }
  }

  for (const file of files) {
    const raw = fs.readFileSync(path.join(fmToolsDir, file), 'utf8');
    const doc = parseYaml(raw);
    const id = String(doc?.id ?? path.basename(file, path.extname(file))).trim();
    const key = id.toLowerCase();
    const match = refsByExternalId.get(key);

    if (match?.status === 'mapped' || match?.status === 'imported') {
      mapped.push({ externalId: id, localId: match.toolId, status: match.status });
    } else if (match?.status === 'excluded') {
      excluded.push({ externalId: id, localId: match.toolId, reason: match.reason ?? 'unspecified' });
    } else {
      unmappedToImport.push({
        externalId: id,
        name: doc?.name ?? id,
        spdxLicense: doc?.spdx_license_identifier ?? 'NOASSERTION',
        inputLanguages: doc?.input_languages ?? [],
      });
    }
  }

  return {
    catalog: 'fm-tools',
    snapshotDir: fmToolsDir,
    totalScanned: files.length,
    mappedCount: mapped.length,
    excludedCount: excluded.length,
    unmappedCount: unmappedToImport.length,
    coverageRatio: files.length === 0 ? 1 : Number(((mapped.length + excluded.length) / files.length).toFixed(4)),
    mapped,
    excluded,
    unmappedToImport,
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
