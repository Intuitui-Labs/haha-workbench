#!/usr/bin/env node
/**
 * Phase 2: Visual Critic Runner CLI
 * Usage:
 *   node scripts/ui-workbench/critics/runner.mjs --url http://127.0.0.1:8081/welcome --viewport mobile --wait-selector .sanctuary-welcome-main --wait-ms 800
 */

import { fileURLToPath } from 'node:url';
import { domLayoutCritic } from './dom-layout.critic.mjs';

const __filename = fileURLToPath(import.meta.url);

export async function runVisualCritics(req) {
  return domLayoutCritic.audit(req);
}

function getArg(args, flag, fallback) {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return fallback;
  return args[idx + 1];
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
