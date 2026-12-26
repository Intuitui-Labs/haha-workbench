/**
 * Zero-dependency hexagonal port for deterministic UI & layout visual critics.
 * Audits real running web surfaces for layout regressions (blank hydration,
 * horizontal overflow, crushed text columns, clipped CTAs, WCAG contrast,
 * runtime console errors) before human review.
 */

import type { UiCaptureViewport } from './IUiCapturePort.js';

export type UiCriticSeverity = 'error' | 'warn' | 'info';

export type UiCriticRuleId =
  | 'blank_hydration'
  | 'horizontal_overflow'
  | 'crushed_text_column'
  | 'cta_below_fold'
  | 'contrast_wcag_aa'
  | 'console_error'
  | 'driver_disagreement';

export interface UiCriticRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface UiCriticFinding {
  ruleId: UiCriticRuleId;
  severity: UiCriticSeverity;
  message: string;
  selector?: string;
  textSnippet?: string;
  rect?: UiCriticRect;
  measured?: Record<string, string | number | boolean | null>;
}

export interface UiCriticAuditRequest {
  url: string;
  viewport: UiCaptureViewport;
  waitForSelector?: string;
  waitMs?: number;
  primaryCtaLabels?: string[];
}

export interface UiCriticAuditResult {
  ok: boolean;
  critic: string;
  url: string;
  viewport: UiCaptureViewport;
  durationMs: number;
  summary: {
    errors: number;
    warns: number;
    infos: number;
  };
  findings: UiCriticFinding[];
  consoleErrors: string[];
  timestamp: string;
}

export interface IUiCriticPort {
  readonly id: string;
  readonly label: string;
  audit(req: UiCriticAuditRequest): Promise<UiCriticAuditResult>;
}
