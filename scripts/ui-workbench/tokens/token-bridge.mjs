/**
 * Phase 4: Bidirectional Token Engine (DTCG JSON <-> CSS Custom Props <-> Flutter Dart)
 * Implements ITokenBridgePort against a workspace directory containing tokens.dtcg.json.
 * Target repo TS files are never overwritten unless explicitly requested via formats: ['ts'].
 */

import fs from 'node:fs';
import path from 'node:path';

function hexToDartColor(val) {
  const s = String(val || '').trim();
  const hex = s.match(/^#([0-9a-fA-F]{6})$/);
  if (hex) return `Color(0xFF${hex[1].toUpperCase()})`;
  const rgba = s.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/);
  if (rgba) {
    const r = Number(rgba[1]).toString(16).padStart(2, '0').toUpperCase();
    const g = Number(rgba[2]).toString(16).padStart(2, '0').toUpperCase();
    const b = Number(rgba[3]).toString(16).padStart(2, '0').toUpperCase();
    const a = Math.round((rgba[4] === undefined ? 1 : Number(rgba[4])) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
    return `Color(0x${a}${r}${g}${b})`;
  }
  return null;
}

function toKebab(key) {
  return key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

export function renderCssFromDtcg(dtcg) {
  const lines = [`/* Auto-generated from ${dtcg.source || 'tokens.dtcg.json'} */`, ':root {'];
  for (const [k, entry] of Object.entries(dtcg.color || {})) {
    if (entry && entry.$value !== undefined) {
      lines.push(`  --ui-color-${toKebab(k)}: ${entry.$value};`);
    }
  }
  lines.push('}', '');
  return lines.join('\n');
}

export function renderDartFromDtcg(dtcg) {
  const lines = [
    `// Auto-generated from ${dtcg.source || 'tokens.dtcg.json'}`,
    "import 'package:flutter/material.dart';",
    '',
    'class AppTokens {',
    '  const AppTokens._();',
  ];
  for (const [k, entry] of Object.entries(dtcg.color || {})) {
    if (!entry || entry.$value === undefined) continue;
    const dc = hexToDartColor(entry.$value);
    if (dc) lines.push(`  static const Color ${k} = ${dc};`);
  }
  lines.push('}', '');
  return lines.join('\n');
}

function applyPatchesToDtcg(dtcg, patches) {
  const next = structuredClone(dtcg);
  if (!next.color) next.color = {};
  for (const patch of patches || []) {
    const rawPath = String(patch.path || '').replace(/^color\./, '').trim();
    if (!rawPath) continue;
    next.color[rawPath] = {
      ...(next.color[rawPath] || {}),
      $value: patch.value,
      $type: patch.type || next.color[rawPath]?.$type || 'color',
      ...(patch.description ? { $description: patch.description } : {}),
    };
  }
  return next;
}

export function createTokenBridge(workspaceDir) {
  const dtcgFile = path.join(workspaceDir, 'tokens.dtcg.json');
  const cssFile = path.join(workspaceDir, 'tokens.css');
  const dartFile = path.join(workspaceDir, 'tokens.dart');

  function readAll() {
    const dtcg = fs.existsSync(dtcgFile) ? JSON.parse(fs.readFileSync(dtcgFile, 'utf8')) : { color: {} };
    const css = fs.existsSync(cssFile) ? fs.readFileSync(cssFile, 'utf8') : renderCssFromDtcg(dtcg);
    const dart = fs.existsSync(dartFile) ? fs.readFileSync(dartFile, 'utf8') : renderDartFromDtcg(dtcg);
    return { dtcg, css, dart };
  }

  return {
    id: 'dtcg-css-dart-bridge',
    async diff(patches) {
      const { dtcg, css, dart } = readAll();
      const nextDtcg = applyPatchesToDtcg(dtcg, patches);
      const nextDtcgText = JSON.stringify(nextDtcg, null, 2) + '\n';
      const nextCss = renderCssFromDtcg(nextDtcg);
      const nextDart = renderDartFromDtcg(nextDtcg);
      return [
        { format: 'dtcg', file: dtcgFile, before: JSON.stringify(dtcg, null, 2) + '\n', after: nextDtcgText },
        { format: 'css', file: cssFile, before: css, after: nextCss },
        { format: 'dart', file: dartFile, before: dart, after: nextDart },
      ];
    },
    async apply(patches, formats = ['dtcg', 'css', 'dart']) {
      const diffs = await this.diff(patches);
      const applied = [];
      for (const entry of diffs) {
        if (!formats.includes(entry.format)) continue;
        fs.mkdirSync(path.dirname(entry.file), { recursive: true });
        fs.writeFileSync(entry.file, entry.after, 'utf8');
        applied.push(entry);
      }
      return { applied };
    },
  };
}
