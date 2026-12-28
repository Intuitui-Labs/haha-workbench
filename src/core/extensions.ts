/**
 * Universal, zero-dependency Extension Manifest & Lifecycle Host.
 * Enables default + optional/on-demand workbenches across ANY origin
 * (builtin, npm, GitHub repo, local path, remote HTTP sidecar, CLI/MCP stdio, or data-pack)
 * with explicit happy-path and unhappy-path handling (validation, semver compat,
 * prerequisite checks, timeouts, atomic rollback on partial activation, and clean dispose).
 */

import type { AnyHahaDoc } from './payloads.js';
import type { PortBinding, PortConflictPolicy, PortId, PortRegistry } from './portRegistry.js';
import { createPortRegistry } from './portRegistry.js';
import type { HahaCartridge } from './registry.js';
import type { WorkbenchProfile, WorkbenchViewId } from './workbenches.js';
import type { ICodecPort } from '../ports/ICodecPort.js';

export type ExtensionTier = 'core' | 'default' | 'optional';

export type ExtensionStatus =
  | 'declared'
  | 'loading'
  | 'active'
  | 'disabled'
  | 'degraded'
  | 'missing'
  | 'incompatible'
  | 'failed';

export type ExtensionOrigin =
  | { kind: 'builtin'; entryHint?: string }
  | { kind: 'npm'; package: string; version?: string }
  | { kind: 'github'; repo: string; ref?: string; entry?: string }
  | { kind: 'local-path'; path: string }
  | { kind: 'remote-http'; baseUrl: string; healthPath?: string }
  | { kind: 'cli-stdio'; command: string; args?: string[]; protocol?: 'jsonrpc' | 'mcp' | 'custom' }
  | { kind: 'data-pack'; formats: string[]; docsUrl?: string };

export const VALID_EXTENSION_TIERS = new Set<string>(['core', 'default', 'optional']);
export const VALID_ORIGIN_KINDS = new Set<string>([
  'builtin',
  'npm',
  'github',
  'local-path',
  'remote-http',
  'cli-stdio',
  'data-pack',
]);

export interface ExtensionRequirements {
  extensions?: string[];
  ports?: PortId[];
}

export interface ExtensionProvides {
  profile?: WorkbenchProfile;
  cartridges?: string[];
  codecs?: string[];
  ports?: PortId[];
  views?: WorkbenchViewId[];
  panelSlots?: string[];
  commands?: string[];
  mcpTools?: string[];
}

export interface HahaExtensionManifest {
  id: string;
  name: string;
  version: string;
  tier: ExtensionTier;
  origin: ExtensionOrigin;
  coreApiVersion: string;
  description?: string;
  requires?: ExtensionRequirements;
  provides?: ExtensionProvides;
}

export interface HahaExtensionModule {
  id: string;
  version?: string;
  cartridges?: HahaCartridge[];
  codecs?: ICodecPort[];
  ports?: Array<Omit<PortBinding, 'ownerId'> & { ownerId?: string }>;
  commands?: Record<string, (ctx?: Record<string, unknown>) => unknown>;
  dispose?: () => void | Promise<void>;
}

export interface ManifestValidationIssue {
  field: string;
  message: string;
}

export type ManifestValidationResult =
  | { ok: true; manifest: HahaExtensionManifest }
  | { ok: false; issues: ManifestValidationIssue[] };

export interface ExtensionDiagnostic {
  code:
    | 'invalid_manifest'
    | 'duplicate_extension'
    | 'unknown_extension'
    | 'incompatible_api'
    | 'missing_dependency'
    | 'no_loader'
    | 'loader_error'
    | 'timeout'
    | 'port_conflict'
    | 'rollback_performed'
    | 'dispose_error';
  message: string;
  extensionId?: string;
  details?: Record<string, unknown>;
}

export interface ExtensionRecord {
  manifest: HahaExtensionManifest;
  status: ExtensionStatus;
  loadedVersion?: string;
  lastError?: ExtensionDiagnostic;
  activatedAt?: string;
  missingDependencies?: string[];
  registeredCartridgeIds: string[];
  registeredCodecIds: string[];
  registeredPorts: Array<{ portId: PortId; adapterId: string }>;
}

export interface ExtensionHostSnapshot {
  coreApiVersion: string;
  extensions: ExtensionRecord[];
  activeIds: string[];
  portIds: PortId[];
}

export interface MissingDocRequirements {
  missingCartridgeIds: string[];
  suggestions: Array<{
    cartridgeId: string;
    extensionId?: string;
    status?: ExtensionStatus;
    origin?: ExtensionOrigin;
    message: string;
  }>;
}

export type ExtensionLoaderFn = (manifest: HahaExtensionManifest) => Promise<HahaExtensionModule>;

export interface ExtensionLoaderEntry {
  name: string;
  canLoad: (manifest: HahaExtensionManifest) => boolean;
  load: ExtensionLoaderFn;
}

export interface ExtensionOperationResult {
  ok: boolean;
  extensionId: string;
  status: ExtensionStatus;
  error?: ExtensionDiagnostic;
}

export interface ExtensionHostOptions {
  coreApiVersion?: string;
  portRegistry?: PortRegistry;
  loadTimeoutMs?: number;
  defaultConflictPolicy?: PortConflictPolicy;
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

export function validateExtensionManifest(raw: unknown): ManifestValidationResult {
  const issues: ManifestValidationIssue[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, issues: [{ field: 'root', message: 'Manifest must be a plain object.' }] };
  }
  const obj = raw as Record<string, unknown>;
  if (!isNonEmptyString(obj.id)) issues.push({ field: 'id', message: 'id must be a non-empty string.' });
  if (!isNonEmptyString(obj.name)) issues.push({ field: 'name', message: 'name must be a non-empty string.' });
  if (!isNonEmptyString(obj.version)) issues.push({ field: 'version', message: 'version must be a non-empty string.' });
  if (!isNonEmptyString(obj.coreApiVersion)) {
    issues.push({ field: 'coreApiVersion', message: 'coreApiVersion must be a non-empty string.' });
  }
  if (!isNonEmptyString(obj.tier) || !VALID_EXTENSION_TIERS.has(obj.tier)) {
    issues.push({ field: 'tier', message: 'tier must be one of "core" | "default" | "optional".' });
  }

  const origin = obj.origin;
  if (!origin || typeof origin !== 'object' || Array.isArray(origin)) {
    issues.push({ field: 'origin', message: 'origin must be an object with a valid kind.' });
  } else {
    const o = origin as Record<string, unknown>;
    if (!isNonEmptyString(o.kind) || !VALID_ORIGIN_KINDS.has(o.kind)) {
      issues.push({
        field: 'origin.kind',
        message: `origin.kind must be one of: ${[...VALID_ORIGIN_KINDS].join(', ')}.`,
      });
    } else if (o.kind === 'npm' && !isNonEmptyString(o.package)) {
      issues.push({ field: 'origin.package', message: 'npm origin requires a non-empty package name.' });
    } else if (o.kind === 'github' && !isNonEmptyString(o.repo)) {
      issues.push({ field: 'origin.repo', message: 'github origin requires a non-empty repo (owner/repo).' });
    } else if (o.kind === 'local-path' && !isNonEmptyString(o.path)) {
      issues.push({ field: 'origin.path', message: 'local-path origin requires a non-empty path.' });
    } else if (o.kind === 'remote-http' && !isNonEmptyString(o.baseUrl)) {
      issues.push({ field: 'origin.baseUrl', message: 'remote-http origin requires a non-empty baseUrl.' });
    } else if (o.kind === 'cli-stdio' && !isNonEmptyString(o.command)) {
      issues.push({ field: 'origin.command', message: 'cli-stdio origin requires a non-empty command.' });
    } else if (
      o.kind === 'data-pack' &&
      (!Array.isArray(o.formats) || o.formats.length === 0 || !o.formats.every(isNonEmptyString))
    ) {
      issues.push({ field: 'origin.formats', message: 'data-pack origin requires a non-empty formats string array.' });
    }
  }

  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, manifest: obj as unknown as HahaExtensionManifest };
}

interface ParsedSemver {
  major: number;
  minor: number;
  patch: number;
}

function parseSemver(v: string): ParsedSemver | null {
  const m = v.trim().match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!m) return null;
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) };
}

/**
 * Lightweight zero-dep semver compatibility check supporting:
 * - exact ("0.1.0")
 * - caret ("^0.1.0" — same major, and for 0.x same minor)
 * - tilde ("~0.1.0" — same major & minor)
 * - wildcard ("*" or "0.x")
 */
export function isCoreApiCompatible(requiredRange: string, hostVersion: string): boolean {
  const range = requiredRange.trim();
  if (range === '*') return true;
  const host = parseSemver(hostVersion);
  if (!host) return false;

  if (range.startsWith('^')) {
    const req = parseSemver(range.slice(1));
    if (!req) return false;
    if (req.major === 0) {
      return host.major === 0 && host.minor === req.minor && host.patch >= req.patch;
    }
    return host.major === req.major && (host.minor > req.minor || (host.minor === req.minor && host.patch >= req.patch));
  }
  if (range.startsWith('~')) {
    const req = parseSemver(range.slice(1));
    if (!req) return false;
    return host.major === req.major && host.minor === req.minor && host.patch >= req.patch;
  }
  if (range.endsWith('.x')) {
    const major = Number(range.slice(0, -2));
    return Number.isFinite(major) && host.major === major;
  }
  const req = parseSemver(range);
  if (!req) return false;
  return host.major === req.major && host.minor === req.minor && host.patch === req.patch;
}

async function runWithTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  if (timeoutMs <= 0) return promise;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`TIMEOUT:${label} exceeded ${timeoutMs}ms`)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export interface ExtensionHost {
  readonly coreApiVersion: string;
  readonly portRegistry: PortRegistry;
  declare(
    rawManifest: HahaExtensionManifest,
    policy?: PortConflictPolicy
  ): { ok: true; record: ExtensionRecord } | { ok: false; error: ExtensionDiagnostic };
  declareMany(manifests: HahaExtensionManifest[]): Array<{ ok: boolean; id: string; error?: ExtensionDiagnostic }>;
  registerLoader(loader: ExtensionLoaderEntry): void;
  activate(id: string): Promise<ExtensionOperationResult>;
  activateByTier(tier: ExtensionTier): Promise<ExtensionOperationResult[]>;
  deactivate(id: string): Promise<ExtensionOperationResult>;
  retry(id: string): Promise<ExtensionOperationResult>;
  getRecord(id: string): ExtensionRecord | undefined;
  getActiveCartridges(): HahaCartridge[];
  getActiveCodecs(): ICodecPort[];
  getActiveProfiles(): WorkbenchProfile[];
  getCommand(extensionId: string, commandId: string): ((ctx?: Record<string, unknown>) => unknown) | undefined;
  resolveMissingForDoc(doc: AnyHahaDoc): MissingDocRequirements;
  getSnapshot(): ExtensionHostSnapshot;
  getDiagnostics(): ExtensionDiagnostic[];
}

export function createExtensionHost(options: ExtensionHostOptions = {}): ExtensionHost {
  const coreApiVersion = options.coreApiVersion ?? '0.1.0';
  const portRegistry = options.portRegistry ?? createPortRegistry(options.defaultConflictPolicy ?? 'reject');
  const loadTimeoutMs = options.loadTimeoutMs ?? 15_000;
  const defaultConflictPolicy = options.defaultConflictPolicy ?? 'reject';

  const records = new Map<string, ExtensionRecord>();
  const modules = new Map<string, HahaExtensionModule>();
  const loaders: ExtensionLoaderEntry[] = [];
  const diagnostics: ExtensionDiagnostic[] = [];

  const pushDiag = (d: ExtensionDiagnostic) => {
    diagnostics.push(d);
    return d;
  };

  const rollbackActivation = (record: ExtensionRecord) => {
    portRegistry.unregisterByOwner(record.manifest.id);
    record.registeredPorts = [];
    record.registeredCartridgeIds = [];
    record.registeredCodecIds = [];
    modules.delete(record.manifest.id);
  };

  const host: ExtensionHost = {
    coreApiVersion,
    portRegistry,

    declare(rawManifest, policy = defaultConflictPolicy) {
      const check = validateExtensionManifest(rawManifest);
      if (!check.ok) {
        const error = pushDiag({
          code: 'invalid_manifest',
          message: `Invalid extension manifest: ${check.issues.map((i) => `${i.field}: ${i.message}`).join('; ')}`,
          details: { issues: check.issues },
        });
        return { ok: false, error };
      }
      const m = check.manifest;
      const existing = records.get(m.id);
      if (existing) {
        if (policy === 'reject') {
          const error = pushDiag({
            code: 'duplicate_extension',
            extensionId: m.id,
            message: `Extension "${m.id}" is already declared.`,
          });
          return { ok: false, error };
        }
        if (policy === 'keep_existing') {
          return { ok: true, record: existing };
        }
      }
      const record: ExtensionRecord = {
        manifest: m,
        status: 'declared',
        registeredCartridgeIds: [],
        registeredCodecIds: [],
        registeredPorts: [],
      };
      records.set(m.id, record);
      return { ok: true, record };
    },

    declareMany(manifests) {
      return manifests.map((m) => {
        const res = host.declare(m);
        return res.ok ? { ok: true, id: m.id } : { ok: false, id: m?.id ?? '<invalid>', error: res.error };
      });
    },

    registerLoader(loader) {
      loaders.push(loader);
    },

    async activate(id) {
      const record = records.get(id);
      if (!record) {
        const error = pushDiag({
          code: 'unknown_extension',
          extensionId: id,
          message: `Extension "${id}" is not declared.`,
        });
        return { ok: false, extensionId: id, status: 'missing', error };
      }

      if (record.status === 'active') {
        return { ok: true, extensionId: id, status: 'active' };
      }

      const { manifest } = record;
      record.lastError = undefined;
      record.missingDependencies = undefined;

      // 1. Core API compatibility check
      if (!isCoreApiCompatible(manifest.coreApiVersion, coreApiVersion)) {
        const error = pushDiag({
          code: 'incompatible_api',
          extensionId: id,
          message: `Extension "${id}" requires core API "${manifest.coreApiVersion}", host provides "${coreApiVersion}".`,
          details: { required: manifest.coreApiVersion, host: coreApiVersion },
        });
        record.status = 'incompatible';
        record.lastError = error;
        return { ok: false, extensionId: id, status: 'incompatible', error };
      }

      // 2. Prerequisite check (extensions + ports)
      const missing: string[] = [];
      for (const reqExt of manifest.requires?.extensions ?? []) {
        const dep = records.get(reqExt);
        if (!dep || dep.status !== 'active') missing.push(`ext:${reqExt}`);
      }
      for (const reqPort of manifest.requires?.ports ?? []) {
        if (!portRegistry.has(reqPort)) missing.push(`port:${reqPort}`);
      }
      if (missing.length > 0) {
        const error = pushDiag({
          code: 'missing_dependency',
          extensionId: id,
          message: `Extension "${id}" is missing required dependencies: ${missing.join(', ')}.`,
          details: { missing },
        });
        record.status = 'degraded';
        record.missingDependencies = missing;
        record.lastError = error;
        return { ok: false, extensionId: id, status: 'degraded', error };
      }

      // 3. Find compatible loader
      const loader = loaders.find((l) => l.canLoad(manifest));
      if (!loader) {
        const error = pushDiag({
          code: 'no_loader',
          extensionId: id,
          message: `No loader registered for extension "${id}" (origin.kind="${manifest.origin.kind}").`,
          details: { origin: manifest.origin },
        });
        record.status = 'missing';
        record.lastError = error;
        return { ok: false, extensionId: id, status: 'missing', error };
      }

      // 4. Load with timeout & atomic registration
      record.status = 'loading';
      let mod: HahaExtensionModule;
      try {
        mod = await runWithTimeout(loader.load(manifest), loadTimeoutMs, id);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const isTimeout = msg.startsWith('TIMEOUT:');
        const error = pushDiag({
          code: isTimeout ? 'timeout' : 'loader_error',
          extensionId: id,
          message: isTimeout ? msg.slice('TIMEOUT:'.length) : `Failed to load extension "${id}": ${msg}`,
        });
        record.status = 'failed';
        record.lastError = error;
        return { ok: false, extensionId: id, status: 'failed', error };
      }

      // 5. Bind ports atomically; rollback everything on any error
      const boundPorts: Array<{ portId: PortId; adapterId: string }> = [];
      try {
        for (const p of mod.ports ?? []) {
          const res = portRegistry.register(
            { ...p, ownerId: p.ownerId ?? id },
            defaultConflictPolicy
          );
          if (!res.ok) {
            throw new Error(`PORT_CONFLICT:${res.error.message}`);
          }
          boundPorts.push({ portId: res.value.portId, adapterId: res.value.adapterId });
        }

        // Also register provided codecs automatically into ICodecPort
        for (const codec of mod.codecs ?? []) {
          const res = portRegistry.register(
            {
              portId: 'ICodecPort',
              adapterId: `${id}:${codec.id}`,
              ownerId: id,
              instance: codec,
            },
            defaultConflictPolicy
          );
          if (!res.ok) {
            throw new Error(`PORT_CONFLICT:${res.error.message}`);
          }
          boundPorts.push({ portId: 'ICodecPort', adapterId: `${id}:${codec.id}` });
        }

        record.registeredPorts = boundPorts;
        record.registeredCartridgeIds = (mod.cartridges ?? []).map((c) => c.id);
        record.registeredCodecIds = (mod.codecs ?? []).map((c) => c.id);
        record.loadedVersion = mod.version ?? manifest.version;
        record.activatedAt = new Date().toISOString();
        record.status = 'active';
        modules.set(id, mod);
        return { ok: true, extensionId: id, status: 'active' };
      } catch (err) {
        rollbackActivation(record);
        const msg = err instanceof Error ? err.message : String(err);
        const isConflict = msg.startsWith('PORT_CONFLICT:');
        const error = pushDiag({
          code: isConflict ? 'port_conflict' : 'rollback_performed',
          extensionId: id,
          message: isConflict ? msg.slice('PORT_CONFLICT:'.length) : `Activation rolled back for "${id}": ${msg}`,
        });
        record.status = 'failed';
        record.lastError = error;
        return { ok: false, extensionId: id, status: 'failed', error };
      }
    },

    async activateByTier(tier) {
      const results: ExtensionOperationResult[] = [];
      for (const record of records.values()) {
        if (record.manifest.tier === tier) {
          results.push(await host.activate(record.manifest.id));
        }
      }
      return results;
    },

    async deactivate(id) {
      const record = records.get(id);
      if (!record) {
        const error = pushDiag({
          code: 'unknown_extension',
          extensionId: id,
          message: `Extension "${id}" is not declared.`,
        });
        return { ok: false, extensionId: id, status: 'missing', error };
      }

      const mod = modules.get(id);
      let disposeErr: ExtensionDiagnostic | undefined;
      if (mod?.dispose) {
        try {
          await mod.dispose();
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          disposeErr = pushDiag({
            code: 'dispose_error',
            extensionId: id,
            message: `Error disposing extension "${id}": ${msg}`,
          });
        }
      }
      rollbackActivation(record);
      record.status = 'disabled';
      record.lastError = disposeErr;
      return disposeErr
        ? { ok: false, extensionId: id, status: 'disabled', error: disposeErr }
        : { ok: true, extensionId: id, status: 'disabled' };
    },

    async retry(id) {
      const record = records.get(id);
      if (!record) return host.activate(id);
      if (record.status === 'failed' || record.status === 'degraded' || record.status === 'missing' || record.status === 'disabled') {
        rollbackActivation(record);
        record.status = 'declared';
      }
      return host.activate(id);
    },

    getRecord(id) {
      return records.get(id);
    },

    getActiveCartridges() {
      const out: HahaCartridge[] = [];
      for (const [id, mod] of modules.entries()) {
        if (records.get(id)?.status === 'active' && mod.cartridges) {
          out.push(...mod.cartridges);
        }
      }
      return out;
    },

    getActiveCodecs() {
      const out: ICodecPort[] = [];
      for (const [id, mod] of modules.entries()) {
        if (records.get(id)?.status === 'active' && mod.codecs) {
          out.push(...mod.codecs);
        }
      }
      return out;
    },

    getActiveProfiles() {
      const out: WorkbenchProfile[] = [];
      for (const rec of records.values()) {
        if (rec.status === 'active' && rec.manifest.provides?.profile) {
          out.push(rec.manifest.provides.profile);
        }
      }
      return out;
    },

    getCommand(extensionId, commandId) {
      const mod = modules.get(extensionId);
      if (!mod || records.get(extensionId)?.status !== 'active') return undefined;
      return mod.commands?.[commandId];
    },

    resolveMissingForDoc(doc) {
      const requested = doc.envelope.cartridges ?? [];
      const activeCartridges = new Set<string>(['generic']);
      for (const rec of records.values()) {
        if (rec.status === 'active') {
          for (const cid of rec.registeredCartridgeIds) activeCartridges.add(cid);
          for (const cid of rec.manifest.provides?.cartridges ?? []) activeCartridges.add(cid);
        }
      }

      const missingCartridgeIds = requested.filter((cid) => !activeCartridges.has(cid));
      const suggestions: MissingDocRequirements['suggestions'] = missingCartridgeIds.map((cartridgeId) => {
        const provider = [...records.values()].find((r) =>
          (r.manifest.provides?.cartridges ?? []).includes(cartridgeId)
        );
        if (!provider) {
          return {
            cartridgeId,
            message: `Cartridge "${cartridgeId}" is not provided by any declared extension. Document remains readable in generic/JSON fallback.`,
          };
        }
        return {
          cartridgeId,
          extensionId: provider.manifest.id,
          status: provider.status,
          origin: provider.manifest.origin,
          message: `Requires extension "${provider.manifest.name}" (${provider.status}). Enable or install it to unlock full capabilities.`,
        };
      });

      return { missingCartridgeIds, suggestions };
    },

    getSnapshot() {
      const list = [...records.values()].map((r) => ({
        ...r,
        registeredCartridgeIds: [...r.registeredCartridgeIds],
        registeredCodecIds: [...r.registeredCodecIds],
        registeredPorts: [...r.registeredPorts],
        missingDependencies: r.missingDependencies ? [...r.missingDependencies] : undefined,
      }));
      return {
        coreApiVersion,
        extensions: list,
        activeIds: list.filter((r) => r.status === 'active').map((r) => r.manifest.id),
        portIds: portRegistry.listPorts(),
      };
    },

    getDiagnostics() {
      return [...diagnostics];
    },
  };

  return host;
}
