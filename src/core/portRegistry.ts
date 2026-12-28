/**
 * Universal, zero-dependency Port Registry.
 * Supports all built-in HAHA ports AND any arbitrary custom/domain port ID
 * declared by external repositories or plugins.
 */

export type KnownPortId =
  | 'IAgentBridgePort'
  | 'IArchRulePort'
  | 'ICanvasViewPort'
  | 'ICodecPort'
  | 'IExtensionConfigPort'
  | 'IExtensionLoaderPort'
  | 'ILayoutPort'
  | 'INudgePinPort'
  | 'IPortalDataPort'
  | 'IRuntimePort'
  | 'ISchemaValidator'
  | 'ISidePanelPort'
  | 'ISimulationTracePort'
  | 'IStateCatalogPort'
  | 'IStoragePort'
  | 'ITokenBridgePort'
  | 'IUiCapturePort'
  | 'IUiCriticPort'
  | 'IUiPinStorePort'
  | 'IWorkbenchProfilePort';

/** Open union: known ports get autocomplete; any custom string port ID is equally valid. */
export type PortId = KnownPortId | (string & {});

export type PortConflictPolicy = 'reject' | 'replace' | 'keep_existing';

export interface PortBinding<T = unknown> {
  portId: PortId;
  adapterId: string;
  ownerId: string;
  instance: T;
  priority?: number;
  contractVersion?: string;
  metadata?: Record<string, unknown>;
}

export interface PortRegistryError {
  code: 'invalid_binding' | 'duplicate_adapter' | 'not_found';
  message: string;
  portId?: string;
  adapterId?: string;
}

export type PortRegistryResult<T = void> =
  | { ok: true; value: T }
  | { ok: false; error: PortRegistryError };

export interface PortRegistry {
  register<T = unknown>(
    binding: PortBinding<T>,
    policy?: PortConflictPolicy
  ): PortRegistryResult<PortBinding<T>>;
  unregister(portId: PortId, adapterId: string): boolean;
  unregisterByOwner(ownerId: string): number;
  resolve<T = unknown>(portId: PortId, preferredAdapterId?: string): PortBinding<T> | undefined;
  listByPort<T = unknown>(portId: PortId): PortBinding<T>[];
  listPorts(): PortId[];
  listAll(): PortBinding[];
  has(portId: PortId, adapterId?: string): boolean;
  clear(): void;
}

export function createPortRegistry(defaultPolicy: PortConflictPolicy = 'reject'): PortRegistry {
  // Map<portId, Map<adapterId, PortBinding>>
  const byPort = new Map<string, Map<string, PortBinding>>();

  const getPortMap = (portId: string): Map<string, PortBinding> => {
    let m = byPort.get(portId);
    if (!m) {
      m = new Map<string, PortBinding>();
      byPort.set(portId, m);
    }
    return m;
  };

  return {
    register<T = unknown>(
      binding: PortBinding<T>,
      policy: PortConflictPolicy = defaultPolicy
    ): PortRegistryResult<PortBinding<T>> {
      const portId = binding.portId?.trim();
      const adapterId = binding.adapterId?.trim();
      const ownerId = binding.ownerId?.trim();
      if (!portId || !adapterId || !ownerId) {
        return {
          ok: false,
          error: {
            code: 'invalid_binding',
            message: 'PortBinding requires non-empty portId, adapterId, and ownerId.',
            portId: binding.portId,
            adapterId: binding.adapterId,
          },
        };
      }
      if (binding.instance === undefined || binding.instance === null) {
        return {
          ok: false,
          error: {
            code: 'invalid_binding',
            message: `PortBinding "${portId}/${adapterId}" requires a non-null instance.`,
            portId,
            adapterId,
          },
        };
      }

      const map = getPortMap(portId);
      const existing = map.get(adapterId);
      if (existing) {
        if (policy === 'reject') {
          return {
            ok: false,
            error: {
              code: 'duplicate_adapter',
              message: `Adapter "${adapterId}" is already registered for port "${portId}" (owner: "${existing.ownerId}").`,
              portId,
              adapterId,
            },
          };
        }
        if (policy === 'keep_existing') {
          return { ok: true, value: existing as PortBinding<T> };
        }
      }

      const normalized: PortBinding<T> = {
        ...binding,
        portId,
        adapterId,
        ownerId,
        priority: typeof binding.priority === 'number' ? binding.priority : 0,
      };
      map.set(adapterId, normalized);
      return { ok: true, value: normalized };
    },

    unregister(portId: PortId, adapterId: string): boolean {
      const map = byPort.get(portId);
      if (!map) return false;
      const deleted = map.delete(adapterId);
      if (map.size === 0) byPort.delete(portId);
      return deleted;
    },

    unregisterByOwner(ownerId: string): number {
      let removed = 0;
      for (const [portId, map] of byPort.entries()) {
        for (const [adapterId, binding] of map.entries()) {
          if (binding.ownerId === ownerId) {
            map.delete(adapterId);
            removed++;
          }
        }
        if (map.size === 0) byPort.delete(portId);
      }
      return removed;
    },

    resolve<T = unknown>(portId: PortId, preferredAdapterId?: string): PortBinding<T> | undefined {
      const map = byPort.get(portId);
      if (!map || map.size === 0) return undefined;
      if (preferredAdapterId) {
        const preferred = map.get(preferredAdapterId);
        if (preferred) return preferred as PortBinding<T>;
      }
      let best: PortBinding | undefined;
      for (const binding of map.values()) {
        if (!best || (binding.priority ?? 0) > (best.priority ?? 0)) {
          best = binding;
        }
      }
      return best as PortBinding<T> | undefined;
    },

    listByPort<T = unknown>(portId: PortId): PortBinding<T>[] {
      const map = byPort.get(portId);
      if (!map) return [];
      return [...map.values()]
        .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || a.adapterId.localeCompare(b.adapterId)) as PortBinding<T>[];
    },

    listPorts(): PortId[] {
      return [...byPort.keys()].sort();
    },

    listAll(): PortBinding[] {
      const out: PortBinding[] = [];
      for (const map of byPort.values()) {
        for (const b of map.values()) out.push(b);
      }
      return out.sort(
        (a, b) => a.portId.localeCompare(b.portId) || (b.priority ?? 0) - (a.priority ?? 0) || a.adapterId.localeCompare(b.adapterId)
      );
    },

    has(portId: PortId, adapterId?: string): boolean {
      const map = byPort.get(portId);
      if (!map || map.size === 0) return false;
      return adapterId ? map.has(adapterId) : true;
    },

    clear(): void {
      byPort.clear();
    },
  };
}
