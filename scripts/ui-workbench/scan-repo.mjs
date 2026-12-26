#!/usr/bin/env node
/**
 * HAHA Workbench — Universal UI Repository Scanner (zero external deps)
 *
 * Works on ANY local repo (Expo/RN, React, Next.js, Vite, Flutter, Svelte, Vue):
 *   node scan-repo.mjs --repo /path/to/any/repo
 *
 * Emits workspace manifests under scripts/ui-workbench/workspaces/<slug>/:
 *   - manifest.json      (project-wise inventory of all UI files + test counts)
 *   - tokens.dtcg.json   (if a tokens.ts/json file is detected)
 *   - tokens.css / tokens.dart (auto-compiled cross-platform tokens)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const WORKSPACES_DIR = path.join(__dirname, 'workspaces');

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  '.next',
  'build',
  '.turbo',
  '.expo',
  'android',
  'ios',
  '__mocks__',
  'coverage',
  'runtime-fixtures',
]);

const UI_EXTS = ['.tsx', '.jsx', '.dart', '.vue', '.svelte'];

export function slugifyRepo(repoPath) {
  const base = path.basename(path.resolve(repoPath)) || 'repo';
  return base.toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
}

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function isTestFile(rel) {
  return (
    rel.includes('/__tests__/') ||
    /\.(test|spec)\.(tsx|jsx|dart|ts|js|vue|svelte)$/.test(rel) ||
    /_test\.dart$/.test(rel)
  );
}

function walkUiFiles(absDir) {
  if (!fs.existsSync(absDir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) continue;
    const full = path.join(absDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkUiFiles(full));
    } else if (UI_EXTS.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results.sort();
}

function extractExportName(content, ext, fallback) {
  if (ext === '.dart') {
    const m = content.match(/class\s+([A-Z][A-Za-z0-9_]*)\s+extends\s+(?:Stateless|Stateful|Consumer)?Widget/);
    return m ? m[1] : fallback;
  }
  const fnMatch = content.match(/export\s+(?:default\s+)?function\s+([A-Z][A-Za-z0-9_]*)/);
  if (fnMatch) return fnMatch[1];
  const constMatch = content.match(/export\s+(?:const|class)\s+([A-Z][A-Za-z0-9_]*)/);
  if (constMatch) return constMatch[1];
  return fallback;
}

function humanize(str) {
  return str
    .replace(/\.(web|native)?\.?(tsx|jsx|dart|vue|svelte)$/, '')
    .replace(/\[([^\]]+)\]/g, ':$1')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function detectRuntime(projectDir, hasDart) {
  if (hasDart || fs.existsSync(path.join(projectDir, 'pubspec.yaml'))) return 'flutter';
  const pkgPath = path.join(projectDir, 'package.json');
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      const deps = { ...pkg.dependencies, ...pkg.devDependencies };
      if (deps.expo || deps['react-native']) return 'expo-rn';
      if (deps.next) return 'nextjs';
      if (deps.svelte) return 'svelte';
      if (deps.vue) return 'vue';
      if (deps.react) return 'react-web';
    } catch {}
  }
  return 'ui-module';
}

function classifyKind(relInProject, ext, runtime) {
  if (ext === '.dart') {
    if (relInProject.includes('/screens/') || relInProject.includes('/pages/')) return 'screen';
    if (relInProject.includes('/routes/')) return 'route';
    return 'widget';
  }
  if (runtime === 'expo-rn' && relInProject.startsWith('app/')) {
    const base = path.basename(relInProject);
    if (base.startsWith('_') || base.startsWith('+')) return 'layout';
    return 'route';
  }
  if (/\/app\/.*page\.(tsx|jsx)$/.test(relInProject)) return 'route';
  if (relInProject.includes('/screens/') || /Screen\.(web\.|native\.)?(tsx|jsx)$/.test(relInProject)) return 'screen';
  if (relInProject.includes('/components/') || relInProject.includes('/components-native/')) return 'component';
  if (relInProject.includes('/features/')) return 'feature';
  return 'ui';
}

function routeFromFile(relWithinApp) {
  let route = relWithinApp.replace(/\.web\.(tsx|jsx)$|\.native\.(tsx|jsx)$|\.(tsx|jsx)$/, '');
  const parts = route.split('/').filter((seg) => !(seg.startsWith('(') && seg.endsWith(')')));
  route = '/' + parts.join('/');
  return route.replace(/\/index$/, '') || '/';
}

function scanProject(repoRoot, projectId) {
  const absDir = projectId === '.' ? repoRoot : path.join(repoRoot, projectId);
  const allFiles = walkUiFiles(absDir);
  if (!allFiles.length) return null;

  let testFiles = 0;
  let tsx = 0, jsx = 0, dart = 0;
  const hasDart = allFiles.some((f) => f.endsWith('.dart'));
  const runtime = detectRuntime(absDir, hasDart);
  const byLogical = new Map();

  for (const full of allFiles) {
    const relFromRoot = toPosix(path.relative(repoRoot, full));
    const relInProject = toPosix(path.relative(absDir, full));
    const ext = path.extname(full);
    if (ext === '.tsx') tsx++;
    else if (ext === '.jsx') jsx++;
    else if (ext === '.dart') dart++;

    if (isTestFile(relInProject)) {
      testFiles++;
      continue;
    }

    const base = path.basename(relInProject);
    const isWeb = /\.web\.(tsx|jsx)$/.test(base);
    const isNative = /\.native\.(tsx|jsx)$/.test(base);
    const logicalRel = relInProject.replace(/\.web\.(tsx|jsx)$|\.native\.(tsx|jsx)$|\.(tsx|jsx|dart|vue|svelte)$/, '');
    const kind = classifyKind(relInProject, ext, runtime);
    if (kind === 'layout') continue;

    const content = fs.readFileSync(full, 'utf8');
    const route =
      kind === 'route' && runtime === 'expo-rn' && relInProject.startsWith('app/')
        ? routeFromFile(relInProject.slice('app/'.length))
        : null;

    const id = `${projectId}:${logicalRel}`;
    const existing = byLogical.get(id) || {
      id,
      projectId,
      kind,
      runtime,
      title: route === '/' ? 'Home Entry' : humanize(path.basename(logicalRel)),
      name: extractExportName(content, ext, path.basename(logicalRel)),
      route,
      file: relFromRoot,
      ext,
      hasWebVariant: false,
      hasNativeVariant: false,
      webFile: null,
      nativeFile: null,
    };
    if (isWeb) {
      existing.hasWebVariant = true;
      existing.webFile = relFromRoot;
    } else if (isNative) {
      existing.hasNativeVariant = true;
      existing.nativeFile = relFromRoot;
    } else {
      existing.file = relFromRoot;
    }
    byLogical.set(id, existing);
  }

  const items = Array.from(byLogical.values()).sort((a, b) => a.file.localeCompare(b.file));
  return {
    id: projectId,
    name: projectId === '.' ? path.basename(repoRoot) : path.basename(projectId),
    group: projectId.startsWith('apps/') ? 'app' : projectId.startsWith('packages/') ? 'package' : 'root',
    runtime,
    counts: {
      total: items.length,
      routes: items.filter((i) => i.kind === 'route').length,
      screens: items.filter((i) => i.kind === 'screen').length,
      components: items.filter((i) => i.kind === 'component').length,
      widgets: items.filter((i) => i.kind === 'widget').length,
      webVariants: items.filter((i) => i.hasWebVariant).length,
      testFiles,
      tsx,
      jsx,
      dart,
    },
    items,
  };
}

function parseTokensObject(source, sectionName) {
  const match = new RegExp(`\\b${sectionName}\\s*:\\s*\\{`).exec(source);
  if (!match) return {};
  let depth = 1, i = match.index + match[0].length;
  const start = i;
  while (i < source.length && depth > 0) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}') depth--;
    i++;
  }
  const body = source.slice(start, i - 1);
  const out = {};
  for (const m of body.matchAll(/^\s*([a-zA-Z0-9_]+)\s*:\s*(['"`][^'"`]+['"`]|-?\d+(?:\.\d+)?)\s*,/gm)) {
    const raw = m[2].trim();
    out[m[1]] = raw.startsWith("'") || raw.startsWith('"') || raw.startsWith('`') ? raw.slice(1, -1) : Number(raw);
  }
  return out;
}

function findTokensFile(repoRoot) {
  const candidates = [
    'packages/ui/src/tokens.ts',
    'src/tokens.ts',
    'src/theme/tokens.ts',
    'theme/tokens.ts',
    'tokens.ts',
  ];
  for (const rel of candidates) {
    const full = path.join(repoRoot, rel);
    if (fs.existsSync(full)) return { rel, full };
  }
  return null;
}

function cssColorToDart(value) {
  if (typeof value !== 'string') return null;
  const hex = value.match(/^#([0-9a-fA-F]{6})$/);
  if (hex) return `Color(0xFF${hex[1].toUpperCase()})`;
  const rgba = value.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+))?\s*\)$/);
  if (rgba) {
    const a = Math.round(Math.max(0, Math.min(1, rgba[4] === undefined ? 1 : Number(rgba[4]))) * 255).toString(16).padStart(2, '0').toUpperCase();
    return `Color(0x${a}${Number(rgba[1]).toString(16).padStart(2, '0').toUpperCase()}${Number(rgba[2]).toString(16).padStart(2, '0').toUpperCase()}${Number(rgba[3]).toString(16).padStart(2, '0').toUpperCase()})`;
  }
  return null;
}

function toKebab(k) {
  return k.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

export function scanRepository(repoInput) {
  const repoRoot = path.resolve(repoInput);
  if (!fs.existsSync(repoRoot)) {
    throw new Error(`Repository path does not exist: ${repoRoot}`);
  }
  const slug = slugifyRepo(repoRoot);
  const outDir = path.join(WORKSPACES_DIR, slug);
  fs.mkdirSync(outDir, { recursive: true });

  const projectIds = [];
  for (const parent of ['apps', 'packages']) {
    const abs = path.join(repoRoot, parent);
    if (!fs.existsSync(abs)) continue;
    for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
      if (entry.isDirectory() && !entry.name.startsWith('.')) {
        projectIds.push(`${parent}/${entry.name}`);
      }
    }
  }
  if (!projectIds.length) projectIds.push('.');

  const projects = projectIds
    .map((id) => scanProject(repoRoot, id))
    .filter(Boolean)
    .sort((a, b) => {
      if (a.group !== b.group) return a.group === 'app' ? -1 : 1;
      return b.counts.total - a.counts.total;
    });

  const tokFile = findTokensFile(repoRoot);
  let tokensDtcg = null;
  let cssOut = '/* No tokens.ts detected in imported repo */\n';
  let dartOut = '// No tokens.ts detected in imported repo\n';

  if (tokFile) {
    const src = fs.readFileSync(tokFile.full, 'utf8');
    const colors = parseTokensObject(src, 'colors');
    const spacing = parseTokensObject(src, 'spacing');
    const radii = parseTokensObject(src, 'radii');
    const fontSizes = parseTokensObject(src, 'sizes');
    tokensDtcg = {
      $schema: 'https://tr.designtokens.org/format/',
      source: tokFile.rel,
      color: Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, { $value: v, $type: 'color' }])),
      spacing: Object.fromEntries(Object.entries(spacing).map(([k, v]) => [k, { $value: `${v}px`, $type: 'dimension' }])),
      radius: Object.fromEntries(Object.entries(radii).map(([k, v]) => [k, { $value: `${v}px`, $type: 'dimension' }])),
      fontSize: Object.fromEntries(Object.entries(fontSizes).map(([k, v]) => [k, { $value: `${v}px`, $type: 'dimension' }])),
    };
    const cssLines = [`/* Extracted from ${tokFile.rel} */`, ':root {'];
    for (const [k, v] of Object.entries(colors)) cssLines.push(`  --ui-color-${toKebab(k)}: ${v};`);
    for (const [k, v] of Object.entries(spacing)) cssLines.push(`  --ui-space-${toKebab(k)}: ${v}px;`);
    for (const [k, v] of Object.entries(radii)) cssLines.push(`  --ui-radius-${toKebab(k)}: ${v}px;`);
    cssLines.push('}');
    cssOut = cssLines.join('\n') + '\n';

    const dartLines = [`// Auto-generated from ${tokFile.rel}`, "import 'package:flutter/material.dart';", '', 'class AppTokens {', '  const AppTokens._();'];
    for (const [k, v] of Object.entries(colors)) {
      const c = cssColorToDart(v);
      if (c) dartLines.push(`  static const Color ${k} = ${c};`);
    }
    dartLines.push('}');
    dartOut = dartLines.join('\n') + '\n';
  }

  const totals = projects.reduce(
    (acc, p) => {
      acc.projects++;
      acc.totalLogical += p.counts.total;
      acc.rawTsx += p.counts.tsx;
      acc.rawJsx += p.counts.jsx;
      acc.rawDart += p.counts.dart;
      acc.testFiles += p.counts.testFiles;
      acc.webVariants += p.counts.webVariants;
      return acc;
    },
    { projects: 0, totalLogical: 0, rawTsx: 0, rawJsx: 0, rawDart: 0, testFiles: 0, webVariants: 0, colorTokens: tokensDtcg ? Object.keys(tokensDtcg.color).length : 0 }
  );

  const manifest = {
    schemaVersion: '3.0.0',
    slug,
    repoRoot,
    name: path.basename(repoRoot),
    generatedAt: new Date().toISOString(),
    totals,
    projects,
  };

  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  fs.writeFileSync(path.join(outDir, 'tokens.dtcg.json'), JSON.stringify(tokensDtcg || { color: {} }, null, 2) + '\n');
  fs.writeFileSync(path.join(outDir, 'tokens.css'), cssOut);
  fs.writeFileSync(path.join(outDir, 'tokens.dart'), dartOut);
  return manifest;
}

if (process.argv[1] === __filename) {
  const idx = process.argv.indexOf('--repo');
  const repo = idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : process.cwd();
  const manifest = scanRepository(repo);
  console.log(JSON.stringify({ ok: true, slug: manifest.slug, repoRoot: manifest.repoRoot, totals: manifest.totals }, null, 2));
}
