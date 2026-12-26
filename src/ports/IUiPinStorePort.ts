/**
 * Zero-dependency hexagonal port for Git-persisted, click-to-source spatial UI review pins.
 * Backward compatible with legacy text-only pins while supporting exact bounding rects,
 * selectors, computed styles, token bindings, cropped snapshots, and source hints.
 */

import type { UiCaptureViewport } from './IUiCapturePort.js';

export type UiPinConfidence = 'exact' | 'heuristic' | 'coord-only';
export type UiPinStatus = 'open' | 'resolved' | 'wontfix';

export interface UiPinSourceHint {
  file: string;
  line?: number;
  col?: number;
  confidence: UiPinConfidence;
  matchedBy?: 'data-source' | 'react-fiber' | 'text-index' | 'target-id' | 'manual';
}

export interface UiPinRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface UiReviewPin {
  id: string;
  targetId: string;
  note: string;
  viewport: UiCaptureViewport;
  author: string;
  status: UiPinStatus;
  createdAt: string;
  rect?: UiPinRect;
  selector?: string;
  textSnippet?: string;
  sourceHint?: UiPinSourceHint;
  computedStyles?: Record<string, string>;
  tokenBindings?: string[];
  croppedSnapshotUrl?: string | null;
}

export interface IUiPinStorePort {
  list(targetId?: string): Promise<Record<string, UiReviewPin[]>>;
  create(input: Omit<UiReviewPin, 'id' | 'status' | 'createdAt'>): Promise<UiReviewPin>;
  setStatus(targetId: string, pinId: string, status: UiPinStatus): Promise<UiReviewPin | null>;
}
