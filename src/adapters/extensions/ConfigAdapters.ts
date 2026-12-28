/**
 * Persistence and JSON config parsing adapters implementing IExtensionConfigPort.
 */

import {
  validateExtensionManifest,
  type HahaExtensionManifest,
  type ManifestValidationIssue,
} from '../../core/extensions.js';
import type { IExtensionConfigPort } from '../../ports/IExtensionHostPort.js';

export interface ParsedExtensionsConfig {
  enabledIds: string[];
  extensions: HahaExtensionManifest[];
}

export type ParseExtensionsConfigResult =
  | { ok: true; config: ParsedExtensionsConfig }
  | { ok: false; issues: ManifestValidationIssue[] };

export function parseExtensionsConfig(rawJson: string): ParseExtensionsConfigResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    return {
      ok: false,
      issues: [{ field: 'json', message: err instanceof Error ? err.message : 'Invalid JSON' }],
    };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, issues: [{ field: 'root', message: 'Config must be a JSON object.' }] };
  }
  const obj = parsed as Record<string, unknown>;
  const issues: ManifestValidationIssue[] = [];

  const enabledIds: string[] = [];
  if (obj.enabledIds !== undefined) {
    if (!Array.isArray(obj.enabledIds) || !obj.enabledIds.every((x) => typeof x === 'string' && x.trim().length > 0)) {
      issues.push({ field: 'enabledIds', message: 'enabledIds must be an array of non-empty strings.' });
    } else {
      enabledIds.push(...new Set(obj.enabledIds));
    }
  }

  const extensions: HahaExtensionManifest[] = [];
  if (obj.extensions !== undefined) {
    if (!Array.isArray(obj.extensions)) {
      issues.push({ field: 'extensions', message: 'extensions must be an array of extension manifests.' });
    } else {
      obj.extensions.forEach((entry, idx) => {
        const res = validateExtensionManifest(entry);
        if (!res.ok) {
          for (const issue of res.issues) {
            issues.push({ field: `extensions[${idx}].${issue.field}`, message: issue.message });
          }
        } else {
          extensions.push(res.manifest);
        }
      });
    }
  }

  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, config: { enabledIds, extensions } };
}

export class MemoryExtensionConfigAdapter implements IExtensionConfigPort {
  readonly name = 'memory-extension-config';
  private enabledIds: string[];
  private external = new Map<string, HahaExtensionManifest>();

  constructor(defaultEnabledIds: string[] = ['canvas', 'ontology']) {
    this.enabledIds = [...new Set(defaultEnabledIds)];
  }

  async loadEnabledIds(): Promise<string[]> {
    return [...this.enabledIds];
  }

  async saveEnabledIds(ids: string[]): Promise<void> {
    this.enabledIds = [...new Set(ids)];
  }

  async loadExternalManifests(): Promise<HahaExtensionManifest[]> {
    return [...this.external.values()];
  }

  async saveExternalManifest(manifest: HahaExtensionManifest): Promise<void> {
    const check = validateExtensionManifest(manifest);
    if (!check.ok) {
      throw new Error(`Invalid manifest: ${check.issues.map((i) => `${i.field}: ${i.message}`).join('; ')}`);
    }
    this.external.set(check.manifest.id, check.manifest);
  }

  async removeExternalManifest(id: string): Promise<void> {
    this.external.delete(id);
  }
}

export class LocalStorageExtensionConfigAdapter implements IExtensionConfigPort {
  readonly name = 'localStorage-extension-config';
  private readonly prefix: string;
  private readonly defaultEnabledIds: string[];

  constructor(defaultEnabledIds: string[] = ['canvas', 'ontology'], prefix = 'haha.extensions.v1') {
    this.defaultEnabledIds = [...defaultEnabledIds];
    this.prefix = prefix;
  }

  private get store(): Storage | null {
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis ? globalThis.localStorage : null;
  }

  async loadEnabledIds(): Promise<string[]> {
    const raw = this.store?.getItem(`${this.prefix}.enabled`);
    if (!raw) return [...this.defaultEnabledIds];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.every((x) => typeof x === 'string')
        ? [...new Set(parsed)]
        : [...this.defaultEnabledIds];
    } catch {
      return [...this.defaultEnabledIds];
    }
  }

  async saveEnabledIds(ids: string[]): Promise<void> {
    this.store?.setItem(`${this.prefix}.enabled`, JSON.stringify([...new Set(ids)]));
  }

  async loadExternalManifests(): Promise<HahaExtensionManifest[]> {
    const raw = this.store?.getItem(`${this.prefix}.external`);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const valid: HahaExtensionManifest[] = [];
      for (const item of parsed) {
        const res = validateExtensionManifest(item);
        if (res.ok) valid.push(res.manifest);
      }
      return valid;
    } catch {
      return [];
    }
  }

  async saveExternalManifest(manifest: HahaExtensionManifest): Promise<void> {
    const check = validateExtensionManifest(manifest);
    if (!check.ok) {
      throw new Error(`Invalid manifest: ${check.issues.map((i) => `${i.field}: ${i.message}`).join('; ')}`);
    }
    const existing = await this.loadExternalManifests();
    const next = [...existing.filter((m) => m.id !== check.manifest.id), check.manifest];
    this.store?.setItem(`${this.prefix}.external`, JSON.stringify(next));
  }

  async removeExternalManifest(id: string): Promise<void> {
    const existing = await this.loadExternalManifests();
    const next = existing.filter((m) => m.id !== id);
    this.store?.setItem(`${this.prefix}.external`, JSON.stringify(next));
  }
}
