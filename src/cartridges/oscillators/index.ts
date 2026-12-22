import { isFieldDoc, type AnyHahaDoc, type FieldPayload } from '../../core/payloads.js';
import type { HahaCartridge } from '../../core/registry.js';
import type { IRuntimePort, RuntimeResult } from '../../ports/IRuntimePort.js';
import { computeOrderParameter, stepKuramoto, type KuramotoOrderParameter } from './kuramoto.js';

export * from './kuramoto.js';

export interface KuramotoEvalOutput {
  t: number;
  K: number;
  order: KuramotoOrderParameter;
  nextState: FieldPayload;
}

export class KuramotoRuntime implements IRuntimePort<KuramotoEvalOutput, FieldPayload> {
  readonly id = 'oscillators';
  readonly label = 'Kuramoto Coupled Oscillators (RK4)';

  evaluate(doc: AnyHahaDoc, params?: Record<string, number>): RuntimeResult<KuramotoEvalOutput> {
    const start = performance.now();
    if (!isFieldDoc(doc)) {
      throw new Error(`oscillators runtime requires a field payload, got "${doc.payload.kind}"`);
    }
    const steps = Math.max(1, Math.min(500, Math.round(params?.steps ?? 1)));
    const dt = params?.dt ?? 0.05;
    let state = doc.payload;
    for (let i = 0; i < steps; i++) {
      state = stepKuramoto(state, dt, params);
    }
    const order = computeOrderParameter(state.entities);
    return {
      runtimeId: this.id,
      output: {
        t: state.t,
        K: state.params.K ?? 1.8,
        order,
        nextState: state,
      },
      diagnostics: [
        {
          severity: 'info',
          code: 'osc:order_parameter',
          message: `Order parameter r=${order.r}, psi=${order.psi} at t=${state.t} (K=${state.params.K ?? 1.8}).`,
        },
      ],
      elapsedMs: Number((performance.now() - start).toFixed(3)),
    };
  }

  step(state: FieldPayload, dt: number, params?: Record<string, number>): FieldPayload {
    return stepKuramoto(state, dt, params);
  }
}

export const kuramotoRuntime = new KuramotoRuntime();

export const oscillatorsCartridge: HahaCartridge = {
  id: 'oscillators',
  label: 'Kuramoto Oscillators',
  version: '0.1.0',
  description: 'Pure-TS RK4 Kuramoto coupled-oscillator solver & live phase-ring Canvas2D view over Field/State.',
  handlesKinds: ['field'],
  runtime: kuramotoRuntime,
  mcpTools: [
    {
      name: 'osc_step',
      description: 'Advance a Kuramoto field artifact by N RK4 steps and report the order parameter r*exp(i*psi).',
      inputDescription: '{ steps?: number, dt?: number, K?: number }',
      execute(doc, args) {
        const res = kuramotoRuntime.evaluate(doc, {
          steps: typeof args.steps === 'number' ? args.steps : 10,
          dt: typeof args.dt === 'number' ? args.dt : 0.05,
          ...(typeof args.K === 'number' ? { K: args.K } : {}),
        });
        return {
          doc: { ...doc, payload: res.output.nextState },
          result: { t: res.output.t, K: res.output.K, order: res.output.order, diagnostics: res.diagnostics },
        };
      },
    },
  ],
};
