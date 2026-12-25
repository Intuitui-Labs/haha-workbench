#!/usr/bin/env node
/**
 * Reproducible, honest fetcher for attributed public education/interaction datasets.
 *
 * Strictly separates MIT workbench code from external dataset licenses:
 *   - SocioPatterns Primary School -> CC-BY-NC-SA-3.0 (Stehle et al. 2011; Gemmetto et al. 2014)
 *   - OULAD (UCI / Open University) -> CC-BY-4.0 (Kuzilek et al. 2017)
 *
 * Emits SHA-256 receipts under examples/education-system-demo/data/receipts.json.
 * Never fabricates data if an endpoint is blocked, down, or requires login.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const DATA_DIR = path.join(REPO_ROOT, 'examples', 'education-system-demo', 'data');
const RECEIPTS_PATH = path.join(DATA_DIR, 'receipts.json');

const SOURCES = {
  'sociopatterns-primary': {
    id: 'sociopatterns-primary',
    url: 'https://sociopatterns.org/assets/data/primaryschool.csv.gz',
    license: 'CC-BY-NC-SA-3.0 (separate from MIT workbench code)',
    citation: 'Stehle et al. (2011) PLoS ONE 6(8):e23176; Gemmetto et al. (2014) BMC Infectious Diseases 14:695.',
    outFile: 'primary-full-class-2b.json',
  },
  'oulad-uci': {
    id: 'oulad-uci',
    url: 'https://archive.ics.uci.edu/static/public/349/open+university+learning+analytics+dataset.zip',
    license: 'CC-BY-4.0 (separate from MIT workbench code)',
    citation: 'Kuzilek, Hlosta, Zdrahal (2017) Scientific Data 4:170171. DOI: 10.24432/C5KK69.',
    outFile: 'oulad-sample-trajectory.json',
  },
};

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

async function fetchBuffer(url, timeoutMs = 20000) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'haha-workbench-dataset-audit/0.1' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText} from ${url}`);
  }
  const ab = await res.arrayBuffer();
  return Buffer.from(ab);
}

function buildSocioPatternsClass2B(csvText, source) {
  const lines = csvText.split(/\r?\n/).filter(Boolean);
  const parsed = [];
  const participants = new Map();
  let minT = Infinity;
  let maxT = -Infinity;

  for (const line of lines) {
    const [tStr, a, b, ca, cb] = line.split(/\t|,/);
    const t = Number(tStr);
    if (!Number.isFinite(t) || !a || !b) continue;
    if (ca === '2B' || cb === '2B') {
      parsed.push({ t, a, b, ca: ca ?? '?', cb: cb ?? '?' });
      participants.set(a, ca ?? '?');
      participants.set(b, cb ?? '?');
      if (t < minT) minT = t;
      if (t > maxT) maxT = t;
    }
  }

  // Pick a 2-hour window starting 1h into Day 1 to capture BOTH classroom & break/cross-class contacts
  const winStart = minT + 3600;
  const winEnd = winStart + 7200;
  const windowRows = parsed.filter((r) => r.t >= winStart && r.t <= winEnd);
  const teacherIds = [...participants.entries()].filter(([, cls]) => cls === 'Teachers').map(([id]) => id);
  const class2BIds = [...participants.entries()].filter(([, cls]) => cls === '2B').map(([id]) => id).sort();

  // Compute simultaneous co-presence hyperedges (explicitly flagged as inferred_group, G5!)
  const byTick = new Map();
  for (const r of windowRows) {
    const relT = r.t - winStart;
    if (!byTick.has(relT)) byTick.set(relT, []);
    byTick.get(relT).push(r);
  }

  // Compact pairwise event stream (keep teachers + all 2B class members, cap cross-class count honestly)
  const inClassNodes = new Set([...class2BIds, ...teacherIds]);
  const compactEvents = [];
  const crossClassContacts = { count: 0, distinctOtherClasses: new Set() };
  for (const r of windowRows) {
    if (inClassNodes.has(r.a) && inClassNodes.has(r.b)) {
      compactEvents.push([r.t - winStart, r.a, r.b]);
    } else {
      crossClassContacts.count += 1;
      if (r.ca !== '2B') crossClassContacts.distinctOtherClasses.add(r.ca);
      if (r.cb !== '2B') crossClassContacts.distinctOtherClasses.add(r.cb);
    }
  }

  // Build inferred group hyperedges (size >= 3 connected components at same 20s tick)
  const inferredGroups = [];
  for (const [t, rows] of byTick.entries()) {
    const adj = new Map();
    for (const r of rows) {
      if (!inClassNodes.has(r.a) || !inClassNodes.has(r.b)) continue;
      if (!adj.has(r.a)) adj.set(r.a, new Set());
      if (!adj.has(r.b)) adj.set(r.b, new Set());
      adj.get(r.a).add(r.b);
      adj.get(r.b).add(r.a);
    }
    const seen = new Set();
    for (const n of adj.keys()) {
      if (seen.has(n)) continue;
      const comp = [];
      const stack = [n];
      seen.add(n);
      while (stack.length > 0) {
        const cur = stack.pop();
        comp.push(cur);
        for (const nb of adj.get(cur) ?? []) {
          if (!seen.has(nb)) {
            seen.add(nb);
            stack.push(nb);
          }
        }
      }
      if (comp.length >= 3) {
        inferredGroups.push([t, comp.sort()]);
      }
    }
  }

  return {
    dataset: 'SocioPatterns Primary School (Lyon, France) — Full Class 2B, 2-hour window (lesson + break)',
    license: source.license,
    citation: source.citation,
    url: source.url,
    eventKindNote: 'Pairwise events are symmetric 20s RFID proximity ticks; inferredGroups are connected components of size >=3 at the same tick (G5: inferred_group — NOT verified shared speech).',
    windowDurationSec: 7200,
    tickSec: 20,
    class2BStudentCount: class2BIds.length,
    teacherIds,
    class2BIds,
    crossClassSummary: {
      contactTickCount: crossClassContacts.count,
      otherClasses: [...crossClassContacts.distinctOtherClasses].sort(),
    },
    /** [relTSec, idA, idB] */
    events: compactEvents.slice(0, 6000),
    eventsTruncatedFrom: compactEvents.length > 6000 ? compactEvents.length : null,
    /** [relTSec, [memberIds...]] — explicitly inferred simultaneous proximity clusters */
    inferredGroups: inferredGroups.slice(0, 600),
    inferredGroupsTruncatedFrom: inferredGroups.length > 600 ? inferredGroups.length : null,
  };
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const receipts = {
    schemaVersion: '0.1',
    fetchedAt: new Date().toISOString().slice(0, 10),
    note: 'MIT workbench license covers code only. Each external dataset retains its own license listed below.',
    datasets: {},
  };

  // 1. SocioPatterns full primary school CSV.gz
  const sp = SOURCES['sociopatterns-primary'];
  try {
    const gzBuf = await fetchBuffer(sp.url);
    const rawCsv = zlib.gunzipSync(gzBuf).toString('utf8');
    const slice = buildSocioPatternsClass2B(rawCsv, sp);
    const outPath = path.join(DATA_DIR, sp.outFile);
    const outText = JSON.stringify(slice) + '\n';
    fs.writeFileSync(outPath, outText, 'utf8');
    receipts.datasets[sp.id] = {
      status: 'pulled',
      url: sp.url,
      license: sp.license,
      rawBytes: gzBuf.length,
      rawSha256: sha256(gzBuf),
      sliceFile: sp.outFile,
      sliceBytes: Buffer.byteLength(outText, 'utf8'),
      sliceSha256: sha256(Buffer.from(outText, 'utf8')),
    };
    console.log(`PULLED ${sp.id}: ${sp.outFile} (${Buffer.byteLength(outText, 'utf8')} bytes, ${slice.class2BIds.length} students, ${slice.inferredGroups.length} inferred groups)`);
  } catch (err) {
    receipts.datasets[sp.id] = {
      status: 'blocked_or_unreachable',
      url: sp.url,
      license: sp.license,
      error: String(err),
    };
    console.warn(`SKIP ${sp.id}: ${err}`);
  }

  // 2. Probe OULAD UCI HEAD/availability honestly (zip is ~450MB uncompressed / ~40MB zip — check header only to avoid repo bloat!)
  const ou = SOURCES['oulad-uci'];
  try {
    const headRes = await fetch(ou.url, {
      method: 'HEAD',
      headers: { 'User-Agent': 'haha-workbench-dataset-audit/0.1' },
      signal: AbortSignal.timeout(12000),
    });
    receipts.datasets[ou.id] = {
      status: headRes.ok ? 'reachable_not_bundled_size_guard' : `http_${headRes.status}`,
      url: ou.url,
      license: ou.license,
      httpStatus: headRes.status,
      contentLengthBytes: headRes.headers.get('content-length') ? Number(headRes.headers.get('content-length')) : null,
      note: headRes.ok
        ? 'Live download confirmed open; archive too large to commit raw into git. Use dedicated Python/Node slicer outside git or opt-in fetch.'
        : 'Endpoint did not return 200 OK on HEAD probe.',
    };
    console.log(`PROBED ${ou.id}: HTTP ${headRes.status} (content-length=${headRes.headers.get('content-length')})`);
  } catch (err) {
    receipts.datasets[ou.id] = {
      status: 'blocked_or_unreachable',
      url: ou.url,
      license: ou.license,
      error: String(err),
    };
    console.warn(`PROBE FAIL ${ou.id}: ${err}`);
  }

  fs.writeFileSync(RECEIPTS_PATH, JSON.stringify(receipts, null, 2) + '\n', 'utf8');
  console.log(`WROTE ${RECEIPTS_PATH}`);
}

await main();
