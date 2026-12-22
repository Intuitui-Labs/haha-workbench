import type { FieldEntity, FieldPayload } from '../../core/payloads.js';

export interface KuramotoOrderParameter {
  r: number;
  psi: number;
}

export function wrapPhase(theta: number): number {
  const twoPi = Math.PI * 2;
  let out = theta % twoPi;
  if (out < 0) out += twoPi;
  return out;
}

export function computeOrderParameter(entities: FieldEntity[]): KuramotoOrderParameter {
  if (entities.length === 0) return { r: 0, psi: 0 };
  let sumCos = 0;
  let sumSin = 0;
  for (const e of entities) {
    const th = e.phase ?? 0;
    sumCos += Math.cos(th);
    sumSin += Math.sin(th);
  }
  const avgCos = sumCos / entities.length;
  const avgSin = sumSin / entities.length;
  return {
    r: Number(Math.hypot(avgCos, avgSin).toFixed(4)),
    psi: Number(Math.atan2(avgSin, avgCos).toFixed(4)),
  };
}

function derivs(phases: number[], omegas: number[], K: number): number[] {
  const n = phases.length;
  if (n === 0) return [];
  const kOverN = K / n;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let coupling = 0;
    const ti = phases[i]!;
    for (let j = 0; j < n; j++) {
      coupling += Math.sin(phases[j]! - ti);
    }
    out[i] = omegas[i]! + kOverN * coupling;
  }
  return out;
}

/** Pure-TS 4th-order Runge-Kutta (RK4) integrator for the Kuramoto coupled-oscillator model. */
export function stepKuramoto(state: FieldPayload, dt = 0.05, params?: Record<string, number>): FieldPayload {
  const K = params?.K ?? state.params.K ?? 1.8;
  const n = state.entities.length;
  const th = state.entities.map((e) => e.phase ?? 0);
  const om = state.entities.map((e) => e.omega ?? 0);

  const k1 = derivs(th, om, K);
  const k2 = derivs(
    th.map((v, i) => v + 0.5 * dt * k1[i]!),
    om,
    K
  );
  const k3 = derivs(
    th.map((v, i) => v + 0.5 * dt * k2[i]!),
    om,
    K
  );
  const k4 = derivs(
    th.map((v, i) => v + dt * k3[i]!),
    om,
    K
  );

  const entities = state.entities.map((e, i) => ({
    ...e,
    phase: wrapPhase(th[i]! + (dt / 6) * (k1[i]! + 2 * k2[i]! + 2 * k3[i]! + k4[i]!)),
  }));

  return {
    ...state,
    params: { ...state.params, K },
    t: Number((state.t + dt).toFixed(4)),
    entities,
  };
}
