#!/usr/bin/env python3
"""
Builds the self-contained, zero-CDN, illustrated classroom explorer by composing:
  1. Decoupled illustrated SVG symbol library: examples/education-system-demo/symbols.svg
  2. Real attributed SocioPatterns slices: primary-2b-40min.json & hs13-directed.json
  3. General nested time drill-down / drill-up bar (Year -> Term -> Week -> Day -> Period 40m -> 20s ticks)

Emits:
  - examples/education-system-demo/classroom-scene.html
"""
import json
import pathlib
import re

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
DEMO_DIR = REPO_ROOT / "examples" / "education-system-demo"
DATA_DIR = DEMO_DIR / "data"
SYMBOLS_PATH = DEMO_DIR / "symbols.svg"
OUT_HTML = DEMO_DIR / "classroom-scene.html"

raw_svg = SYMBOLS_PATH.read_text()
m_defs = re.search(r"<defs>([\s\S]*)</defs>", raw_svg)
if not m_defs:
    raise RuntimeError(f"No <defs> block found in {SYMBOLS_PATH}")
DEFS_INNER = m_defs.group(1).strip()

ps = json.loads((DATA_DIR / "primary-2b-40min.json").read_text())
hs = json.loads((DATA_DIR / "hs13-directed.json").read_text())
ps_full = json.loads((DATA_DIR / "primary-full-class-2b.json").read_text())
oulad = json.loads((DATA_DIR / "oulad-aaa-2013j-weekly.json").read_text())
mesa_bundle = json.loads((DATA_DIR / "mesa-traces.json").read_text())
odd_visa = json.loads((DEMO_DIR / "classroom.odd-visa.json").read_text())

ps_teacher = ps["teacherId"]
ps_map = {sid: chr(65 + idx) for idx, sid in enumerate(ps["studentIds"])}
ps_compact = {
    "durationSec": ps["durationSec"],
    "tickSec": ps["tickSec"],
    "students": [chr(65 + i) for i in range(len(ps["studentIds"]))],
    "events": [
        {
            "t": e["tSec"],
            "a": "T" if e["a"] == ps_teacher else ps_map[e["a"]],
            "b": "T" if e["b"] == ps_teacher else ps_map[e["b"]],
            "k": "t" if e["kind"] == "teacher_student" else "p",
        }
        for e in ps["events"]
    ],
}

hs_map = {nid: chr(65 + idx) for idx, nid in enumerate(hs["nodeIds"])}
hs_compact = {
    "nodes": [chr(65 + i) for i in range(len(hs["nodeIds"]))],
    "diary": [[hs_map[e["from"]], hs_map[e["to"]], e["weight"]] for e in hs["diaryDirectedEdges"]],
    "friend": [[hs_map[e["from"]], hs_map[e["to"]], 1] for e in hs["friendshipDirectedEdges"]],
}

HTML = r"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <style>
    :root { --fg: #26221c; --bg: #faf6ee; --pri: #2c6469; --pri-fg: #fffaf2; --muted: #6b6154; --border: #c8bc9f; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 8px; background: #f6f1e6; color: var(--fg); font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; }
    .wrap { max-width: 820px; margin: 0 auto; display: flex; flex-direction: column; gap: 5px; min-width: 0; }
    .bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 5px; }
    .tabs { display: flex; align-items: center; gap: 3px; overflow-x: auto; white-space: nowrap; }
    .pills { display: flex; align-items: center; gap: 3px; flex-wrap: wrap; }
    button, select { font: inherit; color: inherit; cursor: pointer; }
    button { background: transparent; border: none; }
    .mode-btn { padding: 4px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 600; color: var(--muted); }
    .mode-btn:hover { color: var(--fg); }
    .mode-btn.on { background: var(--pri); color: var(--pri-fg); }
    .chip { padding: 2px 7px; border-radius: 999px; font-size: 10px; font-weight: 600; border: 1px solid var(--border); color: #5c5448; background: #fffcf5; }
    .chip:hover { border-color: #26221c; }
    .chip.on { background: #26221c; color: #faf6ee; border-color: #26221c; }
    .chip.teal.on { background: #225852; color: #fffaf2; border-color: #225852; }
    .chip.warm.on { background: #8c4f1e; color: #fffaf2; border-color: #8c4f1e; }
    .drill-bar { background: #efe7d7; border: 1px solid #d2c5ab; border-radius: 10px; padding: 5px 8px; display: flex; flex-direction: column; gap: 4px; }
    .crumb-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }
    .crumbs { display: flex; align-items: center; gap: 3px; flex-wrap: wrap; font-size: 11px; }
    .crumb { padding: 1px 6px; border-radius: 6px; font-weight: 600; color: #4c4234; }
    .crumb:hover { background: #e1d5be; }
    .crumb.active { background: #2c6469; color: #fffaf2; }
    .sep { color: #9a8d79; font-size: 10px; }
    .up-btn { padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 700; background: #2c2822; color: #faf6ee; }
    .up-btn:disabled { opacity: 0.35; cursor: default; }
    .child-row { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; font-size: 10px; }
    .lbl { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #7b7060; }
    .frame { background: linear-gradient(180deg, #faf6ee 0%, #f1eadc 100%); border: 1.5px solid #d5cab4; border-radius: 14px; padding: 8px 11px; display: flex; flex-direction: column; gap: 5px; }
    .serif { font-family: Georgia, "Iowan Old Style", "Palatino Linotype", ui-serif, serif; }
    .hdr { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 5px; }
    .title { font-size: 13.5px; font-weight: 700; color: #26221c; margin: 0; }
    .badges { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .tbadge { font-size: 10.5px; font-weight: 600; color: #5c5448; font-variant-numeric: tabular-nums; }
    .mood { font-size: 10px; font-weight: 600; padding: 2px 8px; border-radius: 999px; }
    .m-good { background: #d9ece7; color: #225852; }
    .m-warn { background: #f6e8d4; color: #8c4f1e; }
    .m-bad { background: #f5e1dd; color: #8d332a; }
    .m-neu { background: #e6dfd2; color: #4c4234; }
    .action-btn { padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 700; background: #2c6469; color: #fffaf2; }
    .sel { padding: 1px 4px; border-radius: 6px; border: 1px solid var(--border); background: #fffcf5; font-size: 10px; font-weight: 600; }
    .svg-wrap { width: 100%; overflow-x: auto; }
    svg.stage { width: 100%; min-width: 520px; height: auto; display: block; }
    .scrub-row { display: flex; align-items: center; gap: 8px; }
    .play-btn { padding: 2px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 600; background: #2c2822; color: #faf6ee; flex-shrink: 0; }
    .slider-wrap { flex: 1; min-width: 0; }
    .ticks { display: flex; justify-content: space-between; font-size: 9px; color: #756b5d; margin-top: 2px; }
    .cap { font-size: 10.8px; line-height: 1.35; color: #534b40; margin: 0; border-top: 1px solid #dfd5c1; padding-top: 4px; }
    .src-note { font-size: 9.2px; color: #7b7060; margin: 0; }
    .clk { cursor: pointer; }
    .clk:hover { filter: brightness(0.96); }
    input[type="range"].sl {
      -webkit-appearance: none; appearance: none; width: 100%; height: 6px; border-radius: 999px; display: block;
      background: linear-gradient(90deg, #b8ddd4 0%, #8fc4b8 100%); outline: none;
    }
    input[type="range"].sl::-webkit-slider-thumb {
      -webkit-appearance: none; appearance: none; width: 14px; height: 14px; border-radius: 999px;
      background: #2c2822; border: 2px solid #faf6ee; box-shadow: 0 1px 3px rgba(0,0,0,0.25); cursor: pointer;
    }
    input[type="range"].sl::-moz-range-thumb { width: 14px; height: 14px; border-radius: 999px; background: #2c2822; border: 2px solid #faf6ee; cursor: pointer; }
  </style>
</head>
<body>
  <!-- Hidden shared SVG symbol library (single source of truth from symbols.svg) -->
  <svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute;overflow:hidden" aria-hidden="true">
    <defs>
      __SYMBOL_DEFS__
    </defs>
  </svg>

  <div class="wrap">
    <div class="bar">
      <div class="tabs" role="tablist">
        <button data-tab="time" class="mode-btn on">Classroom Time Explorer</button>
        <button data-tab="ties" class="mode-btn">Directed Asymmetric Ties</button>
        <button data-tab="teacher" class="mode-btn">Teacher’s Week</button>
        <button data-tab="compare" class="mode-btn">Compare &amp; Complexity</button>
      </div>
      <div id="compare-pills" class="pills" style="display:none">
        <button data-cmp="dual" class="chip teal on">Browser vs. Mesa</button>
        <button data-cmp="hyper" class="chip teal">Group vs. Arrows</button>
        <button data-cmp="oulad" class="chip teal">41-Week Data</button>
        <button data-cmp="spec" class="chip teal">Model Spec</button>
      </div>
      <div id="ties-layer-pills" class="pills" style="display:none">
        <button data-layer="diary" class="chip teal on">Diary (weighted)</button>
        <button data-layer="friend" class="chip teal">Friendships (1-way)</button>
        <button id="btn-show-all" class="chip">Show all ties</button>
      </div>
      <div id="drift-inline-pills" class="pills" style="display:none">
        <span class="lbl">Style</span>
        <button data-style="broadcast" class="chip warm">Broadcast</button>
        <button data-style="front_zone" class="chip warm on">Front few</button>
        <button data-style="circulating_all" class="chip warm">Walk all</button>
        <span class="lbl" style="margin-left:4px">Seats</span>
        <button data-mob="fixed" class="chip on">Fixed</button>
        <button data-mob="day_rotate" class="chip">Daily</button>
      </div>
    </div>

    <!-- Single general nested time drill-down / drill-up bar -->
    <div id="drill-bar" class="drill-bar">
      <div class="crumb-row">
        <div id="crumbs" class="crumbs" aria-label="Nested time breadcrumb"></div>
        <div class="pills">
          <button id="btn-up" class="up-btn">↑ Drill up</button>
          <span id="window-badge" class="tbadge"></span>
        </div>
      </div>
      <div id="children-row" class="child-row"></div>
    </div>

    <div class="frame">
      <div class="hdr">
        <h3 id="heading" class="title serif">Real 40-Minute Lesson — 20-Second Contacts</h3>
        <div class="badges"><span id="mood" class="mood m-neu">Loading…</span></div>
      </div>

      <div id="ties-controls" class="bar" style="display:none; font-size:10px">
        <div class="pills">
          <span class="lbl">Add live tie</span>
          <select id="sel-from" class="sel" aria-label="From student"></select>
          <span>→</span>
          <select id="sel-to" class="sel" aria-label="To student"></select>
          <select id="sel-w" class="sel" aria-label="Weight">
            <option value="1">weight 1</option><option value="2">weight 2</option>
            <option value="3" selected>weight 3</option><option value="4">weight 4</option>
          </select>
          <button id="btn-add-tie" class="action-btn">+ Add tie</button>
        </div>
        <button id="btn-reset-ties" class="chip">Reset to real data</button>
      </div>

      <div class="svg-wrap">
        <svg id="stage" viewBox="0 0 760 256" class="stage" role="img" aria-label="Illustrated nested-time classroom explorer"></svg>
      </div>

      <div id="scrub-row" class="scrub-row">
        <button id="play-btn" class="play-btn">Pause</button>
        <div class="slider-wrap">
          <input id="period-slider" type="range" min="0" max="1000" value="550" class="sl" aria-label="Scrub minutes inside active period" />
          <div class="ticks"><span>00:00</span><span>10:00</span><span>20:00</span><span>30:00</span><span>40:00 (20s ticks)</span></div>
        </div>
      </div>

      <p id="caption" class="cap"></p>
      <p id="src-note" class="src-note"></p>
    </div>
  </div>

  <script>
    const PS_DATA = __PS_DATA__;
    const HS_DATA = __HS_DATA__;
    const MESA_DATA = __MESA_DATA__;
    const PS_FULL_META = __PS_FULL_META__;
    const OULAD_DATA = __OULAD_DATA__;
    const ODD_VISA = __ODD_VISA__;
    let compareView = 'dual';
    let hyperShowPairwise = false;
    const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const LEVELS = [
      { id: 'year',   label: 'Year 2026',    count: 1, childNames: () => ['Year 2026'] },
      { id: 'term',   label: 'Term',         count: 3, childNames: () => ['Term 1', 'Term 2', 'Term 3'] },
      { id: 'week',   label: 'Week',         count: 4, childNames: () => ['Week 1', 'Week 2', 'Week 3', 'Week 4'] },
      { id: 'day',    label: 'Day',          count: 5, childNames: () => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
      { id: 'period', label: 'Period (40m)', count: 6, childNames: () => ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'] },
    ];

    let cursor = { activeIdx: 4, path: [0, 0, 0, 1, 1] };
    let tab = 'compare';
    let periodT = 0.55;
    let userLessonEvents = [];
    let tieLayer = 'diary';
    let showAllTies = false;
    let userDiaryAdds = [];
    let userFriendAdds = [];
    let selectedNode = 'A';
    let teachStyle = 'front_zone';
    let seatMob = 'fixed';
    let clockPhase = 0;
    let playing = !REDUCED;
    let lastTs = 0;

    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
    function lerp(a, b, f) { return a + (b - a) * f; }
    function fmtClock(sec) {
      const s = Math.max(0, Math.floor(sec));
      return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    }
    function sym(id, x, y, w, h, kind, extra = '') {
      return `<use href="#${id}" data-symbol-kind="${kind}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${h}" ${extra}/>`;
    }
    function curvedArrow(x1, y1, x2, y2, offset, stroke, width, dash, mk, op = 0.9, padStart = 18, padEnd = 20) {
      const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
      const mx = (x1 + x2) / 2 + (-dy / d) * offset;
      const my = (y1 + y2) / 2 + (dx / d) * offset;
      const sx = x1 + ((mx - x1) / (Math.hypot(mx - x1, my - y1) || 1)) * padStart;
      const sy = y1 + ((my - y1) / (Math.hypot(mx - x1, my - y1) || 1)) * padStart;
      const ex = x2 - ((x2 - mx) / (Math.hypot(x2 - mx, y2 - my) || 1)) * padEnd;
      const ey = y2 - ((y2 - my) / (Math.hypot(x2 - mx, y2 - my) || 1)) * padEnd;
      return `<path d="M${sx.toFixed(1)} ${sy.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="${stroke}" stroke-width="${width.toFixed(2)}" ${dash ? `stroke-dasharray="${dash}"` : ''} opacity="${op.toFixed(2)}" ${mk ? `marker-end="url(#${mk})"` : ''}/>`;
    }
    function roomShell(rx, ry, rw, rh, boardId, showRightDoor = true, showLeftDoor = false) {
      const lightOp = (0.22 + 0.12 * (0.5 + 0.5 * Math.sin(clockPhase * 0.9))).toFixed(2);
      const leftPart = showLeftDoor
        ? sym('sym-door-left', rx - 2, ry + 38, 24, 24, 'door') + sym('sym-window', rx - 6, ry + 132, 12, 52, 'window')
        : sym('sym-window', rx - 6, ry + 56, 12, 52, 'window') + sym('sym-window', rx - 6, ry + 142, 12, 52, 'window') +
          `<polygon points="${rx+4},${ry+56} ${rx+104},${ry+86} ${rx+104},${ry+204} ${rx+4},${ry+192}" fill="#fffdf4" fill-opacity="${lightOp}"/>`;
      const rightPart = showRightDoor ? sym('sym-door-right', rx + rw - 24, ry + 38, 24, 24, 'door') : '';
      return `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="12" fill="#f4eee1" stroke="#b9ab92" stroke-width="2"/>
        <line x1="${rx + rw/2}" y1="${ry + 72}" x2="${rx + rw/2}" y2="${ry + rh - 6}" stroke="#e4dac5" stroke-width="1.2" opacity="0.65"/>
        ${leftPart}${rightPart}
        ${sym(boardId, rx + rw*0.26, ry + 6, Math.round(rw*0.48), 26, 'chalkboard')}`;
    }

    function drillUp(targetIdx) {
      cursor.activeIdx = clamp(targetIdx === undefined ? cursor.activeIdx - 1 : targetIdx, 0, LEVELS.length - 1);
      render();
    }
    function drillDownTo(nextIdx, childVal) {
      cursor.path[nextIdx] = childVal;
      cursor.activeIdx = clamp(nextIdx, 0, LEVELS.length - 1);
      render();
    }

    function runSim() {
      const n = 12, days = 20;
      const st = Array.from({ length: n }, (_, i) => ({ id: i, seat: i, streak: 0, rapport: 0.5, eng: 0.55 }));
      const snaps = []; let step = 0;
      for (let day = 1; day <= days; day++) {
        if (day > 1 && seatMob === 'day_rotate') st.forEach((s) => s.seat = (s.seat + 4) % n);
        const missed = new Array(n).fill(true); let fShare = 0;
        for (let p = 1; p <= 6; p++) {
          const raw = Array.from({ length: n }, (_, idx) => {
            const r = Math.floor(idx / 4), c = idx % 4;
            if (teachStyle === 'broadcast') return 1;
            if (teachStyle === 'front_zone') return r===0 && (c===1||c===2) ? 6 : (r===0 ? 3.6 : ((c===1||c===2)&&r<=1 ? 2.6 : (r===2 ? 0.28 : 0.85)));
            return (r === step % 3 ? 2.4 : 1) * (((idx + step) % n) === 0 ? 1.5 : 1);
          });
          const ws = raw.reduce((a, b) => a + b, 0) || 1;
          const mult = teachStyle === 'broadcast' ? 0.35 : 1;
          let fa = 0, ta = 0;
          st.forEach((s, i) => {
            const att = (raw[s.seat] / ws) * 12;
            ta += att; if (s.seat < 4) fa += att;
            if (att * mult >= 0.75) missed[i] = false;
            const tgt = clamp(0.22 + Math.min(0.45, att * mult * 0.48) + (s.rapport - 0.5) * 0.42, 0, 1);
            s.eng = clamp(s.eng * 0.65 + tgt * 0.35, 0, 1);
          });
          fShare = ta ? fa / ta : 0; step++;
        }
        st.forEach((s, i) => {
          s.streak = missed[i] ? s.streak + 1 : 0;
          const sig = missed[i] ? clamp(0.28 - s.streak * 0.025, 0, 1) : clamp(0.58 + s.eng * 0.35, 0, 1);
          s.rapport = clamp(s.rapport + (sig - s.rapport) / 6, 0, 1);
        });
        const sr = st.map((s) => s.rapport).sort((a, b) => a - b);
        snaps.push({ day, fShare, worst: Math.max(...st.map((s) => s.streak)), topR: (sr[9]+sr[10]+sr[11])/3, botR: (sr[0]+sr[1]+sr[2])/3, students: st.map((s)=>({...s})) });
      }
      return snaps;
    }

    function renderDrillBar() {
      let ch = '';
      for (let i = 0; i <= cursor.activeIdx; i++) {
        const lvl = LEVELS[i], name = lvl.childNames()[cursor.path[i] || 0];
        if (i > 0) ch += '<span class="sep">›</span>';
        ch += `<button class="crumb ${i === cursor.activeIdx ? 'active' : ''}" data-up-to="${i}">${name}</button>`;
      }
      document.getElementById('crumbs').innerHTML = ch;
      document.getElementById('btn-up').disabled = cursor.activeIdx === 0;
      const next = LEVELS[cursor.activeIdx + 1];
      document.getElementById('children-row').innerHTML = next
        ? `<span class="lbl">Drill down into ${next.label}:</span>` + next.childNames().map((nm, idx) => `<button class="chip" data-drill="${cursor.activeIdx+1}:${idx}">${nm}</button>`).join('')
        : `<span class="lbl">Finest grain:</span> <span style="color:#4c4234;font-weight:600">20-second ticks inside this 40-minute lesson (${fmtClock(Math.round(periodT * PS_DATA.durationSec))} / 40:00)</span>`;
      document.getElementById('window-badge').textContent = `Level ${cursor.activeIdx + 1}/5 · ${LEVELS[cursor.activeIdx].label}`;
    }

    // ─── VIEW 1: ILLUSTRATED 40-MIN LIVE LESSON (Real SocioPatterns Class 2B) ───
    function renderPeriodView() {
      const nowSec = Math.round(periodT * PS_DATA.durationSec);
      const allEv = [...PS_DATA.events, ...userLessonEvents].filter((e) => e.t <= nowSec);
      const tCnt = Object.fromEntries(PS_DATA.students.map((s) => [s, 0]));
      const peers = {}, active = [];
      for (const e of allEv) {
        if (e.k === 't') { const sid = e.a === 'T' ? e.b : e.a; tCnt[sid] = (tCnt[sid] || 0) + 1; }
        else { const pk = e.a < e.b ? `${e.a}|${e.b}` : `${e.b}|${e.a}`; peers[pk] = (peers[pk] || 0) + 1; }
        if (e.t >= nowSec - 40) active.push(e);
      }
      const vals = PS_DATA.students.map((s) => tCnt[s]).sort((a, b) => a - b);
      const top = (vals[9]+vals[10]+vals[11])/3, bot = (vals[0]+vals[1]+vals[2])/3;
      const missed = vals.filter((v) => v === 0).length;
      const termIdx = cursor.path[1];

      document.getElementById('heading').textContent = `Period ${cursor.path[4]+1} (40m) — Live Classroom Contacts`;
      const mEl = document.getElementById('mood');
      mEl.textContent = termIdx === 1 ? 'Term 2: post vacant (click ↑ Drill up)' : `${missed} student${missed === 1 ? '' : 's'} at 0 contacts`;
      mEl.className = missed >= 3 || termIdx === 1 ? 'mood m-bad' : 'mood m-warn';
      document.getElementById('caption').textContent = 'Real 20-second contact bursts inside one illustrated classroom. Click any student desk to log a live teacher check-in — or click ↑ Drill up to zoom out.';
      document.getElementById('src-note').textContent = 'Data: anonymous slice from SocioPatterns Primary School Class 2B (CC-BY-NC-SA — proximity sensors, not speech direction).';

      const rx = 18, ry = 8, rw = 426, rh = 240;
      const pos = { T: { x: rx + rw/2, y: ry + 48 } };
      PS_DATA.students.forEach((s, i) => { pos[s] = { x: rx + 68 + (i%4)*96, y: ry + 100 + Math.floor(i/4)*49 }; });
      let tx = pos.T.x, ty = pos.T.y;
      const recT = active.filter((e) => e.k === 't');
      if (recT.length) {
        const sid = recT[recT.length-1].a === 'T' ? recT[recT.length-1].b : recT[recT.length-1].a;
        tx = lerp(tx, pos[sid].x, 0.22); ty = lerp(ty, pos[sid].y - 24, 0.14);
      }

      let ribbons = '';
      for (const [pk, w] of Object.entries(peers)) {
        const [a, b] = pk.split('|'), p1 = pos[a], p2 = pos[b];
        const hot = active.some((e) => (e.a===a&&e.b===b)||(e.a===b&&e.b===a));
        ribbons += `<path d="M${p1.x} ${p1.y} Q${((p1.x+p2.x)/2).toFixed(1)} ${((p1.y+p2.y)/2-10).toFixed(1)} ${p2.x} ${p2.y}" fill="none" stroke="${hot?'#c97e3b':'#c0ab89'}" stroke-width="${Math.min(3.2,0.8+w*0.18).toFixed(2)}" opacity="${hot?0.85:0.28}"/>`;
      }
      for (const s of PS_DATA.students) {
        const cnt = tCnt[s]; if (!cnt) continue;
        const hot = active.some((e) => e.k==='t' && (e.a===s||e.b===s));
        ribbons += curvedArrow(tx, ty + 6, pos[s].x, pos[s].y - 4, (s.charCodeAt(0)%2?15:-15), hot?'#225852':'#4e9289', Math.min(4.2, 1+cnt*0.22), '', hot?'arr-teal':'', hot?0.94:0.35, 16, 18);
      }

      const desksSvg = PS_DATA.students.map((s, idx) => {
        const p = pos[s], cnt = tCnt[s];
        const ring = cnt === 0 ? '#a3493e' : (cnt >= 10 ? '#225852' : '#c9994a');
        const hot = active.some((e) => e.k==='t' && (e.a===s||e.b===s));
        return `<g class="clk" data-add-t="${s}" transform="translate(${p.x},${p.y})">
          ${hot ? `<ellipse cx="0" cy="2" rx="30" ry="18" fill="#4f9995" fill-opacity="0.20"/>` : ''}
          ${cnt === 0 ? `<rect x="-29" y="-16" width="58" height="36" rx="8" fill="none" stroke="#a3493e" stroke-width="1.5" stroke-dasharray="3 2"/>` : ''}
          ${sym(cnt === 0 ? 'sym-wooden-desk-dim' : 'sym-wooden-desk', -27, -13, 54, 20, 'desk')}
          ${sym(`sym-student-${idx % 6}`, -14, -1, 26, 26, 'student', `opacity="${cnt===0?0.68:1}"`)}
          <rect x="8" y="-17" width="22" height="11" rx="5.5" fill="${ring}"/>
          <text x="19" y="-9" text-anchor="middle" font-size="7.8" font-weight="700" fill="#fffaf2">${cnt}×</text>
          <text x="-22" y="13" font-size="7.5" font-weight="700" fill="#5c5040">${s}</text>
        </g>`;
      }).join('');

      const px = 458, py = 8, pw = 286, ph = 240, cx = px+34, cy = py+58, cw = pw-52, ch = 104;
      const topPts = [], botPts = [];
      for (let i = 0; i <= 14; i++) {
        const ts = (i/14)*nowSec;
        const m = Object.fromEntries(PS_DATA.students.map((s)=>[s,0]));
        for (const e of [...PS_DATA.events, ...userLessonEvents]) if (e.t<=ts && e.k==='t') { const id = e.a==='T'?e.b:e.a; m[id]=(m[id]||0)+1; }
        const sv = Object.values(m).sort((a,b)=>a-b);
        const x = cx + (ts/PS_DATA.durationSec)*cw;
        topPts.push(`${x.toFixed(1)},${(cy+ch-(Math.min(16,(sv[9]+sv[10]+sv[11])/3)/16)*ch).toFixed(1)}`);
        botPts.push(`${x.toFixed(1)},${(cy+ch-(Math.min(16,(sv[0]+sv[1]+sv[2])/3)/16)*ch).toFixed(1)}`);
      }

      document.getElementById('stage').innerHTML = `
        ${roomShell(rx, ry, rw, rh, termIdx===1?'sym-chalkboard-empty':'sym-chalkboard-science', true, false)}
        ${ribbons}
        ${desksSvg}
        ${termIdx===1 ? sym('sym-empty-chair', rx + rw/2 - 16, ry + 34, 32, 28, 'empty-chair') : sym('sym-teacher-science', tx - 22, ty - 22, 48, 42, 'teacher')}
        ${sym('sym-teacher-desk', rx + rw/2 - 36, ry + 62, 72, 20, 'teacher-desk')}
        <text x="${rx+rw/2}" y="${ry+rh-6}" text-anchor="middle" font-size="8.8" font-weight="600" fill="#6b5c48">Click any desk to log a teacher check-in · ${userLessonEvents.length} added</text>
        <rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="12" fill="#fffcf5" stroke="#d5cab4" stroke-width="1.6"/>
        <text x="${px+14}" y="${py+22}" font-size="12" font-weight="700" fill="#26221c">Diverging contact curves</text>
        <text x="${px+14}" y="${py+36}" font-size="9.5" fill="#756b5d">Top 3 vs. bottom 3 (never a flat mean)</text>
        <line x1="${cx}" y1="${cy+ch}" x2="${cx+cw}" y2="${cy+ch}" stroke="#c8bc9f"/><line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy+ch}" stroke="#c8bc9f"/>
        <text x="${cx-5}" y="${cy+5}" text-anchor="end" font-size="8.5" fill="#756b5d">16</text><text x="${cx-5}" y="${cy+ch+3}" text-anchor="end" font-size="8.5" fill="#756b5d">0</text>
        <polyline points="${topPts.join(' ')}" fill="none" stroke="#225852" stroke-width="2.6" stroke-linecap="round"/>
        <polyline points="${botPts.join(' ')}" fill="none" stroke="#a3493e" stroke-width="2.6" stroke-dasharray="5 3" stroke-linecap="round"/>
        <text x="${px+14}" y="${py+186}" font-size="10.5" font-weight="700" fill="#225852">Top 3 avg: ${top.toFixed(1)} contacts</text>
        <text x="${px+14}" y="${py+203}" font-size="10.5" font-weight="700" fill="#a3493e">Bottom 3 avg: ${bot.toFixed(1)} contacts</text>
        <text x="${px+14}" y="${py+222}" font-size="9.5" fill="#5c5448">Gap inside same 40m room: ${(top-bot).toFixed(1)}× ticks</text>`;
    }

    // ─── VIEW 2: ILLUSTRATED YEAR CARDS (Mini-rooms) & WEEK/DAY ACTION-ZONE ROOM ───
    function renderYearOrTermView() {
      const idx = cursor.activeIdx;
      const snaps = runSim();
      if (idx === 0) {
        document.getElementById('heading').textContent = 'Year 2026 Overview — Click Any Term to Drill Down';
        const m = document.getElementById('mood'); m.textContent = 'Macro view (3 terms)'; m.className = 'mood m-neu';
        document.getElementById('caption').textContent = 'School-wide averages look calm all year. Each illustrated mini-room shows what actually happened — click a term to drill down.';
        document.getElementById('src-note').textContent = 'Synthetic Term 1–3 staffing frame linked to real Period-level SocioPatterns data below.';

        const miniRoom = (term) => {
          if (term === 0) return `
            <rect x="24" y="58" width="180" height="82" rx="9" fill="#f4eee1" stroke="#9eb8b2" stroke-width="1.4"/>
            ${sym('sym-chalkboard-science', 66, 62, 96, 15, 'chalkboard')}
            ${sym('sym-teacher-science', 95, 76, 36, 31, 'teacher')}
            ${sym('sym-wooden-desk', 44, 112, 42, 16, 'desk')}${sym('sym-wooden-desk', 93, 112, 42, 16, 'desk')}${sym('sym-wooden-desk', 142, 112, 42, 16, 'desk')}`;
          if (term === 1) return `
            <rect x="24" y="58" width="180" height="82" rx="9" fill="#f4eee1" stroke="#cfa59e" stroke-width="1.4"/>
            ${sym('sym-chalkboard-empty', 66, 62, 96, 15, 'chalkboard')}
            <circle cx="114" cy="91" r="14" fill="none" stroke="#a3493e" stroke-width="1.5" stroke-dasharray="3 2"/>
            ${sym('sym-empty-chair', 99, 77, 30, 26, 'empty-chair')}
            ${sym('sym-wooden-desk-dim', 44, 112, 42, 16, 'desk')}${sym('sym-wooden-desk-dim', 93, 112, 42, 16, 'desk')}${sym('sym-wooden-desk-dim', 142, 112, 42, 16, 'desk')}`;
          return `
            <rect x="18" y="58" width="84" height="82" rx="8" fill="#f4eee1" stroke="#d1b594" stroke-width="1.3"/>
            <rect x="126" y="58" width="84" height="82" rx="8" fill="#f4eee1" stroke="#d1b594" stroke-width="1.3"/>
            ${sym('sym-chalkboard-science', 30, 62, 60, 11, 'chalkboard')}
            ${sym('sym-chalkboard-math', 138, 62, 60, 11, 'chalkboard')}
            <line x1="102" y1="90" x2="126" y2="90" stroke="#a85c2d" stroke-width="2" stroke-dasharray="3 2"/>
            ${sym('sym-teacher-math', 97, 74, 34, 30, 'teacher')}
            ${sym('sym-wooden-desk-dim', 38, 114, 44, 15, 'desk')}${sym('sym-wooden-desk', 146, 114, 44, 15, 'desk')}`;
        };

        const cards = [
          { t: 0, title: 'Term 1', sub: 'Dedicated Science', col: '#d9ece7', ink: '#225852', note: 'Full reach · all rows lit' },
          { t: 1, title: 'Term 2', sub: 'Empty post (May)', col: '#f5e1dd', ink: '#8d332a', note: 'Teacher left · chair vacant' },
          { t: 2, title: 'Term 3', sub: '1 shared teacher', col: '#f6e8d4', ink: '#8c4f1e', note: 'Split across 2 rooms' },
        ];
        document.getElementById('stage').innerHTML = cards.map((c, i) => `
          <g class="clk" data-drill="1:${c.t}" transform="translate(${24 + i*242}, 14)">
            <rect width="228" height="224" rx="14" fill="${c.col}" stroke="${c.ink}" stroke-width="1.8"/>
            <text x="114" y="29" text-anchor="middle" font-size="16.5" font-weight="700" fill="${c.ink}">${c.title}</text>
            <text x="114" y="48" text-anchor="middle" font-size="11" font-weight="600" fill="#26221c">${c.sub}</text>
            ${miniRoom(c.t)}
            <text x="114" y="164" text-anchor="middle" font-size="10.5" fill="#4f463a">${c.note}</text>
            <rect x="54" y="182" width="120" height="24" rx="12" fill="${c.ink}"/>
            <text x="114" y="198" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fffaf2">Drill down ↓</text>
          </g>`).join('');
        return;
      }

      const dayCutoff = idx === 1 ? 20 : (idx === 2 ? (cursor.path[2]+1)*5 : clamp(cursor.path[2]*5 + cursor.path[3] + 1, 1, 20));
      const sp = snaps[dayCutoff - 1];
      const termIdx = cursor.path[1];
      document.getElementById('heading').textContent = `${LEVELS[idx].label} View — Accumulating Trust & Exclusion (Day ${dayCutoff} / 20)`;
      const m = document.getElementById('mood');
      m.textContent = sp.worst >= 4 ? `Back seats missed ${sp.worst}d straight` : 'Rotation keeping rows included';
      m.className = sp.worst >= 4 ? 'mood m-bad' : 'mood m-good';
      document.getElementById('caption').textContent = 'Switch Style / Seats above to watch illustrated students swap into or out of the front action zone — or drill down into a 40-minute Period!';
      document.getElementById('src-note').textContent = 'Illustrative simulation (mirrors src/core/interactionDynamics.ts) motivated by Adams & Biddle (1970) action-zone findings.';

      const rx = 18, ry = 8, rw = 426, rh = 240;
      const az = teachStyle === 'front_zone'
        ? `<path d="M44 76 L418 76 L418 134 L288 134 L288 188 L174 188 L174 134 L44 134 Z" fill="#d9823b" fill-opacity="0.16" stroke="#c26e2a" stroke-width="1.2" stroke-dasharray="4 3"/>
           <text x="412" y="72" text-anchor="end" font-size="8.5" font-weight="700" fill="#9c541d">Front action zone</text>` : '';
      let desks = '';
      for (const s of sp.students) {
        const r = Math.floor(s.seat / 4), c = s.seat % 4;
        const cx = rx + 68 + c * 96, cy = ry + 100 + r * 48;
        const col = s.rapport >= 0.62 ? '#225852' : (s.rapport >= 0.44 ? '#c9994a' : '#a3493e');
        desks += `<g transform="translate(${cx},${cy})">
          ${s.streak >= 3 ? `<rect x="-30" y="-16" width="60" height="36" rx="8" fill="none" stroke="#a3493e" stroke-width="1.5" stroke-dasharray="3 2"/>` : ''}
          ${sym(s.rapport < 0.4 ? 'sym-wooden-desk-dim' : 'sym-wooden-desk', -27, -13, 54, 20, 'desk')}
          ${sym(`sym-student-${s.id % 6}`, -14, -1, 26, 26, 'student', `opacity="${s.rapport < 0.4 ? 0.68 : 1}"`)}
          <rect x="6" y="-16" width="24" height="10.5" rx="5" fill="${col}"/>
          <text x="18" y="-8.5" text-anchor="middle" font-size="7.5" font-weight="700" fill="#fffaf2">${Math.round(s.rapport*100)}%</text>
          ${s.streak >= 2 ? `<rect x="-28" y="-16" width="32" height="10" rx="4" fill="#f5e1dd"/><text x="-12" y="-8.5" text-anchor="middle" font-size="7" font-weight="700" fill="#8d332a">${s.streak}d!</text>` : ''}
          <text x="-22" y="13" font-size="7.5" font-weight="700" fill="#5c5040">${String.fromCharCode(65+s.id)}</text>
        </g>`;
      }
      const px = 458, py = 8, pw = 286, ph = 240, cx = px+34, cy = py+58, cw = pw-52, ch = 104;
      const topPts = snaps.slice(0, dayCutoff).map((x, i) => `${(cx+(i/19)*cw).toFixed(1)},${(cy+ch-x.topR*ch).toFixed(1)}`).join(' ');
      const botPts = snaps.slice(0, dayCutoff).map((x, i) => `${(cx+(i/19)*cw).toFixed(1)},${(cy+ch-x.botR*ch).toFixed(1)}`).join(' ');

      document.getElementById('stage').innerHTML = `
        ${roomShell(rx, ry, rw, rh, termIdx===1?'sym-chalkboard-empty':(termIdx===2?'sym-chalkboard-math':'sym-chalkboard-science'), true, false)}
        ${az}${desks}
        ${termIdx===1 ? sym('sym-empty-chair', rx+rw/2-16, ry+34, 32, 28, 'empty-chair') : sym(termIdx===2?'sym-teacher-math':'sym-teacher-science', rx+rw/2-22, ry+28, 48, 42, 'teacher')}
        <text x="${rx+rw/2}" y="${ry+rh-6}" text-anchor="middle" font-size="8.8" font-weight="600" fill="#6b5c48">Badge = trust % · Red tag = missed days streak · A–L = same child</text>
        <rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="12" fill="#fffcf5" stroke="#d5cab4" stroke-width="1.6"/>
        <text x="${px+14}" y="${py+22}" font-size="12" font-weight="700" fill="#26221c">Top 3 vs. Bottom 3 trust</text>
        <text x="${px+14}" y="${py+36}" font-size="9.5" fill="#756b5d">Starts neutral (50%) · diverges over days</text>
        <line x1="${cx}" y1="${cy+ch*0.5}" x2="${cx+cw}" y2="${cy+ch*0.5}" stroke="#c8bc9f" stroke-dasharray="3 3"/>
        <polyline points="${topPts}" fill="none" stroke="#225852" stroke-width="2.6" stroke-linecap="round"/>
        <polyline points="${botPts}" fill="none" stroke="#a3493e" stroke-width="2.6" stroke-dasharray="5 3" stroke-linecap="round"/>
        <text x="${px+14}" y="${py+186}" font-size="10.5" font-weight="700" fill="#225852">Top 3 trust: ${Math.round(sp.topR*100)}%</text>
        <text x="${px+14}" y="${py+203}" font-size="10.5" font-weight="700" fill="#a3493e">Bottom 3 trust: ${Math.round(sp.botR*100)}%</text>
        <text x="${px+14}" y="${py+222}" font-size="9.5" fill="#5c5448">Front row share: ${Math.round(sp.fShare*100)}% (even = 33%)</text>`;
    }

    // ─── VIEW 3: ILLUSTRATED SEMINAR CIRCLE FOR DIRECTED ASYMMETRIC TIES (Real Class MP) ───
    function renderTies() {
      const base = tieLayer === 'diary' ? HS_DATA.diary : HS_DATA.friend;
      const adds = tieLayer === 'diary' ? userDiaryAdds : userFriendAdds;
      const edges = new Map();
      for (const [a, b, w] of [...base, ...adds]) if (a !== b) edges.set(`${a}|${b}`, (edges.get(`${a}|${b}`) || 0) + w);
      const nodes = HS_DATA.nodes, cx = 230, cy = 116, rad = 82, pos = {};
      nodes.forEach((n, i) => { const ang = -Math.PI/2 + (i/nodes.length)*Math.PI*2; pos[n] = { x: cx + Math.cos(ang)*rad, y: cy + Math.sin(ang)*rad }; });
      const seen = new Set(); let oneWay=0, unequal=0, symC=0;
      for (const k of edges.keys()) {
        const [a, b] = k.split('|'), pk = a<b?`${a}|${b}`:`${b}|${a}`;
        if (seen.has(pk)) continue; seen.add(pk);
        const wu = edges.get(`${a<b?a:b}|${a<b?b:a}`)||0, wv = edges.get(`${a<b?b:a}|${a<b?a:b}`)||0;
        if (wu>0 && wv>0) { if (wu===wv) symC++; else unequal++; } else oneWay++;
      }
      const tot = Math.max(1, oneWay+unequal+symC);
      const f = selectedNode || nodes[0];
      document.getElementById('heading').textContent = tieLayer === 'diary' ? 'Directed, Weighted Diary Ties (A → B ≠ B → A)' : 'Directed Friendships (One-Way vs Mutual)';
      const m = document.getElementById('mood'); m.textContent = `${oneWay} one-way · ${unequal} unequal`; m.className = 'mood m-warn';
      document.getElementById('caption').textContent = 'Focused on one student portrait by default so arrows stay readable (toggle "Show all ties" above for full class). Click any portrait or add a tie live.';
      document.getElementById('src-note').textContent = 'Real anonymous slice: SocioPatterns High School 2013 Class MP (CC-BY-NC-SA, Mastrandrea et al. 2015).';

      let eSvg = '';
      for (const [k, w] of edges.entries()) {
        const [a, b] = k.split('|'), rev = edges.get(`${b}|${a}`) || 0;
        const isOW = rev === 0;
        const isFocus = a === f || b === f;
        if (!showAllTies && !isFocus) continue;
        eSvg += curvedArrow(pos[a].x, pos[a].y, pos[b].x, pos[b].y, 16, isOW?'#b86125':'#225852', Math.min(4.2, 1.3+w*0.65), isOW?'4 3':'', isOW?'arr-amber':'arr-teal', isFocus ? 0.94 : 0.25, 20, 21);
      }
      const nSvg = nodes.map((n, i) => {
        const p = pos[n], isSel = n === f;
        return `<g class="clk" data-tie-node="${n}" transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})">
          <circle r="${isSel?20:17}" fill="${isSel?'#d9ece7':'#fffcf5'}" stroke="${isSel?'#225852':'#b9ab92'}" stroke-width="${isSel?2.6:1.4}"/>
          ${sym(`sym-student-${i % 6}`, -15, -15, 30, 30, 'student')}
          <rect x="8" y="8" width="14" height="12" rx="4" fill="${isSel?'#225852':'#26221c'}"/>
          <text x="15" y="17" text-anchor="middle" font-size="8" font-weight="700" fill="#fffaf2">${n}</text>
        </g>`;
      }).join('');

      let rows = '', ri = 0;
      for (const n of nodes) {
        if (n===f || ri>=6) continue;
        const wo = edges.get(`${f}|${n}`)||0, wi = edges.get(`${n}|${f}`)||0;
        if (!wo && !wi) continue;
        const b = wo>0 && wi===0 ? 'one-way →' : (wi>0 && wo===0 ? '← one-way' : (wo!==wi ? 'unequal' : 'equal'));
        rows += `<text x="476" y="${80+ri*23}" font-size="10.5" font-weight="700" fill="#26221c">${f} ↔ ${n}</text><text x="568" y="${80+ri*23}" font-size="10" fill="#225852" font-weight="600">→ ${wo}</text><text x="612" y="${80+ri*23}" font-size="10" fill="#8c4f1e" font-weight="600">← ${wi}</text><text x="724" y="${80+ri*23}" text-anchor="end" font-size="9.5" font-weight="700" fill="${b.includes('one-way')?'#8c4f1e':'#225852'}">${b}</text>`;
        ri++;
      }
      document.getElementById('stage').innerHTML = `
        <rect x="18" y="8" width="426" height="240" rx="12" fill="#f4eee1" stroke="#b9ab92" stroke-width="2"/>
        <circle cx="${cx}" cy="${cy}" r="64" fill="#e9dfc9" fill-opacity="0.6" stroke="#c8b798" stroke-width="1.4" stroke-dasharray="4 3"/>
        ${eSvg}${nSvg}
        <text x="${cx}" y="241" text-anchor="middle" font-size="8.8" font-weight="600" fill="#6b5c48">Opposite curved arcs keep A→B and B→A distinct · Click any portrait</text>
        <rect x="458" y="8" width="286" height="240" rx="12" fill="#fffcf5" stroke="#d5cab4" stroke-width="1.6"/>
        <text x="472" y="29" font-size="12" font-weight="700" fill="#26221c">Student ${f} — Asymmetric ties</text>
        <text x="472" y="47" font-size="9.5" fill="#756b5d">One-way: ${Math.round(oneWay/tot*100)}% · Unequal: ${Math.round(unequal/tot*100)}% · Equal: ${Math.round(symC/tot*100)}%</text>
        <line x1="472" y1="58" x2="726" y2="58" stroke="#e2d7c2"/>${rows}
        <text x="472" y="232" font-size="9.2" fill="#5c5448">Width = weight · Dashed = missing reverse</text>`;
    }

    // ─── VIEW 4: ILLUSTRATED TEACHER'S WEEK (with real role icons!) ───
    function renderTeacher() {
      const term = cursor.path[1] + 1;
      const ov = term === 2 ? 1 : (term === 3 ? 0.35 : 0);
      document.getElementById('heading').textContent = `One Teacher’s Week — Term ${term}`;
      const m = document.getElementById('mood'); m.textContent = term===2?'Spilling past a full week':(term===3?'Mildly stretched':'Balanced week'); m.className = term===2?'mood m-bad':(term===3?'mood m-warn':'mood m-good');
      document.getElementById('caption').textContent = 'Same teacher across Term 1–3 (change the Term in the drill-down bar above to watch her week spill past capacity in Term 2!).';
      document.getElementById('src-note').textContent = 'Synthetic multi-role capacity view linked to the shared nested Term selector.';
      const roles = [
        { l: 'Teaching', s: 'Teach', ico: 'sym-ico-teach', w: lerp(225,244,ov), c: '#2f6b6d' },
        { l: 'Prep & marking', s: 'Prep', ico: 'sym-ico-prep', w: lerp(130,134,ov), c: '#5c8a72' },
        { l: 'Mentoring', s: 'Mentor', ico: 'sym-ico-mentor', w: lerp(80,74,ov), c: '#84a27d' },
        { l: 'Registers', s: 'Admin', ico: 'sym-ico-admin', w: lerp(72,74,ov), c: '#b89b62' },
        { l: 'Corridor', s: 'Walk', ico: 'sym-ico-walk', w: lerp(48,56,ov), c: '#9a8c7a' },
      ];
      if (ov > 0.04) roles.push({ l: 'Covering gap!', s: 'Gap!', ico: 'sym-ico-gap', w: lerp(0,124,ov), c: '#b95838', sp: true });
      let x = 58, bi = 0;
      const bars = roles.map((r) => {
        const bw = Math.max(2, r.w-4);
        const icon = bw > 34 ? sym(r.ico, x + bw/2 - 9, 102, 18, 18, 'role-icon') : '';
        const t = bw > 64 ? `<text x="${(x+bw/2).toFixed(1)}" y="138" text-anchor="middle" font-size="11" font-weight="700" fill="#fffaf2">${r.l}</text>`
          : (bw > 22 ? `<text x="${(x+bw/2).toFixed(1)}" y="${bi++%2===0?178:192}" text-anchor="middle" font-size="10" font-weight="600" fill="${r.sp?'#8d332a':'#6b6154'}">${r.s}</text>` : '');
        const o = `<rect x="${x.toFixed(1)}" y="92" width="${bw.toFixed(1)}" height="58" rx="9" fill="${r.c}" ${r.sp?'stroke="#7d2c1b" stroke-width="2" stroke-dasharray="5 3"':''}/>${icon}${t}`;
        x += r.w; return o;
      }).join('');
      document.getElementById('stage').innerHTML = `<rect x="52" y="78" width="584" height="86" rx="14" fill="none" stroke="#8a7f6c" stroke-width="1.6" stroke-dasharray="5 4"/>
        <text x="58" y="66" font-size="12" font-weight="700" fill="#524a3e">Normal school week capacity</text>
        <line x1="636" y1="50" x2="636" y2="202" stroke="${ov>0.5?'#8d332a':'#8a7f6c'}" stroke-width="1.6" stroke-dasharray="4 3"/>
        <text x="642" y="62" font-size="11" font-weight="700" fill="${ov>0.5?'#8d332a':'#6b6154'}">Week limit</text>${bars}
        ${sym('sym-teacher-science', 58, 198, 52, 46, 'teacher')}
        <text x="118" y="218" font-size="12" font-weight="700" fill="#26221c">She carries ${roles.length} roles at once</text>
        <text x="118" y="236" font-size="11" fill="#6b6154">Classroom, corridor, marking desk, and home — same person, finite week</text>`;
    }

    function calcGini(vals) {
      const n = vals.length; if (!n) return 0;
      const s = vals.slice().sort((a, b) => a - b);
      const tot = s.reduce((a, b) => a + b, 0); if (tot <= 0) return 0;
      let w = 0; for (let i = 0; i < n; i++) w += (i + 1) * s[i];
      return clamp((2 * w) / (n * tot) - (n + 1) / n, 0, 1);
    }

    function runExactBrowserSim(mode, mob) {
      const rows = 3, cols = 4, n = 12, days = 20, tau = 5, cont = 0.1, mult = mode === 'broadcast' ? 0.35 : 1.0;
      const st = Array.from({ length: n }, (_, i) => ({ id: i, seat: i, cum: 0, last: 0, streak: 0, maxStreak: 0, rapport: 0.5, eng: 0.55 }));
      const hEvs = []; let step = 0, lastF = 0;
      for (let day = 1; day <= days; day++) {
        if (day > 1 && mob === 'day_rotate') st.forEach((s) => s.seat = (s.seat + cols) % n);
        const missed = new Array(n).fill(true);
        for (let p = 1; p <= 6; p++) {
          const raw = Array.from({ length: n }, (_, idx) => {
            const r = Math.floor(idx / cols), c = idx % cols;
            if (mode === 'broadcast') return 1;
            if (mode === 'front_zone') return r===0 && (c===1||c===2) ? 6 : (r===0 ? 3.6 : ((c===1||c===2)&&r<=1 ? 2.6 : (r===2 ? 0.28 : 0.85)));
            return (r === step % rows ? 2.4 : 1) * (((idx + step) % n) === 0 ? 1.5 : 1);
          });
          const ws = raw.reduce((a, b) => a + b, 0) || 1;
          const sEng = new Array(n).fill(0.5); st.forEach((s) => { sEng[s.seat] = s.eng; });
          let fa = 0, ta = 0;
          st.forEach((s, i) => {
            const c = s.seat % cols, att = (raw[s.seat] / ws) * 12;
            s.last = att; s.cum += att; ta += att; if (s.seat < cols) fa += att;
            if (att * mult >= 0.75) missed[i] = false;
            const nb = []; if (c > 0) nb.push(sEng[s.seat - 1]); if (c < cols - 1) nb.push(sEng[s.seat + 1]);
            const nm = nb.length ? nb.reduce((a, b) => a + b, 0) / nb.length : s.eng;
            const tgt = clamp(0.22 + Math.min(0.45, att * mult * 0.48) + (s.rapport - 0.5) * 0.42 + (nm - s.eng) * cont, 0, 1);
            s.eng = clamp(s.eng * 0.65 + tgt * 0.35, 0, 1);
          });
          lastF = ta ? fa / ta : 0; step++;
          const pTgts = st.filter((s) => s.last * mult >= 0.75).map((s) => s.id);
          if (pTgts.length) hEvs.push({ src: 'T', tgts: pTgts });
        }
        st.forEach((s, i) => {
          s.streak = missed[i] ? s.streak + 1 : 0;
          s.maxStreak = Math.max(s.maxStreak, s.streak);
          const sig = missed[i] ? clamp(0.28 - s.streak * 0.025, 0, 1) : clamp(0.58 + s.eng * 0.35, 0, 1);
          s.rapport = clamp(s.rapport + (sig - s.rapport) / tau, 0, 1);
        });
      }
      const gini = calcGini(st.map((s) => s.cum));
      const maxStreak = Math.max(...st.map((s) => s.maxStreak));
      const rec = new Array(n).fill(0); let shared = 0;
      hEvs.forEach((e) => { if (e.tgts.length >= 2) shared++; e.tgts.forEach((t) => rec[t]++); });
      const activeRatio = rec.filter((c) => c > 0).length / n;
      const spread = 1 - calcGini(rec);
      const ds = {
        div: clamp(0.5 * activeRatio + 0.5 * (mode === 'circulating_all' ? 0.68 : (mode === 'front_zone' ? 0.42 : 0.12)), 0, 1),
        red: hEvs.length ? clamp(shared / hEvs.length, 0, 1) : 0,
        bal: clamp(0.6 * spread + 0.4 * Math.max(0, 1 - Math.abs(activeRatio - 0.65)), 0, 1),
        nbr: mode === 'circulating_all' ? 0.58 : (mob === 'day_rotate' ? 0.44 : (mode === 'front_zone' ? 0.22 : 0.08)),
        ctl: mode === 'circulating_all' ? 0.52 : (mob === 'day_rotate' ? 0.36 : 0.15),
      };
      // Deterministic RHEM-style seeded null permutation check
      let a = 42 >>> 0; const rnd = () => { a=(a+0x6d2b79f5)|0; let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; };
      const nullG = [];
      for (let p = 0; p < 60; p++) {
        const tot = new Array(n).fill(0);
        hEvs.forEach((e) => { const picked = new Set(); let g = 0; while (picked.size < e.tgts.length && g++ < 60) picked.add(Math.floor(rnd() * n)); picked.forEach((k) => tot[k]++); });
        nullG.push(calcGini(tot));
      }
      const nm = nullG.reduce((x, y) => x + y, 0) / nullG.length;
      const ns = Math.sqrt(nullG.reduce((x, v) => x + (v - nm) ** 2, 0) / nullG.length);
      const obsG = calcGini(rec);
      const z = ns > 1e-9 ? (obsG - nm) / ns : 0;
      const verdict = hEvs.length === 0 ? 'Passive broadcast only' : (z > 2 ? 'Worse than chance' : (z < -2 ? 'More even than chance' : 'Within chance'));
      return { gini, fShare: lastF, maxStreak, ds, z, verdict, groupCount: hEvs.length };
    }

    function renderCompare() {
      const m = document.getElementById('mood');
      const stage = document.getElementById('stage');
      if (compareView === 'dual') {
        const rows = [
          ['Broadcast · Fixed', 'broadcast', 'fixed'],
          ['Front few · Fixed', 'front_zone', 'fixed'],
          ['Front few · Daily rotate', 'front_zone', 'day_rotate'],
          ['Walk room · Fixed', 'circulating_all', 'fixed'],
        ];
        const activeKey = `${teachStyle}/${seatMob}`;
        const activeRow = rows.find(([, mo, mb]) => `${mo}/${mb}` === activeKey) || rows[1];
        const selMode = activeRow[1], selMob = activeRow[2];
        const live = runExactBrowserSim(selMode, selMob);
        const mesaSel = MESA_DATA.scenarios[`${selMode}/${selMob}`].summary;
        const agreed = Math.abs(live.gini - mesaSel.finalGini) < 1e-6 && live.maxStreak === mesaSel.maxMissedStreakDays;
        document.getElementById('heading').textContent = `Live Browser Engine vs. Mesa ${MESA_DATA.engineVersion} — ${activeRow[0]}`;
        m.textContent = agreed ? `Match · ${live.verdict}` : 'Drift detected!';
        m.className = `mood ${agreed ? (live.z > 2 ? 'm-warn' : 'm-good') : 'm-bad'}`;
        const tableRows = rows.map(([label, mo, mb], idx) => {
          const key = `${mo}/${mb}`;
          const ts = runExactBrowserSim(mo, mb);
          const ms = MESA_DATA.scenarios[key].summary;
          const ok = Math.abs(ts.gini - ms.finalGini) < 1e-6 && ts.maxStreak === ms.maxMissedStreakDays;
          const sel = mo === selMode && mb === selMob;
          const y = 78 + idx * 31;
          const col = ts.gini > 0.35 ? '#8d332a' : (ts.gini > 0.1 ? '#8c4f1e' : '#225852');
          return `<g class="clk" data-pick-sc="${mo}:${mb}">
            <rect x="24" y="${y-16}" width="406" height="26" rx="6" fill="${sel ? '#e3f1ed' : (idx%2===0?'#fffcf5':'#f2ebdd')}" stroke="${sel ? '#2c6469' : '#dfd5c1'}" stroke-width="${sel ? 1.8 : 1}"/>
            <text x="34" y="${y+1}" font-size="10.6" font-weight="${sel ? 700 : 600}" fill="#26221c">${label}</text>
            <text x="198" y="${y+1}" font-size="10.5" font-weight="700" fill="${col}" text-anchor="middle">${ts.gini.toFixed(3)}</text>
            <text x="276" y="${y+1}" font-size="10.5" fill="#4c4234" text-anchor="middle">${Math.round(ts.fShare*100)}%</text>
            <text x="348" y="${y+1}" font-size="10.5" fill="#4c4234" text-anchor="middle">${ts.maxStreak}d</text>
            <text x="406" y="${y+1}" font-size="10" font-weight="700" fill="${ok ? '#225852' : '#8d332a'}" text-anchor="middle">${ok ? 'Match' : 'Diff'}</text>
          </g>`;
        }).join('');
        const conds = [
          ['sym-ico-diversity', 'Internal diversity', live.ds.div, '#2c6469'],
          ['sym-ico-redundancy', 'Shared overlap', live.ds.red, '#527b73'],
          ['sym-ico-constraint', 'Enabling balance', live.ds.bal, '#8c4f1e'],
          ['sym-ico-neighbor', 'Neighbor talk (est.)', live.ds.nbr, '#2c6469'],
          ['sym-ico-control', 'Shared control (est.)', live.ds.ctl, '#8c4f1e'],
        ];
        const gaugeSvg = conds.map(([ico, lbl, v, col], i) => {
          const y = 70 + i * 33;
          return `${sym(ico, 458, y - 10, 18, 18)}
            <text x="482" y="${y+2}" font-size="10.1" font-weight="600" fill="#26221c">${lbl}</text>
            <text x="724" y="${y+2}" font-size="10" font-weight="700" fill="${col}" text-anchor="end">${Math.round(v*100)}%</text>
            <rect x="482" y="${y+8}" width="242" height="5" rx="3" fill="#e5dccb"/>
            <rect x="482" y="${y+8}" width="${Math.round(242*v)}" height="5" rx="3" fill="${col}"/>`;
        }).join('');
        stage.innerHTML = `<rect x="14" y="14" width="426" height="226" rx="12" fill="#fbf7ee" stroke="#d5cab4" stroke-width="1.4"/>
          ${sym('sym-ico-ts', 24, 24, 18, 18)}<text x="47" y="37" font-size="11.5" font-weight="700" fill="#26221c">Live browser</text>
          <text x="136" y="37" font-size="11" fill="#8a7f6c">vs.</text>
          ${sym('sym-ico-mesa', 157, 24, 18, 18)}<text x="180" y="37" font-size="11.5" font-weight="700" fill="#26221c">Mesa ${MESA_DATA.engineVersion} (Python)</text>
          <text x="34" y="56" font-size="9.5" font-weight="700" fill="#756b5d">Scenario</text>
          <text x="198" y="56" font-size="9.5" font-weight="700" fill="#756b5d" text-anchor="middle">Inequality</text>
          <text x="276" y="56" font-size="9.5" font-weight="700" fill="#756b5d" text-anchor="middle">Front %</text>
          <text x="348" y="56" font-size="9.5" font-weight="700" fill="#756b5d" text-anchor="middle">Miss</text>
          <text x="406" y="56" font-size="9.5" font-weight="700" fill="#756b5d" text-anchor="middle">Check</text>
          ${tableRows}
          <text x="26" y="218" font-size="9.8" fill="#4c4234">Random baseline (60 runs): <tspan font-weight="700" fill="${live.z > 2 ? '#8d332a' : '#225852'}">${live.verdict}</tspan> · ${live.groupCount} group events</text>
          <rect x="448" y="14" width="298" height="226" rx="12" fill="#fffcf5" stroke="#d5cab4" stroke-width="1.4"/>
          <text x="460" y="36" font-size="11.5" font-weight="700" fill="#26221c">Five Enabling Conditions</text>
          <text x="460" y="50" font-size="9.5" fill="#756b5d">Live for ${activeRow[0]} (proxies, not guarantees)</text>
          ${gaugeSvg}
          <text x="460" y="226" font-size="9.2" fill="#7b7060">Complex adaptive systems ≠ clockwork machines</text>`;
        document.getElementById('caption').textContent = `Click any scenario row above to run the zero-dep browser engine live against real Mesa ${MESA_DATA.engineVersion} traces, recompute the 60-run random baseline (${live.verdict}), and update the Davis & Sumara (2006) condition gauges.`;
        document.getElementById('src-note').textContent = 'Code: MIT · Chance check: seeded shuffle inspired by RHEM (not Cox regression) · Davis & Sumara (2006–2026).';
      } else if (compareView === 'hyper') {
        document.getElementById('heading').textContent = 'Group Event vs. Individual Arrows — Why Simultaneous Context Matters';
        m.textContent = `${PS_FULL_META.groups} inferred groups (2h real data)`;
        m.className = 'mood m-warn';
        const desks = [0,1,2,3].map((i) => `${sym('sym-wooden-desk', 56 + i*72, 134, 62, 22)}${sym(`sym-student-${i}`, 69 + i*72, 152, 36, 36)}`).join('');
        const desksR = [0,1,2,3].map((i) => `${sym('sym-wooden-desk', 426 + i*72, 134, 62, 22)}${sym(`sym-student-${i}`, 439 + i*72, 152, 36, 36)}`).join('');
        const arrows = [0,1,2,3].map((i) => `<line x1="562" y1="84" x2="${457 + i*72}" y2="132" stroke="#8c4f1e" stroke-width="2" stroke-dasharray="4 2"/>`).join('');
        stage.innerHTML = `<rect x="20" y="14" width="350" height="226" rx="12" fill="#fbf7ee" stroke="#2c6469" stroke-width="1.6"/>
          <text x="36" y="36" font-size="12" font-weight="700" fill="#225852">Higher-order group event</text>
          ${sym('sym-teacher-science', 166, 38, 52, 46, 'teacher')}
          ${sym('sym-group-beam', 46, 66, 294, 86)}
          ${desks}
          <text x="195" y="206" font-size="10.2" font-weight="600" fill="#225852" text-anchor="middle">1 shared moment reaching 4 learners together</text>
          <text x="195" y="222" font-size="9.4" fill="#6b6154" text-anchor="middle">Preserves simultaneous turn-taking and shared focus</text>
          <rect x="390" y="14" width="350" height="226" rx="12" fill="#fbf7ee" stroke="#8c4f1e" stroke-width="1.6"/>
          <text x="406" y="36" font-size="12" font-weight="700" fill="#8c4f1e">Flattened into 4 separate arrows</text>
          ${sym('sym-teacher-science', 536, 38, 52, 46, 'teacher')}
          ${arrows}
          ${desksR}
          <text x="565" y="206" font-size="10.2" font-weight="600" fill="#8d332a" text-anchor="middle">Drops simultaneity (lossy projection)</text>
          <text x="565" y="222" font-size="9.4" fill="#6b6154" text-anchor="middle">Looks identical to 4 separate 1-on-1 chats</text>`;
        document.getElementById('caption').textContent = `Full Class 2B (26 students, 2-hour window including break) logged ${PS_FULL_META.events} proximity ticks and ${PS_FULL_META.groups} inferred co-presence clusters across ${PS_FULL_META.otherClasses} other classes — sensors show closeness, not who spoke to whom.`;
        document.getElementById('src-note').textContent = 'Real data slice: SocioPatterns Primary School Class 2B (CC-BY-NC-SA-3.0, separate from MIT code).';
      } else if (compareView === 'oulad') {
        document.getElementById('heading').textContent = 'Long-Horizon Real Course Activity (41 Weeks — Open University)';
        const dist = OULAD_DATA.cohorts.Distinction;
        const pass = OULAD_DATA.cohorts.Pass;
        const fail = OULAD_DATA.cohorts.Fail;
        const wdraw = OULAD_DATA.cohorts.Withdrawn;
        m.textContent = `${dist.studentCount + pass.studentCount + fail.studentCount + wdraw.studentCount} real learners`;
        m.className = 'mood m-neu';
        const rawPeak = Math.max(...dist.meanClicksPerStudentByWeek, ...pass.meanClicksPerStudentByWeek, ...fail.meanClicksPerStudentByWeek, ...wdraw.meanClicksPerStudentByWeek, 10);
        const maxV = Math.ceil(rawPeak / 50) * 50;
        const pLine = (arr, col, dash) => {
          const d = arr.map((v, i) => `${i===0?'M':'L'}${(64 + (i/40)*470).toFixed(1)},${(202 - Math.min(1, v/maxV)*152).toFixed(1)}`).join(' ');
          return `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.3" ${dash?`stroke-dasharray="${dash}"`:''}/>`;
        };
        stage.innerHTML = `<rect x="20" y="14" width="530" height="226" rx="12" fill="#fffcf5" stroke="#d5cab4" stroke-width="1.4"/>
          <line x1="64" y1="48" x2="64" y2="202" stroke="#b3a792" stroke-width="1.2"/>
          <line x1="64" y1="202" x2="534" y2="202" stroke="#b3a792" stroke-width="1.2"/>
          <text x="56" y="54" font-size="9.5" fill="#756b5d" text-anchor="end">${maxV}</text>
          <text x="56" y="128" font-size="9.5" fill="#756b5d" text-anchor="end">${Math.round(maxV/2)}</text>
          <text x="56" y="205" font-size="9.5" fill="#756b5d" text-anchor="end">0</text>
          <text x="64" y="218" font-size="9.5" fill="#756b5d">Wk 0</text>
          <text x="299" y="218" font-size="9.5" fill="#756b5d" text-anchor="middle">Wk 20</text>
          <text x="534" y="218" font-size="9.5" fill="#756b5d" text-anchor="end">Wk 40</text>
          ${pLine(dist.meanClicksPerStudentByWeek, '#225852', '')}
          ${pLine(pass.meanClicksPerStudentByWeek, '#527b73', '6 3')}
          ${pLine(fail.meanClicksPerStudentByWeek, '#8c4f1e', '4 3')}
          ${pLine(wdraw.meanClicksPerStudentByWeek, '#8d332a', '2 3')}
          <rect x="566" y="14" width="174" height="226" rx="12" fill="#fbf7ee" stroke="#d5cab4" stroke-width="1.4"/>
          <text x="580" y="38" font-size="11.5" font-weight="700" fill="#26221c">Outcome cohorts</text>
          <line x1="580" y1="68" x2="604" y2="68" stroke="#225852" stroke-width="2.6"/><text x="610" y="72" font-size="10.5" fill="#26221c">Distinction (${dist.studentCount})</text>
          <line x1="580" y1="98" x2="604" y2="98" stroke="#527b73" stroke-width="2.4" stroke-dasharray="6 3"/><text x="610" y="102" font-size="10.5" fill="#26221c">Pass (${pass.studentCount})</text>
          <line x1="580" y1="128" x2="604" y2="128" stroke="#8c4f1e" stroke-width="2.4" stroke-dasharray="4 3"/><text x="610" y="132" font-size="10.5" fill="#26221c">Fail (${fail.studentCount})</text>
          <line x1="580" y1="158" x2="604" y2="158" stroke="#8d332a" stroke-width="2.4" stroke-dasharray="2 3"/><text x="610" y="162" font-size="10.5" fill="#26221c">Withdrawn (${wdraw.studentCount})</text>
          <text x="580" y="198" font-size="9.3" fill="#6b6154">Mean weekly online</text>
          <text x="580" y="211" font-size="9.3" fill="#6b6154">clicks per learner</text>`;
        document.getElementById('caption').textContent = 'Short 2-day room sensors miss slow seasonal drift. Real 41-week Open University logs show how outcome cohorts separate steadily across months — while reminding us clicks are not comprehension.';
        document.getElementById('src-note').textContent = 'Real data: Open University Learning Analytics Dataset Module AAA (CC-BY-4.0, Kuzilek et al. 2017).';
      } else {
        document.getElementById('heading').textContent = 'Accountable Model Card (ODD + VISA + Fail-Loudly Policy)';
        m.textContent = `Seed ${ODD_VISA.seed} · Strict validation`;
        m.className = 'mood m-good';
        const lines = [
          ['Title', ODD_VISA.title],
          ['Purpose', 'Compare broadcast, front-few, and walk-room styles under finite time'],
          ['Grid & horizon', `${ODD_VISA.spatialScale.rows} × ${ODD_VISA.spatialScale.cols} room · ${ODD_VISA.temporalScale.horizonSteps} days · 6 lessons/day`],
          ['Conserved rule', 'Total teacher attention per lesson stays fixed (zero hidden bonus)'],
          ['Error policy', 'Reject invalid inputs loudly — zero silent placeholder defaults'],
          ['Reproducibility', `Fixed seed ${ODD_VISA.seed} · checked across Browser TS and Mesa ${MESA_DATA.engineVersion}`],
          ['Non-claim', 'Stylized scaffold (Adams & Biddle; Davis & Sumara) — not a forecast of grades'],
        ];
        stage.innerHTML = `<rect x="20" y="14" width="720" height="226" rx="12" fill="#fffcf5" stroke="#d5cab4" stroke-width="1.4"/>
          ${lines.map(([k, v], i) => {
            const y = 44 + i * 28;
            return `<text x="38" y="${y}" font-size="10.2" font-weight="700" fill="#756b5d">${k}</text>
              <text x="152" y="${y}" font-size="10.6" fill="#26221c">${v}</text>
              ${i < lines.length - 1 ? `<line x1="38" y1="${y+10}" x2="722" y2="${y+10}" stroke="#efe7d7" stroke-width="1"/>` : ''}`;
          }).join('')}`;
        document.getElementById('caption').textContent = 'Following recent accountability audits (ODD+LLM, VISA, and UNU Sept 2026), every rule, seed, conserved quantity, and boundary claim is published explicitly with no silent fallback values.';
        document.getElementById('src-note').textContent = 'Specification source: classroom.odd-visa.json · License: MIT code, separate CC licenses on empirical datasets.';
      }
    }

    function updateChrome() {
      renderDrillBar();
      const showTies = tab === 'ties';
      const showCmp = tab === 'compare';
      const showDriftCtrls = tab === 'time' && cursor.activeIdx >= 1 && cursor.activeIdx <= 3;
      document.getElementById('ties-layer-pills').style.display = showTies ? 'flex' : 'none';
      document.getElementById('ties-controls').style.display = showTies ? 'flex' : 'none';
      document.getElementById('compare-pills').style.display = showCmp ? 'flex' : 'none';
      document.getElementById('drift-inline-pills').style.display = showDriftCtrls ? 'flex' : 'none';
      document.getElementById('drill-bar').style.display = showCmp ? 'none' : 'flex';
      document.getElementById('scrub-row').style.display = (tab === 'time' && cursor.activeIdx === 4) ? 'flex' : 'none';
      document.getElementById('period-slider').value = String(Math.round(periodT * 1000));
      document.getElementById('play-btn').textContent = playing ? 'Pause' : 'Play';
      document.getElementById('btn-show-all').classList.toggle('on', showAllTies);
      document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('on', b.getAttribute('data-tab') === tab));
      document.querySelectorAll('[data-layer]').forEach((b) => b.classList.toggle('on', b.getAttribute('data-layer') === tieLayer));
      document.querySelectorAll('[data-cmp]').forEach((b) => b.classList.toggle('on', b.getAttribute('data-cmp') === compareView));
      document.querySelectorAll('[data-style]').forEach((b) => b.classList.toggle('on', b.getAttribute('data-style') === teachStyle));
      document.querySelectorAll('[data-mob]').forEach((b) => b.classList.toggle('on', b.getAttribute('data-mob') === seatMob));
    }

    function render() {
      updateChrome();
      if (tab === 'ties') renderTies();
      else if (tab === 'teacher') renderTeacher();
      else if (tab === 'compare') renderCompare();
      else if (cursor.activeIdx === 4) renderPeriodView();
      else renderYearOrTermView();
    }

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (playing && tab === 'time' && cursor.activeIdx === 4) {
        clockPhase += dt;
        periodT = (periodT + dt / 24) % 1;
        render();
      }
      requestAnimationFrame(tick);
    }

    const sf = document.getElementById('sel-from'), st = document.getElementById('sel-to');
    HS_DATA.nodes.forEach((n, i) => { sf.add(new Option(n, n, i===0, i===0)); st.add(new Option(n, n, i===1, i===1)); });
    document.getElementById('btn-add-tie').onclick = () => {
      const a = sf.value, b = st.value, w = Number(document.getElementById('sel-w').value);
      if (a === b) return;
      if (tieLayer === 'diary') userDiaryAdds.push([a, b, w]); else userFriendAdds.push([a, b, 1]);
      selectedNode = a; render();
    };
    document.getElementById('btn-reset-ties').onclick = () => { userDiaryAdds = []; userFriendAdds = []; selectedNode = 'A'; render(); };
    document.getElementById('btn-show-all').onclick = () => { showAllTies = !showAllTies; render(); };

    document.getElementById('btn-up').onclick = () => drillUp();
    document.getElementById('drill-bar').addEventListener('click', (e) => {
      const up = e.target.closest('[data-up-to]');
      if (up) { drillUp(Number(up.getAttribute('data-up-to'))); return; }
      const dr = e.target.closest('[data-drill]');
      if (dr) { const [li, ci] = dr.getAttribute('data-drill').split(':').map(Number); drillDownTo(li, ci); }
    });
    document.getElementById('stage').addEventListener('pointerdown', (e) => {
      const dr = e.target.closest('[data-drill]');
      if (dr) { const [li, ci] = dr.getAttribute('data-drill').split(':').map(Number); drillDownTo(li, ci); return; }
      const addT = e.target.closest('[data-add-t]');
      if (addT) { userLessonEvents.push({ t: Math.round(periodT * PS_DATA.durationSec), a: 'T', b: addT.getAttribute('data-add-t'), k: 't' }); render(); return; }
      const tn = e.target.closest('[data-tie-node]');
      if (tn) { selectedNode = tn.getAttribute('data-tie-node'); render(); return; }
      const psEl = e.target.closest('[data-pick-sc]');
      if (psEl) { const [mo, mb] = psEl.getAttribute('data-pick-sc').split(':'); teachStyle = mo; seatMob = mb; render(); }
    });
    document.querySelectorAll('.mode-btn').forEach((b) => b.onclick = () => { tab = b.getAttribute('data-tab'); render(); });
    document.querySelectorAll('[data-layer]').forEach((b) => b.onclick = () => { tieLayer = b.getAttribute('data-layer'); render(); });
    document.querySelectorAll('[data-cmp]').forEach((b) => b.onclick = () => { compareView = b.getAttribute('data-cmp'); render(); });
    document.querySelectorAll('[data-style]').forEach((b) => b.onclick = () => { teachStyle = b.getAttribute('data-style'); render(); });
    document.querySelectorAll('[data-mob]').forEach((b) => b.onclick = () => { seatMob = b.getAttribute('data-mob'); render(); });
    document.getElementById('period-slider').addEventListener('input', (e) => { playing = false; periodT = Number(e.target.value) / 1000; render(); });
    document.getElementById('play-btn').onclick = () => { playing = !playing; render(); };

    render();
    requestAnimationFrame(tick);
  </script>
</body>
</html>
"""

ps_full_meta = {
    "events": len(ps_full["events"]),
    "groups": len(ps_full["inferredGroups"]),
    "students": ps_full["class2BStudentCount"],
    "otherClasses": len(ps_full["crossClassSummary"]["otherClasses"]),
}

final = (
    HTML.replace("__SYMBOL_DEFS__", DEFS_INNER)
        .replace("__PS_DATA__", json.dumps(ps_compact, separators=(",", ":")))
        .replace("__HS_DATA__", json.dumps(hs_compact, separators=(",", ":")))
        .replace("__MESA_DATA__", json.dumps(mesa_bundle, separators=(",", ":")))
        .replace("__PS_FULL_META__", json.dumps(ps_full_meta, separators=(",", ":")))
        .replace("__OULAD_DATA__", json.dumps(oulad, separators=(",", ":")))
        .replace("__ODD_VISA__", json.dumps(odd_visa, separators=(",", ":")))
)
OUT_HTML.write_text(final)
print("Built illustrated v4:", OUT_HTML, "bytes:", len(final))
