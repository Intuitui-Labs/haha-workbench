/**
 * Phase 6: Git-persisted Spatial Branch Canvas Store
 * Stores live artboard cards (url, x, y, width, height, viewport, branch)
 * and pan/zoom camera state in workspaces/<slug>/canvas.json.
 */

import fs from 'node:fs';
import path from 'node:path';

export function defaultCanvasLayout() {
  return {
    updatedAt: new Date().toISOString(),
    camera: { x: 40, y: 40, zoom: 0.72 },
    artboards: [
      {
        id: 'ab-expo-mobile',
        label: 'Expo Web · Mobile (390×844)',
        branch: 'fix/expo-web-config',
        url: 'http://127.0.0.1:8081/welcome',
        viewport: 'mobile',
        x: 0,
        y: 0,
        width: 390,
        height: 844,
      },
      {
        id: 'ab-expo-desktop',
        label: 'Expo Web · Desktop (1280×800)',
        branch: 'fix/expo-web-config',
        url: 'http://127.0.0.1:8081/welcome',
        viewport: 'desktop',
        x: 450,
        y: 0,
        width: 1280,
        height: 800,
      },
      {
        id: 'ab-flutter-widgetbook',
        label: 'Flutter Widgetbook (390×844)',
        branch: 'flutter-wb-demo',
        url: 'http://127.0.0.1:8083/',
        viewport: 'mobile',
        x: 1790,
        y: 0,
        width: 390,
        height: 844,
      },
    ],
  };
}

export function loadCanvas(workspaceDir) {
  const file = path.join(workspaceDir, 'canvas.json');
  if (!fs.existsSync(file)) return defaultCanvasLayout();
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return defaultCanvasLayout();
  }
}

export function saveCanvas(workspaceDir, layout) {
  const file = path.join(workspaceDir, 'canvas.json');
  fs.mkdirSync(workspaceDir, { recursive: true });
  const next = {
    updatedAt: new Date().toISOString(),
    camera: layout.camera || { x: 40, y: 40, zoom: 0.72 },
    artboards: Array.isArray(layout.artboards) ? layout.artboards : [],
  };
  fs.writeFileSync(file, JSON.stringify(next, null, 2));
  return next;
}
