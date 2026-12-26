#!/usr/bin/env node
/**
 * Phase 5: Auto-Generated Quarantined State Catalog
 * Implements IStateCatalogPort against any indexed workspace.
 * Enforces quarantine: generated fixtures start as `unverified_seed` (or
 * `needs_mock_seed` when stateful dependencies are detected) and are NEVER
 * promoted to `verified` without a real runtime critic run.
 *
 * Usage:
 *   node scripts/ui-workbench/catalog/generate-fixtures.mjs --repo /home/antigravity/NeevSK/EdLove --ws scripts/ui-workbench/workspaces/edlove
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanManifestForProps } from './extract-props.mjs';

const __filename = fileURLToPath(import.meta.url);

export function buildCatalogFixtures({ repoRoot, manifest, limit = 40 }) {
  const scanned = scanManifestForProps(repoRoot, manifest, limit);
  const fixtures = [];
  for (const comp of scanned) {
    const baseId = comp.componentId.replace(/[^a-zA-Z0-9_-]+/g, '_');
    const isStateful = comp.statefulDeps.length > 0;
    const status = isStateful ? 'needs_mock_seed' : 'quarantined';
    const evidenceKind = isStateful ? 'needs_mock_seed' : 'unverified_seed';

    // Always emit default state
    fixtures.push({
      id: `${baseId}__default`,
      componentId: comp.componentId,
      file: comp.file,
      stateName: 'default',
      props: {},
      status,
      evidenceKind,
      statefulDeps: comp.statefulDeps,
      lastError: null,
      verifiedAt: null,
    });

    // Emit boolean state fixtures (up to 2)
    for (const flag of comp.detectedBoolStates.slice(0, 2)) {
      fixtures.push({
        id: `${baseId}__${flag}`,
        componentId: comp.componentId,
        file: comp.file,
        stateName: `${flag}=true`,
        props: { [flag]: true },
        status,
        evidenceKind,
        statefulDeps: comp.statefulDeps,
        lastError: null,
        verifiedAt: null,
      });
    }

    // Emit string-union variant fixtures (up to 3)
    const firstUnion = comp.props.find((p) => Array.isArray(p.unionValues) && p.unionValues.length >= 2);
    if (firstUnion) {
      for (const val of firstUnion.unionValues.slice(0, 3)) {
        fixtures.push({
          id: `${baseId}__${firstUnion.name}_${val}`,
          componentId: comp.componentId,
          file: comp.file,
          stateName: `${firstUnion.name}="${val}"`,
          props: { [firstUnion.name]: val },
          status,
          evidenceKind,
          statefulDeps: comp.statefulDeps,
          lastError: null,
          verifiedAt: null,
        });
      }
    }
  }

  const summary = {
    componentsScanned: scanned.length,
    totalFixtures: fixtures.length,
    quarantined: fixtures.filter((f) => f.status === 'quarantined').length,
    needsMockSeed: fixtures.filter((f) => f.status === 'needs_mock_seed').length,
    verified: fixtures.filter((f) => f.status === 'verified').length,
  };

  return {
    generatedAt: new Date().toISOString(),
    repoRoot,
    summary,
    fixtures,
  };
}

export function saveCatalog(workspaceDir, catalog) {
  const file = path.join(workspaceDir, 'catalog.json');
  fs.mkdirSync(workspaceDir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(catalog, null, 2));
  return file;
}

function getArg(args, flag, fallback) {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return fallback;
  return args[idx + 1];
}

if (process.argv[1] === __filename) {
  const args = process.argv.slice(2);
  const repoRoot = path.resolve(getArg(args, '--repo', process.cwd()));
  const wsDir = path.resolve(getArg(args, '--ws', 'scripts/ui-workbench/workspaces/edlove'));
  const limit = Number(getArg(args, '--limit', '40'));
  const manifestFile = path.join(wsDir, 'manifest.json');
  if (!fs.existsSync(manifestFile)) {
    console.error(`Missing manifest at ${manifestFile}`);
    process.exit(1);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  const catalog = buildCatalogFixtures({ repoRoot, manifest, limit });
  const outFile = saveCatalog(wsDir, catalog);
  console.log(JSON.stringify({ ok: true, outFile, summary: catalog.summary, sample: catalog.fixtures.slice(0, 6) }, null, 2));
}
