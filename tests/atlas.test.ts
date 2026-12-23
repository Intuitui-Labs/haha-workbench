import { describe, expect, it } from 'vitest';
import {
  ATLAS_DOMAINS,
  ATLAS_LEVELS,
  filterAtlasEntries,
  getAllAtlasDomains,
  getAtlasDomainById,
  getAtlasDomainsForWorkbench,
  renderAtlasDomainMarkdown,
  searchAtlasIndex,
} from '../src/core/atlas.js';
import { BUILTIN_WORKBENCH_PROFILES } from '../src/core/workbenches.js';
import { runCli } from '../src/cli/index.js';
import { createHahaMcpServer } from '../src/mcp/index.js';

describe('Reference Atlas (3-axis: Domain × Workbench × Level)', () => {
  it('always returns general as the first default domain for every workbench', () => {
    for (const wb of BUILTIN_WORKBENCH_PROFILES) {
      const domains = getAtlasDomainsForWorkbench(wb.id);
      expect(domains.length).toBeGreaterThanOrEqual(2);
      expect(domains[0]?.id).toBe('general');
      expect(domains[0]?.isDefault).toBe(true);
    }
  });

  it('includes all registered domains and valid E0–E3 epistemic levels', () => {
    expect(getAllAtlasDomains().length).toBe(ATLAS_DOMAINS.length);
    expect(ATLAS_DOMAINS.some((d) => d.id === 'general')).toBe(true);
    expect(ATLAS_DOMAINS.some((d) => d.id === 'sustainability-mfa')).toBe(true);
    const validLevels = new Set(ATLAS_LEVELS.map((l) => l.id));
    for (const d of ATLAS_DOMAINS) {
      expect(d.entries.length).toBeGreaterThan(0);
      expect(d.commonFormats.length).toBeGreaterThan(0);
      expect(d.precautions.length).toBeGreaterThan(0);
      for (const e of d.entries) {
        expect(validLevels.has(e.level)).toBe(true);
      }
    }
  });

  it('filters cleanly by workbench, level, and query', () => {
    const general = getAtlasDomainById('general')!;
    const canvasE1 = filterAtlasEntries(general, { workbenchId: 'canvas', level: 'E1' });
    expect(canvasE1.some((e) => e.name.includes('Mermaid'))).toBe(true);
    expect(canvasE1.every((e) => e.level === 'E1' && e.workbenches.includes('canvas'))).toBe(true);

    const xlsxHits = filterAtlasEntries(general, { query: '.xlsx' });
    expect(xlsxHits.length).toBeGreaterThan(0);

    const mfa = getAtlasDomainById('sustainability-mfa')!;
    expect(filterAtlasEntries(mfa, { query: 'sortyard' }).length).toBeGreaterThan(0);
    expect(filterAtlasEntries(mfa, { query: 'simapro' }).length).toBeGreaterThan(0);
    expect(filterAtlasEntries(mfa, { query: 'wact' }).length).toBeGreaterThan(0);
  });

  it('indexes strength ladders, waste tools, and Intuitui-Labs sibling repos', () => {
    const hits = searchAtlasIndex();
    expect(hits.some((h) => h.keywords.toLowerCase().includes('functor') && h.keywords.toLowerCase().includes('isomorphism'))).toBe(true);
    expect(hits.some((h) => h.domainId === 'sustainability-mfa')).toBe(true);
    expect(hits.some((h) => h.domainId === 'software-sdlc')).toBe(true);
    for (const needle of ['openeval', 'a11y-gate', 'anavaratha', 'lk-edu-geo', 'editorial', 'form-builder', 'trube-art', 'rn-terrain', 'creately', 'inkboard', 'quickdraw']) {
      expect(
        hits.some((h) => `${h.label} ${h.subtitle} ${h.keywords}`.toLowerCase().includes(needle)),
        `Expected Atlas search index to include "${needle}"`
      ).toBe(true);
    }
  });

  it('renders Wikipedia-style Markdown with levels, ladders, formats, and precautions', () => {
    const edu = getAtlasDomainById('education-learning')!;
    const md = renderAtlasDomainMarkdown(edu);
    expect(md).toContain('# Atlas — Education & Cross-Domain');
    expect(md).toContain('## Strength Ladders');
    expect(md).toContain('Functorial / Structural Mapping');
    expect(md).toContain('## Common Formats (Corporate & OSS)');
    expect(md).toContain('## Precautions & AI Traps');
  });

  it('exposes haha atlas CLI and rejects unknown domain/arena IDs loudly', async () => {
    const logs: string[] = [];
    const writes: string[] = [];
    const origLog = console.log;
    const origWrite = process.stdout.write.bind(process.stdout);
    console.log = (...args: unknown[]) => logs.push(args.map(String).join(' '));
    process.stdout.write = ((chunk: string | Uint8Array) => {
      writes.push(String(chunk));
      return true;
    }) as typeof process.stdout.write;
    try {
      expect(await runCli(['atlas', '--guardrails'])).toBe(0);
      expect(logs.join('\n')).toContain('D1–D5');
      expect(logs.join('\n')).toContain('E0–E3');
      expect(logs.join('\n')).toContain('Internal Developer Platform');

      logs.length = 0;
      expect(await runCli(['atlas', '--query', 'functor'])).toBe(0);
      expect(logs.join('\n').toLowerCase()).toContain('functor');

      logs.length = 0;
      expect(await runCli(['atlas', 'sustainability-mfa', '--md'])).toBe(0);
      expect(logs.join('\n')).toContain('# Atlas — Waste, MFA & Circularity');

      logs.length = 0;
      expect(await runCli(['atlas', '--arena', 'verification-tools', '--pool', 'newcomers'])).toBe(0);
      const newcomersOut = JSON.parse(logs.join('\n')) as { count: number; tools: Array<{ id: string; pool: string }> };
      expect(newcomersOut.count).toBe(newcomersOut.tools.length);
      expect(newcomersOut.tools.every((t) => t.pool === 'newcomers')).toBe(true);
      for (const id of ['tool:ag-ui', 'tool:antt', 'tool:cargo-antt', 'tool:rattle', 'tool:tla-ts']) {
        expect(newcomersOut.tools.map((t) => t.id)).toContain(id);
      }

      logs.length = 0;
      expect(await runCli(['atlas', '--arena', 'verification-tools', '--related-to', 'tool:antt'])).toBe(0);
      const relOut = JSON.parse(logs.join('\n')) as { edges: Array<{ type: string }> };
      expect(relOut.edges.some((e) => e.type === 'kernel_of')).toBe(true);
      expect(relOut.edges.some((e) => e.type === 'bridges_to')).toBe(true);

      writes.length = 0;
      expect(await runCli(['atlas', '--arena', 'verification-tools', '--format', 'jsonld'])).toBe(0);
      expect(writes.join('')).toContain('"@context"');
      expect(writes.join('')).toContain('"haha:tool:antt"');

      writes.length = 0;
      expect(await runCli(['atlas', '--arena', 'verification-tools', '--format', 'yamlld'])).toBe(0);
      expect(writes.join('')).toContain('"@context"');

      logs.length = 0;
      expect(await runCli(['atlas', '--sources', '--kind', 'competition_benchmark'])).toBe(0);
      const compOut = JSON.parse(logs.join('\n')) as { count: number; sources: Array<{ id: string; sourceKind: string }> };
      expect(compOut.count).toBe(compOut.sources.length);
      expect(compOut.sources.every((s) => s.sourceKind === 'competition_benchmark')).toBe(true);
      expect(compOut.sources.map((s) => s.id)).toContain('sv-comp');
      expect(compOut.sources.map((s) => s.id)).toContain('verifythis');

      logs.length = 0;
      expect(await runCli(['atlas', '--sources', '--related-to', 'fm-tools'])).toBe(0);
      const srcRel = JSON.parse(logs.join('\n')) as { edges: Array<{ type: string }> };
      expect(srcRel.edges.some((e) => e.type === 'feeds_metadata_into')).toBe(true);

      logs.length = 0;
      expect(await runCli(['atlas', '--coverage'])).toBe(0);
      const covOut = JSON.parse(logs.join('\n')) as { coverage: { uncoveredParadigmIds: string[]; toolCount: number }; knownUncoveredGaps: Array<{ target: string }> };
      logs.length = 0;
      expect(await runCli(['atlas', '--arena', 'verification-tools'])).toBe(0);
      const fullArena = JSON.parse(logs.join('\n')) as { count: number };
      expect(covOut.coverage.toolCount).toBe(fullArena.count);
      expect(covOut.coverage.uncoveredParadigmIds).toContain('p:arch-boundaries');
      expect(covOut.knownUncoveredGaps.some((g) => g.target === 'p:unified-config')).toBe(true);

      writes.length = 0;
      expect(await runCli(['atlas', '--sources', '--format', 'jsonld'])).toBe(0);
      expect(writes.join('')).toContain('dcat:Catalog');

      writes.length = 0;
      expect(await runCli(['atlas', '--sources', '--format', 'yamlld'])).toBe(0);
      expect(writes.join('')).toContain('"@context"');
      expect(writes.join('')).toContain('dcat:Catalog');

      await expect(runCli(['atlas', 'nonexistent-domain'])).rejects.toThrow(/not found/i);
      await expect(runCli(['atlas', '--arena', 'nonexistent-arena'])).rejects.toThrow(/Unknown arena/i);
    } finally {
      console.log = origLog;
      process.stdout.write = origWrite;
    }

    // Verify MCP server registers cleanly with haha_atlas_lookup mounted
    const srv = createHahaMcpServer();
    expect(srv).toBeDefined();
  });
});
