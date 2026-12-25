import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { stockFlowRuntime, initStockFlowState, stepStockFlow, totalSystemMass } from '../src/cartridges/stock-flow/index.js';
import { computeGraphGeometry, projectAtlasGraph, type AtlasGraphInput } from '../src/core/atlasGraph.js';
import { createEmptyNudges } from '../src/core/nudges.js';
import type { AnyHahaDoc, GraphPayload } from '../src/core/payloads.js';
import { buildSkinScene, cubicPointAt } from '../src/core/skinScene.js';
import { extractChangeLog, filterTimelineEvents, partitionBitemporal } from '../src/core/timeline.js';
import {
  auditHumanLabels,
  collectDeclaredTermIds,
  collectSkinHumanLabels,
  isSimulationDoc,
  resolveEpistemicMark,
  resolveMarkSpec,
  resolvePostureSpec,
  resolveText,
  validateVisualDocTerms,
  validateVisualSkin,
  type VisualSkin,
} from '../src/core/visualSkin.js';
import { exportStandaloneHtml } from '../src/export/htmlExport.js';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const DEMO_DIR = path.join(REPO_ROOT, 'examples', 'waste-design-demo');

const wasteDoc = JSON.parse(fs.readFileSync(path.join(DEMO_DIR, 'model.json'), 'utf8')) as AnyHahaDoc & { payload: GraphPayload };
const illustratedSkin = JSON.parse(fs.readFileSync(path.join(DEMO_DIR, 'skin.illustrated.json'), 'utf8')) as VisualSkin;
const blueprintSkin = JSON.parse(fs.readFileSync(path.join(DEMO_DIR, 'skin.blueprint.json'), 'utf8')) as VisualSkin;
const knowledgeCraftSkin = JSON.parse(
  fs.readFileSync(path.join(REPO_ROOT, 'examples/knowledge-craft-skin/skin.knowledge-craft.json'), 'utf8')
) as VisualSkin;
const atlasJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'src/web/generated/atlas.json'), 'utf8')) as NonNullable<AtlasGraphInput['atlas']>;
const verificationJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'src/web/generated/verificationTools.json'), 'utf8')) as NonNullable<AtlasGraphInput['verificationTools']>;
const modelingArena = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'src/web/generated/modelingSystems.json'), 'utf8')) as NonNullable<AtlasGraphInput['modelingSystems']> & {
  tools: Record<string, unknown>;
};
const sourcesJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'src/web/generated/sources.json'), 'utf8')) as NonNullable<AtlasGraphInput['sources']>;

describe('Domain-free VisualSkin, Bitemporal Timeline & Stock-Flow Runtime', () => {
  it('keeps src/core/visualSkin.ts, src/core/atlasGraph.ts, and src/export/htmlExport.ts strictly domain-free', () => {
    const coreSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/core/visualSkin.ts'), 'utf8');
    const projSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/core/atlasGraph.ts'), 'utf8');
    const expSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/export/htmlExport.ts'), 'utf8');
    for (const forbidden of ['waste', 'tank-cascade', 'wewa', 'Sri Lanka']) {
      expect(coreSrc.toLowerCase()).not.toContain(forbidden.toLowerCase());
      expect(projSrc.toLowerCase()).not.toContain(forbidden.toLowerCase());
      expect(expSrc.toLowerCase()).not.toContain(forbidden.toLowerCase());
    }
  });

  it('keeps examples/waste-design-demo purged of legacy tank-cascade / wewa terms', () => {
    const files = ['model.json', 'skin.illustrated.json', 'skin.blueprint.json'];
    for (const file of files) {
      const content = fs.readFileSync(path.join(DEMO_DIR, file), 'utf8').toLowerCase();
      for (const purged of ['tank-cascade', 'cascade', 'wewa', 'වැව', 'kattakaduwa']) {
        expect(content, `${file} contains purged term "${purged}"`).not.toContain(purged);
      }
    }
  });

  it('maps ConfidenceLevel -> EpistemicMark and honors explicit meta.epistemicMark overrides', () => {
    expect(resolveEpistemicMark({ confidence: 'observed' })).toBe('measured');
    expect(resolveEpistemicMark({ confidence: 'surveyed' })).toBe('reported');
    expect(resolveEpistemicMark({ confidence: 'estimated' })).toBe('estimated');
    expect(resolveEpistemicMark({ confidence: 'unknown' })).toBe('gap');
    expect(resolveEpistemicMark({ confidence: 'estimated', meta: { epistemicMark: 'modelled' } })).toBe('modelled');
    expect(resolveText({ en: 'Household', si: 'නිවාස' }, 'si', 'en')).toBe('නිවාස');
    expect(resolveText({ en: 'Household' }, 'si', 'en')).toBe('Household');
  });

  it('validates v0.1 and v0.2 external skins and rejects executable XSS markup in svgBody/defsSvg/marks/postures', () => {
    expect(validateVisualSkin(illustratedSkin).ok).toBe(true);
    expect(validateVisualSkin(blueprintSkin).ok).toBe(true);
    expect(validateVisualSkin(knowledgeCraftSkin).ok).toBe(true);

    const evilSkin = {
      ...blueprintSkin,
      schemaVersion: '0.2' as const,
      defsSvg: '<script>alert(1)</script>',
      marks: { bad: { legendLabel: { en: 'Bad' }, svgBody: '<rect onload="alert(1)"/>' } },
      postures: { bad: { legendLabel: { en: 'Bad' }, svgBody: '<foreignObject/>' } },
      archetypes: {
        stock: { legendLabel: { en: 'Bad' }, svgBody: '<rect onclick="alert(1)"/>' },
      },
    };
    const res = validateVisualSkin(evilSkin);
    expect(res.ok).toBe(false);
    expect(res.errors.length).toBeGreaterThanOrEqual(4);
    expect(res.errors.every((e) => /disallowed executable markup/i.test(e))).toBe(true);
  });

  it('resolves v0.2 bespoke marks and postures cleanly across two completely different domains', () => {
    expect(resolveMarkSpec(illustratedSkin, wasteDoc.payload.nodes[0]!)?.key).toBe('market');
    expect(resolveMarkSpec(illustratedSkin, wasteDoc.payload.nodes[1]!)?.key).toBe('household');
    expect(resolvePostureSpec(illustratedSkin, wasteDoc.payload.nodes[2]!)?.key).toBe('rule');

    const atlasDoc = projectAtlasGraph({ atlas: atlasJson }, 'atlas');
    const dimNode = atlasDoc.payload.nodes.find((n) => n.kind === 'dimension')!;
    const lensNode = atlasDoc.payload.nodes.find((n) => n.kind === 'lens')!;
    expect(resolveMarkSpec(knowledgeCraftSkin, dimNode)?.key).toBe('dimension');
    expect(resolveMarkSpec(knowledgeCraftSkin, lensNode)?.key).toBe('lens');
    expect(isSimulationDoc(wasteDoc)).toBe(true);
    expect(isSimulationDoc(atlasDoc)).toBe(false);
  });

  it('projects real ontology graphs and honors LayoutDoc coordinates over fallback layering', () => {
    const input: AtlasGraphInput = {
      atlas: atlasJson,
      verificationTools: verificationJson,
      modelingSystems: modelingArena,
      sources: sourcesJson,
    };
    const atlasDoc = projectAtlasGraph(input, 'atlas');
    const vtDoc = projectAtlasGraph(input, 'verification');
    const msDoc = projectAtlasGraph(input, 'modeling');
    const srcDoc = projectAtlasGraph(input, 'sources');

    expect(atlasDoc.payload.edges.length).toBe(atlasJson.edges?.length);
    expect(vtDoc.payload.edges.length).toBe(verificationJson.edges?.length);
    expect(msDoc.payload.edges.length).toBe(modelingArena.edges?.length);
    expect(srcDoc.payload.edges.length).toBe(sourcesJson.sourceEdges?.length);

    const customLayout = {
      schemaVersion: '0.1' as const,
      artifactId: atlasDoc.envelope.id,
      viewport: { x: 0, y: 0, zoom: 1 },
      updatedAt: '2026-12-24T00:00:00.000Z',
      nodes: Object.fromEntries(
        atlasDoc.payload.nodes.map((n, i) => [
          n.id,
          { x: 100 + i * 250, y: 200, w: 180, h: 100, pinned: true, pinMode: 'pos' as const },
        ])
      ),
    };
    const honored = computeGraphGeometry(atlasDoc.payload, customLayout);
    expect(honored.usedLayoutDoc).toBe(true);
    const first = atlasDoc.payload.nodes[0]!;
    const second = atlasDoc.payload.nodes[1]!;
    expect(honored.pos[second.id]!.x - honored.pos[first.id]!.x).toBe(250);

    const fallback = computeGraphGeometry(atlasDoc.payload, null, { direction: 'LR' });
    expect(fallback.usedLayoutDoc).toBe(false);
    expect(fallback.vw).toBeGreaterThan(640);

    const htmlAtlas = exportStandaloneHtml(atlasDoc, null, createEmptyNudges(atlasDoc.envelope.id), {
      skin: knowledgeCraftSkin,
    });
    expect(htmlAtlas).toContain('"hasSim":false');
    expect(htmlAtlas).toContain('kc-hatch');
    expect(htmlAtlas).toContain('Knowledge Craft Atlas');
    expect(htmlAtlas).not.toContain('fonts.googleapis.com');
  });

  it('grounds every ontologyTermId and Arena #2 modelingRef on the demo model and rejects drifted terms', () => {
    const known = collectDeclaredTermIds(wasteDoc, Object.keys(modelingArena.tools));
    const okRes = validateVisualDocTerms(wasteDoc, known, { requireAllNodesGrounded: true });
    expect(okRes.ok).toBe(true);
    expect(okRes.checkedCount).toBeGreaterThanOrEqual(20);

    const drifted = JSON.parse(JSON.stringify(wasteDoc)) as typeof wasteDoc;
    drifted.payload.nodes[0]!.meta = { ...drifted.payload.nodes[0]!.meta, ontologyTermId: 'waste:typo-term', modelingRefs: ['mod:nonexistent'] };
    const badRes = validateVisualDocTerms(drifted, known);
    expect(badRes.ok).toBe(false);
    expect(badRes.unknownTerms.map((u) => u.termId)).toEqual(['waste:typo-term', 'mod:nonexistent']);
  });

  it('separates world_changed (valid-time) from correction (recorded-time) events cleanly', () => {
    const events = extractChangeLog(wasteDoc.envelope.meta);
    const parts = partitionBitemporal(events);
    expect(parts.worldChanged.length).toBe(1);
    expect(parts.worldChanged[0]?.id).toBe('chg:puttalam-mc');
    expect(parts.corrections.length).toBe(1);
    expect(parts.corrections[0]?.id).toBe('chg:fleet-correction');

    const before2024 = filterTimelineEvents(events, { asOfValid: '2023-12-31' });
    expect(before2024.map((e) => e.id)).toEqual(['chg:puttalam-mc']);
  });

  it('steps stock-and-flow dynamics deterministically with non-negative mass conservation and gate modulation', () => {
    const init = initStockFlowState(wasteDoc, { inflowScale: 0, collectionGate: 1, treatmentGate: 1 });
    const m0 = totalSystemMass(init);
    let st = init;
    for (let i = 0; i < 16; i += 1) {
      st = stepStockFlow(st, 0.25, { inflowScale: 0, collectionGate: 1, treatmentGate: 1 });
      for (const val of Object.values(st.stocks)) expect(val).toBeGreaterThanOrEqual(0);
    }
    const m1 = totalSystemMass(st);
    expect(Math.abs(m1 - m0)).toBeLessThan(1e-6);

    const evalRes = stockFlowRuntime.evaluate(wasteDoc, { steps: 10, dt: 0.25 });
    expect(evalRes.output.snapshots.length).toBe(11);
    expect(evalRes.output.final.t).toBeCloseTo(2.5, 4);
  });

  it('swaps two completely different offline HTML skins over the exact same HahaDoc with EN/SI switch and sim controls', () => {
    const nudges = createEmptyNudges(wasteDoc.envelope.id);
    const htmlIllustrated = exportStandaloneHtml(wasteDoc, null, nudges, {
      skin: illustratedSkin,
      knownTermIds: Object.keys(modelingArena.tools),
    });
    const htmlBlueprint = exportStandaloneHtml(wasteDoc, null, nudges, {
      skin: blueprintSkin,
      knownTermIds: Object.keys(modelingArena.tools),
    });

    for (const html of [htmlIllustrated, htmlBlueprint]) {
      expect(html).not.toContain('fonts.googleapis.com');
      expect(html).toContain('id="simBar"');
      expect(html).toContain('id="scrub"');
      expect(html).toContain('id="lensSwitch"');
      expect(html).toContain('world_changed');
      expect(html).toContain('correction');
      expect(html).toContain('terms grounded');
    }
    expect(htmlIllustrated).toContain('#e8efe9');
    expect(htmlIllustrated).toContain('චිත්‍රිත පද්ධති සැලසුම');
    expect(htmlIllustrated).toContain('id="langSwitch"');
    expect(htmlIllustrated).toContain('skin-hatch');
    expect(htmlBlueprint).toContain('#f4f6fa');
    expect(htmlBlueprint).toContain('flow-lr');
    expect(htmlBlueprint).not.toContain('චිත්‍රිත පද්ධති සැලසුම');
  });

  it('embeds CVD-safe action pins, thread popover, and W3C oa:Annotation export in skinned HTML', () => {
    const html = exportStandaloneHtml(wasteDoc, null, createEmptyNudges(wasteDoc.envelope.id), {
      skin: illustratedSkin,
      knownTermIds: Object.keys(modelingArena.tools),
    });
    expect(html).toContain('id="btnCopyOa"');
    expect(html).toContain('id="threadPopover"');
    expect(html).toContain('nudgeActionMeta');
    expect(html).toContain('oa:Annotation');
    expect(html).toContain('oa:questioning');
    expect(html).toContain('pinShapeSvg');
  });

  it('keeps src/core/skinScene.ts domain-free, evaluates exact cubicPointAt(), supports strip-lr, and honors ELK edge bends', () => {
    const src = fs.readFileSync(path.join(REPO_ROOT, 'src/core/skinScene.ts'), 'utf8');
    for (const banned of ['waste', 'tank-cascade', 'wewa', 'Sri Lanka']) {
      expect(src.toLowerCase()).not.toContain(banned.toLowerCase());
    }

    const mid = cubicPointAt({ x: 0, y: 0 }, { x: 0, y: 100 }, { x: 100, y: 100 }, { x: 100, y: 0 }, 0.5);
    expect(mid.x).toBeCloseTo(50, 6);
    expect(mid.y).toBeCloseTo(75, 6);

    const stripSkin: VisualSkin = {
      ...illustratedSkin,
      id: 'strip-test',
      layoutMode: 'strip-lr',
    };
    const stripScene = buildSkinScene(wasteDoc, null, stripSkin);
    expect(stripScene.vbH).toBeLessThanOrEqual(420);

    const allNodes: Record<string, { x: number; y: number; w: number; h: number; pinned: boolean; pinMode: 'none' }> = {};
    wasteDoc.payload.nodes.forEach((n, idx) => {
      allNodes[n.id] = { x: 48 + idx * 240, y: 48, w: 180, h: 110, pinned: false, pinMode: 'none' };
    });
    const customLayout = {
      schemaVersion: '0.1' as const,
      artifactId: wasteDoc.envelope.id,
      viewport: { x: 0, y: 0, zoom: 1 },
      updatedAt: '2026-12-24T00:00:00Z',
      nodes: allNodes,
      edges: {
        [wasteDoc.payload.edges[0]!.id]: {
          sections: [
            {
              startPoint: { x: 220, y: 95 },
              bendPoints: [{ x: 270, y: 10 }],
              endPoint: { x: 320, y: 95 },
            },
          ],
        },
      },
    };
    const bentScene = buildSkinScene(wasteDoc, customLayout, illustratedSkin);
    expect(bentScene.usedEdgeBends).toBe(true);
    const firstEdge = bentScene.edges.find((e) => e.id === wasteDoc.payload.edges[0]!.id);
    expect(firstEdge?.pathD).toContain('L270.0 10.0');
  });

  it('flags leaked internal IDs, snake_case tokens, debug literals, and raw codes in human labels without false-positiving ratios or times', () => {
    const clean = auditHumanLabels([
      { path: 'caption', text: 'Grade 10 · Science — 10:30 class, ratio 1:33 across 38 students' },
      ...collectSkinHumanLabels(knowledgeCraftSkin),
    ]);
    expect(clean.ok).toBe(true);

    const leaky = auditHumanLabels([
      { path: 'a', text: 'school:demo-03 attendance' },
      { path: 'b', text: 'world_changed in May' },
      { path: 'c', text: '0.5 FTE visiting' },
      { path: 'd', text: 'value is null' },
    ]);
    expect(leaky.ok).toBe(false);
    expect(leaky.issues.map((i) => i.reason)).toEqual([
      'internal_id',
      'snake_case_token',
      'raw_metric_code',
      'debug_value',
    ]);
  });
});
