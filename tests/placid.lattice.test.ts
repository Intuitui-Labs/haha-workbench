import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PlacidImportCodec } from '../src/adapters/codecs/PlacidImportCodec.js';
import { isGraphDoc } from '../src/core/payloads.js';
import {
  buildWorkbenchLatticeDoc,
  inferLatticeCoordinates,
  placidSdlcCartridge,
  projectLatticeSlice,
  queryLatticeImpact,
  type WorkbenchJsonInput,
} from '../src/cartridges/placid-sdlc/index.js';

describe('placid-sdlc lattice projection & dual-repo dogfooding', () => {
  it('dogfoods haha-workbench itself via src/web/generated/workbench.json', () => {
    const raw = fs.readFileSync(path.resolve('src/web/generated/workbench.json'), 'utf8');
    const workbenchJson = JSON.parse(raw) as WorkbenchJsonInput;

    const doc = buildWorkbenchLatticeDoc(workbenchJson);
    expect(isGraphDoc(doc)).toBe(true);
    if (!isGraphDoc(doc)) return;

    const fullSlice = projectLatticeSlice(doc.payload);
    expect(fullSlice.filtered).toBe(false);
    expect(fullSlice.facets.layers.arch).toBeGreaterThan(0);
    expect(fullSlice.facets.layers.code).toBeGreaterThan(0);
    expect(fullSlice.facets.layers.verify).toBeGreaterThan(0);
    expect(fullSlice.facets.tools.cue).toBeGreaterThan(0);
    expect(fullSlice.facets.tools.vitest).toBeGreaterThan(0);

    // Slice to QA/verification plane touching tests
    const qaVerifySlice = projectLatticeSlice(doc.payload, {
      roles: ['qa'],
      layers: ['verify'],
    });
    expect(qaVerifySlice.filtered).toBe(true);
    expect(qaVerifySlice.nodes.length).toBeGreaterThan(0);
    expect(qaVerifySlice.nodes.every((n) => n.kind === 'verify:test')).toBe(true);

    // Multi-axis impact on PlacidImportCodec shows affected roles, layers, tools, and boundary crossings
    const impact = queryLatticeImpact(doc.payload, 'adp:codecs/PlacidImportCodec', { maxDepth: 2 });
    expect(impact.center?.group).toBe('src/adapters');
    expect(impact.upstream.some((u) => u.id === 'verify:tests/haha.test.ts')).toBe(true);
    expect(impact.affectedRoles).toContain('qa');
    expect(impact.affectedRoles).toContain('architect');
    expect(impact.affectedLayers).toContain('verify');
    expect(impact.boundaryCrossings).toContain('verify->code');

    // Validate cartridge emits both directory rollup and lattice summary diagnostics
    const diags = placidSdlcCartridge.validate?.(doc) ?? [];
    expect(diags.some((d) => d.code === 'placid:dir_rollup')).toBe(true);
    expect(diags.some((d) => d.code === 'placid:lattice_summary')).toBe(true);
  });

  it('composes PlacidImportCodec with lattice slicing for a non-apps/packages placid graph', () => {
    const codec = new PlacidImportCodec();
    const rawPlacidGraph = JSON.stringify({
      targetId: 'placid-self',
      nodes: [
        { id: 'src/pipeline/query/rollup.ts', label: 'rollup.ts', kind: 'file', path: 'src/pipeline/query/rollup.ts' },
        { id: 'src/viewer/App.tsx', label: 'App.tsx', kind: 'file', path: 'src/viewer/App.tsx' },
        { id: 'services/engine-py/worker.py', label: 'worker.py', kind: 'file', path: 'services/engine-py/worker.py' },
        { id: 'ontology/meta-kernel.linkml.yaml', label: 'meta-kernel.linkml.yaml', kind: 'schema', path: 'ontology/meta-kernel.linkml.yaml' },
        { id: 'src/pipeline/__tests__/impact.test.ts', label: 'impact.test.ts', kind: 'file', path: 'src/pipeline/__tests__/impact.test.ts' },
      ],
      edges: [
        { id: 'e1', from: 'src/viewer/App.tsx', to: 'src/pipeline/query/rollup.ts', relation: 'IMPORTS', source: 'dependency-cruiser' },
        { id: 'e2', from: 'src/pipeline/query/rollup.ts', to: 'ontology/meta-kernel.linkml.yaml', relation: 'VALIDATES_WITH', source: 'scip' },
        { id: 'e3', from: 'src/pipeline/__tests__/impact.test.ts', to: 'src/pipeline/query/rollup.ts', relation: 'TESTS', source: 'vitest' },
      ],
    });

    expect(codec.canDecode(rawPlacidGraph)).toBe(true);
    const doc = codec.decode(rawPlacidGraph);
    expect(isGraphDoc(doc)).toBe(true);
    if (!isGraphDoc(doc)) return;

    const specCoords = inferLatticeCoordinates(
      doc.payload.nodes.find((n) => n.id === 'ontology/meta-kernel.linkml.yaml')!
    );
    expect(specCoords.layer).toBe('spec');
    expect(specCoords.group).toBe('ontology');

    const serviceSlice = projectLatticeSlice(doc.payload, { groupPrefix: 'services/engine-py' });
    expect(serviceSlice.nodes.map((n) => n.id)).toEqual(['services/engine-py/worker.py']);

    const impact = queryLatticeImpact(doc.payload, 'src/pipeline/query/rollup.ts', { maxDepth: 2 });
    expect(impact.upstream.map((u) => u.id).sort()).toEqual([
      'src/pipeline/__tests__/impact.test.ts',
      'src/viewer/App.tsx',
    ]);
    expect(impact.downstream.map((d) => d.id)).toEqual(['ontology/meta-kernel.linkml.yaml']);
    expect(impact.affectedLayers).toEqual(['arch', 'code', 'spec', 'verify']);

    // Verify all cartridge MCP tools execute cleanly against the imported doc
    const byName = new Map((placidSdlcCartridge.mcpTools ?? []).map((t) => [t.name, t]));
    expect(byName.has('placid_blast_radius')).toBe(true);
    expect(byName.has('placid_directory_rollup')).toBe(true);
    expect(byName.has('placid_lattice_slice')).toBe(true);
    expect(byName.has('placid_lattice_impact')).toBe(true);

    const mcpSlice = byName.get('placid_lattice_slice')!.execute(doc, { layers: ['spec'] }) as {
      result: { nodes: Array<{ id: string }> };
    };
    expect(mcpSlice.result.nodes.map((n) => n.id)).toEqual(['ontology/meta-kernel.linkml.yaml']);

    const mcpRollup = byName.get('placid_directory_rollup')!.execute(doc, { depth: 2 }) as {
      result: Array<{ group: string; nodeCount: number }>;
    };
    expect(mcpRollup.result.some((r) => r.group === 'services/engine-py')).toBe(true);
  });

  it('normalizes SCIP external symbols and preserves CodeGraphDocument edge signals', () => {
    const codec = new PlacidImportCodec();
    const raw = JSON.stringify({
      schema_version: '1.0.0',
      target_id: 'full',
      analyzers_used: ['scip'],
      nodes: [
        { id: 'src/pipeline/query/rollup.ts', label: 'rollup.ts', kind: 'file', path: 'src/pipeline/query/rollup.ts', source: 'scip' },
        { id: 'src/pipeline/generated/ontology.types.ts', label: 'ontology.types.ts', kind: 'file', path: 'src/pipeline/generated/ontology.types.ts', source: 'scip' },
        { id: 'sym:scip-typescript npm @types/react 19.3.0 `index.d.ts`/FC#', label: 'FC', kind: 'symbol', source: 'scip' },
      ],
      edges: [
        {
          id: 'e1',
          from: 'src/pipeline/query/rollup.ts',
          to: 'src/pipeline/generated/ontology.types.ts',
          relation: 'IMPORTS',
          layer: 'import',
          source: 'scip',
          confidence: 'exact',
          circular: true,
          rule_violation: 'no-cycles',
        },
        {
          id: 'e2',
          from: 'src/pipeline/query/rollup.ts',
          to: 'sym:scip-typescript npm @types/react 19.3.0 `index.d.ts`/FC#',
          relation: 'REFERENCES',
          layer: 'symbol',
          source: 'scip',
          confidence: 'exact',
        },
      ],
    });

    const doc = codec.decode(raw);
    expect(doc.envelope.meta?.placidTargetId).toBe('full');
    expect(doc.envelope.meta?.analyzersUsed).toEqual(['scip']);
    expect(doc.envelope.meta?.circularEdgeCount).toBe(1);
    expect(doc.envelope.meta?.violationEdgeCount).toBe(1);
    if (!isGraphDoc(doc)) return;

    const extCoords = inferLatticeCoordinates(doc.payload.nodes[2]!);
    expect(extCoords.group).toBe('external/@types/react');

    const archSlice = projectLatticeSlice(doc.payload, { layers: ['arch'] });
    expect(archSlice.nodes.map((n) => n.id)).toEqual(['src/pipeline/query/rollup.ts']);

    const specSlice = projectLatticeSlice(doc.payload, { layers: ['spec'] });
    expect(specSlice.nodes.map((n) => n.id)).toEqual(['src/pipeline/generated/ontology.types.ts']);
  });
});
