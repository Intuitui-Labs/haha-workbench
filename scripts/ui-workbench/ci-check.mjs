#!/usr/bin/env node
/**
 * CI Baseline Check CLI for HAHA UI Workbench.
 * Runs @axe-core/playwright + Playwright capture against a URL, optionally compares
 * against an approved baseline PNG (byte-for-byte), and exits non-zero on
 * critical/serious axe errors or baseline drift.
 *
 * Usage:
 *   node scripts/ui-workbench/ci-check.mjs --url http://127.0.0.1:4426/preview --viewport mobile [--baseline ./baseline.png] [--update-baseline]
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { axeCritic } from './critics/axe.critic.mjs';
import { playwrightAdapter } from './adapters/playwright.adapter.mjs';
import { assertAllowedTargetUrl } from './core/safe-io.mjs';

const __filename = fileURLToPath(import.meta.url);

function getArg(args, flag, fallback) {
  const idx = args.indexOf(flag);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : fallback;
}

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

export async function runCiCheck({
  url,
  viewport = 'mobile',
  outDir = path.resolve('scripts/ui-workbench/.ci-check'),
  baselineFile,
  updateBaseline = false,
  waitForSelector,
  waitMs = 400,
}) {
  const safeUrl = assertAllowedTargetUrl(url);
  fs.mkdirSync(outDir, { recursive: true });
  const shotFile = path.join(outDir, `current-${viewport}.png`);

  const [capture, audit] = await Promise.all([
    playwrightAdapter.capture({
      url: safeUrl,
      viewport,
      outFile: shotFile,
      publicUrl: null,
      waitForSelector,
      waitMs,
    }),
    axeCritic.audit({ url: safeUrl, viewport, waitForSelector, waitMs }),
  ]);

  let baselineStatus = 'skipped';
  let baselineMatch = null;
  if (baselineFile && capture.ok) {
    if (updateBaseline || !fs.existsSync(baselineFile)) {
      fs.mkdirSync(path.dirname(baselineFile), { recursive: true });
      fs.copyFileSync(shotFile, baselineFile);
      baselineStatus = updateBaseline ? 'updated' : 'initialized';
      baselineMatch = true;
    } else {
      const currHash = sha256(shotFile);
      const baseHash = sha256(baselineFile);
      baselineMatch = currHash === baseHash;
      baselineStatus = baselineMatch ? 'matched' : 'drift_detected';
    }
  }

  const ok = Boolean(capture.ok) && Boolean(audit.ok) && baselineMatch !== false;
  const report = {
    ok,
    url: safeUrl,
    viewport,
    capture: { ok: capture.ok, bytes: capture.bytes, durationMs: capture.durationMs, file: shotFile },
    audit: { ok: audit.ok, summary: audit.summary, durationMs: audit.durationMs, findings: audit.findings },
    baseline: { status: baselineStatus, match: baselineMatch, file: baselineFile || null },
    timestamp: new Date().toISOString(),
  };

  fs.writeFileSync(path.join(outDir, 'ci-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
  return report;
}

if (process.argv[1] === __filename) {
  const args = process.argv.slice(2);
  const url = getArg(args, '--url', '');
  if (!url) {
    console.error('Usage: node ci-check.mjs --url <http://127.0.0.1:...> [--viewport mobile|tablet|desktop] [--baseline <png>] [--update-baseline]');
    process.exit(1);
  }
  const res = await runCiCheck({
    url,
    viewport: getArg(args, '--viewport', 'mobile'),
    outDir: path.resolve(getArg(args, '--out', 'scripts/ui-workbench/.ci-check')),
    baselineFile: getArg(args, '--baseline', undefined),
    updateBaseline: args.includes('--update-baseline'),
    waitForSelector: getArg(args, '--wait-selector', undefined),
    waitMs: Number(getArg(args, '--wait-ms', '400')),
  });
  console.log(JSON.stringify(res, null, 2));
  process.exitCode = res.ok ? 0 : 1;
}
