import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { stringify as stringifyYaml } from 'yaml';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const ONTOLOGY_DIR = path.join(REPO_ROOT, 'ontology');
const ARENA_FILE = './arenas/verification-tools.cue';
const MODELING_ARENA_FILE = './arenas/modeling-systems';

function findCueBinary() {
  const candidates = [
    'cue',
    path.join(os.homedir(), '.local', 'bin', 'cue'),
    path.join(os.homedir(), '.local', 'bin', 'cue.exe'),
  ];
  for (const bin of candidates) {
    try {
      execFileSync(bin, ['version'], { stdio: 'ignore' });
      return bin;
    } catch {
      // try next
    }
  }
  throw new Error(
    'CUE binary not found on PATH or ~/.local/bin/cue. Install CUE v0.18.1 to compile atlas projections.'
  );
}

function buildJsonLd(arena) {
  const context = {
    '@vocab': 'https://intuituilabs.dev/haha/vocab#',
    schema: 'https://schema.org/',
    codemeta: 'https://codemeta.github.io/terms/',
    skos: 'http://www.w3.org/2004/02/skos/core#',
    spdx: 'http://spdx.org/rdf/terms#',
    haha: 'https://intuituilabs.dev/haha/arena/verification-tools#',
    id: '@id',
    type: '@type',
    name: 'schema:name',
    summary: 'schema:description',
    aliases: 'skos:altLabel',
    projectUrl: { '@id': 'schema:url', '@type': '@id' },
    repositoryUrl: { '@id': 'codemeta:codeRepository', '@type': '@id' },
    spdxLicense: 'spdx:licenseDeclared',
    latestVersion: 'schema:softwareVersion',
    releaseDate: 'schema:dateModified',
    recordedAt: 'schema:dateCreated',
    d2Family: { '@id': 'haha:d2Family', '@type': '@id' },
    d3Paradigms: { '@id': 'skos:broader', '@type': '@id', '@container': '@set' },
    'skos:topConceptOf': { '@type': '@id' },
    'skos:inScheme': { '@type': '@id' },
    'skos:broader': { '@type': '@id', '@container': '@set' },
    sourceUrls: { '@id': 'schema:citation', '@type': '@id', '@container': '@set' },
    doi: 'schema:identifier',
  };

  const schemeId = 'haha:meta-verification';
  const graph = [
    {
      '@id': schemeId,
      '@type': 'skos:ConceptScheme',
      name: arena.d1Name,
      'skos:notation': arena.d1Id,
      recordedAt: arena.recordedAt,
    },
  ];

  for (const fam of Object.values(arena.d2Families)) {
    graph.push({
      '@id': `haha:${fam.id}`,
      '@type': 'skos:Concept',
      name: fam.name,
      summary: fam.summary,
      'skos:notation': fam.id,
      'skos:inScheme': schemeId,
      'skos:topConceptOf': schemeId,
    });
  }

  for (const p of Object.values(arena.d3Paradigms)) {
    graph.push({
      '@id': `haha:${p.id}`,
      '@type': 'skos:Concept',
      name: p.name,
      summary: p.summary,
      'skos:notation': p.id,
      'skos:inScheme': schemeId,
      'skos:broader': p.d2Families.map((d) => `haha:${d}`),
    });
  }

  const edgesByFrom = new Map();
  for (const e of arena.edges) {
    const list = edgesByFrom.get(e.from) ?? [];
    list.push(e);
    edgesByFrom.set(e.from, list);
  }

  for (const key of Object.keys(arena.tools).sort()) {
    const t = arena.tools[key];
    const node = {
      '@id': `haha:${t.id}`,
      '@type': 'schema:SoftwareApplication',
      'skos:notation': t.id,
      name: t.name,
      summary: t.summary,
      ...(t.aliases?.length ? { aliases: t.aliases } : {}),
      ...(t.renamedFrom?.length ? { renamedFrom: t.renamedFrom } : {}),
      ...(t.projectUrl ? { projectUrl: t.projectUrl } : {}),
      ...(t.repositoryUrl ? { repositoryUrl: t.repositoryUrl } : {}),
      ...(t.doi ? { doi: t.doi } : {}),
      ...(t.spdxLicense ? { spdxLicense: t.spdxLicense } : {}),
      ...(t.latestVersion ? { latestVersion: t.latestVersion } : {}),
      ...(t.releaseDate ? { releaseDate: t.releaseDate } : {}),
      recordedAt: t.recordedAt,
      depth: t.depth,
      d2Family: `haha:${t.d2Family}`,
      d3Paradigms: t.d3Paradigms.map((p) => `haha:${p}`),
      pool: t.pool,
      maturity: t.maturity,
      verificationTier: t.verificationTier,
      repoAdoption: t.repoAdoption,
      evidenceKind: t.evidenceKind,
      rationaleStatus: t.rationaleStatus,
      surfaces: t.surfaces,
      runtimes: t.runtimes,
      ...(t.inputLanguages?.length ? { inputLanguages: t.inputLanguages } : {}),
      ...(t.techniques?.length ? { techniques: t.techniques } : {}),
      ...(t.sourceUrls?.length ? { sourceUrls: t.sourceUrls } : {}),
      ...(t.nonClaims ? { nonClaims: t.nonClaims } : {}),
      ...(t.differsOn ? { differsOn: t.differsOn } : {}),
      ...(t.externalRefs?.length ? { externalRefs: t.externalRefs } : {}),
      ...(t.graduation ? { graduation: t.graduation } : {}),
    };

    for (const edge of edgesByFrom.get(t.id) ?? []) {
      const pred = `haha:${edge.type}`;
      node[pred] = node[pred] ?? [];
      node[pred].push({ '@id': `haha:${edge.to}`, ...(edge.rationale ? { rationale: edge.rationale } : {}) });
    }

    graph.push(node);
  }

  return {
    '@context': context,
    '@graph': graph,
  };
}

function escapeMd(text) {
  return String(text ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function renderMarkdown(arena) {
  const tools = Object.values(arena.tools).sort((a, b) => a.id.localeCompare(b.id));
  const counts = {
    total: tools.length,
    core: tools.filter((t) => t.pool === 'core').length,
    newcomers: tools.filter((t) => t.pool === 'newcomers').length,
    archived: tools.filter((t) => t.pool === 'archived').length,
    verified: tools.filter((t) => t.rationaleStatus === 'verified').length,
    primary: tools.filter((t) => t.evidenceKind === 'primary_source_read' || t.evidenceKind === 'api_checked').length,
    secondary: tools.filter((t) => t.evidenceKind === 'secondary_only').length,
    seed: tools.filter((t) => t.evidenceKind === 'unverified_seed').length,
  };

  const lines = [
    '<!-- AUTO-GENERATED by scripts/build-atlas-projections.mjs from ontology/arenas/verification-tools.cue — DO NOT HAND-EDIT -->',
    '',
    `# ${arena.d1Name} *(Generated Registry View)*`,
    '',
    `> **Snapshot:** \`${arena.recordedAt}\` · **Schema:** \`v${arena.schemaVersion}\` · **Total:** \`${counts.total}\` entries (\`${counts.core}\` core · \`${counts.newcomers}\` newcomers · \`${counts.archived}\` archived)`,
    `> **Evidence honesty (G4):** \`${counts.verified}\` verified (\`${counts.primary}\` primary/API) · \`${counts.secondary}\` secondary_only · \`${counts.seed}\` unverified_seed`,
    '',
    '## Newcomers / Innovations Pool *(Quarantined — Existence ≠ Mature Usability)*',
    '',
    '| ID | Name | D2 | Tier | Maturity | SPDX | Evidence | Adoption | Key Non-Claim / Caveat |',
    '| :--- | :--- | :---: | :---: | :--- | :--- | :--- | :--- | :--- |',
  ];

  for (const t of tools.filter((x) => x.pool === 'newcomers')) {
    lines.push(
      `| \`${t.id}\` | **${escapeMd(t.name)}** | \`${t.d2Family}\` | \`${t.verificationTier}\` | \`${t.maturity}\` | \`${t.spdxLicense ?? '—'}\` | \`${t.evidenceKind}\` | \`${t.repoAdoption}\` | ${escapeMd(t.nonClaims ?? t.summary)} |`
    );
  }

  for (const famId of Object.keys(arena.d2Families).sort()) {
    const fam = arena.d2Families[famId];
    const famTools = tools.filter((t) => t.d2Family === famId && t.pool === 'core');
    lines.push('', `## ${fam.id} — ${fam.name} *(Core Pool · ${famTools.length})*`, '');
    lines.push('| ID | Name | Depth | Tier | Maturity | SPDX | Evidence | Adoption | Summary |');
    lines.push('| :--- | :--- | :---: | :---: | :--- | :--- | :--- | :--- | :--- |');
    for (const t of famTools) {
      lines.push(
        `| \`${t.id}\` | **${escapeMd(t.name)}** | \`${t.depth}\` | \`${t.verificationTier}\` | \`${t.maturity}\` | \`${t.spdxLicense ?? 'spec-only'}\` | \`${t.evidenceKind}\` | \`${t.repoAdoption}\` | ${escapeMd(t.summary)} |`
      );
    }
  }

  lines.push('', '## Archived / Superseded / Avoid Pool', '');
  lines.push('| ID | Name | D2 | Maturity | SPDX | Adoption | Summary |');
  lines.push('| :--- | :--- | :---: | :--- | :--- | :--- | :--- |');
  for (const t of tools.filter((x) => x.pool === 'archived')) {
    lines.push(
      `| \`${t.id}\` | **${escapeMd(t.name)}** | \`${t.d2Family}\` | \`${t.maturity}\` | \`${t.spdxLicense ?? '—'}\` | \`${t.repoAdoption}\` | ${escapeMd(t.summary)} |`
    );
  }

  lines.push('', '## Typed Relatedness & Difference Edges', '');
  lines.push('| From | Relation | To | Rationale |');
  lines.push('| :--- | :---: | :--- | :--- |');
  for (const e of arena.edges) {
    lines.push(`| \`${e.from}\` | \`${e.type}\` | \`${e.to}\` | ${escapeMd(e.rationale ?? '')} |`);
  }
  lines.push('');
  return lines.join('\n');
}

function buildReverseArenaIndex(arena) {
  const byDomain = {};
  const byLens = {};
  for (const entry of Object.values(arena.tools ?? {})) {
    for (const dom of entry.servesDomains ?? []) {
      byDomain[dom] = byDomain[dom] ?? [];
      if (!byDomain[dom].includes(entry.id)) byDomain[dom].push(entry.id);
    }
    for (const lens of entry.appliesLenses ?? []) {
      byLens[lens] = byLens[lens] ?? [];
      if (!byLens[lens].includes(entry.id)) byLens[lens].push(entry.id);
    }
  }
  const sortRecord = (rec) => {
    const out = {};
    for (const k of Object.keys(rec).sort()) {
      out[k] = rec[k].slice().sort();
    }
    return out;
  };
  return { byDomain: sortRecord(byDomain), byLens: sortRecord(byLens) };
}

function buildModelingJsonLd(arena) {
  const context = {
    '@vocab': 'https://intuituilabs.dev/haha/vocab#',
    schema: 'https://schema.org/',
    codemeta: 'https://codemeta.github.io/terms/',
    skos: 'http://www.w3.org/2004/02/skos/core#',
    spdx: 'http://spdx.org/rdf/terms#',
    haha: 'https://intuituilabs.dev/haha/arena/modeling-systems#',
    vt: 'https://intuituilabs.dev/haha/arena/verification-tools#',
    atlas: 'https://intuituilabs.dev/haha/atlas#',
    id: '@id',
    type: '@type',
    name: 'schema:name',
    summary: 'schema:description',
    aliases: 'skos:altLabel',
    projectUrl: { '@id': 'schema:url', '@type': '@id' },
    repositoryUrl: { '@id': 'codemeta:codeRepository', '@type': '@id' },
    spdxLicense: 'spdx:licenseDeclared',
    latestVersion: 'schema:softwareVersion',
    releaseDate: 'schema:dateModified',
    recordedAt: 'schema:dateCreated',
    d2Family: { '@id': 'haha:d2Family', '@type': '@id' },
    d3Paradigms: { '@id': 'skos:broader', '@type': '@id', '@container': '@set' },
    'skos:topConceptOf': { '@type': '@id' },
    'skos:inScheme': { '@type': '@id' },
    'skos:broader': { '@type': '@id', '@container': '@set' },
    appliesLenses: { '@id': 'haha:appliesLens', '@type': '@id', '@container': '@set' },
    servesDomains: { '@id': 'haha:servesDomain', '@type': '@id', '@container': '@set' },
    sourceUrls: { '@id': 'schema:citation', '@type': '@id', '@container': '@set' },
    doi: 'schema:identifier',
  };

  const iriFor = (id) => {
    if (id.startsWith('tool:')) return `vt:${id}`;
    if (id.startsWith('dom:') || id.startsWith('lens:')) return `atlas:${id}`;
    return `haha:${id}`;
  };

  const schemeId = 'haha:modeling-systems';
  const graph = [
    {
      '@id': schemeId,
      '@type': 'skos:ConceptScheme',
      name: arena.d1Name,
      'skos:notation': arena.d1Id,
      recordedAt: arena.recordedAt,
    },
  ];
  for (const fam of Object.values(arena.d2Families)) {
    graph.push({
      '@id': `haha:${fam.id}`,
      '@type': 'skos:Concept',
      name: fam.name,
      summary: fam.summary,
      'skos:notation': fam.id,
      'skos:inScheme': schemeId,
      'skos:topConceptOf': schemeId,
    });
  }
  for (const p of Object.values(arena.d3Paradigms)) {
    graph.push({
      '@id': `haha:${p.id}`,
      '@type': 'skos:Concept',
      name: p.name,
      summary: p.summary,
      'skos:notation': p.id,
      'skos:inScheme': schemeId,
      'skos:broader': p.d2Families.map((d) => `haha:${d}`),
    });
  }

  const edgesByFrom = new Map();
  for (const e of arena.edges) {
    const list = edgesByFrom.get(e.from) ?? [];
    list.push(e);
    edgesByFrom.set(e.from, list);
  }

  for (const key of Object.keys(arena.tools).sort()) {
    const t = arena.tools[key];
    const node = {
      '@id': `haha:${t.id}`,
      '@type': 'schema:SoftwareApplication',
      'skos:notation': t.id,
      name: t.name,
      summary: t.summary,
      ...(t.aliases?.length ? { aliases: t.aliases } : {}),
      ...(t.projectUrl ? { projectUrl: t.projectUrl } : {}),
      ...(t.repositoryUrl ? { repositoryUrl: t.repositoryUrl } : {}),
      ...(t.doi ? { doi: t.doi } : {}),
      ...(t.spdxLicense ? { spdxLicense: t.spdxLicense } : {}),
      ...(t.latestVersion ? { latestVersion: t.latestVersion } : {}),
      ...(t.releaseDate ? { releaseDate: t.releaseDate } : {}),
      recordedAt: t.recordedAt,
      depth: t.depth,
      d2Family: `haha:${t.d2Family}`,
      d3Paradigms: t.d3Paradigms.map((p) => `haha:${p}`),
      modelingPurpose: t.modelingPurpose,
      formalismKind: t.formalismKind,
      appliesLenses: t.appliesLenses.map((l) => iriFor(l)),
      servesDomains: t.servesDomains.map((d) => iriFor(d)),
      pool: t.pool,
      maturity: t.maturity,
      evidenceKind: t.evidenceKind,
      rationaleStatus: t.rationaleStatus,
      surfaces: t.surfaces,
      runtimes: t.runtimes,
      ...(t.sourceUrls?.length ? { sourceUrls: t.sourceUrls } : {}),
      ...(t.nonClaims ? { nonClaims: t.nonClaims } : {}),
      ...(t.externalRefs?.length ? { externalRefs: t.externalRefs } : {}),
    };
    for (const edge of edgesByFrom.get(t.id) ?? []) {
      const pred = `haha:${edge.type}`;
      node[pred] = node[pred] ?? [];
      node[pred].push({ '@id': iriFor(edge.to), ...(edge.rationale ? { rationale: edge.rationale } : {}) });
    }
    graph.push(node);
  }

  return { '@context': context, '@graph': graph };
}

function renderModelingMarkdown(arena, reverseIndex) {
  const entries = Object.values(arena.tools).sort((a, b) => a.id.localeCompare(b.id));
  const counts = {
    total: entries.length,
    core: entries.filter((t) => t.pool === 'core').length,
    newcomers: entries.filter((t) => t.pool === 'newcomers').length,
    archived: entries.filter((t) => t.pool === 'archived').length,
    verified: entries.filter((t) => t.rationaleStatus === 'verified').length,
    primary: entries.filter((t) => t.evidenceKind === 'primary_source_read' || t.evidenceKind === 'api_checked').length,
    seed: entries.filter((t) => t.evidenceKind === 'unverified_seed').length,
  };

  const lines = [
    '<!-- AUTO-GENERATED by scripts/build-atlas-projections.mjs from ontology/arenas/modeling-systems/modeling-systems.cue — DO NOT HAND-EDIT -->',
    '',
    `# ${arena.d1Name} *(Generated Arena #2 Registry View)*`,
    '',
    `> **Snapshot:** \`${arena.recordedAt}\` · **Schema:** \`v${arena.schemaVersion}\` · **Total:** \`${counts.total}\` entries (\`${counts.core}\` core · \`${counts.newcomers}\` newcomers · \`${counts.archived}\` archived)`,
    `> **Evidence honesty (G4):** \`${counts.verified}\` verified (\`${counts.primary}\` primary/API) · \`${counts.seed}\` unverified_seed`,
    '',
    '## Reverse View — By Application Domain (`dom:*` × Formalism)',
    '',
    '> *Auto-compiled from `servesDomains[]` — zero duplicated arrows.*',
    '',
    '| Application Domain | Count | Entries |',
    '| :--- | :---: | :--- |',
  ];

  for (const dom of Object.keys(reverseIndex.byDomain).sort()) {
    const ids = reverseIndex.byDomain[dom];
    lines.push(`| \`${dom}\` | ${ids.length} | ${ids.map((id) => `\`${id}\``).join(', ')} |`);
  }

  lines.push('', '## Reverse View — By Discipline Lens (`lens:*` × Formalism)', '', '| Discipline Lens | Count | Entries |', '| :--- | :---: | :--- |');
  for (const lens of Object.keys(reverseIndex.byLens).sort()) {
    const ids = reverseIndex.byLens[lens];
    lines.push(`| \`${lens}\` | ${ids.length} | ${ids.map((id) => `\`${id}\``).join(', ')} |`);
  }

  for (const famId of Object.keys(arena.d2Families).sort()) {
    const fam = arena.d2Families[famId];
    const famEntries = entries.filter((t) => t.d2Family === famId);
    lines.push('', `## ${fam.id} — ${fam.name} *(${famEntries.length})*`, '');
    lines.push('| ID | Name | Purpose | Formalism | SPDX | Evidence | Domains | Lenses |');
    lines.push('| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |');
    for (const t of famEntries) {
      lines.push(
        `| \`${t.id}\` | **${escapeMd(t.name)}** | \`${t.modelingPurpose}\` | \`${t.formalismKind}\` | \`${t.spdxLicense ?? 'spec-only'}\` | \`${t.evidenceKind}\` | ${t.servesDomains.map((d) => `\`${d}\``).join(', ')} | ${t.appliesLenses.map((l) => `\`${l}\``).join(', ')} |`
      );
    }
  }

  lines.push('', '## Intra-Arena & Cross-Arena Bridge Edges', '');
  lines.push('| From | Relation | To | Scope | Rationale |');
  lines.push('| :--- | :---: | :--- | :---: | :--- |');
  for (const e of arena.edges) {
    const scope = e.to.startsWith('tool:') ? 'cross-arena → #1' : 'intra-arena';
    lines.push(`| \`${e.from}\` | \`${e.type}\` | \`${e.to}\` | ${scope} | ${escapeMd(e.rationale ?? '')} |`);
  }
  lines.push('');
  return lines.join('\n');
}

function writeFileEnsureDir(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Generated ${path.relative(REPO_ROOT, filePath)} (${Buffer.byteLength(content, 'utf8')} bytes)`);
}

function buildSourcesJsonLd(metaReg) {
  const context = {
    '@vocab': 'https://intuituilabs.dev/haha/sources-vocab#',
    dcat: 'http://www.w3.org/ns/dcat#',
    dcterms: 'http://purl.org/dc/terms/',
    schema: 'https://schema.org/',
    spdx: 'http://spdx.org/rdf/terms#',
    haha: 'https://intuituilabs.dev/haha/sources#',
    name: 'dcterms:title',
    summary: 'dcterms:description',
    homepageUrl: { '@id': 'schema:url', '@type': '@id' },
    machineEndpoint: { '@id': 'dcat:accessURL', '@type': '@id' },
    metadataLicense: 'spdx:licenseDeclared',
    sourceModifiedAt: 'dcterms:modified',
    recordedAt: 'dcterms:created',
    cadence: 'dcterms:accrualPeriodicity',
    sourceUrls: { '@id': 'schema:citation', '@type': '@id', '@container': '@set' },
  };

  const edgesByFrom = new Map();
  for (const e of metaReg.sourceEdges) {
    const list = edgesByFrom.get(e.from) ?? [];
    list.push(e);
    edgesByFrom.set(e.from, list);
  }

  const graph = [];
  for (const key of Object.keys(metaReg.sources).sort()) {
    const s = metaReg.sources[key];
    const node = {
      '@id': `haha:${s.id}`,
      '@type': s.sourceKind === 'package_registry' || s.sourceKind === 'source_host' ? 'dcat:DataService' : 'dcat:Catalog',
      name: s.name,
      summary: s.summary,
      sourceKind: s.sourceKind,
      authorityLevel: s.authorityLevel,
      governance: s.governance,
      status: s.status,
      accessModel: s.accessModel,
      homepageUrl: s.homepageUrl,
      ...(s.machineEndpoint ? { machineEndpoint: s.machineEndpoint } : {}),
      formats: s.formats,
      apiProtocols: s.apiProtocols,
      ...(s.metadataLicense ? { metadataLicense: s.metadataLicense } : {}),
      ...(s.foundedYear ? { foundedYear: s.foundedYear, 'dcterms:issued': `${s.foundedYear}` } : {}),
      publicationSchedule: s.publicationSchedule,
      ...(s.sourceModifiedAt ? { sourceModifiedAt: s.sourceModifiedAt } : {}),
      ...(s.lastPulledAt ? { lastPulledAt: s.lastPulledAt } : {}),
      ...(s.snapshotRef ? { snapshotRef: s.snapshotRef } : {}),
      recordedAt: s.recordedAt,
      communityAcceptance: s.communityAcceptance,
      ...(s.acceptanceBasis ? { acceptanceBasis: s.acceptanceBasis } : {}),
      coversArenas: s.coversArenas,
      coversD2Families: s.coversD2Families,
      coverageClaims: s.coverageClaims,
      doesNotCover: s.doesNotCover,
      ...(s.reconcilerScript ? { reconcilerScript: s.reconcilerScript } : {}),
      ...(s.differsOn ? { differsOn: s.differsOn } : {}),
      evidenceKind: s.evidenceKind,
      rationaleStatus: s.rationaleStatus,
      ...(s.sourceUrls?.length ? { sourceUrls: s.sourceUrls } : {}),
      ...(s.nonClaims ? { nonClaims: s.nonClaims } : {}),
    };
    for (const edge of edgesByFrom.get(s.id) ?? []) {
      const pred = `haha:${edge.type}`;
      node[pred] = node[pred] ?? [];
      node[pred].push({ '@id': `haha:${edge.to}`, ...(edge.rationale ? { rationale: edge.rationale } : {}) });
    }
    graph.push(node);
  }

  return { '@context': context, '@graph': graph };
}

const LEVEL_RANK = { none: 0, minimal: 1, partial: 2, high: 3 };

function computeCoverageReport(metaReg, arena) {
  const sources = Object.values(metaReg.sources).sort((a, b) => a.id.localeCompare(b.id));
  const tools = Object.values(arena.tools);

  const byD2 = Object.keys(arena.d2Families)
    .sort()
    .map((d2Id) => {
      const fam = arena.d2Families[d2Id];
      const d2Tools = tools.filter((t) => t.d2Family === d2Id);
      const mappedTools = d2Tools.filter((t) => (t.externalRefs ?? []).length > 0);
      const directClaims = [];
      for (const s of sources) {
        for (const c of s.coverageClaims ?? []) {
          if (c.target === d2Id) directClaims.push({ sourceId: s.id, level: c.level, scopeNote: c.scopeNote });
        }
      }
      const bestRank = directClaims.reduce((max, c) => Math.max(max, LEVEL_RANK[c.level] ?? 0), 0);
      const gapStatus = bestRank >= 3 ? 'covered' : bestRank >= 2 ? 'partial' : bestRank >= 1 ? 'minimal' : 'uncovered';
      return {
        d2Id,
        name: fam.name,
        toolCount: d2Tools.length,
        mappedToolCount: mappedTools.length,
        mappedRatio: d2Tools.length === 0 ? 0 : Number((mappedTools.length / d2Tools.length).toFixed(4)),
        sourceClaimCount: directClaims.length,
        gapStatus,
        claims: directClaims,
      };
    });

  const byD3 = Object.keys(arena.d3Paradigms)
    .sort()
    .map((pId) => {
      const p = arena.d3Paradigms[pId];
      const pTools = tools.filter((t) => t.d3Paradigms.includes(pId));
      const mappedTools = pTools.filter((t) => (t.externalRefs ?? []).length > 0);
      const claims = [];
      for (const s of sources) {
        for (const c of s.coverageClaims ?? []) {
          if (c.target === pId) claims.push({ sourceId: s.id, level: c.level, scopeNote: c.scopeNote });
        }
      }
      const bestRank = claims.reduce((max, c) => Math.max(max, LEVEL_RANK[c.level] ?? 0), 0);
      const gapStatus = bestRank >= 3 ? 'covered' : bestRank >= 2 ? 'partial' : bestRank >= 1 ? 'minimal' : 'uncovered';
      return {
        paradigmId: pId,
        name: p.name,
        d2Families: p.d2Families,
        toolCount: pTools.length,
        mappedToolCount: mappedTools.length,
        claims,
        gapStatus,
      };
    });

  const totalMappedTools = tools.filter((t) => (t.externalRefs ?? []).length > 0).length;
  const uncoveredParadigms = byD3.filter((p) => p.gapStatus === 'uncovered' || p.gapStatus === 'minimal');

  return {
    arenaId: arena.d1Id,
    recordedAt: metaReg.recordedAt,
    sourceCount: sources.length,
    toolCount: tools.length,
    totalMappedTools,
    overallMappedRatio: tools.length === 0 ? 0 : Number((totalMappedTools / tools.length).toFixed(4)),
    byD2,
    byD3,
    uncoveredParadigmIds: uncoveredParadigms.map((p) => p.paradigmId),
    knownUncoveredGaps: metaReg.knownUncoveredGaps,
  };
}

function renderSourcesMarkdown(metaReg, coverage) {
  const sources = Object.values(metaReg.sources).sort((a, b) => a.id.localeCompare(b.id));
  const verifiedCount = sources.filter((s) => s.rationaleStatus === 'verified').length;
  const seedCount = sources.length - verifiedCount;

  const lines = [
    '<!-- AUTO-GENERATED by scripts/build-atlas-projections.mjs from ontology/sources/sources.cue — DO NOT HAND-EDIT -->',
    '',
    '# Source Metaregistry & Computed Coverage-Gap Matrix',
    '',
    `> **Snapshot:** \`${metaReg.recordedAt}\` · **Schema:** \`v${metaReg.schemaVersion}\` · **Sources:** \`${sources.length}\` (\`${verifiedCount}\` verified primary · \`${seedCount}\` unverified_seed)`,
    `> **Arena #1 External Linkage:** \`${coverage.totalMappedTools}/${coverage.toolCount}\` tools (\`${(coverage.overallMappedRatio * 100).toFixed(1)}%\`) carry an \`externalRefs\` link to a registered source.`,
    '',
    '## 1. Upstream Source Directory *(DCAT 3 / re3data v4.0 / FAIRsharing aligned)*',
    '',
    '| ID | Kind | Authority | Governance | Acceptance | Access | Founded | Cadence / Latest Edition | Upstream Mod | Last Pulled | Evidence |',
    '| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- | :---: | :---: | :--- |',
  ];

  for (const s of sources) {
    const sched = [s.publicationSchedule.cadence, s.publicationSchedule.latestEdition].filter(Boolean).join(' · ');
    lines.push(
      `| \`${s.id}\` | \`${s.sourceKind}\` | \`${s.authorityLevel}\` | \`${s.governance}\` | \`${s.communityAcceptance}\` | \`${s.accessModel}\` | ${s.foundedYear ?? '—'} | ${escapeMd(sched)} | ${s.sourceModifiedAt ?? '—'} | ${s.lastPulledAt ?? '*(not pulled)*'} | \`${s.evidenceKind}\` |`
    );
  }

  lines.push('', '## 2. Computed `D2` Coverage Matrix *(Verification Tools Arena #1)*', '');
  lines.push('| D2 Family | Tools | Mapped to External Ref | Direct Source Claims | Status |');
  lines.push('| :--- | :---: | :---: | :--- | :---: |');
  for (const row of coverage.byD2) {
    const claimTxt = row.claims.length
      ? row.claims.map((c) => `\`${c.sourceId}\` (${c.level})`).join(', ')
      : '*(none)*';
    lines.push(
      `| \`${row.d2Id}\` ${escapeMd(row.name)} | ${row.toolCount} | ${row.mappedToolCount}/${row.toolCount} (\`${(row.mappedRatio * 100).toFixed(0)}%\`) | ${claimTxt} | \`${row.gapStatus}\` |`
    );
  }

  lines.push('', '## 3. Computed `D3` Paradigm Coverage & Uncovered Gaps', '');
  lines.push('| Paradigm | D2 | Tools | Mapped | Registry Coverage | Gap Status |');
  lines.push('| :--- | :--- | :---: | :---: | :--- | :---: |');
  for (const p of coverage.byD3) {
    const claimTxt = p.claims.length
      ? p.claims.map((c) => `\`${c.sourceId}\` (${c.level})`).join(', ')
      : '*(none)*';
    lines.push(
      `| \`${p.paradigmId}\` ${escapeMd(p.name)} | ${p.d2Families.join(', ')} | ${p.toolCount} | ${p.mappedToolCount} | ${claimTxt} | \`${p.gapStatus}\` |`
    );
  }

  lines.push('', '## 4. Explicitly Declared Blind Spots (`knownUncoveredGaps`)', '');
  lines.push('| Target | Severity | Explanation |');
  lines.push('| :--- | :---: | :--- |');
  for (const g of metaReg.knownUncoveredGaps) {
    lines.push(`| \`${g.target}\` | \`${g.severity}\` | ${escapeMd(g.note)} |`);
  }

  lines.push('', '## 5. Pairwise Relationships & Differences Between Overlapping Sources', '');
  lines.push('| From | Relation | To | Rationale |');
  lines.push('| :--- | :---: | :--- | :--- |');
  for (const e of metaReg.sourceEdges) {
    lines.push(`| \`${e.from}\` | \`${e.type}\` | \`${e.to}\` | ${escapeMd(e.rationale ?? '')} |`);
  }
  lines.push('');
  return lines.join('\n');
}

function buildSensemakingJsonLd(sense) {
  const context = {
    '@vocab': 'https://intuituilabs.dev/haha/vocab#',
    prov: 'http://www.w3.org/ns/prov#',
    schema: 'https://schema.org/',
    haha: 'https://intuituilabs.dev/haha/sensemaking#',
    id: '@id',
    type: '@type',
    recordedAt: 'prov:generatedAtTime',
    sourceId: 'prov:hadPrimarySource',
    snapshotRef: 'prov:wasRevisionOf',
    question: 'schema:name',
    sourceUrls: { '@id': 'schema:citation', '@type': '@id', '@container': '@set' },
  };

  const graph = [];
  for (const key of Object.keys(sense.claims ?? {}).sort()) {
    const c = sense.claims[key];
    graph.push({ '@id': `haha:${c.id}`, '@type': 'prov:Entity', ...c });
  }
  for (const key of Object.keys(sense.conflicts ?? {}).sort()) {
    const cf = sense.conflicts[key];
    graph.push({ '@id': `haha:${cf.id}`, '@type': 'haha:ConflictRecord', ...cf });
  }
  for (const key of Object.keys(sense.tradeoffs ?? {}).sort()) {
    const tr = sense.tradeoffs[key];
    graph.push({ '@id': `haha:${tr.id}`, '@type': 'haha:TradeoffCard', ...tr });
  }
  for (const key of Object.keys(sense.traces ?? {}).sort()) {
    const tc = sense.traces[key];
    graph.push({ '@id': `haha:${tc.id}`, '@type': 'prov:Activity', ...tc });
  }

  return {
    '@context': context,
    '@id': `haha:${sense.arenaId}`,
    '@type': 'prov:Bundle',
    schemaVersion: sense.schemaVersion,
    recordedAt: sense.recordedAt,
    '@graph': graph,
  };
}

function renderSensemakingMarkdown(sense, ff) {
  const lines = [
    '# Epistemic Sensemaking & 4-Function Scorecard',
    '',
    '> **Auto-generated** from `ontology/sensemaking/` via `pnpm run atlas:generate` — do not hand-edit.',
    `> Arena: \`${sense.arenaId}\` · Schema \`v${sense.schemaVersion}\` · Recorded \`${sense.recordedAt}\``,
    '',
    '## 1. 4-Function Completeness Scorecard',
    '',
    '| Function | Layer | Live Metric | Honest Note |',
    '| :--- | :--- | :--- | :--- |',
    `| **1. What** *(ontology)* | \`ontology/arenas/\` | ${ff.what.withD1ToD5}/${ff.what.totalTools} (${(ff.what.coverageRatio * 100).toFixed(1)}%) \`D1–D5\` + pool/maturity | Schema complete |`,
    `| **2. Where** *(sources)* | \`ontology/sources/\` | ${ff.where.verifiedSources}/${ff.where.totalSources} verified · ${ff.where.withDoesNotCover}/${ff.where.totalSources} declare \`doesNotCover\` | Unverified seeds marked explicitly |`,
    `| **3. How** *(pipeline)* | \`scripts/pipeline/\` | ${ff.how.pulledSources}/${ff.how.totalSources} pulled · ${ff.how.linkedTools}/${ff.what.totalTools} (${(ff.how.linkRatio * 100).toFixed(1)}%) linked | ${escapeMd(ff.how.note)} |`,
    `| **4A. Reconcile** *(mechanical)* | \`ontology/imported/*.receipt.json\` | ${ff.reconciliation4A.autoProvenanceCount} auto-provenance · ${ff.reconciliation4A.autoOpenConflictsCount} auto-detected conflicts · ${ff.reconciliation4A.toolsWithAutoProvenance}/${ff.how.linkedTools} linked tools (${(ff.reconciliation4A.linkedToolProvenanceRatio * 100).toFixed(1)}%) | Emitted automatically by pipeline code (0 human typing) |`,
    `| **4B. Make Sense** *(decision)* | \`ontology/sensemaking/\` | ${ff.sensemaking4B.activeTradeoffCards} trade-offs (${ff.sensemaking4B.verifiedTradeoffs} verified) · ${ff.sensemaking4B.reasoningTraces} traces · ${ff.sensemaking4B.openManualConflicts} open / ${ff.sensemaking4B.resolvedConflicts} resolved | ${escapeMd(ff.sensemaking4B.note)} |`,
    '',
    '## 2. Conflict Resolutions & Open Disagreements (4B)',
    '',
    '| ID | Subject | Field | Status | Positions | Resolution |',
    '| :--- | :--- | :--- | :---: | :--- | :--- |',
  ];

  for (const key of Object.keys(sense.conflicts ?? {}).sort()) {
    const cf = sense.conflicts[key];
    const pos = (cf.positions ?? [])
      .map((p) => `\`${p.sourceId}\`: \`${JSON.stringify(p.value)}\``)
      .join(' vs ');
    lines.push(
      `| \`${cf.id}\` | \`${cf.subjectId}\` | \`${cf.field}\` | \`${cf.status}\` | ${escapeMd(pos)} | ${escapeMd(cf.resolutionBasis ?? '*(open)*')} |`
    );
  }

  lines.push('', '## 3. Comparative Trade-off Cards (4B)', '');
  for (const key of Object.keys(sense.tradeoffs ?? {}).sort()) {
    const tr = sense.tradeoffs[key];
    lines.push(`### \`${tr.id}\` — ${escapeMd(tr.question)}`);
    lines.push(`- **Candidates:** ${tr.candidates.map((c) => `\`${c}\``).join(', ')} · **Status:** \`${tr.rationaleStatus}\` (\`${tr.evidenceKind}\`)`);
    lines.push(`- **Wins when:** ${tr.winsWhen.map((w) => escapeMd(w)).join(' | ')}`);
    lines.push(`- **Fails when:** ${tr.failsWhen.map((f) => escapeMd(f)).join(' | ')}`);
    if (tr.rebuttals?.length) {
      lines.push(`- **Rebuttals:** ${tr.rebuttals.map((r) => escapeMd(r)).join(' | ')}`);
    }
    lines.push(`- **Non-claims:** ${escapeMd(tr.nonClaims)}`, '');
  }

  lines.push('## 4. Auditable Reasoning Traces (4B)', '');
  for (const key of Object.keys(sense.traces ?? {}).sort()) {
    const tc = sense.traces[key];
    lines.push(`### \`${tc.id}\` — ${escapeMd(tc.question)}`);
    lines.push(`- **Mode:** \`${tc.mode}\` · **State:** \`${tc.epistemicState}\`${tc.verifierCommand ? ` · **Verifier:** \`${tc.verifierCommand}\`` : ''}`);
    lines.push(`- **Falsifier:** ${escapeMd(tc.falsifier)}`);
    lines.push(`- **Conclusion:** ${escapeMd(tc.conclusion)}`);
    lines.push(`- **Non-claims:** ${escapeMd(tc.nonClaims)}`, '');
  }

  lines.push('> *Mechanical 4A field-level provenance and auto-detected disagreements live directly inside `ontology/imported/*.receipt.json` (zero hand-typing).*', '');

  return `${lines.join('\n')}\n`;
}

function buildVocabJsonLd() {
  const symmetric = new Set(['competes_with', 'distinguished_from', 'complemented_by', 'alias_of']);
  const asymmetric = new Set(['backend_of', 'kernel_of', 'superseded_by', 'variant_of', 'renamed_from', 'implemented_by', 'verified_by']);
  const relations = [
    'applies_lens', 'embeds_dimension', 'spans_domains', 'requires_runtime', 'exposes_surface',
    'implemented_by', 'verified_by', 'distinguished_from', 'competes_with', 'complemented_by',
    'exports_to', 'constrained_by', 'serves_domain', 'implements_dev_support', 'kernel_of',
    'backend_of', 'bridges_to', 'alias_of', 'renamed_from', 'superseded_by', 'variant_of',
  ];

  const graph = relations.map((rel) => {
    const types = ['owl:ObjectProperty'];
    if (symmetric.has(rel)) types.push('owl:SymmetricProperty');
    if (asymmetric.has(rel)) types.push('owl:AsymmetricProperty');
    return {
      '@id': `vocab:${rel}`,
      '@type': types,
      'rdfs:label': rel.replace(/_/g, ' '),
      'rdfs:comment': `Canonical relation type "${rel}" declared in ontology/meta/registry.cue (#RelationType).`,
    };
  });

  return {
    '@context': {
      vocab: 'https://intuituilabs.dev/haha/vocab#',
      owl: 'http://www.w3.org/2002/07/owl#',
      rdfs: 'http://www.w3.org/2000/01/rdf-schema#',
    },
    '@graph': graph,
  };
}

function buildAtlasJsonLd(catalog) {
  const context = {
    '@vocab': 'https://intuituilabs.dev/haha/atlas-vocab#',
    atlas: 'https://intuituilabs.dev/haha/atlas#',
    skos: 'http://www.w3.org/2004/02/skos/core#',
    schema: 'https://schema.org/',
    name: 'schema:name',
    summary: 'schema:description',
    'skos:inScheme': { '@type': '@id' },
    'skos:topConceptOf': { '@type': '@id' },
  };

  const sections = [
    { key: 'dimensions', scheme: 'atlas:scheme:CrossCuttingDimension', label: 'Cross-Cutting Dimensions' },
    { key: 'lenses', scheme: 'atlas:scheme:DisciplineLens', label: 'Discipline Lenses' },
    { key: 'domains', scheme: 'atlas:scheme:ApplicationDomain', label: 'Application Domains' },
    { key: 'contexts', scheme: 'atlas:scheme:ResearchContext', label: 'Research Contexts' },
    { key: 'workbenches', scheme: 'atlas:scheme:WorkbenchProjection', label: 'Workbench Projections' },
    { key: 'runtimes', scheme: 'atlas:scheme:ExecutionRuntime', label: 'Execution Runtimes' },
    { key: 'terminologyDisambiguations', scheme: 'atlas:scheme:TerminologyDisambiguation', label: 'Terminology Disambiguations' },
  ];

  const graph = [];
  for (const sec of sections) {
    graph.push({
      '@id': sec.scheme,
      '@type': 'skos:ConceptScheme',
      name: sec.label,
      'skos:notation': sec.key,
    });
    const mapObj = catalog[sec.key] ?? {};
    for (const key of Object.keys(mapObj).sort()) {
      const item = mapObj[key];
      const id = item.id ?? key;
      const name = item.name ?? item.label ?? item.canonicalTerm ?? id;
      const summary = item.summary ?? item.description ?? item.meaning ?? '';
      graph.push({
        '@id': `atlas:${id}`,
        '@type': 'skos:Concept',
        name,
        ...(summary ? { summary } : {}),
        'skos:notation': id,
        'skos:inScheme': sec.scheme,
        'skos:topConceptOf': sec.scheme,
      });
    }
  }

  // IndexingDepth (D1–D5) scheme
  const depthScheme = 'atlas:scheme:IndexingDepth';
  graph.push({ '@id': depthScheme, '@type': 'skos:ConceptScheme', name: 'Universal IndexingDepth (D1–D5)', 'skos:notation': 'indexingSchema' });
  for (const k of Object.keys(catalog.indexingSchema ?? {}).sort()) {
    const lv = catalog.indexingSchema[k];
    graph.push({
      '@id': `atlas:${lv.depth}`,
      '@type': 'skos:Concept',
      name: lv.name,
      summary: lv.question,
      'skos:notation': lv.depth,
      'skos:inScheme': depthScheme,
      'skos:topConceptOf': depthScheme,
    });
  }

  return { '@context': context, '@graph': graph };
}

async function main() {
  const { computeFourFunctionSummary } = await import('./sensemaking/check-sensemaking.mjs');
  const cueBin = findCueBinary();
  execFileSync(cueBin, ['vet', '-c', './...'], { cwd: ONTOLOGY_DIR, stdio: 'pipe' });

  const catalog = JSON.parse(
    execFileSync(cueBin, ['export', './atlas.cue', '-e', 'catalog'], { cwd: ONTOLOGY_DIR, encoding: 'utf8' })
  );
  const arena = JSON.parse(
    execFileSync(cueBin, ['export', ARENA_FILE, '-e', 'arena'], { cwd: ONTOLOGY_DIR, encoding: 'utf8' })
  );
  const metaReg = JSON.parse(
    execFileSync(cueBin, ['export', './sources/sources.cue', '-e', 'metaregistry'], {
      cwd: ONTOLOGY_DIR,
      encoding: 'utf8',
    })
  );
  const sense = JSON.parse(
    execFileSync(cueBin, ['export', './sensemaking', '-e', 'sensemaking'], {
      cwd: ONTOLOGY_DIR,
      encoding: 'utf8',
    })
  );

  // Workbench Atlas & Vocabulary projections
  const atlasJsonOut = `${JSON.stringify(catalog, null, 2)}\n`;
  const atlasJsonLd = buildAtlasJsonLd(catalog);
  const atlasJsonLdOut = `${JSON.stringify(atlasJsonLd, null, 2)}\n`;
  const atlasYamlLdOut = `# AUTO-GENERATED SKOS YAML-LD 1.0 projection from ontology/atlas.cue — DO NOT HAND-EDIT\n${stringifyYaml(atlasJsonLd, { lineWidth: 120 })}`;
  writeFileEnsureDir(path.join(REPO_ROOT, 'src/web/generated/atlas.json'), atlasJsonOut);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/atlas.jsonld'), atlasJsonLdOut);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/atlas.yamlld'), atlasYamlLdOut);

  const vocabJsonLd = buildVocabJsonLd();
  const vocabJsonLdOut = `${JSON.stringify(vocabJsonLd, null, 2)}\n`;
  const vocabYamlLdOut = `# AUTO-GENERATED OWL Vocabulary YAML-LD 1.0 projection from ontology/meta/registry.cue — DO NOT HAND-EDIT\n${stringifyYaml(vocabJsonLd, { lineWidth: 120 })}`;
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/vocab.jsonld'), vocabJsonLdOut);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/vocab.yamlld'), vocabYamlLdOut);

  // Arena #1 projections
  const jsonOut = `${JSON.stringify(arena, null, 2)}\n`;
  const jsonLd = buildJsonLd(arena);
  const jsonLdOut = `${JSON.stringify(jsonLd, null, 2)}\n`;
  const yamlLdOut = `# AUTO-GENERATED YAML-LD 1.0 projection from ontology/arenas/verification-tools.cue — DO NOT HAND-EDIT\n${stringifyYaml(jsonLd, { lineWidth: 120 })}`;
  const mdOut = renderMarkdown(arena);

  writeFileEnsureDir(path.join(REPO_ROOT, 'src/web/generated/verificationTools.json'), jsonOut);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/verification-tools.jsonld'), jsonLdOut);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/verification-tools.yamlld'), yamlLdOut);
  writeFileEnsureDir(path.join(REPO_ROOT, 'docs/atlas/generated/verification-tools.md'), mdOut);

  // Arena #2 projections (with auto-computed reverse index byDomain / byLens)
  const modelingArena = JSON.parse(
    execFileSync(cueBin, ['export', MODELING_ARENA_FILE, '-e', 'arena'], {
      cwd: ONTOLOGY_DIR,
      encoding: 'utf8',
    })
  );
  const reverseIndex = buildReverseArenaIndex(modelingArena);
  const modelingJsonOut = `${JSON.stringify({ ...modelingArena, reverseIndex }, null, 2)}\n`;
  const modelingJsonLd = buildModelingJsonLd(modelingArena);
  const modelingJsonLdOut = `${JSON.stringify(modelingJsonLd, null, 2)}\n`;
  const modelingYamlLdOut = `# AUTO-GENERATED YAML-LD 1.0 projection from ontology/arenas/modeling-systems/modeling-systems.cue — DO NOT HAND-EDIT\n${stringifyYaml(modelingJsonLd, { lineWidth: 120 })}`;
  const modelingMdOut = renderModelingMarkdown(modelingArena, reverseIndex);

  writeFileEnsureDir(path.join(REPO_ROOT, 'src/web/generated/modelingSystems.json'), modelingJsonOut);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/modeling-systems.jsonld'), modelingJsonLdOut);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/modeling-systems.yamlld'), modelingYamlLdOut);
  writeFileEnsureDir(path.join(REPO_ROOT, 'docs/atlas/generated/modeling-systems.md'), modelingMdOut);

  // Source Metaregistry + Coverage-Gap Matrix projections
  const coverage = computeCoverageReport(metaReg, arena);
  const sourcesPayload = { ...metaReg, coverage };
  const sourcesJsonOut = `${JSON.stringify(sourcesPayload, null, 2)}\n`;
  const sourcesJsonLd = buildSourcesJsonLd(metaReg);
  const sourcesJsonLdOut = `${JSON.stringify(sourcesJsonLd, null, 2)}\n`;
  const sourcesYamlLdOut = `# AUTO-GENERATED DCAT 3 YAML-LD 1.0 projection from ontology/sources/sources.cue — DO NOT HAND-EDIT\n${stringifyYaml(sourcesJsonLd, { lineWidth: 120 })}`;
  const sourcesMdOut = renderSourcesMarkdown(metaReg, coverage);

  writeFileEnsureDir(path.join(REPO_ROOT, 'src/web/generated/sources.json'), sourcesJsonOut);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/sources.jsonld'), sourcesJsonLdOut);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/sources.yamlld'), sourcesYamlLdOut);
  writeFileEnsureDir(path.join(REPO_ROOT, 'docs/atlas/generated/sources-and-coverage.md'), sourcesMdOut);

  // Layer 4 Sensemaking projections
  const fourFunctions = computeFourFunctionSummary({ sensemaking: sense, arena, metaReg });
  const sensePayload = { ...sense, fourFunctions };
  const senseJsonOut = `${JSON.stringify(sensePayload, null, 2)}\n`;
  const senseJsonLd = buildSensemakingJsonLd(sense);
  const senseJsonLdOut = `${JSON.stringify(senseJsonLd, null, 2)}\n`;
  const senseYamlLdOut = `# AUTO-GENERATED PROV-O YAML-LD 1.0 projection from ontology/sensemaking/ — DO NOT HAND-EDIT\n${stringifyYaml(senseJsonLd, { lineWidth: 120 })}`;
  const senseMdOut = renderSensemakingMarkdown(sense, fourFunctions);

  writeFileEnsureDir(path.join(REPO_ROOT, 'src/web/generated/sensemaking.json'), senseJsonOut);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/sensemaking.jsonld'), senseJsonLdOut);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/sensemaking.yamlld'), senseYamlLdOut);
  writeFileEnsureDir(path.join(REPO_ROOT, 'docs/atlas/generated/sensemaking.md'), senseMdOut);

  // Self-Ontology projections: Workbench, Pipeline Stages/Adapters, and VisualSkins
  const wbData = JSON.parse(
    execFileSync(cueBin, ['export', './workbench', '-e', 'workbench'], { cwd: ONTOLOGY_DIR, encoding: 'utf8' })
  );
  const plData = JSON.parse(
    execFileSync(cueBin, ['export', './pipeline', '-e', 'catalog'], { cwd: ONTOLOGY_DIR, encoding: 'utf8' })
  );
  const skData = JSON.parse(
    execFileSync(cueBin, ['export', './skins', '-e', 'registry'], { cwd: ONTOLOGY_DIR, encoding: 'utf8' })
  );

  const selfCtx = {
    '@vocab': 'https://intuituilabs.dev/haha/vocab#',
    schema: 'https://schema.org/',
    skos: 'http://www.w3.org/2004/02/skos/core#',
    name: 'schema:name',
    summary: 'schema:description',
    nonClaims: 'https://intuituilabs.dev/haha/vocab#nonClaims',
  };

  const wbJsonLd = {
    '@context': selfCtx,
    '@graph': Object.values(wbData.components).map((c) => ({
      '@id': `https://intuituilabs.dev/haha/workbench#${c.id}`,
      '@type': 'https://intuituilabs.dev/haha/vocab#WorkbenchComponent',
      'skos:notation': c.id,
      name: c.name,
      summary: c.summary,
      kind: c.kind,
      layer: c.layer,
      repoPath: c.repoPath,
      nonClaims: c.nonClaims,
    })),
  };
  const wbMd = [
    '# HAHA Workbench Functional Self-Ontology',
    '',
    '> AUTO-GENERATED from `ontology/workbench/workbench.cue` — DO NOT HAND-EDIT.',
    '',
    '| ID | Layer | Kind | Path | Non-Claims |',
    '| --- | --- | --- | --- | --- |',
    ...Object.values(wbData.components)
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((c) => `| \`${c.id}\` | ${c.layer} | ${c.kind} | \`${c.repoPath}\` | ${c.nonClaims} |`),
    '',
  ].join('\n');
  writeFileEnsureDir(path.join(REPO_ROOT, 'src/web/generated/workbench.json'), `${JSON.stringify(wbData, null, 2)}\n`);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/workbench.jsonld'), `${JSON.stringify(wbJsonLd, null, 2)}\n`);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/workbench.yamlld'), `# AUTO-GENERATED from ontology/workbench/workbench.cue\n${stringifyYaml(wbJsonLd, { lineWidth: 120 })}`);
  writeFileEnsureDir(path.join(REPO_ROOT, 'docs/atlas/generated/workbench.md'), wbMd);

  const plJsonLd = {
    '@context': selfCtx,
    '@graph': [
      ...Object.values(plData.stages).map((s) => ({
        '@id': `https://intuituilabs.dev/haha/pipeline#${s.id}`,
        '@type': 'https://intuituilabs.dev/haha/vocab#PipelineStage',
        'skos:notation': s.id,
        name: s.name,
        summary: s.summary,
        order: s.order,
        owner: s.owner,
        nonClaims: s.nonClaims,
      })),
      ...Object.values(plData.adapters).map((a) => ({
        '@id': `https://intuituilabs.dev/haha/pipeline#${a.id}`,
        '@type': 'https://intuituilabs.dev/haha/vocab#PipelineAdapter',
        'skos:notation': a.id,
        name: a.name,
        scriptPath: a.scriptPath,
        nonClaims: a.nonClaims,
      })),
    ],
  };
  const plMd = [
    '# Pipeline Stages & Adapters Self-Ontology',
    '',
    '> AUTO-GENERATED from `ontology/pipeline/pipeline.cue` — DO NOT HAND-EDIT.',
    '',
    '## Stages',
    '| Order | ID | Name | Owner | Failure Modes |',
    '| --- | --- | --- | --- | --- |',
    ...Object.values(plData.stages)
      .sort((a, b) => a.order - b.order)
      .map((s) => `| ${s.order} | \`${s.id}\` | ${s.name} | ${s.owner} | ${s.failureModes.join('; ')} |`),
    '',
    '## Adapters',
    '| ID | Script | Source | Failure Modes |',
    '| --- | --- | --- | --- |',
    ...Object.values(plData.adapters)
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((a) => `| \`${a.id}\` | \`${a.scriptPath}\` | \`${a.sourceId}\` | ${a.failureModes.join('; ')} |`),
    '',
  ].join('\n');
  writeFileEnsureDir(path.join(REPO_ROOT, 'src/web/generated/pipeline.json'), `${JSON.stringify(plData, null, 2)}\n`);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/pipeline.jsonld'), `${JSON.stringify(plJsonLd, null, 2)}\n`);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/pipeline.yamlld'), `# AUTO-GENERATED from ontology/pipeline/pipeline.cue\n${stringifyYaml(plJsonLd, { lineWidth: 120 })}`);
  writeFileEnsureDir(path.join(REPO_ROOT, 'docs/atlas/generated/pipeline.md'), plMd);

  const skJsonLd = {
    '@context': selfCtx,
    '@graph': Object.values(skData.packs).map((p) => ({
      '@id': `https://intuituilabs.dev/haha/skins#${p.id}`,
      '@type': 'https://intuituilabs.dev/haha/vocab#SkinPack',
      'skos:notation': p.id,
      name: p.name,
      schemaVersion: p.schemaVersion,
      filePath: p.filePath,
      license: p.license,
      nonClaims: p.nonClaims,
    })),
  };
  const skMd = [
    '# VisualSkin v0.2 Registry',
    '',
    '> AUTO-GENERATED from `ontology/skins/skins.cue` — DO NOT HAND-EDIT.',
    '',
    '| ID | Schema | Layout | Channels | File | Non-Claims |',
    '| --- | --- | --- | --- | --- | --- |',
    ...Object.values(skData.packs)
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((p) => `| \`${p.id}\` | ${p.schemaVersion} | \`${p.layoutMode}\` | ${p.channelsUsed.join(', ')} | \`${p.filePath}\` | ${p.nonClaims} |`),
    '',
  ].join('\n');
  writeFileEnsureDir(path.join(REPO_ROOT, 'src/web/generated/skins.json'), `${JSON.stringify(skData, null, 2)}\n`);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/skins.jsonld'), `${JSON.stringify(skJsonLd, null, 2)}\n`);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/skins.yamlld'), `# AUTO-GENERATED from ontology/skins/skins.cue\n${stringifyYaml(skJsonLd, { lineWidth: 120 })}`);
  writeFileEnsureDir(path.join(REPO_ROOT, 'docs/atlas/generated/skins.md'), skMd);

  // Provisional Foundations Registry projection (Layer M, G1-G19 + legacy audit + morphisms + disjointness)
  const fdData = JSON.parse(
    execFileSync(cueBin, ['export', './foundations', '-e', 'catalog'], { cwd: ONTOLOGY_DIR, encoding: 'utf8' })
  );
  const fdJsonLd = {
    '@context': {
      ...selfCtx,
      rationale: 'https://intuituilabs.dev/haha/vocab#rationale',
    },
    '@graph': [
      ...Object.values(fdData.gaps).map((g) => ({
        '@id': `https://intuituilabs.dev/haha/foundations#${g.id}`,
        '@type': 'https://intuituilabs.dev/haha/vocab#FoundationGap',
        'skos:notation': g.id,
        name: g.title,
        domain: g.domain,
        phase: g.phase,
        status: g.status,
        evidenceKind: g.evidenceKind,
        rationaleStatus: g.rationaleStatus,
        layerMSchema: g.layerMSchema,
        layerITarget: g.layerITarget,
        nonClaims: g.nonClaims,
      })),
      ...Object.values(fdData.morphisms).map((m) => ({
        '@id': `https://intuituilabs.dev/haha/foundations#${m.id}`,
        '@type': 'https://intuituilabs.dev/haha/vocab#MorphismSpec',
        'skos:notation': m.id,
        name: m.label,
        strength: m.strength,
        preserved: m.preserved,
        dropped: m.dropped,
        nonClaims: m.nonClaims,
      })),
      ...Object.values(fdData.disjointness).map((d) => ({
        '@id': `https://intuituilabs.dev/haha/foundations#${d.id}`,
        '@type': 'https://intuituilabs.dev/haha/vocab#DisjointnessRule',
        'skos:notation': d.id,
        left: d.left,
        right: d.right,
        rationale: d.rationale,
        enforcedBy: d.enforcedBy,
      })),
    ],
  };
  const fdMd = [
    '# Provisional Foundations Registry (`G1–G19`)',
    '',
    `> AUTO-GENERATED from \`ontology/foundations/\` (\`${fdData.schemaVersion}\`, status: \`${fdData.status}\`) — DO NOT HAND-EDIT.`,
    '',
    '## Gap & Solution Matrix',
    '| ID | Phase | Domain | Status | Evidence | Title | Layer I Target | Dogfood Target |',
    '| --- | :-: | --- | --- | --- | --- | --- | --- |',
    ...Object.values(fdData.gaps)
      .sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))
      .map(
        (g) =>
          `| \`${g.id}\` | P${g.phase} | \`${g.domain}\` | \`${g.status}\` | \`${g.evidenceKind}\` | ${escapeMd(g.title)} | \`${g.layerITarget}\` | ${escapeMd(g.dogfoodTarget)} |`
      ),
    '',
    '## Legacy Meta / Foundation Audit',
    '| ID | Path | Verdict | Action |',
    '| --- | --- | --- | --- |',
    ...Object.values(fdData.legacyAudit)
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((a) => `| \`${a.id}\` | \`${a.path}\` | \`${a.verdict}\` | ${escapeMd(a.action)} |`),
    '',
    '## Disjointness Rules',
    '| ID | Left | Right | Enforced By |',
    '| --- | --- | --- | --- |',
    ...Object.values(fdData.disjointness)
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((d) => `| \`${d.id}\` | ${escapeMd(d.left)} | ${escapeMd(d.right)} | \`${d.enforcedBy}\` |`),
    '',
    '## Seed Morphisms (Preserved vs. Dropped)',
    '| ID | Strength | Preserved | Dropped |',
    '| --- | --- | --- | --- |',
    ...Object.values(fdData.morphisms)
      .sort((a, b) => a.id.localeCompare(b.id))
      .map(
        (m) =>
          `| \`${m.id}\` | \`${m.strength}\` | ${escapeMd(m.preserved.join('; '))} | ${escapeMd(m.dropped.join('; '))} |`
      ),
    '',
  ].join('\n');
  writeFileEnsureDir(path.join(REPO_ROOT, 'src/web/generated/foundations.json'), `${JSON.stringify(fdData, null, 2)}\n`);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/foundations.jsonld'), `${JSON.stringify(fdJsonLd, null, 2)}\n`);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/foundations.yamlld'), `# AUTO-GENERATED from ontology/foundations/\n${stringifyYaml(fdJsonLd, { lineWidth: 120 })}`);
  writeFileEnsureDir(path.join(REPO_ROOT, 'docs/atlas/generated/foundations.md'), fdMd);

  // Project decoupled *.visual.json craft manifests + computed Notation-Coverage Matrix
  const examplesDir = path.join(REPO_ROOT, 'examples');
  const manifestList = [];
  if (fs.existsSync(examplesDir)) {
    for (const entry of fs.readdirSync(examplesDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const sub = path.join(examplesDir, entry.name);
      for (const file of fs.readdirSync(sub)) {
        if (/\.visual\.json$/i.test(file)) {
          const full = path.join(sub, file);
          const rel = path.relative(REPO_ROOT, full).replace(/\\/g, '/');
          const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
          manifestList.push({ manifestPath: rel, ...parsed });
        }
      }
    }
  }
  manifestList.sort((a, b) => a.id.localeCompare(b.id));

  const sourcesPath = path.join(REPO_ROOT, 'src/web/generated/sources.json');
  const sourcesJson = fs.existsSync(sourcesPath) ? JSON.parse(fs.readFileSync(sourcesPath, 'utf8')) : { sources: {} };
  const registeredSourceIds = Object.keys(sourcesJson.sources ?? {}).sort();

  const resolveRefEntry = (m, ref) => m.notationCrosswalk?.[ref] ?? null;

  const sourceCoverage = registeredSourceIds.map((srcId) => {
    const token = srcId.toLowerCase();
    const matchedManifests = manifestList
      .filter((m) =>
        (m.notationRefs ?? []).some((n) => {
          const cw = resolveRefEntry(m, n);
          if (cw?.kind === 'registered_source' && cw.ref === srcId) return true;
          return n.toLowerCase().includes(token);
        })
      )
      .map((m) => m.id);
    return { sourceId: srcId, covered: matchedManifests.length > 0, manifests: matchedManifests };
  });

  const allNotationRefs = [...new Set(manifestList.flatMap((m) => m.notationRefs ?? []))].sort();
  const crosswalkSummary = { registeredSource: [], arenaEntry: [], academicLiterature: [], internalWorkbench: [] };
  const unregisteredRefs = [];
  for (const ref of allNotationRefs) {
    const cw = manifestList.map((m) => resolveRefEntry(m, ref)).find(Boolean);
    if (cw?.kind === 'registered_source' && registeredSourceIds.includes(cw.ref)) {
      crosswalkSummary.registeredSource.push({ ref, target: cw.ref });
    } else if (cw?.kind === 'arena_entry') {
      crosswalkSummary.arenaEntry.push({ ref, target: cw.ref });
    } else if (cw?.kind === 'academic_literature') {
      crosswalkSummary.academicLiterature.push({ ref, target: cw.ref });
    } else if (cw?.kind === 'internal_workbench') {
      crosswalkSummary.internalWorkbench.push({ ref, target: cw.ref });
    } else if (!registeredSourceIds.some((srcId) => ref.toLowerCase().includes(srcId.toLowerCase()))) {
      unregisteredRefs.push(ref);
    }
  }

  const visualCraftData = {
    schemaVersion: '0.1.0',
    generatedAt: new Date().toISOString().slice(0, 10),
    manifestCount: manifestList.length,
    manifests: manifestList,
    notationCoverage: {
      registeredSourceCount: registeredSourceIds.length,
      coveredSourceCount: sourceCoverage.filter((s) => s.covered).length,
      uncoveredSources: sourceCoverage.filter((s) => !s.covered).map((s) => s.sourceId),
      sourceMatrix: sourceCoverage,
      usedNotationRefs: allNotationRefs,
      crosswalk: crosswalkSummary,
      unregisteredExternalRefs: unregisteredRefs,
    },
  };

  const visualCraftJsonLd = {
    '@context': {
      dcterms: 'http://purl.org/dc/terms/',
      skos: 'http://www.w3.org/2004/02/skos/core#',
      haha: 'https://intuituilabs.dev/haha/vocab#',
    },
    '@graph': [
      ...manifestList.map((m) => ({
        '@id': `https://intuituilabs.dev/haha/visual#${m.id}`,
        '@type': 'haha:VisualCraftManifest',
        'dcterms:title': m.title,
        'haha:manifestPath': m.manifestPath,
        'haha:skeletonRef': m.skeletonRef,
        'haha:artifactPath': m.dressing?.artifactPath,
        'haha:notationRefs': m.notationRefs,
        'haha:spatialArchetype': m.spatial?.archetype,
        'haha:temporalMode': m.temporality?.mode,
        'haha:activeTemporalLevels': m.temporality?.activeLevels,
        'haha:motionMode': m.motion?.mode,
        'haha:boundTimeLevel': m.motion?.boundTimeLevel ?? null,
        'haha:reviewStatus': m.review?.status,
      })),
      ...sourceCoverage.map((s) => ({
        '@id': `https://intuituilabs.dev/haha/sources#${s.sourceId}`,
        '@type': 'haha:NotationCoverageRow',
        'haha:coveredByVisualManifest': s.covered,
        'haha:manifestIds': s.manifests,
      })),
    ],
  };

  const vcMd = [
    '# Visual Craft Manifests & Notation-Coverage Matrix',
    '',
    '> AUTO-GENERATED from `examples/*/*.visual.json` and `ontology/sources/` — DO NOT HAND-EDIT.',
    '',
    '## Registered Visual Craft Manifests',
    '| ID | Archetype | Temporal Nesting | Motion | Review | Skeleton | Artifact |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...manifestList.map(
      (m) =>
        `| \`${m.id}\` | \`${m.spatial?.archetype}\` | \`${(m.temporality?.activeLevels ?? []).join(' → ') || 'static'}\` | \`${m.motion?.mode}\` | \`${m.review?.status}\` | \`${m.skeletonRef}\` | \`${m.dressing?.artifactPath}\` |`
    ),
    '',
    '## Notation-Coverage Matrix (Registered Sources vs. Dressed Manifests)',
    `- Registered upstream sources: **${visualCraftData.notationCoverage.registeredSourceCount}**`,
    `- Covered by at least one \`*.visual.json\`: **${visualCraftData.notationCoverage.coveredSourceCount}**`,
    `- Crosswalked arena entries: ${crosswalkSummary.arenaEntry.length > 0 ? crosswalkSummary.arenaEntry.map((c) => `\`${c.ref}\` → \`${c.target}\``).join(', ') : '_none_'}`,
    `- Academic literature refs: ${crosswalkSummary.academicLiterature.length > 0 ? crosswalkSummary.academicLiterature.map((c) => `\`${c.ref}\``).join(', ') : '_none_'}`,
    `- Internal workbench refs: ${crosswalkSummary.internalWorkbench.length > 0 ? crosswalkSummary.internalWorkbench.map((c) => `\`${c.ref}\` → \`${c.target}\``).join(', ') : '_none_'}`,
    `- Unregistered external notation refs used by manifests: ${unregisteredRefs.length > 0 ? unregisteredRefs.map((r) => `\`${r}\``).join(', ') : '_none_'}`,
    '',
    '| Source ID | Covered? | Linked Visual Manifests |',
    '| --- | :-: | --- |',
    ...sourceCoverage.map((s) => `| \`${s.sourceId}\` | ${s.covered ? 'yes' : 'no'} | ${s.manifests.length > 0 ? s.manifests.map((id) => `\`${id}\``).join(', ') : '_uncovered_'} |`),
    '',
  ].join('\n');

  writeFileEnsureDir(path.join(REPO_ROOT, 'src/web/generated/visualCraft.json'), `${JSON.stringify(visualCraftData, null, 2)}\n`);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/visualCraft.jsonld'), `${JSON.stringify(visualCraftJsonLd, null, 2)}\n`);
  writeFileEnsureDir(path.join(REPO_ROOT, 'ontology/generated/visualCraft.yamlld'), `# AUTO-GENERATED from examples/*/*.visual.json\n${stringifyYaml(visualCraftJsonLd, { lineWidth: 120 })}`);
  writeFileEnsureDir(path.join(REPO_ROOT, 'docs/atlas/generated/visualCraft.md'), vcMd);
}

await main();
