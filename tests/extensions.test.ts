import { describe, expect, it, vi } from 'vitest';
import {
  BUILTIN_EXTENSION_MANIFESTS,
  DEFAULT_ENABLED_EXTENSION_IDS,
  MemoryExtensionConfigAdapter,
  RemoteHttpProbeLoader,
  parseExtensionsConfig,
} from '../src/adapters/extensions/index.js';
import {
  createExtensionHost,
  isCoreApiCompatible,
  validateExtensionManifest,
  type HahaExtensionManifest,
} from '../src/core/extensions.js';
import { createPortRegistry } from '../src/core/portRegistry.js';
import type { AnyHahaDoc } from '../src/core/payloads.js';

function makeDoc(cartridges: string[] = []): AnyHahaDoc {
  return {
    envelope: {
      schemaVersion: '0.1',
      id: 'doc-test',
      title: 'Test Doc',
      kind: 'graph',
      cartridges,
      evidence: [],
      meta: {},
    },
    payload: { kind: 'graph', nodes: [], edges: [] },
  };
}

describe('PortRegistry (universal built-in + custom ports)', () => {
  it('registers, resolves by priority, prefers explicit adapterId, and unregisters by owner', () => {
    const reg = createPortRegistry('reject');

    expect(
      reg.register({
        portId: 'ILayoutPort',
        adapterId: 'low',
        ownerId: 'core',
        instance: { compute: () => 'low' },
        priority: 1,
      }).ok
    ).toBe(true);

    expect(
      reg.register({
        portId: 'ILayoutPort',
        adapterId: 'high',
        ownerId: 'placid',
        instance: { compute: () => 'high' },
        priority: 10,
      }).ok
    ).toBe(true);

    // Arbitrary custom port IDs work identically with zero core changes
    expect(
      reg.register({
        portId: 'custom:ontology-reasoner',
        adapterId: 'hermit-sidecar',
        ownerId: 'ext-reasoner',
        instance: { entail: () => true },
      }).ok
    ).toBe(true);

    expect(reg.resolve('ILayoutPort')?.adapterId).toBe('high');
    expect(reg.resolve('ILayoutPort', 'low')?.adapterId).toBe('low');
    expect(reg.has('custom:ontology-reasoner')).toBe(true);
    expect(reg.listPorts()).toEqual(['ILayoutPort', 'custom:ontology-reasoner']);

    // Unregistering owner removes only that owner's bindings
    expect(reg.unregisterByOwner('placid')).toBe(1);
    expect(reg.resolve('ILayoutPort')?.adapterId).toBe('low');
  });

  it('enforces conflict policies and rejects invalid bindings loudly', () => {
    const reg = createPortRegistry('reject');
    expect(reg.register({ portId: '', adapterId: 'a', ownerId: 'o', instance: {} }).ok).toBe(false);
    expect(reg.register({ portId: 'p', adapterId: 'a', ownerId: 'o', instance: null }).ok).toBe(false);

    expect(reg.register({ portId: 'p', adapterId: 'dup', ownerId: 'o1', instance: { v: 1 } }).ok).toBe(true);
    const rejected = reg.register({ portId: 'p', adapterId: 'dup', ownerId: 'o2', instance: { v: 2 } }, 'reject');
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) expect(rejected.error.code).toBe('duplicate_adapter');

    const kept = reg.register({ portId: 'p', adapterId: 'dup', ownerId: 'o2', instance: { v: 2 } }, 'keep_existing');
    expect(kept.ok).toBe(true);
    expect((reg.resolve<{ v: number }>('p')?.instance)?.v).toBe(1);

    const replaced = reg.register({ portId: 'p', adapterId: 'dup', ownerId: 'o2', instance: { v: 2 } }, 'replace');
    expect(replaced.ok).toBe(true);
    expect((reg.resolve<{ v: number }>('p')?.instance)?.v).toBe(2);
  });
});

describe('ExtensionHost — happy paths', () => {
  it('activates default tier (canvas, ontology) while keeping optional extensions (math, idp, placid) inactive until requested', async () => {
    const host = createExtensionHost({ coreApiVersion: '0.1.0' });
    host.declareMany(BUILTIN_EXTENSION_MANIFESTS);
    host.registerLoader({
      name: 'test-builtin',
      canLoad: (m) => m.origin.kind === 'builtin',
      load: async (m) => ({
        id: m.id,
        version: m.version,
        cartridges: (m.provides?.cartridges ?? []).map((cid) => ({
          id: cid,
          label: cid,
          version: '0.1.0',
          description: `cartridge ${cid}`,
        })),
      }),
    });

    await host.activateByTier('default');
    expect(host.getSnapshot().activeIds).toEqual([...DEFAULT_ENABLED_EXTENSION_IDS]);
    expect(host.getRecord('placid')?.status).toBe('declared');

    // Doc requiring placid-sdlc gets actionable fallback suggestion instead of crashing
    const doc = makeDoc(['placid-sdlc']);
    const missingBefore = host.resolveMissingForDoc(doc);
    expect(missingBefore.missingCartridgeIds).toEqual(['placid-sdlc']);
    expect(missingBefore.suggestions[0]?.extensionId).toBe('placid');

    // Enable placid on demand
    const act = await host.activate('placid');
    expect(act.ok).toBe(true);
    expect(host.getRecord('placid')?.status).toBe('active');
    expect(host.resolveMissingForDoc(doc).missingCartridgeIds).toEqual([]);

    // Disable cleans up cleanly
    const deact = await host.deactivate('placid');
    expect(deact.ok).toBe(true);
    expect(host.getRecord('placid')?.status).toBe('disabled');
    expect(host.resolveMissingForDoc(doc).missingCartridgeIds).toEqual(['placid-sdlc']);
  });

  it('supports all 7 origin kinds and calls dispose() on deactivation', async () => {
    const origins: HahaExtensionManifest['origin'][] = [
      { kind: 'builtin' },
      { kind: 'npm', package: '@intuitui-labs/placid-haha-plugin', version: '^0.1.0' },
      { kind: 'github', repo: 'Intuitui-Labs/placid', ref: 'v0.1.0' },
      { kind: 'local-path', path: '../placid' },
      { kind: 'remote-http', baseUrl: 'http://localhost:4242', healthPath: '/health' },
      { kind: 'cli-stdio', command: 'uv', args: ['run', 'sidecar.py'], protocol: 'mcp' },
      { kind: 'data-pack', formats: ['.placid.json', '.pack.yaml'] },
    ];
    for (const origin of origins) {
      const check = validateExtensionManifest({
        id: `ext-${origin.kind}`,
        name: `Test ${origin.kind}`,
        version: '0.1.0',
        tier: 'optional',
        origin,
        coreApiVersion: '^0.1.0',
      });
      expect(check.ok, `Expected origin.kind="${origin.kind}" to validate`).toBe(true);
    }

    const dispose = vi.fn();
    const host = createExtensionHost({ coreApiVersion: '0.1.0' });
    host.declare({
      id: 'ext-gh',
      name: 'GitHub Plugin',
      version: '1.0.0',
      tier: 'optional',
      origin: { kind: 'github', repo: 'Intuitui-Labs/placid' },
      coreApiVersion: '^0.1.0',
    });
    host.registerLoader({
      name: 'gh-loader',
      canLoad: (m) => m.origin.kind === 'github',
      load: async (m) => ({
        id: m.id,
        ports: [{ portId: 'custom:placid-api', adapterId: 'gh-api', instance: { ok: true } }],
        commands: { ping: () => 'pong' },
        dispose,
      }),
    });

    expect((await host.activate('ext-gh')).ok).toBe(true);
    expect(host.getCommand('ext-gh', 'ping')?.()).toBe('pong');
    expect(host.portRegistry.has('custom:placid-api')).toBe(true);

    await host.deactivate('ext-gh');
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(host.portRegistry.has('custom:placid-api')).toBe(false);
    expect(host.getCommand('ext-gh', 'ping')).toBeUndefined();
  });
});

describe('ExtensionHost — unhappy paths & fail-loudly guarantees', () => {
  it('rejects invalid manifests and malformed config JSON', () => {
    const bad = validateExtensionManifest({ id: '', tier: 'bogus', origin: { kind: 'github' } });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.issues.length).toBeGreaterThanOrEqual(3);

    expect(parseExtensionsConfig('{not-json').ok).toBe(false);
    expect(parseExtensionsConfig('[]').ok).toBe(false);
    expect(parseExtensionsConfig(JSON.stringify({ enabledIds: [123] })).ok).toBe(false);
    expect(
      parseExtensionsConfig(
        JSON.stringify({
          enabledIds: ['canvas'],
          extensions: [
            {
              id: 'placid-ext',
              name: 'Placid External',
              version: '0.1.0',
              tier: 'optional',
              origin: { kind: 'github', repo: 'Intuitui-Labs/placid' },
              coreApiVersion: '^0.1.0',
            },
          ],
        })
      ).ok
    ).toBe(true);
  });

  it('checks semver compatibility accurately and blocks incompatible extensions', async () => {
    expect(isCoreApiCompatible('^0.1.0', '0.1.5')).toBe(true);
    expect(isCoreApiCompatible('^0.1.0', '0.2.0')).toBe(false);
    expect(isCoreApiCompatible('^1.2.0', '1.9.0')).toBe(true);
    expect(isCoreApiCompatible('^1.2.0', '2.0.0')).toBe(false);
    expect(isCoreApiCompatible('~0.1.2', '0.1.9')).toBe(true);
    expect(isCoreApiCompatible('*', '9.9.9')).toBe(true);

    const host = createExtensionHost({ coreApiVersion: '0.1.0' });
    host.declare({
      id: 'future-ext',
      name: 'Future Ext',
      version: '2.0.0',
      tier: 'optional',
      origin: { kind: 'npm', package: 'future-ext' },
      coreApiVersion: '^2.0.0',
    });

    const res = await host.activate('future-ext');
    expect(res.ok).toBe(false);
    expect(res.status).toBe('incompatible');
    expect(res.error?.code).toBe('incompatible_api');
  });

  it('reports missing dependencies, missing loaders, timeouts, and loader throws without crashing host', async () => {
    const host = createExtensionHost({ coreApiVersion: '0.1.0', loadTimeoutMs: 40 });

    host.declare({
      id: 'needs-dep',
      name: 'Needs Dep',
      version: '0.1.0',
      tier: 'optional',
      origin: { kind: 'builtin' },
      coreApiVersion: '^0.1.0',
      requires: { extensions: ['missing-ext'], ports: ['custom:missing-port'] },
    });
    const depRes = await host.activate('needs-dep');
    expect(depRes.ok).toBe(false);
    expect(depRes.status).toBe('degraded');
    expect(host.getRecord('needs-dep')?.missingDependencies).toEqual(['ext:missing-ext', 'port:custom:missing-port']);

    host.declare({
      id: 'no-loader',
      name: 'No Loader',
      version: '0.1.0',
      tier: 'optional',
      origin: { kind: 'cli-stdio', command: 'missing-bin' },
      coreApiVersion: '^0.1.0',
    });
    const nlRes = await host.activate('no-loader');
    expect(nlRes.status).toBe('missing');
    expect(nlRes.error?.code).toBe('no_loader');

    host.declare({
      id: 'slow-ext',
      name: 'Slow Ext',
      version: '0.1.0',
      tier: 'optional',
      origin: { kind: 'npm', package: 'slow-ext' },
      coreApiVersion: '^0.1.0',
    });
    host.registerLoader({
      name: 'slow',
      canLoad: (m) => m.id === 'slow-ext',
      load: async () => new Promise((resolve) => setTimeout(() => resolve({ id: 'slow-ext' }), 200)),
    });
    const slowRes = await host.activate('slow-ext');
    expect(slowRes.status).toBe('failed');
    expect(slowRes.error?.code).toBe('timeout');

    let shouldFail = true;
    host.declare({
      id: 'flaky-ext',
      name: 'Flaky Ext',
      version: '0.1.0',
      tier: 'optional',
      origin: { kind: 'npm', package: 'flaky-ext' },
      coreApiVersion: '^0.1.0',
    });
    host.registerLoader({
      name: 'flaky',
      canLoad: (m) => m.id === 'flaky-ext',
      load: async () => {
        if (shouldFail) throw new Error('network down');
        return { id: 'flaky-ext' };
      },
    });
    expect((await host.activate('flaky-ext')).status).toBe('failed');
    shouldFail = false;
    expect((await host.retry('flaky-ext')).status).toBe('active');
  });

  it('atomically rolls back all bound ports when a later port conflicts during activation', async () => {
    const host = createExtensionHost({ coreApiVersion: '0.1.0', defaultConflictPolicy: 'reject' });
    host.portRegistry.register({
      portId: 'custom:shared',
      adapterId: 'taken',
      ownerId: 'existing-owner',
      instance: { existing: true },
    });

    host.declare({
      id: 'partial-fail',
      name: 'Partial Fail',
      version: '0.1.0',
      tier: 'optional',
      origin: { kind: 'builtin' },
      coreApiVersion: '^0.1.0',
    });
    host.registerLoader({
      name: 'partial',
      canLoad: (m) => m.id === 'partial-fail',
      load: async () => ({
        id: 'partial-fail',
        ports: [
          { portId: 'custom:first', adapterId: 'a1', instance: { ok: true } },
          { portId: 'custom:shared', adapterId: 'taken', instance: { conflicting: true } },
        ],
      }),
    });

    const res = await host.activate('partial-fail');
    expect(res.ok).toBe(false);
    expect(res.error?.code).toBe('port_conflict');
    // Atomic rollback: custom:first must NOT remain leaked in PortRegistry!
    expect(host.portRegistry.has('custom:first')).toBe(false);
    expect(host.portRegistry.resolve('custom:shared')?.ownerId).toBe('existing-owner');
  });

  it('handles RemoteHttpProbeLoader happy and unhappy responses + MemoryExtensionConfigAdapter', async () => {
    const okLoader = new RemoteHttpProbeLoader({
      fetchImpl: async () => new Response(JSON.stringify({ status: 'ok' }), { status: 200 }),
    });
    const badLoader = new RemoteHttpProbeLoader({
      fetchImpl: async () => new Response('down', { status: 503 }),
    });
    const manifest: HahaExtensionManifest = {
      id: 'portal-api',
      name: 'Portal API',
      version: '0.1.0',
      tier: 'optional',
      origin: { kind: 'remote-http', baseUrl: 'http://localhost:4242', healthPath: '/health' },
      coreApiVersion: '^0.1.0',
      provides: { ports: ['IPortalDataPort'] },
    };

    const okMod = await okLoader.load(manifest);
    expect(okMod.ports?.[0]?.portId).toBe('IPortalDataPort');
    await expect(badLoader.load(manifest)).rejects.toThrow('HTTP 503');

    const cfg = new MemoryExtensionConfigAdapter();
    expect(await cfg.loadEnabledIds()).toEqual(['canvas', 'ontology']);
    await cfg.saveExternalManifest(manifest);
    expect((await cfg.loadExternalManifests()).map((m) => m.id)).toEqual(['portal-api']);
    await cfg.removeExternalManifest('portal-api');
    expect(await cfg.loadExternalManifests()).toEqual([]);
  });

  it('supports haha extensions CLI commands (list, validate, add, duplicate reject, replace, check-doc, remove)', async () => {
    const fs = await import('node:fs/promises');
    const os = await import('node:os');
    const path = await import('node:path');
    const { runCli } = await import('../src/cli/index.js');

    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'haha-ext-cli-'));
    try {
      const configPath = path.join(tmpDir, 'haha.extensions.json');
      const manifestPath = path.join(tmpDir, 'placid.ext.json');
      const badManifestPath = path.join(tmpDir, 'bad.ext.json');
      const modelPath = path.join(tmpDir, 'sample.model.json');

      const placidManifest: HahaExtensionManifest = {
        id: 'placid-external',
        name: 'Placid External',
        version: '0.2.0',
        tier: 'optional',
        origin: { kind: 'github', repo: 'Intuitui-Labs/placid', ref: 'main' },
        coreApiVersion: '^0.1.0',
        provides: { cartridges: ['placid-external-cart'] },
      };

      await fs.writeFile(manifestPath, JSON.stringify(placidManifest), 'utf8');
      await fs.writeFile(badManifestPath, JSON.stringify({ id: '', tier: 'nope' }), 'utf8');
      await fs.writeFile(modelPath, JSON.stringify(makeDoc(['placid-external-cart'])), 'utf8');

      const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      try {
        expect(await runCli(['extensions', 'list', '--config', configPath])).toBe(0);
        expect(await runCli(['extensions', 'validate', manifestPath])).toBe(0);
        expect(await runCli(['extensions', 'validate', badManifestPath])).toBe(1);

        // check-doc fails loudly before external extension is added/enabled
        expect(await runCli(['extensions', 'check-doc', modelPath, '--config', configPath])).toBe(1);

        // add + duplicate reject + replace + enable
        expect(await runCli(['extensions', 'add', manifestPath, '--config', configPath])).toBe(0);
        expect(await runCli(['extensions', 'add', manifestPath, '--config', configPath])).toBe(1);
        expect(await runCli(['extensions', 'add', manifestPath, '--config', configPath, '--replace', '--enable'])).toBe(0);

        // check-doc passes once enabled
        expect(await runCli(['extensions', 'check-doc', modelPath, '--config', configPath])).toBe(0);

        // remove succeeds first time, fails loudly second time
        expect(await runCli(['extensions', 'remove', 'placid-external', '--config', configPath])).toBe(0);
        expect(await runCli(['extensions', 'remove', 'placid-external', '--config', configPath])).toBe(1);
      } finally {
        logSpy.mockRestore();
        errSpy.mockRestore();
      }
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
