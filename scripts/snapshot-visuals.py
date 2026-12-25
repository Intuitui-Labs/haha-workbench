#!/usr/bin/env python3
"""
Visual Regression & Gate 4 Snapshot Runner using installed Python Playwright + Chromium.

Captures real PNG screenshots across key states/views of repo HTML scenes
(e.g., Term 1, Term 2, Term 3, Teacher's Week, Student's Day, Dynamics modes)
so visual layout, overlaps, clipping, and temporal transitions are inspected
on actual rendered pixels — not just DOM/text assertions.

Usage:
  python3 scripts/snapshot-visuals.py                         # captures examples/education-system-demo/classroom-scene.html
  python3 scripts/snapshot-visuals.py <file.html> --out <dir> # captures custom HTML
  python3 scripts/snapshot-visuals.py --baseline <dir>        # compares pixel diff against saved baseline PNGs
"""
import argparse
import pathlib
import sys
from playwright.sync_api import sync_playwright

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT_HTML = REPO_ROOT / "examples" / "education-system-demo" / "classroom-scene.html"
DEFAULT_OUT = REPO_ROOT / ".visual-snapshots"
DEFAULT_BASELINE = REPO_ROOT / "examples" / "education-system-demo" / "visual-baselines"


def _settle(page, ms: int = 180) -> None:
    try:
        page.evaluate("() => document.fonts ? document.fonts.ready : Promise.resolve()")
    except Exception:
        pass
    page.wait_for_timeout(ms)


def capture_scene(html_path: pathlib.Path, out_dir: pathlib.Path, viewport=(900, 620)) -> list[pathlib.Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    saved: list[pathlib.Path] = []
    url = html_path.resolve().as_uri()
    stem = html_path.stem

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": viewport[0], "height": viewport[1]}, reduced_motion="reduce")
        page.goto(url, wait_until="networkidle")
        _settle(page, 250)

        # Nested drill-down classroom scenes (v3+: [data-tab] + [data-up-to] crumbs)
        if page.locator('[data-tab="time"]').count() > 0 and page.locator('#btn-up').count() > 0:
            states = [
                ("compare_dual", lambda: page.locator('[data-tab="compare"]').click()),
                ("compare_hyper", lambda: page.locator('[data-cmp="hyper"]').click()),
                ("compare_oulad", lambda: page.locator('[data-cmp="oulad"]').click()),
                ("compare_spec", lambda: page.locator('[data-cmp="spec"]').click()),
                ("period", lambda: page.locator('[data-tab="time"]').click()),
                ("week", lambda: page.locator('[data-up-to="2"]').click()),
                ("year", lambda: page.locator('[data-up-to="0"]').click()),
                ("ties", lambda: page.locator('[data-tab="ties"]').click()),
                ("teacher", lambda: page.locator('[data-tab="teacher"]').click()),
            ]
            for name, action in states:
                if action is not None:
                    action()
                    _settle(page, 180)
                out = out_dir / f"{stem}_{name}.png"
                page.screenshot(path=str(out), full_page=True)
                saved.append(out)
        else:
            # Generic fallback for legacy .mode-btn / [data-jump] scenes
            p0 = out_dir / f"{stem}_initial.png"
            page.screenshot(path=str(p0), full_page=True)
            saved.append(p0)

            mode_btns = page.locator(".mode-btn")
            if mode_btns.count() > 0:
                for i in range(mode_btns.count()):
                    btn = mode_btns.nth(i)
                    mode = btn.get_attribute("data-mode") or btn.get_attribute("data-tab") or f"m{i}"
                    btn.click()
                    _settle(page, 150)
                    if mode == "room":
                        jumps = page.locator("[data-jump]")
                        seen = set()
                        for j in range(jumps.count()):
                            val = jumps.nth(j).get_attribute("data-jump") or ""
                            label = (jumps.nth(j).inner_text() or "").strip().lower().replace(" ", "_").replace("·", "")
                            if val in ("0.16", "0.50", "0.84") and val not in seen:
                                seen.add(val)
                                jumps.nth(j).click()
                                _settle(page, 150)
                                out = out_dir / f"{stem}_{mode}_{label or val}.png"
                                page.screenshot(path=str(out), full_page=True)
                                saved.append(out)
                    else:
                        out = out_dir / f"{stem}_{mode}.png"
                        page.screenshot(path=str(out), full_page=True)
                        saved.append(out)

        browser.close()
    return saved


def compare_baselines(current_files: list[pathlib.Path], baseline_dir: pathlib.Path) -> int:
    try:
        from PIL import Image, ImageChops
    except ImportError:
        print("Pillow not installed — skipping pixel diff; captured PNGs only.", file=sys.stderr)
        return 0

    mismatches = 0
    for cur in current_files:
        base = baseline_dir / cur.name
        if not base.exists():
            print(f"NEW   {cur.name} (no baseline yet)")
            continue
        im_a = Image.open(cur).convert("RGB")
        im_b = Image.open(base).convert("RGB")
        if im_a.size != im_b.size:
            print(f"DIFF  {cur.name}: size {im_a.size} != baseline {im_b.size}")
            mismatches += 1
            continue
        diff = ImageChops.difference(im_a, im_b)
        bbox = diff.getbbox()
        if bbox is None:
            print(f"MATCH {cur.name}")
        else:
            pixels = diff.get_flattened_data() if hasattr(diff, "get_flattened_data") else diff.getdata()
            changed_px = sum(1 for px in pixels if px[0] > 6 or px[1] > 6 or px[2] > 6)
            pct = (changed_px / (im_a.size[0] * im_a.size[1])) * 100.0
            print(f"DIFF  {cur.name}: {pct:.2f}% pixels differ (bbox={bbox})")
            if pct > 0.5:
                mismatches += 1
    return mismatches


def main() -> int:
    parser = argparse.ArgumentParser(description="Capture rendered visual regression PNG snapshots.")
    parser.add_argument("html", nargs="?", default=str(DEFAULT_HTML), help="HTML file to capture.")
    parser.add_argument("--out", default=str(DEFAULT_OUT), help="Directory for captured scratch PNGs.")
    parser.add_argument(
        "--baseline",
        default="",
        help="Optional baseline directory for pixel diffing (defaults to examples/education-system-demo/visual-baselines for default scene).",
    )
    parser.add_argument(
        "--update-baselines",
        action="store_true",
        help="Write freshly captured PNGs directly to the baseline directory instead of scratch output.",
    )
    args = parser.parse_args()

    html_path = pathlib.Path(args.html)
    if not html_path.exists():
        print(f"HTML file not found: {html_path}", file=sys.stderr)
        return 1

    baseline_dir = pathlib.Path(args.baseline) if args.baseline else (
        DEFAULT_BASELINE if html_path.resolve() == DEFAULT_HTML.resolve() and DEFAULT_BASELINE.exists() else None
    )

    if args.update_baselines:
        target_dir = pathlib.Path(args.baseline) if args.baseline else DEFAULT_BASELINE
        saved = capture_scene(html_path, target_dir)
        for p in saved:
            print(f"BASELINE {p}")
        return 0

    saved = capture_scene(html_path, pathlib.Path(args.out))
    for p in saved:
        print(f"SAVED {p}")

    if baseline_dir is not None:
        mismatches = compare_baselines(saved, baseline_dir)
        if mismatches > 0:
            print(f"FAIL: {mismatches} snapshot(s) drifted >0.5% from baseline.", file=sys.stderr)
            return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
