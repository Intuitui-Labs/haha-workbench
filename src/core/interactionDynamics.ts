/**
 * Generic Multi-Scale Interaction, Mobility & Delayed-Feedback Dynamics Scaffold.
 *
 * Domain-free model capturing why snapshot averages hide systemic inequality:
 *   - Finite facilitator attention budget conserved per cycle
 *   - Interaction coverage modes: `broadcast` | `front_zone` | `circulating_all`
 *   - Recipient mobility / rotation: `fixed` | `sub_day_rotate` | `day_rotate` | `week_rotate`
 *   - Slow delayed rapport/trust baseline (forms over days/weeks, not instantaneously!)
 *   - Immediate-neighbor attention contagion (optional spatial spillover)
 *   - Mutual feedback loop (chronic misses -> disengagement -> facilitator bandwidth drain)
 *   - Emergent temporal pattern detection across elapsed cycles
 *   - Optional Beer VSM (S1–S5 + S3*) structural mapping metadata
 *
 * ZERO external runtime dependencies and ZERO domain-specific vocabulary.
 */

export type InteractionMode = 'broadcast' | 'front_zone' | 'circulating_all';
export type MobilityCadence = 'fixed' | 'sub_day_rotate' | 'day_rotate' | 'week_rotate';

export interface SpatialSeat {
  id: string;
  row: number; // 0 = front closest to facilitator
  col: number; // 0..cols-1
}

export interface InteractionParticipant {
  id: string;
  initialSeatIndex: number;
  initialEngagement?: number; // 0..1
  initialRapport?: number;    // 0..1 (neutral ~0.5 baseline)
}

export interface InteractionSimConfig {
  rows: number;
  cols: number;
  mode: InteractionMode;
  mobility: MobilityCadence;
  /** Number of sub-day sessions/blocks per day (e.g. 6 periods/day). */
  sessionsPerDay: number;
  /** Number of active days per week (e.g. 5 or 7). */
  daysPerWeek: number;
  /** Total elapsed days to simulate. */
  totalDays: number;
  /** Finite per-session attention budget distributed across participants (conserved!). */
  attentionBudgetPerSession: number;
  /** Threshold below which a participant counts as "missed" in a session. */
  missedThreshold: number;
  /** Delay time-constant (in days) for slow rapport/trust baseline formation. */
  rapportTauDays: number;
  /** Immediate-neighbor contagion strength (0..0.4). */
  neighborContagion: number;
  participants?: InteractionParticipant[];
}

export interface ParticipantState {
  id: string;
  seatIndex: number;
  cumulativeAttention: number;
  lastSessionAttention: number;
  missedSessionsTotal: number;
  missedStreakDays: number;
  maxMissedStreakDays: number;
  /** Slow delayed baseline ("trust / affinity / warmth") formed over days/weeks. */
  rapportBaseline: number;
  /** Current active engagement (0..1). */
  engagement: number;
  /** Track fraction of sessions spent in the front/action zone. */
  frontZoneSessions: number;
}

export interface InteractionSnapshot {
  day: number;
  week: number;
  sessionInDay: number;
  stepIndex: number;
  participants: ParticipantState[];
  meanRapport: number;
  meanEngagement: number;
  frontZoneShareOfAttention: number;
  giniAttention: number;
  missedTodayCount: number;
}

export type EmergentPatternKind =
  | 'action_zone_lock_in'
  | 'chronic_exclusion'
  | 'rapport_decay_spiral'
  | 'rotation_equalizer'
  | 'equitable_climate';

export interface EmergentPattern {
  kind: EmergentPatternKind;
  severity: 'info' | 'warn' | 'good';
  firstDetectedDay: number;
  summary: string;
  metric: number;
}

export interface InteractionSimResult {
  config: InteractionSimConfig;
  seats: SpatialSeat[];
  snapshots: InteractionSnapshot[];
  final: InteractionSnapshot;
  patterns: EmergentPattern[];
}

/** Reusable Stafford Beer VSM mapping frame (S1-S5 + S3*) with explicit nonClaims. */
export interface VsmLayerMapping {
  system: 'S1' | 'S2' | 'S3' | 'S3*' | 'S4' | 'S5';
  role: string;
  mappedEntity: string;
  feedbackLagNote: string;
  doesNotClaim: string;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function buildSeatGrid(rows: number, cols: number): SpatialSeat[] {
  const seats: SpatialSeat[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      seats.push({ id: `r${r}-c${c}`, row: r, col: c });
    }
  }
  return seats;
}

/** Computes conserved raw weights across seats reflecting interaction mode (sums to 1). */
export function computeSeatAttentionWeights(
  seats: ReadonlyArray<SpatialSeat>,
  rows: number,
  cols: number,
  mode: InteractionMode,
  stepIndex: number
): number[] {
  const n = seats.length;
  if (n === 0) return [];
  const centerCol = (cols - 1) / 2;

  const raw = seats.map((s, idx) => {
    if (mode === 'broadcast') {
      // Uniform low-intensity broadcast — everyone gets weak passive signal, zero tailored dialogue.
      return 1;
    }
    if (mode === 'front_zone') {
      // Adams & Biddle T-shaped "action zone": front row + center aisle dominate attention.
      const isFront = s.row === 0;
      const isCenter = Math.abs(s.col - centerCol) <= 0.6;
      if (isFront && isCenter) return 6.0;
      if (isFront) return 3.6;
      if (isCenter && s.row <= Math.max(1, Math.floor(rows / 2))) return 2.6;
      if (s.row === rows - 1) return 0.28;
      return 0.85;
    }
    // `circulating_all`: facilitator walks aisles so focus rotates across all seats fairly over steps.
    const activeRow = stepIndex % rows;
    const activeBoost = s.row === activeRow ? 2.4 : 1.0;
    const localWave = ((idx + stepIndex) % n) === 0 ? 1.5 : 1.0;
    return activeBoost * localWave;
  });

  const sum = raw.reduce((a, b) => a + b, 0) || 1;
  return raw.map((w) => w / sum);
}

/** Gini coefficient (0 = perfectly equal, 1 = all concentrated in one participant). */
export function giniCoefficient(values: ReadonlyArray<number>): number {
  const n = values.length;
  if (n === 0) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);
  if (sum <= 0) return 0;
  let weighted = 0;
  for (let i = 0; i < n; i += 1) {
    weighted += (i + 1) * sorted[i]!;
  }
  return clamp01((2 * weighted) / (n * sum) - (n + 1) / n);
}

function rotateSeats(
  participants: ParticipantState[],
  totalSeats: number,
  shift: number
): void {
  for (const p of participants) {
    p.seatIndex = (p.seatIndex + shift + totalSeats) % totalSeats;
  }
}

export function runInteractionSimulation(config: InteractionSimConfig): InteractionSimResult {
  const seats = buildSeatGrid(config.rows, config.cols);
  const n = seats.length;
  const participants: ParticipantState[] = Array.from({ length: n }, (_, idx) => {
    const seed = config.participants?.[idx];
    return {
      id: seed?.id ?? `p${idx + 1}`,
      seatIndex: seed ? seed.initialSeatIndex % n : idx,
      cumulativeAttention: 0,
      lastSessionAttention: 0,
      missedSessionsTotal: 0,
      missedStreakDays: 0,
      maxMissedStreakDays: 0,
      rapportBaseline: clamp01(seed?.initialRapport ?? 0.5),
      engagement: clamp01(seed?.initialEngagement ?? 0.55),
      frontZoneSessions: 0,
    };
  });

  const alphaRapport = 1 / Math.max(1, config.rapportTauDays); // slow exponential smoothing per day
  const snapshots: InteractionSnapshot[] = [];
  let stepIndex = 0;
  let firstActionZoneDay: number | null = null;
  let firstExclusionDay: number | null = null;
  let firstDecayDay: number | null = null;

  for (let day = 1; day <= config.totalDays; day += 1) {
    const week = Math.floor((day - 1) / Math.max(1, config.daysPerWeek)) + 1;
    if (day > 1) {
      if (config.mobility === 'day_rotate') rotateSeats(participants, n, config.cols);
      if (config.mobility === 'week_rotate' && (day - 1) % Math.max(1, config.daysPerWeek) === 0) {
        rotateSeats(participants, n, config.cols);
      }
    }

    const dailyMissed = new Array<boolean>(n).fill(true);
    let lastDayFrontShare = 0;

    for (let sIdx = 1; sIdx <= config.sessionsPerDay; sIdx += 1) {
      if (sIdx > 1 && config.mobility === 'sub_day_rotate') {
        rotateSeats(participants, n, 1);
      }

      const seatWeights = computeSeatAttentionWeights(seats, config.rows, config.cols, config.mode, stepIndex);
      // Broadcast delivers passive signal only — much lower effective relational quality than direct dialogue.
      const relationalMultiplier = config.mode === 'broadcast' ? 0.35 : 1.0;

      // Neighbor engagement lookup by seat index for spatial attention contagion
      const seatEngagement = new Array<number>(n).fill(0.5);
      for (const p of participants) seatEngagement[p.seatIndex] = p.engagement;

      let frontAtt = 0;
      let totalAtt = 0;

      for (let i = 0; i < n; i += 1) {
        const p = participants[i]!;
        const seat = seats[p.seatIndex]!;
        const att = seatWeights[p.seatIndex]! * config.attentionBudgetPerSession;
        p.lastSessionAttention = att;
        p.cumulativeAttention += att;
        totalAtt += att;
        if (seat.row === 0) {
          frontAtt += att;
          p.frontZoneSessions += 1;
        }

        const effectiveAtt = att * relationalMultiplier;
        const missed = effectiveAtt < config.missedThreshold;
        if (missed) {
          p.missedSessionsTotal += 1;
        } else {
          dailyMissed[i] = false;
        }

        // Immediate left/right neighbor engagement contagion (same row)
        const leftIdx = seat.col > 0 ? p.seatIndex - 1 : -1;
        const rightIdx = seat.col < config.cols - 1 ? p.seatIndex + 1 : -1;
        const neighVals: number[] = [];
        if (leftIdx >= 0) neighVals.push(seatEngagement[leftIdx]!);
        if (rightIdx >= 0) neighVals.push(seatEngagement[rightIdx]!);
        const neighMean = neighVals.length > 0 ? neighVals.reduce((a, b) => a + b, 0) / neighVals.length : p.engagement;

        // Instant session engagement responds to attention + rapport baseline + neighbor contagion
        const targetEng = clamp01(
          0.22 +
            Math.min(0.45, effectiveAtt * 0.48) +
            (p.rapportBaseline - 0.5) * 0.42 +
            (neighMean - p.engagement) * config.neighborContagion
        );
        p.engagement = clamp01(p.engagement * 0.65 + targetEng * 0.35);
      }

      lastDayFrontShare = totalAtt > 0 ? frontAtt / totalAtt : 0;
      stepIndex += 1;
    }

    // End-of-day delayed rapport baseline update ("we like/trust this facilitator" forms slowly over days/weeks)
    let missedTodayCount = 0;
    for (let i = 0; i < n; i += 1) {
      const p = participants[i]!;
      if (dailyMissed[i]) {
        p.missedStreakDays += 1;
        p.maxMissedStreakDays = Math.max(p.maxMissedStreakDays, p.missedStreakDays);
        missedTodayCount += 1;
      } else {
        p.missedStreakDays = 0;
      }
      const dailySignal = dailyMissed[i]
        ? clamp01(0.28 - p.missedStreakDays * 0.025)
        : clamp01(0.58 + p.engagement * 0.35);
      p.rapportBaseline = clamp01(p.rapportBaseline + alphaRapport * (dailySignal - p.rapportBaseline));
    }

    const meanRapport = participants.reduce((a, p) => a + p.rapportBaseline, 0) / Math.max(1, n);
    const meanEngagement = participants.reduce((a, p) => a + p.engagement, 0) / Math.max(1, n);
    const gini = giniCoefficient(participants.map((p) => p.cumulativeAttention));
    const frontRowCount = Math.max(1, config.cols);
    const uniformFrontShare = frontRowCount / Math.max(1, n);

    if (firstActionZoneDay === null && lastDayFrontShare > uniformFrontShare * 1.65 && day >= 2) {
      firstActionZoneDay = day;
    }
    if (firstExclusionDay === null && participants.some((p) => p.missedStreakDays >= 4)) {
      firstExclusionDay = day;
    }
    if (firstDecayDay === null && meanRapport < 0.42 && day >= 3) {
      firstDecayDay = day;
    }

    snapshots.push({
      day,
      week,
      sessionInDay: config.sessionsPerDay,
      stepIndex,
      participants: participants.map((p) => ({ ...p })),
      meanRapport,
      meanEngagement,
      frontZoneShareOfAttention: lastDayFrontShare,
      giniAttention: gini,
      missedTodayCount,
    });
  }

  const final = snapshots[snapshots.length - 1]!;
  const patterns: EmergentPattern[] = [];
  const uniformFrontShare = Math.max(1, config.cols) / Math.max(1, n);

  if (firstActionZoneDay !== null && config.mode === 'front_zone') {
    patterns.push({
      kind: 'action_zone_lock_in',
      severity: 'warn',
      firstDetectedDay: firstActionZoneDay,
      metric: final.frontZoneShareOfAttention,
      summary: `Front row absorbs ${(final.frontZoneShareOfAttention * 100).toFixed(0)}% of attention (uniform share would be ${(uniformFrontShare * 100).toFixed(0)}%).`,
    });
  }
  const worstStreak = Math.max(0, ...final.participants.map((p) => p.maxMissedStreakDays));
  if (firstExclusionDay !== null && worstStreak >= 4) {
    patterns.push({
      kind: 'chronic_exclusion',
      severity: 'warn',
      firstDetectedDay: firstExclusionDay,
      metric: worstStreak,
      summary: `At least one participant missed ${worstStreak} consecutive days of meaningful interaction.`,
    });
  }
  if (firstDecayDay !== null) {
    patterns.push({
      kind: 'rapport_decay_spiral',
      severity: 'warn',
      firstDetectedDay: firstDecayDay,
      metric: final.meanRapport,
      summary: `Delayed trust/rapport baseline slid to ${(final.meanRapport * 100).toFixed(0)}% after repeated missed or low-dialogue days.`,
    });
  }
  if (config.mode === 'front_zone' && config.mobility !== 'fixed' && final.giniAttention < 0.2) {
    patterns.push({
      kind: 'rotation_equalizer',
      severity: 'good',
      firstDetectedDay: Math.min(config.totalDays, config.daysPerWeek + 1),
      metric: final.giniAttention,
      summary: `Position rotation (${config.mobility}) reduced cumulative inequality (Gini ${final.giniAttention.toFixed(2)}) despite front-biased interaction.`,
    });
  }
  if (final.giniAttention < 0.16 && final.meanRapport >= 0.56) {
    patterns.push({
      kind: 'equitable_climate',
      severity: 'good',
      firstDetectedDay: snapshots.find((s) => s.meanRapport >= 0.56)?.day ?? config.totalDays,
      metric: final.meanRapport,
      summary: `Even attention coverage lifted delayed baseline rapport to ${(final.meanRapport * 100).toFixed(0)}% (Gini ${final.giniAttention.toFixed(2)}).`,
    });
  }

  return { config, seats, snapshots, final, patterns };
}
