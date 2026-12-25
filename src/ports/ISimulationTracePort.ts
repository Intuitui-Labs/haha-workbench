/**
 * Zero-dependency hexagonal port for accountable simulation trace engines.
 * Enables dual-engine comparative verification (e.g., TS core engine vs. Mesa 3.5.5 Python sidecar)
 * over the exact same OddVisaSpec contract without coupling core/ports to any runtime.
 */
import type { DirectedHyperEvent } from '../core/directedTemporalHypergraph.js';
import type { OddVisaSpec } from '../core/simulationSpec.js';

export interface DailySimulationMetrics {
  day: number;
  meanAttentionBudgetUsed: number;
  giniAttention: number;
  frontZoneShare: number;
  topQuartileRapport: number;
  bottomQuartileRapport: number;
  missedCount: number;
}

export interface SimulationTrace {
  engineId: string;
  engineVersion: string;
  specId: string;
  seed: number;
  hyperEvents: DirectedHyperEvent[];
  dailyMetrics: DailySimulationMetrics[];
  summary: {
    budgetConservationError: number;
    finalGini: number;
    finalFrontZoneShare: number;
    finalRapportGap: number;
    maxMissedStreakDays: number;
  };
  warnings: string[];
  provenance: {
    generatedAt: string;
    runtime: string;
    deterministic: boolean;
  };
}

export interface ISimulationTracePort {
  readonly id: string;
  run(spec: OddVisaSpec): Promise<SimulationTrace>;
}
