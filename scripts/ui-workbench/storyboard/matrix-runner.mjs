#!/usr/bin/env node
/**
 * Phase 3: Storyboard Matrix Runner CLI
 * Usage:
 *   node scripts/ui-workbench/storyboard/matrix-runner.mjs \
 *     --label edlove-welcome-fix \
 *     --before /path/to/before.png \
 *     --after /path/to/after.png \
 *     --out-dir scripts/ui-workbench/workspaces/edlove/storyboards/welcome-fix
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { diffPngFiles } from './pixel-diff.mjs';
import { exportStoryboardHtml } from './export-html.mjs';

const __filename = fileURLToPath(import.meta.url);

export async function buildPairStoryboard({ label, title, subtitle, pairs, outDir }) {
  fs.mkdirSync(outDir, { recursive: true });
  const enriched = [];
  for (const pair of pairs) {
    const safe = pair.label.toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
    const diffFile = path.join(outDir, `${safe}-diff.png`);
    const diff = await diffPngFiles({
      beforeFile: pair.beforeFile,
      afterFile: pair.afterFile,
      outDiffFile: diffFile,
      threshold: pair.threshold ?? 24,
    });
    enriched.push({
      ...pair,
      diffFile: diff.ok ? diffFile : null,
      diff,
    });
  }
  const manifestFile = path.join(outDir, 'storyboard.json');
  const htmlFile = path.join(outDir, 'storyboard.html');
  const manifest = {
    label,
    title: title || `Visual Diff Storyboard — ${label}`,
    generatedAt: new Date().toISOString(),
    pairs: enriched.map((p) => ({
      label: p.label,
      beforeFile: p.beforeFile,
      afterFile: p.afterFile,
      diffFile: p.diffFile,
      diff: p.diff,
    })),
  };
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
  const htmlRes = exportStoryboardHtml({
    title: manifest.title,
    subtitle: subtitle || `Generated ${manifest.generatedAt}`,
    pairs: enriched,
    outFile: htmlFile,
  });
  return { ok: true, manifestFile, htmlFile, htmlBytes: htmlRes.bytes, manifest };
}

function getArg(args, flag, fallback) {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return fallback;
  return args[idx + 1];
}

if (process.argv[1] === __filename) {
  const args = process.argv.slice(2);
  const label = getArg(args, '--label', 'comparison');
  const beforeFile = getArg(args, '--before', '');
  const afterFile = getArg(args, '--after', '');
  const outDir = getArg(args, '--out-dir', path.resolve('scripts/ui-workbench/storyboards', label));
  if (!beforeFile || !afterFile) {
    console.error('Usage: node matrix-runner.mjs --label <name> --before <png> --after <png> [--out-dir <dir>]');
    process.exit(1);
  }
  const res = await buildPairStoryboard({
    label,
    title: `Visual Diff Storyboard — ${label}`,
    pairs: [{ label, beforeFile, afterFile }],
    outDir,
  });
  console.log(JSON.stringify(res, null, 2));
}
