import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const FORBIDDEN = [
  'react',
  'react-dom',
  '@xyflow/react',
  '@excalidraw/excalidraw',
  'elkjs',
  'zod',
  '@modelcontextprotocol',
  'yaml',
  'node:fs',
  'node:path',
  'node:http',
];

async function listJsFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await listJsFiles(full)));
    else if (e.name.endsWith('.js')) out.push(full);
  }
  return out;
}

describe('tree-shaking & zero-dep purity gate (built dist/)', () => {
  it('core, ports, qca-sets, and oscillators pull ZERO UI/layout/schema/Node deps', async () => {
    const pureDirs = [
      path.resolve('dist/core'),
      path.resolve('dist/ports'),
      path.resolve('dist/cartridges/qca-sets'),
      path.resolve('dist/cartridges/oscillators'),
      path.resolve('dist/cartridges/cybernetics-frame'),
      path.resolve('dist/cartridges/generic'),
      path.resolve('dist/cartridges/ontology-dag'),
      path.resolve('dist/cartridges/placid-sdlc'),
      path.resolve('dist/cartridges/idp-portal'),
    ];
    for (const dir of pureDirs) {
      let files: string[];
      try {
        files = await listJsFiles(dir);
      } catch {
        throw new Error(
          `Built output missing at ${path.relative(process.cwd(), dir) || dir}. Hint: run "pnpm run build:lib" before "pnpm test".`
        );
      }
      expect(files.length).toBeGreaterThan(0);
      for (const f of files) {
        const src = await fs.readFile(f, 'utf8');
        for (const banned of FORBIDDEN) {
          const rx = new RegExp(`from\\s+['"]${banned.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:/|['"])`);
          expect(rx.test(src), `Forbidden import "${banned}" found in ${f}`).toBe(false);
        }
      }
    }
  });
});
