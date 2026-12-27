/**
 * Phase 6: Git-persisted Spatial Branch Canvas Store (repo-agnostic defaults + atomic writes)
 */

import path from 'node:path';
import { safeReadJson, writeFileAtomicSync } from '../core/safe-io.mjs';

export function defaultCanvasLayout({ port = 4420, repoName = 'app' } = {}) {
  const previewUrl = `http://127.0.0.1:${port}/preview`;
  return {
    updatedAt: new Date().toISOString(),
    camera: { x: 40, y: 40, zoom: 0.72 },
    artboards: [
      {
        id: 'ab-preview-mobile',
        label: `${repoName} · Mobile (390×844)`,
        branch: 'preview',
        url: previewUrl,
        viewport: 'mobile',
        x: 0,
        y: 0,
        width: 390,
        height: 844,
      },
      {
        id: 'ab-preview-desktop',
        label: `${repoName} · Desktop (1280×800)`,
        branch: 'preview',
        url: previewUrl,
        viewport: 'desktop',
        x: 450,
        y: 0,
        width: 1280,
        height: 800,
      },
    ],
  };
}

export function loadCanvas(workspaceDir, opts) {
  const file = path.join(workspaceDir, 'canvas.json');
  return safeReadJson(file, defaultCanvasLayout(opts));
}

export function saveCanvas(workspaceDir, layout) {
  const file = path.join(workspaceDir, 'canvas.json');
  const next = {
    updatedAt: new Date().toISOString(),
    camera: layout.camera || { x: 40, y: 40, zoom: 0.72 },
    artboards: Array.isArray(layout.artboards) ? layout.artboards : [],
  };
  writeFileAtomicSync(file, JSON.stringify(next, null, 2) + '\n');
  return next;
}
