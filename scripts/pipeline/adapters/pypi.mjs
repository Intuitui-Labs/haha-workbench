import fs from 'node:fs';
import path from 'node:path';

export const PYPI_API_BASE = 'https://pypi.org/pypi';

/**
 * Known PyPI JSON API top-level keys (https://warehouse.pypa.io/api-reference/json.html).
 * Unexpected top-level keys are tracked explicitly in `unmappedKeys`.
 */
export const KNOWN_PYPI_KEYS = new Set([
  'info',
  'last_serial',
  'ownership',
  'releases',
  'urls',
  'vulnerabilities',
]);

export function isPyPiJsonFile(relPath) {
  const base = path.basename(relPath);
  if (base.startsWith('.')) return false;
  return base.toLowerCase().endsWith('.json');
}

function asHttpUrl(val) {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return /^https?:\/\/.+/.test(trimmed) ? trimmed : undefined;
}

function extractProjectAndRepoUrls(info) {
  const urls = info?.project_urls && typeof info.project_urls === 'object' ? info.project_urls : {};
  const getCi = (candidates) => {
    for (const [k, v] of Object.entries(urls)) {
      if (candidates.includes(k.toLowerCase())) {
        const valid = asHttpUrl(v);
        if (valid) return valid;
      }
    }
    return undefined;
  };
  const projectUrl =
    asHttpUrl(info?.home_page) ??
    getCi(['homepage', 'home', 'documentation', 'docs', 'project']);
  const repositoryUrl = getCi(['repository', 'source', 'source code', 'github', 'code', 'gitlab']);
  return { projectUrl, repositoryUrl };
}

function extractLicense(info) {
  if (typeof info?.license_expression === 'string' && info.license_expression.trim()) {
    return info.license_expression.trim();
  }
  if (typeof info?.license === 'string' && info.license.trim()) {
    const firstLine = info.license.trim().split('\n')[0].trim();
    if (firstLine && firstLine.length <= 80) {
      return firstLine;
    }
  }
  return 'NOASSERTION';
}

function extractReleaseDate(doc, latestVersion) {
  const relList = latestVersion && Array.isArray(doc.releases?.[latestVersion]) ? doc.releases[latestVersion] : [];
  const raw = relList[0]?.upload_time_iso_8601 ?? relList[0]?.upload_time ?? doc.urls?.[0]?.upload_time_iso_8601;
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw)) {
    return raw.slice(0, 10);
  }
  return undefined;
}

/**
 * Loads and losslessly crosswalks PyPI package JSON snapshots from a directory.
 * Never infers d2Family, d3Paradigms, maturity, pool, or nonClaims.
 */
export function loadPyPiDir(dataDir) {
  const root = path.resolve(dataDir);
  const files = fs
    .readdirSync(root)
    .filter((f) => isPyPiJsonFile(f) && fs.statSync(path.join(root, f)).isFile())
    .sort();

  const records = [];
  const unmappedKeySet = new Set();

  for (const file of files) {
    const doc = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) continue;

    for (const key of Object.keys(doc)) {
      if (!KNOWN_PYPI_KEYS.has(key)) {
        unmappedKeySet.add(key);
      }
    }

    const info = doc.info ?? {};
    const name =
      typeof info.name === 'string' && info.name.trim() ? info.name.trim() : path.basename(file, '.json');
    const latestVersion =
      typeof info.version === 'string' && info.version.trim() ? info.version.trim() : undefined;
    const releaseDate = extractReleaseDate(doc, latestVersion);
    const spdxLicense = extractLicense(info);
    const { projectUrl, repositoryUrl } = extractProjectAndRepoUrls(info);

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

/**
 * Fetches live PyPI JSON metadata for all pypi externalRefs declared in arenaData.
 * Only invoked when `--fetch` is explicitly passed.
 */
export async function fetchPyPiSnapshot(destDir, arenaData) {
  const pkgSet = new Set();
  for (const tool of Object.values(arenaData.tools ?? {})) {
    for (const ref of tool.externalRefs ?? []) {
      if (ref.catalog === 'pypi' && ref.externalId && ref.status !== 'excluded') {
        pkgSet.add(String(ref.externalId).trim());
      }
    }
  }
  const packages = [...pkgSet].sort();
  if (packages.length === 0) {
    throw new Error('No pypi externalRefs found in arena data to fetch.');
  }

  const root = path.resolve(destDir);
  const dataDir = path.join(root, 'data');
  fs.rmSync(root, { recursive: true, force: true });
  fs.mkdirSync(dataDir, { recursive: true });

  let maxDate;
  for (const pkg of packages) {
    const url = `${PYPI_API_BASE}/${encodeURIComponent(pkg)}/json`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'haha-workbench-pipeline/0.1' },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      throw new Error(`PyPI lookup failed (${res.status} ${res.statusText}) for "${pkg}": ${url}`);
    }
    const doc = await res.json();
    const relDate = extractReleaseDate(doc, doc.info?.version);
    if (relDate && (!maxDate || relDate > maxDate)) {
      maxDate = relDate;
    }
    fs.writeFileSync(path.join(dataDir, `${pkg.toLowerCase()}.json`), `${JSON.stringify(doc)}\n`, 'utf8');
  }

  return {
    snapshotRef: `pypi:${maxDate ?? 'unknown'}:${packages.length}pkgs`,
    sourceModifiedAt: maxDate,
    dataDir,
  };
}
