import type { LayoutDoc } from '../core/envelope.js';
import type { NudgeDoc } from '../core/nudges.js';
import type { AnyHahaDoc } from '../core/payloads.js';

export interface WorkspaceRef {
  id: string;
  modelPath: string;
  layoutPath?: string;
  nudgesPath?: string;
}

export interface IStoragePort {
  readonly name: string;
  loadDoc(id: string): Promise<AnyHahaDoc>;
  saveDoc(doc: AnyHahaDoc): Promise<void>;
  loadLayout(artifactId: string): Promise<LayoutDoc | null>;
  saveLayout(layout: LayoutDoc): Promise<void>;
  loadNudges(artifactId: string): Promise<NudgeDoc>;
  saveNudges(nudges: NudgeDoc): Promise<void>;
  listIds(): Promise<string[]>;
}
