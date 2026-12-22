#!/usr/bin/env node
import fs from 'node:fs/promises';
import { McpServer } from '@modelcontextprotocol/server';
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { createDefaultCodecs, detectCodec } from '../adapters/codecs/index.js';
import { PureSchemaAdapter } from '../adapters/schema/PureSchemaAdapter.js';
import { loadDocByFilePath, writeCanonicalJsonFile } from '../adapters/storage/FsGitStorageAdapter.js';
import { createDefaultRegistry } from '../cartridges/runtime.js';
import {
  ATLAS_TERMINOLOGY_GUARDRAILS,
  filterAtlasEntries,
  getAllAtlasDomains,
  getAtlasDomainById,
  getAtlasDomainsByKind,
  getAtlasEntryRationaleStatus,
  renderAtlasDomainMarkdown,
  searchAtlasIndex,
} from '../core/atlas.js';
import { diffDocs } from '../core/diff.js';
import { resolveNudge } from '../core/nudges.js';
import { applyPatchBatch, type PatchOp } from '../core/patch.js';
import { exportStandaloneHtml } from '../export/htmlExport.js';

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
      description: 'Look up HAHA Reference Atlas domains, disjoint ontology kinds, strength ladders (e.g. analogy -> functor -> isomorphism), formats, precautions, unverified_seed flags, and terminology guardrails (D1-D5 vs V0-V4+ vs L0-L3 vs M/I, IDP = Platform).',
      inputSchema: z.object({
        domainId: z.string().optional(),
        workbenchId: z.string().optional(),
        query: z.string().optional(),
        format: z.enum(['json', 'markdown']).default('json'),
      }),
    },
    async ({ domainId, workbenchId, query, format }) => {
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
