/**
 * Phase 1: Git-persisted Click-to-Source Spatial Pin Store
 * Backward-compatible with legacy text-only reviews.json pins while supporting
 * rect, selector, textSnippet, computedStyles, tokenBindings, and sourceHint resolution.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export function loadReviewsFile(reviewsFile) {
  if (!fs.existsSync(reviewsFile)) return {};
  try {
    return JSON.parse(fs.readFileSync(reviewsFile, 'utf8'));
  } catch {
    return {};
  }
}

export function saveReviewsFile(reviewsFile, data) {
  fs.mkdirSync(path.dirname(reviewsFile), { recursive: true });
  fs.writeFileSync(reviewsFile, JSON.stringify(data, null, 2));
}

function searchSnippetInFiles(repoRoot, candidateFiles, snippet) {
  const needle = String(snippet || '').trim();
  if (needle.length < 4) return null;
  const lower = needle.toLowerCase();
  for (const rel of candidateFiles) {
    const abs = path.resolve(repoRoot, rel);
    if (!abs.startsWith(path.resolve(repoRoot)) || !fs.existsSync(abs)) continue;
    try {
      const content = fs.readFileSync(abs, 'utf8');
      const idx = content.toLowerCase().indexOf(lower);
      if (idx === -1) continue;
      const before = content.slice(0, idx);
      const line = before.split('\n').length;
      const lastNl = before.lastIndexOf('\n');
      const col = idx - lastNl;
      return { file: rel, line, col };
    } catch {}
  }
  return null;
}

export function resolveSourceHint({ repoRoot, manifest, textSnippet, dataSource, targetId }) {
  if (dataSource && typeof dataSource === 'string') {
    const [file, lineStr, colStr] = dataSource.split(':');
    return {
      file,
      line: lineStr ? Number(lineStr) : undefined,
      col: colStr ? Number(colStr) : undefined,
      confidence: 'exact',
      matchedBy: 'data-source',
    };
  }

  const allEntries = [];
  for (const proj of manifest?.projects || []) {
    for (const entry of proj.items || proj.entries || []) {
      const files = [];
      if (entry.webFile) files.push(entry.webFile);
      if (entry.nativeFile) files.push(entry.nativeFile);
      if (entry.file) files.push(entry.file);
      allEntries.push({ id: entry.id || `${proj.id}:${entry.logicalId || entry.name}`, files });
    }
  }

  if (textSnippet) {
    const prioritized = [];
    const rest = [];
    for (const item of allEntries) {
      if (targetId && item.id === targetId) prioritized.push(...item.files);
      else rest.push(...item.files);
    }
    const ordered = [...new Set([...prioritized, ...rest])].slice(0, 400);
    const hit = searchSnippetInFiles(repoRoot, ordered, textSnippet);
    if (hit) {
      return {
        ...hit,
        confidence: 'heuristic',
        matchedBy: 'text-index',
      };
    }
  }

  if (targetId) {
    const found = allEntries.find((item) => item.id === targetId);
    if (found && found.files[0]) {
      return {
        file: found.files[0],
        confidence: 'heuristic',
        matchedBy: 'target-id',
      };
    }
  }

  return {
    file: null,
    confidence: 'coord-only',
    matchedBy: 'manual',
  };
}

export function createSpatialPin(reviewsFile, input) {
  const reviews = loadReviewsFile(reviewsFile);
  const targetId = input.targetId || 'global:runtime';
  if (!reviews[targetId]) reviews[targetId] = [];
  const pin = {
    id: `pin_${crypto.randomBytes(4).toString('hex')}`,
    targetId,
    note: input.note || '',
    viewport: input.viewport || 'mobile',
    author: input.author || 'human-review',
    status: 'open',
    createdAt: new Date().toISOString(),
    ...(input.rect ? { rect: input.rect } : {}),
    ...(input.selector ? { selector: input.selector } : {}),
    ...(input.textSnippet ? { textSnippet: input.textSnippet } : {}),
    ...(input.sourceHint ? { sourceHint: input.sourceHint } : {}),
    ...(input.computedStyles ? { computedStyles: input.computedStyles } : {}),
    ...(input.tokenBindings ? { tokenBindings: input.tokenBindings } : {}),
    ...(input.croppedSnapshotUrl ? { croppedSnapshotUrl: input.croppedSnapshotUrl } : {}),
  };
  reviews[targetId].push(pin);
  saveReviewsFile(reviewsFile, reviews);
  return pin;
}

export function formatPatchTicketMarkdown(pin) {
  const lines = [
    `### UI Patch Ticket \`${pin.id}\``,
    `- **Target:** \`${pin.targetId}\` (\`${pin.viewport}\`)`,
    `- **Status:** \`${pin.status}\``,
    `- **Note:** ${pin.note}`,
  ];
  if (pin.sourceHint?.file) {
    const loc = pin.sourceHint.line ? `:${pin.sourceHint.line}${pin.sourceHint.col ? `:${pin.sourceHint.col}` : ''}` : '';
    lines.push(`- **Source Hint:** \`${pin.sourceHint.file}${loc}\` (\`${pin.sourceHint.confidence}\` via \`${pin.sourceHint.matchedBy}\`)`);
  }
  if (pin.selector) lines.push(`- **Selector:** \`${pin.selector}\``);
  if (pin.textSnippet) lines.push(`- **Text:** "${pin.textSnippet.slice(0, 120)}"`);
  if (pin.rect) lines.push(`- **Rect:** \`${Math.round(pin.rect.x)},${Math.round(pin.rect.y)} ${Math.round(pin.rect.width)}x${Math.round(pin.rect.height)}\``);
  if (pin.computedStyles && Object.keys(pin.computedStyles).length) {
    lines.push(`- **Styles:** ${Object.entries(pin.computedStyles).map(([k, v]) => `\`${k}: ${v}\``).join(', ')}`);
  }
  return lines.join('\n');
}
