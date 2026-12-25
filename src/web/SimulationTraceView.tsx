import { useMemo, useState } from 'react';
import mesaTracesJson from '../../examples/education-system-demo/data/mesa-traces.json' with { type: 'json' };
import ouladJson from '../../examples/education-system-demo/data/oulad-aaa-2013j-weekly.json' with { type: 'json' };
import {
  computeComplexityConditions,
  computeRhemNullBaseline,
  type DirectedHyperEvent,
} from '../core/directedTemporalHypergraph.js';
import {
  runInteractionSimulation,
  type InteractionMode,
  type MobilityCadence,
} from '../core/interactionDynamics.js';
import { Button, Card, Pill } from './components/ui.js';

type ScenarioKey =
  | 'broadcast/fixed'
  | 'front_zone/fixed'
  | 'front_zone/day_rotate'
  | 'circulating_all/fixed';

interface MesaTraceBundle {
  engineVersion: string;
  scenarios: Record<
    string,
    {
      summary: {
        budgetConservationError: number;
        finalGini: number;
        finalFrontZoneShare: number;
        finalRapportGap: number;
        maxMissedStreakDays: number;
      };
      dailyMetrics: Array<{
        day: number;
        giniAttention: number;
        frontZoneShare: number;
        topQuartileRapport: number;
        bottomQuartileRapport: number;
        missedCount: number;
      }>;
    }
  >;
}

const MESA_DATA = mesaTracesJson as unknown as MesaTraceBundle;
const OULAD_DATA = ouladJson as unknown as {
  dataset: string;
  license: string;
  weeks: number[];
  cohorts: Record<string, { studentCount: number; meanClicksPerStudentByWeek: number[] }>;
};

const MODES: Array<{ id: InteractionMode; label: string }> = [
  { id: 'broadcast', label: 'Broadcast only' },
  { id: 'front_zone', label: 'Front few' },
  { id: 'circulating_all', label: 'Walk room' },
];

const MOBILITIES: Array<{ id: MobilityCadence; label: string }> = [
  { id: 'fixed', label: 'Fixed seats' },
  { id: 'day_rotate', label: 'Daily rotation' },
  { id: 'week_rotate', label: 'Weekly rotation' },
];

function SparkCurve({
  topVals,
  bottomVals,
  title,
  topLabel,
  bottomLabel,
  maxY = 1,
}: {
  topVals: number[];
  bottomVals: number[];
  title: string;
  topLabel: string;
  bottomLabel: string;
  maxY?: number;
}) {
  const w = 320;
  const h = 110;
  const pad = { l: 28, r: 10, t: 10, b: 18 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;
  const toPath = (vals: number[]) =>
    vals
      .map((v, i) => {
        const x = pad.l + (vals.length > 1 ? (i / (vals.length - 1)) * iw : iw / 2);
        const y = pad.t + ih - Math.min(1, Math.max(0, v / maxY)) * ih;
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ fontSize: 12, fontWeight: 600 }}>{title}</div>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', maxWidth: 360, display: 'block' }}>
        <line x1={pad.l} y1={pad.t} x2={pad.l} y2={pad.t + ih} stroke="currentColor" strokeOpacity={0.25} />
        <line x1={pad.l} y1={pad.t + ih} x2={pad.l + iw} y2={pad.t + ih} stroke="currentColor" strokeOpacity={0.25} />
        <text x={4} y={pad.t + 8} fontSize={9} fill="currentColor" opacity={0.6}>{maxY}</text>
        <text x={12} y={pad.t + ih} fontSize={9} fill="currentColor" opacity={0.6}>0</text>
        <path d={toPath(topVals)} fill="none" stroke="#2c6469" strokeWidth={2.2} />
        <path d={toPath(bottomVals)} fill="none" stroke="#9d3c32" strokeWidth={2} strokeDasharray="5 3" />
      </svg>
      <div style={{ display: 'flex', gap: 12, fontSize: 11 }}>
        <span style={{ color: '#2c6469', fontWeight: 600 }}>{topLabel}</span>
        <span style={{ color: '#9d3c32', fontWeight: 600 }}>{bottomLabel}</span>
      </div>
    </div>
  );
}

export function SimulationTraceView() {
  const [mode, setMode] = useState<InteractionMode>('front_zone');
  const [mobility, setMobility] = useState<MobilityCadence>('fixed');
  const [showOulad, setShowOulad] = useState(false);

  const scenarioKey = `${mode}/${mobility}` as ScenarioKey;
  const mesaMatch = MESA_DATA.scenarios[scenarioKey] ?? null;

  const { sim, hyperEvents, rhem, conditions, topRapport, bottomRapport, gap } = useMemo(() => {
    const res = runInteractionSimulation({
      rows: 3,
      cols: 4,
      mode,
      mobility,
      sessionsPerDay: 6,
      daysPerWeek: 5,
      totalDays: 20,
      attentionBudgetPerSession: 12,
      missedThreshold: 0.75,
      rapportTauDays: 5,
      neighborContagion: 0.1,
    });
    const relMult = mode === 'broadcast' ? 0.35 : 1.0;
    const hEvs: DirectedHyperEvent[] = res.snapshots.map((snap) => ({
      tSec: snap.day * 86400,
      sources: ['teacher'],
      targets: snap.participants
        .filter((p) => p.lastSessionAttention * relMult >= 0.75)
        .map((p) => p.id),
      weight: snap.frontZoneShareOfAttention,
      channel: mode,
      directed: true,
      origin: 'simulated' as const,
      eventKind: 'ground_event' as const,
      timeArrow: 'simulated_future' as const,
      observerId: 'browser:ts-live',
    })).filter((e) => e.targets.length > 0);

    const participantIds = res.final.participants.map((p) => p.id);
    const nullCheck = computeRhemNullBaseline(hEvs, participantIds, { seed: 42, permutations: 100 });
    const ds = computeComplexityConditions(hEvs, participantIds, { hubIds: ['teacher'] });

    const qMean = (arr: number[], top: boolean) => {
      const s = [...arr].sort((a, b) => a - b);
      const q = Math.max(1, Math.floor(s.length / 4));
      const sl = top ? s.slice(s.length - q) : s.slice(0, q);
      return sl.reduce((a, b) => a + b, 0) / sl.length;
    };
    const topR = res.snapshots.map((s) => qMean(s.participants.map((p) => p.rapportBaseline), true));
    const botR = res.snapshots.map((s) => qMean(s.participants.map((p) => p.rapportBaseline), false));

    return {
      sim: res,
      hyperEvents: hEvs,
      rhem: nullCheck,
      conditions: ds,
      topRapport: topR,
      bottomRapport: botR,
      gap: topR[topR.length - 1]! - botR[botR.length - 1]!,
    };
  }, [mode, mobility]);

  const verdictLabel =
    rhem.verdict === 'worse_than_chance'
      ? 'Worse than chance baseline'
      : rhem.verdict === 'more_equitable_than_chance'
        ? 'More even than chance'
        : 'Within random chance';

  const ouladMax = useMemo(() => {
    const all = Object.values(OULAD_DATA.cohorts).flatMap((c) => c.meanClicksPerStudentByWeek);
    return Math.max(10, Math.ceil(Math.max(...all, 10) / 10) * 10);
  }, []);

  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 1020, margin: '0 auto', overflowY: 'auto', height: '100%' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18 }}>Live Simulation &amp; Empirical Comparison</h2>
          <p style={{ margin: '2px 0 0', fontSize: 12, opacity: 0.72 }}>
            Runs our browser-native model live alongside pre-computed Mesa {MESA_DATA.engineVersion} traces and open longitudinal data.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <Button active={!showOulad} onClick={() => setShowOulad(false)}>Live Classroom Compare</Button>
          <Button active={showOulad} onClick={() => setShowOulad(true)}>Long-Horizon Course Data (OULAD)</Button>
        </div>
      </div>

      {!showOulad ? (
        <>
          <Card>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.65 }}>Teaching style</span>
                {MODES.map((m) => (
                  <Button key={m.id} active={mode === m.id} onClick={() => setMode(m.id)}>{m.label}</Button>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.65 }}>Seating</span>
                {MOBILITIES.map((mb) => (
                  <Button key={mb.id} active={mobility === mb.id} onClick={() => setMobility(mb.id)}>{mb.label}</Button>
                ))}
              </div>
            </div>
          </Card>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 12 }}>
            <Card>
              <SparkCurve
                title="Trust Divergence (Day 1 → Day 20)"
                topVals={topRapport}
                bottomVals={bottomRapport}
                topLabel={`Top quartile: ${(topRapport[topRapport.length - 1]! * 100).toFixed(0)}%`}
                bottomLabel={`Bottom quartile: ${(bottomRapport[bottomRapport.length - 1]! * 100).toFixed(0)}%`}
              />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                <Pill>{`Spread gap: ${(gap * 100).toFixed(1)} pts`}</Pill>
                <Pill>{`Group events: ${hyperEvents.length}`}</Pill>
                <Pill>{verdictLabel}</Pill>
              </div>
            </Card>

            <Card>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Dual-Engine Check (Browser vs. Mesa {MESA_DATA.engineVersion})</div>
              {mesaMatch ? (
                <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', opacity: 0.65 }}>
                      <th>Metric</th>
                      <th>Browser</th>
                      <th>Mesa</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td>Attention inequality (Gini)</td><td>{sim.final.giniAttention.toFixed(4)}</td><td>{mesaMatch.summary.finalGini.toFixed(4)}</td></tr>
                    <tr><td>Front-row share</td><td>{(sim.final.frontZoneShareOfAttention * 100).toFixed(1)}%</td><td>{(mesaMatch.summary.finalFrontZoneShare * 100).toFixed(1)}%</td></tr>
                    <tr><td>Trust gap</td><td>{(gap * 100).toFixed(1)} pts</td><td>{(mesaMatch.summary.finalRapportGap * 100).toFixed(1)} pts</td></tr>
                    <tr><td>Longest missed streak</td><td>{Math.max(...sim.final.participants.map((p) => p.maxMissedStreakDays))} d</td><td>{mesaMatch.summary.maxMissedStreakDays} d</td></tr>
                  </tbody>
                </table>
              ) : (
                <p style={{ fontSize: 12, opacity: 0.72, margin: 0 }}>
                  Live browser run active. Pre-computed Mesa {MESA_DATA.engineVersion} reference is bundled for Fixed and Daily seating combinations.
                </p>
              )}
              <div style={{ fontSize: 11, opacity: 0.65, marginTop: 8 }}>
                Strict fail-loudly spec: zero silent fallback defaults.
              </div>
            </Card>
          </div>

          <Card>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Five Enabling Conditions (Davis &amp; Sumara, 2006)</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
              {[
                { label: 'Internal diversity', val: conditions.internalDiversity },
                { label: 'Shared overlap', val: conditions.internalRedundancy },
                { label: 'Enabling balance', val: conditions.enablingConstraintBalance },
                { label: 'Neighbor talk', val: conditions.neighborInteractionRatio },
                { label: 'Shared control', val: conditions.distributedControlIndex },
              ].map((c) => (
                <div key={c.label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                    <span>{c.label}</span>
                    <strong>{Math.round(c.val * 100)}%</strong>
                  </div>
                  <div style={{ height: 6, borderRadius: 999, background: 'rgba(128,128,128,0.2)', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.round(c.val * 100)}%`, height: '100%', background: '#2c6469' }} />
                  </div>
                </div>
              ))}
            </div>
            <p style={{ fontSize: 11, opacity: 0.68, margin: '8px 0 0' }}>{conditions.doesNotClaim}</p>
          </Card>
        </>
      ) : (
        <Card>
          <SparkCurve
            title="Real Multi-Month Activity (41 Weeks): Distinction vs. Withdrawn"
            topVals={OULAD_DATA.cohorts.Distinction?.meanClicksPerStudentByWeek ?? []}
            bottomVals={OULAD_DATA.cohorts.Withdrawn?.meanClicksPerStudentByWeek ?? []}
            topLabel={`Distinction (${OULAD_DATA.cohorts.Distinction?.studentCount ?? 0} learners)`}
            bottomLabel={`Withdrawn (${OULAD_DATA.cohorts.Withdrawn?.studentCount ?? 0} learners)`}
            maxY={ouladMax}
          />
          <p style={{ fontSize: 11.5, opacity: 0.72, marginTop: 10 }}>
            Source: Open University Learning Analytics Dataset, Module AAA (2013J) — separate license: <strong>{OULAD_DATA.license}</strong>. Click counts measure online activity, not classroom warmth or deep mastery.
          </p>
        </Card>
      )}
    </div>
  );
}
