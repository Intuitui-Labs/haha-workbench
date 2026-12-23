import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { YamlOntologyCodec } from '../src/adapters/codecs/YamlOntologyCodec.js';
import { HttpPortalDataAdapter, StaticPortalDataAdapter } from '../src/adapters/portal/PortalDataAdapter.js';
import { scanLocalRepo } from '../src/idp/scanRepo.js';
import { MemoryWorkbenchProfileAdapter } from '../src/adapters/workbenches/ProfileAdapters.js';
import { projectCollapsedGraph, validateOntologyGraph } from '../src/cartridges/ontology-dag/index.js';
import { queryBlastRadius, rollupByDirectory } from '../src/cartridges/placid-sdlc/index.js';
import { BUILTIN_WORKBENCH_PROFILES, composeWorkbenches } from '../src/core/workbenches.js';
import { buildHahaCapabilityGraph } from '../src/core/capabilityGraph.js';
import { createDefaultRegistry } from '../src/cartridges/runtime.js';
import type { AnyHahaDoc, GraphPayload } from '../src/core/payloads.js';

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.join(THIS_DIR, 'fixtures');
const REPO_ROOT = path.resolve(THIS_DIR, '..');

describe('Plan 03: YAML ontology codec, encapsulation rollup & cycle detection', () => {
  const codec = new YamlOntologyCodec();

  it('decodes LinkML meta-kernel schema fixture', async () => {
    const raw = await fs.readFile(path.join(FIXTURES_DIR, 'meta-kernel.linkml.yaml'), 'utf8');
    const doc = codec.decode(raw, { originPath: 'meta-kernel.linkml.yaml' });
    expect(doc.payload.kind).toBe('graph');
    if (doc.payload.kind === 'graph') {
      expect(doc.payload.nodes.length).toBeGreaterThan(10);
      expect(doc.payload.nodes.some((n) => n.archetype === 'container')).toBe(true);
      expect(doc.payload.edges.some((e) => e.semantic === 'part_of' || e.semantic === 'relates')).toBe(true);
    }
  });

  it('decodes Meta-Atlas Pack YAML fixture', async () => {
    const raw = await fs.readFile(path.join(FIXTURES_DIR, 'sdlc.pack.yaml'), 'utf8');
    const doc = codec.decode(raw, { originPath: 'sdlc.pack.yaml' });
    expect(doc.payload.kind).toBe('graph');
    if (doc.payload.kind === 'graph') {
      expect(doc.payload.nodes.some((n) => n.kind === 'ontology:rung' && n.level === 0)).toBe(true);
      expect(doc.payload.edges.length).toBeGreaterThan(0);
    }
  });

  it('decodes deps LinkML schema fixture', async () => {
    const raw = await fs.readFile(path.join(FIXTURES_DIR, 'deps.linkml.yaml'), 'utf8');
    const doc = codec.decode(raw, { originPath: 'deps.linkml.yaml' });
    expect(doc.payload.kind).toBe('graph');
    if (doc.payload.kind === 'graph') {
      expect(doc.payload.nodes.length).toBeGreaterThan(3);
    }
  });

  it('collapses containers and rolls up crossing edges with counts', () => {
    const graph: GraphPayload = {
      kind: 'graph',
      nodes: [
        { id: 'box', kind: 'ontology:rung', label: 'Box', level: 0, archetype: 'container' },
        { id: 'c1', kind: 'ontology:holon', label: 'C1', parentId: 'box', level: 1 },
        { id: 'c2', kind: 'ontology:holon', label: 'C2', parentId: 'box', level: 1 },
        { id: 'ext', kind: 'ontology:holon', label: 'Ext', level: 1 },
      ],
      edges: [
        { id: 'e1', from: 'c1', to: 'ext', semantic: 'depends_on' },
        { id: 'e2', from: 'c2', to: 'ext', semantic: 'depends_on' },
        { id: 'e_int', from: 'c1', to: 'c2', semantic: 'defines' },
      ],
    };
    const collapsed = projectCollapsedGraph(graph, new Set(['box']));
    expect(collapsed.nodes.map((n) => n.id)).toEqual(['box', 'ext']);
    expect(collapsed.hiddenCounts['box']).toBe(2);
    expect(collapsed.edges.length).toBe(1);
    expect(collapsed.edges[0]?.from).toBe('box');
    expect(collapsed.edges[0]?.to).toBe('ext');
    expect(collapsed.edges[0]?.label).toContain('×2');
  });

  it('detects inheritance cycles in ontology graphs', () => {
    const cyclic: AnyHahaDoc = {
      envelope: { schemaVersion: '0.1', id: 'cyc', title: 'Cyclic', kind: 'graph', evidence: [], meta: {} },
      payload: {
        kind: 'graph',
        nodes: [
          { id: 'A', kind: 'ontology:class', label: 'A' },
          { id: 'B', kind: 'ontology:class', label: 'B' },
        ],
        edges: [
          { id: 'e1', from: 'A', to: 'B', semantic: 'inherits' },
          { id: 'e2', from: 'B', to: 'A', semantic: 'inherits' },
        ],
      },
    };
    const diags = validateOntologyGraph(cyclic);
    expect(diags.some((d) => d.code === 'ontology:inheritance_cycle')).toBe(true);
  });
});

describe('Plan 02: composable workbenches, blast radius & Portal data port', () => {
  it('composes multiple workbenches cleanly with deduplication', () => {
    const merged = composeWorkbenches(['ontology', 'math', 'placid'], BUILTIN_WORKBENCH_PROFILES);
    expect(merged.activeIds).toEqual(['ontology', 'math', 'placid']);
    expect(merged.cartridges).toContain('ontology-dag');
    expect(merged.cartridges).toContain('qca-sets');
    expect(merged.cartridges).toContain('placid-sdlc');
    expect(new Set(merged.cartridges).size).toBe(merged.cartridges.length);
    expect(merged.views).toContain('field');
    expect(merged.views).toContain('graph');
    expect(merged.views).toContain('matrix');
  });

  it('supports IWorkbenchProfilePort persistence', async () => {
    const mem = new MemoryWorkbenchProfileAdapter();
    expect((await mem.listProfiles()).length).toBe(BUILTIN_WORKBENCH_PROFILES.length);
    await mem.setActiveIds(['idp', 'placid']);
    expect(await mem.getActiveIds()).toEqual(['idp', 'placid']);
  });

  it('computes N-hop blast radius and real directory-depth rollup', () => {
    const graph: GraphPayload = {
      kind: 'graph',
      nodes: [
        { id: 'src/a/one.ts', kind: 'file', label: 'one.ts', meta: { path: 'src/a/one.ts' } },
        { id: 'src/a/two.ts', kind: 'file', label: 'two.ts', meta: { path: 'src/a/two.ts' } },
        { id: 'services/py/w.py', kind: 'file', label: 'w.py', meta: { path: 'services/py/w.py' } },
      ],
      edges: [
        { id: 'e1', from: 'src/a/one.ts', to: 'src/a/two.ts' },
        { id: 'e2', from: 'src/a/two.ts', to: 'services/py/w.py' },
      ],
    };
    const br = queryBlastRadius(graph, 'src/a/two.ts', 2);
    expect(br.upstream.map((u) => u.id)).toEqual(['src/a/one.ts']);
    expect(br.downstream.map((d) => d.id)).toEqual(['services/py/w.py']);

    const rollup = rollupByDirectory(graph, 2);
    expect(rollup).toEqual([
      { group: 'src/a', nodeCount: 2 },
      { group: 'services/py', nodeCount: 1 },
    ]);
  });

  it('IPortalDataPort degrades cleanly offline and swaps to StaticPortalDataAdapter', async () => {
    const staticPort = new StaticPortalDataAdapter({
      online: true,
      source: 'test',
      tabs: ['walkthrough'],
      stats: [{ label: 'Apps', value: 6 }],
    });
    expect((await staticPort.loadSummary()).online).toBe(true);

    const httpPort = new HttpPortalDataAdapter();
    const offline = await httpPort.loadSummary('http://127.0.0.1:59999');
    expect(offline.online).toBe(false);
    expect(offline.note).toContain('Portal unreachable');
  });

  it('scanLocalRepo scans the current repo directly with ZERO external server', async () => {
    const report = await scanLocalRepo(REPO_ROOT);
    expect(report.name).toBe('@intuitui-labs/haha-workbench');
    expect(report.hasPortalConfig).toBe(true);
    expect(report.deps.length).toBeGreaterThan(5);
    expect(report.docs.length).toBeGreaterThan(3);
    expect(report.directories.length).toBeGreaterThan(2);
    expect(report.frameworks).toContain('React');
    expect(report.git.available).toBe(true);
  });

  it('buildHahaCapabilityGraph accurately indexes live layers, workbenches, modules & capabilities with zero dangling edges', () => {
    const modules = createDefaultRegistry().list();
    const doc = buildHahaCapabilityGraph({ modules });
    expect(doc.envelope.id).toBe('haha-capability-atlas');
    const nodeIds = new Set(doc.payload.nodes.map((n) => n.id));
    for (const wb of BUILTIN_WORKBENCH_PROFILES) {
      expect(nodeIds.has(`wb:${wb.id}`)).toBe(true);
    }
    for (const mod of modules) {
      expect(nodeIds.has(`mod:${mod.id}`)).toBe(true);
    }
    expect(doc.payload.nodes.some((n) => n.level === 0)).toBe(true);
    expect(doc.payload.nodes.some((n) => n.level === 1)).toBe(true);
    expect(doc.payload.nodes.some((n) => n.level === 2)).toBe(true);
    for (const e of doc.payload.edges) {
      expect(nodeIds.has(e.from)).toBe(true);
      expect(nodeIds.has(e.to)).toBe(true);
    }
  });
});
