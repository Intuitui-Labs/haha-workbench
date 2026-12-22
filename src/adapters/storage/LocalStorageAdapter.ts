import type { LayoutDoc } from '../../core/envelope.js';
import { createEmptyNudges, type NudgeDoc } from '../../core/nudges.js';
import type { AnyHahaDoc } from '../../core/payloads.js';
import { canonicalStringify } from '../../core/serialize.js';
import type { IStoragePort } from '../../ports/IStoragePort.js';

/** Browser offline storage adapter using localStorage (safe no-op fallback if unavailable). */
export class LocalStorageAdapter implements IStoragePort {
  readonly name = 'localStorage';
  private readonly prefix: string;

  constructor(prefix = 'haha.workbench') {
    this.prefix = prefix;
  }

  private get store(): Storage | null {
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis
      ? globalThis.localStorage
      : null;
  }

  private key(kind: string, id: string): string {
    return `${this.prefix}:${kind}:${id}`;
  }

  async loadDoc(id: string): Promise<AnyHahaDoc> {
    const raw = this.store?.getItem(this.key('model', id));
    if (!raw) throw new Error(`Document "${id}" not found in localStorage`);
    return JSON.parse(raw) as AnyHahaDoc;
  }

  async saveDoc(doc: AnyHahaDoc): Promise<void> {
    this.store?.setItem(this.key('model', doc.envelope.id), canonicalStringify(doc));
    const ids = await this.listIds();
    if (!ids.includes(doc.envelope.id)) {
      ids.push(doc.envelope.id);
      this.store?.setItem(`${this.prefix}:index`, JSON.stringify(ids.sort()));
    }
  }

  async loadLayout(artifactId: string): Promise<LayoutDoc | null> {
    const raw = this.store?.getItem(this.key('layout', artifactId));
    return raw ? (JSON.parse(raw) as LayoutDoc) : null;
  }

  async saveLayout(layout: LayoutDoc): Promise<void> {
    this.store?.setItem(this.key('layout', layout.artifactId), canonicalStringify(layout));
  }

  async loadNudges(artifactId: string): Promise<NudgeDoc> {
    const raw = this.store?.getItem(this.key('nudges', artifactId));
    return raw ? (JSON.parse(raw) as NudgeDoc) : createEmptyNudges(artifactId);
  }

  async saveNudges(nudges: NudgeDoc): Promise<void> {
    this.store?.setItem(this.key('nudges', nudges.artifactId), canonicalStringify(nudges));
  }

  async listIds(): Promise<string[]> {
    const raw = this.store?.getItem(`${this.prefix}:index`);
    return raw ? (JSON.parse(raw) as string[]) : [];
  }
}
