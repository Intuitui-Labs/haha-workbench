import json, sys
from playwright.sync_api import sync_playwright

url, w, h, sel, wait_ms, cta_json = (
    sys.argv[1],
    int(sys.argv[2]),
    int(sys.argv[3]),
    sys.argv[4],
    int(sys.argv[5]),
    sys.argv[6],
)
cta_labels = [x.lower() for x in json.loads(cta_json)]
console_errors = []

JS_AUDIT = r"""(ctaLabels) => {
  const findings = [];
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  function parseRgba(str) {
    const m = String(str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
  }
  function lum([r, g, b]) {
    const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }
  function effectiveBg(el) {
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const bg = parseRgba(getComputedStyle(cur).backgroundColor);
      if (bg && bg[3] > 0.8) return bg;
      cur = cur.parentElement;
    }
    return [255, 255, 255, 1];
  }
  function selectorOf(el) {
    if (el.id) return '#' + el.id;
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    return el.tagName.toLowerCase() + (cls ? '.' + cls : '');
  }

  // 1. blank_hydration
  const bodyText = (document.body?.innerText || '').trim();
  if (bodyText.length < 10) {
    findings.push({
      ruleId: 'blank_hydration',
      severity: 'error',
      message: `Page appears blank or unhydrated (visible text length = ${bodyText.length}).`,
      measured: { textLength: bodyText.length }
    });
  }

  // 2. horizontal_overflow
  const sw = document.documentElement.scrollWidth;
  if (sw > vw + 1) {
    findings.push({
      ruleId: 'horizontal_overflow',
      severity: 'error',
      message: `Horizontal overflow detected: scrollWidth (${sw}px) > viewport (${vw}px).`,
      measured: { scrollWidth: sw, viewportWidth: vw, overflowPx: sw - vw }
    });
  }

  // 3. crushed_text_column
  const allEls = Array.from(document.querySelectorAll('p, h1, h2, h3, h4, span, div'));
  const crushedSeen = new Set();
  for (const el of allEls) {
    if (el.children.length > 0) continue;
    const text = (el.textContent || '').trim();
    if (text.length < 24) continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    const fs = parseFloat(cs.fontSize) || 14;
    const estLines = r.height / Math.max(fs * 1.15, 1);
    if (r.width < 115 && estLines >= 3.2) {
      const key = text.slice(0, 32);
      if (crushedSeen.has(key)) continue;
      crushedSeen.add(key);
      findings.push({
        ruleId: 'crushed_text_column',
        severity: 'error',
        message: `Text block crushed into narrow column (${Math.round(r.width)}px wide, ~${Math.round(estLines)} lines): "${text.slice(0, 40)}"`,
        selector: selectorOf(el),
        textSnippet: text.slice(0, 80),
        rect: { x: r.left, y: r.top, width: r.width, height: r.height },
        measured: { width: Math.round(r.width), height: Math.round(r.height), fontSize: fs, estLines: Number(estLines.toFixed(1)) }
      });
    }
  }

  // 4. cta_below_fold (viewport OR inner scroll container clipping)
  const btns = Array.from(document.querySelectorAll('button, [role="button"], a[role="button"]'));
  for (const btn of btns) {
    const label = (btn.innerText || btn.getAttribute('aria-label') || '').trim();
    if (!label) continue;
    const lower = label.toLowerCase();
    const isPrimary = ctaLabels.some((c) => lower.includes(c)) || btn.getAttribute('type') === 'submit';
    if (!isPrimary) continue;
    const r = btn.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    let clippedBy = null;
    if (r.bottom > vh) clippedBy = `viewport_bottom (${Math.round(r.bottom)} > ${vh})`;
    let cur = btn.parentElement;
    while (!clippedBy && cur && cur.nodeType === 1) {
      const cs = getComputedStyle(cur);
      if (cs.overflowY === 'auto' || cs.overflowY === 'scroll' || cs.overflowY === 'hidden') {
        const cr = cur.getBoundingClientRect();
        if (r.bottom > cr.bottom + 2) {
          clippedBy = `container_scroll_clip (${Math.round(r.bottom)} > ${Math.round(cr.bottom)} in ${selectorOf(cur)})`;
        }
      }
      cur = cur.parentElement;
    }
    if (clippedBy) {
      findings.push({
        ruleId: 'cta_below_fold',
        severity: 'warn',
        message: `Primary CTA "${label.slice(0, 40)}" is clipped/below fold: ${clippedBy}.`,
        selector: selectorOf(btn),
        textSnippet: label.slice(0, 60),
        rect: { x: r.left, y: r.top, width: r.width, height: r.height },
        measured: { btnBottom: Math.round(r.bottom), viewportHeight: vh, clippedBy }
      });
    }
  }

  // 5. contrast_wcag_aa (sampled top 60 visible leaf text nodes)
  let checkedContrast = 0;
  for (const el of allEls) {
    if (checkedContrast >= 60) break;
    if (el.children.length > 0) continue;
    const text = (el.textContent || '').trim();
    if (text.length < 3) continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0 || r.top >= vh || r.bottom <= 0) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.9) continue;
    const fg = parseRgba(cs.color);
    const bg = effectiveBg(el);
    if (!fg || !bg || fg[3] < 0.9) continue;
    checkedContrast++;
    const l1 = lum(fg);
    const l2 = lum(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const fs = parseFloat(cs.fontSize) || 14;
    const weight = parseInt(cs.fontWeight, 10) || 400;
    const isLarge = fs >= 24 || (fs >= 18.66 && weight >= 700);
    const minRatio = isLarge ? 3.0 : 4.5;
    if (ratio < minRatio) {
      findings.push({
        ruleId: 'contrast_wcag_aa',
        severity: 'warn',
        message: `Low contrast (${ratio.toFixed(2)}:1 < ${minRatio}:1) on "${text.slice(0, 32)}"`,
        selector: selectorOf(el),
        textSnippet: text.slice(0, 60),
        rect: { x: r.left, y: r.top, width: r.width, height: r.height },
        measured: { ratio: Number(ratio.toFixed(2)), required: minRatio, fontSize: fs, color: cs.color }
      });
    }
  }

  return findings;
}"""

with sync_playwright() as p:
    b = p.chromium.launch()
    try:
        page = b.new_page(viewport={"width": w, "height": h})
        page.on("pageerror", lambda e: console_errors.append(f"pageerror: {e}"))
        page.on("console", lambda m: console_errors.append(f"console.error: {m.text}") if m.type == "error" else None)
        page.goto(url, wait_until="networkidle", timeout=30000)
        if sel:
            page.wait_for_selector(sel, timeout=15000)
        if wait_ms > 0:
            page.wait_for_timeout(wait_ms)
        findings = page.evaluate(JS_AUDIT, cta_labels)
        if console_errors:
            findings.append({
                "ruleId": "console_error",
                "severity": "warn",
                "message": f"{len(console_errors)} runtime console/page error(s) detected.",
                "measured": {"count": len(console_errors)}
            })
        print(json.dumps({"findings": findings, "consoleErrors": console_errors[:20]}))
    finally:
        b.close()
