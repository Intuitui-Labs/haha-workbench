import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const UPSTREAM_OWNED_FIELDS = Object.freeze([
  'name',
  'repositoryUrl',
  'projectUrl',
  'spdxLicense',
  'inputLanguages',
  'latestVersion',
  'releaseDate',
  'doi',
  'competitionParticipations',
]);

export const LOCAL_ONLY_FIELDS = Object.freeze([
  'd1Arena',
  'd2Family',
  'd3Paradigms',
  'depth',
  'pool',
  'maturity',
  'verificationTier',
  'repoAdoption',
  'rationale',
  'inclusionBasis',
  'nonClaims',
  'differsOn',
  'graduation',
]);

const UPSTREAM_OWNED_SET = new Set(UPSTREAM_OWNED_FIELDS);
const LOCAL_ONLY_SET = new Set(LOCAL_ONLY_FIELDS);

const SET_LIKE_FIELDS = new Set(['inputLanguages']);

/**
 * Canonicalizes a repository URL for deterministic equality matching.
 * Returns undefined for empty or non-parseable URLs.
 */
export function normalizeRepoUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;

  let candidate = trimmed;
  if (candidate.startsWith('git+https://')) {
    candidate = candidate.slice('git+'.length);
  } else if (candidate.startsWith('git+http://')) {
    candidate = `https://${candidate.slice('git+http://'.length)}`;
  } else if (candidate.startsWith('git://')) {
    candidate = `https://${candidate.slice('git://'.length)}`;
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    return undefined;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return undefined;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  let pathname = parsed.pathname.toLowerCase().replace(/\/+$/, '');
  pathname = pathname.replace(/\.git$/, '');

  return `https://${host}${pathname}`;
}

/**
 * Recursively hashes files matching filterFn in deterministic sorted POSIX path order.
 */
export function hashDirectorySha256(dir, filterFn = () => true) {
  const root = path.resolve(dir);
  const entries = [];

  function walk(current) {
    for (const dirent of fs.readdirSync(current, { withFileTypes: true })) {
      const fullPath = path.join(current, dirent.name);
      if (dirent.isDirectory()) {
        walk(fullPath);
      } else if (dirent.isFile()) {
        const relPosix = path.relative(root, fullPath).split(path.sep).join('/');
        if (filterFn(relPosix, fullPath)) {
          entries.push({ relPosix, fullPath });
        }
      }
    }
  }

  walk(root);
  entries.sort((a, b) => (a.relPosix < b.relPosix ? -1 : a.relPosix > b.relPosix ? 1 : 0));

  const hash = crypto.createHash('sha256');
  for (const { relPosix, fullPath } of entries) {
    const bytes = fs.readFileSync(fullPath);
    hash.update(relPosix, 'utf8');
    hash.update('\0');
    hash.update(String(bytes.length), 'utf8');
    hash.update('\0');
    hash.update(bytes);
    hash.update('\0');
  }

  return hash.digest('hex');
}

function stableJson(value) {
  if (value === null || value === undefined) return 'null';
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableJson(item)).join(',')}]`;
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${stableJson(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function comparableValue(field, value) {
  if (value === undefined || value === null) return null;
  if (SET_LIKE_FIELDS.has(field) && Array.isArray(value)) {
    return [...new Set(value.map((v) => String(v)))].sort();
  }
  if (field === 'repositoryUrl' && typeof value === 'string') {
    return normalizeRepoUrl(value) ?? value;
  }
  return value;
}

function hasMeaningfulUpstreamValue(value) {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim() !== '';
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

/**
 * Computes field-level diffs between a local arena entry and a normalized upstream record.
 * Strictly forbids proposing overwrites for LOCAL_ONLY_FIELDS.
 */
export function computeFieldDiffs(localTool, upstreamRecord) {
  const diffs = [];
  const allKeys = new Set(Object.keys(upstreamRecord ?? {}));

  for (const field of [...allKeys].sort()) {
    const rawUpstream = upstreamRecord[field];
    if (!hasMeaningfulUpstreamValue(rawUpstream)) continue;

    const rawLocal = localTool?.[field];
    const cmpLocal = comparableValue(field, rawLocal);
    const cmpUpstream = comparableValue(field, rawUpstream);
    const same = stableJson(cmpLocal) === stableJson(cmpUpstream);

    if (LOCAL_ONLY_SET.has(field)) {
      if (!same) {
        diffs.push({
          field,
          localValue: rawLocal ?? null,
          upstreamValue: rawUpstream,
          ownership: 'local_only',
          action: 'conflict_keep_local',
        });
      }
      continue;
    }

    if (UPSTREAM_OWNED_SET.has(field)) {
      if (!same) {
        diffs.push({
          field,
          localValue: rawLocal ?? null,
          upstreamValue: rawUpstream,
          ownership: 'upstream_owned',
          action: 'propose_update',
        });
      }
    }
  }

  return diffs;
}

function addToMapList(map, key, value) {
  const list = map.get(key) ?? [];
  list.push(value);
  map.set(key, list);
}

function uniqueByToolId(items) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    const id = item.tool ? item.tool.id : item.id;
    if (!seen.has(id)) {
      seen.add(id);
      out.push(item);
    }
  }
  return out;
}

function isHttpUrl(url) {
  if (typeof url !== 'string') return false;
  return /^https?:\/\/.+/.test(url.trim());
}

/**
 * Deterministic 3-tier exact reconciliation against a curated arena.
 * Priority:
 *   1. externalRefs exact (catalog === sourceId, externalId)
 *   2. normalized repositoryUrl exact match (>1 local hit => needs_human_review)
 *   3. exact id (with/without prefix) or aliases[] match (>1 local hit => needs_human_review)
 *
 * Unmatched entries enter candidateNew with suggestedPool: "newcomers" (never "core").
 */
export function reconcileRecords(normalizedRecords, arenaData, sourceId) {
  const refsByExternalId = new Map();
  const toolsByRepoUrl = new Map();
  const toolsByIdOrAlias = new Map();

  for (const tool of Object.values(arenaData.tools ?? {})) {
    for (const ref of tool.externalRefs ?? []) {
      if (ref.catalog === sourceId && ref.externalId) {
        addToMapList(refsByExternalId, String(ref.externalId).toLowerCase(), {
          tool,
          status: ref.status,
          reason: ref.reason,
        });
      }
    }

    const normRepo = normalizeRepoUrl(tool.repositoryUrl);
    if (normRepo) {
      addToMapList(toolsByRepoUrl, normRepo, tool);
    }

    const idLower = String(tool.id ?? '').toLowerCase();
    if (idLower) {
      addToMapList(toolsByIdOrAlias, idLower, tool);
      const colonIdx = idLower.indexOf(':');
      if (colonIdx !== -1 && colonIdx + 1 < idLower.length) {
        addToMapList(toolsByIdOrAlias, idLower.slice(colonIdx + 1), tool);
      }
    }

    for (const alias of tool.aliases ?? []) {
      const aliasLower = String(alias).trim().toLowerCase();
      if (aliasLower) {
        addToMapList(toolsByIdOrAlias, aliasLower, tool);
      }
    }
  }

  const mapped = [];
  const candidateNew = [];
  const excluded = [];
  const needsHumanReview = [];
  let conflicts = 0;
  let proposedUpdates = 0;

  const sortedRecords = [...normalizedRecords].sort((a, b) =>
    a.externalId < b.externalId ? -1 : a.externalId > b.externalId ? 1 : 0
  );

  for (const rec of sortedRecords) {
    const extKey = String(rec.externalId).toLowerCase();

    // Tier 1: externalRefs exact match
    const refHits = uniqueByToolId(refsByExternalId.get(extKey) ?? []);
    if (refHits.length > 1) {
      needsHumanReview.push({
        externalId: rec.externalId,
        reason: `Multiple local entries declare externalRefs (${sourceId}:${rec.externalId})`,
        candidates: refHits.map((h) => h.tool.id).sort(),
      });
      continue;
    }
    if (refHits.length === 1) {
      const hit = refHits[0];
      if (hit.status === 'excluded') {
        excluded.push({
          externalId: rec.externalId,
          localId: hit.tool.id,
          reason: hit.reason ?? 'excluded_in_arena',
        });
        continue;
      }
      const diffs = computeFieldDiffs(hit.tool, rec);
      conflicts += diffs.filter((d) => d.action === 'conflict_keep_local').length;
      proposedUpdates += diffs.filter((d) => d.action === 'propose_update').length;
      mapped.push({
        externalId: rec.externalId,
        localId: hit.tool.id,
        matchMethod: 'external_ref_id',
        diffs,
      });
      continue;
    }

    // Tier 2: canonical repositoryUrl exact match
    const normRepo = normalizeRepoUrl(rec.repositoryUrl);
    if (normRepo) {
      const repoHits = uniqueByToolId(toolsByRepoUrl.get(normRepo) ?? []);
      if (repoHits.length > 1) {
        needsHumanReview.push({
          externalId: rec.externalId,
          reason: `Ambiguous normalized repositoryUrl (${normRepo}) shared by multiple local entries`,
          candidates: repoHits.map((t) => t.id).sort(),
        });
        continue;
      }
      if (repoHits.length === 1) {
        const hit = repoHits[0];
        const existingSameSourceRefs = (hit.externalRefs ?? [])
          .filter((r) => r.catalog === sourceId && r.externalId)
          .map((r) => String(r.externalId));
        if (
          existingSameSourceRefs.length > 0 &&
          !existingSameSourceRefs.some((eid) => eid.toLowerCase() === extKey)
        ) {
          needsHumanReview.push({
            externalId: rec.externalId,
            reason: `Normalized repositoryUrl (${normRepo}) matches "${hit.id}", which already maps to ${sourceId}:${existingSameSourceRefs.join(', ')} (likely monorepo sibling or variant fork)`,
            candidates: [hit.id],
          });
          continue;
        }
        const diffs = computeFieldDiffs(hit, rec);
        conflicts += diffs.filter((d) => d.action === 'conflict_keep_local').length;
        proposedUpdates += diffs.filter((d) => d.action === 'propose_update').length;
        mapped.push({
          externalId: rec.externalId,
          localId: hit.id,
          matchMethod: 'canonical_repo_url',
          diffs,
        });
        continue;
      }
    }

    // Tier 3: exact id or alias match
    const idHits = uniqueByToolId(toolsByIdOrAlias.get(extKey) ?? []);
    if (idHits.length > 1) {
      needsHumanReview.push({
        externalId: rec.externalId,
        reason: `Ambiguous exact id/alias match for "${rec.externalId}"`,
        candidates: idHits.map((t) => t.id).sort(),
      });
      continue;
    }
    if (idHits.length === 1) {
      const hit = idHits[0];
      const diffs = computeFieldDiffs(hit, rec);
      conflicts += diffs.filter((d) => d.action === 'conflict_keep_local').length;
      proposedUpdates += diffs.filter((d) => d.action === 'propose_update').length;
      mapped.push({
        externalId: rec.externalId,
        localId: hit.id,
        matchMethod: 'exact_id_or_alias',
        diffs,
      });
      continue;
    }

    // Unmatched -> candidate_new, strictly newcomers
    const candidate = {
      externalId: rec.externalId,
      name: rec.name || rec.externalId,
      suggestedPool: 'newcomers',
      spdxLicense: rec.spdxLicense || 'NOASSERTION',
      ...(rec.variantHint ? { variantHint: rec.variantHint } : {}),
      inputLanguages: Array.isArray(rec.inputLanguages) ? rec.inputLanguages : [],
      ...(isHttpUrl(rec.repositoryUrl) ? { repositoryUrl: rec.repositoryUrl.trim() } : {}),
      ...(isHttpUrl(rec.projectUrl) ? { projectUrl: rec.projectUrl.trim() } : {}),
    };
    candidateNew.push(candidate);
  }

  return {
    counts: {
      mapped: mapped.length,
      candidateNew: candidateNew.length,
      excluded: excluded.length,
      needsHumanReview: needsHumanReview.length,
      conflicts,
      proposedUpdates,
    },
    mapped,
    candidateNew,
    excluded,
    needsHumanReview,
  };
}

/**
 * 4A Mechanical Reconciliation: automatically emits field-level provenance
 * (confirmed matches + proposed enrichments) and detected disagreements
 * (where both local and upstream hold different non-null values) with zero human typing.
 */
export function extractAutoReconciliation(mapped, normalizedRecords, arenaData, sourceId, snapshotRef, recordedAt) {
  const byExtId = new Map(normalizedRecords.map((r) => [r.externalId, r]));
  const autoProvenance = [];
  const openConflicts = [];

  for (const m of mapped) {
    const rec = byExtId.get(m.externalId);
    const localTool = arenaData?.tools?.[m.localId];
    if (!rec || !localTool) continue;

    const diffByField = new Map((m.diffs ?? []).map((d) => [d.field, d]));
    for (const field of UPSTREAM_OWNED_FIELDS) {
      const upVal = rec[field];
      if (!hasMeaningfulUpstreamValue(upVal)) continue;

      const diff = diffByField.get(field);
      if (!diff) {
        autoProvenance.push({
          subjectId: m.localId,
          field,
          value: localTool[field] ?? upVal,
          state: 'confirmed',
          sourceId,
          snapshotRef,
          recordedAt,
        });
      } else if (diff.localValue === null || diff.localValue === undefined) {
        autoProvenance.push({
          subjectId: m.localId,
          field,
          value: upVal,
          state: 'proposed',
          sourceId,
          snapshotRef,
          recordedAt,
        });
      } else {
        openConflicts.push({
          subjectId: m.localId,
          field,
          sourceId,
          snapshotRef,
          localValue: diff.localValue,
          upstreamValue: diff.upstreamValue,
          ownership: diff.ownership,
        });
      }
    }

    for (const diff of m.diffs ?? []) {
      if (diff.ownership === 'local_only' && diff.localValue !== null && diff.localValue !== undefined) {
        openConflicts.push({
          subjectId: m.localId,
          field: diff.field,
          sourceId,
          snapshotRef,
          localValue: diff.localValue,
          upstreamValue: diff.upstreamValue,
          ownership: diff.ownership,
        });
      }
    }
  }

  return { autoProvenance, openConflicts };
}

