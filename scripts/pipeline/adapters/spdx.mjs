import fs from 'node:fs';
import path from 'node:path';

export const SPDX_LICENSES_URL = 'https://raw.githubusercontent.com/spdx/license-list-data/main/json/licenses.json';

/**
 * Fetches canonical SPDX license IDs from spdx/license-list-data (only on explicit --fetch).
 * Stores raw snapshot in destDir and returns compact allowlist metadata.
 */
export async function fetchSpdxSnapshot(destDir, outFile) {
  const res = await fetch(SPDX_LICENSES_URL, {
    headers: { Accept: 'application/json', 'User-Agent': 'haha-workbench-pipeline/0.1' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    throw new Error(`SPDX license list fetch failed (${res.status} ${res.statusText}): ${SPDX_LICENSES_URL}`);
  }
  const raw = await res.json();
  if (!Array.isArray(raw.licenses) || raw.licenses.length === 0) {
    throw new Error('Unexpected SPDX licenses.json shape (missing licenses array).');
  }

  const root = path.resolve(destDir);
  fs.rmSync(root, { recursive: true, force: true });
  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(path.join(root, 'licenses.json'), `${JSON.stringify(raw, null, 2)}\n`, 'utf8');

  const releaseDate =
    typeof raw.releaseDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw.releaseDate)
      ? raw.releaseDate.slice(0, 10)
      : undefined;
  const licenseIds = [...new Set(raw.licenses.map((l) => String(l.licenseId)).filter(Boolean))].sort();
  const exceptionIds = Array.isArray(raw.exceptions)
    ? [...new Set(raw.exceptions.map((e) => String(e.licenseExceptionId)).filter(Boolean))].sort()
    : [];

  const compact = {
    schemaVersion: '0.1.0',
    sourceId: 'spdx',
    licenseListVersion: String(raw.licenseListVersion ?? 'unknown'),
    ...(releaseDate ? { releaseDate } : {}),
    lastPulledAt: new Date().toISOString().slice(0, 10),
    count: licenseIds.length,
    licenseIds,
    ...(exceptionIds.length > 0 ? { exceptionIds } : {}),
  };

  if (outFile) {
    const absOut = path.resolve(outFile);
    fs.mkdirSync(path.dirname(absOut), { recursive: true });
    fs.writeFileSync(absOut, `${JSON.stringify(compact, null, 2)}\n`, 'utf8');
  }

  return compact;
}

/**
 * Loads a Set of valid SPDX license IDs from a compact allowlist JSON or full licenses.json file.
 */
export function loadSpdxIdSet(filePath) {
  const doc = JSON.parse(fs.readFileSync(path.resolve(filePath), 'utf8'));
  if (Array.isArray(doc.licenseIds)) {
    return new Set(doc.licenseIds.map(String));
  }
  if (Array.isArray(doc.licenses)) {
    return new Set(doc.licenses.map((l) => String(l.licenseId)).filter(Boolean));
  }
  throw new Error(`Unrecognized SPDX license file format at ${filePath}`);
}

function tokenizeSpdx(expr) {
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push(ch);
      i += 1;
      continue;
    }
    let j = i;
    while (j < expr.length && !/[\s()]/.test(expr[j])) j += 1;
    tokens.push(expr.slice(i, j));
    i = j;
  }
  return tokens;
}

function isValidAtom(tok, validIdSet) {
  if (tok === 'NOASSERTION' || tok === 'NONE') return true;
  if (/^LicenseRef-[A-Za-z0-9.-]+$/.test(tok)) return true;
  if (/^DocumentRef-[A-Za-z0-9.-]+:LicenseRef-[A-Za-z0-9.-]+$/.test(tok)) return true;
  // Support legacy "+" suffix on valid base IDs (e.g. GPL-2.0+)
  if (tok.endsWith('+') && validIdSet.has(tok.slice(0, -1))) return true;
  return validIdSet.has(tok);
}

/**
 * Zero-dep recursive-descent validator for SPDX license expressions.
 * Validates single IDs, NOASSERTION, NONE, LicenseRef-*, AND / OR / WITH, and parentheses.
 */
export function validateSpdxExpression(expr, validIdSet) {
  if (typeof expr !== 'string' || !expr.trim()) {
    return { ok: false, error: 'Empty SPDX expression' };
  }
  const tokens = tokenizeSpdx(expr.trim());
  if (tokens.length === 0) {
    return { ok: false, error: 'Empty SPDX expression' };
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  function parsePrimary() {
    const tok = peek();
    if (!tok) {
      throw new Error(`Unexpected end of expression in "${expr}"`);
    }
    if (tok === '(') {
      next();
      parseOr();
      if (next() !== ')') {
        throw new Error(`Unclosed "(" in "${expr}"`);
      }
      return;
    }
    if (tok === ')' || tok === 'AND' || tok === 'OR' || tok === 'WITH') {
      throw new Error(`Unexpected token "${tok}" in "${expr}"`);
    }
    next();
    if (!isValidAtom(tok, validIdSet)) {
      throw new Error(`Invalid SPDX license ID "${tok}"`);
    }
    if (peek() === 'WITH') {
      next();
      const exc = next();
      if (!exc || exc === ')' || exc === '(' || exc === 'AND' || exc === 'OR' || exc === 'WITH') {
        throw new Error(`Missing exception identifier after WITH in "${expr}"`);
      }
    }
  }

  function parseAnd() {
    parsePrimary();
    while (peek() === 'AND') {
      next();
      parsePrimary();
    }
  }

  function parseOr() {
    parseAnd();
    while (peek() === 'OR') {
      next();
      parseAnd();
    }
  }

  try {
    parseOr();
    if (pos !== tokens.length) {
      return { ok: false, error: `Unexpected trailing token "${tokens[pos]}" in "${expr}"` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

if (process.argv[1]) {
  const { pathToFileURL } = await import('node:url');
  if (import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    const repoRoot = path.resolve(import.meta.dirname, '..', '..', '..');
    const args = process.argv.slice(2);
    if (!args.includes('--fetch')) {
      console.error('Usage: node ./scripts/pipeline/adapters/spdx.mjs --fetch [--out ontology/imported/spdx.licenses.json]');
      process.exit(1);
    }
    const outIdx = args.indexOf('--out');
    const outFile = outIdx !== -1 && args[outIdx + 1] ? args[outIdx + 1] : path.join(repoRoot, 'ontology/imported/spdx.licenses.json');
    const destDir = path.join(repoRoot, '.tmp', 'source-snapshots', 'spdx');
    const compact = await fetchSpdxSnapshot(destDir, outFile);
    console.log(
      JSON.stringify(
        {
          sourceId: compact.sourceId,
          licenseListVersion: compact.licenseListVersion,
          releaseDate: compact.releaseDate,
          lastPulledAt: compact.lastPulledAt,
          count: compact.count,
          outFile: path.relative(repoRoot, path.resolve(outFile)),
        },
        null,
        2
      )
    );
  }
}
