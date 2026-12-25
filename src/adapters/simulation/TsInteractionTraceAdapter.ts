/**
 * Zero-dep browser-safe TypeScript adapter implementing ISimulationTracePort
 * over `src/core/interactionDynamics.ts`.
 */
import type { DirectedHyperEvent } from '../../core/directedTemporalHypergraph.js';
import {
  runInteractionSimulation,
  type InteractionMode,
  type InteractionSimConfig,
  type MobilityCadence,
} from '../../core/interactionDynamics.js';
import { validateOddVisaSpec, type OddVisaSpec } from '../../core/simulationSpec.js';
import type { DailySimulationMetrics, ISimulationTracePort, SimulationTrace } from '../../ports/ISimulationTracePort.js';

function requireNumber(params: Record<string, number | string | boolean>, key: string): number {
  const v = params[key];
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new Error(`TsInteractionTraceAdapter: missing or non-numeric parameter "${key}" (fail_loudly).`);
  }
  return v;
}

function requireEnum<T extends string>(
  params: Record<string, number | string | boolean>,
  key: string,
  allowed: ReadonlyArray<T>
): T {
  const v = params[key];
  if (typeof v !== 'string' || !allowed.includes(v as T)) {
    throw new Error(`TsInteractionTraceAdapter: parameter "${key}" must be one of ${allowed.join(' | ')} (got ${JSON.stringify(v)}).`);
  }
  return v as T;
}

function quartileMean(values: number[], top: boolean): number {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  const q = Math.max(1, Math.floor(s.length / 4));
  const slice = top ? s.slice(s.length - q) : s.slice(0, q);
  return slice.reduce((a, b) => a + b, 0) / slice.length;
}

export class TsInteractionTraceAdapter implements ISimulationTracePort {
  readonly id = 'ts-interaction-dynamics';

  async run(spec: OddVisaSpec): Promise<SimulationTrace> {
    const check = validateOddVisaSpec(spec);
    if (!check.ok) {
      throw new Error(`Invalid OddVisaSpec: ${check.errors.join('; ')}`);
    }
    if (spec.spatialScale.kind !== 'grid' || !spec.spatialScale.rows || !spec.spatialScale.cols) {
      throw new Error('TsInteractionTraceAdapter requires spatialScale.kind="grid" with rows and cols.');
    }

    const p = spec.parameters;
    const config: InteractionSimConfig = {
      rows: spec.spatialScale.rows,
      cols: spec.spatialScale.cols,
      mode: requireEnum<InteractionMode>(p, 'mode', ['broadcast', 'front_zone', 'circulating_all']),
      mobility: requireEnum<MobilityCadence>(p, 'mobility', ['fixed', 'sub_day_rotate', 'day_rotate', 'week_rotate']),
      sessionsPerDay: requireNumber(p, 'sessionsPerDay'),
      daysPerWeek: requireNumber(p, 'daysPerWeek'),
      totalDays: requireNumber(p, 'totalDays'),
      attentionBudgetPerSession: requireNumber(p, 'attentionBudgetPerSession'),
      missedThreshold: requireNumber(p, 'missedThreshold'),
      rapportTauDays: requireNumber(p, 'rapportTauDays'),
      neighborContagion: requireNumber(p, 'neighborContagion'),
    };

    const result = runInteractionSimulation(config);
    const totalExpectedBudget = config.attentionBudgetPerSession * config.sessionsPerDay * config.totalDays;
    const totalActualBudget = result.final.participants.reduce((a, pt) => a + pt.cumulativeAttention, 0);
    const budgetConservationError = Math.abs(totalActualBudget - totalExpectedBudget);

    const dailyMetrics: DailySimulationMetrics[] = [];
    const hyperEvents: DirectedHyperEvent[] = [];
    let prevTotal = 0;

    for (const snap of result.snapshots) {
      const cumSum = snap.participants.reduce((a, pt) => a + pt.cumulativeAttention, 0);
      const dayUsed = (cumSum - prevTotal) / Math.max(1, config.sessionsPerDay);
      prevTotal = cumSum;

      const rapports = snap.participants.map((pt) => pt.rapportBaseline);
      dailyMetrics.push({
        day: snap.day,
        meanAttentionBudgetUsed: dayUsed,
        giniAttention: snap.giniAttention,
        frontZoneShare: snap.frontZoneShareOfAttention,
        topQuartileRapport: quartileMean(rapports, true),
        bottomQuartileRapport: quartileMean(rapports, false),
        missedCount: snap.missedTodayCount,
      });

      // Emit one higher-order group hyperedge per day summarizing focused vs broadcast recipients
      const recipients = snap.participants
        .filter((pt) => pt.lastSessionAttention * (config.mode === 'broadcast' ? 0.35 : 1) >= config.missedThreshold)
        .map((pt) => pt.id);
      if (recipients.length > 0) {
        hyperEvents.push({
          tSec: snap.day * 86400,
          sources: ['facilitator'],
          targets: recipients,
          weight: snap.frontZoneShareOfAttention,
          channel: config.mode,
          directed: true,
          origin: 'simulated',
          eventKind: 'ground_event',
          timeArrow: 'simulated_future',
          observerId: 'sim:ts-interaction-dynamics',
        });
      }
    }

    const last = dailyMetrics[dailyMetrics.length - 1]!;
    const maxMissedStreakDays = Math.max(0, ...result.final.participants.map((pt) => pt.maxMissedStreakDays));

    return {
      engineId: this.id,
      engineVersion: '0.1.0',
      specId: spec.id,
      seed: spec.seed,
      hyperEvents,
      dailyMetrics,
      summary: {
        budgetConservationError,
        finalGini: last.giniAttention,
        finalFrontZoneShare: last.frontZoneShare,
        finalRapportGap: last.topQuartileRapport - last.bottomQuartileRapport,
        maxMissedStreakDays,
      },
      warnings: result.patterns.map((pt) => `${pt.kind} (day ${pt.firstDetectedDay}): ${pt.summary}`),
      provenance: {
        generatedAt: new Date().toISOString().slice(0, 10),
        runtime: 'typescript-zero-dep',
        deterministic: true,
      },
    };
  }
}
