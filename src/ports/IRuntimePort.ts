import type { Diagnostic } from '../core/envelope.js';
import type { AnyHahaDoc } from '../core/payloads.js';

export interface RuntimeResult<TOutput = unknown> {
  runtimeId: string;
  output: TOutput;
  diagnostics: Diagnostic[];
  elapsedMs: number;
}

export interface IRuntimePort<TOutput = unknown, TState = unknown> {
  readonly id: string;
  readonly label: string;
  evaluate(doc: AnyHahaDoc, params?: Record<string, number>): RuntimeResult<TOutput>;
  step?(state: TState, dt: number, params?: Record<string, number>): TState;
}
