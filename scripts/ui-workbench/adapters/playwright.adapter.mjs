/**
 * Adapter: Playwright (Node package OR CLI binary)
 * Deterministic screenshots & interactive assertions across browsers.
 */

import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { makeCaptureResult, VIEWPORTS } from '../core/capture-port.mjs';

const execFileAsync = promisify(execFile);

function findPlaywrightCli() {
  try {
    return execFileSync('which', ['playwright'], { encoding: 'utf8' }).trim() || null;
  } catch {
    return null;
  }
}

export const playwrightAdapter = {
  id: 'playwright',
  label: 'Playwright (Node / CLI)',
  capabilities: {
    canScreenshot: true,
    canDomSnapshot: true,
    canInteract: true,
    tokenEfficiency: 'medium',
    notes: 'Deterministic screenshots + interaction assertions across Chromium/Firefox/WebKit.',
  },
  async probe() {
    let hasNodePkg = false;
    try {
      await import('playwright');
      hasNodePkg = true;
    } catch {}
    const cli = findPlaywrightCli();
    return {
      available: hasNodePkg || Boolean(cli),
      binary: hasNodePkg ? 'npm:playwright' : cli,
      detail: hasNodePkg
        ? 'Node playwright package available'
        : cli
          ? `CLI available at ${cli}`
          : 'Neither node playwright package nor CLI found',
    };
  },
  async capture({ url, viewport = 'mobile', outFile, publicUrl, waitForSelector, waitMs }) {
    const vp = VIEWPORTS[viewport] || VIEWPORTS.mobile;
    const settleMs = Number(waitMs) > 0 ? Number(waitMs) : 0;
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    const t0 = Date.now();

    try {
      const playwright = await import('playwright');
      const browser = await playwright.chromium.launch();
      try {
        const page = await browser.newPage({ viewport: vp });
        await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
        if (waitForSelector) {
          await page.waitForSelector(waitForSelector, { timeout: 15000 });
        }
        if (settleMs > 0) {
          await page.waitForTimeout(settleMs);
        }
        await page.screenshot({ path: outFile, fullPage: false });
      } finally {
        await browser.close();
      }
      const bytes = fs.existsSync(outFile) ? fs.statSync(outFile).size : 0;
      return makeCaptureResult({
        ok: bytes > 0,
        driver: this.id,
        url,
        viewport,
        durationMs: Date.now() - t0,
        file: outFile,
        publicUrl: bytes > 0 ? publicUrl : null,
        bytes,
        note: `Captured via Node playwright${waitForSelector ? ` (selector: ${waitForSelector})` : ''}${settleMs ? ` (+${settleMs}ms)` : ''}`,
      });
    } catch {}

    const cli = findPlaywrightCli();
    if (!cli) {
      return makeCaptureResult({
        ok: false,
        driver: this.id,
        url,
        viewport,
        durationMs: Date.now() - t0,
        reason: 'playwright_not_installed',
        hint: 'Install playwright (npm or python) or switch driver.',
      });
    }

    // When waitForSelector is requested (or waitMs > 0), drive Python playwright
    // alongside the CLI binary when available because `playwright screenshot`
    // has no CSS selector wait flag.
    if (waitForSelector || settleMs > 0) {
      const pyCandidates = [path.join(path.dirname(cli), 'python3'), 'python3'];
      const pyScript = [
        'import sys',
        'from playwright.sync_api import sync_playwright',
        'url, out_file, w, h, sel, wait_ms = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5], int(sys.argv[6])',
        'with sync_playwright() as p:',
        '    b = p.chromium.launch()',
        '    try:',
        '        page = b.new_page(viewport={"width": w, "height": h})',
        '        page.goto(url, wait_until="networkidle", timeout=30000)',
        '        if sel:',
        '            page.wait_for_selector(sel, timeout=15000)',
        '        if wait_ms > 0:',
        '            page.wait_for_timeout(wait_ms)',
        '        page.screenshot(path=out_file, full_page=False)',
        '    finally:',
        '        b.close()',
      ].join('\n');
      for (const py of pyCandidates) {
        try {
          await execFileAsync(
            py,
            ['-c', pyScript, url, outFile, String(vp.width), String(vp.height), waitForSelector || '', String(settleMs)],
            { timeout: 45000 }
          );
          const bytes = fs.existsSync(outFile) ? fs.statSync(outFile).size : 0;
          if (bytes > 0) {
            return makeCaptureResult({
              ok: true,
              driver: this.id,
              url,
              viewport,
              durationMs: Date.now() - t0,
              file: outFile,
              publicUrl,
              bytes,
              note: `Captured via Python playwright (${py})${waitForSelector ? ` (selector: ${waitForSelector})` : ''}${settleMs ? ` (+${settleMs}ms)` : ''}`,
            });
          }
        } catch (err) {
          if (py === pyCandidates[pyCandidates.length - 1] && waitForSelector) {
            return makeCaptureResult({
              ok: false,
              driver: this.id,
              url,
              viewport,
              durationMs: Date.now() - t0,
              reason: 'playwright_wait_failed',
              hint: String(err.stderr || err.message || err).slice(0, 220),
            });
          }
        }
      }
    }

    try {
      const cliArgs = ['screenshot', '--viewport-size', `${vp.width},${vp.height}`];
      if (settleMs > 0) cliArgs.push('--wait-for-timeout', String(settleMs));
      cliArgs.push(url, outFile);
      await execFileAsync(cli, cliArgs, { timeout: 30000 + settleMs });
      const bytes = fs.existsSync(outFile) ? fs.statSync(outFile).size : 0;
      return makeCaptureResult({
        ok: bytes > 0,
        driver: this.id,
        url,
        viewport,
        durationMs: Date.now() - t0,
        file: outFile,
        publicUrl: bytes > 0 ? publicUrl : null,
        bytes,
        note: `Captured via CLI (${cli})${settleMs ? ` (+${settleMs}ms)` : ''}`,
      });
    } catch (err) {
      return makeCaptureResult({
        ok: false,
        driver: this.id,
        url,
        viewport,
        durationMs: Date.now() - t0,
        reason: 'playwright_cli_failed',
        hint: String(err.stderr || err.message || err).slice(0, 220),
      });
    }
  },
};
