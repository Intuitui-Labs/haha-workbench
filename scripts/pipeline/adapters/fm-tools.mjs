import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';

export const FM_TOOLS_GITLAB_PROJECT = 'sosy-lab%2Fbenchmarking%2Ffm-tools';
export const FM_TOOLS_API_BASE = `https://gitlab.com/api/v4/projects/${FM_TOOLS_GITLAB_PROJECT}`;

/**
 * Known FM-Tools YAML top-level keys per https://fm-tools.sosy-lab.org/schema.html
 * Any key outside this set is tracked explicitly in `unmappedKeys` (zero silent drops).
 */
export const KNOWN_FM_TOOLS_KEYS = new Set([
  'id',
  'name',
  'description',
  'project_url',
  'repository_url',
  'spdx_license_identifier',
  'input_languages',
  'versions',
  'competition_participations',
  'techniques',
  'frameworks_solvers',
  'maintainers',
  'fmtools_format_version',
  'fmtools_entry_maintainers',
  'benchexec_toolinfo_module',
  'benchexec_toolinfo_options',
  'required_ubuntu_packages',
  'used_actors',
  'supplementary',
  'licenses',
  'literature',
  'categories',
  'covering_literature',
  'former_names',
  'notes',
]);

/**
 * Deterministic prefix hints for academic/competition forks (informational only — never auto-merges).
 */
const KNOWN_VARIANT_PREFIXES = [
  ['cpa', 'cpachecker'],
  ['cpachecker', 'cpachecker'],
  ['esbmc', 'esbmc'],
  ['kissat', 'kissat'],
  ['cadical', 'cadical'],
  ['cbmc', 'cbmc'],
  ['symbiotic', 'symbiotic'],
  ['goblint', 'goblint'],
  ['klee', 'klee'],
  ['uautomizer', 'uautomizer'],
  ['utaipan', 'utaipan'],
  ['ukojak', 'ukojak'],
  ['fusebmc', 'fusebmc'],
  ['dartagnan', 'dartagnan'],
  ['divine', 'divine'],
  ['verifuzz', 'verifuzz'],
  ['pesco', 'pesco'],
  ['cryptominisat', 'cryptominisat'],
  ['glucose', 'glucose'],
  ['minisat', 'minisat'],
  ['bitwuzla', 'bitwuzla'],
  ['cvc5', 'cvc5'],
];

export function detectVariantHint(externalId, allIdsLower = new Set()) {
  const lower = String(externalId).toLowerCase();
  const sepIdx = lower.search(/[-_]/);
  if (sepIdx <= 0) return undefined;

  const prefix = lower.slice(0, sepIdx);
  for (const [matchPrefix, baseId] of KNOWN_VARIANT_PREFIXES) {
    if (prefix === matchPrefix && lower !== baseId) {
      return baseId;
    }
  }

  if (prefix !== lower && allIdsLower.has(prefix)) {
    return prefix;
  }

  return undefined;
}

function asNonEmptyString(val) {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return trimmed ? trimmed : undefined;
}

function extractLatestVersionAndDoi(versions) {
  if (!Array.isArray(versions) || versions.length === 0) {
    return {};
  }
  const first = versions[0];
  if (!first || typeof first !== 'object') {
    return {};
  }
  const latestVersion = first.version !== undefined ? asNonEmptyString(String(first.version)) : undefined;
  const doi = asNonEmptyString(first.doi);
  return {
    ...(latestVersion ? { latestVersion } : {}),
    ...(doi ? { doi } : {}),
  };
}

function extractCompetitionParticipations(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const seen = new Set();
  for (const item of raw) {
    if (item && typeof item === 'object' && item.competition) {
      seen.add(String(item.competition).trim());
    } else if (typeof item === 'string' && item.trim()) {
      seen.add(item.trim());
    }
  }
  return seen.size > 0 ? [...seen].sort() : undefined;
}

export function isFmToolsYamlFile(relPath) {
  const base = path.basename(relPath).toLowerCase();
  if (base.startsWith('.')) return false;
  if (base === 'schema.yml' || base === 'schema.yaml') return false;
  return base.endsWith('.yml') || base.endsWith('.yaml');
}

/**
 * Loads and losslessly crosswalks all FM-Tools YAML files in a directory.
 * Never infers d2Family, d3Paradigms, maturity, pool, or nonClaims.
 */
export function loadFmToolsDir(dataDir) {
  const root = path.resolve(dataDir);
  const files = fs
    .readdirSync(root)
    .filter((f) => isFmToolsYamlFile(f) && fs.statSync(path.join(root, f)).isFile())
    .sort();

  const docs = [];
  const unmappedKeySet = new Set();
  const allIdsLower = new Set();

  for (const file of files) {
    const raw = fs.readFileSync(path.join(root, file), 'utf8');
    const doc = parseYaml(raw);
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
      continue;
    }

    for (const key of Object.keys(doc)) {
      if (!KNOWN_FM_TOOLS_KEYS.has(key)) {
        unmappedKeySet.add(key);
      }
    }

    const id = asNonEmptyString(String(doc.id ?? path.basename(file, path.extname(file)))) ?? path.basename(file, path.extname(file));
    allIdsLower.add(id.toLowerCase());
    docs.push({ file, id, doc });
  }

  const records = docs.map(({ id, doc }) => {
    const name = asNonEmptyString(doc.name) ?? id;
    const spdxLicense = asNonEmptyString(doc.spdx_license_identifier) ?? 'NOASSERTION';
    const repositoryUrl = asNonEmptyString(doc.repository_url);
    const projectUrl = asNonEmptyString(doc.project_url);
    const inputLanguages = Array.isArray(doc.input_languages)
      ? [...new Set(doc.input_languages.map((l) => String(l).trim()).filter(Boolean))].sort()
      : [];
    const { latestVersion, doi } = extractLatestVersionAndDoi(doc.versions);
    const competitionParticipations = extractCompetitionParticipations(doc.competition_participations);
    const variantHint = detectVariantHint(id, allIdsLower);

    return {
      externalId: id,
      name,
      spdxLicense,
      inputLanguages,
      ...(repositoryUrl ? { repositoryUrl } : {}),
      ...(projectUrl ? { projectUrl } : {}),
      ...(latestVersion ? { latestVersion } : {}),
      ...(doi ? { doi } : {}),
      ...(competitionParticipations ? { competitionParticipations } : {}),
      ...(variantHint ? { variantHint } : {}),
    };
  });

  records.sort((a, b) => (a.externalId < b.externalId ? -1 : a.externalId > b.externalId ? 1 : 0));

  return {
    records,
    totalScanned: docs.length,
    unmappedKeys: [...unmappedKeySet].sort(),
  };
}

/**
 * Fetches an immutable pinned snapshot of `sosy-lab/benchmarking/fm-tools` `data/` via GitLab API.
 * Only invoked when the user explicitly passes `--fetch`.
 */
export async function fetchFmToolsSnapshot(destDir, ref = 'main') {
  const commitUrl = `${FM_TOOLS_API_BASE}/repository/commits/${encodeURIComponent(ref)}`;
  const commitRes = await fetch(commitUrl, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!commitRes.ok) {
    throw new Error(`GitLab commit lookup failed (${commitRes.status} ${commitRes.statusText}): ${commitUrl}`);
  }
  const commit = await commitRes.json();
  const sha = String(commit.id ?? '');
  if (!/^[a-f0-9]{40}$/i.test(sha)) {
    throw new Error(`Unexpected commit SHA from GitLab API: ${sha}`);
  }
  const sourceModifiedAt =
    typeof commit.committed_date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(commit.committed_date)
      ? commit.committed_date.slice(0, 10)
      : undefined;

  const archiveUrl = `https://gitlab.com/sosy-lab/benchmarking/fm-tools/-/archive/${encodeURIComponent(sha)}/fm-tools-${encodeURIComponent(sha)}.tar.gz?path=data`;
  const archiveRes = await fetch(archiveUrl, {
    headers: { Accept: 'application/octet-stream, */*' },
    signal: AbortSignal.timeout(60_000),
  });
  if (!archiveRes.ok) {
    throw new Error(`GitLab archive download failed (${archiveRes.status} ${archiveRes.statusText}): ${archiveUrl}`);
  }

  const root = path.resolve(destDir);
  fs.rmSync(root, { recursive: true, force: true });
  fs.mkdirSync(root, { recursive: true });

  const tarPath = path.join(root, 'snapshot.tar.gz');
  const extractDir = path.join(root, 'extracted');
  fs.mkdirSync(extractDir, { recursive: true });

  const buf = Buffer.from(await archiveRes.arrayBuffer());
  fs.writeFileSync(tarPath, buf);

  try {
    execFileSync('tar', ['-xzf', tarPath, '-C', extractDir], { stdio: 'pipe' });
  } finally {
    fs.rmSync(tarPath, { force: true });
  }

  const topEntries = fs.readdirSync(extractDir);
  if (topEntries.length !== 1) {
    throw new Error(`Expected single top-level directory in FM-Tools archive, got: ${topEntries.join(', ')}`);
  }
  const dataDir = path.join(extractDir, topEntries[0], 'data');
  if (!fs.existsSync(dataDir) || !fs.statSync(dataDir).isDirectory()) {
    throw new Error(`Extracted FM-Tools archive did not contain data/ directory at ${dataDir}`);
  }

  return {
    snapshotRef: sha,
    sourceModifiedAt,
    dataDir,
  };
}
