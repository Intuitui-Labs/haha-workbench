/**
 * Shared zero-dependency safety, atomic I/O, URL/origin validation, and cross-platform helpers
 * for HAHA UI Workbench Layer I scripts.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export function escapeHtml(val) {
  return String(val ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[c]);
}

export function sanitizeCssValue(val, fallback = '') {
  const s = String(val ?? '').trim();
  if (/^[#a-zA-Z0-9(),.%\s-]+$/.test(s) && !/url\s*\(|expression\s*\(|;/i.test(s)) {
    return s;
  }
  return fallback;
}

export function writeFileAtomicSync(filePath, content) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(dir, `.${path.basename(filePath)}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`);
  fs.writeFileSync(tmp, content, 'utf8');
  fs.renameSync(tmp, filePath);
}

export function safeReadJson(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

export function isLoopbackOrigin(origin) {
  if (!origin) return true; // non-browser CLI / curl callers omit Origin
  try {
    const u = new URL(origin);
    return (u.protocol === 'http:' || u.protocol === 'https:') && LOOPBACK_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

export function assertAllowedTargetUrl(rawUrl, allowRemote = process.env.HAHA_ALLOW_REMOTE_URLS === '1') {
  let u;
  try {
    u = new URL(rawUrl);
  } catch {
    const err = new Error(`Invalid target URL: ${rawUrl}`);
    err.statusCode = 400;
    throw err;
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') {
    const err = new Error(`Disallowed URL scheme "${u.protocol}". Only http: and https: are allowed.`);
    err.statusCode = 400;
    throw err;
  }
  if (!allowRemote && !LOOPBACK_HOSTS.has(u.hostname)) {
    const err = new Error(`Remote host "${u.hostname}" blocked by default (SSRF guard). Set HAHA_ALLOW_REMOTE_URLS=1 to opt in.`);
    err.statusCode = 400;
    throw err;
  }
  return u.toString();
}

export function resolveSafeRepoFile(repoRoot, relPath) {
  if (!relPath || typeof relPath !== 'string') return null;
  let realRoot;
  try {
    realRoot = fs.realpathSync(repoRoot);
  } catch {
    return null;
  }
  const candidate = path.resolve(realRoot, relPath);
  if (!candidate.startsWith(realRoot + path.sep)) return null;
  if (!fs.existsSync(candidate)) return null;
  let realCandidate;
  try {
    realCandidate = fs.realpathSync(candidate);
  } catch {
    return null;
  }
  if (!realCandidate.startsWith(realRoot + path.sep)) return null;
  const stat = fs.statSync(realCandidate);
  if (!stat.isFile()) return null;
  return realCandidate;
}

export function findBin(name) {
  const cmd = process.platform === 'win32' ? 'where' : 'which';
  try {
    const out = execFileSync(cmd, [name], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return out ? out.split(/\r?\n/)[0].trim() : null;
  } catch {
    return null;
  }
}

export function pruneDirByCount(dirPath, maxEntries = 50) {
  if (!fs.existsSync(dirPath)) return 0;
  const entries = fs.readdirSync(dirPath)
    .map((name) => {
      const full = path.join(dirPath, name);
      try {
        return { name, full, mtime: fs.statSync(full).mtimeMs };
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => b.mtime - a.mtime);

  let removed = 0;
  for (const item of entries.slice(maxEntries)) {
    try {
      fs.rmSync(item.full, { recursive: true, force: true });
      removed++;
    } catch {}
  }
  return removed;
}
