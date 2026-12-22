import fs from 'node:fs/promises';
import path from 'node:path';
import type { LayoutDoc } from '../../core/envelope.js';
import { createEmptyNudges, type NudgeDoc } from '../../core/nudges.js';
import type { AnyHahaDoc } from '../../core/payloads.js';
import { canonicalStringify } from '../../core/serialize.js';
import type { IStoragePort } from '../../ports/IStoragePort.js';

const SAFE_ID = /^[a-zA-Z0-9._-]+$/;

/**
 * Plain Git-friendly file storage adapter:
 *   <rootDir>/<id>.model.json
 *   <rootDir>/<id>.layout.json
 *   <rootDir>/<id>.nudges.json
 */
export class FsGitStorageAdapter implements IStoragePort {
  readonly name = 'fs-git';
  private readonly rootDir: string;

  constructor(rootDir: string) {
    this.rootDir = path.resolve(rootDir);
  }

  private resolveSafe(id: string, suffix: string): string {
    if (!SAFE_ID.test(id)) {
      throw new Error(`Unsafe artifact id "${id}"`);
    }
    const target = path.resolve(this.rootDir, `${id}${suffix}`);
    if (!target.startsWith(this.rootDir + path.sep) && target !== this.rootDir) {
      throw new Error(`Path escape rejected for "${id}"`);
    }
    return target;
  }

  private async writeCanonical(filePath: string, data: unknown): Promise<void> {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, canonicalStringify(data, 2) + '\n', 'utf8');
  }

  async loadDoc(id: string): Promise<AnyHahaDoc> {
    const raw = await fs.readFile(this.resolveSafe(id, '.model.json'), 'utf8');
    return JSON.parse(raw) as AnyHahaDoc;
  }

  async saveDoc(doc: AnyHahaDoc): Promise<void> {
    await this.writeCanonical(this.resolveSafe(doc.envelope.id, '.model.json'), doc);
  }

  async loadLayout(artifactId: string): Promise<LayoutDoc | null> {
    try {
      const raw = await fs.readFile(this.resolveSafe(artifactId, '.layout.json'), 'utf8');
      return JSON.parse(raw) as LayoutDoc;
    } catch {
      return null;
    }
  }

  async saveLayout(layout: LayoutDoc): Promise<void> {
    await this.writeCanonical(this.resolveSafe(layout.artifactId, '.layout.json'), layout);
  }

  async loadNudges(artifactId: string): Promise<NudgeDoc> {
    try {
      const raw = await fs.readFile(this.resolveSafe(artifactId, '.nudges.json'), 'utf8');
      return JSON.parse(raw) as NudgeDoc;
    } catch {
      return createEmptyNudges(artifactId);
    }
  }

  async saveNudges(nudges: NudgeDoc): Promise<void> {
    await this.writeCanonical(this.resolveSafe(nudges.artifactId, '.nudges.json'), nudges);
  }

  async listIds(): Promise<string[]> {
    try {
      const entries = await fs.readdir(this.rootDir);
      return entries
        .filter((e) => e.endsWith('.model.json'))
        .map((e) => e.slice(0, -'.model.json'.length))
        .sort();
    } catch {
      return [];
    }
  }
}

export async function loadDocByFilePath(modelPath: string): Promise<{
  doc: AnyHahaDoc;
  layout: LayoutDoc | null;
  nudges: NudgeDoc;
  layoutPath: string;
  nudgesPath: string;
  dir: string;
  baseName: string;
}> {
  const abs = path.resolve(modelPath);
  const raw = await fs.readFile(abs, 'utf8');
  const doc = JSON.parse(raw) as AnyHahaDoc;
  const dir = path.dirname(abs);
  const baseName = path.basename(abs).replace(/\.model\.json$|\.json$/i, '');
  const layoutPath = path.join(dir, `${baseName}.layout.json`);
  const nudgesPath = path.join(dir, `${baseName}.nudges.json`);

  let layout: LayoutDoc | null = null;
  try {
    layout = JSON.parse(await fs.readFile(layoutPath, 'utf8')) as LayoutDoc;
  } catch {
    layout = null;
  }

  let nudges: NudgeDoc;
  try {
    nudges = JSON.parse(await fs.readFile(nudgesPath, 'utf8')) as NudgeDoc;
  } catch {
    nudges = createEmptyNudges(doc.envelope.id);
  }

  return { doc, layout, nudges, layoutPath, nudgesPath, dir, baseName };
}

export async function writeCanonicalJsonFile(filePath: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(path.resolve(filePath)), { recursive: true });
  await fs.writeFile(path.resolve(filePath), canonicalStringify(data, 2) + '\n', 'utf8');
}
