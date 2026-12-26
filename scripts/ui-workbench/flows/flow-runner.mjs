#!/usr/bin/env node
/**
 * Generic Flow & Motion Runner for HAHA UI Workbench.
 * Executes a declarative *.flow.json spec against any live runtime, records:
 *   - Multi-step screenshots + transition edges
 *   - Real WebM video recording
 *   - Frame-burst filmstrip on animated transitions
 *   - Live document.getAnimations() telemetry (and optional motion.ts token match)
 *   - Self-contained flow-report.html strip
 */

import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FLOW_SCRIPT = path.join(__dirname, 'flow-script.py');

function findPython() {
  for (const py of ['/opt/pyenv/shims/python3', 'python3']) {
    try {
      execFileSync(py, ['-c', 'import playwright.sync_api'], { stdio: 'ignore' });
      return py;
    } catch {}
  }
  return null;
}

function imgUri(file) {
  if (!file || !fs.existsSync(file)) return '';
  return `data:image/png;base64,${fs.readFileSync(file).toString('base64')}`;
}

export function exportFlowHtml(report, outFile) {
  const stepCards = report.steps
    .map((s) => {
      const uri = imgUri(s.screenshot);
      const animCount = s.activeAnimations?.length || 0;
      const animSummary = animCount
        ? s.activeAnimations
            .slice(0, 4)
            .map((a) => `<li><code>${a.name}</code> (${a.duration ?? '—'}ms, ${a.easing || '—'}, ${a.playState})</li>`)
            .join('')
        : '<li><span class="muted">No active WAAPI/CSS animations at rest</span></li>';
      const frames = (s.filmstrip || [])
        .map(
          (f) =>
            `<div class="frame"><div class="ft">+${f.offsetMs}ms</div><img src="${imgUri(f.file)}" alt="${f.offsetMs}ms"/></div>`
        )
        .join('');
      return `
      <div class="step ${s.ok ? '' : 'fail'}">
        <div class="step-head">
          <span class="num">${s.index + 1}</span>
          <strong>${s.label}</strong>
          <span class="pill">${s.action} · ${s.durationMs}ms</span>
        </div>
        <div class="url">${s.url}</div>
        ${uri ? `<img class="shot" src="${uri}" alt="${s.label}"/>` : `<div class="err">${s.error || 'Failed'}</div>`}
        <div class="anims"><b>Animations (${animCount}):</b><ul>${animSummary}</ul></div>
        ${frames ? `<div class="film">${frames}</div>` : ''}
      </div>`;
    })
    .join('<div class="arrow">→</div>');

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Flow & Motion — ${report.flowName}</title>
<style>
  body{margin:0;padding:24px;font-family:system-ui,-apple-system,sans-serif;background:#0b1220;color:#e2e8f0}
  h1{font-size:19px;margin:0 0 4px}.sub{color:#94a3b8;font-size:12px;margin:0 0 20px}
  .strip{display:flex;gap:12px;overflow-x:auto;padding-bottom:16px;align-items:flex-start}
  .arrow{font-size:24px;color:#f59e0b;align-self:center;flex:0 0 auto;padding-top:40px}
  .step{flex:0 0 290px;background:#0f172a;border:1px solid #334155;border-radius:12px;padding:12px}
  .step.fail{border-color:#ef4444}
  .step-head{display:flex;align-items:center;gap:8px;margin-bottom:4px;font-size:13px}
  .num{width:20px;height:20px;border-radius:999px;background:#d97706;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex:0 0 auto}
  .pill{margin-left:auto;font-size:10px;padding:2px 6px;border-radius:6px;background:#1e293b;color:#94a3b8;white-space:nowrap}
  .url{font-size:10px;color:#64748b;margin-bottom:8px;word-break:break-all}
  img.shot{width:100%;border-radius:8px;border:1px solid #1e293b;display:block}
  .anims{margin-top:8px;font-size:11px;color:#cbd5e1}.anims ul{margin:4px 0 0;padding-left:16px}
  .muted{color:#64748b}.err{padding:24px;background:#450a0a;color:#fecaca;border-radius:8px;font-size:12px}
  .film{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-top:8px}
  .frame img{width:100%;border-radius:4px;border:1px solid #334155}.ft{font-size:9px;color:#fbbf24;text-align:center}
</style></head><body>
  <h1>Flow & Motion Report — ${report.flowName}</h1>
  <p class="sub">Viewport: ${report.viewport.width}×${report.viewport.height} · Reduced motion: ${report.reducedMotion} · Steps: ${report.steps.length} · Console errors: ${report.consoleErrors.length}</p>
  <div class="strip">${stepCards}</div>
</body></html>`;
  fs.writeFileSync(outFile, html, 'utf8');
  return outFile;
}

export async function runFlow({ flowFile, outDir }) {
  const py = findPython();
  if (!py) throw new Error('Python Playwright not found.');
  const { stdout } = await execFileAsync(py, [FLOW_SCRIPT, path.resolve(flowFile), path.resolve(outDir)], {
    timeout: 90000,
  });
  const report = JSON.parse(stdout.trim());
  const reportFile = path.join(outDir, 'flow-report.json');
  const htmlFile = path.join(outDir, 'flow-report.html');
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
  exportFlowHtml(report, htmlFile);
  return { reportFile, htmlFile, report };
}

function getArg(args, flag, fallback) {
  const idx = args.indexOf(flag);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : fallback;
}

if (process.argv[1] === __filename) {
  const args = process.argv.slice(2);
  const flowFile = getArg(args, '--flow', path.join(__dirname, 'edlove-welcome.flow.json'));
  const outDir = getArg(args, '--out-dir', path.resolve('scripts/ui-workbench/workspaces/edlove/flows/welcome'));
  const res = await runFlow({ flowFile, outDir });
  console.log(
    JSON.stringify(
      {
        ok: res.report.ok,
        flowName: res.report.flowName,
        reportFile: res.reportFile,
        htmlFile: res.htmlFile,
        videoFile: res.report.videoFile,
        steps: res.report.steps.map((s) => ({
          label: s.label,
          ok: s.ok,
          url: s.url,
          durationMs: s.durationMs,
          animations: s.activeAnimations.length,
          filmstripFrames: s.filmstrip.length,
          error: s.error,
        })),
      },
      null,
      2
    )
  );
}
