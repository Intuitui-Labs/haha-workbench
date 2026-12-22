import type { LayoutDoc } from '../core/envelope.js';
import type { NudgeDoc } from '../core/nudges.js';
import type { AnyHahaDoc } from '../core/payloads.js';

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

/**
 * Emits a lean, zero-dependency, self-contained interactive HTML snapshot.
 * Users can open it on any device (desktop or phone), inspect nodes/rows/entities,
 * leave ID-anchored comments/nudges, and copy the Nudge Bundle straight back to an agent.
 */
export function exportStandaloneHtml(
  doc: AnyHahaDoc,
  layout: LayoutDoc | null,
  nudges: NudgeDoc
): string {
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
