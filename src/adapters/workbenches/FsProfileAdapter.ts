import fs from 'node:fs/promises';
import path from 'node:path';
import { BUILTIN_WORKBENCH_PROFILES, type WorkbenchProfile } from '../../core/workbenches.js';
import type { IWorkbenchProfilePort } from '../../ports/IWorkbenchProfilePort.js';
import { writeCanonicalJsonFile } from '../storage/FsGitStorageAdapter.js';

const ACTIVE_FILE = 'active.json';

function safeProfileId(id: string): string {
  const clean = id.trim();
  if (!clean || !/^[a-zA-Z0-9._-]+$/.test(clean) || clean === 'active') {
    throw new Error(`Invalid workbench profile id "${id}". Use [a-zA-Z0-9._-] and avoid reserved name "active".`);
  }
  return clean;
}

/**
 * Node-only Git-persisted workbench profile adapter storing profiles at
 * `<rootDir>/.haha/workbenches/<id>.profile.json` and active selection at `active.json`.
 * Kept separate from `ProfileAdapters.ts` so the browser bundle remains zero-Node-dep.
 */
export class FsProfileAdapter implements IWorkbenchProfilePort {
  readonly name = 'fs-git-profiles';
  readonly profilesDir: string;

  constructor(rootDir: string) {
    this.profilesDir = path.join(path.resolve(rootDir), '.haha', 'workbenches');
  }

  async listProfiles(): Promise<WorkbenchProfile[]> {
    const byId = new Map<string, WorkbenchProfile>(BUILTIN_WORKBENCH_PROFILES.map((p) => [p.id, p]));
    let entries: string[] = [];
    try {
      entries = await fs.readdir(this.profilesDir);
    } catch (err) {
      if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') return [...byId.values()];
      throw err;
    }
    for (const file of entries.sort()) {
      if (!file.endsWith('.profile.json')) continue;
      const raw = await fs.readFile(path.join(this.profilesDir, file), 'utf8');
      const parsed = JSON.parse(raw) as WorkbenchProfile;
      if (parsed && typeof parsed.id === 'string') {
        byId.set(parsed.id, parsed);
      }
    }
    return [...byId.values()];
  }

  async saveProfile(profile: WorkbenchProfile): Promise<void> {
    const safeId = safeProfileId(profile.id);
    const outPath = path.join(this.profilesDir, `${safeId}.profile.json`);
    await writeCanonicalJsonFile(outPath, profile);
  }

  async getActiveIds(): Promise<string[]> {
    const activePath = path.join(this.profilesDir, ACTIVE_FILE);
    try {
      const raw = await fs.readFile(activePath, 'utf8');
      const parsed = JSON.parse(raw) as { activeIds?: unknown };
      if (Array.isArray(parsed.activeIds)) {
        const clean = parsed.activeIds.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
        if (clean.length > 0) return clean;
      }
      return ['canvas'];
    } catch (err) {
      if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') return ['canvas'];
      throw err;
    }
  }

  async setActiveIds(ids: string[]): Promise<void> {
    const clean = ids.filter((x) => x.trim().length > 0);
    const activeIds = clean.length > 0 ? [...new Set(clean)] : ['canvas'];
    await writeCanonicalJsonFile(path.join(this.profilesDir, ACTIVE_FILE), { activeIds });
  }
}
