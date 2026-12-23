import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const ONTOLOGY_DIR = path.join(REPO_ROOT, 'ontology');
const ALLOWED_SYNTHETIC_SOURCES = new Set(['local-seed', 'spdx-expected']);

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
  throw new Error('CUE binary not found on PATH or ~/.local/bin/cue. Install CUE v0.18.1 to run sensemaking checks.');
}

/**
 * Validates a sensemaking bundle object or JSON path against ontology/sensemaking/sensemaking.cue#SensemakingBundle.
 */
export function validateSensemakingWithCue(bundleOrPath) {
  const cueBin = findCueBinary();
  let tempPath = null;
  let targetPath = null;

  if (typeof bundleOrPath === 'string') {
    targetPath = path.resolve(bundleOrPath);
  } else {
    tempPath = path.join(os.tmpdir(), `haha-sense-${process.pid}-${Date.now()}.json`);
    fs.writeFileSync(tempPath, JSON.stringify(bundleOrPath, null, 2), 'utf8');
    targetPath = tempPath;
  }

  try {
    execFileSync(cueBin, ['vet', '-c', '-d', '#SensemakingBundle', './sensemaking/sensemaking.cue', targetPath], {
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
 * Pure DFS directed cycle detector for a single typed edge relation.
 */
export function findDirectedCycles(edges, edgeType) {
  const adj = new Map();
  for (const e of edges ?? []) {
    if (e.type !== edgeType) continue;
    const list = adj.get(e.from) ?? [];
    list.push(e.to);
    adj.set(e.from, list);
  }

  const state = new Map(); // 0=unvisited, 1=visiting, 2=done
  const stack = [];
  const cycles = [];

  function dfs(node) {
    state.set(node, 1);
    stack.push(node);
    for (const next of adj.get(node) ?? []) {
      const s = state.get(next) ?? 0;
      if (s === 1) {
        const startIdx = stack.indexOf(next);
        cycles.push([...stack.slice(startIdx), next]);
      } else if (s === 0) {
        dfs(next);
      }
    }
    stack.pop();
    state.set(node, 2);
  }

  for (const node of [...adj.keys()].sort()) {
    if ((state.get(node) ?? 0) === 0) {
      dfs(node);
    }
  }

  return cycles;
}

/**
 * Loads committed pipeline receipts from ontology/imported/*.receipt.json (4A mechanical layer).
 */
export function loadImportedReceipts(importedDir = path.join(ONTOLOGY_DIR, 'imported')) {
  if (!fs.existsSync(importedDir)) return [];
  return fs
    .readdirSync(importedDir)
    .filter((f) => f.endsWith('.receipt.json'))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(importedDir, f), 'utf8')));
}

/**
 * Computes the honest 4-Function Epistemic Scorecard splitting:
 *   - 4A (Mechanical reconciliation on the Function 3 pipeline seam — zero human typing)
 *   - 4B (Contextual sensemaking — sparse, decision-driven; NEVER scored as X/80 catalog entries)
 */
export function computeFourFunctionSummary({ sensemaking, arena, metaReg, receipts = loadImportedReceipts() }) {
  const tools = Object.values(arena?.tools ?? {});
  const sources = Object.values(metaReg?.sources ?? {});
  const conflicts = Object.values(sensemaking?.conflicts ?? {});
  const tradeoffs = Object.values(sensemaking?.tradeoffs ?? {});
  const traces = Object.values(sensemaking?.traces ?? {});

  const totalTools = tools.length;
  const withD1ToD5 = tools.filter((t) => t.d1Arena && t.d2Family && Array.isArray(t.d3Paradigms) && t.d3Paradigms.length > 0 && t.depth).length;
  const withPoolAndMaturity = tools.filter((t) => t.pool && t.maturity).length;

  const totalSources = sources.length;
  const verifiedSources = sources.filter((s) => s.rationaleStatus === 'verified').length;
  const withDoesNotCover = sources.filter((s) => Array.isArray(s.doesNotCover) && s.doesNotCover.length > 0).length;

  const pulledSources = sources.filter((s) => Boolean(s.lastPulledAt)).length;
  const linkedTools = tools.filter((t) => Array.isArray(t.externalRefs) && t.externalRefs.some((r) => r.status !== 'excluded')).length;

  const toolIdSet = new Set(tools.map((t) => t.id));
  const arenaReceipts = arena?.d1Id ? receipts.filter((r) => !r.arenaId || r.arenaId === arena.d1Id) : receipts;
  const autoProvAll = arenaReceipts.flatMap((r) => r.autoProvenance ?? []);
  const autoConflictsAll = arenaReceipts.flatMap((r) => r.openConflicts ?? []);
  const toolsWithAutoProvenance = new Set(autoProvAll.map((p) => p.subjectId).filter((id) => toolIdSet.has(id))).size;

  const openManualConflicts = conflicts.filter((c) => c.status === 'open').length;
  const resolvedConflicts = conflicts.length - openManualConflicts;
  const verifiedTradeoffs = tradeoffs.filter((t) => t.rationaleStatus === 'verified').length;

  const ratio = (num, den) => (den === 0 ? 0 : Number((num / den).toFixed(4)));

  return {
    arenaId: sensemaking?.arenaId ?? arena?.d1Id ?? 'unknown',
    recordedAt: sensemaking?.recordedAt ?? arena?.recordedAt ?? 'unknown',
    what: {
      totalTools,
      withD1ToD5,
      withPoolAndMaturity,
      coverageRatio: ratio(withD1ToD5, totalTools),
    },
    where: {
      totalSources,
      verifiedSources,
      withDoesNotCover,
      coverageRatio: ratio(withDoesNotCover, totalSources),
    },
    how: {
      totalSources,
      pulledSources,
      linkedTools,
      linkRatio: ratio(linkedTools, totalTools),
      note: 'Fetching declared externalRefs differs from discovering unknown tools/sources.',
    },
    reconciliation4A: {
      receiptsScanned: arenaReceipts.length,
      autoProvenanceCount: autoProvAll.length,
      autoOpenConflictsCount: autoConflictsAll.length,
      toolsWithAutoProvenance,
      linkedToolProvenanceRatio: ratio(toolsWithAutoProvenance, linkedTools),
    },
    sensemaking4B: {
      activeTradeoffCards: tradeoffs.length,
      verifiedTradeoffs,
      reasoningTraces: traces.length,
      resolvedConflicts,
      openManualConflicts,
      note: 'Sparse by design — decision-driven records, never scored as X/N catalog entries.',
    },
  };
}

/**
 * Enforces cross-file referential integrity, Belnap consistency (R12), and acyclic edge invariants.
 */
export function checkSensemakingInvariants({ sensemaking, arena, metaReg, receipts = loadImportedReceipts() }) {
  const errors = [];
  const warnings = [];

  const validSubjects = new Set([
    ...Object.keys(arena?.tools ?? {}),
    ...Object.keys(metaReg?.sources ?? {}),
  ]);
  const validSources = new Set(Object.keys(metaReg?.sources ?? {}));

  const claims = Object.values(sensemaking?.claims ?? {});
  const conflicts = Object.values(sensemaking?.conflicts ?? {});
  const tradeoffs = Object.values(sensemaking?.tradeoffs ?? {});

  // 1. Track open conflicts by (subjectId, field) for Belnap consistency
  const openConflictKeys = new Map();
  for (const cf of conflicts) {
    if (!validSubjects.has(cf.subjectId)) {
      errors.push({ kind: 'dangling_subject', message: `Conflict "${cf.id}" references unknown subjectId "${cf.subjectId}"` });
    }
    for (const pos of cf.positions ?? []) {
      if (!validSources.has(pos.sourceId) && !ALLOWED_SYNTHETIC_SOURCES.has(pos.sourceId)) {
        errors.push({ kind: 'dangling_source', message: `Conflict "${cf.id}" position references unknown sourceId "${pos.sourceId}"` });
      }
    }
    if (cf.status === 'open') {
      const key = `${cf.subjectId}::${cf.field}`;
      openConflictKeys.set(key, cf.id);
      warnings.push({ kind: 'open_conflict', message: `Open conflict "${cf.id}" on (${cf.subjectId}, ${cf.field})` });
    }
  }

  // 2. Validate claims (refs + Belnap rule: no supported claim colliding with an open conflict)
  for (const cl of claims) {
    if (!validSubjects.has(cl.subjectId)) {
      errors.push({ kind: 'dangling_subject', message: `Claim "${cl.id}" references unknown subjectId "${cl.subjectId}"` });
    }
    if (!validSources.has(cl.sourceId) && !ALLOWED_SYNTHETIC_SOURCES.has(cl.sourceId)) {
      errors.push({ kind: 'dangling_source', message: `Claim "${cl.id}" references unknown sourceId "${cl.sourceId}"` });
    }
    const key = `${cl.subjectId}::${cl.field}`;
    if (cl.epistemicState === 'supported' && openConflictKeys.has(key)) {
      errors.push({
        kind: 'belnap_conflict_collision',
        message: `Claim "${cl.id}" marks (${cl.subjectId}, ${cl.field}) as "supported" while open conflict "${openConflictKeys.get(key)}" exists`,
      });
    }
  }

  // 3. Validate trade-off cards
  for (const tr of tradeoffs) {
    const candSet = new Set(tr.candidates ?? []);
    for (const cand of candSet) {
      if (!validSubjects.has(cand)) {
        errors.push({ kind: 'dangling_subject', message: `Tradeoff "${tr.id}" references unknown candidate "${cand}"` });
      }
    }
    for (const dim of tr.dimensions ?? []) {
      if (dim.winner && !candSet.has(dim.winner)) {
        errors.push({
          kind: 'invalid_tradeoff_winner',
          message: `Tradeoff "${tr.id}" dimension "${dim.name}" names winner "${dim.winner}" not in candidates`,
        });
      }
    }
  }

  // 4. Directed cycle check on superseded_by and variant_of
  for (const edgeType of ['superseded_by', 'variant_of']) {
    for (const cycle of findDirectedCycles(arena?.edges ?? [], edgeType)) {
      errors.push({
        kind: 'edge_cycle',
        edgeType,
        message: `Cyclic "${edgeType}" chain detected: ${cycle.join(' -> ')}`,
      });
    }
  }

  const fourFunctions = computeFourFunctionSummary({ sensemaking, arena, metaReg, receipts });

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    fourFunctions,
  };
}

function loadCueExport(cueBin, target, expr) {
  const out = execFileSync(cueBin, ['export', target, '-e', expr], {
    cwd: ONTOLOGY_DIR,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return JSON.parse(out);
}

if (process.argv[1]) {
  const { pathToFileURL } = await import('node:url');
  if (import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    const strict = process.argv.slice(2).includes('--strict');
    const cueBin = findCueBinary();
    execFileSync(cueBin, ['vet', '-c', './...'], { cwd: ONTOLOGY_DIR, stdio: 'pipe' });

    const sensemaking = loadCueExport(cueBin, './sensemaking', 'sensemaking');
    const arena = loadCueExport(cueBin, './arenas/verification-tools.cue', 'arena');
    const metaReg = loadCueExport(cueBin, './sources/sources.cue', 'metaregistry');
    const receipts = loadImportedReceipts();

    const result = checkSensemakingInvariants({ sensemaking, arena, metaReg, receipts });
    const report = {
      ok: result.ok && (!strict || result.warnings.length === 0),
      strict,
      errorCount: result.errors.length,
      warningCount: result.warnings.length,
      errors: result.errors,
      warnings: result.warnings,
      fourFunctions: result.fourFunctions,
    };

    console.log(JSON.stringify(report, null, 2));
    if (!report.ok) {
      process.exit(1);
    }
  }
}
