/**
 * Shared Playwright Chromium launcher.
 * Uses Playwright's bundled browser if present, otherwise reuses system Chrome/Chromium.
 */
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

function findSystemChrome() {
  for (const bin of ['google-chrome', 'chromium', 'chromium-browser']) {
    try {
      const p = execFileSync('which', [bin], { encoding: 'utf8' }).trim();
      if (p) return p;
    } catch {}
  }
  return null;
}

export async function launchChromium(options = {}) {
  const executablePath = findSystemChrome();
  return chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
    ...options,
  });
}
