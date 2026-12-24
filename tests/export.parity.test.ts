import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { initStockFlowState, stepStockFlow } from '../src/cartridges/stock-flow/index.js';
import {
  NUDGE_ACTION_META,
  addNudge,
  createEmptyNudges,
  resolveNudge,
  toWebAnnotationJsonLd,
  type NudgeAction,
} from '../src/core/nudges.js';
import type { AnyHahaDoc, GraphPayload } from '../src/core/payloads.js';
import { resolveEpistemicMark, type VisualSkin } from '../src/core/visualSkin.js';
import { exportStandaloneHtml } from '../src/export/htmlExport.js';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const DEMO_DIR = path.join(REPO_ROOT, 'examples', 'waste-design-demo');
const wasteDoc = JSON.parse(fs.readFileSync(path.join(DEMO_DIR, 'model.json'), 'utf8')) as AnyHahaDoc & { payload: GraphPayload };
const illustratedSkin = JSON.parse(fs.readFileSync(path.join(DEMO_DIR, 'skin.illustrated.json'), 'utf8')) as VisualSkin;

function extractInlineScript(html: string): { script: string; boot: Record<string, unknown> } {
  const dataMatch = html.match(/<script id="haha-data" type="application\/json">(.*?)<\/script>/s);
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!dataMatch || !scriptMatch) {
    throw new Error('Could not extract inline boot JSON or script from exported HTML');
  }
  return { boot: JSON.parse(dataMatch[1]!) as Record<string, unknown>, script: scriptMatch[1]! };
}

function extractFunction(script: string, name: string): string {
  const start = script.indexOf(`function ${name}(`);
  if (start === -1) throw new Error(`Inline function "${name}" not found in exported HTML`);
  let i = script.indexOf('{', start);
  let depth = 0;
  for (; i < script.length; i += 1) {
    if (script[i] === '{') depth += 1;
    else if (script[i] === '}') {
      depth -= 1;
      if (depth === 0) return script.slice(start, i + 1);
    }
  }
  throw new Error(`Unclosed inline function "${name}"`);
}

describe('Core <-> Offline HTML Export Parity (W3)', () => {
  const sampleActions: NudgeAction[] = ['comment', 'question', 'edit_proposal', 'move_nudge', 'approve', 'reject'];
  let nudges = createEmptyNudges(wasteDoc.envelope.id);
  sampleActions.forEach((action, idx) => {
    nudges = addNudge(nudges, {
      id: `ndg_parity_${idx}`,
      target: {
        type: idx % 2 === 0 ? 'node' : 'edge',
        id: idx % 2 === 0 ? 'node:gate-choice' : 'edge:gate-to-council',
        ...(idx === 2 ? { field: 'flowRate' } : {}),
      },
      action,
      text: `Parity test ${action}`,
      author: 'human:parity',
      createdAt: `2026-12-23T19:0${idx}:00Z`,
      ...(action === 'edit_proposal' ? { proposedValue: { flowRate: 0.42 } } : {}),
    }).next;
  });
  nudges = resolveNudge(nudges, 'ndg_parity_0', {
    patchId: 'patch_parity_1',
    resolvedBy: 'agent:parity',
    resolvedAt: '2026-12-23T19:10:00Z',
    note: 'Matched canonical output',
  });

  const html = exportStandaloneHtml(wasteDoc, null, nudges, { skin: illustratedSkin });
  const { script, boot } = extractInlineScript(html);

  it('keeps embedded nudgeActionMeta identical to NUDGE_ACTION_META', () => {
    expect(boot.nudgeActionMeta).toEqual(NUDGE_ACTION_META);
  });

  it('keeps inline markFor() identical to resolveEpistemicMark()', () => {
    const fnSrc = extractFunction(script, 'markFor');
    const markFor = new Function('activeLens', `${fnSrc}; return markFor;`)('urban') as (
      item: Record<string, unknown>,
      isEdge: boolean
    ) => string;

    const cases = [
      { confidence: 'observed' as const },
      { confidence: 'surveyed' as const },
      { confidence: 'estimated' as const },
      { confidence: 'unknown' as const },
      { confidence: 'estimated' as const, meta: { epistemicMark: 'modelled' } },
      { confidence: 'unknown' as const, meta: { byLens: { urban: { epistemicMark: 'reported' } } } },
    ];
    for (const c of cases) {
      const hasLensOverride = Boolean(
        (c.meta as { byLens?: { urban?: { epistemicMark?: string } } } | undefined)?.byLens?.urban?.epistemicMark
      );
      if (hasLensOverride) {
        expect(markFor(c, true)).toBe('reported');
      } else {
        expect(markFor(c, false)).toBe(resolveEpistemicMark(c));
      }
    }
  });

  it('keeps inline initSim()/stepSim() numerically identical to stockFlow cartridge across 16 steps', () => {
    const initSrc = extractFunction(script, 'initSim');
    const stepSrc = extractFunction(script, 'stepSim');

    for (const params of [
      { collectionGate: 1, treatmentGate: 0.8, inflowScale: 1 },
      { collectionGate: 1.6, treatmentGate: 0.3, inflowScale: 0 },
    ]) {
      const runners = new Function(
        'doc',
        'activeLens',
        'simParams',
        `${initSrc}\n${stepSrc}\nreturn { initSim, stepSim };`
      )(wasteDoc, 'all', params) as {
        initSim: () => { t: number; stocks: Record<string, number>; flows: Record<string, number> };
        stepSim: (prev: unknown, dt: number) => { t: number; stocks: Record<string, number>; flows: Record<string, number> };
      };

      let coreState = initStockFlowState(wasteDoc, params);
      let htmlState = runners.initSim();
      expect(htmlState.stocks).toEqual(coreState.stocks);

      for (let i = 0; i < 16; i += 1) {
        coreState = stepStockFlow(coreState, 0.25, params);
        htmlState = runners.stepSim(htmlState, 0.25);
        expect(htmlState.t).toBeCloseTo(coreState.t, 9);
        for (const [id, val] of Object.entries(coreState.stocks)) {
          expect(htmlState.stocks[id], `stock ${id} drifted at step ${i + 1}`).toBeCloseTo(val, 9);
        }
        for (const [id, val] of Object.entries(coreState.flows)) {
          expect(htmlState.flows[id], `flow ${id} drifted at step ${i + 1}`).toBeCloseTo(val, 9);
        }
      }
    }
  });

  it('keeps inline toOaJsonLd() 100% deeply equal to core toWebAnnotationJsonLd()', () => {
    const fnSrc = extractFunction(script, 'toOaJsonLd');
    const toOa = new Function(
      'doc',
      'nudges',
      'nudgeActionMeta',
      `${fnSrc}; return toOaJsonLd();`
    ) as (doc: unknown, nudges: unknown, meta: unknown) => Record<string, unknown>;

    const clientJsonLd = toOa(wasteDoc, nudges, NUDGE_ACTION_META);
    const coreJsonLd = toWebAnnotationJsonLd(nudges);
    expect(clientJsonLd).toEqual(coreJsonLd);
  });

  it('executes the entire inline script in Dressed mode without runtime errors and renders SVG stage', () => {
    const runExportSmoke = (exportedHtml: string) => {
      const { script: sc, boot: bt } = extractInlineScript(exportedHtml);
      const els: Record<string, { innerHTML: string; textContent: string; value: string; className: string; style: Record<string, string>; classList: { toggle: () => void }; querySelectorAll: () => unknown[]; addEventListener: () => void }> = {};
      const getEl = (id: string) =>
        (els[id] ??= {
          innerHTML: '',
          textContent: '',
          value: '',
          className: '',
          style: {},
          classList: { toggle: () => {} },
          querySelectorAll: () => [],
          addEventListener: () => {},
        });
      const mockDoc = { documentElement: { lang: 'en' }, getElementById: getEl };
      const wrapped = sc.replace("document.getElementById('haha-data').textContent", JSON.stringify(JSON.stringify(bt)));
      new Function('document', 'window', 'localStorage', 'navigator', 'setInterval', 'alert', 'prompt', wrapped)(
        mockDoc,
        {},
        { getItem: () => null, setItem: () => {} },
        {},
        () => 1,
        () => {},
        () => {}
      );
      return els;
    };

    const wasteEls = runExportSmoke(html);
    expect(wasteEls.stage?.innerHTML).toContain('<svg');
    expect(wasteEls.stage?.innerHTML).toContain('<defs>');
    expect(wasteEls.stage?.innerHTML).toContain('skin-hatch');
    expect(wasteEls.stage?.innerHTML).toContain('pin-g');
    expect(wasteEls.stage?.innerHTML).toContain('zoom-bar');
    // Regression guard: ensure escaped /\s+/ regex never strips lowercase 's' from node titles
    expect(wasteEls.stage?.innerHTML).toContain('1 What waste / Markets');
    expect(wasteEls.stage?.innerHTML).toContain('2 Who makes it (Homes)');
    expect(wasteEls.stage?.innerHTML).toContain('5 Compost &amp; Recovery');
    expect(wasteEls.simBar?.style.display).toBe('flex');
    expect(wasteEls.nCount?.textContent).toBe(String(nudges.items.length));
    expect(html).toContain('position:fixed;bottom:16px;right:348px');
    expect(html).toContain('function cubicPt(');
    expect(html).toContain('"initialViewBox"');
    expect(html).toContain('<div class="canvas-box" id="stage"><svg ');

    // Regression guard: strip-lr boot.geom must stay on a single row matching initialEdgePaths
    const stripHtml = exportStandaloneHtml(wasteDoc, null, nudges, {
      skin: { ...illustratedSkin, id: 'strip-parity-test', layoutMode: 'strip-lr' },
    });
    const { boot: stripBoot } = extractInlineScript(stripHtml);
    const stripYs = new Set(
      Object.values((stripBoot as { geom: { pos: Record<string, { y: number }> } }).geom.pos).map((p) => p.y)
    );
    expect(stripYs.size).toBe(1);
    expect(stripHtml).toContain("isStripLR ? 18 : 24");
  });
});
