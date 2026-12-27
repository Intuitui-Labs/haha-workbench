#!/usr/bin/env node
/**
 * End-to-End Integration Suite for HAHA UI Workbench.
 * Tests BOTH happy paths AND failure/edge paths against a real running serve.mjs
 * instance so adapter drift, path traversal, or silent false positives fail loudly.
 *
 * Usage:
 *   node scripts/ui-workbench/test-e2e.mjs
 */

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 4499;
const BASE = `http://127.0.0.1:${PORT}`;
const REPO = path.resolve(__dirname, '..', '..');

const results = [];
async function test(name, fn) {
  const t0 = Date.now();
  try {
    await fn();
    results.push({ name, ok: true, ms: Date.now() - t0 });
    console.log(`PASS  ${name} (${Date.now() - t0}ms)`);
  } catch (err) {
    results.push({ name, ok: false, ms: Date.now() - t0, error: String(err.message || err) });
    console.error(`FAIL  ${name}: ${err.message || err}`);
  }
}

async function waitForServer(timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${BASE}/api/health`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`serve.mjs did not start on ${BASE} within ${timeoutMs}ms`);
}

async function postJson(p, body) {
  const r = await fetch(`${BASE}${p}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  let json = null;
  try {
    json = await r.json();
  } catch {}
  return { status: r.status, json };
}

const server = spawn('node', [path.join(__dirname, 'serve.mjs'), '--repo', REPO, '--port', String(PORT)], {
  stdio: ['ignore', 'pipe', 'pipe'],
});

try {
  await waitForServer();

  // --- HAPPY PATHS ---
  await test('GET /api/health returns ok', async () => {
    const r = await fetch(`${BASE}/api/health`);
    assert.equal(r.status, 200);
    const j = await r.json();
    assert.equal(j.ok, true);
    assert.equal(j.workbench, 'haha-ui-workbench');
  });

  await test('GET /, /canvas, /preview, /inspector-bridge.js return 200', async () => {
    for (const route of ['/', '/canvas', '/preview', '/inspector-bridge.js']) {
      const r = await fetch(`${BASE}${route}`);
      assert.equal(r.status, 200, `${route} returned ${r.status}`);
    }
  });

  await test('GET /api/drivers exposes 5 adapters with honest lightpanda capability', async () => {
    const j = await fetch(`${BASE}/api/drivers`).then((x) => x.json());
    assert.equal(j.drivers.length, 5);
    const lp = j.drivers.find((d) => d.id === 'lightpanda');
    assert.equal(lp.capabilities.canScreenshot, false);
  });

  await test('POST /api/capture (playwright Node launchChromium) captures /preview', async () => {
    const { status, json } = await postJson('/api/capture', {
      driverId: 'playwright',
      url: `${BASE}/preview`,
      viewport: 'mobile',
      waitMs: 200,
    });
    assert.equal(status, 200);
    assert.equal(json.ok, true, json.hint || json.reason);
    assert.ok(json.bytes > 5000, `screenshot too small: ${json.bytes}B`);
    assert.ok(json.note.includes('Node playwright'), `expected Node playwright path, got: ${json.note}`);
  });

  await test('POST /api/audit (@axe-core/playwright) returns structured critic result', async () => {
    const { status, json } = await postJson('/api/audit', {
      url: `${BASE}/preview`,
      viewport: 'mobile',
      waitMs: 200,
    });
    assert.equal(status, 200);
    assert.equal(json.critic, 'axe-playwright-critic');
    assert.ok(typeof json.summary.errors === 'number');
    assert.ok(Array.isArray(json.findings));
  });

  await test('POST /api/trace (Playwright Trace Viewer) emits trace.zip', async () => {
    const { status, json } = await postJson('/api/trace', {
      label: 'e2e-smoke',
      url: `${BASE}/preview`,
      viewport: 'mobile',
      maxLinks: 1,
      waitMs: 200,
    });
    assert.equal(status, 200);
    assert.equal(json.ok, true);
    assert.ok(fs.existsSync(json.traceFile), 'trace.zip missing');
  });

  await test('POST /api/tokens/diff (Style Dictionary v5) patches DTCG/CSS/Dart without mutating disk', async () => {
    const dtcgPath = path.join(__dirname, 'workspaces', 'haha-workbench', 'tokens.dtcg.json');
    const before = fs.existsSync(dtcgPath) ? fs.readFileSync(dtcgPath, 'utf8') : null;
    const { status, json } = await postJson('/api/tokens/diff', {
      patches: [{ path: 'color.primary', value: '#112233' }],
    });
    assert.equal(status, 200);
    assert.equal(json.ok, true);
    const dtcg = json.diffs.find((d) => d.format === 'dtcg');
    const css = json.diffs.find((d) => d.format === 'css');
    const dart = json.diffs.find((d) => d.format === 'dart');
    assert.ok(dtcg.after.includes('#112233'));
    assert.ok(css.after.toLowerCase().includes('112233'));
    assert.ok(dart.after.toUpperCase().includes('112233'));
    const afterDisk = fs.existsSync(dtcgPath) ? fs.readFileSync(dtcgPath, 'utf8') : null;
    assert.equal(afterDisk, before, 'diff() must not mutate tokens.dtcg.json on disk');
  });

  await test('POST /api/design-md/generate and GET /api/design-md succeed', async () => {
    const { status, json } = await postJson('/api/design-md/generate', {});
    assert.equal(status, 200);
    assert.equal(json.ok, true);
    assert.ok(json.bytes > 200);
    const md = await fetch(`${BASE}/api/design-md`).then((x) => x.text());
    assert.ok(md.includes('# DESIGN.md'));
  });

  await test('Review pin lifecycle (create -> ticket -> resolve)', async () => {
    const targetId = 'e2e:temp-target';
    const created = await postJson('/api/reviews', {
      targetId,
      viewport: 'mobile',
      note: 'E2E spatial pin check',
      rect: { x: 10, y: 20, width: 100, height: 40 },
    });
    assert.equal(created.status, 201);
    const pinId = created.json.pin.id;
    const ticket = await fetch(`${BASE}/api/reviews/ticket?targetId=${encodeURIComponent(targetId)}&pinId=${encodeURIComponent(pinId)}`);
    assert.equal(ticket.status, 200);
    assert.ok((await ticket.text()).includes('E2E spatial pin check'));
    const patch = await fetch(`${BASE}/api/reviews/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetId, pinId, status: 'resolved' }),
    });
    assert.equal(patch.status, 200);
    assert.equal((await patch.json()).pin.status, 'resolved');
  });

  await test('GET /api/canvas and /api/canvas/worktrees return valid data', async () => {
    const canvas = await fetch(`${BASE}/api/canvas`).then((x) => x.json());
    assert.ok(Array.isArray(canvas.artboards) && canvas.artboards.length >= 1);
    const wt = await fetch(`${BASE}/api/canvas/worktrees`).then((x) => x.json());
    assert.equal(wt.ok, true);
    assert.ok(Array.isArray(wt.worktrees) && wt.worktrees.length >= 1);
  });

  // --- FAILURE / EDGE PATHS ---
  await test('Edge: GET /api/file blocks path traversal', async () => {
    const r = await fetch(`${BASE}/api/file?path=../../../../etc/passwd`);
    assert.equal(r.status, 404);
  });

  await test('Edge: POST /api/repo without repoPath returns 400', async () => {
    const { status, json } = await postJson('/api/repo', {});
    assert.equal(status, 400);
    assert.equal(json.ok, false);
  });

  await test('Edge: GET /api/reviews/ticket for missing pin returns 404', async () => {
    const r = await fetch(`${BASE}/api/reviews/ticket?targetId=missing&pinId=missing`);
    assert.equal(r.status, 404);
  });

  await test('Edge: POST /api/drivers/active rejects unknown driver with 400 without crashing server', async () => {
    const { status } = await postJson('/api/drivers/active', { driverId: 'does-not-exist' });
    assert.equal(status, 400, `expected 400, got ${status}`);
    const health = await fetch(`${BASE}/api/health`);
    assert.equal(health.status, 200);
  });

  await test('Security: SSRF guard blocks file:// and cloud metadata URLs on /api/capture', async () => {
    const r1 = await postJson('/api/capture', { driverId: 'playwright', url: 'file:///etc/passwd', viewport: 'mobile' });
    assert.equal(r1.status, 400);
    const r2 = await postJson('/api/capture', { driverId: 'playwright', url: 'http://169.254.169.254/latest/meta-data/', viewport: 'mobile' });
    assert.equal(r2.status, 400);
  });

  await test('Security: CSRF Origin guard blocks cross-origin mutating requests with 403', async () => {
    const r = await fetch(`${BASE}/api/repo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: JSON.stringify({ repoPath: '/tmp' }),
    });
    assert.equal(r.status, 403);
  });

  await test('Security: Request body over 1 MB returns 413', async () => {
    const big = JSON.stringify({ pad: 'a'.repeat(1024 * 1024 + 500) });
    const r = await fetch(`${BASE}/api/repo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: big,
    });
    assert.equal(r.status, 413);
  });

  await test('Edge: Invalid JSON body returns 400', async () => {
    const r = await fetch(`${BASE}/api/repo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad json',
    });
    assert.equal(r.status, 400);
  });

  await test('Hygiene: Default canvas contains no hardcoded external repo URLs', async () => {
    const canvas = await fetch(`${BASE}/api/canvas`).then((x) => x.json());
    const serialized = JSON.stringify(canvas);
    assert.ok(!serialized.includes('fix/expo-web-config'), 'found hardcoded EdLove branch');
    assert.ok(!serialized.includes(':8081/welcome'), 'found hardcoded :8081 URL');
    assert.ok(!serialized.includes(':8083/'), 'found hardcoded :8083 URL');
  });

  await test('Ops: POST /api/artifacts/prune succeeds cleanly', async () => {
    const { status, json } = await postJson('/api/artifacts/prune', { max: 50 });
    assert.equal(status, 200);
    assert.equal(json.ok, true);
  });

  await test('P3: GET /proxy injects inspector-bridge.js into loopback HTML', async () => {
    const r = await fetch(`${BASE}/proxy?url=${encodeURIComponent(`${BASE}/preview`)}`);
    assert.equal(r.status, 200);
    const html = await r.text();
    assert.ok(html.includes('<base href='), 'missing injected <base> tag');
    assert.ok(html.includes('/inspector-bridge.js'), 'missing injected inspector-bridge.js');
  });

  await test('P3: GET /proxy blocks SSRF remote URLs with 400', async () => {
    const r = await fetch(`${BASE}/proxy?url=${encodeURIComponent('http://169.254.169.254/latest/meta-data/')}`);
    assert.equal(r.status, 400);
  });

  await test('P3: POST /api/ci-check returns structured capture + audit report', async () => {
    const { status, json } = await postJson('/api/ci-check', {
      url: `${BASE}/preview`,
      viewport: 'mobile',
      waitMs: 150,
    });
    assert.equal(status, 200);
    assert.ok(json.capture && json.audit && json.baseline);
    assert.equal(json.capture.ok, true);
  });

  await test('P3: Style Dictionary v5 emits ts/es6 format cleanly', async () => {
    const { status, json } = await postJson('/api/tokens/diff', {
      patches: [{ path: 'color.primary', value: '#445566' }],
    });
    assert.equal(status, 200);
    const ts = json.diffs.find((d) => d.format === 'ts');
    assert.ok(ts && ts.after.includes('#445566'), 'missing ts/es6 token output');
  });

  await test('Edge: POST /api/capture with lightpanda returns honest no_graphical_rendering', async () => {
    const { status, json } = await postJson('/api/capture', {
      driverId: 'lightpanda',
      url: `${BASE}/preview`,
      viewport: 'mobile',
    });
    assert.equal(status, 200);
    assert.equal(json.ok, false);
    assert.equal(json.reason, 'no_graphical_rendering');
  });

  await test('Edge: POST /api/capture against unreachable port fails cleanly', async () => {
    const { status, json } = await postJson('/api/capture', {
      driverId: 'playwright',
      url: 'http://127.0.0.1:59999/',
      viewport: 'mobile',
    });
    assert.equal(status, 200);
    assert.equal(json.ok, false);
  });
} finally {
  server.kill('SIGTERM');
}

const passed = results.filter((r) => r.ok).length;
const failed = results.filter((r) => !r.ok).length;
console.log(`\nE2E Summary: ${passed} passed, ${failed} failed (${results.length} total)`);
process.exitCode = failed === 0 ? 0 : 1;
