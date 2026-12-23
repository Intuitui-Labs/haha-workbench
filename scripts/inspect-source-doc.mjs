#!/usr/bin/env node
/**
 * Pre-Ingestion Source Document Inspector (W4).
 *
 * Prevents anchoring onto archived/collapsed drafts (e.g. `<details id="first">`
 * / `#v1-top-view` inside uploaded HTML) before an agent reads or extracts from
 * a document.
 *
 * Zero external runtime dependencies.
 * Usage:
 *   node ./scripts/inspect-source-doc.mjs <file.html|file.md>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ARCHIVE_ID_RE = /\b(v1|legacy|old|archive|archived|deprecated|superseded|first)\b/i;

function lineOf(text, offset) {
  let count = 1;
  for (let i = 0; i < offset; i += 1) {
    if (text.charCodeAt(i) === 10) count += 1;
  }
  return count;
}

export function inspectSourceContent(raw, filename = 'input') {
  const ext = path.extname(filename).toLowerCase();
  const lines = raw.split(/\r?\n/);
  const externalUrls = [...new Set(raw.match(/https?:\/\/[^\s"'<>)]+/g) ?? [])]
    .filter((u) => !u.startsWith('http://www.w3.org/'))
    .sort();

  if (ext === '.md' || ext === '.markdown') {
    const headings = [];
    const flaggedSections = [];
    for (let i = 0; i < lines.length; i += 1) {
      const m = lines[i].match(/^(#{1,3})\s+(.+)/);
      if (!m) continue;
      const entry = { level: m[1].length, text: m[2].trim(), line: i + 1 };
      headings.push(entry);
      if (ARCHIVE_ID_RE.test(entry.text)) flaggedSections.push(entry);
    }
    return {
      file: filename,
      kind: 'markdown',
      bytes: Buffer.byteLength(raw, 'utf8'),
      lines: lines.length,
      headings,
      archivedZones: flaggedSections,
      externalUrls,
      warnings: flaggedSections.length > 0 ? [`Found ${flaggedSections.length} heading(s) matching archive/legacy markers`] : [],
    };
  }

  // HTML inspection: track nested <details> blocks and hidden/archived attributes.
  const detailsBlocks = [];
  const stack = [];
  const tagRe = /<(\/?)details\b([^>]*)>/gi;
  for (const m of raw.matchAll(tagRe)) {
    const closing = m[1] === '/';
    const line = lineOf(raw, m.index);
    if (!closing) {
      const attrs = m[2] || '';
      const idMatch = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
      const isOpen = /\bopen\b/i.test(attrs);
      const rest = raw.slice(m.index + m[0].length, m.index + m[0].length + 200);
      const sumMatch = rest.match(/<summary[^>]*>([\s\S]*?)<\/summary>/i);
      const summary = sumMatch ? sumMatch[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '';
      stack.push({ id: idMatch ? idMatch[1] : null, open: isOpen, summary, startLine: line, startOffset: m.index, depth: stack.length + 1 });
    } else if (stack.length > 0) {
      const node = stack.pop();
      const body = raw.slice(node.startOffset, m.index + m[0].length);
      const svgCount = (body.match(/<svg\b/gi) ?? []).length;
      const archiveLikely =
        !node.open ||
        (node.id ? ARCHIVE_ID_RE.test(node.id) : false) ||
        ARCHIVE_ID_RE.test(node.summary);
      detailsBlocks.push({
        id: node.id,
        summary: node.summary.slice(0, 120),
        open: node.open,
        depth: node.depth,
        startLine: node.startLine,
        endLine: line,
        svgCount,
        archiveLikely,
      });
    }
  }
  detailsBlocks.sort((a, b) => a.startLine - b.startLine);

  const archivedZones = detailsBlocks.filter(
    (d) => (d.id && ARCHIVE_ID_RE.test(d.id)) || ARCHIVE_ID_RE.test(d.summary) || (!d.open && d.endLine - d.startLine >= 40)
  );
  const firstArchiveLine = archivedZones.length > 0 ? Math.min(...archivedZones.map((z) => z.startLine)) : lines.length + 1;

  const h1s = [];
  for (const m of raw.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)) {
    const line = lineOf(raw, m.index);
    const text = m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    const inArchive = archivedZones.some((z) => line >= z.startLine && line <= z.endLine);
    h1s.push({ line, text, inArchive });
  }

  const totalSvgs = (raw.match(/<svg\b/gi) ?? []).length;
  const archivedSvgs = archivedZones
    .filter((z) => z.depth === 1)
    .reduce((acc, z) => acc + z.svgCount, 0);

  const warnings = [];
  for (const z of archivedZones) {
    warnings.push(
      `Collapsed/archived <details${z.id ? ` id="${z.id}"` : ''}> at L${z.startLine}–${z.endLine} (${z.svgCount} SVGs): "${z.summary}" — verify before ingesting.`
    );
  }
  if (externalUrls.some((u) => u.includes('fonts.googleapis.com'))) {
    warnings.push('Contains external Google Fonts link (strip or substitute system fonts for offline HTML exports).');
  }

  return {
    file: filename,
    kind: 'html',
    bytes: Buffer.byteLength(raw, 'utf8'),
    lines: lines.length,
    totalSvgs,
    activeSvgsApprox: Math.max(0, totalSvgs - archivedSvgs),
    h1Headings: h1s,
    suggestedActiveRange: { startLine: 1, endLine: Math.max(1, firstArchiveLine - 1) },
    detailsCount: detailsBlocks.length,
    archivedZones,
    externalUrls,
    warnings,
  };
}

function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error('Usage: node ./scripts/inspect-source-doc.mjs <file.html|file.md>');
    process.exit(1);
  }
  const abs = path.resolve(filePath);
  const raw = fs.readFileSync(abs, 'utf8');
  console.log(JSON.stringify(inspectSourceContent(raw, path.basename(abs)), null, 2));
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main();
