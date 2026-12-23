import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { stockFlowRuntime, initStockFlowState, stepStockFlow, totalSystemMass } from '../src/cartridges/stock-flow/index.js';
import { createEmptyNudges } from '../src/core/nudges.js';
import type { AnyHahaDoc, GraphPayload } from '../src/core/payloads.js';
import { extractChangeLog, filterTimelineEvents, partitionBitemporal } from '../src/core/timeline.js';
import {
  collectDeclaredTermIds,
  resolveEpistemicMark,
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
const modelingArena = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'src/web/generated/modelingSystems.json'), 'utf8')) as {
  tools: Record<string, unknown>;
};

describe('Domain-free VisualSkin, Bitemporal Timeline & Stock-Flow Runtime', () => {
  it('keeps src/core/visualSkin.ts and src/export/htmlExport.ts strictly domain-free', () => {
    const coreSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/core/visualSkin.ts'), 'utf8');
    const expSrc = fs.readFileSync(path.join(REPO_ROOT, 'src/export/htmlExport.ts'), 'utf8');
    for (const forbidden of ['waste', 'tank-cascade', 'wewa', 'Sri Lanka']) {
      expect(coreSrc.toLowerCase()).not.toContain(forbidden.toLowerCase());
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

  it('validates both external skins and rejects executable XSS markup inside svgBody', () => {
    expect(validateVisualSkin(illustratedSkin).ok).toBe(true);
    expect(validateVisualSkin(blueprintSkin).ok).toBe(true);

    const evilSkin = {
      ...blueprintSkin,
      archetypes: {
        stock: { legendLabel: { en: 'Bad' }, svgBody: '<rect onload="alert(1)"/><script>alert(1)</script>' },
      },
    };
    const res = validateVisualSkin(evilSkin);
    expect(res.ok).toBe(false);
    expect(res.errors.some((e) => /disallowed executable markup/i.test(e))).toBe(true);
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
});
