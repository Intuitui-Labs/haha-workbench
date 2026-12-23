import fs from 'node:fs';
import path from 'node:path';

export const NPM_REGISTRY_BASE = 'https://registry.npmjs.org';

/**
 * Known npm packument top-level keys (https://github.com/npm/registry/blob/main/docs/responses/package-metadata.md).
 * Any unexpected top-level key is tracked in `unmappedKeys`.
 */
export const KNOWN_NPM_KEYS = new Set([
  '_id',
  '_rev',
  'name',
  'description',
  'dist-tags',
  'versions',
  'time',
  'maintainers',
  'author',
  'contributors',
  'repository',
  'keywords',
  'bugs',
  'license',
  'licenses',
  'homepage',
  'readme',
  'readmeFilename',
  'users',
  'deprecated',
]);

export function isNpmJsonFile(relPath) {
  const base = path.basename(relPath);
  if (base.startsWith('.')) return false;
  return base.toLowerCase().endsWith('.json');
}

function normalizeHttpRepoUrl(raw) {
  if (!raw) return undefined;
  const rawStr = typeof raw === 'string' ? raw : typeof raw === 'object' ? raw.url : undefined;
  if (typeof rawStr !== 'string') return undefined;
  let cleaned = rawStr.trim();
  if (!cleaned) return undefined;

  if (cleaned.startsWith('git+ssh://git@')) {
    cleaned = `https://${cleaned.slice('git+ssh://git@'.length)}`;
  } else if (cleaned.startsWith('git+https://')) {
    cleaned = cleaned.slice('git+'.length);
  } else if (cleaned.startsWith('git+http://')) {
    cleaned = `https://${cleaned.slice('git+http://'.length)}`;
  } else if (cleaned.startsWith('git://')) {
    cleaned = `https://${cleaned.slice('git://'.length)}`;
  } else if (cleaned.startsWith('ssh://git@')) {
    cleaned = `https://${cleaned.slice('ssh://git@'.length)}`;
  } else if (cleaned.startsWith('github:')) {
    cleaned = `https://github.com/${cleaned.slice('github:'.length)}`;
  }

  cleaned = cleaned.replace(/\.git$/, '');
  return /^https?:\/\/.+/.test(cleaned) ? cleaned : undefined;
}

function extractLicense(doc) {
  if (typeof doc.license === 'string' && doc.license.trim()) {
    return doc.license.trim();
  }
  if (doc.license && typeof doc.license === 'object' && typeof doc.license.type === 'string') {
    return doc.license.type.trim() || 'NOASSERTION';
  }
  if (Array.isArray(doc.licenses) && doc.licenses[0]?.type) {
    return String(doc.licenses[0].type).trim() || 'NOASSERTION';
  }
  return 'NOASSERTION';
}

function asHttpUrl(val) {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return /^https?:\/\/.+/.test(trimmed) ? trimmed : undefined;
}

/**
 * Loads and losslessly crosswalks npm packument JSON files from a directory.
 * Never infers d2Family, d3Paradigms, maturity, pool, or nonClaims.
 */
export function loadNpmDir(dataDir) {
  const root = path.resolve(dataDir);
  const files = fs
    .readdirSync(root)
    .filter((f) => isNpmJsonFile(f) && fs.statSync(path.join(root, f)).isFile())
    .sort();

  const records = [];
  const unmappedKeySet = new Set();

  for (const file of files) {
    const doc = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) continue;

    for (const key of Object.keys(doc)) {
      if (!KNOWN_NPM_KEYS.has(key)) {
        unmappedKeySet.add(key);
      }
    }

    const name = typeof doc.name === 'string' && doc.name.trim() ? doc.name.trim() : path.basename(file, '.json');
    const latestVersion = doc['dist-tags']?.latest ? String(doc['dist-tags'].latest).trim() : undefined;
    const rawTime = latestVersion && doc.time?.[latestVersion] ? String(doc.time[latestVersion]) : undefined;
    const releaseDate = rawTime && /^\d{4}-\d{2}-\d{2}/.test(rawTime) ? rawTime.slice(0, 10) : undefined;
    const repositoryUrl = normalizeHttpRepoUrl(doc.repository);
    const projectUrl = asHttpUrl(doc.homepage);
    const spdxLicense = extractLicense(doc);

    records.push({
      externalId: name,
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

function safePackageFileName(pkgName) {
  return `${pkgName.replace(/^@/, '').replace(/[\/\\:]/g, '__')}.json`;
}

/**
 * Fetches live packuments from registry.npmjs.org for all npm externalRefs declared in arenaData.
 * Only invoked when `--fetch` is explicitly passed.
 */
export async function fetchNpmSnapshot(destDir, arenaData) {
  const pkgSet = new Set();
  for (const tool of Object.values(arenaData.tools ?? {})) {
    for (const ref of tool.externalRefs ?? []) {
      if (ref.catalog === 'npm' && ref.externalId && ref.status !== 'excluded') {
        pkgSet.add(String(ref.externalId).trim());
      }
    }
  }
  const packages = [...pkgSet].sort();
  if (packages.length === 0) {
    throw new Error('No npm externalRefs found in arena data to fetch.');
  }

  const root = path.resolve(destDir);
  const dataDir = path.join(root, 'data');
  fs.rmSync(root, { recursive: true, force: true });
  fs.mkdirSync(dataDir, { recursive: true });

  let maxDate;
  for (const pkg of packages) {
    const url = `${NPM_REGISTRY_BASE}/${encodeURIComponent(pkg)}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      throw new Error(`npm registry lookup failed (${res.status} ${res.statusText}) for "${pkg}": ${url}`);
    }
    const doc = await res.json();
    const latest = doc['dist-tags']?.latest;
    const relTime = latest && doc.time?.[latest] ? String(doc.time[latest]) : undefined;
    if (relTime && /^\d{4}-\d{2}-\d{2}/.test(relTime)) {
      const dateStr = relTime.slice(0, 10);
      if (!maxDate || dateStr > maxDate) maxDate = dateStr;
    }
    fs.writeFileSync(path.join(dataDir, safePackageFileName(pkg)), `${JSON.stringify(doc)}\n`, 'utf8');
  }

  return {
    snapshotRef: `npm-registry:${maxDate ?? 'unknown'}:${packages.length}pkgs`,
    sourceModifiedAt: maxDate,
    dataDir,
  };
}
