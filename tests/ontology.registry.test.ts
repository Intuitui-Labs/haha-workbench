import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const ONTOLOGY_DIR = path.join(REPO_ROOT, 'ontology');

function findCueBinary(): string {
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
      // try next candidate
    }
  }
  throw new Error('CUE binary not found on PATH or ~/.local/bin/cue.');
}

interface ToolEntry {
  id: string;
  name: string;
  aliases?: string[];
  d2Family: string;
  d3Paradigms: string[];
  depth: string;
  pool: 'core' | 'newcomers' | 'archived';
  maturity: string;
  verificationTier: string;
  evidenceKind: string;
  rationaleStatus: string;
  sourceUrls?: string[];
  nonClaims?: string;
}

interface ArenaExport {
  schemaVersion: string;
  d1Id: string;
  d2Families: Record<string, { id: string; name: string }>;
  d3Paradigms: Record<string, { id: string; name: string; d2Families: string[] }>;
  tools: Record<string, ToolEntry>;
  edges: Array<{ from: string; to: string; type: string; rationale?: string }>;
}

function vetNegativeFixture(cueBin: string, fixtureCue: string): { ok: boolean; stderr: string } {
  const tmpDir = path.join(ONTOLOGY_DIR, '.tmp-neg-test');
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(tmpDir, { recursive: true });
  try {
    fs.writeFileSync(path.join(tmpDir, 'bad.cue'), fixtureCue, 'utf8');
    execFileSync(cueBin, ['vet', '-c', './.tmp-neg-test'], { cwd: ONTOLOGY_DIR, stdio: 'pipe' });
    return { ok: true, stderr: '' };
  } catch (err: unknown) {
    const stderr = (err as { stderr?: Buffer })?.stderr?.toString('utf8') ?? String(err);
    return { ok: false, stderr };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

describe('Universal Meta-Ontology Registry & Arena #1 (verification-tools.cue)', () => {
  const cueBin = findCueBinary();

  it('G1: cue vet -c passes across the entire ontology module (meta + atlas + arenas)', () => {
    execFileSync(cueBin, ['vet', '-c', './...'], { cwd: ONTOLOGY_DIR, stdio: 'pipe' });
  });

  const arena = JSON.parse(
    execFileSync(cueBin, ['export', './arenas/verification-tools.cue', '-e', 'arena'], {
      cwd: ONTOLOGY_DIR,
      encoding: 'utf8',
    })
  ) as ArenaExport;

  const toolMap = arena.tools;
  const toolKeys = Object.keys(toolMap);

  it('keeps D1–D5 cap, valid D2/D3 DAG references, and zero dangling edges', () => {
    expect(Object.keys(arena.d2Families).sort()).toEqual([
      'D2.1', 'D2.2', 'D2.3', 'D2.4', 'D2.5', 'D2.6', 'D2.7', 'D2.8',
    ]);
    expect(toolKeys.length).toBeGreaterThanOrEqual(62);

    const seenIds = new Set<string>();
    for (const [key, tool] of Object.entries(toolMap)) {
      expect(tool.id, `key "${key}" must match tool.id`).toBe(key);
      expect(seenIds.has(tool.id)).toBe(false);
      seenIds.add(tool.id);

      expect(['D1', 'D2', 'D3', 'D4', 'D5']).toContain(tool.depth);
      expect(arena.d2Families[tool.d2Family], `unknown d2Family ${tool.d2Family} on ${key}`).toBeDefined();
      for (const pId of tool.d3Paradigms) {
        expect(arena.d3Paradigms[pId], `unknown d3Paradigm ${pId} on ${key}`).toBeDefined();
      }
    }

    // No alias collides with another tool's canonical ID or name slug
    for (const [key, tool] of Object.entries(toolMap)) {
      for (const alias of tool.aliases ?? []) {
        const slug = `tool:${alias.toLowerCase()}`;
        expect(toolMap[slug], `alias "${alias}" on ${key} collides with canonical tool ${slug}`).toBeUndefined();
      }
    }

    // Zero dangling edge endpoints
    for (const edge of arena.edges) {
      expect(toolMap[edge.from], `dangling edge.from: ${edge.from}`).toBeDefined();
      expect(toolMap[edge.to], `dangling edge.to: ${edge.to}`).toBeDefined();
    }
  });

  it('quarantines newcomers separately from core (existence != mature usability)', () => {
    const newcomers = toolKeys.filter((k) => toolMap[k]!.pool === 'newcomers').sort();
    expect(newcomers).toEqual(['tool:ag-ui', 'tool:antt', 'tool:cargo-antt', 'tool:rattle', 'tool:tla-ts']);

    for (const id of newcomers) {
      expect(toolMap[id]!.maturity).toBe('preview');
      expect(toolMap[id]!.rationaleStatus).toBe('unverified_seed');
    }

    expect(toolMap['tool:boolector']!.pool).toBe('archived');
    expect(toolMap['tool:ts-arch']!.pool).toBe('archived');
    expect(toolMap['tool:unimported']!.pool).toBe('archived');
    expect(toolMap['tool:ts-prune']!.pool).toBe('archived');

    // Every verified entry must have primary/API evidence and nonClaims
    for (const [id, tool] of Object.entries(toolMap)) {
      if (tool.rationaleStatus === 'verified') {
        expect(['api_checked', 'primary_source_read'], `${id} verified with weak evidenceKind`).toContain(
          tool.evidenceKind
        );
        expect(tool.sourceUrls?.length ?? 0, `${id} verified without sourceUrls`).toBeGreaterThan(0);
        expect(tool.nonClaims?.trim().length ?? 0, `${id} verified without nonClaims`).toBeGreaterThan(0);
      }
    }
  });

  it('G5 negative proof: rejects depth D6', () => {
    const res = vetNegativeFixture(
      cueBin,
      `package neg
import "intuituilabs.dev/haha-workbench/ontology/meta"
bad: meta.#RegistryEntry & {
	id: "tool:bad-d6", name: "Bad", summary: "Invalid depth"
	d1Arena: "arena:meta-verification", d2Family: "D2.8", d3Paradigms: ["p:pbt"], depth: "D6"
	pool: "core", maturity: "active", recordedAt: "2026-12-22"
	evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
}`
    );
    expect(res.ok, 'expected CUE to reject depth D6').toBe(false);
  });

  it('G5 negative proof: rejects verified claim backed only by secondary_only evidence', () => {
    const res = vetNegativeFixture(
      cueBin,
      `package neg
import "intuituilabs.dev/haha-workbench/ontology/meta"
bad: meta.#RegistryEntry & {
	id: "tool:bad-evidence", name: "Bad", summary: "Blog-only verified claim"
	d1Arena: "arena:meta-verification", d2Family: "D2.7", d3Paradigms: ["p:itp"], depth: "D4"
	pool: "newcomers", maturity: "preview", recordedAt: "2026-12-22"
	evidenceKind: "secondary_only", rationaleStatus: "verified"
	sourceUrls: ["https://example.com/blog"]
	rationale: "Viral video said so"
	inclusionBasis: "reference_benchmark"
	nonClaims: "None"
}`
    );
    expect(res.ok, 'expected CUE to reject secondary_only + verified').toBe(false);
  });

  it('G5 negative proof: rejects verified claim missing nonClaims', () => {
    const res = vetNegativeFixture(
      cueBin,
      `package neg
import "intuituilabs.dev/haha-workbench/ontology/meta"
bad: meta.#RegistryEntry & {
	id: "tool:bad-nonclaims", name: "Bad", summary: "Missing nonClaims"
	d1Arena: "arena:meta-verification", d2Family: "D2.2", d3Paradigms: ["p:unified-config"], depth: "D4"
	pool: "core", maturity: "active", recordedAt: "2026-12-22"
	evidenceKind: "primary_source_read", rationaleStatus: "verified"
	sourceUrls: ["https://cuelang.org/"]
	rationale: "Checked directly"
	inclusionBasis: "active_dep"
}`
    );
    expect(res.ok, 'expected CUE to reject verified without nonClaims').toBe(false);
  });

  it('G5 negative proof: rejects preview tool placed inside mature core pool', () => {
    const res = vetNegativeFixture(
      cueBin,
      `package neg
import "intuituilabs.dev/haha-workbench/ontology/meta"
bad: meta.#RegistryEntry & {
	id: "tool:bad-pool", name: "Bad", summary: "Preview inside core"
	d1Arena: "arena:meta-verification", d2Family: "D2.7", d3Paradigms: ["p:itp"], depth: "D4"
	pool: "core", maturity: "preview", recordedAt: "2026-12-22"
	evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
}`
    );
    expect(res.ok, 'expected CUE to reject pool=core + maturity=preview').toBe(false);
  });

  it('G5 negative proof: rejects externalRefs excluded entry missing reason', () => {
    const res = vetNegativeFixture(
      cueBin,
      `package neg
import "intuituilabs.dev/haha-workbench/ontology/meta"
bad: meta.#RegistryEntry & {
	id: "tool:bad-excl", name: "Bad", summary: "Excluded without reason"
	d1Arena: "arena:meta-verification", d2Family: "D2.6", d3Paradigms: ["p:software-mc"], depth: "D4"
	pool: "core", maturity: "active", recordedAt: "2026-12-22"
	evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
	externalRefs: [{ catalog: "fm-tools", externalId: "foo", status: "excluded" }]
}`
    );
    expect(res.ok, 'expected CUE to reject excluded externalRef without reason').toBe(false);
  });
});

interface AuthoritySource {
  id: string;
  name: string;
  sourceKind: string;
  communityAcceptance: string;
  acceptanceBasis?: string;
  doesNotCover: string[];
  coversD2Families: string[];
  coverageClaims: Array<{ target: string; level: string; scopeNote: string }>;
  reconcilerScript?: string;
  evidenceKind: string;
  rationaleStatus: string;
  sourceUrls?: string[];
  nonClaims?: string;
}

interface MetaregistryExport {
  schemaVersion: string;
  recordedAt: string;
  sources: Record<string, AuthoritySource>;
  sourceEdges: Array<{ from: string; to: string; type: string; rationale?: string }>;
  knownUncoveredGaps: Array<{ target: string; severity: string; note: string }>;
}

describe('Source Metaregistry (ontology/sources/sources.cue) — R11', () => {
  const cueBin = findCueBinary();

  const metaReg = JSON.parse(
    execFileSync(cueBin, ['export', './sources/sources.cue', '-e', 'metaregistry'], {
      cwd: ONTOLOGY_DIR,
      encoding: 'utf8',
    })
  ) as MetaregistryExport;

  const arena = JSON.parse(
    execFileSync(cueBin, ['export', './arenas/verification-tools.cue', '-e', 'arena'], {
      cwd: ONTOLOGY_DIR,
      encoding: 'utf8',
    })
  ) as ArenaExport & { tools: Record<string, ToolEntry & { externalRefs?: Array<{ catalog: string; externalId: string; status: string }> }> };

  it('enforces cross-file bijection: every arena externalRefs[].catalog exists in metaregistry.sources', () => {
    const missing: string[] = [];
    for (const [toolId, tool] of Object.entries(arena.tools)) {
      for (const ref of tool.externalRefs ?? []) {
        if (!metaReg.sources[ref.catalog]) {
          missing.push(`${toolId} -> unknown catalog "${ref.catalog}"`);
        }
      }
    }
    expect(missing, `Orphan catalog references:\n${missing.join('\n')}`).toEqual([]);
  });

  it('keeps source IDs aligned, edges non-dangling, coverage targets valid, and reconciler scripts on disk', () => {
    const srcMap = metaReg.sources;
    expect(Object.keys(srcMap).length).toBeGreaterThanOrEqual(24);

    for (const [key, src] of Object.entries(srcMap)) {
      expect(src.id).toBe(key);
      expect(src.doesNotCover.length).toBeGreaterThan(0);
      for (const d2 of src.coversD2Families) {
        expect(arena.d2Families[d2], `${key}.coversD2Families unknown: ${d2}`).toBeDefined();
      }
      const msPath = path.join(REPO_ROOT, 'src/web/generated/modelingSystems.json');
      const msArena = fs.existsSync(msPath) ? JSON.parse(fs.readFileSync(msPath, 'utf8')) : { d2Families: {}, d3Paradigms: {} };
      for (const c of src.coverageClaims) {
        const ok = Boolean(
          arena.d2Families[c.target] ||
            arena.d3Paradigms[c.target] ||
            msArena.d2Families?.[c.target] ||
            msArena.d3Paradigms?.[c.target]
        );
        expect(ok, `${key}.coverageClaims unknown target: ${c.target}`).toBe(true);
      }
      if (src.reconcilerScript) {
        const abs = path.join(REPO_ROOT, src.reconcilerScript);
        expect(fs.existsSync(abs), `${key}.reconcilerScript missing on disk: ${src.reconcilerScript}`).toBe(true);
      }
      if (src.rationaleStatus === 'verified') {
        expect(['api_checked', 'primary_source_read']).toContain(src.evidenceKind);
        expect(src.sourceUrls?.length ?? 0).toBeGreaterThan(0);
        expect(src.nonClaims?.trim().length ?? 0).toBeGreaterThan(0);
      }
    }

    for (const e of metaReg.sourceEdges) {
      expect(srcMap[e.from], `dangling sourceEdges.from: ${e.from}`).toBeDefined();
      expect(srcMap[e.to], `dangling sourceEdges.to: ${e.to}`).toBeDefined();
    }

    for (const gap of metaReg.knownUncoveredGaps) {
      const ok = Boolean(arena.d2Families[gap.target] || arena.d3Paradigms[gap.target]);
      expect(ok, `knownUncoveredGaps unknown target: ${gap.target}`).toBe(true);
    }
  });

  it('G5 negative proof: rejects assessed communityAcceptance without acceptanceBasis', () => {
    const res = vetNegativeFixture(
      cueBin,
      `package neg
import "intuituilabs.dev/haha-workbench/ontology/sources"
bad: sources.#AuthoritySource & {
	id: "bad-src", name: "Bad", summary: "Missing acceptanceBasis"
	sourceKind: "tool_registry", authorityLevel: "community_curated", governance: "community_open"
	status: "active", accessModel: "open_free", homepageUrl: "https://example.org/"
	formats: ["yaml"], apiProtocols: ["git-yaml"]
	publicationSchedule: { cadence: "continuous" }, recordedAt: "2026-12-22"
	communityAcceptance: "de_facto_anchor"
	coversArenas: [], coversD2Families: [], coverageClaims: [], doesNotCover: ["none stated"]
	evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
}`
    );
    expect(res.ok, 'expected CUE to reject assessed communityAcceptance without acceptanceBasis').toBe(false);
  });

  it('G5 negative proof: rejects AuthoritySource with empty doesNotCover', () => {
    const res = vetNegativeFixture(
      cueBin,
      `package neg
import "intuituilabs.dev/haha-workbench/ontology/sources"
bad: sources.#AuthoritySource & {
	id: "bad-blindspot", name: "Bad", summary: "Empty doesNotCover"
	sourceKind: "tool_registry", authorityLevel: "community_curated", governance: "community_open"
	status: "active", accessModel: "open_free", homepageUrl: "https://example.org/"
	formats: ["yaml"], apiProtocols: ["git-yaml"]
	publicationSchedule: { cadence: "continuous" }, recordedAt: "2026-12-22"
	communityAcceptance: "unassessed"
	coversArenas: [], coversD2Families: [], coverageClaims: [], doesNotCover: []
	evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
}`
    );
    expect(res.ok, 'expected CUE to reject empty doesNotCover').toBe(false);
  });

  it('G5 negative proof: rejects verified AuthoritySource backed by secondary_only', () => {
    const res = vetNegativeFixture(
      cueBin,
      `package neg
import "intuituilabs.dev/haha-workbench/ontology/sources"
bad: sources.#AuthoritySource & {
	id: "bad-src-ev", name: "Bad", summary: "Secondary-only verified source"
	sourceKind: "tool_registry", authorityLevel: "secondary_index", governance: "individual"
	status: "active", accessModel: "open_free", homepageUrl: "https://example.org/"
	formats: ["html"], apiProtocols: ["static-html"]
	publicationSchedule: { cadence: "ad_hoc" }, recordedAt: "2026-12-22"
	communityAcceptance: "unassessed"
	coversArenas: [], coversD2Families: [], coverageClaims: [], doesNotCover: ["almost everything"]
	evidenceKind: "secondary_only", rationaleStatus: "verified"
	sourceUrls: ["https://example.org/post"], rationale: "Blog post", nonClaims: "N/A"
}`
    );
    expect(res.ok, 'expected CUE to reject secondary_only + verified on AuthoritySource').toBe(false);
  });

  it('G5 negative proof: rejects invalid sourceModifiedAt / lastPulledAt date format', () => {
    const res = vetNegativeFixture(
      cueBin,
      `package neg
import "intuituilabs.dev/haha-workbench/ontology/sources"
bad: sources.#AuthoritySource & {
	id: "bad-date", name: "Bad", summary: "Bad date"
	sourceKind: "tool_registry", authorityLevel: "community_curated", governance: "community_open"
	status: "active", accessModel: "open_free", homepageUrl: "https://example.org/"
	formats: ["yaml"], apiProtocols: ["git-yaml"]
	publicationSchedule: { cadence: "continuous" }, recordedAt: "2026-12-22"
	sourceModifiedAt: "Dec 2026", lastPulledAt: "yesterday"
	communityAcceptance: "unassessed"
	coversArenas: [], coversD2Families: [], coverageClaims: [], doesNotCover: ["other"]
	evidenceKind: "unverified_seed", rationaleStatus: "unverified_seed"
}`
    );
    expect(res.ok, 'expected CUE to reject malformed dates').toBe(false);
  });
});
