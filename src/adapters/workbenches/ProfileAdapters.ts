import { BUILTIN_WORKBENCH_PROFILES, type WorkbenchProfile } from '../../core/workbenches.js';
import type { IWorkbenchProfilePort } from '../../ports/IWorkbenchProfilePort.js';

export class MemoryWorkbenchProfileAdapter implements IWorkbenchProfilePort {
  readonly name = 'memory-profiles';
  private profiles = new Map<string, WorkbenchProfile>(BUILTIN_WORKBENCH_PROFILES.map((p) => [p.id, p]));
  private activeIds: string[] = ['canvas'];

  async listProfiles(): Promise<WorkbenchProfile[]> {
    return [...this.profiles.values()];
  }

  async saveProfile(profile: WorkbenchProfile): Promise<void> {
    this.profiles.set(profile.id, profile);
  }

  async getActiveIds(): Promise<string[]> {
    return [...this.activeIds];
  }

  async setActiveIds(ids: string[]): Promise<void> {
    this.activeIds = ids.length > 0 ? [...new Set(ids)] : ['canvas'];
  }
}

export class LocalStorageWorkbenchProfileAdapter implements IWorkbenchProfilePort {
  readonly name = 'localStorage-profiles';
  private readonly prefix: string;

  constructor(prefix = 'haha.workbenches') {
    this.prefix = prefix;
  }

  private get store(): Storage | null {
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis ? globalThis.localStorage : null;
  }

  async listProfiles(): Promise<WorkbenchProfile[]> {
    const raw = this.store?.getItem(`${this.prefix}.custom`);
    const custom = raw ? (JSON.parse(raw) as WorkbenchProfile[]) : [];
    const byId = new Map<string, WorkbenchProfile>(BUILTIN_WORKBENCH_PROFILES.map((p) => [p.id, p]));
    for (const c of custom) byId.set(c.id, c);
    return [...byId.values()];
  }

  async saveProfile(profile: WorkbenchProfile): Promise<void> {
    const raw = this.store?.getItem(`${this.prefix}.custom`);
    const custom = raw ? (JSON.parse(raw) as WorkbenchProfile[]) : [];
    const next = [...custom.filter((c) => c.id !== profile.id), profile];
    this.store?.setItem(`${this.prefix}.custom`, JSON.stringify(next));
  }

  async getActiveIds(): Promise<string[]> {
    const raw = this.store?.getItem(`${this.prefix}.active`);
    if (!raw) return ['canvas'];
    try {
      const parsed = JSON.parse(raw) as string[];
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : ['canvas'];
    } catch {
      return ['canvas'];
    }
  }

  async setActiveIds(ids: string[]): Promise<void> {
    const clean = ids.length > 0 ? [...new Set(ids)] : ['canvas'];
    this.store?.setItem(`${this.prefix}.active`, JSON.stringify(clean));
  }
}
