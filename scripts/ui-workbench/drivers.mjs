#!/usr/bin/env node
/**
 * Universal Placid UI Workbench — Hexagonal Driver Registry & Realtime Switcher
 *
 * Usage:
 *   node drivers.mjs probe
 *   node drivers.mjs capture --driver chrome-headless --url http://127.0.0.1:4420/preview --viewport mobile
 *   node drivers.mjs compare --url http://127.0.0.1:4420/preview --viewport mobile
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertCaptureAdapter } from './core/capture-port.mjs';
import { chromeHeadlessAdapter } from './adapters/chrome-headless.adapter.mjs';
import { playwrightAdapter } from './adapters/playwright.adapter.mjs';
import {
  agentBrowserAdapter,
  playwrightCliAdapter,
  lightpandaAdapter,
} from './adapters/alt-browsers.adapter.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const SNAPSHOTS_DIR = path.join(__dirname, 'snapshots');

export const ADAPTERS = [
  chromeHeadlessAdapter,
  playwrightAdapter,
  agentBrowserAdapter,
  playwrightCliAdapter,
  lightpandaAdapter,
].map(assertCaptureAdapter);

const ADAPTER_MAP = new Map(ADAPTERS.map((a) => [a.id, a]));
let activeDriverId = 'chrome-headless';

export function getActiveDriverId() {
  return activeDriverId;
}

export function setActiveDriverId(id) {
  if (!ADAPTER_MAP.has(id)) {
    throw new Error(`Unknown driver '${id}'. Valid: ${ADAPTERS.map((a) => a.id).join(', ')}`);
  }
  activeDriverId = id;
  return activeDriverId;
}

export async function probeAllDrivers() {
  const drivers = await Promise.all(
    ADAPTERS.map(async (adapter) => {
      const status = await adapter.probe();
      return {
        id: adapter.id,
        label: adapter.label,
        active: adapter.id === activeDriverId,
        capabilities: adapter.capabilities,
        ...status,
      };
    })
  );
  return { activeDriverId, drivers };
}

export async function captureWithDriver({ driverId, url, viewport = 'mobile', waitForSelector, waitMs }) {
  const id = driverId || activeDriverId;
  const adapter = ADAPTER_MAP.get(id);
  if (!adapter) throw new Error(`Unknown driver '${id}'`);
  const safeName = `${id}__${viewport}__${Date.now()}.png`;
  const outFile = path.join(SNAPSHOTS_DIR, safeName);
  const publicUrl = `/snapshots/${safeName}`;
  return adapter.capture({ url, viewport, outFile, publicUrl, waitForSelector, waitMs });
}

export async function compareDrivers({ url, viewport = 'mobile', driverIds, waitForSelector, waitMs }) {
  const ids = Array.isArray(driverIds) && driverIds.length ? driverIds : ADAPTERS.map((a) => a.id);
  const results = [];
  for (const id of ids) {
    const adapter = ADAPTER_MAP.get(id);
    if (!adapter) continue;
    const probe = await adapter.probe();
    if (!probe.available && adapter.capabilities.canScreenshot) {
      results.push({
        ok: false,
        driver: id,
        label: adapter.label,
        available: false,
        viewport,
        durationMs: 0,
        reason: 'not_installed',
        hint: probe.detail,
        capabilities: adapter.capabilities,
      });
      continue;
    }
    const res = await captureWithDriver({ driverId: id, url, viewport, waitForSelector, waitMs });
    results.push({ ...res, label: adapter.label, available: probe.available, capabilities: adapter.capabilities });
  }
  return { url, viewport, comparedAt: new Date().toISOString(), results };
}

function getArg(args, flag, fallback) {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return fallback;
  return args[idx + 1];
}

if (process.argv[1] === __filename) {
  const [, , cmd, ...rest] = process.argv;
  const waitForSelector = getArg(rest, '--wait-selector', undefined);
  const waitMsRaw = getArg(rest, '--wait-ms', undefined);
  const waitMs = waitMsRaw ? Number(waitMsRaw) : undefined;
  if (cmd === 'probe') {
    console.log(JSON.stringify(await probeAllDrivers(), null, 2));
  } else if (cmd === 'capture') {
    console.log(
      JSON.stringify(
        await captureWithDriver({
          driverId: getArg(rest, '--driver', activeDriverId),
          url: getArg(rest, '--url', 'http://127.0.0.1:4420/preview'),
          viewport: getArg(rest, '--viewport', 'mobile'),
          waitForSelector,
          waitMs,
        }),
        null,
        2
      )
    );
  } else if (cmd === 'compare') {
    console.log(
      JSON.stringify(
        await compareDrivers({
          url: getArg(rest, '--url', 'http://127.0.0.1:4420/preview'),
          viewport: getArg(rest, '--viewport', 'mobile'),
          waitForSelector,
          waitMs,
        }),
        null,
        2
      )
    );
  } else {
    console.log('Usage:\n  node drivers.mjs probe\n  node drivers.mjs capture --driver <id> --url <url> --viewport <mobile|tablet|desktop> [--wait-selector <css>] [--wait-ms <ms>]\n  node drivers.mjs compare --url <url> --viewport <mobile|tablet|desktop> [--wait-selector <css>] [--wait-ms <ms>]');
  }
}
