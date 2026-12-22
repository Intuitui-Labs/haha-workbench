import type { NudgeDoc } from '../core/nudges.js';
import type { PatchOp, PatchReceipt } from '../core/patch.js';
import type { AnyHahaDoc } from '../core/payloads.js';

export interface IAgentBridgePort {
  readonly name: string;
  readState(artifactId: string): Promise<{ doc: AnyHahaDoc; nudges: NudgeDoc }>;
  applyPatch(artifactId: string, ops: PatchOp[], author: string, note?: string): Promise<PatchReceipt>;
  publishNudgeBundle(bundle: { artifactId: string; selectionRef: string; openCount: number; items: unknown[] }): Promise<void>;
}
