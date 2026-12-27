/**
 * Thin IUiCriticPort adapter over @axe-core/playwright (replaces custom WCAG/DOM audit scripts).
 * Adds only two minimal runtime checks axe-core doesn't cover: blank hydration and horizontal overflow.
 */
import AxeBuilder from '@axe-core/playwright';
import { launchChromium } from '../adapters/browser-launch.mjs';
import { VIEWPORTS } from '../core/capture-port.mjs';

function mapImpact(impact) {
  if (impact === 'critical' || impact === 'serious') return 'error';
  if (impact === 'moderate') return 'warn';
  return 'info';
}

export const axeCritic = {
  id: 'axe-playwright-critic',
  label: 'axe-core + Playwright Critic',
  async audit({ url, viewport = 'mobile', waitForSelector, waitMs = 500 }) {
    const t0 = Date.now();
    const vp = VIEWPORTS[viewport] || VIEWPORTS.mobile;
    const browser = await launchChromium();
    const consoleErrors = [];
    const findings = [];

    try {
      const context = await browser.newContext({ viewport: vp });
      const page = await context.newPage();
      page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));
      page.on('console', (m) => {
        if (m.type() === 'error') consoleErrors.push(`console.error: ${m.text()}`);
      });

      await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
      if (waitForSelector) await page.waitForSelector(waitForSelector, { timeout: 15000 });
      if (waitMs > 0) await page.waitForTimeout(Number(waitMs));

      const layout = await page.evaluate(() => ({
        textLength: (document.body?.innerText || '').trim().length,
        scrollWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
      }));
      if (layout.textLength < 10) {
        findings.push({
          ruleId: 'blank_hydration',
          severity: 'error',
          message: `Page appears blank or unhydrated (visible text length = ${layout.textLength}).`,
          measured: layout,
        });
      }
      if (layout.scrollWidth > layout.viewportWidth + 1) {
        findings.push({
          ruleId: 'horizontal_overflow',
          severity: 'error',
          message: `Horizontal overflow: scrollWidth (${layout.scrollWidth}px) > viewport (${layout.viewportWidth}px).`,
          measured: layout,
        });
      }

      const axe = await new AxeBuilder({ page }).analyze();
      for (const v of axe.violations) {
        const firstNode = v.nodes?.[0];
        findings.push({
          ruleId: v.id === 'color-contrast' ? 'contrast_wcag_aa' : v.id,
          severity: mapImpact(v.impact),
          message: `${v.help} (${v.nodes.length} node${v.nodes.length === 1 ? '' : 's'})`,
          selector: firstNode?.target?.join(' '),
          textSnippet: (firstNode?.html || '').slice(0, 120),
          measured: { impact: v.impact, nodes: v.nodes.length, helpUrl: v.helpUrl },
        });
      }

      if (consoleErrors.length) {
        findings.push({
          ruleId: 'console_error',
          severity: 'warn',
          message: `${consoleErrors.length} runtime console/page error(s) detected.`,
          measured: { count: consoleErrors.length },
        });
      }
    } finally {
      await browser.close();
    }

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
      consoleErrors: consoleErrors.slice(0, 20),
      timestamp: new Date().toISOString(),
    };
  },
};
