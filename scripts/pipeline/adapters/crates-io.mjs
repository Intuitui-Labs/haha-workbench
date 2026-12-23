import fs from 'node:fs';
import path from 'node:path';

export const CRATES_IO_API_BASE = 'https://crates.io/api/v1/crates';
const CRATES_USER_AGENT = 'haha-workbench-pipeline/0.1 (https://github.com/Intuitui-Labs/haha-workbench)';

/**
 * Known crates.io `/api/v1/crates/<id>` top-level keys.
 * Unexpected top-level keys are tracked explicitly in `unmappedKeys`.
 */
export const KNOWN_CRATES_KEYS = new Set([
  'crate',
  'versions',
  'keywords',
  'categories',
]);

export function isCratesJsonFile(relPath) {
  const base = path.basename(relPath);
  if (base.startsWith('.')) return false;
  return base.toLowerCase().endsWith('.json');
}

function asHttpUrl(val) {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return /^https?:\/\/.+/.test(trimmed) ? trimmed : undefined;
}

/**
 * Loads and losslessly crosswalks crates.io JSON API snapshots from a directory.
 * Prefers `max_stable_version` over prereleases.
 */
export function loadCratesDir(dataDir) {
  const root = path.resolve(dataDir);
  const files = fs
    .readdirSync(root)
    .filter((f) => isCratesJsonFile(f) && fs.statSync(path.join(root, f)).isFile())
    .sort();

  const records = [];
  const unmappedKeySet = new Set();

  for (const file of files) {
    const doc = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) continue;

    for (const key of Object.keys(doc)) {
      if (!KNOWN_CRATES_KEYS.has(key)) {
        unmappedKeySet.add(key);
      }
    }

    const cr = doc.crate ?? {};
    const id = typeof cr.id === 'string' && cr.id.trim() ? cr.id.trim() : path.basename(file, '.json');
    const name = typeof cr.name === 'string' && cr.name.trim() ? cr.name.trim() : id;
    const latestVersion =
      (typeof cr.max_stable_version === 'string' && cr.max_stable_version.trim()) ||
      (typeof cr.newest_version === 'string' && cr.newest_version.trim()) ||
      undefined;
    const versions = Array.isArray(doc.versions) ? doc.versions : [];
    const verEntry = latestVersion ? versions.find((v) => v?.num === latestVersion) : versions[0];
    const rawDate = verEntry?.created_at ?? cr.updated_at;
    const releaseDate = typeof rawDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : undefined;
    const spdxLicense =
      typeof verEntry?.license === 'string' && verEntry.license.trim() ? verEntry.license.trim() : 'NOASSERTION';
    const repositoryUrl = asHttpUrl(cr.repository);
    const projectUrl = asHttpUrl(cr.homepage);

    records.push({
      externalId: id,
      name,
      spdxLicense,
      inputLanguages: [],
      ...(latestVersion ? { latestVersion } : {}),
      ...(releaseDate ? { releaseDate } : {}),
      ...(repositoryUrl ? { repositoryUrl } : {}),
      ...(projectUrl ? { projectUrl } : {}),
    });
  }

  records.sort((a, b) => (a.externalId < b.externalId ? -1 : a.externalId > b.externalId ? 1 : 0));

  return {
    records,
    totalScanned: records.length,
    unmappedKeys: [...unmappedKeySet].sort(),
  };
}

/**
 * Fetches live crates.io metadata for all crates-io externalRefs declared in arenaData.
 * Only invoked when `--fetch` is explicitly passed.
 */
export async function fetchCratesSnapshot(destDir, arenaData) {
  const crateSet = new Set();
  for (const tool of Object.values(arenaData.tools ?? {})) {
    for (const ref of tool.externalRefs ?? []) {
      if (ref.catalog === 'crates-io' && ref.externalId && ref.status !== 'excluded') {
        crateSet.add(String(ref.externalId).trim());
      }
    }
  }
  const crates = [...crateSet].sort();
  if (crates.length === 0) {
    throw new Error('No crates-io externalRefs found in arena data to fetch.');
  }

  const root = path.resolve(destDir);
  const dataDir = path.join(root, 'data');
  fs.rmSync(root, { recursive: true, force: true });
  fs.mkdirSync(dataDir, { recursive: true });

  let maxDate;
  for (const crateId of crates) {
    const url = `${CRATES_IO_API_BASE}/${encodeURIComponent(crateId)}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': CRATES_USER_AGENT },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      throw new Error(`crates.io lookup failed (${res.status} ${res.statusText}) for "${crateId}": ${url}`);
    }
    const doc = await res.json();
    const latest = doc.crate?.max_stable_version || doc.crate?.newest_version;
    const verEntry = latest && Array.isArray(doc.versions) ? doc.versions.find((v) => v?.num === latest) : undefined;
    const rawDate = verEntry?.created_at ?? doc.crate?.updated_at;
    if (typeof rawDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
      const dateStr = rawDate.slice(0, 10);
      if (!maxDate || dateStr > maxDate) maxDate = dateStr;
    }
    fs.writeFileSync(path.join(dataDir, `${crateId.toLowerCase()}.json`), `${JSON.stringify(doc)}\n`, 'utf8');
  }

  return {
    snapshotRef: `crates-io:${maxDate ?? 'unknown'}:${crates.length}crates`,
    sourceModifiedAt: maxDate,
    dataDir,
  };
}
