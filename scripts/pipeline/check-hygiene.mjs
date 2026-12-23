import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadSpdxIdSet, validateSpdxExpression } from './adapters/spdx.mjs';
import { LOCAL_ONLY_FIELDS } from './contract.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const ONTOLOGY_DIR = path.join(REPO_ROOT, 'ontology');
const DEFAULT_IMPORTED_DIR = path.join(ONTOLOGY_DIR, 'imported');
const DEFAULT_SPDX_PATH = path.join(DEFAULT_IMPORTED_DIR, 'spdx.licenses.json');
const LOCAL_ONLY_SET = new Set(LOCAL_ONLY_FIELDS);

export function checkArenaSpdxLicenses(arenaData, validIdSet) {
  const errors = [];
  let checked = 0;
  for (const tool of Object.values(arenaData?.tools ?? {})) {
    if (!tool.spdxLicense) continue;
    checked += 1;
    const res = validateSpdxExpression(tool.spdxLicense, validIdSet);
    if (!res.ok) {
      errors.push({
        level: 'arena',
        toolId: tool.id,
        kind: 'invalid_spdx_expression',
        message: `Tool "${tool.id}" has invalid spdxLicense "${tool.spdxLicense}": ${res.error}`,
      });
    }
  }
  return { checked, errors };
}

export function findCueBinary() {
  const candidates = [
    'cue',
    path.join(os.homedir(), '.local', 'bin', 'cue'),
    path.join(os.homedir(), '.local', 'bin', 'cue.exe'),
  ];
  for (const bin of candidates) {
    try {
      execFileSync(bin, ['version'], { stdio: 'ignore' });
      return bin;
    } catch {
      // try next
    }
  }
  throw new Error('CUE binary not found on PATH or ~/.local/bin/cue. Install CUE v0.18.1 to run hygiene checks.');
}

/**
 * Validates a receipt JSON file or object against ontology/pipeline/pipeline.cue#PipelineReceipt.
 */
export function validateReceiptWithCue(receiptOrPath) {
  const cueBin = findCueBinary();
  let tempPath = null;
  let targetPath = null;

  if (typeof receiptOrPath === 'string') {
    targetPath = path.resolve(receiptOrPath);
  } else {
    tempPath = path.join(os.tmpdir(), `haha-receipt-${process.pid}-${Date.now()}.json`);
    fs.writeFileSync(tempPath, JSON.stringify(receiptOrPath, null, 2), 'utf8');
    targetPath = tempPath;
  }

  try {
    execFileSync(cueBin, ['vet', '-c', '-d', '#PipelineReceipt', './pipeline/pipeline.cue', targetPath], {
      cwd: ONTOLOGY_DIR,
      stdio: 'pipe',
    });
    return { ok: true };
  } catch (err) {
    const stderr = err?.stderr ? String(err.stderr).trim() : String(err?.message ?? err);
    return { ok: false, error: stderr };
  } finally {
    if (tempPath) {
      fs.rmSync(tempPath, { force: true });
    }
  }
}

/**
 * Checks Source-level pull-lag and date hygiene across source metaregistry records.
 */
export function checkSourcePullLag(sources) {
  const errors = [];
  const warnings = [];
  const list = Array.isArray(sources) ? sources : Object.values(sources ?? {});

  for (const src of list) {
    const id = src?.id ?? 'unknown';
    const modified = src?.sourceModifiedAt;
    const pulled = src?.lastPulledAt;

    if (modified && pulled && modified > pulled) {
      errors.push({
        level: 'source',
        sourceId: id,
        kind: 'pull_lag',
        message: `Source "${id}" has pull lag: sourceModifiedAt (${modified}) > lastPulledAt (${pulled})`,
      });
    } else if (src?.snapshotRef && !pulled) {
      warnings.push({
        level: 'source',
        sourceId: id,
        kind: 'unpulled_snapshot_ref',
        message: `Source "${id}" references snapshotRef ("${src.snapshotRef}") without a local pull yet (lastPulledAt omitted)`,
      });
    } else if (!pulled && modified) {
      warnings.push({
        level: 'source',
        sourceId: id,
        kind: 'unpulled_source',
        message: `Source "${id}" has sourceModifiedAt (${modified}) but has not been pulled yet (lastPulledAt omitted)`,
      });
    } else if (!pulled && src?.reconcilerScript) {
      warnings.push({
        level: 'source',
        sourceId: id,
        kind: 'unpulled_reconciler_source',
        message: `Source "${id}" declares reconcilerScript ("${src.reconcilerScript}") but has no recorded lastPulledAt`,
      });
    }
  }

  return { errors, warnings };
}

/**
 * Checks Pipeline-level and Local/Arena-level epistemic hygiene invariants on a receipt.
 */
export function checkReceiptHygiene(receipt, { validateCue = true } = {}) {
  const errors = [];
  const warnings = [];

  if (!receipt || typeof receipt !== 'object') {
    errors.push({
      level: 'pipeline',
      kind: 'invalid_receipt',
      message: 'Receipt must be a non-null JSON object',
    });
    return { ok: false, errors, warnings };
  }

  // 1. Field-ownership guard: local_only fields can NEVER be proposed for upstream overwrite
  for (const item of receipt.mapped ?? []) {
    for (const diff of item.diffs ?? []) {
      if (LOCAL_ONLY_SET.has(diff.field)) {
        if (diff.ownership === 'upstream_owned' || diff.action === 'propose_update') {
          errors.push({
            level: 'arena',
            kind: 'local_only_overwrite_attempt',
            message: `Mapped entry "${item.externalId}" -> "${item.localId}" attempts upstream overwrite of local_only field "${diff.field}" (ownership=${diff.ownership}, action=${diff.action})`,
          });
        }
      }
    }
  }

  // 2. No-auto-core guard: candidateNew entries must stay in newcomers
  for (const cand of receipt.candidateNew ?? []) {
    if (cand.suggestedPool !== 'newcomers') {
      errors.push({
        level: 'arena',
        kind: 'auto_core_promotion_attempt',
        message: `Candidate "${cand.externalId}" sets suggestedPool="${cand.suggestedPool}" (must be "newcomers")`,
      });
    }
  }

  // 3. Receipt pull-lag consistency
  if (receipt.sourceModifiedAt && receipt.lastPulledAt && receipt.sourceModifiedAt > receipt.lastPulledAt) {
    errors.push({
      level: 'source',
      sourceId: receipt.sourceId,
      kind: 'pull_lag',
      message: `Receipt for "${receipt.sourceId}" has sourceModifiedAt (${receipt.sourceModifiedAt}) > lastPulledAt (${receipt.lastPulledAt})`,
    });
  }

  // 4. Schema-drift warning for unmapped upstream YAML keys
  if (Array.isArray(receipt.unmappedKeys) && receipt.unmappedKeys.length > 0) {
    warnings.push({
      level: 'pipeline',
      kind: 'unmapped_upstream_keys',
      message: `Receipt for "${receipt.sourceId}" saw ${receipt.unmappedKeys.length} unmapped upstream key(s): ${receipt.unmappedKeys.join(', ')}`,
    });
  }

  // 5. Ambiguous matches warning
  if (Array.isArray(receipt.needsHumanReview) && receipt.needsHumanReview.length > 0) {
    warnings.push({
      level: 'pipeline',
      kind: 'needs_human_review',
      message: `Receipt for "${receipt.sourceId}" flagged ${receipt.needsHumanReview.length} item(s) for human review`,
    });
  }

  // 6. CUE closed schema validation
  if (validateCue) {
    const cueRes = validateReceiptWithCue(receipt);
    if (!cueRes.ok) {
      errors.push({
        level: 'pipeline',
        kind: 'cue_schema_violation',
        message: `CUE validation failed against ontology/pipeline/pipeline.cue:\n${cueRes.error}`,
      });
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
  };
}

function loadSourcesFromCue() {
  const cueBin = findCueBinary();
  const out = execFileSync(cueBin, ['export', './sources'], {
    cwd: ONTOLOGY_DIR,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const parsed = JSON.parse(out);
  const sources = parsed?.metaregistry?.sources;
  if (!sources || typeof sources !== 'object' || Object.keys(sources).length === 0) {
    throw new Error('Failed to load sources from ontology/sources/sources.cue (expected metaregistry.sources).');
  }
  return sources;
}

function getAllFlags(args, name) {
  const values = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === name && args[i + 1]) {
      values.push(args[i + 1]);
      i += 1;
    }
  }
  return values;
}

if (process.argv[1]) {
  const { pathToFileURL } = await import('node:url');
  if (import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    const args = process.argv.slice(2);
    const strict = args.includes('--strict');
    const explicitReceipts = getAllFlags(args, '--receipt');

    let receiptPaths = explicitReceipts.map((p) => path.resolve(p));
    if (receiptPaths.length === 0 && fs.existsSync(DEFAULT_IMPORTED_DIR)) {
      receiptPaths = fs
        .readdirSync(DEFAULT_IMPORTED_DIR)
        .filter((f) => f.endsWith('.receipt.json'))
        .sort()
        .map((f) => path.join(DEFAULT_IMPORTED_DIR, f));
    }

    const sources = loadSourcesFromCue();
    const sourceCheck = checkSourcePullLag(sources);
    const allErrors = [...sourceCheck.errors];
    const allWarnings = [...sourceCheck.warnings];

    for (const rp of receiptPaths) {
      const receipt = JSON.parse(fs.readFileSync(rp, 'utf8'));
      const res = checkReceiptHygiene(receipt, { validateCue: true });
      for (const e of res.errors) allErrors.push({ ...e, receiptPath: path.relative(REPO_ROOT, rp) });
      for (const w of res.warnings) allWarnings.push({ ...w, receiptPath: path.relative(REPO_ROOT, rp) });
    }

    let spdxLicensesChecked = 0;
    const spdxPath = DEFAULT_SPDX_PATH;
    const arenaPaths = [
      path.join(REPO_ROOT, 'src/web/generated/verificationTools.json'),
      path.join(REPO_ROOT, 'src/web/generated/modelingSystems.json'),
    ];
    if (fs.existsSync(spdxPath)) {
      const validIds = loadSpdxIdSet(spdxPath);
      for (const ap of arenaPaths) {
        if (!fs.existsSync(ap)) continue;
        const arenaData = JSON.parse(fs.readFileSync(ap, 'utf8'));
        const spdxRes = checkArenaSpdxLicenses(arenaData, validIds);
        spdxLicensesChecked += spdxRes.checked;
        allErrors.push(...spdxRes.errors);
      }
    }

    const report = {
      ok: allErrors.length === 0 && (!strict || allWarnings.length === 0),
      strict,
      sourcesChecked: Object.keys(sources).length,
      receiptsChecked: receiptPaths.length,
      spdxLicensesChecked,
      errorCount: allErrors.length,
      warningCount: allWarnings.length,
      errors: allErrors,
      warnings: allWarnings,
    };

    console.log(JSON.stringify(report, null, 2));
    if (!report.ok) {
      process.exit(1);
    }
  }
}
