#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { createDefaultCodecs, detectCodec } from '../adapters/codecs/index.js';
import { ElkLayoutAdapter } from '../adapters/layout/ElkLayoutAdapter.js';
import { PureSchemaAdapter } from '../adapters/schema/PureSchemaAdapter.js';
import { loadDocByFilePath, writeCanonicalJsonFile } from '../adapters/storage/FsGitStorageAdapter.js';
import { createDefaultRegistry } from '../cartridges/runtime.js';
import {
  CYCLE_ROLE_DEFS,
  CYCLE_ROLE_ORDER,
  ROLE_TOOL_REGISTRY,
  advanceRequirementOps,
  buildRoleAgentPrompt,
  countRequirementsByRole,
  createRequirementOps,
  evaluateRoleGate,
  listRequirements,
  listRequirementsForRole,
  listToolsForRole,
  readRequirement,
  reworkRequirementOps,
  startNextRoundOps,
  summarizeRoleTools,
  type CycleRoleId,
  type ToolIntegrationMode,
} from '../cartridges/placid-sdlc/index.js';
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
import { diffDocs } from '../core/diff.js';
import { createEmptyLayout } from '../core/envelope.js';
import {
  BUILTIN_EXTENSION_MANIFESTS,
  DEFAULT_ENABLED_EXTENSION_IDS,
  parseExtensionsConfig,
  type ParsedExtensionsConfig,
} from '../adapters/extensions/index.js';
import { createExtensionHost, validateExtensionManifest, type HahaExtensionManifest } from '../core/extensions.js';
import { createEmptyNudges, resolveNudge } from '../core/nudges.js';
import { applyPatchBatch, type PatchOp } from '../core/patch.js';
import { isGraphDoc, type AnyHahaDoc } from '../core/payloads.js';
import { canonicalStringify } from '../core/serialize.js';
import { exportStandaloneHtml } from '../export/htmlExport.js';

function getFlag(args: string[], name: string): string | undefined {
  const idx = args.indexOf(name);
  if (idx === -1) return undefined;
  return args[idx + 1];
}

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

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
}

export async function runCli(argv: string[]): Promise<number> {
  const [cmd, ...rest] = argv;
  if (!cmd || cmd === '--help' || cmd === '-h') {
    console.log(`haha — HAHA Workbench CLI (v0.1.0)
Commands:
  init <dir> [--id <id>] [--kind graph|table|field]
  import <file> [--from <codec>] [--out <out.model.json>]
  validate <model.json>
  run <model.json> [--cartridge qca-sets|oscillators] [--steps N] [--K N] [--threshold N]
  patch <model.json> --ops <ops.json|-> [--author <name>] [--note <text>]
  layout <model.json> [--direction RIGHT|DOWN]
  diff <base.model.json> <next.model.json>
  nudges <model.json>
  resolve-nudge <model.json> --id <nudgeId> --patch <patchId> [--by <author>] [--note <text>]
  export <model.json> --format html|json-canvas|mermaid|table-json [--out <path>]
  extensions list|validate|add|remove|check-doc [...] [--config haha.extensions.json]
  role queue|gate|create|advance|rework|next-round|handoff|tools [...]
  atlas [domainId] [--workbench <id>] [--query <text>] [--guardrails] [--md]`);
    return 0;
  }

  const registry = createDefaultRegistry();
  const codecs = createDefaultCodecs();
  const validator = new PureSchemaAdapter();

  if (cmd === 'init') {
    const dir = rest[0] ?? '.';
    const id = getFlag(rest, '--id') ?? path.basename(path.resolve(dir)).toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    const kind = (getFlag(rest, '--kind') ?? 'graph') as 'graph' | 'table' | 'field';
    const now = new Date().toISOString();
    const doc: AnyHahaDoc =
      kind === 'table'
        ? {
            envelope: { schemaVersion: '0.1', id, title: id, kind: 'table', cartridges: ['generic'], time: { recordedAt: now }, evidence: [], meta: {} },
            payload: { kind: 'table', columns: [{ key: 'name', label: 'Name', type: 'string', role: 'id' }], rows: [] },
          }
        : kind === 'field'
          ? {
              envelope: { schemaVersion: '0.1', id, title: id, kind: 'field', cartridges: ['generic', 'oscillators'], time: { recordedAt: now }, evidence: [], meta: {} },
              payload: { kind: 'field', model: 'kuramoto', params: { K: 1.8 }, t: 0, entities: [] },
            }
          : {
              envelope: { schemaVersion: '0.1', id, title: id, kind: 'graph', cartridges: ['generic'], time: { recordedAt: now }, evidence: [], meta: {} },
              payload: { kind: 'graph', nodes: [{ id: 'n1', kind: 'generic:node', label: 'Start' }], edges: [] },
            };
    await writeCanonicalJsonFile(path.join(dir, `${id}.model.json`), doc);
    await writeCanonicalJsonFile(path.join(dir, `${id}.layout.json`), createEmptyLayout(id, now));
    await writeCanonicalJsonFile(path.join(dir, `${id}.nudges.json`), createEmptyNudges(id));
    console.log(`Initialized ${id} (${kind}) in ${path.resolve(dir)}`);
    return 0;
  }

  if (cmd === 'import') {
    const file = rest[0];
    if (!file) throw new Error('Usage: haha import <file> [--from <codec>] [--out <out.model.json>]');
    const raw = await fs.readFile(file, 'utf8');
    const fromId = getFlag(rest, '--from');
    const codec = fromId
      ? codecs.find((c) => c.id === fromId)
      : detectCodec(raw, codecs, { originPath: file });
    if (!codec) throw new Error(`No matching codec found for ${file}`);
    const baseName = path.basename(file).replace(/\.[^.]+$/, '');
    const doc = codec.decode(raw, { originPath: file, id: baseName.replace(/[^a-zA-Z0-9._-]/g, '-'), title: baseName });
    const outPath = getFlag(rest, '--out');
    if (outPath) {
      await writeCanonicalJsonFile(outPath, doc);
      console.log(`Imported via ${codec.id} → ${path.resolve(outPath)} (${doc.envelope.kind})`);
    } else {
      console.log(canonicalStringify(doc, 2));
    }
    return 0;
  }

  if (cmd === 'validate') {
    const file = rest[0];
    if (!file) throw new Error('Usage: haha validate <model.json>');
    const { doc } = await loadDocByFilePath(file);
    const structural = await validator.validate(doc);
    if (!structural.ok) {
      console.error(JSON.stringify({ ok: false, issues: structural.issues }, null, 2));
      return 1;
    }
    const diagnostics = registry.validateDoc(doc);
    const errors = diagnostics.filter((d) => d.severity === 'error');
    console.log(JSON.stringify({ ok: errors.length === 0, artifactId: doc.envelope.id, kind: doc.envelope.kind, diagnostics }, null, 2));
    return errors.length > 0 ? 1 : 0;
  }

  if (cmd === 'run') {
    const file = rest[0];
    if (!file) throw new Error('Usage: haha run <model.json> [--module <id>]');
    const { doc } = await loadDocByFilePath(file);
    const targetId = getFlag(rest, '--module') ?? getFlag(rest, '--cartridge') ?? (doc.envelope.kind === 'table' ? 'qca-sets' : doc.envelope.kind === 'field' ? 'oscillators' : undefined);
    if (!targetId) throw new Error(`No default runtime for kind "${doc.envelope.kind}". Pass --module.`);
    const runtime = registry.getRuntime(targetId);
    if (!runtime) throw new Error(`Runtime "${targetId}" not found.`);
    const params: Record<string, number> = {};
    for (const k of ['threshold', 'steps', 'dt', 'K']) {
      const v = getFlag(rest, `--${k}`);
      if (v !== undefined) params[k] = Number(v);
    }
    console.log(JSON.stringify(runtime.evaluate(doc, params), null, 2));
    return 0;
  }

  if (cmd === 'patch') {
    const file = rest[0];
    const opsArg = getFlag(rest, '--ops');
    if (!file || !opsArg) throw new Error('Usage: haha patch <model.json> --ops <ops.json|->');
    const { doc } = await loadDocByFilePath(file);
    const rawOps = opsArg === '-' ? await readStdin() : await fs.readFile(opsArg, 'utf8');
    const ops = JSON.parse(rawOps) as PatchOp[];
    const result = applyPatchBatch(doc, ops, {
      author: getFlag(rest, '--author') ?? 'agent:cli',
      note: getFlag(rest, '--note'),
    });
    await writeCanonicalJsonFile(file, result.nextDoc);
    console.log(JSON.stringify({ receipt: result.receipt, inverseOps: result.inverseOps }, null, 2));
    return 0;
  }

  if (cmd === 'layout') {
    const file = rest[0];
    if (!file) throw new Error('Usage: haha layout <model.json>');
    const { doc, layout, layoutPath } = await loadDocByFilePath(file);
    if (!isGraphDoc(doc)) throw new Error(`Layout only applies to graph docs, got "${doc.envelope.kind}"`);
    const engine = new ElkLayoutAdapter();
    const direction = getFlag(rest, '--direction') === 'DOWN' ? 'DOWN' : 'RIGHT';
    const nextLayout = await engine.computeLayout(doc.envelope.id, doc.payload, layout, { direction });
    await writeCanonicalJsonFile(layoutPath, nextLayout);
    console.log(`Laid out ${Object.keys(nextLayout.nodes).length} node(s) → ${layoutPath}`);
    return 0;
  }

  if (cmd === 'diff') {
    const [baseFile, nextFile] = rest;
    if (!baseFile || !nextFile) throw new Error('Usage: haha diff <base.model.json> <next.model.json>');
    const base = await loadDocByFilePath(baseFile);
    const next = await loadDocByFilePath(nextFile);
    console.log(JSON.stringify(diffDocs(base.doc, next.doc), null, 2));
    return 0;
  }

  if (cmd === 'nudges') {
    const file = rest[0];
    if (!file) throw new Error('Usage: haha nudges <model.json>');
    const { nudges } = await loadDocByFilePath(file);
    console.log(JSON.stringify(nudges, null, 2));
    return 0;
  }

  if (cmd === 'resolve-nudge') {
    const file = rest[0];
    const nudgeId = getFlag(rest, '--id');
    const patchId = getFlag(rest, '--patch');
    if (!file || !nudgeId || !patchId) throw new Error('Usage: haha resolve-nudge <model.json> --id <nudgeId> --patch <patchId>');
    const { nudges, nudgesPath } = await loadDocByFilePath(file);
    const next = resolveNudge(nudges, nudgeId, {
      patchId,
      resolvedBy: getFlag(rest, '--by') ?? 'agent:cli',
      resolvedAt: new Date().toISOString(),
      note: getFlag(rest, '--note'),
    });
    await writeCanonicalJsonFile(nudgesPath, next);
    console.log(`Resolved ${nudgeId} with receipt ${patchId}`);
    return 0;
  }

  if (cmd === 'export') {
    const file = rest[0];
    const format = getFlag(rest, '--format');
    if (!file || !format) throw new Error('Usage: haha export <model.json> --format html|json-canvas|mermaid|table-json [--skin <skin.json>] [--locale <code>] [--terms <json>] [--out <path>]');
    const { doc, layout, nudges } = await loadDocByFilePath(file);
    let output: string;
    if (format === 'html') {
      const skinPath = getFlag(rest, '--skin');
      const locale = getFlag(rest, '--locale');
      const termsPath = getFlag(rest, '--terms');
      let skin: import('../core/visualSkin.js').VisualSkin | undefined;
      let knownTermIds: string[] | undefined;
      if (skinPath) {
        skin = JSON.parse(await fs.readFile(path.resolve(skinPath), 'utf8')) as import('../core/visualSkin.js').VisualSkin;
      }
      if (termsPath) {
        const parsed = JSON.parse(await fs.readFile(path.resolve(termsPath), 'utf8')) as unknown;
        if (Array.isArray(parsed)) {
          knownTermIds = parsed.filter((x): x is string => typeof x === 'string');
        } else if (parsed && typeof parsed === 'object' && 'tools' in parsed && (parsed as { tools?: unknown }).tools && typeof (parsed as { tools: unknown }).tools === 'object') {
          knownTermIds = Object.keys((parsed as { tools: Record<string, unknown> }).tools);
        }
      }
      output = exportStandaloneHtml(doc, layout, nudges, { skin, locale, knownTermIds });
    } else {
      const codec = codecs.find((c) => c.id === format);
      if (!codec?.encode) throw new Error(`Format "${format}" does not support encoding.`);
      output = codec.encode(doc);
    }
    const outPath = getFlag(rest, '--out');
    if (outPath) {
      await fs.mkdir(path.dirname(path.resolve(outPath)), { recursive: true });
      await fs.writeFile(outPath, output, 'utf8');
      console.log(`Exported (${format}, ${Buffer.byteLength(output, 'utf8')} bytes) → ${path.resolve(outPath)}`);
    } else {
      process.stdout.write(output);
    }
    return 0;
  }

  if (cmd === 'atlas') {
    const showGuardrails = rest.includes('--guardrails');
    const asMd = rest.includes('--md');
    const arenaId = getFlag(rest, '--arena');
    const format = getFlag(rest, '--format') ?? (asMd ? 'md' : 'json');
    const workbenchId = getFlag(rest, '--workbench');
    const query = getFlag(rest, '--query');
    const pool = getFlag(rest, '--pool') as RegistryPool | undefined;
    const verificationTier = getFlag(rest, '--tier') as AtlasVerificationTier | undefined;
    const d2Family = getFlag(rest, '--d2');
    const d3Paradigm = getFlag(rest, '--d3');
    const spdxLicense = getFlag(rest, '--license');
    const maturity = getFlag(rest, '--maturity');
    const evidenceKind = getFlag(rest, '--evidence') as RegistryEvidenceKind | undefined;
    const repoAdoption = getFlag(rest, '--adoption');
    const relatedTo = getFlag(rest, '--related-to');
    const modelingPurpose = getFlag(rest, '--purpose') as ModelingPurpose | undefined;
    const formalismKind = getFlag(rest, '--formalism') as FormalismKind | undefined;
    const forDomain = getFlag(rest, '--for-domain');
    const forLens = getFlag(rest, '--for-lens');

    if (showGuardrails) {
      console.log(JSON.stringify({ guardrails: ATLAS_TERMINOLOGY_GUARDRAILS }, null, 2));
      return 0;
    }

    const showConflicts = rest.includes('--conflicts');
    const compareId = getFlag(rest, '--compare');
    const showFourFunctions = rest.includes('--four-functions');
    const showSense = rest.includes('--sense');
    if (showConflicts || compareId || showFourFunctions || showSense) {
      const repoRoot = path.resolve(import.meta.dirname, '../..');
      if (format === 'jsonld') {
        process.stdout.write(await fs.readFile(path.join(repoRoot, 'ontology/generated/sensemaking.jsonld'), 'utf8'));
        return 0;
      }
      if (format === 'yamlld') {
        process.stdout.write(await fs.readFile(path.join(repoRoot, 'ontology/generated/sensemaking.yamlld'), 'utf8'));
        return 0;
      }
      if (format === 'md' || format === 'markdown') {
        process.stdout.write(await fs.readFile(path.join(repoRoot, 'docs/atlas/generated/sensemaking.md'), 'utf8'));
        return 0;
      }
      const raw = await fs.readFile(path.join(repoRoot, 'src/web/generated/sensemaking.json'), 'utf8');
      const senseData = JSON.parse(raw) as SensemakingData;
      if (showFourFunctions) {
        console.log(JSON.stringify({ fourFunctions: senseData.fourFunctions, guardrails: ATLAS_TERMINOLOGY_GUARDRAILS }, null, 2));
        return 0;
      }
      const statusFlag = getFlag(rest, '--status') as ConflictStatus | undefined;
      const subjectFlag = getFlag(rest, '--subject');
      const result = querySensemaking(senseData, {
        subjectId: subjectFlag,
        conflictStatus: showConflicts ? statusFlag : undefined,
        tradeoffId: compareId,
      });
      if (compareId) {
        if (result.tradeoffs.length === 0) {
          throw new Error(`Tradeoff card "${compareId}" not found. Valid IDs: ${Object.keys(senseData.tradeoffs).join(', ')}`);
        }
        console.log(JSON.stringify({ tradeoff: result.tradeoffs[0], guardrails: ATLAS_TERMINOLOGY_GUARDRAILS }, null, 2));
        return 0;
      }
      if (showConflicts) {
        console.log(JSON.stringify({ count: result.conflicts.length, conflicts: result.conflicts, guardrails: ATLAS_TERMINOLOGY_GUARDRAILS }, null, 2));
        return 0;
      }
      console.log(JSON.stringify({ ...result, guardrails: ATLAS_TERMINOLOGY_GUARDRAILS }, null, 2));
      return 0;
    }

    const showSources = rest.includes('--sources');
    const showCoverage = rest.includes('--coverage');
    if (showSources || showCoverage) {
      const repoRoot = path.resolve(import.meta.dirname, '../..');
      if (format === 'jsonld') {
        process.stdout.write(await fs.readFile(path.join(repoRoot, 'ontology/generated/sources.jsonld'), 'utf8'));
        return 0;
      }
      if (format === 'yamlld') {
        process.stdout.write(await fs.readFile(path.join(repoRoot, 'ontology/generated/sources.yamlld'), 'utf8'));
        return 0;
      }
      if (format === 'md' || format === 'markdown') {
        process.stdout.write(await fs.readFile(path.join(repoRoot, 'docs/atlas/generated/sources-and-coverage.md'), 'utf8'));
        return 0;
      }
      const raw = await fs.readFile(path.join(repoRoot, 'src/web/generated/sources.json'), 'utf8');
      const metaReg = JSON.parse(raw) as MetaregistryData;
      if (showCoverage) {
        console.log(JSON.stringify({ coverage: metaReg.coverage, knownUncoveredGaps: metaReg.knownUncoveredGaps, guardrails: ATLAS_TERMINOLOGY_GUARDRAILS }, null, 2));
        return 0;
      }
      const result = queryAuthoritySources(metaReg, {
        sourceKind: getFlag(rest, '--kind'),
        authorityLevel: getFlag(rest, '--authority'),
        governance: getFlag(rest, '--governance'),
        communityAcceptance: getFlag(rest, '--acceptance'),
        accessModel: getFlag(rest, '--access'),
        cadence: getFlag(rest, '--cadence'),
        coversD2: getFlag(rest, '--covers-d2'),
        status: getFlag(rest, '--status'),
        relatedTo,
        query,
      });
      console.log(
        JSON.stringify(
          {
            schemaVersion: metaReg.schemaVersion,
            recordedAt: metaReg.recordedAt,
            count: result.sources.length,
            sources: result.sources,
            edges: result.edges,
            knownUncoveredGaps: metaReg.knownUncoveredGaps,
            guardrails: ATLAS_TERMINOLOGY_GUARDRAILS,
          },
          null,
          2
        )
      );
      return 0;
    }

    if (arenaId === 'verification-tools') {
      const repoRoot = path.resolve(import.meta.dirname, '../..');
      if (format === 'jsonld') {
        process.stdout.write(await fs.readFile(path.join(repoRoot, 'ontology/generated/verification-tools.jsonld'), 'utf8'));
        return 0;
      }
      if (format === 'yamlld') {
        process.stdout.write(await fs.readFile(path.join(repoRoot, 'ontology/generated/verification-tools.yamlld'), 'utf8'));
        return 0;
      }
      if (format === 'md' || format === 'markdown') {
        process.stdout.write(await fs.readFile(path.join(repoRoot, 'docs/atlas/generated/verification-tools.md'), 'utf8'));
        return 0;
      }
      const raw = await fs.readFile(path.join(repoRoot, 'src/web/generated/verificationTools.json'), 'utf8');
      const arena = JSON.parse(raw) as VerificationToolArena;
      const result = queryVerificationTools(arena, {
        pool,
        d2Family,
        d3Paradigm,
        verificationTier,
        maturity,
        evidenceKind,
        spdxLicense,
        repoAdoption,
        relatedTo,
        query,
      });
      console.log(
        JSON.stringify(
          {
            arena: arena.d1Id,
            schemaVersion: arena.schemaVersion,
            recordedAt: arena.recordedAt,
            filters: { pool, d2Family, d3Paradigm, verificationTier, maturity, evidenceKind, spdxLicense, repoAdoption, relatedTo, query },
            count: result.tools.length,
            tools: result.tools,
            edges: result.edges,
            guardrails: ATLAS_TERMINOLOGY_GUARDRAILS,
          },
          null,
          2
        )
      );
      return 0;
    }

    if (arenaId === 'modeling-systems') {
      const repoRoot = path.resolve(import.meta.dirname, '../..');
      if (format === 'jsonld') {
        process.stdout.write(await fs.readFile(path.join(repoRoot, 'ontology/generated/modeling-systems.jsonld'), 'utf8'));
        return 0;
      }
      if (format === 'yamlld') {
        process.stdout.write(await fs.readFile(path.join(repoRoot, 'ontology/generated/modeling-systems.yamlld'), 'utf8'));
        return 0;
      }
      if (format === 'md' || format === 'markdown') {
        process.stdout.write(await fs.readFile(path.join(repoRoot, 'docs/atlas/generated/modeling-systems.md'), 'utf8'));
        return 0;
      }
      const raw = await fs.readFile(path.join(repoRoot, 'src/web/generated/modelingSystems.json'), 'utf8');
      const arena = JSON.parse(raw) as ModelingSystemsArena;
      const result = queryModelingSystems(arena, {
        pool,
        d2Family,
        d3Paradigm,
        modelingPurpose,
        formalismKind,
        forDomain,
        forLens,
        maturity,
        evidenceKind,
        spdxLicense,
        relatedTo,
        query,
      });
      console.log(
        JSON.stringify(
          {
            arena: arena.d1Id,
            schemaVersion: arena.schemaVersion,
            recordedAt: arena.recordedAt,
            filters: { pool, d2Family, d3Paradigm, modelingPurpose, formalismKind, forDomain, forLens, maturity, evidenceKind, spdxLicense, relatedTo, query },
            count: result.tools.length,
            tools: result.tools,
            edges: result.edges,
            reverseIndex: arena.reverseIndex,
            guardrails: ATLAS_TERMINOLOGY_GUARDRAILS,
          },
          null,
          2
        )
      );
      return 0;
    }

    if (arenaId) {
      throw new Error(`Unknown arena "${arenaId}". Valid arenas: verification-tools, modeling-systems`);
    }

    const flagValues = new Set(
      [arenaId, format, workbenchId, query, pool, verificationTier, d2Family, d3Paradigm, spdxLicense, maturity, evidenceKind, repoAdoption, relatedTo, modelingPurpose, formalismKind, forDomain, forLens].filter(Boolean)
    );
    const domainId = rest.find((a) => !a.startsWith('--') && !flagValues.has(a));

    if (query) {
      const q = query.trim().toLowerCase();
      const hits = searchAtlasIndex().filter((h) => {
        if (domainId && h.domainId !== domainId) return false;
        const hay = `${h.label} ${h.subtitle} ${h.keywords} ${h.domainLabel}`.toLowerCase();
        return hay.includes(q);
      });
      console.log(JSON.stringify({ query, count: hits.length, hits: hits.slice(0, 40), guardrails: ATLAS_TERMINOLOGY_GUARDRAILS }, null, 2));
      return 0;
    }

    if (domainId) {
      const domain = getAtlasDomainById(domainId);
      if (!domain) {
        const valid = getAllAtlasDomains().map((d) => d.id).join(', ');
        throw new Error(`Atlas domain "${domainId}" not found. Valid IDs: ${valid}`);
      }
      if (asMd) {
        console.log(renderAtlasDomainMarkdown(domain, workbenchId));
      } else {
        const entries = filterAtlasEntries(domain, { workbenchId }).map((e) => ({
          ...e,
          rationaleStatus: getAtlasEntryRationaleStatus(e),
        }));
        console.log(JSON.stringify({
          id: domain.id,
          label: domain.label,
          ontologyKind: domain.ontologyKind,
          rationaleStatus: domain.rationaleStatus ?? 'unverified_seed',
          workbenches: domain.workbenches,
          entries,
          strengthLadders: workbenchId
            ? domain.strengthLadders.filter((l) => l.workbenches.includes(workbenchId as never))
            : domain.strengthLadders,
          commonFormats: domain.commonFormats,
          precautions: domain.precautions,
          guardrails: ATLAS_TERMINOLOGY_GUARDRAILS,
        }, null, 2));
      }
      return 0;
    }

    const byKind = getAtlasDomainsByKind();
    console.log(JSON.stringify({
      guardrails: ATLAS_TERMINOLOGY_GUARDRAILS,
      byOntologyKind: Object.fromEntries(
        Object.entries(byKind).map(([kind, list]) => [
          kind,
          list.map((d) => ({ id: d.id, label: d.label, rationaleStatus: d.rationaleStatus ?? 'unverified_seed', entries: d.entries.length, ladders: d.strengthLadders.length })),
        ])
      ),
    }, null, 2));
    return 0;
  }

  if (cmd === 'extensions') {
    const [sub, ...subArgs] = rest;
    const configPath = path.resolve(getFlag(subArgs, '--config') ?? 'haha.extensions.json');

    if (!sub || sub === 'list') {
      const cfg = await readExtConfig(configPath);
      const enabled = new Set(cfg.enabledIds);
      const merged = [
        ...BUILTIN_EXTENSION_MANIFESTS.map((m) => ({ source: 'builtin', enabled: enabled.has(m.id), manifest: m })),
        ...cfg.extensions.map((m) => ({ source: 'external', enabled: enabled.has(m.id), manifest: m })),
      ];
      console.log(JSON.stringify({ configPath, enabledIds: cfg.enabledIds, extensions: merged }, null, 2));
      return 0;
    }

    if (sub === 'validate') {
      const target = subArgs[0];
      if (!target) throw new Error('Usage: haha extensions validate <manifest.json|config.json>');
      const raw = await fs.readFile(path.resolve(target), 'utf8');
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (Array.isArray(parsed.extensions) || Array.isArray(parsed.enabledIds)) {
        const res = parseExtensionsConfig(raw);
        console.log(JSON.stringify(res, null, 2));
        return res.ok ? 0 : 1;
      }
      const res = validateExtensionManifest(parsed);
      console.log(JSON.stringify(res, null, 2));
      return res.ok ? 0 : 1;
    }

    if (sub === 'add') {
      const manifestPath = subArgs[0];
      if (!manifestPath) throw new Error('Usage: haha extensions add <manifest.json> [--config <path>] [--enable] [--replace]');
      const raw = JSON.parse(await fs.readFile(path.resolve(manifestPath), 'utf8')) as unknown;
      const check = validateExtensionManifest(raw);
      if (!check.ok) {
        console.error(JSON.stringify(check, null, 2));
        return 1;
      }
      const cfg = await readExtConfig(configPath);
      const replace = subArgs.includes('--replace');
      const exists = cfg.extensions.some((e) => e.id === check.manifest.id);
      if (exists && !replace) {
        console.error(JSON.stringify({ ok: false, error: `Extension "${check.manifest.id}" already exists in ${configPath}. Pass --replace to overwrite.` }, null, 2));
        return 1;
      }
      const nextExtensions: HahaExtensionManifest[] = [
        ...cfg.extensions.filter((e) => e.id !== check.manifest.id),
        check.manifest,
      ];
      const nextEnabled = subArgs.includes('--enable')
        ? [...new Set([...cfg.enabledIds, check.manifest.id])]
        : cfg.enabledIds;
      await writeCanonicalJsonFile(configPath, { enabledIds: nextEnabled, extensions: nextExtensions });
      console.log(JSON.stringify({ ok: true, configPath, id: check.manifest.id, enabled: nextEnabled.includes(check.manifest.id) }, null, 2));
      return 0;
    }

    if (sub === 'remove') {
      const id = subArgs[0];
      if (!id) throw new Error('Usage: haha extensions remove <id> [--config <path>]');
      const cfg = await readExtConfig(configPath);
      const nextExtensions = cfg.extensions.filter((e) => e.id !== id);
      const nextEnabled = cfg.enabledIds.filter((x) => x !== id);
      const removed = nextExtensions.length !== cfg.extensions.length;
      await writeCanonicalJsonFile(configPath, { enabledIds: nextEnabled, extensions: nextExtensions });
      console.log(JSON.stringify({ ok: removed, configPath, id }, null, 2));
      return removed ? 0 : 1;
    }

    if (sub === 'check-doc') {
      const file = subArgs[0];
      if (!file) throw new Error('Usage: haha extensions check-doc <model.json> [--config <path>]');
      const { doc } = await loadDocByFilePath(file);
      const cfg = await readExtConfig(configPath);
      const host = createExtensionHost({ coreApiVersion: '0.1.0' });
      host.declareMany(BUILTIN_EXTENSION_MANIFESTS);
      for (const m of cfg.extensions) host.declare(m, 'replace');
      host.registerLoader({
        name: 'check-stub',
        canLoad: () => true,
        load: async (m) => ({
          id: m.id,
          version: m.version,
          cartridges: (m.provides?.cartridges ?? []).map((cid) => ({
            id: cid,
            label: cid,
            version: m.version,
            description: m.description ?? cid,
          })),
        }),
      });
      for (const id of cfg.enabledIds) {
        if (host.getRecord(id)) await host.activate(id);
      }
      const missing = host.resolveMissingForDoc(doc);
      console.log(JSON.stringify({ ok: missing.missingCartridgeIds.length === 0, ...missing }, null, 2));
      return missing.missingCartridgeIds.length === 0 ? 0 : 1;
    }

    throw new Error(`Unknown extensions subcommand "${sub}". Use list|validate|add|remove|check-doc.`);
  }

  if (cmd === 'role') {
    const [sub, ...subArgs] = rest;
    const isRole = (v?: string): v is CycleRoleId =>
      Boolean(v && (CYCLE_ROLE_ORDER as readonly string[]).includes(v));

    if (!sub || sub === 'help') {
      console.log(`haha role — Cyclical SDLC Role Workflow CLI
Subcommands:
  queue <model.json> [--role <pm|ba|architect|dev|qa|ops>]
  gate <model.json> --id <reqId> [--role <role>]
  create <model.json> --title <text> [--goal <text>] [--role <role>] [--actor <name>]
  advance <model.json> --id <reqId> [--actor <name>] [--note <text>] [--force]
  rework <model.json> --id <reqId> --to <role> [--reason <text>] [--actor <name>]
  next-round <model.json> --id <reqId> [--feedback <text>] [--to <role>] [--actor <name>]
  handoff <model.json> --id <reqId> [--role <role>]
  tools [--role <role>] [--mode <inline|embed|bridge>]`);
      return 0;
    }

    if (sub === 'tools') {
      const roleFlag = getFlag(subArgs, '--role');
      const modeFlag = getFlag(subArgs, '--mode');
      const role = isRole(roleFlag) ? roleFlag : undefined;
      const mode: ToolIntegrationMode | undefined =
        modeFlag === 'inline' || modeFlag === 'embed' || modeFlag === 'bridge' ? modeFlag : undefined;
      const tools = role
        ? listToolsForRole(role, mode)
        : mode
          ? ROLE_TOOL_REGISTRY.filter((t) => t.mode === mode)
          : ROLE_TOOL_REGISTRY;
      console.log(JSON.stringify({ summary: summarizeRoleTools(), tools }, null, 2));
      return 0;
    }

    const validRoleSubs = new Set(['queue', 'gate', 'create', 'advance', 'rework', 'next-round', 'handoff']);
    if (!validRoleSubs.has(sub)) {
      throw new Error(`Unknown role subcommand "${sub}". Use queue|gate|create|advance|rework|next-round|handoff|tools.`);
    }

    const file = subArgs[0];
    if (!file) throw new Error(`Usage: haha role ${sub} <model.json> ...`);
    const loaded = await loadDocByFilePath(file);
    if (!isGraphDoc(loaded.doc)) {
      throw new Error(`haha role ${sub} requires a graph document (${file} is ${loaded.doc.envelope.kind}).`);
    }

    if (sub === 'queue') {
      const roleFlag = getFlag(subArgs, '--role');
      const role = isRole(roleFlag) ? roleFlag : undefined;
      const items = role ? listRequirementsForRole(loaded.doc.payload, role) : listRequirements(loaded.doc.payload);
      console.log(
        JSON.stringify(
          {
            counts: countRequirementsByRole(loaded.doc.payload),
            items: items.map((item) => ({
              id: item.id,
              title: item.data.title,
              activeRole: item.data.activeRole,
              round: item.data.round,
              status: item.data.status,
              gate: evaluateRoleGate(item),
            })),
          },
          null,
          2
        )
      );
      return 0;
    }

    if (sub === 'create') {
      const title = getFlag(subArgs, '--title');
      if (!title?.trim()) throw new Error('Usage: haha role create <model.json> --title <text> [--goal <text>] [--role <role>]');
      const roleFlag = getFlag(subArgs, '--role');
      const initialRole: CycleRoleId = isRole(roleFlag) ? roleFlag : 'pm';
      const goal = getFlag(subArgs, '--goal');
      const actor = getFlag(subArgs, '--actor') ?? 'human:cli';
      const created = createRequirementOps(loaded.doc.payload, { title, goal, initialRole, actor });
      const res = applyPatchBatch(loaded.doc, created.ops, { author: actor, note: `Created ${created.id}` });
      await writeCanonicalJsonFile(file, res.nextDoc);
      console.log(JSON.stringify({ ok: true, id: created.id, role: initialRole, receipt: res.receipt }, null, 2));
      return 0;
    }

    const reqId = getFlag(subArgs, '--id');
    if (!reqId) throw new Error(`Usage: haha role ${sub} <model.json> --id <reqId> ...`);
    const node = loaded.doc.payload.nodes.find((n) => n.id === reqId);
    if (!node) throw new Error(`Requirement "${reqId}" not found in ${file}.`);
    const req = readRequirement(node);

    if (sub === 'gate') {
      const roleFlag = getFlag(subArgs, '--role');
      const role = isRole(roleFlag) ? roleFlag : req.data.activeRole;
      const gate = evaluateRoleGate(req, role);
      console.log(JSON.stringify({ reqId: req.id, ...gate }, null, 2));
      return gate.ok ? 0 : 1;
    }

    if (sub === 'handoff') {
      const roleFlag = getFlag(subArgs, '--role');
      const role = isRole(roleFlag) ? roleFlag : req.data.activeRole;
      console.log(buildRoleAgentPrompt(req, role));
      return 0;
    }

    if (sub === 'advance') {
      const actor = getFlag(subArgs, '--actor') ?? 'human:cli';
      const note = getFlag(subArgs, '--note');
      const force = subArgs.includes('--force');
      const adv = advanceRequirementOps(req, { actor, note, force });
      if (!adv.ok) {
        console.log(JSON.stringify({ ok: false, reason: adv.reason, gate: adv.gate }, null, 2));
        return 1;
      }
      const res = applyPatchBatch(loaded.doc, adv.ops, { author: actor, note: note ?? `Advanced ${req.id} -> ${adv.toRole}` });
      await writeCanonicalJsonFile(file, res.nextDoc);
      console.log(JSON.stringify({ ok: true, id: req.id, toRole: adv.toRole, receipt: res.receipt }, null, 2));
      return 0;
    }

    if (sub === 'rework') {
      const toFlag = getFlag(subArgs, '--to');
      const toRole: CycleRoleId = isRole(toFlag) ? toFlag : CYCLE_ROLE_DEFS[req.data.activeRole].defaultReworkRole;
      const reason = getFlag(subArgs, '--reason');
      const actor = getFlag(subArgs, '--actor') ?? 'human:cli';
      const ops = reworkRequirementOps(req, toRole, { actor, reason });
      const res = applyPatchBatch(loaded.doc, ops, { author: actor, note: reason ?? `Rework ${req.id} -> ${toRole}` });
      await writeCanonicalJsonFile(file, res.nextDoc);
      console.log(JSON.stringify({ ok: true, id: req.id, toRole, receipt: res.receipt }, null, 2));
      return 0;
    }

    if (sub === 'next-round') {
      const toFlag = getFlag(subArgs, '--to');
      const startRole: CycleRoleId = isRole(toFlag) ? toFlag : 'pm';
      const feedback = getFlag(subArgs, '--feedback');
      const actor = getFlag(subArgs, '--actor') ?? 'human:cli';
      const ops = startNextRoundOps(req, { actor, startRole, feedback });
      const res = applyPatchBatch(loaded.doc, ops, { author: actor, note: `Started round ${req.data.round + 1}` });
      await writeCanonicalJsonFile(file, res.nextDoc);
      console.log(JSON.stringify({ ok: true, id: req.id, round: req.data.round + 1, startRole, receipt: res.receipt }, null, 2));
      return 0;
    }

    throw new Error(`Unknown role subcommand "${sub}". Use queue|gate|create|advance|rework|next-round|handoff|tools.`);
  }

  throw new Error(`Unknown command "${cmd}". Run "haha --help".`);
}

if (process.argv[1]) {
  const { pathToFileURL } = await import('node:url');
  const invokedUrl = pathToFileURL(path.resolve(process.argv[1])).href;
  if (import.meta.url === invokedUrl) {
    runCli(process.argv.slice(2))
      .then((code) => process.exit(code))
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(msg);
        if (/ENOENT|no such file/i.test(msg)) {
          console.error('Hint: Use a relative path (e.g. ./examples/system-loop/system-loop.model.json) instead of a machine-specific absolute path.');
          console.error('Hint: Or initialize a starter workspace with "haha init ./my-workspace".');
        } else if (process.platform !== 'win32' && /[a-zA-Z]:[\\/]/.test(msg)) {
          console.error(`Hint: Windows drive paths do not work on ${process.platform}. Switch to a relative path.`);
        }
        console.error('Hint: Published package CLI/API: @intuitui-labs/haha-workbench (run "haha --help").');
        process.exit(1);
      });
  }
}
