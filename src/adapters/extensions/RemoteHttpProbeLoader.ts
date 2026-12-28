/**
 * Generic HTTP sidecar probe loader implementing IExtensionLoaderPort.
 * Connects external services written in ANY language (Python, Go, Rust, Portal :4242, etc.)
 * into the HAHA ExtensionHost & PortRegistry, failing loudly when unreachable or non-2xx.
 */

import type { HahaExtensionManifest, HahaExtensionModule } from '../../core/extensions.js';
import type { IExtensionLoaderPort } from '../../ports/IExtensionHostPort.js';

export interface RemoteHttpEndpointHandle {
  baseUrl: string;
  healthUrl: string;
  status: number;
  checkedAt: string;
  fetchJson<T = unknown>(path: string, init?: RequestInit): Promise<T>;
}

export interface RemoteHttpProbeOptions {
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export class RemoteHttpProbeLoader implements IExtensionLoaderPort {
  readonly name = 'remote-http-probe-loader';
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options: RemoteHttpProbeOptions = {}) {
    this.timeoutMs = options.timeoutMs ?? 5_000;
    this.fetchImpl = options.fetchImpl ?? ((input, init) => fetch(input, init));
  }

  canLoad(manifest: HahaExtensionManifest): boolean {
    return manifest.origin.kind === 'remote-http';
  }

  async load(manifest: HahaExtensionManifest): Promise<HahaExtensionModule> {
    if (manifest.origin.kind !== 'remote-http') {
      throw new Error(`RemoteHttpProbeLoader cannot load origin.kind="${manifest.origin.kind}".`);
    }
    const baseUrl = manifest.origin.baseUrl.replace(/\/+$/, '');
    const healthPath = manifest.origin.healthPath ?? '/health';
    const healthUrl = `${baseUrl}${healthPath.startsWith('/') ? healthPath : `/${healthPath}`}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    let res: Response;
    try {
      res = await this.fetchImpl(healthUrl, { method: 'GET', signal: controller.signal });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Remote endpoint "${healthUrl}" unreachable: ${msg}`);
    } finally {
      clearTimeout(timer);
    }

    if (!res.ok) {
      throw new Error(`Remote endpoint "${healthUrl}" returned HTTP ${res.status}.`);
    }

    const handle: RemoteHttpEndpointHandle = {
      baseUrl,
      healthUrl,
      status: res.status,
      checkedAt: new Date().toISOString(),
      async fetchJson<T = unknown>(relPath: string, init?: RequestInit): Promise<T> {
        const url = `${baseUrl}${relPath.startsWith('/') ? relPath : `/${relPath}`}`;
        const r = await fetch(url, init);
        if (!r.ok) throw new Error(`HTTP ${r.status} from ${url}`);
        return (await r.json()) as T;
      },
    };

    const providedPorts = manifest.provides?.ports ?? [`remote:${manifest.id}`];
    return {
      id: manifest.id,
      version: manifest.version,
      ports: providedPorts.map((portId) => ({
        portId,
        adapterId: `${manifest.id}:http`,
        instance: handle,
        contractVersion: manifest.version,
        metadata: { baseUrl, healthUrl },
      })),
    };
  }
}
