import fs from 'node:fs/promises';
import path from 'node:path';
import type { Plugin } from 'vite';
import { RepoScanError, scanLocalRepo } from '../idp/scanRepo.js';

const REPO_MARKERS = ['package.json', 'pyproject.toml', 'pubspec.yaml', '.git'];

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
      res.statusCode = 404;
      res.end(
        JSON.stringify({
          error: `Unknown endpoint ${u.pathname}`,
          code: 'ENDPOINT_NOT_FOUND',
          hints: ['Available endpoints: /api/haha/repos, /api/haha/idp?path=.'],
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
