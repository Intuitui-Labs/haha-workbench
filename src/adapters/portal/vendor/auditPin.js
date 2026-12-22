/**
 * Right-Click Contextual Comment Bubble & Bidirectional Note Threads.
 *
 * Reusable in any locally run web app (zero dependencies):
 *   import { initAuditPin } from './auditPin.js';
 *   initAuditPin(); // Sovereign Portal mode (same-origin /api/portal/notes + localStorage drafts)
 *   initAuditPin({ apiBase: 'http://localhost:4242', storagePrefix: 'myapp.notes' });
 *   initAuditPin({ apiBase: null, storagePrefix: 'myapp.notes' }); // pure localStorage mode
 *
 * Features:
 * - Right-click any element (Shift+Right-click or form inputs keep native browser menu)
 *   to open an anchored comment bubble carrying full context:
 *   view, section/heading, selector, data-path/data-name/href, snippet, font/size, APCA |Lc|.
 * - Draft auto-save (localStorage) for Add comment, Edit, and Reply — persists across close/reload.
 * - Automatic localStorage fallback if the notes backend is unreachable.
 * - Bidirectional links: drawer "Jump" scrolls & highlights; annotated elements show dot markers.
 * - Edit (preserving prior text in history[]), Reply threads (replies[]), and Delete.
 */

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function simpleHash(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function parseRgb(str) {
  const m = String(str || '').match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i);
  if (!m) return null;
  return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
}

function rgbToHex({ r, g, b }) {
  const h = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

function estimateApcaLc(fg, bg) {
  if (!fg || !bg) return null;
  const srgbToY = ({ r, g, b }) =>
    0.2126729 * Math.pow(r / 255, 2.4) +
    0.7151522 * Math.pow(g / 255, 2.4) +
    0.0721750 * Math.pow(b / 255, 2.4);
  let txtY = srgbToY(fg);
  let bgY = srgbToY(bg);
  if (txtY < 0.022) txtY += Math.pow(0.022 - txtY, 1.414);
  if (bgY < 0.022) bgY += Math.pow(0.022 - bgY, 1.414);
  if (Math.abs(bgY - txtY) < 0.0005) return 0;
  let lc;
  if (bgY > txtY) {
    lc = (Math.pow(bgY, 0.56) - Math.pow(txtY, 0.57)) * 1.14;
    return Math.abs(lc < 0.1 ? 0 : (lc - 0.027) * 100);
  }
  lc = (Math.pow(bgY, 0.65) - Math.pow(txtY, 0.62)) * 1.14;
  return Math.abs(lc > -0.1 ? 0 : (lc + 0.027) * 100);
}

function getEffectiveBackground(el) {
  let cur = el;
  while (cur && cur.nodeType === 1) {
    const bg = parseRgb(getComputedStyle(cur).backgroundColor);
    if (bg && bg.a > 0.85) return bg;
    cur = cur.parentElement;
  }
  return parseRgb(getComputedStyle(document.body).backgroundColor);
}

function getActiveViewId() {
  const portalTab = document.querySelector('#main-nav-tabs .tab-btn.active')?.dataset.tab;
  if (portalTab) return portalTab;
  const pathPart = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  const hashPart = (window.location.hash || '').replace(/^#/, '');
  return hashPart ? `${pathPart}#${hashPart}` : pathPart;
}

function findNearestSectionLabel(el) {
  const activeSub = document.querySelector('#deps-content [role="tab"][aria-selected="true"]')?.textContent?.trim();
  const details = el.closest('details');
  const summary = details?.querySelector('summary')?.textContent?.replace(/\s+/g, ' ').trim();
  const section = el.closest('section, article, main');
  const heading = section?.querySelector('h1, h2, h3')?.textContent?.trim();
  const mainHeading = document.querySelector('.tab-view-container:not([style*="display: none"]) h1, .tab-view-container:not([style*="display: none"]) h2, main h1, h1')?.textContent?.trim();
  return [activeSub, heading || summary || mainHeading].filter(Boolean).join(' › ').slice(0, 80);
}

function findDataRef(el) {
  const host = el.closest('[data-path], [data-name], [data-tab], [data-testid], a[href]');
  if (!host) return '';
  if (host.dataset.path) return `path:${host.dataset.path}`;
  if (host.dataset.name) return `pkg:${host.dataset.name}`;
  if (host.dataset.tab) return `tab:${host.dataset.tab}`;
  if (host.dataset.testid) return `testid:${host.dataset.testid}`;
  if (host.getAttribute('href')) return `href:${host.getAttribute('href').slice(0, 80)}`;
  return '';
}

function describeElement(el) {
  const tag = el.tagName.toLowerCase();
  const id = el.id ? `#${el.id}` : '';
  const cls = typeof el.className === 'string' && el.className.trim()
    ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}`
    : '';
  const text = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90);
  const cs = getComputedStyle(el);
  const fg = parseRgb(cs.color);
  const bg = getEffectiveBackground(el);
  const lc = estimateApcaLc(fg, bg);
  const fontFamily = (cs.fontFamily || '').split(',')[0].replace(/['"]/g, '').trim();
  return {
    view: getActiveViewId(),
    section: findNearestSectionLabel(el),
    target: `${tag}${id}${cls}`,
    dataRef: findDataRef(el),
    snippet: text,
    typography: {
      font: fontFamily,
      size: cs.fontSize,
      weight: cs.fontWeight,
      fg: fg ? rgbToHex(fg) : null,
      bg: bg ? rgbToHex(bg) : null,
      apcaLc: lc !== null ? Math.round(lc) : null,
    },
  };
}

function findElementForNote(note) {
  const container = document.getElementById(`view-${note.view}`) || document;
  if (note.dataRef?.startsWith('path:')) {
    const hit = container.querySelector(`[data-path="${CSS.escape(note.dataRef.slice(5))}"]`);
    if (hit) return hit;
  }
  if (note.dataRef?.startsWith('pkg:')) {
    const hit = container.querySelector(`[data-name="${CSS.escape(note.dataRef.slice(4))}"]`);
    if (hit) return hit;
  }
  if (note.dataRef?.startsWith('testid:')) {
    const hit = container.querySelector(`[data-testid="${CSS.escape(note.dataRef.slice(7))}"]`);
    if (hit) return hit;
  }
  if (note.target) {
    try {
      const candidates = [...container.querySelectorAll(note.target)];
      if (note.snippet) {
        const snipLow = note.snippet.toLowerCase().slice(0, 24);
        const exact = candidates.find((el) => (el.textContent || '').replace(/\s+/g, ' ').toLowerCase().includes(snipLow));
        if (exact) return exact;
      }
      if (candidates[0]) return candidates[0];
    } catch {}
  }
  return null;
}

function formatNoteLine(n) {
  const loc = [n.view, n.section].filter(Boolean).join(' › ');
  const ref = n.dataRef ? ` [${n.dataRef}]` : '';
  const typo = n.typography ? ` (${n.typography.font} ${n.typography.size}, Lc ${n.typography.apcaLc ?? '?'})` : '';
  const snip = n.snippet ? ` "${n.snippet}"` : '';
  const replies = (n.replies || []).map((r) => `  ↳ ${r.author}: ${r.text}`).join('\n');
  return `- [${loc}] ${n.target}${ref}${typo}${snip}: ${n.comment}${replies ? `\n${replies}` : ''}`;
}

function createStorage(key, fallback) {
  const read = () => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  };
  const write = (val) => {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  };
  return { read, write };
}

function draftKeyForComment(info) {
  return `comment:${info.view}:${info.target}:${simpleHash(`${info.dataRef}|${info.snippet}`)}`;
}

const STANDALONE_BTN_CSS = 'cursor:pointer; border:1px solid var(--border, #d6d0c4); background:transparent; color:var(--text, #14171a); font-family:var(--font-sans, system-ui, sans-serif); font-size:var(--text-sm, 0.875rem); font-weight:var(--weight-nav, 500); padding:0.35rem 0.75rem;';
const PRIMARY_BTN_CSS = 'cursor:pointer; border:1px solid var(--accent, #035388); background:var(--accent, #035388); color:var(--bg, #faf8f5); font-family:var(--font-sans, system-ui, sans-serif); font-size:var(--text-sm, 0.875rem); font-weight:var(--weight-nav, 500); padding:0.35rem 0.75rem;';
const INPUT_CSS = 'width:100%; box-sizing:border-box; border:1px solid var(--border, #d6d0c4); background:var(--bg, #faf8f5); color:var(--text, #14171a); font-family:var(--font-sans, system-ui, sans-serif); padding:0.45rem 0.6rem;';

export function initAuditPin({ apiBase = '', storagePrefix = 'portal.auditPin', author = 'owner', replyAuthor = author } = {}) {
  if (document.getElementById('audit-pin-root')) return;

  const useServer = apiBase !== null;
  const endpoint = useServer ? `${String(apiBase).replace(/\/$/, '')}/api/portal/notes` : null;
  const notesStore = createStorage(`${storagePrefix}.notes`, []);
  const draftsStore = createStorage(`${storagePrefix}.drafts`, {});

  let notes = [];
  let storageMode = useServer ? 'server' : 'local';
  let activeProjectName = '';
  if (useServer && apiBase === '') {
    fetch('/api/portal/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => { if (cfg?.name) activeProjectName = cfg.name; })
      .catch(() => {});
  }
  let bubble = null;
  let listOpen = false;
  let highlightBox = null;
  let markersLayer = null;

  const getDraft = (key) => {
    const all = draftsStore.read();
    return typeof all?.[key] === 'string' ? all[key] : '';
  };

  const setDraft = (key, value) => {
    const all = { ...(draftsStore.read() || {}) };
    if (String(value || '').trim().length > 0) {
      all[key] = value;
    } else {
      delete all[key];
    }
    draftsStore.write(all);
  };

  const clearDraft = (key) => {
    const all = { ...(draftsStore.read() || {}) };
    if (key in all) {
      delete all[key];
      draftsStore.write(all);
    }
  };

  const loadLocalNotes = () => {
    const arr = notesStore.read();
    return Array.isArray(arr) ? arr : [];
  };

  const saveLocalNotes = (next) => {
    notes = next;
    notesStore.write(next);
    return next;
  };

  const apiLoad = async () => {
    if (!endpoint) {
      storageMode = 'local';
      return loadLocalNotes();
    }
    try {
      const res = await fetch(endpoint);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      storageMode = 'server';
      return Array.isArray(d.notes) ? d.notes : [];
    } catch {
      storageMode = 'local';
      return loadLocalNotes();
    }
  };

  const apiCreate = async (payload) => {
    if (endpoint && storageMode !== 'local') {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const d = await res.json();
        if (Array.isArray(d.notes)) return d.notes;
      } catch {
        storageMode = 'local';
      }
    }
    const created = {
      id: `note_${Date.now()}`,
      at: new Date().toISOString(),
      ...payload,
    };
    return saveLocalNotes([created, ...loadLocalNotes()]);
  };

  const apiPatch = async (payload) => {
    if (endpoint && storageMode !== 'local') {
      try {
        const res = await fetch(endpoint, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const d = await res.json();
        if (Array.isArray(d.notes)) return d.notes;
      } catch {
        storageMode = 'local';
      }
    }
    const list = loadLocalNotes();
    const idx = list.findIndex((n) => n.id === payload.id);
    if (idx >= 0) {
      const cur = list[idx];
      const now = new Date().toISOString();
      const next = { ...cur, editedAt: now };
      if (typeof payload.comment === 'string' && payload.comment !== cur.comment) {
        next.history = [...(cur.history || []), { at: cur.editedAt || cur.at, comment: cur.comment }];
        next.comment = payload.comment;
      }
      if (payload.replyId && typeof payload.replyAuthor === 'string' && payload.replyAuthor.trim()) {
        next.replies = (cur.replies || []).map((r) =>
          r.id === payload.replyId ? { ...r, author: payload.replyAuthor.trim() } : r
        );
      }
      if (typeof payload.reply === 'string' && payload.reply.trim()) {
        next.replies = [
          ...(cur.replies || []),
          { id: `rep_${Date.now()}`, at: now, author: payload.author || replyAuthor || author, text: payload.reply.trim() },
        ];
      }
      list[idx] = next;
    }
    return saveLocalNotes(list);
  };

  const apiDelete = async (id) => {
    if (endpoint && storageMode !== 'local') {
      try {
        const res = await fetch(`${endpoint}?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const d = await res.json();
        if (Array.isArray(d.notes)) return d.notes;
      } catch {
        storageMode = 'local';
      }
    }
    return saveLocalNotes(loadLocalNotes().filter((n) => n.id !== id));
  };

  const root = document.createElement('div');
  root.id = 'audit-pin-root';
  root.style.cssText = 'position:fixed; bottom:1.25rem; right:1.25rem; z-index:900; display:flex; align-items:center; gap:0.5rem;';
  root.innerHTML = `
    <button type="button" id="audit-pin-list-btn" style="display:none; ${STANDALONE_BTN_CSS} background:var(--surface, #f2eee8); padding:0.45rem 0.85rem; box-shadow:var(--shadow, 0 8px 24px rgba(0,0,0,0.12));" aria-expanded="false" aria-label="View saved UI notes">Notes (0)</button>
  `;
  document.body.appendChild(root);

  markersLayer = document.createElement('div');
  markersLayer.id = 'audit-note-markers';
  markersLayer.style.cssText = 'position:fixed; inset:0; pointer-events:none; z-index:850;';
  document.body.appendChild(markersLayer);

  const listBtn = document.getElementById('audit-pin-list-btn');

  const syncButtons = () => {
    const hasDrafts = Object.keys(draftsStore.read() || {}).length > 0;
    listBtn.style.display = notes.length > 0 || hasDrafts ? 'inline-flex' : 'none';
    listBtn.textContent = hasDrafts && notes.length === 0 ? 'Notes (draft)' : `Notes (${notes.length})`;
  };

  const clearHighlight = () => {
    highlightBox?.remove();
    highlightBox = null;
  };

  const closeBubble = () => {
    bubble?.remove();
    bubble = null;
    listOpen = false;
    listBtn.setAttribute('aria-expanded', 'false');
    clearHighlight();
    syncButtons();
  };

  const showHighlight = (el) => {
    clearHighlight();
    const r = el.getBoundingClientRect();
    highlightBox = document.createElement('div');
    highlightBox.setAttribute('aria-hidden', 'true');
    highlightBox.style.cssText = `
      position:fixed; left:${Math.max(0, r.left - 2)}px; top:${Math.max(0, r.top - 2)}px;
      width:${Math.max(4, r.width + 4)}px; height:${Math.max(4, r.height + 4)}px;
      border:2px solid var(--accent, #035388); pointer-events:none; z-index:950;
    `;
    document.body.appendChild(highlightBox);
  };

  /** Bidirectional element -> drawer dots on the active view. */
  const renderMarkers = () => {
    if (!markersLayer) return;
    markersLayer.innerHTML = '';
    const activeView = getActiveViewId();
    const viewNotes = notes.filter((n) => n.view === activeView);
    for (const n of viewNotes) {
      const el = findElementForNote(n);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.bottom < 0 || r.top > window.innerHeight) continue;
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', `Open note: ${n.comment.slice(0, 40)}`);
      dot.title = n.comment;
      dot.style.cssText = `
        position:fixed; left:${Math.min(window.innerWidth - 16, Math.max(4, r.right - 6))}px;
        top:${Math.min(window.innerHeight - 16, Math.max(4, r.top - 6))}px;
        width:12px; height:12px; border-radius:50%; border:2px solid var(--bg, #faf8f5);
        background:var(--accent, #035388); cursor:pointer; pointer-events:auto; padding:0;
      `;
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        openNotesList(n.id);
      });
      markersLayer.appendChild(dot);
    }
  };

  const jumpToNote = (note) => {
    const tabBtn = document.querySelector(`#main-nav-tabs .tab-btn[data-tab="${note.view}"]`);
    if (tabBtn && !tabBtn.classList.contains('active')) tabBtn.click();
    setTimeout(() => {
      const el = findElementForNote(note);
      if (!el) return;
      const details = el.closest('details');
      if (details) details.open = true;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => {
        showHighlight(el);
        renderMarkers();
        setTimeout(clearHighlight, 1800);
      }, 220);
    }, 120);
  };

  const openCommentBubble = (el, clientX, clientY) => {
    closeBubble();
    const info = describeElement(el);
    const draftKey = draftKeyForComment(info);
    const restoredDraft = getDraft(draftKey);
    showHighlight(el);

    const lowContrast = info.typography.apcaLc !== null && info.typography.apcaLc < 60;
    const width = 348;
    const left = Math.max(12, Math.min(window.innerWidth - width - 12, clientX + 10));
    const top = Math.max(12, Math.min(window.innerHeight - 310, clientY + 10));

    bubble = document.createElement('div');
    bubble.id = 'audit-comment-bubble';
    bubble.setAttribute('role', 'dialog');
    bubble.setAttribute('aria-label', 'Add UI comment');
    bubble.style.cssText = `
      position:fixed; left:${left}px; top:${top}px; width:${width}px; z-index:1000;
      background:var(--panel-bg, #faf8f5); color:var(--text, #14171a); border:1px solid var(--border, #d6d0c4);
      box-shadow:var(--shadow, 0 12px 32px rgba(0,0,0,0.16)); padding:0.95rem 1rem; font-family:var(--font-sans, system-ui, sans-serif);
      display:flex; flex-direction:column; gap:0.65rem;
    `;
    bubble.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:baseline;">
        <strong style="font-family:var(--font-display, Georgia, serif); font-size:var(--text-lg, 1.15rem); font-weight:var(--weight-nav, 500);">Add comment</strong>
        <button type="button" id="acb-close" aria-label="Close comment bubble" style="background:transparent; border:0; color:var(--text-muted, #5c6670); cursor:pointer; font-size:var(--text-lg, 1.2rem); width:28px; height:28px; padding:0;">×</button>
      </div>
      <div style="font-size:var(--text-sm, 0.875rem); color:var(--text-secondary, #4b5563); line-height:var(--leading-sm, 1.45); border-bottom:1px solid var(--border-subtle, #e6e0d6); padding-bottom:0.5rem;">
        <div><strong>${esc(info.view)}</strong>${info.section ? ` › ${esc(info.section)}` : ''}</div>
        <div style="font-family:var(--font-mono, ui-monospace, monospace); font-size:var(--text-sm, 0.875rem); color:var(--text-muted, #5c6670); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(info.target)}${info.dataRef ? ` · ${esc(info.dataRef)}` : ''}</div>
        ${info.snippet ? `<div style="color:var(--text-muted, #5c6670); font-style:italic; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">“${esc(info.snippet)}”</div>` : ''}
        <div style="margin-top:0.2rem; display:flex; gap:0.6rem; align-items:center;">
          <span>${esc(info.typography.font)} ${esc(info.typography.size)}</span>
          ${info.typography.apcaLc !== null ? `<span style="color:${lowContrast ? 'var(--danger, #a61b1b)' : 'var(--success, #166534)'}; font-weight:var(--weight-nav-active, 600);">Lc ${info.typography.apcaLc}${lowContrast ? ' low' : ''}</span>` : ''}
          ${storageMode === 'local' ? `<span style="margin-left:auto; font-size:var(--text-sm, 0.875rem); color:var(--text-muted, #5c6670);">local</span>` : ''}
        </div>
      </div>
      <label for="acb-text" style="position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0,0,0,0);">Comment</label>
      <textarea id="acb-text" rows="3" placeholder="Comment… (Ctrl+Enter saves)" style="${INPUT_CSS} resize:vertical; font-size:var(--text-base, 0.95rem);"></textarea>
      <div id="acb-draft-row" style="display:${restoredDraft ? 'flex' : 'none'}; justify-content:space-between; align-items:center; font-size:var(--text-sm, 0.875rem); color:var(--text-muted, #5c6670);">
        <span>Draft restored</span>
        <button type="button" id="acb-discard" style="background:transparent; border:0; padding:0; color:var(--danger, #a61b1b); cursor:pointer; font-size:var(--text-sm, 0.875rem); font-family:inherit;">Discard</button>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
        <span style="font-size:var(--text-sm, 0.875rem); color:var(--text-muted, #5c6670);">Shift+Right-click: menu</span>
        <div style="display:flex; gap:0.45rem;">
          <button type="button" id="acb-cancel" style="${STANDALONE_BTN_CSS}">Cancel</button>
          <button type="button" id="acb-save" style="${PRIMARY_BTN_CSS}">Save</button>
        </div>
      </div>
    `;
    document.body.appendChild(bubble);

    const textarea = document.getElementById('acb-text');
    const draftRow = document.getElementById('acb-draft-row');
    if (textarea) {
      textarea.value = restoredDraft;
      textarea.focus();
      textarea.setSelectionRange(textarea.value.length, textarea.value.length);
      textarea.addEventListener('input', () => {
        setDraft(draftKey, textarea.value);
        if (draftRow) draftRow.style.display = textarea.value.trim() ? 'flex' : 'none';
        if (draftRow && textarea.value.trim()) {
          const label = draftRow.querySelector('span');
          if (label) label.textContent = 'Draft saved';
        }
      });
    }

    document.getElementById('acb-discard')?.addEventListener('click', () => {
      clearDraft(draftKey);
      if (textarea) {
        textarea.value = '';
        textarea.focus();
      }
      if (draftRow) draftRow.style.display = 'none';
    });

    const submit = async () => {
      const comment = textarea?.value?.trim() || '';
      if (!comment) { textarea?.focus(); return; }
      notes = await apiCreate({ ...info, comment });
      clearDraft(draftKey);
      syncButtons();
      closeBubble();
      renderMarkers();
    };

    document.getElementById('acb-close')?.addEventListener('click', closeBubble);
    document.getElementById('acb-cancel')?.addEventListener('click', closeBubble);
    document.getElementById('acb-save')?.addEventListener('click', submit);
    textarea?.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); submit(); }
    });
  };

  const openNotesList = (focusId = null) => {
    if (listOpen && !focusId) { closeBubble(); return; }
    closeBubble();
    listOpen = true;
    listBtn.setAttribute('aria-expanded', 'true');

    const allDrafts = draftsStore.read() || {};
    const pendingCommentDrafts = Object.keys(allDrafts).filter((k) => k.startsWith('comment:')).length;

    bubble = document.createElement('div');
    bubble.id = 'audit-notes-list';
    bubble.setAttribute('role', 'dialog');
    bubble.setAttribute('aria-label', 'Saved UI notes');
    bubble.style.cssText = `
      position:fixed; bottom:4.25rem; right:1.25rem; width:min(440px, calc(100vw - 2.5rem)); max-height:68vh;
      overflow-y:auto; z-index:1000; background:var(--panel-bg, #faf8f5); color:var(--text, #14171a);
      border:1px solid var(--border, #d6d0c4); box-shadow:var(--shadow, 0 12px 32px rgba(0,0,0,0.16)); padding:1rem; font-family:var(--font-sans, system-ui, sans-serif);
    `;
    bubble.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border, #d6d0c4); padding-bottom:0.6rem; margin-bottom:0.6rem;">
        <div>
          <strong style="font-family:var(--font-display, Georgia, serif); font-size:var(--text-lg, 1.2rem); font-weight:var(--weight-nav, 500);">Notes (${notes.length})</strong>
          ${activeProjectName ? `<span style="font-size:var(--text-sm, 0.875rem); color:var(--text-muted, #5c6670); margin-left:0.45rem;">· ${esc(activeProjectName)}</span>` : ''}
          ${storageMode === 'local' ? `<span style="font-size:var(--text-sm, 0.875rem); color:var(--text-muted, #5c6670); margin-left:0.4rem;">local</span>` : ''}
        </div>
        <div style="display:flex; gap:0.4rem;">
          <button type="button" id="anl-copy" style="${PRIMARY_BTN_CSS} min-height:34px; padding:0.25rem 0.7rem;">Copy all</button>
          <button type="button" id="anl-close" aria-label="Close notes list" style="background:transparent; border:0; color:var(--text-muted, #5c6670); cursor:pointer; font-size:var(--text-lg, 1.2rem); width:30px; height:30px; padding:0;">×</button>
        </div>
      </div>
      ${pendingCommentDrafts > 0 ? `<div style="font-size:var(--text-sm, 0.875rem); color:var(--text-muted, #5c6670); padding-bottom:0.5rem; margin-bottom:0.5rem; border-bottom:1px solid var(--border-subtle, #e6e0d6);">${pendingCommentDrafts} unsaved comment draft${pendingCommentDrafts > 1 ? 's' : ''} — right-click the element to resume.</div>` : ''}
      ${notes.length === 0 ? `<div style="font-size:var(--text-sm, 0.875rem); color:var(--text-muted, #5c6670);">Right-click anywhere on the page to add a comment.</div>` : ''}
      ${notes.map((n) => {
        const editDraft = getDraft(`edit:${n.id}`);
        const replyDraft = getDraft(`reply:${n.id}`);
        const editOpen = editDraft.trim().length > 0;
        const replyOpen = replyDraft.trim().length > 0;
        return `
        <div data-note-card="${esc(n.id)}" style="display:flex; flex-direction:column; align-items:stretch; gap:0.35rem; padding:0.65rem ${focusId === n.id ? '0.65rem' : '0'}; border-bottom:1px solid var(--border-subtle, #e6e0d6); ${focusId === n.id ? 'background:var(--surface, #f2eee8);' : ''}">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; font-size:var(--text-sm, 0.875rem); color:var(--text-muted, #5c6670);">
            <button type="button" class="anl-jump" data-id="${esc(n.id)}" style="background:transparent; border:0; padding:0; min-height:24px; color:var(--accent, #035388); text-align:left; font-size:var(--text-sm, 0.875rem); cursor:pointer; font-family:inherit;">
              ${esc(n.view)}${n.section ? ` › ${esc(n.section)}` : ''} ↗
            </button>
            <div style="display:flex; gap:0.5rem;">
              <button type="button" class="anl-edit" data-id="${esc(n.id)}" style="background:transparent; border:0; padding:0; min-height:24px; font-size:var(--text-sm, 0.875rem); color:var(--text-secondary, #4b5563); cursor:pointer; font-family:inherit;">Edit</button>
              <button type="button" class="anl-reply-toggle" data-id="${esc(n.id)}" style="background:transparent; border:0; padding:0; min-height:24px; font-size:var(--text-sm, 0.875rem); color:var(--text-secondary, #4b5563); cursor:pointer; font-family:inherit;">Reply${(n.replies || []).length ? ` (${n.replies.length})` : ''}</button>
              <button type="button" class="anl-del" data-id="${esc(n.id)}" style="background:transparent; border:0; padding:0; min-height:24px; font-size:var(--text-sm, 0.875rem); color:var(--danger, #a61b1b); cursor:pointer; font-family:inherit;">Delete</button>
            </div>
          </div>
          <div class="anl-comment-text" style="font-size:var(--text-base, 0.95rem); color:var(--text, #14171a);">${esc(n.comment)}</div>
          <div style="font-size:var(--text-sm, 0.875rem); color:var(--text-muted, #5c6670); font-family:var(--font-mono, ui-monospace, monospace);">${esc(n.target)}${n.typography ? ` · ${esc(n.typography.font)} ${esc(n.typography.size)} · Lc ${esc(n.typography.apcaLc ?? '?')}` : ''}</div>

          ${(n.replies || []).length > 0 ? `
            <div style="border-left:2px solid var(--border, #d6d0c4); padding-left:0.65rem; display:flex; flex-direction:column; gap:0.2rem; margin-top:0.2rem;">
              ${n.replies.map((r) => {
                const isAgent = String(r.author || '').toLowerCase() === 'agent';
                const nextRole = isAgent ? 'owner' : 'agent';
                return `<div style="font-size:var(--text-sm, 0.875rem); color:var(--text-secondary, #4b5563); display:flex; align-items:baseline; gap:0.35rem; flex-wrap:wrap;"><button type="button" class="anl-reply-role" data-id="${esc(n.id)}" data-reply-id="${esc(r.id)}" data-next-role="${nextRole}" title="Click to switch author to ${nextRole}" style="cursor:pointer; border:1px solid ${isAgent ? 'var(--accent, #035388)' : 'var(--border, #d6d0c4)'}; background:${isAgent ? 'var(--surface, #f2eee8)' : 'transparent'}; color:${isAgent ? 'var(--accent, #035388)' : 'var(--text, #14171a)'}; border-radius:4px; padding:0 0.35rem; font-size:0.72rem; font-weight:600; font-family:var(--font-mono, ui-monospace, monospace);">${esc(r.author)}</button><span>${esc(r.text)}</span></div>`;
              }).join('')}
            </div>
          ` : ''}

          ${(n.history || []).length > 0 ? `
            <details style="font-size:var(--text-sm, 0.875rem); color:var(--text-muted, #5c6670); margin-top:0.15rem;">
              <summary style="cursor:pointer;">Edited (${n.history.length} previous)</summary>
              ${n.history.slice().reverse().map((h) => `<div style="padding:0.15rem 0;">${esc((h.at || '').slice(0, 16))}: ${esc(h.comment)}</div>`).join('')}
            </details>
          ` : ''}

          <div class="anl-editor" data-id="${esc(n.id)}" style="display:${editOpen ? 'flex' : 'none'}; flex-direction:column; gap:0.4rem; margin-top:0.3rem;">
            <textarea class="anl-edit-input" data-id="${esc(n.id)}" rows="2" style="${INPUT_CSS} font-size:var(--text-sm, 0.875rem);">${esc(editOpen ? editDraft : n.comment)}</textarea>
            <div style="display:flex; gap:0.5rem; justify-content:space-between; align-items:center;">
              <span class="anl-edit-draft-cue" data-id="${esc(n.id)}" style="display:${editOpen ? 'inline-flex' : 'none'}; gap:0.45rem; font-size:var(--text-sm, 0.875rem); color:var(--text-muted, #5c6670);">
                <span>Draft restored</span>
                <button type="button" class="anl-edit-discard" data-id="${esc(n.id)}" style="background:transparent; border:0; padding:0; color:var(--danger, #a61b1b); cursor:pointer; font-size:var(--text-sm, 0.875rem); font-family:inherit;">Discard</button>
              </span>
              <button type="button" class="anl-edit-save" data-id="${esc(n.id)}" style="${PRIMARY_BTN_CSS} margin-left:auto; min-height:32px; padding:0.2rem 0.65rem;">Save edit</button>
            </div>
          </div>

          <div class="anl-reply-box" data-id="${esc(n.id)}" style="display:${replyOpen ? 'flex' : 'none'}; flex-direction:column; gap:0.3rem; margin-top:0.3rem;">
            <div style="display:flex; gap:0.4rem; align-items:center;">
              <select class="anl-reply-author" data-id="${esc(n.id)}" aria-label="Reply author" style="border:1px solid var(--border, #d6d0c4); background:var(--bg, #faf8f5); color:var(--text, #14171a); font-family:var(--font-mono, ui-monospace, monospace); font-size:0.78rem; min-height:34px; padding:0.2rem 0.35rem;">
                <option value="owner"${replyAuthor === 'owner' ? ' selected' : ''}>owner</option>
                <option value="agent"${replyAuthor === 'agent' ? ' selected' : ''}>agent</option>
              </select>
              <input type="text" class="anl-reply-input" data-id="${esc(n.id)}" value="${esc(replyDraft)}" placeholder="Add reply…" style="${INPUT_CSS} flex:1; min-height:34px; font-size:var(--text-sm, 0.875rem);" />
              <button type="button" class="anl-reply-save" data-id="${esc(n.id)}" style="${PRIMARY_BTN_CSS} min-height:34px; padding:0.2rem 0.65rem; width:auto;">Send</button>
            </div>
            <span class="anl-reply-draft-cue" data-id="${esc(n.id)}" style="display:${replyOpen ? 'inline-flex' : 'none'}; gap:0.45rem; font-size:var(--text-sm, 0.875rem); color:var(--text-muted, #5c6670);">
              <span>Draft restored</span>
              <button type="button" class="anl-reply-discard" data-id="${esc(n.id)}" style="background:transparent; border:0; padding:0; color:var(--danger, #a61b1b); cursor:pointer; font-size:var(--text-sm, 0.875rem); font-family:inherit;">Discard</button>
            </span>
          </div>
        </div>
      `;
      }).join('')}
    `;
    document.body.appendChild(bubble);

    if (focusId) {
      bubble.querySelector(`[data-note-card="${CSS.escape(focusId)}"]`)?.scrollIntoView({ block: 'nearest' });
    }

    document.getElementById('anl-close')?.addEventListener('click', closeBubble);
    document.getElementById('anl-copy')?.addEventListener('click', async (e) => {
      const payload = `UI audit notes:\n${notes.map(formatNoteLine).join('\n')}`;
      try { await navigator.clipboard.writeText(payload); e.target.textContent = 'Copied'; setTimeout(() => { e.target.textContent = 'Copy all'; }, 1400); } catch {}
    });
    bubble.querySelectorAll('.anl-jump').forEach((btn) =>
      btn.addEventListener('click', () => {
        const n = notes.find((x) => x.id === btn.dataset.id);
        if (n) { closeBubble(); jumpToNote(n); }
      })
    );
    bubble.querySelectorAll('.anl-edit').forEach((btn) =>
      btn.addEventListener('click', () => {
        const box = bubble.querySelector(`.anl-editor[data-id="${CSS.escape(btn.dataset.id)}"]`);
        if (box) {
          const open = box.style.display === 'flex';
          box.style.display = open ? 'none' : 'flex';
          if (!open) box.querySelector('.anl-edit-input')?.focus();
        }
      })
    );
    bubble.querySelectorAll('.anl-edit-input').forEach((input) => {
      const id = input.dataset.id;
      const cue = bubble.querySelector(`.anl-edit-draft-cue[data-id="${CSS.escape(id)}"]`);
      input.addEventListener('input', () => {
        const orig = notes.find((n) => n.id === id)?.comment ?? '';
        if (input.value !== orig && input.value.trim()) {
          setDraft(`edit:${id}`, input.value);
          if (cue) {
            cue.style.display = 'inline-flex';
            const label = cue.querySelector('span');
            if (label) label.textContent = 'Draft saved';
          }
        } else {
          clearDraft(`edit:${id}`);
          if (cue) cue.style.display = 'none';
        }
      });
      input.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          bubble.querySelector(`.anl-edit-save[data-id="${CSS.escape(id)}"]`)?.click();
        }
      });
    });
    bubble.querySelectorAll('.anl-edit-discard').forEach((btn) =>
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        clearDraft(`edit:${id}`);
        const orig = notes.find((n) => n.id === id)?.comment ?? '';
        const input = bubble.querySelector(`.anl-edit-input[data-id="${CSS.escape(id)}"]`);
        const cue = bubble.querySelector(`.anl-edit-draft-cue[data-id="${CSS.escape(id)}"]`);
        if (input) input.value = orig;
        if (cue) cue.style.display = 'none';
        syncButtons();
      })
    );
    bubble.querySelectorAll('.anl-edit-save').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const box = bubble.querySelector(`.anl-editor[data-id="${CSS.escape(id)}"]`);
        const comment = box?.querySelector('.anl-edit-input')?.value?.trim();
        if (!comment) return;
        notes = await apiPatch({ id, comment });
        clearDraft(`edit:${id}`);
        openNotesList(id);
        renderMarkers();
      })
    );
    bubble.querySelectorAll('.anl-reply-toggle').forEach((btn) =>
      btn.addEventListener('click', () => {
        const box = bubble.querySelector(`.anl-reply-box[data-id="${CSS.escape(btn.dataset.id)}"]`);
        if (box) {
          const open = box.style.display === 'flex';
          box.style.display = open ? 'none' : 'flex';
          if (!open) box.querySelector('.anl-reply-input')?.focus();
        }
      })
    );
    bubble.querySelectorAll('.anl-reply-input').forEach((input) => {
      const id = input.dataset.id;
      const cue = bubble.querySelector(`.anl-reply-draft-cue[data-id="${CSS.escape(id)}"]`);
      input.addEventListener('input', () => {
        setDraft(`reply:${id}`, input.value);
        if (cue) {
          cue.style.display = input.value.trim() ? 'inline-flex' : 'none';
          const label = cue.querySelector('span');
          if (label) label.textContent = 'Draft saved';
        }
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          bubble.querySelector(`.anl-reply-save[data-id="${CSS.escape(id)}"]`)?.click();
        }
      });
    });
    bubble.querySelectorAll('.anl-reply-discard').forEach((btn) =>
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        clearDraft(`reply:${id}`);
        const input = bubble.querySelector(`.anl-reply-input[data-id="${CSS.escape(id)}"]`);
        const cue = bubble.querySelector(`.anl-reply-draft-cue[data-id="${CSS.escape(id)}"]`);
        if (input) input.value = '';
        if (cue) cue.style.display = 'none';
        syncButtons();
      })
    );
    bubble.querySelectorAll('.anl-reply-role').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const replyId = btn.dataset.replyId;
        const nextRole = btn.dataset.nextRole;
        if (!id || !replyId || !nextRole) return;
        notes = await apiPatch({ id, replyId, replyAuthor: nextRole });
        openNotesList(id);
      })
    );
    bubble.querySelectorAll('.anl-reply-save').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const box = bubble.querySelector(`.anl-reply-box[data-id="${CSS.escape(id)}"]`);
        const reply = box?.querySelector('.anl-reply-input')?.value?.trim();
        const selectedAuthor = box?.querySelector('.anl-reply-author')?.value || replyAuthor || author;
        if (!reply) return;
        notes = await apiPatch({ id, reply, author: selectedAuthor });
        clearDraft(`reply:${id}`);
        openNotesList(id);
      })
    );
    bubble.querySelectorAll('.anl-del').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        notes = await apiDelete(id);
        clearDraft(`edit:${id}`);
        clearDraft(`reply:${id}`);
        syncButtons();
        renderMarkers();
        if (notes.length === 0 && Object.keys(draftsStore.read() || {}).length === 0) closeBubble();
        else openNotesList();
      })
    );
  };

  apiLoad().then((loaded) => {
    notes = loaded;
    syncButtons();
    setTimeout(renderMarkers, 350);
  });

  listBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openNotesList();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && bubble) closeBubble();
  });

  // Right-click anywhere opens the contextual comment bubble
  document.addEventListener('contextmenu', (e) => {
    if (e.shiftKey) return;
    if (root.contains(e.target) || bubble?.contains(e.target)) return;
    if (e.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    e.preventDefault();
    e.stopPropagation();
    openCommentBubble(e.target, e.clientX, e.clientY);
  });

  document.addEventListener(
    'click',
    (e) => {
      if (bubble && !bubble.contains(e.target) && !root.contains(e.target)) {
        closeBubble();
      }
    },
    true
  );

  // Keep bidirectional markers synced on tab switch, hash change, scroll, and resize
  let raf = null;
  const scheduleMarkers = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = null; renderMarkers(); });
  };
  document.addEventListener('click', () => setTimeout(scheduleMarkers, 200));
  window.addEventListener('hashchange', scheduleMarkers);
  window.addEventListener('resize', scheduleMarkers);
  document.addEventListener('scroll', scheduleMarkers, true);
}
