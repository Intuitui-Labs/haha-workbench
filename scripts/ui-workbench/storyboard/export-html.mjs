/**
 * Phase 3: Self-Contained Visual Storyboard HTML Exporter
 * Generates a single HTML strip (BEFORE | AFTER | DIFF HEATMAP) with metrics
 * suitable for attaching to PRs or Antigravity artifacts.
 */

import fs from 'node:fs';
import path from 'node:path';

function imgToDataUri(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return '';
  const buf = fs.readFileSync(filePath);
  return `data:image/png;base64,${buf.toString('base64')}`;
}

export function exportStoryboardHtml({ title, subtitle, pairs, outFile }) {
  const cards = pairs
    .map((pair) => {
      const beforeUri = imgToDataUri(pair.beforeFile);
      const afterUri = imgToDataUri(pair.afterFile);
      const diffUri = imgToDataUri(pair.diffFile);
      const pct = pair.diff?.diffPercent ?? '—';
      const changed = pair.diff?.changedPixels?.toLocaleString() ?? '—';
      return `
      <section class="pair">
        <div class="pair-head">
          <h2>${pair.label}</h2>
          <span class="badge">${pct}% pixels changed (${changed} px)</span>
        </div>
        <div class="grid">
          <figure><figcaption>BEFORE</figcaption>${beforeUri ? `<img src="${beforeUri}" alt="before">` : '<div class="empty">Missing</div>'}</figure>
          <figure><figcaption>AFTER</figcaption>${afterUri ? `<img src="${afterUri}" alt="after">` : '<div class="empty">Missing</div>'}</figure>
          <figure><figcaption>DIFF HEATMAP</figcaption>${diffUri ? `<img src="${diffUri}" alt="diff">` : '<div class="empty">No diff</div>'}</figure>
        </div>
      </section>`;
    })
    .join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${title}</title>
<style>
  body{font-family:system-ui,-apple-system,sans-serif;background:#0f172a;color:#f1f5f9;margin:0;padding:24px;line-height:1.4}
  h1{font-size:20px;margin:0 0 4px}
  .sub{color:#94a3b8;font-size:13px;margin:0 0 20px}
  .pair{background:#1e293b;border:1px solid #334155;border-radius:12px;padding:16px;margin-bottom:20px}
  .pair-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;flex-wrap:wrap}
  .pair-head h2{font-size:15px;margin:0}
  .badge{background:#78350f;color:#fde68a;font-size:12px;padding:4px 10px;border-radius:999px;font-weight:600}
  .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
  figure{margin:0;background:#0b1220;border:1px solid #334155;border-radius:8px;padding:8px}
  figcaption{font-size:11px;font-weight:700;letter-spacing:.06em;color:#94a3b8;margin-bottom:6px}
  img{width:100%;height:auto;border-radius:4px;display:block;border:1px solid #1e293b}
  .empty{padding:40px 12px;text-align:center;color:#64748b;font-size:12px}
  @media (max-width:720px){.grid{grid-template-columns:1fr}}
</style>
</head>
<body>
  <h1>${title}</h1>
  <p class="sub">${subtitle || ''}</p>
  ${cards}
</body>
</html>`;

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, html, 'utf8');
  return { ok: true, outFile, bytes: Buffer.byteLength(html, 'utf8') };
}
