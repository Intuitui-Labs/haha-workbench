import fs from 'node:fs/promises';
import path from 'node:path';
import type { Plugin } from 'vite';
import { scanLocalRepo } from '../idp/scanRepo.js';

const PRESET_ROOTS = [
  'c:/projects/haha-workbench',
  'c:/projects/placid',
  'c:/projects/rn-terrain',
  'c:/projects/packages/form-builder-engine',
  'c:/projects/packages/openeval',
  'c:/x',
];

async function detectPresetRepos(): Promise<Array<{ id: string; label: string; path: string }>> {
  const out: Array<{ id: string; label: string; path: string }> = [];
  for (const p of PRESET_ROOTS) {
    try {
      const st = await fs.stat(p);
      if (st.isDirectory()) {
        out.push({ id: path.basename(p), label: path.basename(p), path: p });
      }
    } catch {
      // skip missing
    }
  }
  return out;
}

/**
 * Built-in local IDP API middleware mounted directly inside HAHA's own Vite dev & preview server.
 * Zero dependency on an external Portal server running on :4242!
 */
export function hahaRepoApiPlugin(): Plugin {
  const handler = async (req: { url?: string }, res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: string) => void }, next: () => void) => {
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
        res.end(JSON.stringify({ repos }));
        return;
      }
      if (u.pathname === '/api/haha/idp') {
        const target = u.searchParams.get('path') || process.cwd();
        const report = await scanLocalRepo(target);
        res.statusCode = 200;
        res.end(JSON.stringify(report));
        return;
      }
      res.statusCode = 404;
      res.end(JSON.stringify({ error: `Unknown endpoint ${u.pathname}` }));
    } catch (err) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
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
