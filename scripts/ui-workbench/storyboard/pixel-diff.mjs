/**
 * Phase 3: Deterministic Pixel Diff & Heatmap Generator
 * Uses Python Pillow when available to compare two PNG screenshots and emit:
 *   - changedPixels, totalPixels, diffPercent
 *   - heatmap PNG highlighting changed pixels in amber/magenta
 */

import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

function findPythonWithPil() {
  for (const py of ['/opt/pyenv/shims/python3', 'python3']) {
    try {
      execFileSync(py, ['-c', 'from PIL import Image'], { stdio: 'ignore' });
      return py;
    } catch {}
  }
  return null;
}

const PY_DIFF_SCRIPT = `
import json, sys
from PIL import Image

before_path, after_path, diff_path, threshold = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
a = Image.open(before_path).convert("RGBA")
b = Image.open(after_path).convert("RGBA")

w = max(a.width, b.width)
h = max(a.height, b.height)
if a.size != (w, h):
    canvas_a = Image.new("RGBA", (w, h), (255, 255, 255, 255))
    canvas_a.paste(a, (0, 0))
    a = canvas_a
if b.size != (w, h):
    canvas_b = Image.new("RGBA", (w, h), (255, 255, 255, 255))
    canvas_b.paste(b, (0, 0))
    b = canvas_b

pa = a.load()
pb = b.load()
out = Image.new("RGBA", (w, h), (255, 255, 255, 255))
po = out.load()

changed = 0
total = w * h
for y in range(h):
    for x in range(w):
        ra, ga, ba, _ = pa[x, y]
        rb, gb, bb, _ = pb[x, y]
        delta = abs(ra - rb) + abs(ga - gb) + abs(ba - bb)
        if delta > threshold:
            changed += 1
            po[x, y] = (239, 68, 68, 255) if delta > 90 else (245, 158, 11, 255)
        else:
            gray = (rb * 3 + gb * 6 + bb) // 10
            dim = min(255, int(gray * 0.35 + 165))
            po[x, y] = (dim, dim, dim, 255)

out.save(diff_path)
print(json.dumps({
    "ok": True,
    "width": w,
    "height": h,
    "changedPixels": changed,
    "totalPixels": total,
    "diffPercent": round((changed / total) * 100, 2) if total else 0.0,
    "diffFile": diff_path
}))
`;

export async function diffPngFiles({ beforeFile, afterFile, outDiffFile, threshold = 24 }) {
  if (!fs.existsSync(beforeFile) || !fs.existsSync(afterFile)) {
    return {
      ok: false,
      reason: 'missing_input_png',
      hint: `Expected both ${beforeFile} and ${afterFile} to exist.`,
    };
  }
  const py = findPythonWithPil();
  if (!py) {
    return {
      ok: false,
      reason: 'pillow_not_installed',
      hint: 'Install Pillow (pip install pillow) to enable pixel-diff heatmaps.',
    };
  }
  fs.mkdirSync(path.dirname(outDiffFile), { recursive: true });
  const { stdout } = await execFileAsync(
    py,
    ['-c', PY_DIFF_SCRIPT, beforeFile, afterFile, outDiffFile, String(threshold)],
    { timeout: 30000 }
  );
  return JSON.parse(stdout.trim());
}
