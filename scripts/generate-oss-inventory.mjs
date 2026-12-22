#!/usr/bin/env node
/**
 * Generates src/web/generated/ossInventory.json dynamically from:
 *   - package.json (dependencies & devDependencies)
 *   - Installed node_modules/<pkg>/package.json (exact resolved version, license, URL)
 *   - Notable transitive packages (e.g. mermaid, @excalidraw/mermaid-to-excalidraw)
 *   - Vendored files under src/adapters/portal/vendor/
 *
 * Zero external deps, deterministic output (no volatile timestamps).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(THIS_DIR, '..');
const OUT_FILE = path.join(REPO_ROOT, 'src', 'web', 'generated', 'ossInventory.json');
const VENDOR_DIR = path.join(REPO_ROOT, 'src', 'adapters', 'portal', 'vendor');
const NOTABLE_TRANSITIVE = ['mermaid', '@excalidraw/mermaid-to-excalidraw'];

const req = createRequire(path.join(REPO_ROOT, 'package.json'));

function normalizeUrl(pkg) {
  if (typeof pkg.homepage === 'string' && /^https?:\/\//.test(pkg.homepage)) {
    return pkg.homepage;
  }
  const repo = typeof pkg.repository === 'string' ? pkg.repository : pkg.repository?.url;
  if (typeof repo === 'string') {
    const cleaned = repo
      .replace(/^git\+/, '')
      .replace(/^git:\/\//, 'https://')
      .replace(/^ssh:\/\/git@github\.com\//, 'https://github.com/')
      .replace(/\.git$/, '');
    if (/^https?:\/\//.test(cleaned)) return cleaned;
  }
  return undefined;
}

function normalizeLicense(pkg) {
  if (typeof pkg.license === 'string' && pkg.license.trim()) return pkg.license.trim();
  if (pkg.license && typeof pkg.license.type === 'string') return pkg.license.type;
  if (Array.isArray(pkg.licenses) && pkg.licenses.length > 0) {
    return pkg.licenses.map((l) => l.type || String(l)).join(' OR ');
  }
  return 'UNKNOWN';
}

async function readPkgFromDir(dir) {
  try {
    const raw = await fs.readFile(path.join(dir, 'package.json'), 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function findPackageMeta(name) {
  // 1. Direct node_modules/<name>/package.json
  const direct = await readPkgFromDir(path.join(REPO_ROOT, 'node_modules', ...name.split('/')));
  if (direct) return direct;

  // 2. Try Node resolution
  try {
    const pkgPath = req.resolve(`${name}/package.json`);
    return JSON.parse(await fs.readFile(pkgPath, 'utf8'));
  } catch {
    // 3. Fallback: scan pnpm virtual store for transitive packages
    const pnpmDir = path.join(REPO_ROOT, 'node_modules', '.pnpm');
    try {
      const entries = await fs.readdir(pnpmDir);
      const safePrefix = name.replace(/\//g, '+') + '@';
      const match = entries.filter((e) => e.startsWith(safePrefix)).sort().at(-1);
      if (match) {
        return await readPkgFromDir(path.join(pnpmDir, match, 'node_modules', ...name.split('/')));
      }
    } catch {
      // ignore if .pnpm store not present
    }
  }
  return null;
}

async function scanVendorFiles() {
  try {
    const entries = await fs.readdir(VENDOR_DIR);
    return entries
      .filter((f) => !f.endsWith('.md') && !f.endsWith('.d.ts'))
      .sort();
  } catch {
    return [];
  }
}

async function collectEntries() {
  const rootPkg = JSON.parse(await fs.readFile(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  const entries = [];

  for (const [scope, map] of [
    ['Runtime', rootPkg.dependencies ?? {}],
    ['Dev / Tooling', rootPkg.devDependencies ?? {}],
  ]) {
    for (const [name, declaredRange] of Object.entries(map).sort(([a], [b]) => a.localeCompare(b))) {
      const meta = await findPackageMeta(name);
      entries.push({
        name,
        version: meta?.version ?? declaredRange,
        license: meta ? normalizeLicense(meta) : 'UNKNOWN',
        scope,
        role: meta?.description ?? `${scope} dependency`,
        ...(meta ? (normalizeUrl(meta) ? { url: normalizeUrl(meta) } : {}) : {}),
      });
    }
  }

  for (const name of NOTABLE_TRANSITIVE) {
    const meta = await findPackageMeta(name);
    if (!meta) continue;
    entries.push({
      name,
      version: meta.version ?? 'installed',
      license: normalizeLicense(meta),
      scope: 'Transitive',
      role: meta.description ?? 'Transitive dependency',
      ...(normalizeUrl(meta) ? { url: normalizeUrl(meta) } : {}),
    });
  }

  const vendorFiles = await scanVendorFiles();
  if (vendorFiles.length > 0) {
    entries.push({
      name: 'Vendored Portal Bricks',
      version: `${vendorFiles.length} files`,
      license: 'Internal (vendored)',
      scope: 'Vendored',
      role: vendorFiles.join(', '),
    });
  }

  return {
    packageName: rootPkg.name,
    packageLicense: rootPkg.license ?? 'MIT',
    packageVersion: rootPkg.version ?? '0.0.0',
    source: 'package.json + node_modules + src/adapters/portal/vendor/',
    entries,
  };
}

const inventory = await collectEntries();
await fs.mkdir(path.dirname(OUT_FILE), { recursive: true });
await fs.writeFile(OUT_FILE, JSON.stringify(inventory, null, 2) + '\n', 'utf8');
console.log(`Generated ${path.relative(REPO_ROOT, OUT_FILE)} (${inventory.entries.length} entries).`);
