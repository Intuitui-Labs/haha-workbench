#!/usr/bin/env node
/**
 * HAHA Workbench — Universal UI Workbench Server (zero external deps)
 *
 * Anyone opens haha-workbench, imports ANY local repo (--repo <path> or via
 * the UI's "Import Repo" input), inspects real files project-wise, pins review
 * notes, and switches/benchmarks capture drivers in real time.
 *
 * Usage:
 *   node scripts/ui-workbench/serve.mjs [--repo /path/to/repo] [--port 4420]
 */

import crypto from 'node:crypto';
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');

function getArg(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : fallback;
}

const PORT = Number(getArg('--port', 4420));
let activeRepoPath = path.resolve(getArg('--repo', path.resolve(__dirname, '..', '..')));
let activeSlug = slugifyRepo(activeRepoPath);

// Scan initial repo on startup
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
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); }
      catch (err) { reject(err); }
    });
    req.on('error', reject);
  });
}

function wsDir() {
  return path.join(WORKSPACES_DIR, activeSlug);
}

function reviewsPath() {
  return path.join(wsDir(), 'reviews.json');
}

function loadReviews() {
  const f = reviewsPath();
  if (!fs.existsSync(f)) return {};
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}

function saveReviews(data) {
  fs.mkdirSync(wsDir(), { recursive: true });
  fs.writeFileSync(reviewsPath(), JSON.stringify(data, null, 2) + '\n');
}

function buildLivePreviewHtml() {
  const tokFile = path.join(wsDir(), 'tokens.dtcg.json');
  const manFile = path.join(wsDir(), 'manifest.json');
  const tokens = fs.existsSync(tokFile) ? JSON.parse(fs.readFileSync(tokFile, 'utf8')) : { color: {} };
  const manifest = fs.existsSync(manFile) ? JSON.parse(fs.readFileSync(manFile, 'utf8')) : { name: activeSlug, totals: {} };
  const c = (name, fb) => (tokens.color && tokens.color[name] && tokens.color[name].$value) || fb;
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

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${manifest.name} · Live Preview</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Inter,-apple-system,sans-serif;background:${bg};color:${ink};padding:18px;font-size:13px;line-height:1.45}
  .banner{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:10px;background:${surface};border:1px solid ${border};margin-bottom:14px}
  .pill{font-size:10px;font-weight:700;padding:3px 8px;border-radius:999px;background:${secondary}33;color:${ink}}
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
    <div><h1>${manifest.name}</h1><div class="muted">Real repo tokens & UI inventory</div></div>
    <span class="pill">LIVE PREVIEW</span>
  </div>
  <div class="card">
    <h2>Indexed Ecosystem</h2>
    <div class="stat-grid">
      <div class="stat"><b>${manifest.totals?.projects || 0}</b><span class="muted">Projects</span></div>
      <div class="stat"><b>${manifest.totals?.totalLogical || 0}</b><span class="muted">UI Files</span></div>
      <div class="stat"><b>${manifest.totals?.colorTokens || 0}</b><span class="muted">Tokens</span></div>
    </div>
  </div>
  <div class="card">
    <h2>Interactive Component States</h2>
    <div class="muted">Styled live from <code>${tokens.source || 'defaults'}</code></div>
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
      ${swatches.map(([k, v]) => `<div class="sw"><div class="sw-c" style="background:${v.$value}"></div><div class="sw-l">${k}</div></div>`).join('')}
    </div>
  </div>
</body></html>`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const pathname = url.pathname;

  try {
    if (pathname === '/api/health') {
      return sendJson(res, 200, { ok: true, workbench: 'haha-ui-workbench', activeRepoPath, activeSlug, activeDriverId: getActiveDriverId() });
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
      const f = path.join(wsDir(), 'manifest.json');
      return sendJson(res, 200, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { projects: [], totals: {} });
    }
    if (pathname === '/api/tokens') {
      const f = path.join(wsDir(), 'tokens.dtcg.json');
      return sendJson(res, 200, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { color: {} });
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
      const manifestFile = path.join(wsDir(), 'manifest.json');
      const manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : { projects: [] };
      const sourceHint =
        b.sourceHint ||
        resolveSourceHint({
          repoRoot: activeRepoPath,
          manifest,
          textSnippet: b.textSnippet,
          dataSource: b.dataSource,
          targetId: b.targetId,
        });
      const pin = createSpatialPin(path.join(wsDir(), 'reviews.json'), { ...b, sourceHint });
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
      const manifestFile = path.join(wsDir(), 'manifest.json');
      const manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : { projects: [] };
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
      const targetUrl = b.url || `http://127.0.0.1:${PORT}/preview`;
      const result = await runVisualCritics({
        url: targetUrl,
        viewport: b.viewport || 'mobile',
        waitForSelector: b.waitForSelector,
        waitMs: b.waitMs,
        primaryCtaLabels: b.primaryCtaLabels,
      });
      return sendJson(res, 200, result);
    }
    if (pathname === '/api/trace' && req.method === 'POST') {
      const b = await readBody(req);
      const label = String(b.label || `trace-${Date.now()}`).replace(/[^a-zA-Z0-9_-]+/g, '-');
      const outDir = path.join(wsDir(), 'traces', label);
      const traceRes = await runAutoTrace({
        url: b.url || `http://127.0.0.1:${PORT}/preview`,
        viewport: b.viewport || 'mobile',
        outDir,
        maxLinks: Number(b.maxLinks) || 6,
        waitMs: Number(b.waitMs) || 600,
      });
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
      const f = path.join(wsDir(), 'catalog.json');
      return sendJson(res, 200, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { fixtures: [], summary: {} });
    }
    if (pathname === '/api/catalog/scan' && req.method === 'POST') {
      const b = await readBody(req);
      const mf = path.join(wsDir(), 'manifest.json');
      const manifest = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')) : { projects: [] };
      const catalog = buildCatalogFixtures({ repoRoot: activeRepoPath, manifest, limit: Number(b.limit) || 40 });
      saveCatalog(wsDir(), catalog);
      return sendJson(res, 200, { ok: true, ...catalog });
    }
    if (pathname === '/api/canvas' && req.method === 'GET') {
      return sendJson(res, 200, loadCanvas(wsDir()));
    }
    if (pathname === '/api/canvas' && req.method === 'POST') {
      const b = await readBody(req);
      return sendJson(res, 200, { ok: true, layout: saveCanvas(wsDir(), b) });
    }
    if (pathname === '/api/canvas/worktrees' && req.method === 'GET') {
      return sendJson(res, 200, listRepoWorktrees(activeRepoPath));
    }
    if (pathname === '/canvas' && req.method === 'GET') {
      const f = path.join(PUBLIC_DIR, 'canvas.html');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(fs.readFileSync(f, 'utf8'));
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
      return sendJson(res, 200, { ok: true, activeDriverId: setActiveDriverId(b.driverId) });
    }
    if (pathname === '/api/capture' && req.method === 'POST') {
      const b = await readBody(req);
      const targetUrl = b.url || `http://127.0.0.1:${PORT}/preview`;
      return sendJson(
        res,
        200,
        await captureWithDriver({
          driverId: b.driverId,
          url: targetUrl,
          viewport: b.viewport || 'mobile',
          waitForSelector: b.waitForSelector,
          waitMs: b.waitMs,
        })
      );
    }
    if (pathname === '/api/compare' && req.method === 'POST') {
      const b = await readBody(req);
      const targetUrl = b.url || `http://127.0.0.1:${PORT}/preview`;
      return sendJson(
        res,
        200,
        await compareDrivers({
          url: targetUrl,
          viewport: b.viewport || 'mobile',
          driverIds: b.driverIds,
          waitForSelector: b.waitForSelector,
          waitMs: b.waitMs,
        })
      );
    }
    if (pathname === '/api/file') {
      const rel = url.searchParams.get('path') || '';
      const safe = path.resolve(activeRepoPath, rel);
      if (!safe.startsWith(activeRepoPath) || !fs.existsSync(safe)) return sendJson(res, 404, { ok: false, error: 'file not found' });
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
    return sendJson(res, 500, { ok: false, error: err.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`HAHA Universal UI Workbench listening on http://127.0.0.1:${PORT}`);
  console.log(`Active repo: ${activeRepoPath} (${activeSlug})`);
  console.log(`Live preview: http://127.0.0.1:${PORT}/preview`);
});
