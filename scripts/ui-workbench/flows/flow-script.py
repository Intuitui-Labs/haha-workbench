import json, os, sys, time
from playwright.sync_api import sync_playwright

flow_path, out_dir = sys.argv[1], sys.argv[2]
with open(flow_path, "r", encoding="utf-8") as f:
    flow = json.load(f)

os.makedirs(out_dir, exist_ok=True)
video_dir = os.path.join(out_dir, "video")
os.makedirs(video_dir, exist_ok=True)

vp = flow.get("viewport", {"width": 390, "height": 844})
reduced_motion = bool(flow.get("reducedMotion", False))

ANIM_JS = r"""() => {
  return document.getAnimations({ subtree: true }).map((a) => {
    const timing = a.effect && a.effect.getTiming ? a.effect.getTiming() : {};
    const target = a.effect && a.effect.target;
    const tag = target ? target.tagName.toLowerCase() : null;
    const cls = target && typeof target.className === 'string' ? target.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    return {
      type: a.constructor ? a.constructor.name : 'Animation',
      name: a.animationName || a.transitionProperty || a.id || 'unnamed',
      playState: a.playState,
      duration: timing.duration,
      delay: timing.delay,
      iterations: Number.isFinite(timing.iterations) ? timing.iterations : 'infinite',
      easing: timing.easing,
      target: tag ? (tag + (cls ? '.' + cls : '')) : null,
    };
  }).slice(0, 25);
}"""

steps_out = []
console_errors = []

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(
        viewport=vp,
        reduced_motion="reduce" if reduced_motion else "no-preference",
        record_video_dir=video_dir,
        record_video_size=vp,
    )
    page = ctx.new_page()
    page.on("pageerror", lambda e: console_errors.append(f"pageerror: {e}"))
    page.on("console", lambda m: console_errors.append(f"console.error: {m.text}") if m.type == "error" else None)

    for idx, step in enumerate(flow.get("steps", [])):
        t0 = time.time()
        action = step.get("action")
        label = step.get("label", f"step-{idx}")
        slug = f"{idx:02d}-{''.join(c if c.isalnum() or c in '-_' else '-' for c in label.lower())}"
        shot_file = os.path.join(out_dir, f"{slug}.png")
        filmstrip = []
        ok = True
        error = None

        try:
            if action == "goto":
                page.goto(step["url"], wait_until="networkidle", timeout=30000)
                if step.get("waitForSelector"):
                    page.wait_for_selector(step["waitForSelector"], timeout=15000)
            elif action == "clickText":
                loc = page.get_by_text(step["text"], exact=step.get("exact", False)).first
                if step.get("filmstrip"):
                    loc.click(timeout=10000)
                    for offset in step.get("offsetsMs", [0, 80, 180, 320, 520]):
                        if offset > 0:
                            page.wait_for_timeout(offset)
                        bf = os.path.join(out_dir, f"{slug}-frame-{offset}ms.png")
                        page.screenshot(path=bf, full_page=False)
                        filmstrip.append({"offsetMs": offset, "file": bf})
                else:
                    loc.click(timeout=10000)
            elif action == "clickSelector":
                loc = page.locator(step["selector"]).first
                loc.click(timeout=10000)
            elif action == "clickAria":
                loc = page.locator(f'[aria-label*="{step["labelContains"]}"]').first
                loc.click(timeout=10000)
            elif action == "waitMs":
                page.wait_for_timeout(int(step.get("ms", 300)))

            if step.get("waitMs"):
                page.wait_for_timeout(int(step["waitMs"]))
            if step.get("waitForSelector") and action != "goto":
                page.wait_for_selector(step["waitForSelector"], timeout=15000)

            page.screenshot(path=shot_file, full_page=False)
            anims = page.evaluate(ANIM_JS)
        except Exception as exc:
            ok = False
            error = str(exc)[:240]
            anims = []

        steps_out.append({
            "index": idx,
            "label": label,
            "action": action,
            "ok": ok,
            "error": error,
            "url": page.url,
            "durationMs": int((time.time() - t0) * 1000),
            "screenshot": shot_file if ok and os.path.exists(shot_file) else None,
            "filmstrip": filmstrip,
            "activeAnimations": anims,
        })

    video_path = str(page.video.path()) if page.video else None
    ctx.close()
    browser.close()

print(json.dumps({
    "ok": all(s["ok"] for s in steps_out),
    "flowName": flow.get("name", "unnamed-flow"),
    "reducedMotion": reduced_motion,
    "viewport": vp,
    "videoFile": video_path,
    "consoleErrors": console_errors[:20],
    "steps": steps_out,
}, indent=2))
