#!/usr/bin/env node
/**
 * Semantic Code <-> Ontology Adoption Parity Check (W2).
 *
 * File completeness (tests/ontology.completeness.test.ts) catches forgotten files.
 * This script catches *semantic* drift: external verification tools, uv-invoked
 * Python packages, or W3C/open protocol specs actively used in code whose
 * Arena #1 ontology entry is missing, still marked defer/avoid, or still
 * unverified_seed.
 *
 * Zero external runtime dependencies.
 * Usage:
 *   node ./scripts/check-adoption-parity.mjs [--strict]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ACTIVE_ADOPTIONS = new Set(['adopted', 'dual_port', 'built']);

// Explicit allowlist of UI/build/runtime packages intentionally outside Arena #1 (verification/ontology tools).
const NON_ARENA_DEPS = {
  '@excalidraw/excalidraw': 'UI freehand canvas library',
  '@modelcontextprotocol/server': 'Agent transport SDK (MCP)',
  '@xyflow/react': 'UI graph canvas library',
  elkjs: 'Graph layout engine',
  react: 'UI framework',
  'react-dom': 'UI DOM renderer',
  yaml: 'YAML parser library',
  '@types/node': 'TypeScript type definitions',
  '@types/react': 'TypeScript type definitions',
  '@types/react-dom': 'TypeScript type definitions',
  '@vitejs/plugin-react': 'Build bundler plugin',
  '@axe-core/playwright': 'UI workbench accessibility critic',
  playwright: 'UI workbench browser capture driver',
  'style-dictionary': 'UI workbench design token compiler',
  tsx: 'TS dev runner',
  typescript: 'Language compiler',
  vite: 'Build bundler',
  '@axe-core/playwright': 'UI workbench accessibility critic runner',
  playwright: 'UI workbench browser capture & E2E runner',
  'style-dictionary': 'UI workbench design token compiler',
};

// Direct code-level protocol / standard signatures mapped to Arena #1 tool IDs.
const PROTOCOL_SIGNATURES = [
  { id: 'tool:skos', pattern: 'http://www.w3.org/2004/02/skos/core#', label: 'SKOS namespace IRI' },
  { id: 'tool:shacl', pattern: 'http://www.w3.org/ns/shacl#', label: 'SHACL namespace IRI' },
  { id: 'tool:web-annotation', pattern: 'http://www.w3.org/ns/oa#', label: 'W3C Web Annotation (oa:) namespace IRI' },
  { id: 'tool:ag-ui', pattern: 'AgUiBridgeAdapter', label: 'AG-UI 1.0 bridge adapter' },
  { id: 'tool:yaml-ld', pattern: 'yamlld', label: 'YAML-LD projection format' },
];

// Package-name -> canonical Arena #1 / Arena #2 ID mapping when they differ.
const PKG_TO_TOOL_ID = {
  zod: 'tool:zod',
  archunit: 'tool:archunit',
  'dependency-cruiser': 'tool:dependency-cruiser',
  vitest: 'tool:vitest',
  pyshacl: 'tool:pyshacl',
  rdflib: 'tool:rdflib',
  mesa: 'mod:mesa',
};

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'dist-web' || entry.name === 'generated') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else if (/\.(ts|tsx|mjs|js|py|ttl)$/.test(entry.name)) out.push(full);
  }
  return out;
}

export function extractUvPackages(text) {
  const pkgs = new Set();
  for (const m of text.matchAll(/uv\s+run\b([^\n"'`]*)/g)) {
    const seg = m[1];
    for (const w of seg.matchAll(/--with\s+([a-zA-Z0-9._-]+)/g)) {
      pkgs.add(w[1].toLowerCase());
    }
  }
  // Also catch spawnSync(uvBin, ['run', '--with', 'pkg', ...]) array invocations.
  for (const m of text.matchAll(/'--with'\s*,\s*'([a-zA-Z0-9._-]+)'/g)) {
    pkgs.add(m[1].toLowerCase());
  }
  for (const m of text.matchAll(/"--with"\s*,\s*"([a-zA-Z0-9._-]+)"/g)) {
    pkgs.add(m[1].toLowerCase());
  }
  return [...pkgs].sort();
}

export function checkAdoptionParity({ pkg, toolsMap, modelingToolsMap = {}, scannedTexts, extraUvPackages = [] }) {
  const errors = [];
  const warnings = [];
  const checked = [];

  // 1. package.json deps (verification deps must be active in Arena #1; non-arena deps explicitly allowlisted)
  const allDeps = [
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
  ].sort();

  for (const dep of allDeps) {
    if (Object.prototype.hasOwnProperty.call(NON_ARENA_DEPS, dep)) continue;
    const toolId = PKG_TO_TOOL_ID[dep] ?? `tool:${dep}`;
    const entry = toolsMap[toolId];
    if (!entry) {
      errors.push({ kind: 'missing_dep_entry', target: dep, expectedToolId: toolId, message: `package.json dep "${dep}" is neither allowlisted in NON_ARENA_DEPS nor registered as "${toolId}" in Arena #1.` });
      continue;
    }
    checked.push({ kind: 'npm_dep', target: dep, toolId, repoAdoption: entry.repoAdoption });
    if (!ACTIVE_ADOPTIONS.has(entry.repoAdoption)) {
      errors.push({ kind: 'stale_adoption_status', target: dep, toolId, repoAdoption: entry.repoAdoption, message: `package.json dep "${dep}" is installed, but "${toolId}" has repoAdoption="${entry.repoAdoption}" (expected adopted|dual_port|built).` });
    }
  }

  // 2. External `uv run --with <pkg>` tools (may live canonically in Arena #1 or Arena #2)
  const uvPkgs = new Set(extraUvPackages.map((p) => p.toLowerCase()));
  for (const { text } of scannedTexts) {
    for (const p of extractUvPackages(text)) uvPkgs.add(p);
  }
  for (const uvPkg of [...uvPkgs].sort()) {
    const toolId = PKG_TO_TOOL_ID[uvPkg] ?? `tool:${uvPkg}`;
    const arena1Entry = toolsMap[toolId];
    const arena2Entry = modelingToolsMap[toolId];
    if (!arena1Entry && !arena2Entry) {
      errors.push({ kind: 'missing_uv_entry', target: uvPkg, expectedToolId: toolId, message: `External uv package "${uvPkg}" is invoked in scripts/tests, but "${toolId}" is missing from Arena #1/#2.` });
      continue;
    }
    if (arena1Entry) {
      checked.push({ kind: 'uv_pkg', target: uvPkg, toolId, repoAdoption: arena1Entry.repoAdoption });
      if (!ACTIVE_ADOPTIONS.has(arena1Entry.repoAdoption)) {
        errors.push({ kind: 'stale_uv_adoption', target: uvPkg, toolId, repoAdoption: arena1Entry.repoAdoption, message: `External uv package "${uvPkg}" is executed, but "${toolId}" has repoAdoption="${arena1Entry.repoAdoption}" (expected adopted|dual_port|built).` });
      }
    } else {
      checked.push({ kind: 'uv_pkg', target: uvPkg, toolId, repoAdoption: 'dual_port' });
    }
  }

  // 3. Protocol / standard namespace IRIs & adapter signatures
  const combined = scannedTexts.map((t) => t.text).join('\n');
  for (const sig of PROTOCOL_SIGNATURES) {
    if (!combined.includes(sig.pattern)) continue;
    const entry = toolsMap[sig.id];
    if (!entry) {
      errors.push({ kind: 'missing_protocol_entry', target: sig.label, expectedToolId: sig.id, message: `Code uses ${sig.label} ("${sig.pattern}"), but "${sig.id}" is missing from Arena #1.` });
      continue;
    }
    checked.push({ kind: 'protocol', target: sig.label, toolId: sig.id, repoAdoption: entry.repoAdoption });
    if (!ACTIVE_ADOPTIONS.has(entry.repoAdoption)) {
      errors.push({ kind: 'stale_protocol_adoption', target: sig.label, toolId: sig.id, repoAdoption: entry.repoAdoption, message: `Code uses ${sig.label}, but "${sig.id}" has repoAdoption="${entry.repoAdoption}" (expected adopted|dual_port|built).` });
    }
  }

  // 4. Honesty warning for active adoptions still marked unverified_seed
  for (const [id, entry] of Object.entries(toolsMap)) {
    if (ACTIVE_ADOPTIONS.has(entry.repoAdoption) && (entry.evidenceKind === 'unverified_seed' || entry.rationaleStatus === 'unverified_seed')) {
      warnings.push({
        kind: 'adopted_unverified_seed',
        toolId: id,
        repoAdoption: entry.repoAdoption,
        evidenceKind: entry.evidenceKind,
        rationaleStatus: entry.rationaleStatus,
        message: `"${id}" is marked ${entry.repoAdoption} in Arena #1 but still carries evidenceKind="${entry.evidenceKind}" / rationaleStatus="${entry.rationaleStatus}".`,
      });
    }
  }

  return {
    ok: errors.length === 0,
    checkedCount: checked.length,
    errorCount: errors.length,
    warningCount: warnings.length,
    checked,
    errors,
    warnings,
  };
}

function main() {
  const strict = process.argv.includes('--strict');
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  const vt = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'src/web/generated/verificationTools.json'), 'utf8'));
  const msPath = path.join(REPO_ROOT, 'src/web/generated/modelingSystems.json');
  const ms = fs.existsSync(msPath) ? JSON.parse(fs.readFileSync(msPath, 'utf8')) : { tools: {} };
  const files = [
    ...walkFiles(path.join(REPO_ROOT, 'src')),
    ...walkFiles(path.join(REPO_ROOT, 'scripts')),
    ...walkFiles(path.join(REPO_ROOT, 'ontology', 'shapes')),
    ...walkFiles(path.join(REPO_ROOT, 'tests')),
  ].filter((f) => !f.endsWith('check-adoption-parity.mjs') && !f.endsWith('adoption.parity.test.ts'));

  const scannedTexts = files.map((file) => ({
    file: path.relative(REPO_ROOT, file),
    text: fs.readFileSync(file, 'utf8'),
  }));

  const report = checkAdoptionParity({ pkg, toolsMap: vt.tools, modelingToolsMap: ms.tools, scannedTexts });
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok || (strict && report.warningCount > 0)) {
    process.exit(1);
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main();
