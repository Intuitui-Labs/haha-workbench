import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const GITHUB_API_BASE = 'https://api.github.com';
const GITHUB_USER_AGENT = 'haha-workbench-pipeline/0.1 (https://github.com/Intuitui-Labs/haha-workbench)';

/**
 * Known normalized GitHub snapshot envelope keys produced by `fetchGithubSnapshot`.
 * Unexpected top-level keys are tracked explicitly in `unmappedKeys`.
 */
export const KNOWN_GITHUB_KEYS = new Set([
  'owner',
  'repo',
  'repoMeta',
  'latestRelease',
  'latestTag',
]);

export function isGithubJsonFile(relPath) {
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
 * Parses a GitHub `owner/repo` slug from a repository URL or bare slug.
 * Returns undefined for non-GitHub hosts or malformed paths.
 */
export function parseGithubRepoSlug(raw) {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  if (/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(trimmed)) {
    return trimmed.replace(/\.git$/i, '');
  }

  let candidate = trimmed;
  if (candidate.startsWith('git+https://')) candidate = candidate.slice('git+'.length);
  else if (candidate.startsWith('git+http://')) candidate = `https://${candidate.slice('git+http://'.length)}`;
  else if (candidate.startsWith('git://')) candidate = `https://${candidate.slice('git://'.length)}`;

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    return undefined;
  }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  if (host !== 'github.com') return undefined;

  const parts = parsed.pathname.split('/').filter(Boolean);
  if (parts.length < 2) return undefined;
  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/i, '');
  if (!owner || !repo) return undefined;
  return `${owner}/${repo}`;
}

/**
 * Loads and losslessly crosswalks GitHub repository/release snapshots from a directory.
 * Preserves `"NOASSERTION"` verbatim and never fabricates missing release dates.
 */
export function loadGithubDir(dataDir) {
  const root = path.resolve(dataDir);
  const files = fs
    .readdirSync(root)
    .filter((f) => isGithubJsonFile(f) && fs.statSync(path.join(root, f)).isFile())
    .sort();

  const records = [];
  const unmappedKeySet = new Set();

  for (const file of files) {
    const doc = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) continue;

    for (const key of Object.keys(doc)) {
      if (!KNOWN_GITHUB_KEYS.has(key)) {
        unmappedKeySet.add(key);
      }
    }

    const repoMeta = doc.repoMeta && typeof doc.repoMeta === 'object' ? doc.repoMeta : {};
    const owner = typeof doc.owner === 'string' && doc.owner.trim() ? doc.owner.trim() : repoMeta.owner?.login;
    const repo = typeof doc.repo === 'string' && doc.repo.trim() ? doc.repo.trim() : repoMeta.name;
    const slug =
      (typeof repoMeta.full_name === 'string' && repoMeta.full_name.trim()) ||
      (owner && repo ? `${owner}/${repo}` : path.basename(file, '.json'));

    const name = typeof repoMeta.name === 'string' && repoMeta.name.trim() ? repoMeta.name.trim() : slug;
    const rawSpdx = repoMeta.license?.spdx_id;
    const spdxLicense = typeof rawSpdx === 'string' && rawSpdx.trim() ? rawSpdx.trim() : 'NOASSERTION';
    const inputLanguages =
      typeof repoMeta.language === 'string' && repoMeta.language.trim() ? [repoMeta.language.trim()] : [];

    const latestRelease = doc.latestRelease && typeof doc.latestRelease === 'object' ? doc.latestRelease : null;
    const latestTag = doc.latestTag && typeof doc.latestTag === 'object' ? doc.latestTag : null;

    const latestVersion =
      (typeof latestRelease?.tag_name === 'string' && latestRelease.tag_name.trim()) ||
      (typeof latestTag?.name === 'string' && latestTag.name.trim()) ||
      undefined;

    const rawDate = latestRelease?.published_at ?? latestRelease?.created_at;
    const releaseDate =
      typeof rawDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : undefined;

    const repositoryUrl = asHttpUrl(repoMeta.html_url);
    const projectUrl = asHttpUrl(repoMeta.homepage);

    records.push({
      externalId: slug,
      name,
      spdxLicense,
      inputLanguages,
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

function buildGithubHeaders(token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': GITHUB_USER_AGENT,
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function assertNotRateLimited(res, url) {
  if (res.status === 403 || res.status === 429) {
    const remaining = res.headers?.get?.('x-ratelimit-remaining');
    const reset = res.headers?.get?.('x-ratelimit-reset');
    if (remaining === '0' || res.status === 429) {
      const resetHint = reset ? ` (resets at ${new Date(Number(reset) * 1000).toISOString()})` : '';
      throw new Error(`GitHub API rate limit exceeded (${res.status}) for ${url}${resetHint}. Supply GITHUB_TOKEN or retry later.`);
    }
  }
}

/**
 * Collects unique `owner/repo` slugs from arenaData externalRefs (`catalog === 'github'`)
 * and optionally from `repositoryUrl` values pointing to github.com.
 */
export function collectGithubSlugs(arenaData, { includeRepoUrls = true } = {}) {
  const slugMap = new Map();
  for (const tool of Object.values(arenaData.tools ?? {})) {
    for (const ref of tool.externalRefs ?? []) {
      if (ref.catalog === 'github' && ref.externalId && ref.status !== 'excluded') {
        const slug = parseGithubRepoSlug(String(ref.externalId));
        if (slug) slugMap.set(slug.toLowerCase(), slug);
      }
    }
    if (includeRepoUrls && tool.repositoryUrl) {
      const slug = parseGithubRepoSlug(tool.repositoryUrl);
      if (slug && !slugMap.has(slug.toLowerCase())) {
        slugMap.set(slug.toLowerCase(), slug);
      }
    }
  }
  return [...slugMap.values()].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
}

/**
 * Fetches live GitHub repo metadata + latest release (404 fallback to newest tag) for an arena.
 * Only invoked when `--fetch` is explicitly passed. Never logs tokens.
 *
 * @param {string} destDir
 * @param {object} arenaData
 * @param {object} [options]
 * @param {string} [options.token]
 * @param {boolean} [options.includeRepoUrls]
 * @param {boolean} [options.useGh]
 * @param {typeof globalThis.fetch} [options.fetchFn]
 */
export async function fetchGithubSnapshot(
  destDir,
  arenaData,
  { token = process.env.GITHUB_TOKEN, includeRepoUrls = true, useGh = false, fetchFn = globalThis.fetch } = {}
) {
  const slugs = collectGithubSlugs(arenaData, { includeRepoUrls });
  if (slugs.length === 0) {
    throw new Error('No GitHub externalRefs or repositoryUrl entries found in arena data to fetch.');
  }

  const root = path.resolve(destDir);
  const dataDir = path.join(root, 'data');
  fs.rmSync(root, { recursive: true, force: true });
  fs.mkdirSync(dataDir, { recursive: true });

  const headers = buildGithubHeaders(token);
  let maxDate;

  const ghGetJson = (endpoint) => {
    try {
      const out = execFileSync('gh', ['api', endpoint], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      return { ok: true, status: 200, data: JSON.parse(out) };
    } catch (err) {
      const stderr = err?.stderr ? String(err.stderr) : String(err?.message ?? err);
      if (/\b404\b|Not Found/i.test(stderr)) {
        return { ok: false, status: 404, error: stderr };
      }
      throw new Error(`gh api "${endpoint}" failed: ${stderr.trim()}`);
    }
  };

  for (const slug of slugs) {
    const [owner, repo] = slug.split('/');
    const repoEndpoint = `repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
    const repoUrl = `${GITHUB_API_BASE}/${repoEndpoint}`;

    let repoMeta;
    let latestRelease = null;
    let latestTag = null;

    if (useGh) {
      const rRes = ghGetJson(repoEndpoint);
      if (!rRes.ok) throw new Error(`GitHub repo lookup failed (${rRes.status}) for "${slug}"`);
      repoMeta = rRes.data;

      const relRes = ghGetJson(`${repoEndpoint}/releases/latest`);
      if (relRes.ok) {
        latestRelease = relRes.data;
      } else if (relRes.status === 404) {
        const tagRes = ghGetJson(`${repoEndpoint}/tags?per_page=1`);
        if (tagRes.ok && Array.isArray(tagRes.data) && tagRes.data.length > 0) {
          latestTag = tagRes.data[0];
        }
      }
    } else {
      const repoRes = await fetchFn(repoUrl, { headers, signal: AbortSignal.timeout(20_000) });
      assertNotRateLimited(repoRes, repoUrl);
      if (!repoRes.ok) {
        throw new Error(`GitHub repo lookup failed (${repoRes.status} ${repoRes.statusText}) for "${slug}": ${repoUrl}`);
      }
      repoMeta = await repoRes.json();

      const relUrl = `${repoUrl}/releases/latest`;
      const relRes = await fetchFn(relUrl, { headers, signal: AbortSignal.timeout(20_000) });
      assertNotRateLimited(relRes, relUrl);

      if (relRes.ok) {
        latestRelease = await relRes.json();
      } else if (relRes.status === 404) {
        const tagUrl = `${repoUrl}/tags?per_page=1`;
        const tagRes = await fetchFn(tagUrl, { headers, signal: AbortSignal.timeout(20_000) });
        assertNotRateLimited(tagRes, tagUrl);
        if (!tagRes.ok) {
          throw new Error(`GitHub tag lookup failed (${tagRes.status} ${tagRes.statusText}) for "${slug}": ${tagUrl}`);
        }
        const tags = await tagRes.json();
        latestTag = Array.isArray(tags) && tags.length > 0 ? tags[0] : null;
      } else {
        throw new Error(`GitHub release lookup failed (${relRes.status} ${relRes.statusText}) for "${slug}": ${relUrl}`);
      }
    }

    const rawDate = latestRelease?.published_at ?? latestRelease?.created_at ?? repoMeta?.pushed_at;
    if (typeof rawDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
      const dateStr = rawDate.slice(0, 10);
      if (!maxDate || dateStr > maxDate) maxDate = dateStr;
    }

    const safeFile = `${owner}__${repo}`.toLowerCase().replace(/[^a-z0-9._-]/g, '_') + '.json';
    fs.writeFileSync(
      path.join(dataDir, safeFile),
      `${JSON.stringify({ owner, repo, repoMeta, latestRelease, latestTag })}\n`,
      'utf8'
    );
  }

  return {
    snapshotRef: `github:${maxDate ?? 'unknown'}:${slugs.length}repos`,
    sourceModifiedAt: maxDate,
    dataDir,
  };
}
