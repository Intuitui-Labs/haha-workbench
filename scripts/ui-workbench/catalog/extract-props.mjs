/**
 * Phase 5: Lightweight Prop & State Scanner (TS/TSX/JSX/Dart)
 * Discovers component props, string-union variants, and stateful external deps
 * so generated fixtures stay honest (`needs_mock_seed` vs `unverified_seed`).
 */

import fs from 'node:fs';
import path from 'node:path';

const STATEFUL_PATTERNS = [
  /supabase/i,
  /\buseAuth\b/,
  /\buseQuery\b/,
  /\buseMutation\b/,
  /\bPowerSync\b/i,
  /\bfetch\s*\(/,
  /\buseRouter\b/,
];

const BOOL_STATE_NAMES = ['loading', 'isLoading', 'disabled', 'error', 'empty', 'isEmpty', 'isOpen', 'active', 'selected'];

export function extractPropsFromSource(source, ext = '.tsx') {
  const statefulDeps = [];
  for (const rx of STATEFUL_PATTERNS) {
    if (rx.test(source)) statefulDeps.push(rx.source.replace(/\\b|\\s\*\\\(|\\|\//g, ''));
  }

  const props = [];
  if (ext === '.dart') {
    const fieldRx = /final\s+([\w<>?,\s]+?)\s+(\w+)\s*;/g;
    let m;
    while ((m = fieldRx.exec(source)) !== null) {
      props.push({ name: m[2], type: m[1].trim(), optional: m[1].includes('?') });
    }
  } else {
    const blockRx = /(?:interface|type)\s+\w*Props\w*\s*(?:=\s*)?\{([\s\S]*?)\}/m;
    const match = source.match(blockRx);
    if (match) {
      const body = match[1];
      const lineRx = /^\s*(\w+)(\??)\s*:\s*([^;\n]+)/gm;
      let m;
      while ((m = lineRx.exec(body)) !== null) {
        const typeStr = m[3].trim();
        const unionValues = [...typeStr.matchAll(/['"]([^'"]+)['"]/g)].map((u) => u[1]);
        props.push({
          name: m[1],
          type: typeStr,
          optional: Boolean(m[2]),
          ...(unionValues.length >= 2 ? { unionValues } : {}),
        });
      }
    }
  }

  const detectedBoolStates = props
    .filter((p) => BOOL_STATE_NAMES.includes(p.name) || /^bool\??$/i.test(p.type) || /^boolean\b/.test(p.type))
    .map((p) => p.name);

  return {
    props,
    detectedBoolStates: [...new Set(detectedBoolStates)],
    statefulDeps: [...new Set(statefulDeps)],
  };
}

export function scanManifestForProps(repoRoot, manifest, limit = 60) {
  const results = [];
  const candidates = [];
  for (const proj of manifest?.projects || []) {
    for (const item of proj.items || proj.entries || []) {
      const file = item.webFile || item.file || item.nativeFile;
      if (!file) continue;
      if (/\.(test|spec)\./.test(file)) continue;
      candidates.push({ projectId: proj.id, item, file });
    }
  }

  // Prioritize packages/ui components and screens
  candidates.sort((a, b) => {
    const score = (c) => (c.projectId === 'packages/ui' ? 0 : 1);
    return score(a) - score(b);
  });

  for (const c of candidates.slice(0, limit)) {
    const abs = path.resolve(repoRoot, c.file);
    if (!abs.startsWith(path.resolve(repoRoot)) || !fs.existsSync(abs)) continue;
    try {
      const src = fs.readFileSync(abs, 'utf8');
      const info = extractPropsFromSource(src, path.extname(c.file));
      results.push({
        componentId: c.item.id || `${c.projectId}:${c.item.name}`,
        title: c.item.title || c.item.name,
        file: c.file,
        ...info,
      });
    } catch {}
  }
  return results;
}
