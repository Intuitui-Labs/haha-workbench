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

  it('includes all 11 domains and valid L0–L3 levels', () => {
    expect(getAllAtlasDomains().length).toBe(11);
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
    const canvasL1 = filterAtlasEntries(general, { workbenchId: 'canvas', level: 'L1' });
    expect(canvasL1.some((e) => e.name.includes('Mermaid'))).toBe(true);
    expect(canvasL1.every((e) => e.level === 'L1' && e.workbenches.includes('canvas'))).toBe(true);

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

  it('exposes haha atlas CLI and rejects unknown domain IDs loudly', async () => {
    const logs: string[] = [];
    const origLog = console.log;
    console.log = (...args: unknown[]) => logs.push(args.map(String).join(' '));
    try {
      expect(await runCli(['atlas', '--guardrails'])).toBe(0);
      expect(logs.join('\n')).toContain('D1–D5');
      expect(logs.join('\n')).toContain('Internal Developer Platform');

      logs.length = 0;
      expect(await runCli(['atlas', '--query', 'functor'])).toBe(0);
      expect(logs.join('\n').toLowerCase()).toContain('functor');

      logs.length = 0;
      expect(await runCli(['atlas', 'sustainability-mfa', '--md'])).toBe(0);
      expect(logs.join('\n')).toContain('# Atlas — Waste, MFA & Circularity');

      await expect(runCli(['atlas', 'nonexistent-domain'])).rejects.toThrow(/not found/i);
    } finally {
      console.log = origLog;
    }

    // Verify MCP server registers cleanly with haha_atlas_lookup mounted
    const srv = createHahaMcpServer();
    expect(srv).toBeDefined();
  });
});
