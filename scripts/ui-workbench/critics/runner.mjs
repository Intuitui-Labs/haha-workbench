#!/usr/bin/env node
/**
 * Visual Critic Runner CLI — delegates to @axe-core/playwright adapter.
 */
import { fileURLToPath } from 'node:url';
import { axeCritic } from './axe.critic.mjs';

const __filename = fileURLToPath(import.meta.url);

export async function runVisualCritics(req) {
  return axeCritic.audit(req);
}

function getArg(args, flag, fallback) {
  const idx = args.indexOf(flag);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : fallback;
}

if (process.argv[1] === __filename) {
  const args = process.argv.slice(2);
  const url = getArg(args, '--url', 'http://127.0.0.1:8081/welcome');
  const viewport = getArg(args, '--viewport', 'mobile');
  const waitForSelector = getArg(args, '--wait-selector', undefined);
  const waitMs = Number(getArg(args, '--wait-ms', '800'));
  const result = await runVisualCritics({ url, viewport, waitForSelector, waitMs });
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.ok ? 0 : 1;
}
