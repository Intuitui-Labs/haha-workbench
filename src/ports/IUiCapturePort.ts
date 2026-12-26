/**
 * Zero-dependency hexagonal port for multi-driver UI capture & visual verification.
 * Enables empirical side-by-side comparison and realtime switching across
 * Chromium/Playwright/agent-browser/playwright-cli/Lightpanda adapters over one
 * contract, matching the IArchRulePort dual-port discipline.
 */

export type UiCaptureViewport = 'mobile' | 'tablet' | 'desktop';

export interface UiCaptureCapabilities {
  canScreenshot: boolean;
  canDomSnapshot: boolean;
  canInteract: boolean;
  tokenEfficiency: 'medium' | 'high' | 'very-high';
  notes: string;
}

export interface UiCaptureProbeResult {
  available: boolean;
  binary: string | null;
  detail: string;
}

export interface UiCaptureRequest {
  url: string;
  viewport: UiCaptureViewport;
  outFile: string;
  publicUrl?: string;
  /** Optional CSS selector to wait for before snapping (for SPAs like Expo Web). */
  waitForSelector?: string;
  /** Optional extra settle delay in milliseconds after load/selector. */
  waitMs?: number;
  /** Optional flag to request DOM geometry / layout metrics alongside capture. */
  domReport?: boolean;
  /** Optional pixel rectangle to crop the resulting screenshot (e.g. for spatial pin evidence). */
  cropRect?: { x: number; y: number; width: number; height: number };
}

export interface UiCaptureResult {
  ok: boolean;
  driver: string;
  url: string;
  viewport: UiCaptureViewport;
  durationMs: number;
  file: string | null;
  publicUrl: string | null;
  bytes: number;
  reason: string | null;
  hint: string | null;
  note: string | null;
  timestamp: string;
}

export interface IUiCapturePort {
  readonly id: string;
  readonly label: string;
  readonly capabilities: UiCaptureCapabilities;
  probe(): Promise<UiCaptureProbeResult>;
  capture(req: UiCaptureRequest): Promise<UiCaptureResult>;
}
