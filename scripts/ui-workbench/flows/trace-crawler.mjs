#!/usr/bin/env node
/**
 * Zero-config Playwright Trace & Route Auto-Crawler.
 * No hand-written per-screen *.flow.json files required:
 *   1. Starts Playwright Tracing (built-in filmstrip, DOM snapshots, network, console)
 *   2. Visits the entry URL + any auto-discovered same-origin links or safe tabs
 *   3. Saves trace.zip (open with: npx playwright show-trace <trace.zip>)
 *   4. Also records WebM video & animation telemetry via standard browser APIs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChromium } from '../adapters/browser-launch.mjs';
import { VIEWPORTS } from '../core/capture-port.mjs';

const __filename = fileURLToPath(import.meta.url);

export async function runAutoTrace({ url, viewport = 'mobile', outDir, maxLinks = 6, waitMs = 600 }) {
  fs.mkdirSync(outDir, { recursive: true });
  const videoDir = path.join(outDir, 'video');
  fs.mkdirSync(videoDir, { recursive: true });
  const vp = VIEWPORTS[viewport] || VIEWPORTS.mobile;
  const origin = new URL(url).origin;
  const browser = await launchChromium();
  const visited = [];
  const consoleErrors = [];

  try {
    const context = await browser.newContext({
      viewport: vp,
      recordVideo: { dir: videoDir, size: vp },
    });
    await context.tracing.start({ screenshots: true, snapshots: true });
    const page = await context.newPage();
    page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(`console.error: ${m.text()}`);
    });

    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(waitMs);

    const record = async (label) => {
      const animations = await page.evaluate(() =>
        document.getAnimations({ subtree: true }).map((a) => {
          const t = a.effect?.getTiming?.() || {};
          return {
            name: a.animationName || a.transitionProperty || a.id || 'unnamed',
            duration: t.duration,
            iterations: Number.isFinite(t.iterations) ? t.iterations : 'infinite',
            easing: t.easing,
            playState: a.playState,
          };
        })
      );
      visited.push({ label, url: page.url(), title: await page.title(), animations: animations.slice(0, 10) });
    };

    await record('entry');

    // Auto-discover safe visible same-origin links without any per-screen config
    const hrefs = await page.evaluate(
      (orig) =>
        [...new Set(
          Array.from(document.querySelectorAll('a[href]'))
            .map((a) => a.href)
            .filter((h) => h.startsWith(orig) && !h.includes('logout') && !h.includes('delete'))
        )],
      origin
    );

    for (const href of hrefs.slice(0, maxLinks)) {
      if (visited.some((v) => v.url === href)) continue;
      try {
        await page.goto(href, { waitUntil: 'networkidle', timeout: 15000 });
        await page.waitForTimeout(400);
        await record(`link:${new URL(href).pathname}`);
      } catch {}
    }

    const traceFile = path.join(outDir, 'trace.zip');
    await context.tracing.stop({ path: traceFile });
    const videoFile = page.video() ? await page.video().path() : null;
    await context.close();

    return {
      ok: true,
      entryUrl: url,
      viewport,
      traceFile,
      videoFile,
      showTraceCmd: `npx playwright show-trace ${traceFile}`,
      discoveredLinks: hrefs.length,
      visited,
      consoleErrors: consoleErrors.slice(0, 20),
    };
  } finally {
    await browser.close();
  }
}

function getArg(args, flag, fallback) {
  const idx = args.indexOf(flag);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : fallback;
}

if (process.argv[1] === __filename) {
  const args = process.argv.slice(2);
  const url = getArg(args, '--url', 'http://127.0.0.1:8081/welcome');
  const viewport = getArg(args, '--viewport', 'mobile');
  const outDir = path.resolve(getArg(args, '--out-dir', 'scripts/ui-workbench/workspaces/edlove/traces/auto'));
  const res = await runAutoTrace({ url, viewport, outDir });
  console.log(JSON.stringify(res, null, 2));
}
