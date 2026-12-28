import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Plugin } from 'vite';
import { PlacidImportCodec } from '../adapters/codecs/PlacidImportCodec.js';
import { isGraphDoc } from '../core/payloads.js';
import { RepoScanError, scanLocalRepo } from '../idp/scanRepo.js';

const REPO_MARKERS = ['package.json', 'pyproject.toml', 'pubspec.yaml', '.git'];
const placidCodec = new PlacidImportCodec();

export interface AllowedToolSpec {
  cmd: string;
  args: string[];
  cwdRelative: string;
  cwdEnvVar?: string;
  label: string;
}

export const ALLOWLISTED_ROLE_TOOLS: Record<string, AllowedToolSpec> = {
  'dev:tsc-check': {
    cmd: process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
    args: ['run', 'check-types'],
    cwdRelative: '.',
    label: 'TypeScript Check',
  },
  'qa:vitest': {
    cmd: process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
    args: ['exec', 'vitest', 'run', 'tests/placid.cycle.test.ts', 'tests/placid.lattice.test.ts', 'tests/purity.test.ts'],
    cwdRelative: '.',
    label: 'Vitest Suites',
  },
  'arch:depcruise-archunit': {
    cmd: process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
    args: ['exec', 'vitest', 'run', 'tests/arch/arch.dual.test.ts'],
    cwdRelative: '.',
    label: 'ArchUnit & depcruise',
  },
  'arch:purity-gate': {
    cmd: process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
    args: ['exec', 'vitest', 'run', 'tests/purity.test.ts'],
    cwdRelative: '.',
    label: 'Zero-Dep Purity Gate',
  },
  'dev:placid-scip': {
    cmd: process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
    args: ['run', 'extract'],
    cwdRelative: '../placid',
    cwdEnvVar: 'HAHA_PLACID_REPO',
    label: 'SCIP Code Extract',
  },
};

export async function runAllowlistedTool(toolId: string): Promise<{
  ok: boolean;
  toolId: string;
  label: string;
  exitCode: number;
  durationMs: number;
  summary: string;
  outputTail: string;
}> {
  const spec = ALLOWLISTED_ROLE_TOOLS[toolId];
  if (!spec) {
    throw new Error(`Tool "${toolId}" is not allowlisted for live execution. Allowed: ${Object.keys(ALLOWLISTED_ROLE_TOOLS).join(', ')}`);
  }
  const rawCwd = spec.cwdEnvVar && process.env[spec.cwdEnvVar]?.trim()
    ? process.env[spec.cwdEnvVar]!.trim()
    : spec.cwdRelative;
  const cwd = path.resolve(process.cwd(), rawCwd);
  const started = Date.now();
  try {
    const stat = await fs.stat(cwd);
    if (!stat.isDirectory()) {
      const durationMs = Date.now() - started;
      return {
        ok: false,
        toolId,
        label: spec.label,
        exitCode: -1,
        durationMs,
        summary: `${spec.label} skipped: target path is not a directory (${rawCwd})`,
        outputTail: spec.cwdEnvVar
          ? `Hint: Point ${spec.cwdEnvVar} to a valid repo directory.`
          : `Expected directory at ${rawCwd}.`,
      };
    }
  } catch {
    const durationMs = Date.now() - started;
    return {
      ok: false,
      toolId,
      label: spec.label,
      exitCode: -1,
      durationMs,
      summary: `${spec.label} skipped: directory not found (${rawCwd})`,
      outputTail: spec.cwdEnvVar
        ? `Hint: Clone the sibling repo at ${rawCwd} or set ${spec.cwdEnvVar} to its path.`
        : `Directory not found: ${rawCwd}.`,
    };
  }
  return new Promise((resolve) => {
    const child = spawn(spec.cmd, spec.args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    const chunks: string[] = [];
    let killed = false;
    const timer = setTimeout(() => {
      killed = true;
      child.kill('SIGTERM');
    }, 90000);
    const push = (buf: Buffer) => {
      chunks.push(buf.toString('utf8'));
      if (chunks.length > 80) chunks.shift();
    };
    child.stdout.on('data', push);
    child.stderr.on('data', push);
    child.on('error', (err) => {
      clearTimeout(timer);
      const durationMs = Date.now() - started;
      resolve({
        ok: false,
        toolId,
        label: spec.label,
        exitCode: -1,
        durationMs,
        summary: `${spec.label} failed to spawn (${durationMs}ms): ${err.message}`,
        outputTail: err.message,
      });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      const exitCode = code ?? -1;
      const durationMs = Date.now() - started;
      const tail = chunks.join('').trim().slice(-1200);
      const ok = !killed && exitCode === 0;
      resolve({
        ok,
        toolId,
        label: spec.label,
        exitCode,
        durationMs,
        summary: killed
          ? `${spec.label} timed out after ${durationMs}ms`
          : `${spec.label} ${ok ? 'passed' : `failed (exit ${exitCode})`} in ${durationMs}ms`,
        outputTail: tail,
      });
    });
  });
}

async function loadPlacidSnapshots(targetPath: string, requestedFile?: string) {
  const repoDir = path.resolve(process.cwd(), targetPath || '.');
  const graphDir = path.join(repoDir, '.tmp', 'graph-output');
  let entries: string[] = [];
  try {
    const dirEntries = await fs.readdir(graphDir, { withFileTypes: true });
    entries = dirEntries
      .filter((e) => e.isFile() && e.name.endsWith('.json') && !e.name.endsWith('.provenance.json'))
      .map((e) => e.name)
      .sort();
  } catch {
    return {
      repoPath: normalizeDisplayPath(repoDir),
      graphDir: normalizeDisplayPath(graphDir),
      availableFiles: [] as string[],
      activeFile: null as string | null,
      doc: null,
      provenance: null,
      hints: [
        `No extracted graphs found in ${normalizeDisplayPath(path.relative(process.cwd(), graphDir) || '.tmp/graph-output')}.`,
        'Run "pnpm run extract" inside the target placid repo first.',
      ],
    };
  }

  const safeRequested =
    requestedFile && !requestedFile.includes('/') && !requestedFile.includes('\\') && !requestedFile.includes('..')
      ? requestedFile
      : undefined;
  const activeFile = safeRequested && entries.includes(safeRequested) ? safeRequested : entries[0] ?? null;

  if (!activeFile) {
    return {
      repoPath: normalizeDisplayPath(repoDir),
      graphDir: normalizeDisplayPath(graphDir),
      availableFiles: entries,
      activeFile: null,
      doc: null,
      provenance: null,
      hints: ['Run "pnpm run extract" inside the target placid repo to generate graph-*.json.'],
    };
  }

  const rawGraph = await fs.readFile(path.join(graphDir, activeFile), 'utf8');
  if (!placidCodec.canDecode(rawGraph)) {
    throw new Error(`File "${activeFile}" is not a recognized Placid graph or pack JSON.`);
  }
  const doc = placidCodec.decode(rawGraph, {
    id: activeFile.replace(/\.json$/, ''),
    originPath: normalizeDisplayPath(path.relative(process.cwd(), path.join(graphDir, activeFile))),
  });

  let provenance: Record<string, unknown> | null = null;
  const provFile = activeFile.replace(/\.json$/, '.provenance.json');
  try {
    const rawProv = await fs.readFile(path.join(graphDir, provFile), 'utf8');
    provenance = JSON.parse(rawProv) as Record<string, unknown>;
  } catch {
    // optional provenance manifest
  }

  return {
    repoPath: normalizeDisplayPath(repoDir),
    graphDir: normalizeDisplayPath(graphDir),
    availableFiles: entries,
    activeFile,
    nodeCount: isGraphDoc(doc) ? doc.payload.nodes.length : 0,
    edgeCount: isGraphDoc(doc) ? doc.payload.edges.length : 0,
    doc,
    provenance,
  };
}

async function isRepoDir(dir: string): Promise<boolean> {
  try {
    const st = await fs.stat(dir);
    if (!st.isDirectory()) return false;
    for (const marker of REPO_MARKERS) {
      try {
        await fs.access(path.join(dir, marker));
        return true;
      } catch {
        // continue checking markers
      }
    }
    return false;
  } catch {
    return false;
  }
}

function normalizeDisplayPath(absPath: string): string {
  return absPath.replace(/\\/g, '/');
}

async function detectPresetRepos(): Promise<Array<{ id: string; label: string; path: string }>> {
  const cwd = path.resolve(process.cwd());
  const candidates = new Set<string>([cwd]);

  const envRoots = process.env.HAHA_REPO_ROOTS;
  if (envRoots) {
    for (const raw of envRoots.split(path.delimiter)) {
      const trimmed = raw.trim();
      if (trimmed) candidates.add(path.resolve(trimmed));
    }
  }

  // Discover immediate sibling repositories dynamically (cross-OS, zero hardcoded paths).
  const parent = path.dirname(cwd);
  if (parent !== cwd) {
    try {
      const entries = await fs.readdir(parent, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
        candidates.add(path.join(parent, entry.name));
      }
    } catch {
      // ignore unreadable parent directory
    }
  }

  const out: Array<{ id: string; label: string; path: string }> = [];
  for (const dir of candidates) {
    if (await isRepoDir(dir)) {
      const name = path.basename(dir) || dir;
      out.push({
        id: name,
        label: dir === cwd ? `${name} (current)` : name,
        path: dir === cwd ? '.' : normalizeDisplayPath(path.relative(cwd, dir)),
      });
    }
  }
  return out;
}

/**
 * Built-in local IDP API middleware mounted directly inside HAHA's own Vite dev & preview server.
 * Zero dependency on an external Portal server or hardcoded machine paths.
 */
export function hahaRepoApiPlugin(): Plugin {
  const handler = async (
    req: { url?: string },
    res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: string) => void },
    next: () => void
  ) => {
    const rawUrl = req.url ?? '';
    if (!rawUrl.startsWith('/api/haha/')) {
      next();
      return;
    }
    const u = new URL(rawUrl, 'http://127.0.0.1');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    try {
      if (u.pathname === '/api/haha/repos') {
        const repos = await detectPresetRepos();
        res.statusCode = 200;
        res.end(JSON.stringify({ repos, cwd: normalizeDisplayPath(process.cwd()) }));
        return;
      }
      if (u.pathname === '/api/haha/idp') {
        const target = u.searchParams.get('path')?.trim() || '.';
        const report = await scanLocalRepo(target);
        res.statusCode = 200;
        res.end(JSON.stringify(report));
        return;
      }
      if (u.pathname === '/api/haha/placid') {
        const target = u.searchParams.get('path')?.trim() || '../placid';
        const file = u.searchParams.get('file')?.trim() || undefined;
        const payload = await loadPlacidSnapshots(target, file);
        res.statusCode = 200;
        res.end(JSON.stringify(payload));
        return;
      }
      if (u.pathname === '/api/haha/placid/run-tool') {
        const toolId = u.searchParams.get('toolId')?.trim() || '';
        const receipt = await runAllowlistedTool(toolId);
        res.statusCode = 200;
        res.end(JSON.stringify(receipt));
        return;
      }
      res.statusCode = 404;
      res.end(
        JSON.stringify({
          error: `Unknown endpoint ${u.pathname}`,
          code: 'ENDPOINT_NOT_FOUND',
          hints: [
            'Available endpoints: /api/haha/repos, /api/haha/idp?path=., /api/haha/placid?path=../placid, /api/haha/placid/run-tool?toolId=qa:vitest',
          ],
        })
      );
    } catch (err) {
      if (err instanceof RepoScanError) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: err.message, code: err.code, hints: err.hints }));
        return;
      }
      res.statusCode = 400;
      res.end(
        JSON.stringify({
          error: err instanceof Error ? err.message : String(err),
          code: 'SCAN_FAILED',
          hints: [
            'Use a relative path like "." or "../sibling-repo".',
            'Or consume "@intuitui-labs/haha-workbench/idp" directly from a Node script.',
          ],
        })
      );
    }
  };

  return {
    name: 'haha-repo-api',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}
