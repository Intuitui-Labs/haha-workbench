/**
 * Shared Playwright Chromium launcher (cross-platform).
 * Reuses system Chrome/Chromium if available, otherwise Playwright's bundled browser.
 */
import { chromium } from 'playwright';
import { findBin } from '../core/safe-io.mjs';

function findSystemChrome() {
  for (const bin of ['google-chrome', 'chromium', 'chromium-browser', 'chrome']) {
    const p = findBin(bin);
    if (p) return p;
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
