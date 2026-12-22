import type { IPortalDataPort, PortalSnapshotSummary } from '../../ports/IPortalDataPort.js';

/**
 * Fetches live metadata from Sovereign Dev Portal (`http://localhost:4242`) when running,
 * and falls back gracefully with a clear offline message when unreachable (never throws or crashes UI).
 */
export class HttpPortalDataAdapter implements IPortalDataPort {
  readonly name = 'portal-http';

  async loadSummary(apiBase = 'http://localhost:4242'): Promise<PortalSnapshotSummary> {
    const base = apiBase.replace(/\/$/, '');
    try {
      const cfgRes = await fetch(`${base}/api/portal/config`, { signal: AbortSignal.timeout(1800) });
      if (!cfgRes.ok) throw new Error(`HTTP ${cfgRes.status}`);
      const cfg = (await cfgRes.json()) as { name?: string; tabs?: string[]; apps?: unknown[] };
      const wtRes = await fetch(`${base}/api/walkthrough`, { signal: AbortSignal.timeout(1800) }).catch(() => null);
      const wt = wtRes && wtRes.ok ? ((await wtRes.json()) as { macroLayers?: Array<{ name?: string; label?: string; items?: unknown[] }> }) : null;
      const macroLayers = (wt?.macroLayers ?? []).map((l) => ({
        name: String(l.name ?? l.label ?? 'Layer'),
        count: Array.isArray(l.items) ? l.items.length : 0,
        items: Array.isArray(l.items) ? l.items.slice(0, 6).map((x) => (typeof x === 'string' ? x : String((x as Record<string, unknown>)?.name ?? ''))) : [],
      }));
      return {
        online: true,
        source: base,
        projectName: cfg.name ?? 'Portal Project',
        tabs: cfg.tabs ?? ['walkthrough', 'deps', 'drift', 'docs', 'intel'],
        stats: [
          { label: 'Configured Apps', value: Array.isArray(cfg.apps) ? cfg.apps.length : 0 },
          { label: 'Active Tabs', value: Array.isArray(cfg.tabs) ? cfg.tabs.length : 0 },
          { label: 'Macro Layers', value: macroLayers.length },
        ],
        macroLayers,
      };
    } catch (err) {
      return {
        online: false,
        source: base,
        tabs: ['walkthrough', 'deps', 'drift', 'docs', 'intel'],
        stats: [
          { label: 'Portal Status', value: 'Offline' },
          { label: 'Endpoint', value: base },
        ],
        note: `Portal unreachable (${err instanceof Error ? err.message : 'offline'}). Start a Portal-compatible server at ${base}, set VITE_PORTAL_API_BASE, import a JSON snapshot, or use the built-in /api/haha/idp scanner.`,
      };
    }
  }
}

export class StaticPortalDataAdapter implements IPortalDataPort {
  readonly name = 'portal-static';
  constructor(private readonly snapshot: PortalSnapshotSummary) {}

  async loadSummary(): Promise<PortalSnapshotSummary> {
    return this.snapshot;
  }
}
