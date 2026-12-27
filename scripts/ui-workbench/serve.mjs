#!/usr/bin/env node
/**
 * HAHA Workbench — Universal UI Workbench Server (zero external deps)
 *
 * Security & reliability defaults:
 *   - Binds to 127.0.0.1 only
 *   - Loopback-only Origin check on mutating routes (CSRF guard)
 *   - Loopback-only URL allowlist on capture/audit/trace (SSRF guard; opt in via HAHA_ALLOW_REMOTE_URLS=1)
 *   - 1 MB request body cap (413)
 *   - realpath + trailing path.sep file-read guard (prevents sibling/symlink escape)
 *   - Atomic JSON writes & HTML/CSS escaping on generated preview HTML
 *   - Browser concurrency semaphore (max 2 parallel browser jobs)
 *   - Automatic artifact retention pruning & graceful SIGTERM/SIGINT shutdown
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  captureWithDriver,
  compareDrivers,
  getActiveDriverId,
  probeAllDrivers,
  setActiveDriverId,
  SNAPSHOTS_DIR,
} from './drivers.mjs';
import { scanRepository, slugifyRepo, WORKSPACES_DIR } from './scan-repo.mjs';
import { runVisualCritics } from './critics/runner.mjs';
import {
  createSpatialPin,
  formatPatchTicketMarkdown,
  resolveSourceHint,
} from './pins/pin-store.mjs';
import { runAutoTrace } from './flows/trace-crawler.mjs';
import { createTokenBridge } from './tokens/style-dictionary.adapter.mjs';
import { writeDesignMd } from './tokens/design-md.mjs';
import { buildCatalogFixtures, saveCatalog } from './catalog/generate-fixtures.mjs';
import { loadCanvas, saveCanvas } from './canvas/canvas-store.mjs';
import { listRepoWorktrees } from './canvas/branch-pool.mjs';
import { runCiCheck } from './ci-check.mjs';
import {
  assertAllowedTargetUrl,
  escapeHtml,
  isLoopbackOrigin,
  pruneDirByCount,
  resolveSafeRepoFile,
  safeReadJson,
  sanitizeCssValue,
  writeFileAtomicSync,
} from './core/safe-io.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');
const MAX_BODY_BYTES = 1024 * 1024; // 1 MB
const MAX_CONCURRENT_BROWSER_JOBS = 2;
let activeBrowserJobs = 0;

function getArg(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : fallback;
}

const PORT = Number(getArg('--port', 4420));
let activeRepoPath = path.resolve(getArg('--repo', path.resolve(__dirname, '..', '..')));
let activeSlug = slugifyRepo(activeRepoPath);

try {
  scanRepository(activeRepoPath);
} catch (err) {
  console.warn(`Initial scan warning: ${err.message}`);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.dart': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data, null, 2));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    req.on('data', (c) => {
      if (settled) return;
      total += c.length;
      if (total > MAX_BODY_BYTES) {
        settled = true;
        const err = new Error(`Request body exceeds ${MAX_BODY_BYTES} bytes limit`);
        err.statusCode = 413;
        reject(err);
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch {
        const err = new Error('Invalid JSON request body');
        err.statusCode = 400;
        reject(err);
      }
    });
    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

async function withBrowserSlot(fn) {
  if (activeBrowserJobs >= MAX_CONCURRENT_BROWSER_JOBS) {
    const err = new Error(`Too many concurrent browser jobs (limit ${MAX_CONCURRENT_BROWSER_JOBS}). Retry shortly.`);
    err.statusCode = 429;
    throw err;
  }
  activeBrowserJobs++;
  try {
    return await fn();
  } finally {
    activeBrowserJobs--;
  }
}

function wsDir() {
  return path.join(WORKSPACES_DIR, activeSlug);
}

function reviewsPath() {
  return path.join(wsDir(), 'reviews.json');
}

function loadReviews() {
  return safeReadJson(reviewsPath(), {});
}

function saveReviews(data) {
  writeFileAtomicSync(reviewsPath(), JSON.stringify(data, null, 2) + '\n');
}

function buildLivePreviewHtml() {
  const tokens = safeReadJson(path.join(wsDir(), 'tokens.dtcg.json'), { color: {} });
  const manifest = safeReadJson(path.join(wsDir(), 'manifest.json'), { name: activeSlug, totals: {} });
  const c = (name, fb) => sanitizeCssValue(tokens.color?.[name]?.$value, fb);
  const bg = c('background', '#F5F3EE');
  const surface = c('surface', '#FFFFFF');
  const ink = c('ink', '#1F2328');
  const muted = c('textMuted', '#6B7280');
  const primary = c('primary', '#2563EB');
  const secondary = c('secondary', '#16A34A');
  const border = c('border', '#E5E7EB');
  const error = c('error', '#DC2626');
  const focus = c('focus', '#0EA5E9');
  const swatches = Object.entries(tokens.color || {}).slice(0, 8);
  const title = escapeHtml(manifest.name || activeSlug);
  const sourceLabel = escapeHtml(tokens.source || 'defaults');

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · Live Preview</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Inter,-apple-system,sans-serif;background:${bg};color:${ink};padding:18px;font-size:13px;line-height:1.45}
  .banner{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:10px;background:${surface};border:1px solid ${border};margin-bottom:14px}
  .pill{font-size:10px;font-weight:700;padding:3px 8px;border-radius:999px;background:${secondary};color:${surface}}
  .card{background:${surface};border:1px solid ${border};border-radius:14px;padding:14px;margin-bottom:12px}
  h1{font-size:17px;font-weight:600;margin-bottom:2px}
  h2{font-size:13px;font-weight:600;margin-bottom:8px}
  .muted{color:${muted};font-size:12px}
  .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
  .btn{border:none;border-radius:10px;padding:9px 14px;font-size:12px;font-weight:600;cursor:pointer}
  .btn-primary{background:${primary};color:${surface}}
  .btn-secondary{background:${secondary};color:${ink}}
  .btn-outline{background:transparent;color:${ink};border:1px solid ${border}}
  .btn-error{background:${error};color:#fff}
  .input{width:100%;padding:9px 11px;border-radius:10px;border:1.5px solid ${focus};background:${bg};color:${ink};font-size:12px;margin-top:8px;outline:none}
  .swatches{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}
  .sw{border:1px solid ${border};border-radius:8px;overflow:hidden;font-size:9px;background:${bg}}
  .sw-c{height:24px}
  .sw-l{padding:3px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .stat-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}
  .stat{background:${bg};border:1px solid ${border};border-radius:10px;padding:8px;text-align:center}
  .stat b{display:block;font-size:16px}
</style></head>
<body>
  <div class="banner">
    <div><h1>${title}</h1><div class="muted">Real repo tokens &amp; UI inventory</div></div>
    <span class="pill">LIVE PREVIEW</span>
  </div>
  <div class="card">
    <h2>Indexed Ecosystem</h2>
    <div class="stat-grid">
      <div class="stat"><b>${Number(manifest.totals?.projects) || 0}</b><span class="muted">Projects</span></div>
      <div class="stat"><b>${Number(manifest.totals?.totalLogical) || 0}</b><span class="muted">UI Files</span></div>
      <div class="stat"><b>${Number(manifest.totals?.colorTokens) || 0}</b><span class="muted">Tokens</span></div>
    </div>
  </div>
  <div class="card">
    <h2>Interactive Component States</h2>
    <div class="muted">Styled live from <code>${sourceLabel}</code></div>
    <div class="row">
      <button class="btn btn-primary" onclick="document.getElementById('status').textContent='Primary clicked'">Primary</button>
      <button class="btn btn-secondary" onclick="document.getElementById('status').textContent='Secondary clicked'">Secondary</button>
      <button class="btn btn-outline" onclick="document.getElementById('status').textContent='Outline clicked'">Outline</button>
      <button class="btn btn-error" onclick="document.getElementById('status').textContent='Error clicked'">Alert</button>
    </div>
    <input class="input" placeholder="Focus ring token preview..." />
    <div id="status" class="muted" style="margin-top:8px">Tap any button to test interactivity.</div>
  </div>
  <div class="card">
    <h2>Live Design Tokens</h2>
    <div class="swatches">
      ${swatches.map(([k, v]) => `<div class="sw"><div class="sw-c" style="background:${sanitizeCssValue(v?.$value, '#ccc')}"></div><div class="sw-l">${escapeHtml(k)}</div></div>`).join('')}
    </div>
  </div>
</body></html>`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const pathname = url.pathname;

  try {
    // CSRF guard on mutating requests
    if (req.method === 'POST' || req.method === 'PATCH' || req.method === 'DELETE') {
      if (!isLoopbackOrigin(req.headers.origin)) {
        return sendJson(res, 403, { ok: false, error: 'Cross-origin mutating request blocked' });
      }
    }

    if (pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        workbench: 'haha-ui-workbench',
        activeRepoPath,
        activeSlug,
        activeDriverId: getActiveDriverId(),
        activeBrowserJobs,
      });
    }
    if (pathname === '/api/repo' && req.method === 'POST') {
      const body = await readBody(req);
      if (!body.repoPath) return sendJson(res, 400, { ok: false, error: 'repoPath is required' });
      const manifest = scanRepository(body.repoPath);
      activeRepoPath = manifest.repoRoot;
      activeSlug = manifest.slug;
      return sendJson(res, 200, { ok: true, manifest });
    }
    if (pathname === '/api/manifest') {
      return sendJson(res, 200, safeReadJson(path.join(wsDir(), 'manifest.json'), { projects: [], totals: {} }));
    }
    if (pathname === '/api/tokens') {
      return sendJson(res, 200, safeReadJson(path.join(wsDir(), 'tokens.dtcg.json'), { color: {} }));
    }
    if (pathname === '/api/tokens/dart') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      const f = path.join(wsDir(), 'tokens.dart');
      return res.end(fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
    }
    if (pathname === '/api/tokens/css') {
      res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
      const f = path.join(wsDir(), 'tokens.css');
      return res.end(fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
    }
    if (pathname === '/api/reviews' && req.method === 'GET') {
      return sendJson(res, 200, loadReviews());
    }
    if (pathname === '/api/reviews' && req.method === 'POST') {
      const b = await readBody(req);
      const manifest = safeReadJson(path.join(wsDir(), 'manifest.json'), { projects: [] });
      const sourceHint =
        b.sourceHint ||
        resolveSourceHint({
          repoRoot: activeRepoPath,
          manifest,
          textSnippet: b.textSnippet,
          dataSource: b.dataSource,
          targetId: b.targetId,
        });
      const pin = createSpatialPin(reviewsPath(), { ...b, sourceHint });
      return sendJson(res, 201, { ok: true, pin, ticketMarkdown: formatPatchTicketMarkdown(pin) });
    }
    if (pathname === '/api/reviews/ticket' && req.method === 'GET') {
      const targetId = url.searchParams.get('targetId') || '';
      const pinId = url.searchParams.get('pinId') || '';
      const reviews = loadReviews();
      const pin = (reviews[targetId] || []).find((p) => p.id === pinId);
      if (!pin) return sendJson(res, 404, { ok: false, error: 'pin not found' });
      res.writeHead(200, { 'Content-Type': 'text/markdown; charset=utf-8' });
      return res.end(formatPatchTicketMarkdown(pin));
    }
    if (pathname === '/api/pins/resolve-source' && req.method === 'POST') {
      const b = await readBody(req);
      const manifest = safeReadJson(path.join(wsDir(), 'manifest.json'), { projects: [] });
      const sourceHint = resolveSourceHint({
        repoRoot: activeRepoPath,
        manifest,
        textSnippet: b.textSnippet,
        dataSource: b.dataSource,
        targetId: b.targetId,
      });
      return sendJson(res, 200, { ok: true, sourceHint });
    }
    if (pathname === '/api/audit' && req.method === 'POST') {
      const b = await readBody(req);
      const targetUrl = assertAllowedTargetUrl(b.url || `http://127.0.0.1:${PORT}/preview`);
      const result = await withBrowserSlot(() =>
        runVisualCritics({
          url: targetUrl,
          viewport: b.viewport || 'mobile',
          waitForSelector: b.waitForSelector,
          waitMs: b.waitMs,
          primaryCtaLabels: b.primaryCtaLabels,
        })
      );
      return sendJson(res, 200, result);
    }
    if (pathname === '/api/trace' && req.method === 'POST') {
      const b = await readBody(req);
      const targetUrl = assertAllowedTargetUrl(b.url || `http://127.0.0.1:${PORT}/preview`);
      const label = String(b.label || `trace-${Date.now()}`).replace(/[^a-zA-Z0-9_-]+/g, '-');
      const tracesRoot = path.join(wsDir(), 'traces');
      const outDir = path.join(tracesRoot, label);
      const traceRes = await withBrowserSlot(() =>
        runAutoTrace({
          url: targetUrl,
          viewport: b.viewport || 'mobile',
          outDir,
          maxLinks: Number(b.maxLinks) || 6,
          waitMs: Number(b.waitMs) || 600,
        })
      );
      pruneDirByCount(tracesRoot, 15);
      return sendJson(res, 200, traceRes);
    }
    if (pathname === '/api/tokens/diff' && req.method === 'POST') {
      const b = await readBody(req);
      const bridge = createTokenBridge(wsDir());
      return sendJson(res, 200, { ok: true, diffs: await bridge.diff(b.patches || []) });
    }
    if (pathname === '/api/tokens/apply' && req.method === 'POST') {
      const b = await readBody(req);
      const bridge = createTokenBridge(wsDir());
      return sendJson(res, 200, { ok: true, ...(await bridge.apply(b.patches || [], b.formats)) });
    }
    if (pathname === '/api/design-md' && req.method === 'GET') {
      const f = path.join(wsDir(), 'DESIGN.md');
      if (!fs.existsSync(f)) writeDesignMd(wsDir());
      res.writeHead(200, { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(fs.readFileSync(f, 'utf8'));
    }
    if (pathname === '/api/design-md/generate' && req.method === 'POST') {
      return sendJson(res, 200, writeDesignMd(wsDir()));
    }
    if (pathname === '/api/catalog' && req.method === 'GET') {
      return sendJson(res, 200, safeReadJson(path.join(wsDir(), 'catalog.json'), { fixtures: [], summary: {} }));
    }
    if (pathname === '/api/catalog/scan' && req.method === 'POST') {
      const b = await readBody(req);
      const manifest = safeReadJson(path.join(wsDir(), 'manifest.json'), { projects: [] });
      const catalog = buildCatalogFixtures({ repoRoot: activeRepoPath, manifest, limit: Number(b.limit) || 40 });
      saveCatalog(wsDir(), catalog);
      return sendJson(res, 200, { ok: true, ...catalog });
    }
    if (pathname === '/api/canvas' && req.method === 'GET') {
      const manifest = safeReadJson(path.join(wsDir(), 'manifest.json'), { name: activeSlug });
      return sendJson(res, 200, loadCanvas(wsDir(), { port: PORT, repoName: manifest.name || activeSlug }));
    }
    if (pathname === '/api/canvas' && req.method === 'POST') {
      const b = await readBody(req);
      return sendJson(res, 200, { ok: true, layout: saveCanvas(wsDir(), b) });
    }
    if (pathname === '/api/canvas/worktrees' && req.method === 'GET') {
      return sendJson(res, 200, listRepoWorktrees(activeRepoPath));
    }
    if (pathname === '/api/artifacts/prune' && req.method === 'POST') {
      const b = await readBody(req);
      const max = Math.max(1, Number(b.max) || 30);
      return sendJson(res, 200, {
        ok: true,
        removedSnapshots: pruneDirByCount(SNAPSHOTS_DIR, max),
        removedTraces: pruneDirByCount(path.join(wsDir(), 'traces'), Math.min(max, 15)),
      });
    }
    if (pathname === '/canvas' && req.method === 'GET') {
      const f = path.join(PUBLIC_DIR, 'canvas.html');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(fs.readFileSync(f, 'utf8'));
    }
    if (pathname === '/api/ci-check' && req.method === 'POST') {
      const b = await readBody(req);
      const targetUrl = assertAllowedTargetUrl(b.url || `http://127.0.0.1:${PORT}/preview`);
      const report = await withBrowserSlot(() =>
        runCiCheck({
          url: targetUrl,
          viewport: b.viewport || 'mobile',
          baselineFile: b.baselineFile,
          updateBaseline: Boolean(b.updateBaseline),
          waitForSelector: b.waitForSelector,
          waitMs: Number(b.waitMs) || 400,
        })
      );
      return sendJson(res, 200, report);
    }
    if (pathname === '/proxy' && req.method === 'GET') {
      const raw = url.searchParams.get('url') || '';
      const targetUrl = assertAllowedTargetUrl(raw);
      const parsedTarget = new URL(targetUrl);
      const upstream = await fetch(targetUrl, { redirect: 'follow' });
      const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
      if (contentType.includes('text/html')) {
        let html = await upstream.text();
        const originTag = `<base href="${escapeHtml(parsedTarget.origin)}/">`;
        const bridgeTag = `<script>window.__HAHA_PARENT_ORIGIN__=${JSON.stringify(`http://127.0.0.1:${PORT}`)};</script><script src="http://127.0.0.1:${PORT}/inspector-bridge.js"></script>`;
        if (/<head[^>]*>/i.test(html)) {
          html = html.replace(/<head[^>]*>/i, (m) => `${m}${originTag}`);
        } else {
          html = originTag + html;
        }
        if (/<\/body>/i.test(html)) {
          html = html.replace(/<\/body>/i, `${bridgeTag}</body>`);
        } else {
          html += bridgeTag;
        }
        res.writeHead(upstream.status, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        });
        return res.end(html);
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.writeHead(upstream.status, { 'Content-Type': contentType, 'Cache-Control': 'no-store' });
      return res.end(buf);
    }
    if (pathname === '/inspector-bridge.js' && req.method === 'GET') {
      const bridgeFile = path.join(__dirname, 'pins', 'inspector-bridge.js');
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(fs.readFileSync(bridgeFile, 'utf8'));
    }
    if (pathname === '/api/reviews/status' && req.method === 'PATCH') {
      const b = await readBody(req);
      const reviews = loadReviews();
      const pin = (reviews[b.targetId] || []).find((p) => p.id === b.pinId);
      if (!pin) return sendJson(res, 404, { ok: false, error: 'pin not found' });
      pin.status = b.status || 'resolved';
      saveReviews(reviews);
      return sendJson(res, 200, { ok: true, pin });
    }
    if (pathname === '/api/drivers' && req.method === 'GET') {
      return sendJson(res, 200, await probeAllDrivers());
    }
    if (pathname === '/api/drivers/active' && req.method === 'POST') {
      const b = await readBody(req);
      try {
        return sendJson(res, 200, { ok: true, activeDriverId: setActiveDriverId(b.driverId) });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }
    if (pathname === '/api/capture' && req.method === 'POST') {
      const b = await readBody(req);
      const targetUrl = assertAllowedTargetUrl(b.url || `http://127.0.0.1:${PORT}/preview`);
      const resCap = await withBrowserSlot(() =>
        captureWithDriver({
          driverId: b.driverId,
          url: targetUrl,
          viewport: b.viewport || 'mobile',
          waitForSelector: b.waitForSelector,
          waitMs: b.waitMs,
        })
      );
      pruneDirByCount(SNAPSHOTS_DIR, 60);
      return sendJson(res, 200, resCap);
    }
    if (pathname === '/api/compare' && req.method === 'POST') {
      const b = await readBody(req);
      const targetUrl = assertAllowedTargetUrl(b.url || `http://127.0.0.1:${PORT}/preview`);
      const resCmp = await withBrowserSlot(() =>
        compareDrivers({
          url: targetUrl,
          viewport: b.viewport || 'mobile',
          driverIds: b.driverIds,
          waitForSelector: b.waitForSelector,
          waitMs: b.waitMs,
        })
      );
      pruneDirByCount(SNAPSHOTS_DIR, 60);
      return sendJson(res, 200, resCmp);
    }
    if (pathname === '/api/file') {
      const rel = url.searchParams.get('path') || '';
      const safe = resolveSafeRepoFile(activeRepoPath, rel);
      if (!safe) return sendJson(res, 404, { ok: false, error: 'file not found' });
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end(fs.readFileSync(safe, 'utf8'));
    }
    if (pathname === '/preview') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(buildLivePreviewHtml());
    }
    if (pathname.startsWith('/snapshots/')) {
      const name = path.basename(pathname);
      const f = path.join(SNAPSHOTS_DIR, name);
      if (!fs.existsSync(f)) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
      return fs.createReadStream(f).pipe(res);
    }
    if (pathname === '/' || pathname === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return fs.createReadStream(path.join(PUBLIC_DIR, 'index.html')).pipe(res);
    }
    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    const status = Number(err.statusCode) || 500;
    return sendJson(res, status, { ok: false, error: err.message });
  }
});

function shutdown(signal) {
  console.log(`\nReceived ${signal}, shutting down cleanly...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

server.listen(PORT, '127.0.0.1', () => {
  console.log(`HAHA Universal UI Workbench listening on http://127.0.0.1:${PORT}`);
  console.log(`Active repo: ${activeRepoPath} (${activeSlug})`);
  console.log(`Live preview: http://127.0.0.1:${PORT}/preview`);
});
