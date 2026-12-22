import { createEmptyNudges, type NudgeDoc } from '../../core/nudges.js';
import type { LayoutDoc } from '../../core/envelope.js';
import type { AnyHahaDoc } from '../../core/payloads.js';
import { cloneJson } from '../../core/serialize.js';
import type { IStoragePort } from '../../ports/IStoragePort.js';

export class MemoryStorageAdapter implements IStoragePort {
  readonly name = 'memory';
  private docs = new Map<string, AnyHahaDoc>();
  private layouts = new Map<string, LayoutDoc>();
  private nudges = new Map<string, NudgeDoc>();

  async loadDoc(id: string): Promise<AnyHahaDoc> {
    const found = this.docs.get(id);
    if (!found) throw new Error(`Document "${id}" not found in memory storage`);
    return cloneJson(found);
  }

  async saveDoc(doc: AnyHahaDoc): Promise<void> {
    this.docs.set(doc.envelope.id, cloneJson(doc));
  }

  async loadLayout(artifactId: string): Promise<LayoutDoc | null> {
    const found = this.layouts.get(artifactId);
    return found ? cloneJson(found) : null;
  }

  async saveLayout(layout: LayoutDoc): Promise<void> {
    this.layouts.set(layout.artifactId, cloneJson(layout));
  }

  async loadNudges(artifactId: string): Promise<NudgeDoc> {
    const found = this.nudges.get(artifactId);
    return found ? cloneJson(found) : createEmptyNudges(artifactId);
  }

  async saveNudges(nudges: NudgeDoc): Promise<void> {
    this.nudges.set(nudges.artifactId, cloneJson(nudges));
  }

  async listIds(): Promise<string[]> {
    return [...this.docs.keys()].sort();
  }
}
