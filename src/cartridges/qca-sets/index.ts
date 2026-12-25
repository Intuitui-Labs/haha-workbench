import type { Diagnostic } from '../../core/envelope.js';
import { isTableDoc, type AnyHahaDoc } from '../../core/payloads.js';
import type { HahaCartridge } from '../../core/registry.js';
import type { IRuntimePort, RuntimeResult } from '../../ports/IRuntimePort.js';
import { runCsQca, type QcaAnalysisResult } from './qca.js';

export * from './qca.js';

export class QcaSetsRuntime implements IRuntimePort<QcaAnalysisResult> {
  readonly id = 'qca-sets';
  readonly label = 'Crisp-Set QCA (csQCA) Analyzer';

  evaluate(doc: AnyHahaDoc, params?: Record<string, number>): RuntimeResult<QcaAnalysisResult> {
    const start = performance.now();
    if (!isTableDoc(doc)) {
      throw new Error(`qca-sets runtime requires a table payload, got "${doc.payload.kind}"`);
    }
    const threshold = params?.threshold ?? 0.8;
    const output = runCsQca(doc.payload, threshold);
    const diagnostics: Diagnostic[] = [];
    if (output.excludedCaseIds.length > 0) {
      diagnostics.push({
        severity: 'warn',
        code: 'qca:missing_values',
        message: `Excluded ${output.excludedCaseIds.length} row(s) with missing/unknown values (${output.missingCells.length} cell(s)): ${output.excludedCaseIds.join(', ')}. Missing values are never coerced to 0.`,
      });
    }
    const contradictions = output.truthTable.filter((r) => r.classification === 'contradictory');
    if (contradictions.length > 0) {
      diagnostics.push({
        severity: 'warn',
        code: 'qca:contradictory_rows',
        message: `${contradictions.length} truth-table configuration(s) are contradictory below consistency threshold ${threshold}.`,
      });
    }
    for (const n of output.necessity) {
      if (n.consistency >= 0.9) {
        diagnostics.push({
          severity: 'info',
          code: 'qca:necessary_condition',
          message: `Condition "${n.term}" passes high necessity consistency (${n.consistency}, coverage ${n.coverage}).`,
        });
      }
    }
    return {
      runtimeId: this.id,
      output,
      diagnostics,
      elapsedMs: Number((performance.now() - start).toFixed(3)),
    };
  }
}

export const qcaSetsRuntime = new QcaSetsRuntime();

export const qcaSetsCartridge: HahaCartridge = {
  id: 'qca-sets',
  label: 'Set Theory & csQCA',
  version: '0.1.0',
  description: 'Pure-TS runnable crisp-set QCA truth table: necessity/sufficiency consistency, coverage, and Quine-McCluskey minimization.',
  handlesKinds: ['table'],
  runtime: qcaSetsRuntime,
  validate(doc) {
    if (!isTableDoc(doc)) return [];
    const hasCond = doc.payload.columns.some((c) => c.role === 'condition');
    const hasOutcome = doc.payload.columns.some((c) => c.role === 'outcome');
    if (!hasCond || !hasOutcome) {
      return [
        {
          severity: 'warn',
          code: 'qca:missing_roles',
          message: 'csQCA expects columns tagged with role: "condition" and role: "outcome".',
        },
      ];
    }
    return qcaSetsRuntime.evaluate(doc).diagnostics;
  },
  mcpTools: [
    {
      name: 'qca_analyze',
      description: 'Run crisp-set QCA (truth table, necessity, Quine-McCluskey minimal formula) on a table artifact.',
      inputDescription: '{ threshold?: number (default 0.8) }',
      execute(doc, args) {
        const threshold = typeof args.threshold === 'number' ? args.threshold : 0.8;
        return { result: qcaSetsRuntime.evaluate(doc, { threshold }) };
      },
    },
  ],
};
