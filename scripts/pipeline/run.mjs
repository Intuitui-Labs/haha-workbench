import fs from 'node:fs';
import path from 'node:path';
import { fetchCratesSnapshot, isCratesJsonFile, loadCratesDir } from './adapters/crates-io.mjs';
import { fetchFmToolsSnapshot, isFmToolsYamlFile, loadFmToolsDir } from './adapters/fm-tools.mjs';
import { fetchGithubSnapshot, isGithubJsonFile, loadGithubDir } from './adapters/github.mjs';
import { fetchNpmSnapshot, isNpmJsonFile, loadNpmDir } from './adapters/npm.mjs';
import { fetchPyPiSnapshot, isPyPiJsonFile, loadPyPiDir } from './adapters/pypi.mjs';
import { checkReceiptHygiene } from './check-hygiene.mjs';
import { extractAutoReconciliation, hashDirectorySha256, reconcileRecords } from './contract.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const ARENA_JSON_PATHS = {
  'verification-tools': path.join(REPO_ROOT, 'src/web/generated/verificationTools.json'),
  'modeling-systems': path.join(REPO_ROOT, 'src/web/generated/modelingSystems.json'),
};
const DEFAULT_ARENA = 'verification-tools';

const SUPPORTED_SOURCES = new Set(['fm-tools', 'npm', 'pypi', 'crates-io', 'github']);

function todayUtcIso() {
  return new Date().toISOString().slice(0, 10);
}

function getFlag(args, name) {
  const idx = args.indexOf(name);
  return idx === -1 ? undefined : args[idx + 1];
}

function detectIsFixture(dirPath, explicitFlag) {
  if (typeof explicitFlag === 'boolean') return explicitFlag;
  const normalized = path.resolve(dirPath).split(path.sep).join('/');
  return normalized.includes('/tests/fixtures/');
}

/**
 * Runs the deterministic 5-stage Source -> Arena pipeline.
 * Never mutates curated ontology/arenas/*.cue files and never auto-promotes to core.
 *
 * @param {object} options
 * @param {string} options.source
 * @param {string} [options.arena]
 * @param {string} [options.dir]
 * @param {boolean} [options.fetch]
 * @param {boolean} [options.useGh]
 * @param {string} [options.ref]
 * @param {string} [options.outDir]
 * @param {boolean} [options.isFixture]
 * @param {string} [options.arenaPath]
 * @param {string} [options.lastPulledAt]
 * @param {string} [options.snapshotRef]
 * @param {string} [options.sourceModifiedAt]
 * @param {boolean} [options.validateCue]
 */
export async function runPipeline({
  source,
  arena = DEFAULT_ARENA,
  dir,
  fetch = false,
  useGh = false,
  ref = 'main',
  outDir,
  isFixture,
  arenaPath,
  lastPulledAt = todayUtcIso(),
  snapshotRef,
  sourceModifiedAt,
  validateCue = true,
}) {
  if (!SUPPORTED_SOURCES.has(source)) {
    throw new Error(`Unsupported pipeline source "${source}". Currently implemented: ${[...SUPPORTED_SOURCES].join(', ')}.`);
  }
  const resolvedArenaPath = arenaPath ?? ARENA_JSON_PATHS[arena];
  if (!resolvedArenaPath) {
    throw new Error(`Unknown arena "${arena}". Valid arenas: ${Object.keys(ARENA_JSON_PATHS).join(', ')}.`);
  }

  const arenaData = JSON.parse(fs.readFileSync(path.resolve(resolvedArenaPath), 'utf8'));

  let dataDir;
  let resolvedSnapshotRef = snapshotRef;
  let resolvedSourceModifiedAt = sourceModifiedAt;
  let resolvedIsFixture = false;

  if (fetch) {
    const cacheKey = arena === DEFAULT_ARENA ? source : `${arena}-${source}`;
    const destDir = path.join(REPO_ROOT, '.tmp', 'source-snapshots', cacheKey);
    let fetched;
    if (source === 'fm-tools') fetched = await fetchFmToolsSnapshot(destDir, ref);
    else if (source === 'npm') fetched = await fetchNpmSnapshot(destDir, arenaData);
    else if (source === 'pypi') fetched = await fetchPyPiSnapshot(destDir, arenaData);
    else if (source === 'github') fetched = await fetchGithubSnapshot(destDir, arenaData, { useGh });
    else fetched = await fetchCratesSnapshot(destDir, arenaData);
    dataDir = fetched.dataDir;
    resolvedSnapshotRef = fetched.snapshotRef;
    resolvedSourceModifiedAt = fetched.sourceModifiedAt;
    resolvedIsFixture = false;
  } else {
    if (!dir) {
      throw new Error('Either --dir <path> or --fetch must be provided.');
    }
    dataDir = path.resolve(dir);
    if (!fs.existsSync(dataDir) || !fs.statSync(dataDir).isDirectory()) {
      throw new Error(`Snapshot directory not found: ${dataDir}`);
    }
    resolvedIsFixture = detectIsFixture(dataDir, isFixture);
    resolvedSnapshotRef =
      resolvedSnapshotRef ?? (resolvedIsFixture ? `fixture:${path.basename(dataDir)}` : `local:${path.basename(dataDir)}`);
  }

  const filterFn =
    source === 'fm-tools'
      ? isFmToolsYamlFile
      : source === 'npm'
        ? isNpmJsonFile
        : source === 'pypi'
          ? isPyPiJsonFile
          : source === 'github'
            ? isGithubJsonFile
            : isCratesJsonFile;
  const loaderFn =
    source === 'fm-tools'
      ? loadFmToolsDir
      : source === 'npm'
        ? loadNpmDir
        : source === 'pypi'
          ? loadPyPiDir
          : source === 'github'
            ? loadGithubDir
            : loadCratesDir;

  const snapshotSha256 = hashDirectorySha256(dataDir, filterFn);
  const { records, totalScanned, unmappedKeys } = loaderFn(dataDir);
  const reconciled = reconcileRecords(records, arenaData, source);
  const { autoProvenance, openConflicts } = extractAutoReconciliation(
    reconciled.mapped,
    records,
    arenaData,
    source,
    resolvedSnapshotRef,
    lastPulledAt
  );

  const receipt = {
    schemaVersion: '0.1.0',
    sourceId: source,
    arenaId: arenaData.d1Id ?? 'verification-tools',
    snapshotRef: resolvedSnapshotRef,
    snapshotSha256,
    ...(resolvedSourceModifiedAt ? { sourceModifiedAt: resolvedSourceModifiedAt } : {}),
    lastPulledAt,
    isFixture: resolvedIsFixture,
    totalScanned,
    unmappedKeyCount: unmappedKeys.length,
    unmappedKeys,
    counts: reconciled.counts,
    mapped: reconciled.mapped,
    candidateNew: reconciled.candidateNew,
    excluded: reconciled.excluded,
    needsHumanReview: reconciled.needsHumanReview,
    hygieneWarnings: [],
    autoProvenance,
    openConflicts,
  };

  const hygiene = checkReceiptHygiene(receipt, { validateCue });
  receipt.hygieneWarnings = hygiene.warnings.map((w) => w.message);
  if (!hygiene.ok) {
    const details = hygiene.errors.map((e) => `- [${e.kind}] ${e.message}`).join('\n');
    throw new Error(`Pipeline receipt failed epistemic hygiene checks:\n${details}`);
  }

  let receiptPath = null;
  let normalizedPath = null;
  if (outDir) {
    const targetDir = path.resolve(outDir);
    fs.mkdirSync(targetDir, { recursive: true });
    const filePrefix = arena === DEFAULT_ARENA ? source : `${arena}.${source}`;
    receiptPath = path.join(targetDir, `${filePrefix}.receipt.json`);
    fs.writeFileSync(receiptPath, `${JSON.stringify(receipt, null, 2)}\n`, 'utf8');

    if (!resolvedIsFixture) {
      normalizedPath = path.join(targetDir, `${filePrefix}.normalized.json`);
      const normalizedPayload = {
        schemaVersion: '0.1.0',
        sourceId: source,
        snapshotRef: resolvedSnapshotRef,
        snapshotSha256,
        ...(resolvedSourceModifiedAt ? { sourceModifiedAt: resolvedSourceModifiedAt } : {}),
        lastPulledAt,
        totalScanned,
        unmappedKeys,
        records,
      };
      fs.writeFileSync(normalizedPath, `${JSON.stringify(normalizedPayload, null, 2)}\n`, 'utf8');
    }
  }

  return {
    receipt,
    normalizedRecords: records,
    receiptPath,
    normalizedPath,
  };
}

if (process.argv[1]) {
  const { pathToFileURL } = await import('node:url');
  if (import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    const args = process.argv.slice(2);
    const source = getFlag(args, '--source');
    const arena = getFlag(args, '--arena') ?? DEFAULT_ARENA;
    const dir = getFlag(args, '--dir');
    const fetch = args.includes('--fetch');
    const useGh = args.includes('--use-gh');
    const ref = getFlag(args, '--ref') ?? 'main';
    const outDir = getFlag(args, '--out');
    const arenaPath = getFlag(args, '--arena-json');
    const isFixture = args.includes('--is-fixture') ? true : undefined;

    if (!source) {
      console.error(
        'Usage: node ./scripts/pipeline/run.mjs --source <fm-tools|npm|pypi|crates-io|github> [--arena <verification-tools|modeling-systems>] (--dir <path> | --fetch [--use-gh] [--ref <sha>]) [--out <dir>] [--is-fixture]'
      );
      process.exit(1);
    }

    const result = await runPipeline({ source, arena, dir, fetch, useGh, ref, outDir, arenaPath, isFixture });
    const r = result.receipt;
    console.log(
      JSON.stringify(
        {
          sourceId: r.sourceId,
          arenaId: r.arenaId,
          snapshotRef: r.snapshotRef,
          snapshotSha256: r.snapshotSha256,
          ...(r.sourceModifiedAt ? { sourceModifiedAt: r.sourceModifiedAt } : {}),
          lastPulledAt: r.lastPulledAt,
          isFixture: r.isFixture,
          totalScanned: r.totalScanned,
          unmappedKeyCount: r.unmappedKeyCount,
          unmappedKeys: r.unmappedKeys,
          counts: r.counts,
          hygieneWarnings: r.hygieneWarnings,
          ...(result.receiptPath ? { receiptPath: path.relative(REPO_ROOT, result.receiptPath) } : {}),
          ...(result.normalizedPath ? { normalizedPath: path.relative(REPO_ROOT, result.normalizedPath) } : {}),
        },
        null,
        2
      )
    );
  }
}
