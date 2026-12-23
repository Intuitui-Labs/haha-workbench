import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { inspectSourceContent } from '../scripts/inspect-source-doc.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');

function walkCodeFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'dist-web' || entry.name === 'generated') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkCodeFiles(full, out);
    else if (/\.(ts|tsx|mjs|js)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe('Pre-Ingestion Source Guard & Active Archive Boundary (W4)', () => {
  it('flags collapsed <details> archive zones, archived h1s, and external font CDNs in HTML', () => {
    const sample = `<!doctype html>
<html>
<head><link href="https://fonts.googleapis.com/css2?family=Inter" rel="stylesheet"></head>
<body>
  <section id="active">
    <h1>Current Active Design</h1>
    <svg viewBox="0 0 10 10"></svg>
  </section>
  <details id="first"><summary>The first version, whole</summary>
    <h1>Legacy v1 Tank Draft</h1>
    <svg viewBox="0 0 10 10"></svg>
    <svg viewBox="0 0 10 10"></svg>
  </details>
</body>
</html>`;
    const report = inspectSourceContent(sample, 'sample.html') as {
      kind: 'html';
      totalSvgs: number;
      activeSvgsApprox: number;
      archivedZones: Array<{ id: string | null }>;
      h1Headings: Array<{ text: string; inArchive: boolean }>;
      warnings: string[];
    };
    expect(report.kind).toBe('html');
    expect(report.totalSvgs).toBe(3);
    expect(report.activeSvgsApprox).toBe(1);
    expect(report.archivedZones).toHaveLength(1);
    expect(report.archivedZones[0]?.id).toBe('first');
    expect(report.h1Headings.find((h) => h.text.includes('Current'))?.inArchive).toBe(false);
    expect(report.h1Headings.find((h) => h.text.includes('Legacy'))?.inArchive).toBe(true);
    expect(report.warnings.some((w) => w.includes('Google Fonts'))).toBe(true);
  });

  it('prevents active src/ code from importing or loading anything from docs/archive/', () => {
    const files = walkCodeFiles(path.join(REPO_ROOT, 'src'));
    const hits: string[] = [];
    for (const file of files) {
      const text = fs.readFileSync(file, 'utf8');
      if (/import\s+[^;]*docs\/archive\/|readFile[^(]*docs\/archive\//.test(text)) {
        hits.push(path.relative(REPO_ROOT, file));
      }
    }
    expect(hits, `Active src/ files importing docs/archive/: ${hits.join(', ')}`).toEqual([]);
  });
});
