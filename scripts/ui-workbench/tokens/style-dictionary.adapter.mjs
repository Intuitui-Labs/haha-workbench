#!/usr/bin/env node
/**
 * Thin ITokenBridgePort adapter over Style Dictionary v5.
 * Compiles DTCG JSON (tokens.dtcg.json) -> CSS custom properties & Flutter Dart
 * using Style Dictionary's built-in transforms and formatters.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import StyleDictionary from 'style-dictionary';

const __filename = fileURLToPath(import.meta.url);

function normalizeToDtcg(raw) {
  const color = {};
  for (const [k, v] of Object.entries(raw.color || {})) {
    if (v && typeof v === 'object' && '$value' in v) {
      color[k] = { $value: v.$value, $type: v.$type || 'color' };
    }
  }
  return { color };
}

import { writeFileAtomicSync } from '../core/safe-io.mjs';

export async function compileTokensWithStyleDictionary(workspaceDir, patches = []) {
  const dtcgFile = path.join(workspaceDir, 'tokens.dtcg.json');
  const raw = fs.existsSync(dtcgFile) ? JSON.parse(fs.readFileSync(dtcgFile, 'utf8')) : { color: {} };
  const nextRaw = structuredClone(raw);
  if (!nextRaw.color) nextRaw.color = {};
  for (const p of patches) {
    const key = String(p.path || '').replace(/^color\./, '').trim();
    if (!key) continue;
    nextRaw.color[key] = { ...(nextRaw.color[key] || {}), $value: p.value, $type: p.type || 'color' };
  }

  const sd = new StyleDictionary({
    tokens: normalizeToDtcg(nextRaw),
    usesDtcg: true,
    platforms: {
      css: {
        transformGroup: 'css',
        prefix: 'ui',
        buildPath: `${workspaceDir}/`,
        files: [{ destination: 'tokens.css', format: 'css/variables' }],
      },
      flutter: {
        transformGroup: 'flutter',
        buildPath: `${workspaceDir}/`,
        files: [
          {
            destination: 'tokens.dart',
            format: 'flutter/class.dart',
            options: { className: 'AppTokens' },
          },
        ],
      },
      ts: {
        transformGroup: 'js',
        buildPath: `${workspaceDir}/`,
        files: [{ destination: 'tokens.generated.js', format: 'javascript/es6' }],
      },
    },
  });

  await sd.hasInitialized;
  const cssFiles = await sd.formatPlatform('css');
  const flutterFiles = await sd.formatPlatform('flutter');
  const tsFiles = await sd.formatPlatform('ts');
  return {
    nextRaw,
    cssOut: cssFiles[0]?.output || '',
    dartOut: flutterFiles[0]?.output || '',
    tsOut: tsFiles[0]?.output || '',
  };
}

export function createTokenBridge(workspaceDir) {
  const dtcgFile = path.join(workspaceDir, 'tokens.dtcg.json');
  const cssFile = path.join(workspaceDir, 'tokens.css');
  const dartFile = path.join(workspaceDir, 'tokens.dart');
  const tsFile = path.join(workspaceDir, 'tokens.generated.js');

  return {
    id: 'style-dictionary-v5-bridge',
    async diff(patches = []) {
      const beforeDtcg = fs.existsSync(dtcgFile) ? fs.readFileSync(dtcgFile, 'utf8') : '';
      const beforeCss = fs.existsSync(cssFile) ? fs.readFileSync(cssFile, 'utf8') : '';
      const beforeDart = fs.existsSync(dartFile) ? fs.readFileSync(dartFile, 'utf8') : '';
      const beforeTs = fs.existsSync(tsFile) ? fs.readFileSync(tsFile, 'utf8') : '';
      const { nextRaw, cssOut, dartOut, tsOut } = await compileTokensWithStyleDictionary(workspaceDir, patches);
      return [
        { format: 'dtcg', file: dtcgFile, before: beforeDtcg, after: JSON.stringify(nextRaw, null, 2) + '\n' },
        { format: 'css', file: cssFile, before: beforeCss, after: cssOut },
        { format: 'dart', file: dartFile, before: beforeDart, after: dartOut },
        { format: 'ts', file: tsFile, before: beforeTs, after: tsOut },
      ];
    },
    async apply(patches = [], formats = ['dtcg', 'css', 'dart']) {
      const diffs = await this.diff(patches);
      const applied = [];
      for (const d of diffs) {
        if (!formats.includes(d.format)) continue;
        writeFileAtomicSync(d.file, d.after);
        applied.push(d);
      }
      return { applied };
    },
  };
}

if (process.argv[1] === __filename) {
  const ws = path.resolve(process.argv[2] || 'scripts/ui-workbench/workspaces/edlove');
  const bridge = createTokenBridge(ws);
  const diffs = await bridge.diff([]);
  console.log(
    JSON.stringify(
      {
        ok: true,
        engine: bridge.id,
        outputs: diffs.map((d) => ({ format: d.format, file: d.file, bytes: d.after.length })),
      },
      null,
      2
    )
  );
}
