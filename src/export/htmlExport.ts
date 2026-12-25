import type { LayoutDoc } from '../core/envelope.js';
import { NUDGE_ACTION_META, type NudgeDoc } from '../core/nudges.js';
import type { AnyHahaDoc, GraphPayload } from '../core/payloads.js';
import { buildSkinScene, renderSceneSvgInner } from '../core/skinScene.js';
import {
  EPISTEMIC_INK_STYLE,
  collectDeclaredTermIds,
  isSimulationDoc,
  validateVisualDocTerms,
  validateVisualSkin,
  type VisualSkin,
} from '../core/visualSkin.js';

function escapeJsonForScript(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escapeHtml(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export interface HtmlExportOptions {
  /** Optional pluggable VisualSkin (100% domain-free engine). */
  skin?: VisualSkin;
  /** Optional external ontology IDs (e.g. Arena #2 mod:*) merged with doc.envelope.meta.ontologyTerms. */
  knownTermIds?: Iterable<string>;
  /** Initial locale code when skin supports multiple locales. */
  locale?: string;
}

/**
 * Emits a lean, zero-dependency, self-contained interactive HTML snapshot.
 * Default (no `options.skin`): backwards-compatible plain card/table view.
 * With `options.skin`: renders a pluggable, domain-free visual diagram with:
 *   - Dressed (skin SVG) <-> Plain IR <-> JSON toggle
 *   - Live Language Switch (driven solely by skin.availableLocales)
 *   - Live Lens Tabs (driven solely by doc.envelope.meta.lenses)
 *   - Live Sim-Time Play / Pause / Step / Scrub animation & Gate Sliders
 *   - Ontology Term-Grounding Badge & Bitemporal Change Log
 *   - ID-anchored Nudge Bundle composer (localStorage + Copy JSON)
 */
export function exportStandaloneHtml(
  doc: AnyHahaDoc,
  layout: LayoutDoc | null,
  nudges: NudgeDoc,
  options: HtmlExportOptions = {}
): string {
  if (options.skin && doc.payload.kind === 'graph') {
    const skinCheck = validateVisualSkin(options.skin);
    if (!skinCheck.ok) {
      throw new Error(`Invalid VisualSkin "${options.skin?.id ?? 'unknown'}": ${skinCheck.errors.join(' ')}`);
    }
    return renderSkinnedStandaloneHtml(
      doc as AnyHahaDoc & { payload: GraphPayload },
      layout,
      nudges,
      options.skin,
      options
    );
  }

  const safeTitle = escapeHtml(doc.envelope.title);
  const payload = escapeJsonForScript({ doc, layout, nudges });

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${safeTitle} — HAHA Snapshot</title>
<style>
  :root{--bg:#f8f7f4;--fg:#18181b;--muted:#64748b;--card:#fff;--border:#e2e8f0;--accent:#0f766e;--warn:#b45309;}
  @media (prefers-color-scheme:dark){:root{--bg:#0f172a;--fg:#f1f5f9;--muted:#94a3b8;--card:#1e293b;--border:#334155;--accent:#2dd4bf;--warn:#fbbf24;}}
  *{box-sizing:border-box} body{margin:0;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--fg);}
  header{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid var(--border);background:var(--card);}
  header h1{margin:0;font-size:15px;font-weight:650} header .meta{font-size:12px;color:var(--muted)}
  main{display:grid;grid-template-columns:1fr 340px;min-height:calc(100vh - 54px)}
  @media(max-width:860px){main{grid-template-columns:1fr}}
  .stage{padding:16px;overflow:auto}
  aside{border-left:1px solid var(--border);background:var(--card);padding:14px;display:flex;flex-direction:column;gap:12px}
  .btn{border:1px solid var(--border);background:var(--card);color:var(--fg);padding:6px 10px;border-radius:6px;font-size:12px;cursor:pointer}
  .btn.primary{background:var(--accent);color:#fff;border-color:var(--accent)}
  .pill{display:inline-block;padding:2px 7px;border-radius:99px;font-size:11px;border:1px solid var(--border);color:var(--muted)}
  .card{border:1px solid var(--border);border-radius:8px;padding:10px;background:var(--card);margin-bottom:8px;cursor:pointer}
  .card.sel{outline:2px solid var(--accent)}
  table{width:100%;border-collapse:collapse;background:var(--card);border:1px solid var(--border);font-size:13px}
  th,td{padding:8px 10px;border-bottom:1px solid var(--border);text-align:left}
  th{background:rgba(100,116,139,.08);font-weight:600}
  textarea,select,input{width:100%;padding:7px;border:1px solid var(--border);border-radius:6px;background:var(--bg);color:var(--fg);font:inherit;font-size:13px}
  pre{font-size:11px;overflow:auto;background:var(--bg);padding:8px;border-radius:6px;border:1px solid var(--border);max-height:220px}
</style>
</head>
<body>
<header>
  <div>
    <h1>${safeTitle}</h1>
    <div class="meta" id="meta"></div>
  </div>
  <div style="display:flex;gap:6px;align-items:center">
    <button class="btn" id="btnViewMain">Visual</button>
    <button class="btn" id="btnViewJson">JSON</button>
    <button class="btn primary" id="btnCopy">Copy Nudge Bundle</button>
  </div>
</header>
<main>
  <section class="stage" id="stage"></section>
  <aside>
    <div>
      <strong style="font-size:13px">Selected Target</strong>
      <div class="meta" id="selLabel" style="margin-top:4px">Tap a node, row, or entity (or comment on whole doc)</div>
    </div>
    <div style="display:grid;gap:6px">
      <select id="action">
        <option value="comment">comment</option>
        <option value="question">question</option>
        <option value="edit_proposal">edit_proposal</option>
        <option value="move_nudge">move_nudge</option>
        <option value="approve">approve</option>
        <option value="reject">reject</option>
      </select>
      <textarea id="nudgeText" rows="3" placeholder="Leave an ID-anchored note for the agent..."></textarea>
      <button class="btn primary" id="btnAdd">Add Nudge</button>
    </div>
    <div>
      <strong style="font-size:13px">Nudges (<span id="nCount">0</span>)</strong>
      <div id="nudgeList" style="margin-top:8px"></div>
    </div>
  </aside>
</main>
<script id="haha-data" type="application/json">${payload}</script>
<script>
(function(){
  var data = JSON.parse(document.getElementById('haha-data').textContent);
  var doc = data.doc, layout = data.layout;
  var key = 'haha.snapshot.nudges.' + doc.envelope.id;
  var nudges = data.nudges || { schemaVersion: '0.1', artifactId: doc.envelope.id, items: [] };
  try {
    var saved = localStorage.getItem(key);
    if (saved) nudges = JSON.parse(saved);
  } catch (e) {}
  var selected = { type: 'doc', id: doc.envelope.id, label: doc.envelope.id };
  var view = 'main';
  function save(){ try{ localStorage.setItem(key, JSON.stringify(nudges)); }catch(e){} }
  function esc(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function selectTarget(t){
    selected = t;
    document.getElementById('selLabel').textContent = '@' + t.id + ' (' + t.type + ')';
    render();
  }
  function renderNudges(){
    document.getElementById('nCount').textContent = String(nudges.items.length);
    var list = document.getElementById('nudgeList');
    list.innerHTML = nudges.items.map(function(i){
      var status = i.status === 'addressed' ? '✓ addressed' : i.status;
      return '<div class="card"><div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted)"><span>@' + esc(i.target.id) + ' · ' + esc(i.action) + '</span><span>' + esc(status) + '</span></div><div style="font-size:13px;margin-top:4px">' + esc(i.text) + '</div></div>';
    }).join('') || '<div class="meta">No nudges yet.</div>';
  }
  function render(){
    var env = doc.envelope;
    document.getElementById('meta').textContent = env.kind + ' · ' + env.id + (env.observer ? ' · ' + env.observer.observerId + (env.observer.versionTag ? ' ' + env.observer.versionTag : '') : '');
    var stage = document.getElementById('stage');
    if (view === 'json') {
      stage.innerHTML = '<pre>' + esc(JSON.stringify(doc, null, 2)) + '</pre>';
    } else if (doc.payload.kind === 'graph') {
      var nodesHtml = doc.payload.nodes.map(function(n){
        var sel = selected.id === n.id ? ' sel' : '';
        var pin = layout && layout.nodes && layout.nodes[n.id] && layout.nodes[n.id].pinned ? ' <span class="pill">pinned</span>' : '';
        return '<div class="card' + sel + '" data-sel-type="node" data-sel-id="' + esc(n.id) + '"><strong>' + esc(n.label) + '</strong>' + pin + '<div class="meta">' + esc(n.id) + (n.subtitle ? ' · ' + esc(n.subtitle) : '') + '</div></div>';
      }).join('');
      var edgesHtml = doc.payload.edges.map(function(e){
        return '<div class="meta" style="padding:3px 0">' + esc(e.from) + ' → ' + esc(e.to) + (e.label ? ' (' + esc(e.label) + ')' : '') + '</div>';
      }).join('');
      stage.innerHTML = '<h3 style="margin:0 0 8px;font-size:13px">Nodes (' + doc.payload.nodes.length + ')</h3>' + nodesHtml + '<h3 style="margin:14px 0 6px;font-size:13px">Edges (' + doc.payload.edges.length + ')</h3>' + edgesHtml;
    } else if (doc.payload.kind === 'table') {
      var th = doc.payload.columns.map(function(c){ return '<th>' + esc(c.label) + '</th>'; }).join('');
      var tr = doc.payload.rows.map(function(r){
        var cls = selected.id === r.id ? ' style="outline:2px solid var(--accent)"' : '';
        var tds = doc.payload.columns.map(function(c){ return '<td>' + esc(r.cells[c.key]) + '</td>'; }).join('');
        return '<tr data-sel-type="row" data-sel-id="' + esc(r.id) + '"' + cls + '>' + tds + '</tr>';
      }).join('');
      stage.innerHTML = '<table><thead><tr>' + th + '</tr></thead><tbody>' + tr + '</tbody></table>';
    } else {
      var ents = doc.payload.entities.map(function(e){
        return '<div class="card" data-sel-type="entity" data-sel-id="' + esc(e.id) + '"><strong>' + esc(e.label || e.id) + '</strong> <span class="meta">phase=' + Number(e.phase||0).toFixed(3) + ' ω=' + Number(e.omega||0).toFixed(3) + '</span></div>';
      }).join('');
      stage.innerHTML = '<div class="meta" style="margin-bottom:8px">model=' + esc(doc.payload.model) + ' · t=' + doc.payload.t + ' · params=' + esc(JSON.stringify(doc.payload.params)) + '</div>' + ents;
    }
    stage.querySelectorAll('[data-sel-id]').forEach(function(el){
      el.addEventListener('click', function(){
        selectTarget({ type: el.getAttribute('data-sel-type'), id: el.getAttribute('data-sel-id') });
      });
    });
    renderNudges();
  }
  document.getElementById('btnViewMain').onclick = function(){ view='main'; render(); };
  document.getElementById('btnViewJson').onclick = function(){ view='json'; render(); };
  document.getElementById('btnAdd').onclick = function(){
    var txt = document.getElementById('nudgeText').value.trim();
    if (!txt) return;
    nudges.items.push({
      id: 'ndg_' + Date.now().toString(36),
      target: { type: selected.type, id: selected.id },
      action: document.getElementById('action').value,
      text: txt,
      author: 'human:snapshot',
      createdAt: new Date().toISOString(),
      status: 'open'
    });
    document.getElementById('nudgeText').value = '';
    save(); render();
  };
  document.getElementById('btnCopy').onclick = function(){
    var bundle = {
      artifactId: doc.envelope.id,
      selectionRef: '@' + selected.id,
      items: nudges.items.filter(function(i){ return i.status === 'open'; })
    };
    var text = JSON.stringify(bundle, null, 2);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function(){ alert('Copied Nudge Bundle (' + bundle.items.length + ' open)'); });
    } else {
      prompt('Copy Nudge Bundle:', text);
    }
  };
  render();
})();
</script>
</body>
</html>
`;
}

function renderSkinnedStandaloneHtml(
  doc: AnyHahaDoc & { payload: GraphPayload },
  layout: LayoutDoc | null,
  nudges: NudgeDoc,
  skin: VisualSkin,
  options: HtmlExportOptions
): string {
  const safeTitle = escapeHtml(doc.envelope.title);
  const initialLocale =
    options.locale && skin.availableLocales.includes(options.locale) ? options.locale : skin.defaultLocale;
  const knownTerms = collectDeclaredTermIds(doc, options.knownTermIds ?? []);
  const termCheck = validateVisualDocTerms(doc, knownTerms);
  const p = skin.palette;
  const hasSim = isSimulationDoc(doc);
  const initialScene = buildSkinScene(doc, layout, skin, {
    locale: initialLocale,
    markerPrefix: 'haha',
  });
  const ssrInnerSvg = renderSceneSvgInner(initialScene, skin, { selectedId: null });
  const scenePos: Record<string, { x: number; y: number; w: number; h: number }> = {};
  for (const sn of initialScene.nodes) {
    scenePos[sn.id] = { x: sn.x, y: sn.y, w: sn.w, h: sn.h };
  }
  const geom = {
    pos: scenePos,
    vw: initialScene.vbW,
    vh: initialScene.vbH,
    usedLayoutDoc: initialScene.usedLayoutDoc,
  };
  const initialEdgePaths: Record<string, { pathD: string; lx: number; ly: number }> = {};
  for (const se of initialScene.edges) {
    initialEdgePaths[se.id] = { pathD: se.pathD, lx: se.lx, ly: se.ly };
  }
  const payload = escapeJsonForScript({
    doc,
    layout,
    geom,
    initialViewBox: { x: initialScene.vbX, y: initialScene.vbY, w: initialScene.vbW, h: initialScene.vbH },
    initialEdgePaths,
    hasSim,
    nudges,
    skin,
    inkStyles: EPISTEMIC_INK_STYLE,
    nudgeActionMeta: NUDGE_ACTION_META,
    termCheck,
    initialLocale,
  });
  const canvasBgCss = skin.layoutHints?.paperPattern
    ? escapeHtml(skin.layoutHints.paperPattern)
    : 'color-mix(in srgb,var(--skin-paper) 78%,#ffffff)';

  return `<!doctype html>
<html lang="${escapeHtml(initialLocale)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${safeTitle} — HAHA (${escapeHtml(skin.id)})</title>
<style>
  :root{
    --skin-paper:${escapeHtml(p.paper)};
    --skin-ink:${escapeHtml(p.ink)};
    --skin-soft:${escapeHtml(p.soft)};
    --skin-rule:${escapeHtml(p.rule)};
    --skin-primary:${escapeHtml(p.primary)};
    --skin-fill:${escapeHtml(p.fill)};
    --skin-accent:${escapeHtml(p.accent)};
    --skin-highlight:${escapeHtml(p.highlight ?? p.accent)};
    --skin-font-display:${escapeHtml(skin.fontDisplay)};
    --skin-font-body:${escapeHtml(skin.fontBody)};
  }
  *{box-sizing:border-box}
  body{margin:0;background:var(--skin-paper);color:var(--skin-ink);font:15px/1.45 var(--skin-font-body)}
  header{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:12px 18px;background:var(--skin-paper);border-bottom:2px solid var(--skin-accent)}
  h1{margin:0;font:800 1.2rem/1.15 var(--skin-font-display)}
  .sub{font-size:12px;color:var(--skin-soft)}
  .controls{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
  .btn{border:1.5px solid var(--skin-rule);background:transparent;color:var(--skin-ink);padding:5px 10px;border-radius:6px;font:600 12px var(--skin-font-body);cursor:pointer}
  .btn.active,.btn.primary{background:var(--skin-ink);color:var(--skin-paper);border-color:var(--skin-ink)}
  .btn.accent{background:var(--skin-accent);color:#fff;border-color:var(--skin-accent)}
  .btn.sm{padding:2px 7px;font-size:11px}
  .seg{display:inline-flex;border:1.5px solid var(--skin-rule);border-radius:7px;overflow:hidden}
  .seg button{border:0;border-right:1px solid var(--skin-rule);background:transparent;color:var(--skin-soft);padding:5px 10px;font:600 12px var(--skin-font-body);cursor:pointer}
  .seg button:last-child{border-right:0}
  .seg button[aria-pressed="true"]{background:var(--skin-ink);color:var(--skin-paper)}
  .badge{display:inline-flex;align-items:center;gap:4px;font-size:11px;padding:2px 8px;border-radius:99px;border:1.5px solid var(--skin-primary);color:var(--skin-ink)}
  .badge.warn{border-color:#b45309;color:#92400e;background:#fef3c7}
  main{display:grid;grid-template-columns:1fr 330px;min-height:calc(100vh - 64px)}
  @media(max-width:920px){main{grid-template-columns:1fr}}
  .stage{padding:16px 18px;overflow:auto;display:flex;flex-direction:column;gap:14px}
  aside{border-left:2px solid var(--skin-rule);background:color-mix(in srgb,var(--skin-paper) 84%,#ffffff);padding:14px;display:flex;flex-direction:column;gap:12px}
  .toolbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:10px 12px;border:1.5px solid var(--skin-rule);border-radius:10px;background:color-mix(in srgb,var(--skin-fill) 20%,var(--skin-paper))}
  .sliders{display:flex;flex-wrap:wrap;gap:12px;align-items:center;font-size:12px}
  .sliders label{display:flex;flex-direction:column;gap:2px;min-width:130px;color:var(--skin-soft)}
  .canvas-box{position:relative;border:1.5px solid var(--skin-rule);border-radius:14px;background:${canvasBgCss};padding:14px;overflow:auto}
  .canvas-box svg{display:block;height:auto;min-width:340px;transform-origin:top left}
  .zoom-bar{position:sticky;left:0;display:flex;gap:4px;align-items:center;justify-content:flex-end;margin-bottom:6px;z-index:2}
  .node-g{cursor:pointer;transition:opacity .15s}
  .node-g.selected .sel-ring{opacity:1}
  .sel-ring{opacity:0;transition:opacity .15s}
  .pin-g{cursor:pointer}
  .pin-g:hover .pin-shape{stroke-width:2.5}
  .thread-popover{position:fixed;bottom:16px;right:348px;z-index:20;max-width:min(460px,calc(100vw - 380px));max-height:55vh;overflow:auto;border:2px solid var(--skin-accent);border-radius:10px;background:var(--skin-paper);padding:10px 12px;box-shadow:0 8px 24px rgba(0,0,0,.18);font-size:12.5px}
  @media(max-width:920px){.thread-popover{right:12px;left:12px;max-width:none}}
  .thread-head{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;margin-bottom:8px}
  .thread-item{border:1px solid var(--skin-rule);border-radius:8px;padding:8px 10px;margin-top:6px;background:color-mix(in srgb,var(--skin-fill) 16%,var(--skin-paper))}
  .thread-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;font-size:11px;color:var(--skin-soft)}
  .pin-glyph-chip{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border:1.5px solid var(--skin-ink);font-size:11px;font-weight:800;line-height:1;background:var(--skin-paper);color:var(--skin-ink)}
  .pin-glyph-chip.circle{border-radius:99px}
  .pin-glyph-chip.rounded{border-radius:5px}
  .pin-glyph-chip.square{border-radius:2px}
  .pin-glyph-chip.diamond{border-radius:2px;transform:rotate(45deg)}
  .pin-glyph-chip.diamond span{transform:rotate(-45deg);display:inline-block}
  .pin-glyph-chip.triangle{border-radius:2px;border-style:dashed}
  .filter-row{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}
  @keyframes flowDash{to{stroke-dashoffset:-36}}
  .flow-anim{animation:flowDash 1.8s linear infinite}
  .paused .flow-anim{animation-play-state:paused}
  .legend{display:flex;flex-wrap:wrap;gap:8px 18px;padding:10px 12px;border:1.5px solid var(--skin-rule);border-radius:10px;font-size:12px;color:var(--skin-soft)}
  .legend-item{display:flex;align-items:center;gap:7px}
  .panel{border:1.5px solid var(--skin-rule);border-radius:10px;padding:10px 12px;font-size:12.5px}
  .panel h3{margin:0 0 6px;font:700 13px var(--skin-font-display);color:var(--skin-ink)}
  .chg-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  @media(max-width:640px){.chg-grid{grid-template-columns:1fr}}
  .chg-box{border-left:4px solid var(--skin-primary);padding:4px 0 4px 10px}
  .chg-box.corr{border-left-color:var(--skin-accent)}
  .card{border:1.5px solid var(--skin-rule);border-radius:8px;padding:9px 10px;margin-bottom:8px;cursor:pointer;background:var(--skin-paper)}
  .card.sel{outline:2px solid var(--skin-accent)}
  textarea,select,input[type=text]{width:100%;padding:6px 8px;border:1.5px solid var(--skin-rule);border-radius:6px;background:var(--skin-paper);color:var(--skin-ink);font:inherit;font-size:12.5px}
  pre{font-size:11px;overflow:auto;background:color-mix(in srgb,var(--skin-ink) 6%,var(--skin-paper));padding:10px;border-radius:8px;border:1px solid var(--skin-rule);max-height:460px}
</style>
</head>
<body>
<header>
  <div>
    <h1 id="hdrTitle">${safeTitle}</h1>
    <div class="sub" id="hdrMeta"></div>
  </div>
  <div class="controls">
    <span class="badge" id="termBadge"></span>
    <div class="seg" id="viewSwitch"></div>
    <div class="seg" id="langSwitch"></div>
    <button class="btn" id="btnCopyOa">Copy oa:Annotation JSON-LD</button>
    <button class="btn accent" id="btnCopy">Copy Nudge Bundle</button>
  </div>
</header>
<main>
  <section class="stage">
    <div class="toolbar" id="lensRow" style="display:none">
      <div class="seg" id="lensSwitch"></div>
      <div class="sub" id="lensNote"></div>
    </div>
    <div class="toolbar" id="simBar">
      <div class="controls">
        <button class="btn primary" id="btnPlay"></button>
        <button class="btn" id="btnStep"></button>
        <button class="btn" id="btnReset"></button>
        <span class="badge" id="clockBadge">t = 0.0</span>
        <input type="range" id="scrub" min="0" max="40" value="0" style="width:120px" aria-label="Simulation timeline scrubber" />
      </div>
      <div class="sliders" id="sliders"></div>
    </div>
    <div class="thread-popover" id="threadPopover" style="display:none"></div>
    <div class="canvas-box" id="stage"><svg viewBox="${initialScene.vbX} ${initialScene.vbY} ${initialScene.vbW} ${initialScene.vbH}" style="width:100%" role="img" aria-label="${safeTitle}">${ssrInnerSvg}</svg></div>
    <div class="legend" id="legend"></div>
    <div class="panel" id="timelinePanel" style="display:none"></div>
    <div class="panel" id="limitsPanel"></div>
  </section>
  <aside>
    <div>
      <strong style="font-size:13px">Selected Target</strong>
      <div class="sub" id="selLabel" style="margin-top:4px"></div>
    </div>
    <div style="display:grid;gap:6px">
      <select id="action">
        <option value="comment">comment</option>
        <option value="question">question</option>
        <option value="edit_proposal">edit_proposal</option>
        <option value="move_nudge">move_nudge</option>
        <option value="approve">approve</option>
        <option value="reject">reject</option>
      </select>
      <textarea id="nudgeText" rows="3" placeholder="Leave an ID-anchored note for the agent..."></textarea>
      <button class="btn primary" id="btnAdd">Add Nudge</button>
    </div>
    <div>
      <strong style="font-size:13px">Nudges (<span id="nCount">0</span>)</strong>
      <div id="nudgeList" style="margin-top:8px"></div>
    </div>
  </aside>
</main>
<script id="haha-data" type="application/json">${payload}</script>
<script>
(function(){
  var boot = JSON.parse(document.getElementById('haha-data').textContent);
  var doc = boot.doc, skin = boot.skin, inkStyles = boot.inkStyles, termCheck = boot.termCheck;
  var nudgeActionMeta = boot.nudgeActionMeta || {};
  var locale = boot.initialLocale || skin.defaultLocale || 'en';
  var view = 'dressed';
  var lenses = Array.isArray(doc.envelope.meta && doc.envelope.meta.lenses) ? doc.envelope.meta.lenses : [];
  var activeLens = (doc.envelope.observer && doc.envelope.observer.lens) || (lenses[0] && lenses[0].id) || 'all';
  var selected = { type: 'doc', id: doc.envelope.id };
  var popoverOpen = false;
  var threadFilter = 'all';
  var storageKey = 'haha.snapshot.nudges.' + doc.envelope.id;
  var nudges = boot.nudges || { schemaVersion: '0.1', artifactId: doc.envelope.id, items: [] };
  try { var saved = localStorage.getItem(storageKey); if (saved) nudges = JSON.parse(saved); } catch (e) {}

  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function tLoc(val){
    if (val == null) return '';
    if (typeof val === 'string') return val;
    return val[locale] || val[skin.defaultLocale] || val.en || Object.values(val)[0] || '';
  }
  function ui(key, fallback){ return (skin.uiStrings && skin.uiStrings[key] && tLoc(skin.uiStrings[key])) || fallback; }
  function nodeLabel(n){ return (n.meta && n.meta.i18n && tLoc(n.meta.i18n.label)) || n.label; }
  function nodeSub(n){ return (n.meta && n.meta.i18n && tLoc(n.meta.i18n.subtitle)) || n.subtitle || ''; }
  function edgeLabel(e){
    var byL = e.meta && e.meta.byLens && e.meta.byLens[activeLens];
    if (byL && byL.display) return byL.display;
    return (e.meta && e.meta.i18n && tLoc(e.meta.i18n.label)) || e.label || '';
  }
  function markFor(item, isEdge){
    if (isEdge && item.meta && item.meta.byLens && item.meta.byLens[activeLens] && item.meta.byLens[activeLens].epistemicMark) {
      return item.meta.byLens[activeLens].epistemicMark;
    }
    if (item.meta && item.meta.epistemicMark) return item.meta.epistemicMark;
    var c = item.confidence;
    if (c === 'observed') return 'measured';
    if (c === 'surveyed') return 'reported';
    if (c === 'estimated') return 'estimated';
    return 'gap';
  }

  // Minimal deterministic stock-and-flow simulator matching src/cartridges/stock-flow/index.ts
  var simControls = Array.isArray(doc.envelope.meta && doc.envelope.meta.simControls) ? doc.envelope.meta.simControls : [];
  var simParams = {};
  simControls.forEach(function(c){ simParams[c.param] = Number(c.defaultValue != null ? c.defaultValue : 1); });

  function initSim(){
    var stocks = {}, caps = {}, inflows = {}, delays = {};
    doc.payload.nodes.forEach(function(n){
      stocks[n.id] = (n.meta && typeof n.meta.initialStock === 'number') ? n.meta.initialStock : 0;
      caps[n.id] = (n.meta && typeof n.meta.capacity === 'number' && n.meta.capacity > 0) ? n.meta.capacity : 100;
      if (n.meta && typeof n.meta.inflowRate === 'number' && n.meta.inflowRate > 0) inflows[n.id] = n.meta.inflowRate;
    });
    doc.payload.edges.forEach(function(e){
      var d = e.meta && typeof e.meta.delaySteps === 'number' ? Math.floor(e.meta.delaySteps) : 0;
      if (d > 0) { delays[e.id] = []; for (var i=0;i<d;i++) delays[e.id].push(0); }
    });
    return { t: 0, stocks: stocks, caps: caps, inflows: inflows, delays: delays, flows: {} };
  }
  function stepSim(prev, dt){
    var stocks = Object.assign({}, prev.stocks), delays = {}, flows = {};
    Object.keys(prev.delays).forEach(function(k){ delays[k] = prev.delays[k].slice(); });
    Object.keys(prev.inflows).forEach(function(id){
      var sc = typeof simParams.inflowScale === 'number' ? simParams.inflowScale : 1;
      stocks[id] = (stocks[id] || 0) + prev.inflows[id] * sc * dt;
    });
    var des = {}, tot = {};
    doc.payload.edges.forEach(function(e){
      if (e.meta && e.meta.isSignal) { flows[e.id] = 0; return; }
      var byL = e.meta && e.meta.byLens && e.meta.byLens[activeLens];
      var rate = (byL && typeof byL.flowRate === 'number') ? byL.flowRate : ((e.meta && typeof e.meta.flowRate === 'number') ? e.meta.flowRate : 0.12);
      var gp = e.meta && e.meta.gateParam;
      var gm = gp && typeof simParams[gp] === 'number' ? simParams[gp] : 1;
      var d = Math.max(0, (stocks[e.from] || 0) * rate * gm * dt);
      des[e.id] = d; tot[e.from] = (tot[e.from] || 0) + d;
    });
    var delta = {};
    doc.payload.edges.forEach(function(e){
      if (e.meta && e.meta.isSignal) return;
      var avail = Math.max(0, stocks[e.from] || 0);
      var s = (tot[e.from] > avail && tot[e.from] > 0) ? (avail / tot[e.from]) : 1;
      var leaving = (des[e.id] || 0) * s;
      delta[e.from] = (delta[e.from] || 0) - leaving;
      var arr = leaving;
      if (delays[e.id] && delays[e.id].length > 0) { delays[e.id].push(leaving); arr = delays[e.id].shift() || 0; }
      if (Object.prototype.hasOwnProperty.call(stocks, e.to)) delta[e.to] = (delta[e.to] || 0) + arr;
      flows[e.id] = dt > 0 ? arr / dt : 0;
    });
    Object.keys(delta).forEach(function(id){ stocks[id] = Math.max(0, Math.min(prev.caps[id] * 1.15, (stocks[id] || 0) + delta[id])); });
    return { t: Number((prev.t + dt).toFixed(2)), stocks: stocks, caps: prev.caps, inflows: prev.inflows, delays: delays, flows: flows };
  }

  var hasSim = !!boot.hasSim;
  var history = [initSim()];
  var cursor = 0;
  var playing = hasSim;
  function buildAhead(target){
    while (history.length <= target) {
      history.push(stepSim(history[history.length - 1], 0.25));
    }
  }
  buildAhead(40);
  var simTimer = hasSim ? setInterval(function(){
    if (!playing) return;
    if (cursor < 40) cursor += 1; else cursor = 0;
    renderStageOnly();
  }, 650) : null;

  function save(){ try { localStorage.setItem(storageKey, JSON.stringify(nudges)); } catch (e) {} }

  function nodePositions(){
    if (boot.geom && boot.geom.pos) return boot.geom;
    var nodes = doc.payload.nodes;
    var pos = {};
    var cols = Math.min(4, Math.max(1, Math.ceil(Math.sqrt(nodes.length))));
    nodes.forEach(function(n, idx){
      var col = idx % cols, row = Math.floor(idx / cols);
      pos[n.id] = { x: 40 + col * 228, y: 40 + row * 170, w: 192, h: 116 };
    });
    return { pos: pos, vw: Math.max(640, 80 + cols * 228), vh: Math.max(400, 80 + Math.ceil(nodes.length / cols) * 170), usedLayoutDoc: false };
  }

  function resolveMark(n){
    if (!skin.marks) return null;
    var mk = n.meta && typeof n.meta.markKey === 'string' ? n.meta.markKey : null;
    if (mk && skin.marks[mk]) return skin.marks[mk];
    if (n.kind && skin.marks[n.kind]) return skin.marks[n.kind];
    if (n.archetype && skin.marks[n.archetype]) return skin.marks[n.archetype];
    return null;
  }
  function resolvePosture(n){
    if (!skin.postures) return null;
    var pk = n.meta && typeof n.meta.posture === 'string' ? n.meta.posture : null;
    return (pk && skin.postures[pk]) ? skin.postures[pk] : null;
  }
  function resolveEdge(e){
    if (!skin.edgeStyles) return null;
    var ek = e.meta && typeof e.meta.edgeKey === 'string' ? e.meta.edgeKey : null;
    if (ek && skin.edgeStyles[ek]) return skin.edgeStyles[ek];
    if (e.kind && skin.edgeStyles[e.kind]) return skin.edgeStyles[e.kind];
    if (e.semantic && skin.edgeStyles[e.semantic]) return skin.edgeStyles[e.semantic];
    return null;
  }
  function anchorOnBox(box, tx, ty){
    var cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    var dx = tx - cx, dy = ty - cy;
    if (dx === 0 && dy === 0) return { x: cx, y: cy };
    var rx = box.w / 2 + 4, ry = box.h / 2 + 4;
    var scale = 1 / Math.max(Math.abs(dx) / rx, Math.abs(dy) / ry);
    return { x: cx + dx * scale, y: cy + dy * scale };
  }
  function markerUrl(kind){
    if (!kind || kind === 'none') return '';
    if (kind === 'open') return ' url(#haha-open)';
    if (kind === 'diamond') return ' url(#haha-diamond)';
    if (kind === 'dot') return ' url(#haha-dot)';
    if (kind === 'flag') return ' url(#haha-flag)';
    return ' url(#haha-arrow)';
  }
  var zoomPct = (boot.geom && boot.geom.vw > 1300) ? 100 : 0; // 0 = fit width
  function wrapLines(text, maxLen){
    var s = String(text || '').trim();
    if (!s) return [];
    var words = s.split(/\\s+/), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var cand = cur ? cur + ' ' + words[i] : words[i];
      if (cand.length > maxLen && cur) { lines.push(cur); cur = words[i]; }
      else { cur = cand; }
    }
    if (cur) lines.push(cur);
    return lines.slice(0, 2).map(function(l, idx){
      return (idx === 1 && lines.length > 2) ? l.slice(0, Math.max(0, maxLen - 1)) + '…' : l;
    });
  }
  function truncateText(text, maxLen){
    var s = String(text || '').trim();
    if (s.length <= maxLen) return s;
    var cut = s.slice(0, maxLen);
    var lastSp = cut.lastIndexOf(' ');
    return (lastSp > Math.floor(maxLen * 0.55) ? cut.slice(0, lastSp) : cut).replace(/[.,;:—-]+$/, '') + '…';
  }
  function builtinDefs(){
    return '<pattern id="skin-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(42)">' +
        '<line x1="0" y1="0" x2="0" y2="8" stroke="var(--skin-ink)" stroke-opacity="0.22" stroke-width="1.6"/>' +
      '</pattern>' +
      '<pattern id="skin-dots" width="7" height="7" patternUnits="userSpaceOnUse">' +
        '<circle cx="2" cy="2" r="0.9" fill="var(--skin-ink)" fill-opacity="0.2"/>' +
      '</pattern>' +
      '<marker id="haha-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">' +
        '<path d="M1 1.5L9 5L1 8.5Z" fill="context-stroke"/>' +
      '</marker>' +
      '<marker id="haha-open" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
        '<path d="M1.5 1.5L8.5 5L1.5 8.5" fill="none" stroke="context-stroke" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</marker>' +
      '<marker id="haha-diamond" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="7.5" markerHeight="7.5" orient="auto-start-reverse">' +
        '<polygon points="1,6 6,1.5 11,6 6,10.5" fill="var(--skin-paper)" stroke="context-stroke" stroke-width="1.5"/>' +
      '</marker>' +
      '<marker id="haha-dot" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">' +
        '<circle cx="5" cy="5" r="3.4" fill="context-stroke"/>' +
      '</marker>' +
      '<marker id="haha-flag" viewBox="0 0 14 14" refX="10" refY="7" markerWidth="8" markerHeight="8" orient="auto">' +
        '<line x1="3" y1="2" x2="3" y2="12" stroke="context-stroke" stroke-width="1.5"/>' +
        '<path d="M3 2.5L11 5L3 7.5Z" fill="var(--skin-accent)"/>' +
      '</marker>' +
      (skin.defsSvg || '');
  }

  function renderStageOnly(){
    var state = history[cursor] || history[0];
    document.getElementById('clockBadge').textContent = 't = ' + state.t.toFixed(2);
    document.getElementById('scrub').value = String(cursor);
    var stage = document.getElementById('stage');
    stage.classList.toggle('paused', !playing);

    if (view === 'json') {
      stage.innerHTML = '<pre>' + esc(JSON.stringify(doc, null, 2)) + '</pre>';
      return;
    }
    if (view === 'plain') {
      var nh = doc.payload.nodes.map(function(n){
        var lvl = Math.round(state.stocks[n.id] || 0);
        var mk = markFor(n, false);
        var qty = hasSim ? (' · ' + lvl) : '';
        return '<div class="card' + (selected.id === n.id ? ' sel' : '') + '" data-sel-type="node" data-sel-id="' + esc(n.id) + '"><strong>' + esc(nodeLabel(n)) + '</strong> <span class="badge">' + esc(n.kind || n.archetype || 'node') + ' · ' + esc(mk) + qty + '</span><div class="sub">' + esc(n.id) + (nodeSub(n) ? ' — ' + esc(nodeSub(n)) : '') + '</div></div>';
      }).join('');
      var eh = doc.payload.edges.map(function(e){
        var mk = markFor(e, true);
        return '<div class="sub" style="padding:4px 0;border-bottom:1px dashed var(--skin-rule)" data-sel-type="edge" data-sel-id="' + esc(e.id) + '"><strong>' + esc(e.from) + ' → ' + esc(e.to) + '</strong> · ' + esc(edgeLabel(e)) + ' <span class="badge">' + esc(mk) + '</span></div>';
      }).join('');
      stage.innerHTML = nh + '<div style="margin-top:12px">' + eh + '</div>';
      bindSelects();
      return;
    }

    function actionMeta(a){
      return nudgeActionMeta[a] || { glyph: '≡', label: a || 'Comment', motivation: 'oa:commenting', shape: 'rounded' };
    }
    function nudgesForTarget(id){
      return (nudges.items || []).filter(function(i){ return i.target && i.target.id === id && i.status !== 'dismissed'; });
    }
    function groupByAction(items){
      var map = {}, order = [];
      items.forEach(function(i){
        var k = i.action || 'comment';
        if (!map[k]) { map[k] = 0; order.push(k); }
        map[k] += 1;
      });
      return order.map(function(k){ return { action: k, count: map[k] }; });
    }
    function pinShapeSvg(action, count, tType, tId, x, y){
      var m = actionMeta(action);
      var shapeEl = '';
      if (m.shape === 'circle') {
        shapeEl = '<circle class="pin-shape" r="11" fill="var(--skin-paper)" stroke="var(--skin-ink)" stroke-width="1.8"/>';
      } else if (m.shape === 'diamond') {
        shapeEl = '<polygon class="pin-shape" points="0,-12 12,0 0,12 -12,0" fill="var(--skin-paper)" stroke="var(--skin-accent)" stroke-width="1.8"/>';
      } else if (m.shape === 'triangle') {
        shapeEl = '<polygon class="pin-shape" points="0,-12 12,9 -12,9" fill="var(--skin-paper)" stroke="var(--skin-ink)" stroke-width="1.8"/>';
      } else if (m.shape === 'square') {
        shapeEl = '<rect class="pin-shape" x="-10" y="-10" width="20" height="20" rx="2" fill="var(--skin-paper)" stroke="var(--skin-ink)" stroke-width="1.8"/>';
      } else {
        shapeEl = '<rect class="pin-shape" x="-11" y="-10" width="22" height="20" rx="6" fill="var(--skin-paper)" stroke="var(--skin-primary)" stroke-width="1.8"/>';
      }
      var countBadge = count > 1
        ? '<circle cx="10" cy="-10" r="6.5" fill="var(--skin-ink)"/><text x="10" y="-7" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--skin-paper)">' + count + '</text>'
        : '';
      return '<g class="pin-g" transform="translate(' + x + ',' + y + ')" data-pin-type="' + esc(tType) + '" data-pin-id="' + esc(tId) + '">' +
        '<title>' + esc(m.label) + ' (' + count + ')</title>' +
        shapeEl +
        '<text x="0" y="4" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--skin-ink)">' + esc(m.glyph) + '</text>' +
        countBadge + '</g>';
    }

    var geom = nodePositions();
    var isLR = (doc.payload.arrangement === 'dag-lr' || skin.layoutMode === 'flow-lr' || skin.layoutMode === 'strip-lr');
    var pairIdx = {};
    var backCount = 0, skipCount = 0;
    var minXShift = 0, maxXExtra = 0, minYShift = 0, maxYExtra = 0;
    function cubicPt(p0x, p0y, p1x, p1y, p2x, p2y, p3x, p3y, t){
      var u = 1 - t;
      return {
        x: u*u*u*p0x + 3*u*u*t*p1x + 3*u*t*t*p2x + t*t*t*p3x,
        y: u*u*u*p0y + 3*u*u*t*p1y + 3*u*t*t*p2y + t*t*t*p3y
      };
    }
    var prePaths = boot.initialEdgePaths || {};
    var edgeSvg = doc.payload.edges.map(function(e){
      var a = geom.pos[e.from], b = geom.pos[e.to];
      if (!a || !b) return '';
      var es = resolveEdge(e);
      var mk = markFor(e, true);
      var st = inkStyles[mk] || inkStyles.gap;
      var inkOv = (skin.inkPatterns && skin.inkPatterns[mk]) || {};
      var isSig = e.meta && e.meta.isSignal;
      var pathD = '', lx = 0, ly = 0;
      if (prePaths[e.id] && prePaths[e.id].pathD) {
        pathD = prePaths[e.id].pathD;
        lx = prePaths[e.id].lx;
        ly = prePaths[e.id].ly;
      } else {
        var acx = a.x + a.w / 2, acy = a.y + a.h / 2;
        var bcx = b.x + b.w / 2, bcy = b.y + b.h / 2;
        var key = [e.from, e.to].sort().join('|');
        var mult = pairIdx[key] || 0; pairIdx[key] = mult + 1;
        var isBack = isLR ? (bcx < acx - 10) : (bcy < acy - 10);
        var span = isLR ? Math.abs(bcx - acx) : Math.abs(bcy - acy);
        var isSkip = !isBack && span > (isLR ? 420 : 320);
        if (!isLR && (isBack || isSkip)) {
          var useRight = isBack ? (backCount % 2 === 1) : (skipCount % 2 === 0);
          var laneIdx = Math.floor((isBack ? backCount : skipCount) / 2);
          if (isBack) backCount += 1; else skipCount += 1;
          var sx = useRight ? (a.x + a.w + 4) : (a.x - 4);
          var ex = useRight ? (b.x + b.w + 4) : (b.x - 4);
          var laneX = useRight ? (geom.vw - 16 + laneIdx * 52) : (16 - laneIdx * 52);
          if (!useRight) minXShift = Math.max(minXShift, 48 + laneIdx * 52);
          else maxXExtra = Math.max(maxXExtra, 48 + laneIdx * 52);
          pathD = 'M' + sx.toFixed(1) + ' ' + acy.toFixed(1) + ' C' + laneX.toFixed(1) + ' ' + acy.toFixed(1) + ' ' + laneX.toFixed(1) + ' ' + bcy.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + bcy.toFixed(1);
          var mp = cubicPt(sx, acy, laneX, acy, laneX, bcy, ex, bcy, 0.5);
          lx = mp.x + (useRight ? -6 : 6);
          ly = mp.y;
        } else if (isBack && isLR) {
          var laneY = (backCount % 2 === 0) ? (geom.vh - 18 + Math.floor(backCount / 2) * 34) : (18 - Math.floor(backCount / 2) * 34);
          if (backCount % 2 === 1) minYShift = Math.max(minYShift, 36 + Math.floor(backCount / 2) * 34);
          else maxYExtra = Math.max(maxYExtra, 36 + Math.floor(backCount / 2) * 34);
          backCount += 1;
          pathD = 'M' + acx.toFixed(1) + ' ' + acy.toFixed(1) + ' C' + acx.toFixed(1) + ' ' + laneY.toFixed(1) + ' ' + bcx.toFixed(1) + ' ' + laneY.toFixed(1) + ' ' + bcx.toFixed(1) + ' ' + bcy.toFixed(1);
          var mpy = cubicPt(acx, acy, acx, laneY, bcx, laneY, bcx, bcy, 0.5);
          lx = mpy.x; ly = mpy.y;
        } else {
          var p1 = anchorOnBox(a, bcx, bcy);
          var p2 = anchorOnBox(b, acx, acy);
          var canon = e.from < e.to ? 1 : -1;
          var cdx = (p2.x - p1.x) * canon, cdy = (p2.y - p1.y) * canon;
          var dist = Math.hypot(cdx, cdy) || 1;
          var nx = -cdy / dist, ny = cdx / dist;
          var bow = (mult === 0 && !isLR) ? 0 : (18 + mult * 18) * (mult % 2 === 0 ? canon : -canon);
          var cx = (p1.x + p2.x) / 2 + nx * bow;
          var cy = (p1.y + p2.y) / 2 + ny * bow;
          pathD = 'M' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1);
          lx = (p1.x + 2 * cx + p2.x) / 4;
          ly = (p1.y + 2 * cy + p2.y) / 4;
        }
      }

      var stroke = (es && es.stroke) || (isSig ? 'var(--skin-accent)' : (inkOv.stroke || (mk === 'gap' ? 'var(--skin-soft)' : 'var(--skin-primary)')));
      var sw = (es && es.strokeWidth) || inkOv.strokeWidth || st.width;
      var dashVal = (es && es.dash) || inkOv.strokeDasharray || (st.dash === 'none' ? '' : st.dash);
      var dashAttr = dashVal ? ' stroke-dasharray="' + esc(dashVal) + '"' : '';
      var shouldAnim = ((es && es.animate) || (hasSim && !isSig && mk !== 'gap'));
      var animCls = shouldAnim ? ' class="flow-anim"' : '';
      var mEnd = e.directed === false ? '' : markerUrl((es && es.markerEnd) || (isSig ? 'flag' : 'arrow'));
      var edgeGroups = groupByAction(nudgesForTarget(e.id));
      var edgePins = edgeGroups.map(function(g, idx){
        return pinShapeSvg(g.action, g.count, 'edge', e.id, lx + 26 + idx * 26, ly - 10);
      }).join('');
      var doubleUnder = (es && es.double)
        ? '<path d="' + pathD + '" fill="none" stroke="' + stroke + '" stroke-width="' + (sw + 3.6) + '" stroke-opacity="0.22" stroke-linecap="round"/>'
        : '';
      var lbl = edgeLabel(e);
      return '<g data-sel-type="edge" data-sel-id="' + esc(e.id) + '" style="cursor:pointer">' +
        doubleUnder +
        '<path d="' + pathD + '" fill="none" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linecap="round"' + dashAttr + animCls + (mEnd ? ' marker-end="' + mEnd + '"' : '') + '/>' +
        (lbl ? '<text x="' + lx.toFixed(1) + '" y="' + (ly - 5).toFixed(1) + '" text-anchor="middle" font-size="9.8" font-weight="600" fill="var(--skin-ink)" style="paint-order:stroke;stroke:var(--skin-paper);stroke-width:4;stroke-linejoin:round">' + esc(lbl) + '</text>' : '') +
        edgePins + '</g>';
    }).join('');

    var isCardlessSkin = !!(skin.layoutHints && skin.layoutHints.cardless);
    var countCfg = skin.countStyle || {};
    var markSz = countCfg.markSize || 6.5;
    var perRow = countCfg.perRow || 10;
    var maxMarks = countCfg.maxMarks || 20;

    var nodeSvg = doc.payload.nodes.map(function(n){
      var p = geom.pos[n.id];
      if (!p) return '';
      var cx = p.w / 2;
      var mk = markFor(n, false);
      var st = inkStyles[mk] || inkStyles.gap;
      var inkOv = (skin.inkPatterns && skin.inkPatterns[mk]) || {};
      var markSpec = resolveMark(n);
      var posture = resolvePosture(n);
      var selCls = 'node-g' + (selected.id === n.id ? ' selected' : '');
      var nodeGroups = groupByAction(nudgesForTarget(n.id));
      var nodePins = nodeGroups.map(function(g, idx){
        return pinShapeSvg(g.action, g.count, 'node', n.id, p.w - 14 - idx * 24, 14);
      }).join('');

      var bodyMarkup = '';
      var opacity = (posture && typeof posture.opacity === 'number') ? posture.opacity : 1;
      if (markSpec) {
        var mColor = markSpec.color || 'var(--skin-primary)';
        var mFill = inkOv.fill || (mk === 'gap' ? 'none' : (markSpec.surface || mColor));
        var mFillOp = inkOv.fill ? 1 : (typeof inkOv.fillOpacity === 'number' ? inkOv.fillOpacity : (mk === 'measured' ? 0.14 : (mk === 'reported' ? 0.08 : 0.04)));
        var mDash = inkOv.strokeDasharray || (mk === 'gap' ? '4 4' : (posture && posture.ringDash ? posture.ringDash : ''));
        var frameStyle = markSpec.frame || (isCardlessSkin ? 'cardless' : 'frame');
        var haloMarkup = '';
        if (frameStyle === 'cardless' || frameStyle === 'medallion') {
          haloMarkup =
            '<circle cx="' + cx + '" cy="36" r="29" fill="var(--skin-paper)" stroke="' + mColor + '" stroke-width="' + (mk === 'measured' ? 2.2 : 1.7) + '"' + (mDash ? ' stroke-dasharray="' + esc(mDash) + '"' : '') + '/>' +
            '<circle cx="' + cx + '" cy="36" r="25" fill="' + mFill + '" fill-opacity="' + mFillOp + '"/>';
        } else if (frameStyle === 'flag') {
          haloMarkup =
            '<rect x="' + (cx - 32) + '" y="9" width="64" height="52" rx="10" fill="var(--skin-paper)" stroke="' + mColor + '" stroke-width="' + (mk === 'measured' ? 2.2 : 1.7) + '"' + (mDash ? ' stroke-dasharray="' + esc(mDash) + '"' : '') + '/>' +
            '<rect x="' + (cx - 28) + '" y="13" width="56" height="44" rx="7" fill="' + mFill + '" fill-opacity="' + mFillOp + '"/>';
        } else if (frameStyle === 'pill') {
          haloMarkup =
            '<rect x="10" y="6" width="' + (p.w - 20) + '" height="' + (p.h - 12) + '" rx="24" fill="var(--skin-paper)" stroke="' + mColor + '" stroke-width="' + (mk === 'measured' ? 2.2 : 1.7) + '"' + (mDash ? ' stroke-dasharray="' + esc(mDash) + '"' : '') + '/>' +
            '<rect x="14" y="10" width="' + (p.w - 28) + '" height="' + (p.h - 20) + '" rx="20" fill="' + mFill + '" fill-opacity="' + mFillOp + '"/>';
        } else {
          haloMarkup =
            '<rect x="8" y="6" width="' + (p.w - 16) + '" height="' + (p.h - 12) + '" rx="12" fill="var(--skin-paper)" stroke="' + mColor + '" stroke-width="' + (mk === 'measured' ? 2.2 : 1.7) + '"' + (mDash ? ' stroke-dasharray="' + esc(mDash) + '"' : '') + '/>' +
            '<rect x="12" y="10" width="' + (p.w - 24) + '" height="' + (p.h - 20) + '" rx="9" fill="' + mFill + '" fill-opacity="' + mFillOp + '"/>';
        }
        var vb = markSpec.viewBox || '0 0 64 64';
        var rot = (posture && posture.rotateDeg) ? ' transform="rotate(' + posture.rotateDeg + ' ' + cx + ' 36)"' : '';
        var iconSvg = '<g' + rot + '><svg x="' + (cx - 22) + '" y="14" width="44" height="44" viewBox="' + esc(vb) + '" style="color:' + mColor + '">' + markSpec.svgBody + '</svg></g>';
        var postureSvg = (posture && posture.svgBody)
          ? '<svg x="' + (cx + 12) + '" y="4" width="26" height="26" viewBox="0 0 28 28">' + posture.svgBody + '</svg>'
          : '';
        var isStripLR = (skin.layoutMode === 'strip-lr');
        var titleLines = wrapLines(nodeLabel(n), isStripLR ? 18 : 24);
        var labelY = 76;
        var titleSvg = titleLines.map(function(line, li){
          return '<text x="' + cx + '" y="' + (labelY + li * 13.5) + '" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--skin-ink)" style="font-family:var(--skin-font-display);paint-order:stroke;stroke:var(--skin-paper);stroke-width:3;stroke-linejoin:round">' + esc(line) + '</text>';
        }).join('');
        var subY = labelY + titleLines.length * 13.5 + 1;
        var subText = truncateText(nodeSub(n), isStripLR ? 22 : 36);
        var subSvg = subText
          ? '<text x="' + cx + '" y="' + subY + '" text-anchor="middle" font-size="9.2" fill="var(--skin-soft)" style="paint-order:stroke;stroke:var(--skin-paper);stroke-width:2.5">' + esc(subText) + '</text>'
          : '';
        // Channel 3: ISOTYPE repeated marks when meta.count > 0
        var countSvg = '';
        var rawCnt = n.meta && typeof n.meta.count === 'number' ? Math.floor(n.meta.count) : 0;
        if (rawCnt > 0) {
          var drawn = Math.min(rawCnt, maxMarks);
          var dots = '';
          var rowWidth = Math.min(drawn, perRow) * (markSz + 2.5);
          var baseX = cx - rowWidth / 2;
          var baseY = subY + 8;
          for (var di = 0; di < drawn; di++) {
            var rr = Math.floor(di / perRow), cc = di % perRow;
            dots += '<rect x="' + (baseX + cc * (markSz + 2.5)).toFixed(1) + '" y="' + (baseY + rr * (markSz + 2.5)).toFixed(1) + '" width="' + markSz + '" height="' + markSz + '" rx="1.5" fill="' + mColor + '" fill-opacity="0.78"/>';
          }
          var unitTxt = (n.meta && n.meta.countUnit) ? (' ' + n.meta.countUnit) : '';
          var overflow = rawCnt > maxMarks ? ('+' + (rawCnt - maxMarks)) : '';
          countSvg = dots + '<text x="' + (baseX + rowWidth + 4).toFixed(1) + '" y="' + (baseY + markSz).toFixed(1) + '" font-size="8.5" fill="var(--skin-soft)">' + esc(String(rawCnt) + overflow + unitTxt) + '</text>';
        }
        // Conditional stock-flow bar only for simulation docs
        var barSvg = '';
        if (hasSim) {
          var lvl = state.stocks[n.id] || 0;
          var cap = state.caps[n.id] || 100;
          var ratio = Math.max(0.03, Math.min(1, lvl / cap));
          var fillW = Math.round(ratio * 124);
          var by = Math.max(subY + (rawCnt > 0 ? 18 : 6), p.h - 14);
          barSvg = '<rect x="' + (cx - 62) + '" y="' + by + '" width="124" height="5" rx="2.5" fill="var(--skin-rule)" fill-opacity="0.5"/>' +
            '<rect x="' + (cx - 62) + '" y="' + by + '" width="' + fillW + '" height="5" rx="2.5" fill="' + mColor + '" fill-opacity="' + Math.max(0.4, st.fillOpacity) + '"/>' +
            '<text x="' + cx + '" y="' + (by + 13) + '" text-anchor="middle" font-size="8.5" fill="var(--skin-soft)">' + esc(Math.round(lvl) + '/' + cap + ' · ' + mk) + '</text>';
        }
        bodyMarkup = '<g opacity="' + opacity + '">' + haloMarkup + iconSvg + postureSvg + titleSvg + subSvg + countSvg + barSvg + '</g>';
      } else {
        // Legacy v0.1 archetype box fallback (e.g. skin.blueprint.json)
        var arch = n.archetype || 'entity';
        var glyph = (skin.archetypes && skin.archetypes[arch] && skin.archetypes[arch].svgBody) ||
          '<rect x="16" y="16" width="148" height="58" rx="10" fill="var(--skin-fill)" fill-opacity="0.3" stroke="var(--skin-primary)" stroke-width="2"/>';
        var barLegacy = '';
        var metaLine = esc(mk);
        if (hasSim) {
          var lvlL = state.stocks[n.id] || 0, capL = state.caps[n.id] || 100;
          var fillWL = Math.round(Math.max(0.03, Math.min(1, lvlL / capL)) * 136);
          barLegacy = '<rect x="22" y="72" width="136" height="6" rx="3" fill="var(--skin-rule)" fill-opacity="0.45"/>' +
            '<rect x="22" y="72" width="' + fillWL + '" height="6" rx="3" fill="var(--skin-primary)" fill-opacity="' + Math.max(0.35, st.fillOpacity) + '"/>';
          metaLine = esc(Math.round(lvlL) + ' / ' + capL + ' · ' + mk);
        }
        bodyMarkup = '<svg width="' + p.w + '" height="' + Math.min(p.h, 96) + '" viewBox="0 0 180 90">' + glyph + '</svg>' +
          barLegacy +
          '<text x="' + cx + '" y="42" text-anchor="middle" font-size="12" font-weight="800" fill="var(--skin-ink)" style="font-family:var(--skin-font-display)">' + esc(truncateText(nodeLabel(n), 28)) + '</text>' +
          '<text x="' + cx + '" y="59" text-anchor="middle" font-size="9.5" fill="var(--skin-soft)">' + metaLine + '</text>' +
          '<text x="' + cx + '" y="96" text-anchor="middle" font-size="9.5" fill="var(--skin-soft)">' + esc(truncateText(nodeSub(n), 36)) + '</text>';
      }

      return '<g class="' + selCls + '" transform="translate(' + p.x.toFixed(1) + ',' + p.y.toFixed(1) + ')" data-sel-type="node" data-sel-id="' + esc(n.id) + '">' +
        '<rect class="sel-ring" x="-6" y="-6" width="' + (p.w + 12) + '" height="' + (p.h + 12) + '" rx="16" fill="none" stroke="var(--skin-accent)" stroke-width="2.5" stroke-dasharray="6 4"/>' +
        bodyMarkup +
        nodePins + '</g>';
    }).join('');

    var vbX = boot.initialViewBox ? boot.initialViewBox.x : -minXShift;
    var vbY = boot.initialViewBox ? boot.initialViewBox.y : -minYShift;
    var vbW = boot.initialViewBox ? boot.initialViewBox.w : (geom.vw + minXShift + maxXExtra);
    var vbH = boot.initialViewBox ? boot.initialViewBox.h : (geom.vh + minYShift + maxYExtra);
    var svgWStyle = zoomPct > 0 ? ('width:' + Math.round(vbW * zoomPct / 100) + 'px') : 'width:100%';
    var zoomBar = '<div class="zoom-bar">' +
      '<button type="button" class="btn sm' + (zoomPct === 0 ? ' active' : '') + '" data-zoom="0">Fit</button>' +
      '<button type="button" class="btn sm' + (zoomPct === 75 ? ' active' : '') + '" data-zoom="75">75%</button>' +
      '<button type="button" class="btn sm' + (zoomPct === 100 ? ' active' : '') + '" data-zoom="100">100%</button>' +
      '<button type="button" class="btn sm' + (zoomPct === 130 ? ' active' : '') + '" data-zoom="130">130%</button>' +
      '</div>';

    stage.innerHTML = zoomBar + '<svg viewBox="' + vbX + ' ' + vbY + ' ' + vbW + ' ' + vbH + '" style="' + svgWStyle + '" role="img" aria-label="' + esc(tLoc(skin.title)) + '">' +
      '<defs>' + builtinDefs() + '</defs>' +
      edgeSvg + nodeSvg + '</svg>';
    stage.querySelectorAll('[data-zoom]').forEach(function(b){
      b.onclick = function(){ zoomPct = Number(b.getAttribute('data-zoom')); renderStageOnly(); };
    });
    bindSelects();
  }

  function renderThreadPopover(){
    var pop = document.getElementById('threadPopover');
    var targetItems = (nudges.items || []).filter(function(i){ return i.target && i.target.id === selected.id; });
    if (!popoverOpen || targetItems.length === 0) {
      pop.style.display = 'none';
      return;
    }
    var filtered = targetItems.filter(function(i){
      if (threadFilter === 'open') return i.status === 'open';
      if (threadFilter === 'questions') return i.action === 'question';
      if (threadFilter === 'proposals') return i.action === 'edit_proposal' || i.action === 'move_nudge';
      return true;
    });
    var chips = [
      { id: 'all', label: 'All (' + targetItems.length + ')' },
      { id: 'open', label: 'Open (' + targetItems.filter(function(i){ return i.status === 'open'; }).length + ')' },
      { id: 'questions', label: 'Questions' },
      { id: 'proposals', label: 'Proposals' }
    ];
    pop.style.display = 'block';
    pop.innerHTML =
      '<div class="thread-head">' +
        '<div><strong>@' + esc(selected.id) + '</strong> <span class="sub">(' + esc(selected.type) + ' thread)</span></div>' +
        '<button type="button" class="btn sm" id="btnClosePop">Close</button>' +
      '</div>' +
      '<div class="filter-row">' + chips.map(function(c){
        return '<button type="button" class="btn sm' + (threadFilter === c.id ? ' active' : '') + '" data-tf="' + c.id + '">' + esc(c.label) + '</button>';
      }).join('') + '</div>' +
      (filtered.map(function(i){
        var m = nudgeActionMeta[i.action] || { glyph: '≡', label: i.action, shape: 'rounded' };
        var rc = i.receipt ? (' · receipt:' + esc(i.receipt.patchId)) : '';
        var dismissBtn = i.status === 'open' ? '<button type="button" class="btn sm" data-dismiss-id="' + esc(i.id) + '">Dismiss</button>' : '';
        return '<div class="thread-item">' +
          '<div class="thread-meta">' +
            '<span style="display:inline-flex;align-items:center;gap:6px">' +
              '<span class="pin-glyph-chip ' + esc(m.shape) + '"><span>' + esc(m.glyph) + '</span></span>' +
              '<strong>' + esc(m.label) + '</strong> · ' + esc(i.author || 'human') + ' · ' + esc(String(i.createdAt || '').slice(0, 19).replace('T', ' ')) +
            '</span>' +
            '<span>' + esc(i.status) + rc + ' ' + dismissBtn + '</span>' +
          '</div>' +
          '<div style="margin-top:5px">' + esc(i.text) + '</div>' +
        '</div>';
      }).join('') || '<div class="sub" style="margin-top:8px">No annotations match this filter.</div>');
    document.getElementById('btnClosePop').onclick = function(){ popoverOpen = false; renderThreadPopover(); };
    pop.querySelectorAll('[data-tf]').forEach(function(b){
      b.onclick = function(){ threadFilter = b.getAttribute('data-tf'); renderThreadPopover(); };
    });
    pop.querySelectorAll('[data-dismiss-id]').forEach(function(b){
      b.onclick = function(){
        var id = b.getAttribute('data-dismiss-id');
        nudges.items = nudges.items.map(function(x){
          return x.id === id ? Object.assign({}, x, { status: 'dismissed', receipt: { patchId: 'dismissed', resolvedBy: 'human:snapshot', resolvedAt: new Date().toISOString() } }) : x;
        });
        save(); renderStageOnly(); renderNudges(); renderThreadPopover();
      };
    });
  }

  function bindSelects(){
    document.getElementById('stage').querySelectorAll('[data-pin-id]').forEach(function(el){
      el.addEventListener('click', function(ev){
        ev.stopPropagation();
        selected = { type: el.getAttribute('data-pin-type'), id: el.getAttribute('data-pin-id') };
        popoverOpen = true;
        document.getElementById('selLabel').textContent = '@' + selected.id + ' (' + selected.type + ')';
        renderStageOnly();
        renderThreadPopover();
      });
    });
    document.getElementById('stage').querySelectorAll('[data-sel-id]').forEach(function(el){
      el.addEventListener('click', function(){
        selected = { type: el.getAttribute('data-sel-type'), id: el.getAttribute('data-sel-id') };
        popoverOpen = nudges.items.some(function(i){ return i.target && i.target.id === selected.id && i.status !== 'dismissed'; });
        document.getElementById('selLabel').textContent = '@' + selected.id + ' (' + selected.type + ')';
        renderStageOnly();
        renderThreadPopover();
      });
    });
  }

  function renderNudges(){
    document.getElementById('nCount').textContent = String(nudges.items.length);
    document.getElementById('nudgeList').innerHTML = nudges.items.map(function(i){
      var m = nudgeActionMeta[i.action] || { glyph: '≡', label: i.action, shape: 'rounded' };
      return '<div class="card' + (selected.id === i.target.id ? ' sel' : '') + '" data-jump-type="' + esc(i.target.type) + '" data-jump-id="' + esc(i.target.id) + '">' +
        '<div class="sub" style="display:flex;justify-content:space-between;align-items:center">' +
          '<span style="display:inline-flex;align-items:center;gap:5px"><span class="pin-glyph-chip ' + esc(m.shape) + '" style="width:16px;height:16px;font-size:10px"><span>' + esc(m.glyph) + '</span></span>@' + esc(i.target.id) + ' · ' + esc(i.action) + '</span>' +
          '<span>' + esc(i.status) + '</span>' +
        '</div>' +
        '<div style="margin-top:4px">' + esc(i.text) + '</div></div>';
    }).join('') || '<div class="sub">No nudges yet.</div>';
    document.getElementById('nudgeList').querySelectorAll('[data-jump-id]').forEach(function(el){
      el.onclick = function(){
        selected = { type: el.getAttribute('data-jump-type'), id: el.getAttribute('data-jump-id') };
        popoverOpen = true;
        document.getElementById('selLabel').textContent = '@' + selected.id + ' (' + selected.type + ')';
        renderStageOnly();
        renderThreadPopover();
      };
    });
  }

  function toOaJsonLd(){
    var baseIri = 'https://intuituilabs.dev/haha/annotations#';
    var artifactBase = baseIri.replace(/#$/, '') + '/artifact/' + encodeURIComponent(doc.envelope.id);
    return {
      '@context': {
        oa: 'http://www.w3.org/ns/oa#',
        dcterms: 'http://purl.org/dc/terms/',
        rdf: 'http://www.w3.org/1999/02/22-rdf-syntax-ns#',
        haha: 'https://intuituilabs.dev/haha/annotations#',
        'oa:motivatedBy': { '@type': '@id' },
        'oa:hasSource': { '@type': '@id' }
      },
      '@graph': (nudges.items || []).map(function(item){
        var m = nudgeActionMeta[item.action] || { motivation: 'oa:commenting' };
        var tIri = artifactBase + '#' + encodeURIComponent(item.target.type) + ':' + encodeURIComponent(item.target.id) + (item.target.field ? ':' + encodeURIComponent(item.target.field) : '');
        var targetObj = {
          '@id': tIri,
          '@type': 'oa:SpecificResource',
          'oa:hasSource': artifactBase,
          'haha:targetType': item.target.type,
          'haha:targetId': item.target.id
        };
        if (item.target.field) targetObj['haha:targetField'] = item.target.field;
        var bodyObj = {
          '@type': 'oa:TextualBody',
          'rdf:value': item.text,
          'dcterms:format': 'text/plain'
        };
        if (item.proposedValue !== undefined) bodyObj['haha:proposedValueJson'] = JSON.stringify(item.proposedValue);
        var node = {
          '@id': baseIri + encodeURIComponent(item.id),
          '@type': 'oa:Annotation',
          'oa:motivatedBy': m.motivation,
          'oa:hasTarget': targetObj,
          'oa:hasBody': bodyObj,
          'dcterms:creator': item.author,
          'dcterms:created': item.createdAt,
          'haha:action': item.action,
          'haha:status': item.status,
          'haha:artifactId': doc.envelope.id
        };
        if (item.receipt) {
          node['haha:receiptPatchId'] = item.receipt.patchId;
          node['haha:resolvedBy'] = item.receipt.resolvedBy;
          node['haha:resolvedAt'] = item.receipt.resolvedAt;
          if (item.receipt.note) node['haha:receiptNote'] = item.receipt.note;
        }
        return node;
      })
    };
  }

  function renderAll(){
    document.documentElement.lang = locale;
    document.getElementById('hdrTitle').textContent = tLoc(skin.title) + ' — ' + doc.envelope.title;
    document.getElementById('hdrMeta').textContent = 'skin:' + skin.id + ' · ' + doc.envelope.id + ' · locale:' + locale;
    document.getElementById('selLabel').textContent = '@' + selected.id + ' (' + selected.type + ')';

    var tb = document.getElementById('termBadge');
    tb.textContent = termCheck.ok ? (termCheck.checkedCount + '/' + termCheck.checkedCount + ' terms grounded') : (termCheck.unknownTerms.length + ' unknown term(s)');
    tb.className = termCheck.ok ? 'badge' : 'badge warn';

    document.getElementById('viewSwitch').innerHTML =
      ['dressed', 'plain', 'json'].map(function(v){
        return '<button type="button" data-v="' + v + '" aria-pressed="' + (view === v) + '">' + esc(ui(v, v)) + '</button>';
      }).join('');
    document.getElementById('viewSwitch').querySelectorAll('button').forEach(function(b){
      b.onclick = function(){ view = b.getAttribute('data-v'); renderAll(); };
    });

    var ls = document.getElementById('langSwitch');
    if (skin.availableLocales.length > 1) {
      ls.style.display = 'inline-flex';
      ls.innerHTML = skin.availableLocales.map(function(l){
        return '<button type="button" data-l="' + esc(l) + '" aria-pressed="' + (locale === l) + '">' + esc(l.toUpperCase()) + '</button>';
      }).join('');
      ls.querySelectorAll('button').forEach(function(b){
        b.onclick = function(){ locale = b.getAttribute('data-l'); renderAll(); };
      });
    } else { ls.style.display = 'none'; }

    var lr = document.getElementById('lensRow');
    if (lenses.length > 0) {
      lr.style.display = 'flex';
      document.getElementById('lensSwitch').innerHTML = lenses.map(function(l){
        return '<button type="button" data-lens="' + esc(l.id) + '" aria-pressed="' + (activeLens === l.id) + '">' + esc(tLoc(l.label)) + '</button>';
      }).join('');
      document.getElementById('lensNote').textContent = 'lens: ' + activeLens + ' (single underlying model)';
      document.getElementById('lensSwitch').querySelectorAll('button').forEach(function(b){
        b.onclick = function(){
          activeLens = b.getAttribute('data-lens');
          history = [initSim()]; cursor = 0; buildAhead(40);
          renderAll();
        };
      });
    } else { lr.style.display = 'none'; }

    var sb = document.getElementById('simBar');
    if (sb) sb.style.display = hasSim ? 'flex' : 'none';
    document.getElementById('btnPlay').textContent = playing ? ui('pause', 'Pause') : ui('play', 'Play');
    document.getElementById('btnStep').textContent = ui('step', 'Step');
    document.getElementById('btnReset').textContent = ui('reset', 'Reset');

    document.getElementById('sliders').innerHTML = simControls.map(function(c){
      return '<label>' + esc(tLoc(c.label)) + ' (' + simParams[c.param] + ')<input type="range" data-param="' + esc(c.param) + '" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '" value="' + simParams[c.param] + '"/></label>';
    }).join('');
    document.getElementById('sliders').querySelectorAll('input').forEach(function(inp){
      inp.oninput = function(){
        simParams[inp.getAttribute('data-param')] = Number(inp.value);
        history = [initSim()]; cursor = 0; buildAhead(40);
        renderAll();
      };
    });

    var markLegend = '';
    if (skin.marks && Object.keys(skin.marks).length > 0) {
      markLegend = '<div style="display:flex;flex-wrap:wrap;gap:6px 14px;width:100%;align-items:center"><strong>Marks:</strong> ' +
        Object.keys(skin.marks).map(function(k){
          var ms = skin.marks[k];
          var mc = ms.color || 'var(--skin-primary)';
          var vb = ms.viewBox || '0 0 64 64';
          return '<span class="legend-item"><svg width="20" height="20" viewBox="' + esc(vb) + '" style="color:' + mc + '">' + ms.svgBody + '</svg>' + esc(tLoc(ms.legendLabel)) + '</span>';
        }).join('') + '</div>';
    }
    var postureLegend = '';
    if (skin.postures && Object.keys(skin.postures).length > 0) {
      postureLegend = '<div style="display:flex;flex-wrap:wrap;gap:6px 14px;width:100%;align-items:center"><strong>Postures:</strong> ' +
        Object.keys(skin.postures).map(function(k){
          var ps = skin.postures[k];
          return '<span class="legend-item"><svg width="18" height="18" viewBox="0 0 28 28">' + ps.svgBody + '</svg>' + esc(tLoc(ps.legendLabel)) + '</span>';
        }).join('') + '</div>';
    }
    var inkLegend = '<div style="display:flex;flex-wrap:wrap;gap:6px 14px;width:100%;align-items:center"><strong>' + esc(ui('legend', 'Ink (Confidence)')) + ':</strong> ' +
      ['measured', 'reported', 'estimated', 'modelled', 'gap'].map(function(k){
        var st = inkStyles[k];
        var ov = (skin.inkPatterns && skin.inkPatterns[k]) || {};
        var lbl = (skin.epistemicLabels && skin.epistemicLabels[k] && tLoc(skin.epistemicLabels[k])) || st.defaultLabel;
        var dash = ov.strokeDasharray || (st.dash === 'none' ? '' : st.dash);
        var dashAttr = dash ? ' stroke-dasharray="' + esc(dash) + '"' : '';
        var swFill = ov.fill || (k === 'gap' ? 'none' : 'var(--skin-primary)');
        var swOp = ov.fill ? 1 : st.fillOpacity;
        var hatchDef = (ov.fill && ov.fill.indexOf('skin-hatch') !== -1)
          ? '<defs><pattern id="lg-hatch-' + k + '" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(42)"><line x1="0" y1="0" x2="0" y2="6" stroke="var(--skin-ink)" stroke-opacity="0.3" stroke-width="1.4"/></pattern></defs>'
          : '';
        var useFill = hatchDef ? 'url(#lg-hatch-' + k + ')' : swFill;
        return '<span class="legend-item"><svg width="26" height="14" viewBox="0 0 26 14">' + hatchDef + '<rect x="1.5" y="1.5" width="23" height="11" rx="3" fill="' + useFill + '" fill-opacity="' + swOp + '" stroke="var(--skin-ink)" stroke-width="1.5"' + dashAttr + '/></svg>' + esc(lbl) + '</span>';
      }).join('') + '</div>';
    var edgeLegend = '';
    if (skin.edgeStyles && Object.keys(skin.edgeStyles).length > 0) {
      var labeledEdges = Object.keys(skin.edgeStyles).filter(function(k){ return skin.edgeStyles[k].legendLabel; });
      if (labeledEdges.length > 0) {
        edgeLegend = '<div style="display:flex;flex-wrap:wrap;gap:6px 14px;width:100%;align-items:center"><strong>Edges:</strong> ' +
          labeledEdges.map(function(k){
            var es = skin.edgeStyles[k];
            var da = es.dash ? ' stroke-dasharray="' + esc(es.dash) + '"' : '';
            var stc = es.stroke || 'var(--skin-primary)';
            return '<span class="legend-item"><svg width="28" height="10" viewBox="0 0 28 10"><line x1="1" y1="5" x2="27" y2="5" stroke="' + stc + '" stroke-width="' + (es.strokeWidth || 2) + '"' + da + '/></svg>' + esc(tLoc(es.legendLabel)) + '</span>';
          }).join('') + '</div>';
      }
    }
    document.getElementById('legend').innerHTML = markLegend + postureLegend + inkLegend + edgeLegend;

    var chg = Array.isArray(doc.envelope.meta && doc.envelope.meta.changeLog) ? doc.envelope.meta.changeLog : [];
    var tp = document.getElementById('timelinePanel');
    if (chg.length > 0) {
      tp.style.display = 'block';
      var asOf = window.__hahaAsOfValid || '';
      var vis = asOf ? chg.filter(function(x){ return x.validDate <= asOf; }) : chg;
      var fut = asOf ? chg.filter(function(x){ return x.validDate > asOf; }) : [];
      var wc = vis.filter(function(x){ return x.kind === 'world_changed'; });
      var cr = vis.filter(function(x){ return x.kind === 'correction'; });
      tp.innerHTML = '<h3>' + esc(ui('timeline', 'World Changed vs. Corrections')) + '</h3>' +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;font-size:12px">' +
        '<label>valid ≤ <input id="hahaAsOfInput" type="date" value="' + esc(asOf) + '" style="font-size:11px;padding:2px 4px;border:1px solid var(--skin-rule);border-radius:4px"/></label>' +
        (asOf ? '<button id="hahaAsOfClear" type="button" style="font-size:11px;padding:2px 8px;border:1px solid var(--skin-rule);border-radius:4px;background:transparent;cursor:pointer">Reset</button>' : '') +
        (fut.length > 0 ? '<span style="color:var(--skin-soft);border:1px dashed var(--skin-rule);padding:2px 6px;border-radius:4px">forward (uncrystallized): ' + fut.length + '</span>' : '') +
        '</div>' +
        '<div class="chg-grid">' +
        '<div class="chg-box"><strong>world_changed (' + wc.length + ')</strong>' + wc.map(function(x){ return '<div class="sub">' + esc(x.validDate) + ' — ' + esc(tLoc(x.summary)) + '</div>'; }).join('') + '</div>' +
        '<div class="chg-box corr"><strong>correction (' + cr.length + ')</strong>' + cr.map(function(x){ return '<div class="sub">' + esc(x.validDate) + ' (rec ' + esc(x.recordedDate || '') + ') — ' + esc(tLoc(x.summary)) + '</div>'; }).join('') + '</div></div>';
      var ai = document.getElementById('hahaAsOfInput');
      if (ai) ai.onchange = function(ev){ window.__hahaAsOfValid = ev.target.value || ''; renderAll(); };
      var ac = document.getElementById('hahaAsOfClear');
      if (ac) ac.onclick = function(){ window.__hahaAsOfValid = ''; renderAll(); };
    } else { tp.style.display = 'none'; }

    var docNC = doc.envelope.meta && doc.envelope.meta.nonClaims;
    var docNcList = Array.isArray(docNC) ? docNC : (docNC && (docNC[locale] || docNC[skin.defaultLocale] || docNC.en)) || [];
    document.getElementById('limitsPanel').innerHTML =
      '<h3>' + esc(ui('limits', 'Limits & Non-Claims')) + '</h3>' +
      '<ul style="margin:4px 0 0;padding-left:18px;font-size:12px;color:var(--skin-soft)">' +
      skin.metaphorNonClaims.map(function(m){ return '<li>' + esc(tLoc(m)) + '</li>'; }).join('') +
      docNcList.map(function(m){ return '<li>' + esc(tLoc(m)) + '</li>'; }).join('') + '</ul>';

    renderStageOnly();
    renderNudges();
    renderThreadPopover();
  }

  document.getElementById('btnPlay').onclick = function(){ playing = !playing; renderAll(); };
  document.getElementById('btnStep').onclick = function(){ playing = false; cursor = Math.min(40, cursor + 1); renderAll(); };
  document.getElementById('btnReset').onclick = function(){ cursor = 0; renderStageOnly(); };
  document.getElementById('scrub').oninput = function(ev){ playing = false; cursor = Number(ev.target.value); renderStageOnly(); };
  document.getElementById('btnAdd').onclick = function(){
    var txt = document.getElementById('nudgeText').value.trim();
    if (!txt) return;
    nudges.items.push({ id: 'ndg_' + Date.now().toString(36), target: { type: selected.type, id: selected.id }, action: document.getElementById('action').value, text: txt, author: 'human:snapshot', createdAt: new Date().toISOString(), status: 'open' });
    document.getElementById('nudgeText').value = '';
    popoverOpen = true;
    save(); renderStageOnly(); renderNudges(); renderThreadPopover();
  };
  document.getElementById('btnCopyOa').onclick = function(){
    var jsonld = toOaJsonLd();
    var text = JSON.stringify(jsonld, null, 2);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function(){ alert('Copied oa:Annotation JSON-LD (' + jsonld['@graph'].length + ' annotations)'); });
    } else { prompt('Copy oa:Annotation JSON-LD:', text); }
  };
  document.getElementById('btnCopy').onclick = function(){
    var bundle = { artifactId: doc.envelope.id, skinId: skin.id, locale: locale, lens: activeLens, simTime: (history[cursor] || history[0]).t, selectionRef: '@' + selected.id, items: nudges.items.filter(function(i){ return i.status === 'open'; }) };
    var text = JSON.stringify(bundle, null, 2);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function(){ alert('Copied Nudge Bundle (' + bundle.items.length + ' open)'); });
    } else { prompt('Copy Nudge Bundle:', text); }
  };

  renderAll();
})();
</script>
</body>
</html>
`;
}
