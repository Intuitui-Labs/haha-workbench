import type { Diagnostic, ObserverFrame } from '../../core/envelope.js';
import { isGraphDoc, type AnyHahaDoc } from '../../core/payloads.js';
import { applyPatchBatch } from '../../core/patch.js';
import type { HahaCartridge } from '../../core/registry.js';

export function validateObserverCompleteness(doc: AnyHahaDoc): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  if (!doc.envelope.observer) {
    diagnostics.push({
      severity: 'warn',
      code: 'cyber:missing_observer',
      message: 'Artifact has no top-level 2nd-order observer frame (who drew this boundary and under which lens?).',
    });
  } else {
    if (!doc.envelope.observer.boundaryNote) {
      diagnostics.push({
        severity: 'info',
        code: 'cyber:missing_boundary_note',
        message: 'Observer frame has no boundaryNote documenting what was included vs. excluded.',
      });
    }
    if (!doc.envelope.observer.versionTag) {
      diagnostics.push({
        severity: 'info',
        code: 'cyber:missing_version_tag',
        message: 'Observer frame has no versionTag (e.g. "v1", "v2") for tracking epistemic shifts.',
      });
    }
  }
  if (!doc.envelope.confidence) {
    diagnostics.push({
      severity: 'info',
      code: 'cyber:missing_confidence',
      message: 'Artifact has no envelope-level confidence tag (observed | surveyed | estimated | unknown).',
    });
  }
  if (isGraphDoc(doc)) {
    const missing = doc.payload.nodes.filter((n) => !n.confidence && !n.observer).length;
    if (missing > 0) {
      diagnostics.push({
        severity: 'info',
        code: 'cyber:unattributed_nodes',
        message: `${missing} node(s) lack explicit node-level confidence or observer attribution (inheriting envelope frame).`,
      });
    }
  }
  return diagnostics;
}

export const cyberneticsFrameCartridge: HahaCartridge = {
  id: 'cybernetics-frame',
  label: '2nd-Order Observer Frame',
  version: '0.1.0',
  description: 'Cross-cutting reflexivity overlay: observer identity, boundary-cut note, v1/v2 stance tag, and provenance checks.',
  crossCutting: true,
  validate: validateObserverCompleteness,
  mcpTools: [
    {
      name: 'cyber_set_frame',
      description: 'Update the 2nd-order observer frame (observerId, versionTag, lens, boundaryNote) on the active artifact.',
      inputDescription: '{ observerId: string, versionTag?: string, lens?: string, boundaryNote?: string }',
      execute(doc, args) {
        const frame: ObserverFrame = {
          observerId: typeof args.observerId === 'string' ? args.observerId : 'human:self',
          versionTag: typeof args.versionTag === 'string' ? args.versionTag : undefined,
          lens: typeof args.lens === 'string' ? args.lens : undefined,
          boundaryNote: typeof args.boundaryNote === 'string' ? args.boundaryNote : undefined,
        };
        const res = applyPatchBatch(
          doc,
          [{ op: 'set_envelope', changes: { observer: frame } }],
          { author: frame.observerId, observer: frame, note: 'Updated 2nd-order observer frame' }
        );
        return { doc: res.nextDoc, result: { receipt: res.receipt, observer: frame } };
      },
    },
  ],
};
