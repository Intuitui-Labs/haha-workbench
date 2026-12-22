import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createDefaultCodecs, JsonCanvasCodec, MermaidCodec, PlacidImportCodec, TableJsonCodec } from '../src/adapters/codecs/index.js';
import { applyPin, ElkLayoutAdapter, ManualPinnedLayoutAdapter } from '../src/adapters/layout/index.js';
import { InMemoryNudgePinAdapter, NullSidePanelAdapter } from '../src/adapters/portal/index.js';
import { PureSchemaAdapter, StandardSchemaAdapter } from '../src/adapters/schema/index.js';
import { FsGitStorageAdapter } from '../src/adapters/storage/FsGitStorageAdapter.js';
import { MemoryStorageAdapter } from '../src/adapters/storage/MemoryStorageAdapter.js';
import { createDefaultRegistry } from '../src/cartridges/runtime.js';
import { computeOrderParameter, kuramotoRuntime } from '../src/cartridges/oscillators/index.js';
import { qcaSetsRuntime, runCsQca } from '../src/cartridges/qca-sets/index.js';
import { diffDocs } from '../src/core/diff.js';
import { addNudge, buildNudgeBundle, createEmptyNudges, resolveNudge } from '../src/core/nudges.js';
import { applyPatchBatch } from '../src/core/patch.js';
import { recommendedViewForDoc, type AnyHahaDoc } from '../src/core/payloads.js';
import { canonicalStringify, contentHash } from '../src/core/serialize.js';
import { exportStandaloneHtml } from '../src/export/htmlExport.js';
import type { StandardSchemaV1 } from '../src/ports/ISchemaValidator.js';

const sampleGraphDoc: AnyHahaDoc = {
  envelope: {
    schemaVersion: '0.1',
    id: 'test-graph',
    title: 'Test Graph',
    kind: 'graph',
    cartridges: ['generic', 'cybernetics-frame'],
    confidence: 'observed',
    observer: { observerId: 'human:test', versionTag: 'v1', lens: 'unit', boundaryNote: 'Unit test scope' },
    time: { recordedAt: '2026-12-22T00:00:00.000Z' },
    evidence: [],
    meta: {},
  },
  payload: {
    kind: 'graph',
    nodes: [
      { id: 'grp', kind: 'generic:group', label: 'Group' },
      { id: 'a', kind: 'generic:node', label: 'A', parentId: 'grp' },
      { id: 'b', kind: 'generic:node', label: 'B', parentId: 'grp' },
      { id: 'c', kind: 'generic:node', label: 'C' },
    ],
    edges: [{ id: 'e1', from: 'a', to: 'b', label: 'flow' }],
  },
};

describe('core IR, patch undo, diff, and nudge receipts', () => {
  it('canonicalizes keys deterministically and hashes identically', () => {
    const h1 = contentHash({ b: 2, a: 1 });
    const h2 = contentHash({ a: 1, b: 2 });
    expect(h1).toBe(h2);
    expect(canonicalStringify({ b: 2, a: 1 })).toBe('{"a":1,"b":2}');
  });

  it('applies atomic patch batches, emits receipts, and undoes cleanly', () => {
    const res = applyPatchBatch(
      sampleGraphDoc,
      [
        { op: 'add_node', node: { id: 'd', kind: 'generic:node', label: 'D' } },
        { op: 'add_edge', edge: { id: 'e2', from: 'b', to: 'd', label: 'next' } },
      ],
      { author: 'agent:test', note: 'add D', now: '2026-12-22T01:00:00.000Z' }
    );
    expect(res.receipt.opCount).toBe(2);
    expect(res.receipt.beforeHash).not.toBe(res.receipt.afterHash);
    const d = diffDocs(sampleGraphDoc, res.nextDoc);
    expect(d.nodes).toEqual([{ id: 'd', status: 'added' }]);
    expect(d.edges).toEqual([{ id: 'e2', status: 'added' }]);

    const undone = applyPatchBatch(res.nextDoc, res.inverseOps, { author: 'human:undo', now: '2026-12-22T01:01:00.000Z' });
    expect(undone.nextDoc.payload.kind).toBe('graph');
    if (undone.nextDoc.payload.kind === 'graph') {
      expect(undone.nextDoc.payload.nodes.map((n) => n.id)).toEqual(['grp', 'a', 'b', 'c']);
      expect(undone.nextDoc.payload.edges.map((e) => e.id)).toEqual(['e1']);
    }
  });

  it('tracks nudges and closes loops with verifiable patch receipts', () => {
    const base = createEmptyNudges('test-graph');
    const added = addNudge(base, {
      target: { type: 'node', id: 'a' },
      action: 'comment',
      text: 'Split this node',
      author: 'human:self',
    });
    const bundle = buildNudgeBundle(added.next, ['a']);
    expect(bundle.openCount).toBe(1);
    expect(bundle.selectionRef).toBe('@a');

    const closed = resolveNudge(added.next, added.item.id, {
      patchId: 'p_abc123',
      resolvedBy: 'agent:test',
      resolvedAt: '2026-12-22T02:00:00.000Z',
    });
    expect(closed.items[0]?.status).toBe('addressed');
    expect(closed.items[0]?.receipt?.patchId).toBe('p_abc123');
    expect(buildNudgeBundle(closed).openCount).toBe(0);
  });
});

describe('hexagonal port swap proofs (≥2 real adapters per port)', () => {
  it('ISchemaValidator swaps between Pure, Zod v4, and custom zero-dep Standard Schema v1', async () => {
    const pure = new PureSchemaAdapter();
    expect((await pure.validate(sampleGraphDoc)).ok).toBe(true);
    expect((await pure.validate({ bad: true })).ok).toBe(false);

    const zodSchema = z.object({
      envelope: z.object({ id: z.string(), kind: z.enum(['graph', 'table', 'field']) }),
    });
    const zodAdapter = new StandardSchemaAdapter(zodSchema);
    expect(zodAdapter.vendor).toBe('zod');
    expect((await zodAdapter.validate(sampleGraphDoc)).ok).toBe(true);
    expect((await zodAdapter.validate({ envelope: { id: 123 } })).ok).toBe(false);

    const customStd: StandardSchemaV1<unknown, { ok: boolean }> = {
      '~standard': {
        version: 1,
        vendor: 'custom-zero-dep',
        validate: (v) =>
          v && typeof v === 'object' && 'envelope' in v
            ? { value: { ok: true } }
            : { issues: [{ path: ['envelope'], message: 'missing envelope' }] },
      },
    };
    const customAdapter = new StandardSchemaAdapter(customStd);
    expect(customAdapter.vendor).toBe('custom-zero-dep');
    expect((await customAdapter.validate(sampleGraphDoc)).ok).toBe(true);
    expect((await customAdapter.validate({})).ok).toBe(false);
  });

  it('IStoragePort swaps between MemoryStorageAdapter and FsGitStorageAdapter', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'haha-test-'));
    try {
      const adapters = [new MemoryStorageAdapter(), new FsGitStorageAdapter(tmp)];
      for (const store of adapters) {
        await store.saveDoc(sampleGraphDoc);
        const loaded = await store.loadDoc('test-graph');
        expect(loaded.envelope.title).toBe('Test Graph');
        expect(await store.listIds()).toContain('test-graph');
        const emptyNudges = await store.loadNudges('test-graph');
        expect(emptyNudges.items).toEqual([]);
      }
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });

  it('ILayoutPort preserves parent-relative pinned coordinates on BOTH Manual and ELK relayout', async () => {
    if (sampleGraphDoc.payload.kind !== 'graph') throw new Error('expected graph');
    for (const engine of [new ManualPinnedLayoutAdapter(), new ElkLayoutAdapter()]) {
      const first = await engine.computeLayout('test-graph', sampleGraphDoc.payload);
      const pinned = applyPin(first, 'a', 77, 99);
      const grown = {
        ...sampleGraphDoc.payload,
        nodes: [...sampleGraphDoc.payload.nodes, { id: 'e', kind: 'generic:node', label: 'E', parentId: 'grp' }],
      };
      const second = await engine.computeLayout('test-graph', grown, pinned);
      expect(second.nodes['a']?.pinned).toBe(true);
      expect(second.nodes['a']?.x).toBe(77);
      expect(second.nodes['a']?.y).toBe(99);
      expect(second.nodes['e']).toBeDefined();
    }
  });

  it('INudgePinPort & ISidePanelPort test adapters swap cleanly without DOM', () => {
    const pin = new InMemoryNudgePinAdapter();
    pin.mount({ apiBase: null, storagePrefix: 'haha.test' });
    expect(pin.isMounted()).toBe(true);
    pin.unmount();
    expect(pin.isMounted()).toBe(false);

    const sp = new NullSidePanelAdapter();
    sp.open({ title: 'Doc', content: 'hi' });
    expect(sp.isOpen()).toBe(true);
    sp.close();
    expect(sp.isOpen()).toBe(false);
  });
});

describe('codecs, cartridges, QCA math, Kuramoto sim, and HTML export', () => {
  it('decodes Mermaid, JSON Canvas, Table JSON, and Placid graphs (>300 routes to matrix)', () => {
    const mmd = new MermaidCodec().decode('flowchart LR\n  A["Input"] -->|check| B["Output"]');
    expect(mmd.payload.kind).toBe('graph');
    if (mmd.payload.kind === 'graph') {
      expect(mmd.payload.nodes.length).toBe(2);
      expect(mmd.payload.edges[0]?.label).toBe('check');
    }

    const canvasStr = new JsonCanvasCodec().encode(sampleGraphDoc);
    const back = new JsonCanvasCodec().decode(canvasStr);
    expect(back.payload.kind).toBe('graph');

    const tbl = new TableJsonCodec().decode('[{"id":"r1","x":1,"y":0},{"id":"r2","x":0,"y":1}]');
    expect(tbl.payload.kind).toBe('table');
    expect(recommendedViewForDoc(tbl)).toBe('matrix');

    const bigPlacid = JSON.stringify({
      targetId: 'full',
      nodes: Array.from({ length: 350 }, (_, i) => ({ id: `n${i}`, label: `N${i}`, kind: 'file' })),
      edges: [
        // Real Placid shape uses `from`/`to` for node IDs and `source` for analyzer name ("scip")!
        { from: 'n0', to: 'n1', source: 'scip', relation: 'DEFINES' },
      ],
    });
    const imported = new PlacidImportCodec().decode(bigPlacid);
    expect(recommendedViewForDoc(imported)).toBe('matrix');
    expect(imported.payload.kind).toBe('graph');
    if (imported.payload.kind === 'graph') {
      expect(imported.payload.edges.length).toBe(1);
      expect(imported.payload.edges[0]?.from).toBe('n0');
      expect(imported.payload.edges[0]?.to).toBe('n1');
    }
    expect(createDefaultCodecs().length).toBeGreaterThanOrEqual(5);
  });

  it('runs exact csQCA Quine-McCluskey minimization (any 2 of F, V, R => Y)', async () => {
    const raw = await fs.readFile(path.resolve('examples/qca-policy-cases/qca-policy-cases.model.json'), 'utf8');
    const doc = JSON.parse(raw) as AnyHahaDoc;
    if (doc.payload.kind !== 'table') throw new Error('expected table');
    const res = runCsQca(doc.payload, 0.8);
    expect(res.solutionConsistency).toBe(1);
    expect(res.solutionCoverage).toBe(1);
    expect(res.primeImplicants.sort()).toEqual(['F * R', 'F * V', 'V * R']);
    expect(qcaSetsRuntime.evaluate(doc).output.caseCount).toBe(8);
  });

  it('steps Kuramoto RK4 oscillators and increases synchronization at high K', async () => {
    const raw = await fs.readFile(path.resolve('examples/kuramoto-ring/kuramoto-ring.model.json'), 'utf8');
    const doc = JSON.parse(raw) as AnyHahaDoc;
    if (doc.payload.kind !== 'field') throw new Error('expected field');
    const r0 = computeOrderParameter(doc.payload.entities).r;
    const res = kuramotoRuntime.evaluate(doc, { steps: 120, dt: 0.05, K: 3.5 });
    expect(res.output.order.r).toBeGreaterThan(r0);
    expect(res.output.t).toBeGreaterThan(0);
  });

  it('degrades gracefully when non-generic cartridges are detached', () => {
    const registry = createDefaultRegistry();
    const diagsFull = registry.validateDoc(sampleGraphDoc, ['generic', 'cybernetics-frame']);
    const diagsDetached = registry.validateDoc(sampleGraphDoc, ['generic']);
    expect(diagsDetached.every((d) => d.cartridgeId === 'generic')).toBe(true);
    expect(diagsFull.length).toBeGreaterThanOrEqual(diagsDetached.length);
  });

  it('exports lean standalone HTML with safe script-tag escaping', () => {
    const evil: AnyHahaDoc = {
      ...sampleGraphDoc,
      envelope: { ...sampleGraphDoc.envelope, title: '</script><script>alert(1)</script>' },
    };
    const html = exportStandaloneHtml(evil, null, createEmptyNudges('test-graph'));
    expect(html).not.toContain('</script><script>alert(1)');
    expect(html.length).toBeLessThan(20_000);
  });
});
