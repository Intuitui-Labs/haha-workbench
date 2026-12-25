#!/usr/bin/env node
/**
 * Executable Gate 3 & 4 check:
 *   - Audits all repo skin packs (semiotics + human-label leak check)
 *   - Validates all *.visual.json manifests (decoupled skeleton/notation/spatial/dressing/
 *     nested-temporality/motion contracts + linked skeleton changeLog IDs + linked HTML leaks)
 *   - Supports CLI querying over manifests:
 *       node ./scripts/check-visual-labels.mjs --query motionMode=data_driven --query temporalLevel=week
 *   - Or checks explicit target file(s):
 *       node ./scripts/check-visual-labels.mjs <file.html|skin.json|foo.visual.json>
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');

async function loadCoreModules() {
  const skinDist = path.join(REPO_ROOT, 'dist', 'core', 'visualSkin.js');
  const craftDist = path.join(REPO_ROOT, 'dist', 'core', 'visualCraft.js');
  if (!fs.existsSync(skinDist) || !fs.existsSync(craftDist)) {
    throw new Error('Built output missing in dist/core — run `pnpm run build:lib` first.');
  }
  const skinMod = await import(pathToFileURL(skinDist).href);
  const craftMod = await import(pathToFileURL(craftDist).href);
  return { ...skinMod, ...craftMod };
}

function walkExamples(predicate) {
  const out = [];
  const exDir = path.join(REPO_ROOT, 'examples');
  if (!fs.existsSync(exDir)) return out;
  for (const entry of fs.readdirSync(exDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const sub = path.join(exDir, entry.name);
    for (const file of fs.readdirSync(sub)) {
      if (predicate(file)) out.push(path.join(sub, file));
    }
  }
  return out.sort();
}

function extractHtmlHumanEntries(html, sourceLabel) {
  const entries = [];
  const stripped = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, '\n');
  stripped.split(/\n+/).forEach((line, idx) => {
    const t = line.replace(/&[a-z]+;|&#\d+;/gi, ' ').trim();
    if (t) entries.push({ path: `${sourceLabel}:dom:${idx + 1}`, text: t });
  });
  for (const m of html.matchAll(/\b(?:aria-label|title)\s*=\s*"([^"]+)"/gi)) {
    entries.push({ path: `${sourceLabel}:attr`, text: m[1] });
  }
  for (const m of html.matchAll(/<text[^>]*>([^<]+)<\/text>/gi)) {
    const raw = m[1].replace(/\$\{[^}]+\}/g, ' ').trim();
    if (raw) entries.push({ path: `${sourceLabel}:svg-text`, text: raw });
  }
  for (const m of html.matchAll(/\.(?:textContent|innerText)\s*=\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
    const raw = m[2].replace(/\$\{[^}]+\}/g, ' ').trim();
    if (raw) entries.push({ path: `${sourceLabel}:js-text`, text: raw });
  }
  return entries;
}

function parseCliArgs(argv) {
  const queries = {};
  const files = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--query' && argv[i + 1]) {
      const [k, ...rest] = argv[++i].split('=');
      if (k && rest.length > 0) queries[k === 'notation' ? 'notationRef' : k] = rest.join('=');
    } else if (arg.startsWith('--query=')) {
      const [k, ...rest] = arg.slice('--query='.length).split('=');
      if (k && rest.length > 0) queries[k === 'notation' ? 'notationRef' : k] = rest.join('=');
    } else {
      files.push(path.resolve(arg));
    }
  }
  return { queries, files };
}

const {
  auditHumanLabels,
  auditVisualSkinSemiotics,
  collectSkinHumanLabels,
  validateVisualCraftManifest,
  queryVisualManifests,
} = await loadCoreModules();

const { queries, files } = parseCliArgs(process.argv.slice(2));

// Query mode over *.visual.json manifests
if (Object.keys(queries).length > 0) {
  const manifestPaths = files.length > 0 ? files : walkExamples((f) => /\.visual\.json$/i.test(f));
  const manifests = manifestPaths.map((p) => JSON.parse(fs.readFileSync(p, 'utf8')));
  const hits = queryVisualManifests(manifests, queries);
  console.log(JSON.stringify(hits.map((m) => ({
    id: m.id,
    title: m.title,
    skeletonRef: m.skeletonRef,
    artifactPath: m.dressing.artifactPath,
    notations: m.notationRefs,
    spatialArchetype: m.spatial.archetype,
    temporalMode: m.temporality.mode,
    activeLevels: m.temporality.activeLevels,
    motionMode: m.motion.mode,
    boundTimeLevel: m.motion.boundTimeLevel ?? null,
    reviewStatus: m.review.status,
    openQuestions: m.review.openQuestions ?? [],
  })), null, 2));
  process.exit(0);
}

const targets = files.length > 0
  ? files
  : [
      ...walkExamples((f) => /^skin\..+\.json$/i.test(f)),
      ...walkExamples((f) => /\.visual\.json$/i.test(f)),
    ];

let failed = false;
for (const file of targets) {
  const rel = path.relative(REPO_ROOT, file) || file;
  const raw = fs.readFileSync(file, 'utf8');

  if (/\.html?$/i.test(file)) {
    const entries = extractHtmlHumanEntries(raw, rel);
    const res = auditHumanLabels(entries);
    if (!res.ok) {
      failed = true;
      console.error(`FAIL ${rel}: ${res.issues.length} human-label leak(s) across ${res.checkedCount} entries`);
      for (const issue of res.issues) {
        console.error(`  - [${issue.reason}] ${issue.path}: "${issue.match}" in "${issue.text}"`);
      }
    } else {
      console.log(`PASS ${rel}: ${res.checkedCount} human-facing HTML entries clean`);
    }
    continue;
  }

  if (/\.visual\.json$/i.test(file)) {
    const manifest = JSON.parse(raw);
    const val = validateVisualCraftManifest(manifest);
    const extraErrors = [];

    const skelAbs = manifest.skeletonRef ? path.join(REPO_ROOT, manifest.skeletonRef) : null;
    if (skelAbs && !fs.existsSync(skelAbs)) {
      extraErrors.push(`skeletonRef not found on disk: ${manifest.skeletonRef}`);
    } else if (skelAbs && Array.isArray(manifest.temporality?.linkedChangeEventIds)) {
      const skelDoc = JSON.parse(fs.readFileSync(skelAbs, 'utf8'));
      const knownEvents = new Set((skelDoc?.envelope?.meta?.changeLog ?? []).map((e) => e.id));
      for (const evId of manifest.temporality.linkedChangeEventIds) {
        if (!knownEvents.has(evId)) {
          extraErrors.push(`linkedChangeEventId "${evId}" missing from ${manifest.skeletonRef} envelope.meta.changeLog`);
        }
      }
    }

    const artAbs = manifest.dressing?.artifactPath ? path.join(REPO_ROOT, manifest.dressing.artifactPath) : null;
    if (artAbs && !fs.existsSync(artAbs)) {
      extraErrors.push(`dressing.artifactPath not found on disk: ${manifest.dressing.artifactPath}`);
    } else if (artAbs && /\.html?$/i.test(artAbs)) {
      const artHtml = fs.readFileSync(artAbs, 'utf8');
      if (manifest.dressing?.humanLabelCheckRequired) {
        const lab = auditHumanLabels(extractHtmlHumanEntries(artHtml, manifest.dressing.artifactPath));
        if (!lab.ok) {
          for (const issue of lab.issues) {
            extraErrors.push(`linked HTML leak [${issue.reason}] ${issue.path}: "${issue.match}"`);
          }
        }
      }
      // Symbol-craft check: catch regression to bare circles-with-letters inside dressed scenes!
      const isIllustratedScene =
        Boolean(manifest.dressing?.skinId) ||
        ['floor_plan', 'split_corridor', 'concentric_orbit'].includes(manifest.spatial?.archetype);
      if (isIllustratedScene) {
        const symbolDefCount = (artHtml.match(/<symbol\s+id="/gi) || []).length;
        const usesSymbols = /<use\b/i.test(artHtml);
        const bareLetterCircles = (
          artHtml.match(/<circle[^>]*\/>\s*<text[^>]*>\s*(?:\$\{[^}]+\}|[A-Z]{1,2})\s*<\/text>/gi) || []
        ).length;
        if (!usesSymbols || symbolDefCount < 4) {
          extraErrors.push(
            `linked HTML symbol-craft fail: dressed scene uses bare primitives instead of reusable illustrated <symbol>/<use> assets (symbolDefs=${symbolDefCount}, usesSymbols=${usesSymbols}, bareLetterCircles=${bareLetterCircles})`
          );
        }
        if (bareLetterCircles >= 3) {
          extraErrors.push(
            `linked HTML placeholder-symbol fail: found ${bareLetterCircles} bare <circle>+<text> letter placeholder(s) without illustrated portrait/prop markup`
          );
        }
      }
    }

    const allErrors = [...val.errors, ...extraErrors];
    if (allErrors.length > 0) {
      failed = true;
      console.error(`FAIL ${rel}: ${allErrors.length} error(s)`);
      for (const e of allErrors) console.error(`  - ${e}`);
    } else {
      console.log(
        `PASS ${rel}: [${manifest.spatial.archetype} | ${manifest.temporality.activeLevels.join('→') || 'static'} | motion:${manifest.motion.mode} | review:${manifest.review.status}]`
      );
    }
    for (const w of val.warnings) console.warn(`  WARN ${rel}: ${w}`);
    continue;
  }

  const skin = JSON.parse(raw);
  const sem = auditVisualSkinSemiotics(skin);
  const lab = auditHumanLabels(collectSkinHumanLabels(skin));
  if (!sem.ok || !lab.ok) {
    failed = true;
    console.error(`FAIL ${rel}: semiotics warnings=${sem.warnings.length}, label leaks=${lab.issues.length}`);
    for (const w of sem.warnings) console.error(`  - [semiotics] ${w}`);
    for (const issue of lab.issues) {
      console.error(`  - [${issue.reason}] ${issue.path}: "${issue.match}" in "${issue.text}"`);
    }
  } else {
    console.log(`PASS ${rel}: semiotics ok, ${lab.checkedCount} localized labels clean`);
  }
}

if (targets.length === 0) console.warn('No visual skin or manifest files found to check.');
if (failed) process.exit(1);
