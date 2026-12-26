/**
 * Adapter: Chrome Headless (--screenshot)
 * Zero npm dependencies; uses system google-chrome / chromium binary directly.
 */

import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { makeCaptureResult, VIEWPORTS } from '../core/capture-port.mjs';

const execFileAsync = promisify(execFile);

function findChrome() {
  for (const bin of ['google-chrome', 'chromium', 'chromium-browser']) {
    try {
      const out = execFileSync('which', [bin], { encoding: 'utf8' }).trim();
      if (out) return out;
    } catch {}
  }
  return null;
}

export const chromeHeadlessAdapter = {
  id: 'chrome-headless',
  label: 'Chrome Headless (zero-dep)',
  capabilities: {
    canScreenshot: true,
    canDomSnapshot: true,
    canInteract: false,
    tokenEfficiency: 'high',
    notes: 'Fast zero-dependency pixel screenshot baseline using local Chrome binary.',
  },
  async probe() {
    const bin = findChrome();
    return {
      available: Boolean(bin),
      binary: bin,
      detail: bin ? `Found ${bin}` : 'No google-chrome or chromium binary on PATH',
    };
  },
  async capture({ url, viewport = 'mobile', outFile, publicUrl, waitForSelector, waitMs }) {
    const bin = findChrome();
    const t0 = Date.now();
    if (!bin) {
      return makeCaptureResult({
        ok: false,
        driver: this.id,
        url,
        viewport,
        durationMs: Date.now() - t0,
        reason: 'chrome_not_found',
        hint: 'Install google-chrome or chromium, or switch to another driver.',
      });
    }
    const vp = VIEWPORTS[viewport] || VIEWPORTS.mobile;
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    const budgetMs = Math.max(2500, Number(waitMs) > 0 ? Number(waitMs) : 0);
    const timeoutMs = Math.max(25000, budgetMs + 15000);
    try {
      await execFileAsync(
        bin,
        [
          '--headless=new',
          '--no-sandbox',
          '--disable-gpu',
          '--disable-dev-shm-usage',
          '--hide-scrollbars',
          `--window-size=${vp.width},${vp.height}`,
          `--virtual-time-budget=${budgetMs}`,
          `--screenshot=${outFile}`,
          url,
        ],
        { timeout: timeoutMs }
      );
      const bytes = fs.existsSync(outFile) ? fs.statSync(outFile).size : 0;
      const selectorNote = waitForSelector
        ? `; waitForSelector('${waitForSelector}') unsupported in chrome-headless CLI (used virtual-time-budget=${budgetMs}ms)`
        : budgetMs > 2500
          ? `; virtual-time-budget=${budgetMs}ms`
          : '';
      return makeCaptureResult({
        ok: bytes > 0,
        driver: this.id,
        url,
        viewport,
        durationMs: Date.now() - t0,
        file: outFile,
        publicUrl: bytes > 0 ? publicUrl : null,
        bytes,
        reason: bytes > 0 ? null : 'empty_screenshot',
        note: `Captured via ${bin}${selectorNote}`,
      });
    } catch (err) {
      return makeCaptureResult({
        ok: false,
        driver: this.id,
        url,
        viewport,
        durationMs: Date.now() - t0,
        reason: 'chrome_capture_failed',
        hint: String(err.stderr || err.message || err).slice(0, 220),
      });
    }
  },
};
