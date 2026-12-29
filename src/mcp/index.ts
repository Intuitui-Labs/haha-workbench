#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/server';
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { createDefaultCodecs, detectCodec } from '../adapters/codecs/index.js';
import { ElkLayoutAdapter } from '../adapters/layout/ElkLayoutAdapter.js';
import { PureSchemaAdapter } from '../adapters/schema/PureSchemaAdapter.js';
import { loadDocByFilePath, writeCanonicalJsonFile } from '../adapters/storage/FsGitStorageAdapter.js';
import { createDefaultRegistry } from '../cartridges/runtime.js';
import { isGraphDoc } from '../core/payloads.js';
import { scanLocalRepo } from '../idp/scanRepo.js';
import {
  ATLAS_TERMINOLOGY_GUARDRAILS,
  filterAtlasEntries,
  getAllAtlasDomains,
  getAtlasDomainById,
  getAtlasDomainsByKind,
  getAtlasEntryRationaleStatus,
  queryAuthoritySources,
  queryModelingSystems,
  querySensemaking,
  queryVerificationTools,
  renderAtlasDomainMarkdown,
  searchAtlasIndex,
  type AtlasVerificationTier,
  type ConflictStatus,
  type FormalismKind,
  type MetaregistryData,
  type ModelingPurpose,
  type ModelingSystemsArena,
  type RegistryEvidenceKind,
  type RegistryPool,
  type SensemakingData,
  type VerificationToolArena,
} from '../core/atlas.js';
import {
  BUILTIN_EXTENSION_MANIFESTS,
  DEFAULT_ENABLED_EXTENSION_IDS,
  parseExtensionsConfig,
  type ParsedExtensionsConfig,
} from '../adapters/extensions/index.js';
import { validateExtensionManifest, type HahaExtensionManifest } from '../core/extensions.js';
import { diffDocs } from '../core/diff.js';
import { resolveNudge } from '../core/nudges.js';
import { applyPatchBatch, type PatchOp } from '../core/patch.js';
import { exportStandaloneHtml } from '../export/htmlExport.js';

async function readExtConfig(configPath: string): Promise<ParsedExtensionsConfig> {
  try {
    const raw = await fs.readFile(configPath, 'utf8');
    const parsed = parseExtensionsConfig(raw);
    if (!parsed.ok) {
      throw new Error(`Invalid extensions config at ${configPath}: ${parsed.issues.map((i) => `${i.field}: ${i.message}`).join('; ')}`);
    }
    return parsed.config;
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return { enabledIds: [...DEFAULT_ENABLED_EXTENSION_IDS], extensions: [] };
    }
    throw err;
  }
}

function textResult(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}

export function createHahaMcpServer(enabledCartridges?: string[]): McpServer {
  const server = new McpServer({ name: 'haha-workbench', version: '0.1.0' });
  const registry = createDefaultRegistry();
  const codecs = createDefaultCodecs();
  const validator = new PureSchemaAdapter();

  server.registerTool(
    'haha_read',
    {
      description: 'Read a HAHA Workbench artifact (.model.json) along with its companion layout and nudges.',
      inputSchema: z.object({ modelPath: z.string() }),
    },
    async ({ modelPath }) => {
      const loaded = await loadDocByFilePath(modelPath);
      return textResult({ doc: loaded.doc, layout: loaded.layout, nudges: loaded.nudges });
    }
  );

  server.registerTool(
    'haha_import',
    {
      description: 'Import Mermaid, JSON Canvas (.canvas), JSON table array, or Placid graph/pack into a HAHA artifact.',
      inputSchema: z.object({
        sourcePath: z.string(),
        codecId: z.string().optional(),
        outModelPath: z.string().optional(),
      }),
    },
    async ({ sourcePath, codecId, outModelPath }) => {
      const raw = await fs.readFile(sourcePath, 'utf8');
      const codec = codecId ? codecs.find((c) => c.id === codecId) : detectCodec(raw, codecs, { originPath: sourcePath });
      if (!codec) return textResult({ ok: false, error: `No codec found for ${sourcePath}` });
      const doc = codec.decode(raw, { originPath: sourcePath });
      if (outModelPath) await writeCanonicalJsonFile(outModelPath, doc);
      return textResult({ ok: true, codec: codec.id, doc });
    }
  );

  server.registerTool(
    'haha_validate',
    {
      description: 'Validate a HAHA artifact structurally and across all active modules.',
      inputSchema: z.object({ modelPath: z.string() }),
    },
    async ({ modelPath }) => {
      const { doc } = await loadDocByFilePath(modelPath);
      const structural = await validator.validate(doc);
      if (!structural.ok) return textResult({ ok: false, issues: structural.issues });
      const diagnostics = registry.validateDoc(doc, enabledCartridges);
      return textResult({ ok: !diagnostics.some((d) => d.severity === 'error'), diagnostics });
    }
  );

  server.registerTool(
    'haha_patch_batch',
    {
      description: 'Apply an atomic, undoable batch of typed patch ops and emit a deterministic content-hash receipt.',
      inputSchema: z.object({
        modelPath: z.string(),
        ops: z.array(z.record(z.string(), z.unknown())),
        author: z.string().default('agent:mcp'),
        note: z.string().optional(),
      }),
    },
    async ({ modelPath, ops, author, note }) => {
      const { doc } = await loadDocByFilePath(modelPath);
      const res = applyPatchBatch(doc, ops as unknown as PatchOp[], { author, note });
      await writeCanonicalJsonFile(modelPath, res.nextDoc);
      return textResult({ receipt: res.receipt, inverseOps: res.inverseOps });
    }
  );

  server.registerTool(
    'haha_get_nudges',
    {
      description: 'List ID-anchored human nudges/comments for an artifact.',
      inputSchema: z.object({ modelPath: z.string(), openOnly: z.boolean().default(true) }),
    },
    async ({ modelPath, openOnly }) => {
      const { nudges } = await loadDocByFilePath(modelPath);
      const items = openOnly ? nudges.items.filter((i) => i.status === 'open') : nudges.items;
      return textResult({ artifactId: nudges.artifactId, count: items.length, items });
    }
  );

  server.registerTool(
    'haha_resolve_nudge',
    {
      description: 'Mark a nudge addressed with a verifiable patchId receipt.',
      inputSchema: z.object({
        modelPath: z.string(),
        nudgeId: z.string(),
        patchId: z.string(),
        resolvedBy: z.string().default('agent:mcp'),
        note: z.string().optional(),
      }),
    },
    async ({ modelPath, nudgeId, patchId, resolvedBy, note }) => {
      const { nudges, nudgesPath } = await loadDocByFilePath(modelPath);
      const next = resolveNudge(nudges, nudgeId, {
        patchId,
        resolvedBy,
        resolvedAt: new Date().toISOString(),
        note,
      });
      await writeCanonicalJsonFile(nudgesPath, next);
      return textResult({ ok: true, nudgeId, patchId });
    }
  );

  server.registerTool(
    'haha_diff',
    {
      description: 'Compute a semantic diff between two HAHA artifact snapshots.',
      inputSchema: z.object({ baseModelPath: z.string(), nextModelPath: z.string() }),
    },
    async ({ baseModelPath, nextModelPath }) => {
      const base = await loadDocByFilePath(baseModelPath);
      const next = await loadDocByFilePath(nextModelPath);
      return textResult(diffDocs(base.doc, next.doc));
    }
  );

  server.registerTool(
    'haha_list_cartridges',
    {
      description: 'List all registered modules and their capabilities.',
      inputSchema: z.object({}),
    },
    async () => textResult(registry.list().map((c) => ({ id: c.id, label: c.label, version: c.version, crossCutting: Boolean(c.crossCutting), hasRuntime: Boolean(c.runtime), toolCount: c.mcpTools?.length ?? 0 })))
  );

  server.registerTool(
    'haha_run',
    {
      description: 'Run a module runtime (e.g. qca-sets, oscillators, stock-flow) on a HAHA artifact.',
      inputSchema: z.object({
        modelPath: z.string(),
        moduleId: z.string().optional(),
        params: z.record(z.string(), z.number()).default({}),
      }),
    },
    async ({ modelPath, moduleId, params }) => {
      const { doc } = await loadDocByFilePath(modelPath);
      const targetId =
        moduleId ?? (doc.envelope.kind === 'table' ? 'qca-sets' : doc.envelope.kind === 'field' ? 'oscillators' : undefined);
      if (!targetId) {
        return textResult({ ok: false, error: `No default runtime for kind "${doc.envelope.kind}". Pass moduleId.` });
      }
      const runtime = registry.getRuntime(targetId);
      if (!runtime) {
        return textResult({ ok: false, error: `Runtime "${targetId}" not found.` });
      }
      return textResult({ ok: true, moduleId: targetId, result: runtime.evaluate(doc, params) });
    }
  );

  server.registerTool(
    'haha_layout',
    {
      description: 'Compute deterministic ELK layout for a graph artifact and persist its companion .layout.json.',
      inputSchema: z.object({
        modelPath: z.string(),
        direction: z.enum(['RIGHT', 'DOWN']).default('RIGHT'),
      }),
    },
    async ({ modelPath, direction }) => {
      const { doc, layout, layoutPath } = await loadDocByFilePath(modelPath);
      if (!isGraphDoc(doc)) {
        return textResult({ ok: false, error: `Layout only applies to graph docs, got "${doc.envelope.kind}".` });
      }
      const engine = new ElkLayoutAdapter();
      const nextLayout = await engine.computeLayout(doc.envelope.id, doc.payload, layout, { direction });
      await writeCanonicalJsonFile(layoutPath, nextLayout);
      return textResult({ ok: true, layoutPath, nodeCount: Object.keys(nextLayout.nodes).length, direction });
    }
  );

  server.registerTool(
    'haha_idp_scan',
    {
      description: 'Scan a local repository for IDP metadata (frameworks, scripts, deps, doc staleness, git status).',
      inputSchema: z.object({
        repoPath: z.string().default('.'),
      }),
    },
    async ({ repoPath }) => {
      const report = await scanLocalRepo(repoPath);
      return textResult(report);
    }
  );

  server.registerTool(
    'haha_export_html',
    {
      description: 'Export a lean self-contained interactive HTML snapshot with nudge composer.',
      inputSchema: z.object({ modelPath: z.string(), outHtmlPath: z.string() }),
    },
    async ({ modelPath, outHtmlPath }) => {
      const { doc, layout, nudges } = await loadDocByFilePath(modelPath);
      const html = exportStandaloneHtml(doc, layout, nudges);
      await fs.writeFile(outHtmlPath, html, 'utf8');
      return textResult({ ok: true, outHtmlPath, bytes: Buffer.byteLength(html, 'utf8') });
    }
  );

  server.registerTool(
    'haha_atlas_lookup',
    {
      description: 'Look up HAHA Reference Atlas domains, Arena #1 verification-tools, Arena #2 modeling-systems (reverse views via forDomain/forLens), Source Metaregistry (DCAT 3 / re3data / FAIRsharing), computed D2/D3 coverage-gap matrix, and terminology guardrails (D1-D5, V0-V4+, L0-L3, E0-E3, M/I, IDP).',
      inputSchema: z.object({
        mode: z.enum(['domains', 'arena', 'sources', 'coverage']).optional(),
        arena: z.enum(['verification-tools', 'modeling-systems']).optional(),
        domainId: z.string().optional(),
        workbenchId: z.string().optional(),
        query: z.string().optional(),
        pool: z.enum(['core', 'newcomers', 'archived']).optional(),
        verificationTier: z.enum(['V0', 'V1', 'V2', 'V3', 'V4', 'V4+']).optional(),
        d2Family: z.string().optional(),
        d3Paradigm: z.string().optional(),
        modelingPurpose: z.enum(['descriptive', 'analytical', 'predictive', 'prescriptive', 'executable']).optional(),
        formalismKind: z.string().optional(),
        forDomain: z.string().optional(),
        forLens: z.string().optional(),
        spdxLicense: z.string().optional(),
        maturity: z.string().optional(),
        evidenceKind: z.enum(['api_checked', 'primary_source_read', 'secondary_only', 'unverified_seed']).optional(),
        repoAdoption: z.string().optional(),
        sourceKind: z.string().optional(),
        cadence: z.string().optional(),
        communityAcceptance: z.string().optional(),
        coversD2: z.string().optional(),
        relatedTo: z.string().optional(),
        format: z.enum(['json', 'markdown', 'jsonld', 'yamlld']).default('json'),
      }),
    },
    async ({ mode, arena: arenaId, domainId, workbenchId, query, pool, verificationTier, d2Family, d3Paradigm, modelingPurpose, formalismKind, forDomain, forLens, spdxLicense, maturity, evidenceKind, repoAdoption, sourceKind, cadence, communityAcceptance, coversD2, relatedTo, format }) => {
      if (mode === 'sources' || mode === 'coverage') {
        const repoRoot = path.resolve(import.meta.dirname, '../..');
        if (format === 'jsonld') {
          const text = await fs.readFile(path.join(repoRoot, 'ontology/generated/sources.jsonld'), 'utf8');
          return { content: [{ type: 'text' as const, text }] };
        }
        if (format === 'yamlld') {
          const text = await fs.readFile(path.join(repoRoot, 'ontology/generated/sources.yamlld'), 'utf8');
          return { content: [{ type: 'text' as const, text }] };
        }
        if (format === 'markdown') {
          const text = await fs.readFile(path.join(repoRoot, 'docs/atlas/generated/sources-and-coverage.md'), 'utf8');
          return { content: [{ type: 'text' as const, text }] };
        }
        const raw = await fs.readFile(path.join(repoRoot, 'src/web/generated/sources.json'), 'utf8');
        const metaReg = JSON.parse(raw) as MetaregistryData;
        if (mode === 'coverage') {
          return textResult({ coverage: metaReg.coverage, knownUncoveredGaps: metaReg.knownUncoveredGaps, guardrails: ATLAS_TERMINOLOGY_GUARDRAILS });
        }
        const result = queryAuthoritySources(metaReg, {
          sourceKind,
          cadence,
          communityAcceptance,
          coversD2,
          relatedTo,
          query,
        });
        return textResult({
          schemaVersion: metaReg.schemaVersion,
          recordedAt: metaReg.recordedAt,
          count: result.sources.length,
          sources: result.sources,
          edges: result.edges,
          knownUncoveredGaps: metaReg.knownUncoveredGaps,
          guardrails: ATLAS_TERMINOLOGY_GUARDRAILS,
        });
      }
      if (arenaId === 'modeling-systems') {
        const repoRoot = path.resolve(import.meta.dirname, '../..');
        if (format === 'jsonld') {
          const text = await fs.readFile(path.join(repoRoot, 'ontology/generated/modeling-systems.jsonld'), 'utf8');
          return { content: [{ type: 'text' as const, text }] };
        }
        if (format === 'yamlld') {
          const text = await fs.readFile(path.join(repoRoot, 'ontology/generated/modeling-systems.yamlld'), 'utf8');
          return { content: [{ type: 'text' as const, text }] };
        }
        if (format === 'markdown') {
          const text = await fs.readFile(path.join(repoRoot, 'docs/atlas/generated/modeling-systems.md'), 'utf8');
          return { content: [{ type: 'text' as const, text }] };
        }
        const raw = await fs.readFile(path.join(repoRoot, 'src/web/generated/modelingSystems.json'), 'utf8');
        const arenaData = JSON.parse(raw) as ModelingSystemsArena;
        const result = queryModelingSystems(arenaData, {
          pool: pool as RegistryPool | undefined,
          d2Family,
          d3Paradigm,
          modelingPurpose: modelingPurpose as ModelingPurpose | undefined,
          formalismKind: formalismKind as FormalismKind | undefined,
          forDomain,
          forLens,
          spdxLicense,
          maturity,
          evidenceKind: evidenceKind as RegistryEvidenceKind | undefined,
          relatedTo,
          query,
        });
        return textResult({
          arena: arenaData.d1Id,
          schemaVersion: arenaData.schemaVersion,
          recordedAt: arenaData.recordedAt,
          count: result.tools.length,
          tools: result.tools,
          edges: result.edges,
          reverseIndex: arenaData.reverseIndex,
          guardrails: ATLAS_TERMINOLOGY_GUARDRAILS,
        });
      }
      if (arenaId === 'verification-tools' || mode === 'arena') {
        const repoRoot = path.resolve(import.meta.dirname, '../..');
        if (format === 'jsonld') {
          const text = await fs.readFile(path.join(repoRoot, 'ontology/generated/verification-tools.jsonld'), 'utf8');
          return { content: [{ type: 'text' as const, text }] };
        }
        if (format === 'yamlld') {
          const text = await fs.readFile(path.join(repoRoot, 'ontology/generated/verification-tools.yamlld'), 'utf8');
          return { content: [{ type: 'text' as const, text }] };
        }
        if (format === 'markdown') {
          const text = await fs.readFile(path.join(repoRoot, 'docs/atlas/generated/verification-tools.md'), 'utf8');
          return { content: [{ type: 'text' as const, text }] };
        }
        const raw = await fs.readFile(path.join(repoRoot, 'src/web/generated/verificationTools.json'), 'utf8');
        const arenaData = JSON.parse(raw) as VerificationToolArena;
        const result = queryVerificationTools(arenaData, {
          pool: pool as RegistryPool | undefined,
          verificationTier: verificationTier as AtlasVerificationTier | undefined,
          d2Family,
          d3Paradigm,
          spdxLicense,
          maturity,
          evidenceKind: evidenceKind as RegistryEvidenceKind | undefined,
          repoAdoption,
          relatedTo,
          query,
        });
        return textResult({
          arena: arenaData.d1Id,
          schemaVersion: arenaData.schemaVersion,
          recordedAt: arenaData.recordedAt,
          count: result.tools.length,
          tools: result.tools,
          edges: result.edges,
          guardrails: ATLAS_TERMINOLOGY_GUARDRAILS,
        });
      }
      if (query) {
        const q = query.trim().toLowerCase();
        const hits = searchAtlasIndex().filter((h) => {
          if (domainId && h.domainId !== domainId) return false;
          const hay = `${h.label} ${h.subtitle} ${h.keywords} ${h.domainLabel}`.toLowerCase();
          return hay.includes(q);
        });
        return textResult({ query, count: hits.length, hits: hits.slice(0, 40), guardrails: ATLAS_TERMINOLOGY_GUARDRAILS });
      }
      if (domainId) {
        const domain = getAtlasDomainById(domainId);
        if (!domain) {
          return textResult({ ok: false, error: `Unknown domainId "${domainId}"`, validIds: getAllAtlasDomains().map((d) => d.id) });
        }
        if (format === 'markdown') {
          return { content: [{ type: 'text' as const, text: renderAtlasDomainMarkdown(domain, workbenchId) }] };
        }
        return textResult({
          id: domain.id,
          label: domain.label,
          ontologyKind: domain.ontologyKind,
          rationaleStatus: domain.rationaleStatus ?? 'unverified_seed',
          entries: filterAtlasEntries(domain, { workbenchId }).map((e) => ({
            ...e,
            rationaleStatus: getAtlasEntryRationaleStatus(e),
          })),
          strengthLadders: workbenchId
            ? domain.strengthLadders.filter((l) => l.workbenches.includes(workbenchId as never))
            : domain.strengthLadders,
          commonFormats: domain.commonFormats,
          precautions: domain.precautions,
          guardrails: ATLAS_TERMINOLOGY_GUARDRAILS,
        });
      }
      const byKind = getAtlasDomainsByKind();
      return textResult({
        guardrails: ATLAS_TERMINOLOGY_GUARDRAILS,
        byOntologyKind: Object.fromEntries(
          Object.entries(byKind).map(([k, list]) => [
            k,
            list.map((d) => ({ id: d.id, label: d.label, rationaleStatus: d.rationaleStatus ?? 'unverified_seed', entries: d.entries.length, ladders: d.strengthLadders.length })),
          ])
        ),
      });
    }
  );

  server.registerTool(
    'haha_epistemic_check',
    {
      description:
        'Read-only Layer 4 epistemic grounding tool: returns field-level claim provenance, open/resolved Belnap conflicts, Toulmin-lite trade-off cards, reasoning traces, and the 4-Function completeness scorecard before stating recommendations.',
      inputSchema: z.object({
        subjectId: z.string().optional().describe('Filter by tool:* or source ID'),
        conflictStatus: z
          .enum(['open', 'resolved_keep_local', 'resolved_take_upstream', 'resolved_split_entry', 'resolved_deferred'])
          .optional(),
        tradeoffId: z.string().optional().describe('Fetch a specific tradeoff:* comparison card'),
        format: z.enum(['json', 'jsonld', 'yamlld', 'markdown']).default('json'),
      }),
    },
    async ({ subjectId, conflictStatus, tradeoffId, format }) => {
      const repoRoot = path.resolve(import.meta.dirname, '../..');
      if (format === 'jsonld') {
        const text = await fs.readFile(path.join(repoRoot, 'ontology/generated/sensemaking.jsonld'), 'utf8');
        return { content: [{ type: 'text' as const, text }] };
      }
      if (format === 'yamlld') {
        const text = await fs.readFile(path.join(repoRoot, 'ontology/generated/sensemaking.yamlld'), 'utf8');
        return { content: [{ type: 'text' as const, text }] };
      }
      if (format === 'markdown') {
        const text = await fs.readFile(path.join(repoRoot, 'docs/atlas/generated/sensemaking.md'), 'utf8');
        return { content: [{ type: 'text' as const, text }] };
      }
      const raw = await fs.readFile(path.join(repoRoot, 'src/web/generated/sensemaking.json'), 'utf8');
      const senseData = JSON.parse(raw) as SensemakingData;
      const result = querySensemaking(senseData, {
        subjectId,
        conflictStatus: conflictStatus as ConflictStatus | undefined,
        tradeoffId,
      });
      return textResult({
        schemaVersion: senseData.schemaVersion,
        recordedAt: senseData.recordedAt,
        ...result,
        guardrails: ATLAS_TERMINOLOGY_GUARDRAILS,
      });
    }
  );

  server.registerTool(
    'haha_list_extensions',
    {
      description: 'List built-in default/optional workbench extensions and external extensions from haha.extensions.json.',
      inputSchema: z.object({ configPath: z.string().default('haha.extensions.json') }),
    },
    async ({ configPath }) => {
      const resolved = path.resolve(configPath);
      const cfg = await readExtConfig(resolved);
      const enabled = new Set(cfg.enabledIds);
      return textResult({
        configPath: resolved,
        enabledIds: cfg.enabledIds,
        extensions: [
          ...BUILTIN_EXTENSION_MANIFESTS.map((m) => ({ source: 'builtin', enabled: enabled.has(m.id), manifest: m })),
          ...cfg.extensions.map((m) => ({ source: 'external', enabled: enabled.has(m.id), manifest: m })),
        ],
      });
    }
  );

  server.registerTool(
    'haha_validate_extension',
    {
      description: 'Validate a HahaExtensionManifest JSON object (supports builtin, npm, github, local-path, remote-http, cli-stdio, data-pack).',
      inputSchema: z.object({ manifest: z.record(z.string(), z.unknown()) }),
    },
    async ({ manifest }) => textResult(validateExtensionManifest(manifest))
  );

  server.registerTool(
    'haha_add_extension',
    {
      description: 'Validate and register an external extension manifest into haha.extensions.json.',
      inputSchema: z.object({
        manifest: z.record(z.string(), z.unknown()),
        configPath: z.string().default('haha.extensions.json'),
        enable: z.boolean().default(false),
        replace: z.boolean().default(false),
      }),
    },
    async ({ manifest, configPath, enable, replace }) => {
      const check = validateExtensionManifest(manifest);
      if (!check.ok) return textResult(check);
      const resolved = path.resolve(configPath);
      const cfg = await readExtConfig(resolved);
      if (cfg.extensions.some((e) => e.id === check.manifest.id) && !replace) {
        return textResult({ ok: false, error: `Extension "${check.manifest.id}" already exists. Set replace=true to overwrite.` });
      }
      const nextExtensions: HahaExtensionManifest[] = [
        ...cfg.extensions.filter((e) => e.id !== check.manifest.id),
        check.manifest,
      ];
      const nextEnabled = enable ? [...new Set([...cfg.enabledIds, check.manifest.id])] : cfg.enabledIds;
      await writeCanonicalJsonFile(resolved, { enabledIds: nextEnabled, extensions: nextExtensions });
      return textResult({ ok: true, configPath: resolved, id: check.manifest.id, enabled: nextEnabled.includes(check.manifest.id) });
    }
  );

  server.registerTool(
    'haha_remove_extension',
    {
      description: 'Remove an external extension manifest from haha.extensions.json by ID.',
      inputSchema: z.object({
        id: z.string(),
        configPath: z.string().default('haha.extensions.json'),
      }),
    },
    async ({ id, configPath }) => {
      const resolved = path.resolve(configPath);
      const cfg = await readExtConfig(resolved);
      const nextExtensions = cfg.extensions.filter((e) => e.id !== id);
      const nextEnabled = cfg.enabledIds.filter((x) => x !== id);
      const removed = nextExtensions.length !== cfg.extensions.length;
      await writeCanonicalJsonFile(resolved, { enabledIds: nextEnabled, extensions: nextExtensions });
      return textResult({ ok: removed, configPath: resolved, id });
    }
  );

  // Auto-mount namespaced cartridge tools
  for (const tool of registry.getMcpTools(enabledCartridges)) {
    server.registerTool(
      tool.name,
      {
        description: `${tool.description} Args: ${tool.inputDescription}`,
        inputSchema: z.object({
          modelPath: z.string(),
          args: z.record(z.string(), z.unknown()).default({}),
        }),
      },
      async ({ modelPath, args }) => {
        const { doc } = await loadDocByFilePath(modelPath);
        const out = await tool.execute(doc, args);
        if (out.doc) {
          await writeCanonicalJsonFile(modelPath, out.doc);
        }
        return textResult(out.result);
      }
    );
  }

  return server;
}

if (process.argv[1]) {
  const path = await import('node:path');
  const { pathToFileURL } = await import('node:url');
  if (import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    const server = createHahaMcpServer();
    const transport = new StdioServerTransport();
    void server.connect(transport);
  }
}
