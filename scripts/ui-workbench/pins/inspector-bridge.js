/**
 * Opt-in Click-to-Source Inspector Bridge for HAHA UI Workbench.
 * Load inside a same-origin proxied preview or paste in DevTools console
 * to hover-highlight DOM elements and click to send spatial pin metadata
 * back to the parent workbench window via postMessage.
 */
(function () {
  if (window.__HAHA_INSPECTOR_ACTIVE__) return;
  window.__HAHA_INSPECTOR_ACTIVE__ = true;

  const box = document.createElement('div');
  Object.assign(box.style, {
    position: 'fixed',
    pointerEvents: 'none',
    zIndex: '2147483647',
    border: '2px solid #f59e0b',
    background: 'rgba(245, 158, 11, 0.14)',
    borderRadius: '4px',
    display: 'none',
    boxSizing: 'border-box',
  });
  document.documentElement.appendChild(box);

  let enabled = true;

  function cssSelector(el) {
    if (!el || el.nodeType !== 1) return '';
    if (el.id) return `#${CSS.escape(el.id)}`;
    const parts = [];
    let cur = el;
    for (let i = 0; cur && cur.nodeType === 1 && i < 4; i++) {
      let part = cur.tagName.toLowerCase();
      if (typeof cur.className === 'string' && cur.className.trim()) {
        const cls = cur.className.trim().split(/\s+/).slice(0, 2).map((c) => `.${CSS.escape(c)}`).join('');
        part += cls;
      }
      parts.unshift(part);
      cur = cur.parentElement;
    }
    return parts.join(' > ');
  }

  function findDataSource(el) {
    let cur = el;
    while (cur && cur.nodeType === 1) {
      if (cur.dataset && cur.dataset.source) return cur.dataset.source;
      const fiberKey = Object.keys(cur).find((k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
      if (fiberKey) {
        const fiber = cur[fiberKey];
        const src = fiber?._debugSource || fiber?.return?._debugSource;
        if (src?.fileName) return `${src.fileName}:${src.lineNumber || 1}:${src.columnNumber || 1}`;
      }
      cur = cur.parentElement;
    }
    return null;
  }

  const ALLOWED_ORIGIN =
    window.__HAHA_PARENT_ORIGIN__ ||
    (document.referrer ? new URL(document.referrer).origin : window.location.origin);

  window.addEventListener('message', (ev) => {
    if (ALLOWED_ORIGIN && ev.origin !== ALLOWED_ORIGIN) return;
    if (ev.data?.type === 'haha:inspector:toggle') {
      enabled = Boolean(ev.data.enabled);
      if (!enabled) box.style.display = 'none';
    }
  });

  document.addEventListener('mousemove', (ev) => {
    if (!enabled) return;
    const el = document.elementFromPoint(ev.clientX, ev.clientY);
    if (!el || el === box) return;
    const r = el.getBoundingClientRect();
    box.style.display = 'block';
    box.style.left = `${r.left}px`;
    box.style.top = `${r.top}px`;
    box.style.width = `${r.width}px`;
    box.style.height = `${r.height}px`;
  }, true);

  document.addEventListener('click', (ev) => {
    if (!enabled) return;
    const el = document.elementFromPoint(ev.clientX, ev.clientY);
    if (!el || el === box) return;
    ev.preventDefault();
    ev.stopPropagation();
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const payload = {
      type: 'haha:pin:picked',
      rect: { x: r.left, y: r.top, width: r.width, height: r.height },
      selector: cssSelector(el),
      dataSource: findDataSource(el),
      textSnippet: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 140),
      computedStyles: {
        display: cs.display,
        flexDirection: cs.flexDirection,
        fontSize: cs.fontSize,
        color: cs.color,
        backgroundColor: cs.backgroundColor,
      },
      url: location.href,
    };
    window.parent?.postMessage(payload, ALLOWED_ORIGIN);
  }, true);
})();
