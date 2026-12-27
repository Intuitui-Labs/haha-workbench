/**
 * Adapters: agent-browser (Vercel Labs), playwright-cli (Microsoft), Lightpanda (Zig CDP)
 */

import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { makeCaptureResult, VIEWPORTS } from '../core/capture-port.mjs';

const execFileAsync = promisify(execFile);

function findBin(name) {
  try {
    return execFileSync('which', [name], { encoding: 'utf8' }).trim() || null;
  } catch {
    return null;
  }
}

export const agentBrowserAdapter = {
  id: 'agent-browser',
  label: 'agent-browser (Vercel Rust CLI)',
  capabilities: {
    canScreenshot: true,
    canDomSnapshot: true,
    canInteract: true,
    tokenEfficiency: 'very-high',
    notes: 'Token-lean accessibility tree + screenshot CLI for AI coding agents.',
  },
  async probe() {
    const bin = findBin('agent-browser');
    return {
      available: Boolean(bin),
      binary: bin,
      detail: bin ? `Found ${bin}` : 'Not installed (npm i -g agent-browser)',
    };
  },
  async capture({ url, viewport = 'mobile', outFile, publicUrl, waitForSelector, waitMs }) {
    const bin = findBin('agent-browser');
    const t0 = Date.now();
    if (!bin) {
      return makeCaptureResult({
        ok: false,
        driver: this.id,
        url,
        viewport,
        durationMs: Date.now() - t0,
        reason: 'not_installed',
        hint: 'npm i -g agent-browser',
      });
    }
    const vp = VIEWPORTS[viewport] || VIEWPORTS.mobile;
    const settleMs = Math.max(800, Number(waitMs) > 0 ? Number(waitMs) : 0);
    const session = `haha-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    try {
      await execFileAsync(bin, ['--session', session, 'open', url], { timeout: 25000 });
      await execFileAsync(bin, ['--session', session, 'set', 'viewport', String(vp.width), String(vp.height)], { timeout: 10000 });
      if (waitForSelector) {
        await execFileAsync(bin, ['--session', session, 'wait', waitForSelector], { timeout: 15000 }).catch(() => {});
      }
      await new Promise((r) => setTimeout(r, settleMs));
      await execFileAsync(bin, ['--session', session, 'screenshot', outFile], { timeout: 15000 });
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
        reason: bytes > 0 ? null : 'empty_screenshot',
        note: `Captured via ${bin} (${vp.width}x${vp.height}${waitForSelector ? `, selector: ${waitForSelector}` : ''}, +${settleMs}ms)`,
      });
    } catch (err) {
      return makeCaptureResult({
        ok: false,
        driver: this.id,
        url,
        viewport,
        durationMs: Date.now() - t0,
        reason: 'agent_browser_failed',
        hint: String(err.stderr || err.message || err).slice(0, 220),
      });
    } finally {
      await execFileAsync(bin, ['--session', session, 'close'], { timeout: 8000 }).catch(() => {});
    }
  },
};

export const playwrightCliAdapter = {
  id: 'playwright-cli',
  label: 'playwright-cli (Microsoft)',
  capabilities: {
    canScreenshot: true,
    canDomSnapshot: true,
    canInteract: true,
    tokenEfficiency: 'high',
    notes: 'Microsoft token-lean CLI alternative to full Playwright MCP server.',
  },
  async probe() {
    const bin = findBin('playwright-cli');
    return {
      available: Boolean(bin),
      binary: bin,
      detail: bin ? `Found ${bin}` : 'Not installed (npm i -g @playwright/cli)',
    };
  },
  async capture({ url, viewport = 'mobile', outFile, publicUrl, waitForSelector, waitMs }) {
    const bin = findBin('playwright-cli');
    const t0 = Date.now();
    if (!bin) {
      return makeCaptureResult({
        ok: false,
        driver: this.id,
        url,
        viewport,
        durationMs: Date.now() - t0,
        reason: 'not_installed',
        hint: 'npm i -g @playwright/cli',
      });
    }
    const vp = VIEWPORTS[viewport] || VIEWPORTS.mobile;
    const settleMs = Math.max(800, Number(waitMs) > 0 ? Number(waitMs) : 0);
    const session = `haha-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    try {
      await execFileAsync(bin, [`-s=${session}`, 'open', url], { timeout: 25000 });
      await execFileAsync(bin, [`-s=${session}`, 'resize', String(vp.width), String(vp.height)], { timeout: 10000 });
      await new Promise((r) => setTimeout(r, settleMs));
      await execFileAsync(bin, [`-s=${session}`, 'screenshot', '--filename', outFile], { timeout: 15000 });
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
        reason: bytes > 0 ? null : 'empty_screenshot',
        note: `Captured via ${bin} (${vp.width}x${vp.height}${waitForSelector ? '; selector wait unsupported in CLI' : ''}, +${settleMs}ms)`,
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
    } finally {
      await execFileAsync(bin, [`-s=${session}`, 'close'], { timeout: 8000 }).catch(() => {});
    }
  },
};

export const lightpandaAdapter = {
  id: 'lightpanda',
  label: 'Lightpanda (Zig CDP)',
  capabilities: {
    canScreenshot: false,
    canDomSnapshot: true,
    canInteract: true,
    tokenEfficiency: 'very-high',
    notes: 'Fast DOM/JS engine (~11 MB RAM, ~65 ms start) — NO graphical rendering, cannot take screenshots.',
  },
  async probe() {
    const bin = findBin('lightpanda');
    return {
      available: Boolean(bin),
      binary: bin,
      detail: bin ? `Found ${bin}` : 'Not installed (DOM-only, no graphical rendering)',
    };
  },
  async capture({ url, viewport = 'mobile' }) {
    return makeCaptureResult({
      ok: false,
      driver: this.id,
      url,
      viewport,
      durationMs: 0,
      reason: 'no_graphical_rendering',
      hint: 'Lightpanda does not render pixels — use for DOM/JS checks, not visual screenshots.',
    });
  },
};
