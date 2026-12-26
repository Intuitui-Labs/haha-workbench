/**
 * Phase 2: Self-Healing Deterministic Visual & DOM Layout Critic
 * Implements IUiCriticPort checks against a live URL via audit-script.py (Playwright):
 *  - blank_hydration
 *  - horizontal_overflow
 *  - crushed_text_column (catches narrow stacked words like EdLove 390px bug)
 *  - cta_below_fold (detects both viewport-fold and inner-scroll-container clipping)
 *  - contrast_wcag_aa (body >= 4.5:1, large >= 3.0:1)
 *  - console_error
 */

import { execFile, execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { VIEWPORTS } from '../core/capture-port.mjs';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const AUDIT_SCRIPT = path.join(__dirname, 'audit-script.py');

function findPythonWithPlaywright() {
  const candidates = ['/opt/pyenv/shims/python3', 'python3'];
  for (const py of candidates) {
    try {
      execFileSync(py, ['-c', 'import playwright.sync_api'], { stdio: 'ignore' });
      return py;
    } catch {}
  }
  return null;
}

export const domLayoutCritic = {
  id: 'dom-layout-critic',
  label: 'DOM & Visual Layout Critic (Playwright)',
  async audit({
    url,
    viewport = 'mobile',
    waitForSelector,
    waitMs = 500,
    primaryCtaLabels = ['explore as guest', 'continue', 'get started', 'log in', 'sign in', 'submit'],
  }) {
    const t0 = Date.now();
    const vp = VIEWPORTS[viewport] || VIEWPORTS.mobile;
    const py = findPythonWithPlaywright();
    if (!py) {
      return {
        ok: false,
        critic: this.id,
        url,
        viewport,
        durationMs: Date.now() - t0,
        summary: { errors: 1, warns: 0, infos: 0 },
        findings: [{ ruleId: 'blank_hydration', severity: 'error', message: 'Python Playwright not available for visual critic.' }],
        consoleErrors: [],
        timestamp: new Date().toISOString(),
      };
    }

    const { stdout } = await execFileAsync(
      py,
      [
        AUDIT_SCRIPT,
        url,
        String(vp.width),
        String(vp.height),
        waitForSelector || '',
        String(Number(waitMs) || 0),
        JSON.stringify(primaryCtaLabels),
      ],
      { timeout: 45000 }
    );
    const parsed = JSON.parse(stdout.trim());
    const findings = parsed.findings || [];
    const summary = {
      errors: findings.filter((f) => f.severity === 'error').length,
      warns: findings.filter((f) => f.severity === 'warn').length,
      infos: findings.filter((f) => f.severity === 'info').length,
    };
    return {
      ok: summary.errors === 0,
      critic: this.id,
      url,
      viewport,
      durationMs: Date.now() - t0,
      summary,
      findings,
      consoleErrors: parsed.consoleErrors || [],
      timestamp: new Date().toISOString(),
    };
  },
};
