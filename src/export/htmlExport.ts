import type { LayoutDoc } from '../core/envelope.js';
import { NUDGE_ACTION_META, type NudgeDoc } from '../core/nudges.js';
import type { AnyHahaDoc, GraphPayload } from '../core/payloads.js';
import {
  EPISTEMIC_INK_STYLE,
  collectDeclaredTermIds,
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
  const payload = escapeJsonForScript({
    doc,
    layout,
    nudges,
    skin,
    inkStyles: EPISTEMIC_INK_STYLE,
    nudgeActionMeta: NUDGE_ACTION_META,
    termCheck,
    initialLocale,
  });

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
  aside{border-left:2px solid var(--skin-rule);background:color-mix(in srgb,var(--skin-paper) 82%,#ffffff);padding:14px;display:flex;flex-direction:column;gap:12px}
  .toolbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:10px 12px;border:1.5px solid var(--skin-rule);border-radius:10px;background:color-mix(in srgb,var(--skin-fill) 25%,var(--skin-paper))}
  .sliders{display:flex;flex-wrap:wrap;gap:12px;align-items:center;font-size:12px}
  .sliders label{display:flex;flex-direction:column;gap:2px;min-width:130px;color:var(--skin-soft)}
  .canvas-box{position:relative;border:1.5px solid var(--skin-rule);border-radius:12px;background:color-mix(in srgb,var(--skin-paper) 65%,#ffffff);padding:12px;overflow:auto}
  .canvas-box svg{display:block;width:100%;height:auto;min-width:340px}
  .node-g{cursor:pointer}
  .node-g.selected .sel-ring{opacity:1}
  .sel-ring{opacity:0;transition:opacity .15s}
  .pin-g{cursor:pointer}
  .pin-g:hover .pin-shape{stroke-width:2.5}
  .thread-popover{border:2px solid var(--skin-accent);border-radius:10px;background:var(--skin-paper);padding:10px 12px;box-shadow:0 6px 20px rgba(0,0,0,.1);font-size:12.5px}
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
    <div class="canvas-box" id="stage"></div>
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

  var history = [initSim()];
  var cursor = 0;
  var playing = true;
  function buildAhead(target){
    while (history.length <= target) {
      history.push(stepSim(history[history.length - 1], 0.25));
    }
  }
  buildAhead(40);
  var simTimer = setInterval(function(){
    if (!playing) return;
    if (cursor < 40) cursor += 1; else cursor = 0;
    renderStageOnly();
  }, 650);

  function save(){ try { localStorage.setItem(storageKey, JSON.stringify(nudges)); } catch (e) {} }

  function nodePositions(){
    var nodes = doc.payload.nodes;
    var pos = {};
    if (skin.layoutMode === 'flow-lr') {
      var colW = 225, padX = 24, padY = 42;
      nodes.forEach(function(n, idx){
        var col = idx % 3, row = Math.floor(idx / 3);
        pos[n.id] = { x: padX + col * colW, y: padY + row * 175, w: 180, h: 90 };
      });
      return { pos: pos, vw: Math.max(720, padX * 2 + 3 * colW), vh: Math.max(390, padY + Math.ceil(nodes.length / 3) * 185) };
    }
    var y = 30;
    nodes.forEach(function(n, idx){
      var x = (idx % 2 === 0) ? 38 : 260;
      pos[n.id] = { x: x, y: y, w: 180, h: 90 };
      y += 128;
    });
    return { pos: pos, vw: 520, vh: y + 36 };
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
        return '<div class="card' + (selected.id === n.id ? ' sel' : '') + '" data-sel-type="node" data-sel-id="' + esc(n.id) + '"><strong>' + esc(nodeLabel(n)) + '</strong> <span class="badge">' + esc(n.archetype || n.kind) + ' · ' + esc(mk) + ' · ' + lvl + '</span><div class="sub">' + esc(n.id) + ' — ' + esc(nodeSub(n)) + '</div></div>';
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
        '<text x="0" y="' + (m.shape === 'triangle' ? 4 : 4) + '" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--skin-ink)">' + esc(m.glyph) + '</text>' +
        countBadge + '</g>';
    }

    var geom = nodePositions();
    var edgeSvg = doc.payload.edges.map(function(e){
      var a = geom.pos[e.from], b = geom.pos[e.to];
      if (!a || !b) return '';
      var x1 = a.x + a.w / 2, y1 = a.y + a.h / 2;
      var x2 = b.x + b.w / 2, y2 = b.y + b.h / 2;
      var isBack = y2 < y1 || (skin.layoutMode === 'flow-lr' && x2 < x1);
      var cx = isBack ? (skin.layoutMode === 'flow-lr' ? (x1 + x2) / 2 : Math.max(x1, x2) + 125) : (x1 + x2) / 2;
      var cy = isBack ? (skin.layoutMode === 'flow-lr' ? Math.max(y1, y2) + 95 : (y1 + y2) / 2) : (y1 + y2) / 2;
      var mk = markFor(e, true);
      var st = inkStyles[mk] || inkStyles.gap;
      var isSig = e.meta && e.meta.isSignal;
      var stroke = isSig ? 'var(--skin-accent)' : (mk === 'gap' ? 'var(--skin-soft)' : 'var(--skin-primary)');
      var dash = st.dash === 'none' ? '' : ' stroke-dasharray="' + esc(st.dash) + '"';
      var animCls = (!isSig && mk !== 'gap') ? ' class="flow-anim"' : '';
      var lx = (x1 + 2 * cx + x2) / 4, ly = (y1 + 2 * cy + y2) / 4;
      var edgeGroups = groupByAction(nudgesForTarget(e.id));
      var edgePins = edgeGroups.map(function(g, idx){
        return pinShapeSvg(g.action, g.count, 'edge', e.id, lx + 26 + idx * 26, ly - 10);
      }).join('');
      return '<g data-sel-type="edge" data-sel-id="' + esc(e.id) + '" style="cursor:pointer">' +
        '<path d="M' + x1 + ' ' + y1 + ' Q' + cx + ' ' + cy + ' ' + x2 + ' ' + y2 + '" fill="none" stroke="' + stroke + '" stroke-width="' + st.width + '" stroke-linecap="round"' + dash + animCls + '/>' +
        '<text x="' + lx + '" y="' + (ly - 4) + '" text-anchor="middle" font-size="10.5" fill="var(--skin-ink)" style="paint-order:stroke;stroke:var(--skin-paper);stroke-width:3">' + esc(edgeLabel(e)) + '</text>' +
        edgePins + '</g>';
    }).join('');

    var nodeSvg = doc.payload.nodes.map(function(n){
      var p = geom.pos[n.id];
      var arch = n.archetype || 'entity';
      var glyph = (skin.archetypes && skin.archetypes[arch] && skin.archetypes[arch].svgBody) ||
        '<rect x="16" y="16" width="148" height="58" rx="10" fill="var(--skin-fill)" fill-opacity="0.3" stroke="var(--skin-primary)" stroke-width="2"/>';
      var lvl = state.stocks[n.id] || 0;
      var cap = state.caps[n.id] || 100;
      var ratio = Math.max(0.03, Math.min(1, lvl / cap));
      var fillW = Math.round(ratio * 136);
      var mk = markFor(n, false);
      var st = inkStyles[mk] || inkStyles.gap;
      var selCls = 'node-g' + (selected.id === n.id ? ' selected' : '');
      var nodeGroups = groupByAction(nudgesForTarget(n.id));
      var nodePins = nodeGroups.map(function(g, idx){
        return pinShapeSvg(g.action, g.count, 'node', n.id, 166 - idx * 26, 12);
      }).join('');
      return '<g class="' + selCls + '" transform="translate(' + p.x + ',' + p.y + ')" data-sel-type="node" data-sel-id="' + esc(n.id) + '">' +
        '<rect class="sel-ring" x="-6" y="-6" width="192" height="106" rx="14" fill="none" stroke="var(--skin-accent)" stroke-width="2.5" stroke-dasharray="6 4"/>' +
        glyph +
        '<rect x="22" y="72" width="136" height="6" rx="3" fill="var(--skin-rule)" fill-opacity="0.45"/>' +
        '<rect x="22" y="72" width="' + fillW + '" height="6" rx="3" fill="var(--skin-primary)" fill-opacity="' + Math.max(0.35, st.fillOpacity) + '"/>' +
        '<text x="90" y="42" text-anchor="middle" font-size="13" font-weight="800" fill="var(--skin-ink)" style="font-family:var(--skin-font-display)">' + esc(nodeLabel(n)) + '</text>' +
        '<text x="90" y="59" text-anchor="middle" font-size="10" fill="var(--skin-soft)">' + esc(Math.round(lvl)) + ' / ' + esc(cap) + ' · ' + esc(mk) + '</text>' +
        '<text x="90" y="96" text-anchor="middle" font-size="10" fill="var(--skin-soft)">' + esc(nodeSub(n).slice(0, 48)) + '</text>' +
        nodePins + '</g>';
    }).join('');

    stage.innerHTML = '<svg viewBox="0 0 ' + geom.vw + ' ' + geom.vh + '" role="img" aria-label="' + esc(tLoc(skin.title)) + '">' + edgeSvg + nodeSvg + '</svg>';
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

    document.getElementById('legend').innerHTML =
      '<strong>' + esc(ui('legend', 'Epistemic Marks')) + ':</strong> ' +
      ['measured', 'reported', 'estimated', 'modelled', 'gap'].map(function(k){
        var st = inkStyles[k];
        var lbl = (skin.epistemicLabels && skin.epistemicLabels[k] && tLoc(skin.epistemicLabels[k])) || st.defaultLabel;
        var dash = st.dash === 'none' ? '' : ' stroke-dasharray="' + esc(st.dash) + '"';
        return '<span class="legend-item"><svg width="36" height="10" viewBox="0 0 36 10"><line x1="1" y1="5" x2="35" y2="5" stroke="var(--skin-ink)" stroke-width="' + st.width + '"' + dash + '/></svg>' + esc(lbl) + '</span>';
      }).join('');

    var chg = Array.isArray(doc.envelope.meta && doc.envelope.meta.changeLog) ? doc.envelope.meta.changeLog : [];
    var tp = document.getElementById('timelinePanel');
    if (chg.length > 0) {
      tp.style.display = 'block';
      var wc = chg.filter(function(x){ return x.kind === 'world_changed'; });
      var cr = chg.filter(function(x){ return x.kind === 'correction'; });
      tp.innerHTML = '<h3>' + esc(ui('timeline', 'World Changed vs. Corrections')) + '</h3><div class="chg-grid">' +
        '<div class="chg-box"><strong>world_changed (' + wc.length + ')</strong>' + wc.map(function(x){ return '<div class="sub">' + esc(x.validDate) + ' — ' + esc(tLoc(x.summary)) + '</div>'; }).join('') + '</div>' +
        '<div class="chg-box corr"><strong>correction (' + cr.length + ')</strong>' + cr.map(function(x){ return '<div class="sub">' + esc(x.validDate) + ' — ' + esc(tLoc(x.summary)) + '</div>'; }).join('') + '</div></div>';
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
