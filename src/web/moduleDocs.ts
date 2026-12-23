import { getAtlasDomainById, getAtlasDomainsForWorkbench, renderAtlasDomainMarkdown } from '../core/atlas.js';
import type { HahaCartridge } from '../core/registry.js';
import type { WorkbenchProfile } from '../core/workbenches.js';

export type DocEntityKind = 'workbench' | 'module' | 'atlas';
export type DocsTabId = 'atlas' | 'readme' | 'code';

export interface DocEntry {
  kind: DocEntityKind;
  id: string;
  title: string;
  summary: string;
  defaultMarkdown: string;
  defaultCode: string;
  codeLanguage: string;
  initialTab?: DocsTabId;
  initialAtlasDomainId?: string;
}

export function buildWorkbenchDocEntry(wb: WorkbenchProfile): DocEntry {
  const atlasDomains = getAtlasDomainsForWorkbench(wb.id);
  const defaultMarkdown = [
    `# ${wb.label} Workbench`,
    ``,
    wb.description,
    ``,
    `## Views`,
    ...wb.views.map((v) => `- \`${v}\`${v === wb.defaultView ? ' *(default)*' : ''}`),
    ``,
    `## Bundled Modules`,
    ...wb.cartridges.map((m) => `- \`${m}\``),
    ``,
    `## Supported Codecs`,
    ...wb.codecs.map((c) => `- \`${c}\``),
    ``,
    `## Reference Atlas Domains`,
    ...atlasDomains.map((d) => `- **${d.label}** (\`${d.id}\`) — ${d.summary}`),
    ``,
    `## Data Sources`,
    ...wb.dataSources.map((d) => `- **${d.label}** (\`${d.kind}\`: \`${d.ref}\`)`),
    ``,
    `## Notes`,
    `Open the **Atlas** tab for the full domain × level (` + '`E0–E3`' + `) capability map, strength ladders, corporate/OSS formats, and precautions. Edit this README to keep personal notes in localStorage.`,
  ].join('\n');

  const defaultCode = JSON.stringify(
    {
      id: wb.id,
      label: wb.label,
      defaultView: wb.defaultView,
      views: wb.views,
      modules: wb.cartridges,
      codecs: wb.codecs,
      atlasDomains: atlasDomains.map((d) => d.id),
      commands: wb.commands,
      dataSources: wb.dataSources,
    },
    null,
    2
  );

  return {
    kind: 'workbench',
    id: wb.id,
    title: `${wb.label} (Workbench)`,
    summary: `${wb.description} Views: ${wb.views.join(', ')}. Codecs: ${wb.codecs.join(', ')}.`,
    defaultMarkdown,
    defaultCode,
    codeLanguage: 'json',
    initialTab: 'atlas',
    initialAtlasDomainId: 'general',
  };
}

export function buildAtlasDocEntry(domainId = 'general'): DocEntry {
  const domain = getAtlasDomainById(domainId) ?? getAtlasDomainsForWorkbench('canvas')[0]!;
  return {
    kind: 'atlas',
    id: domain.id,
    title: `${domain.label} — Atlas`,
    summary: domain.summary,
    defaultMarkdown: renderAtlasDomainMarkdown(domain),
    defaultCode: JSON.stringify(domain, null, 2),
    codeLanguage: 'json',
    initialTab: 'atlas',
    initialAtlasDomainId: domain.id,
  };
}

export function buildModuleDocEntry(mod: HahaCartridge): DocEntry {
  const mcpLines = (mod.mcpTools ?? []).map((t) => `- \`${t.name}\` — ${t.description}`);
  const handles = mod.handlesKinds ?? [];
  const defaultMarkdown = [
    `# ${mod.label}`,
    ``,
    `> ID: \`${mod.id}\` · Version: \`${mod.version}\` · Cross-cutting: \`${Boolean(mod.crossCutting)}\``,
    ``,
    mod.description,
    ``,
    `## Handles Artifact Kinds`,
    ...(handles.length > 0 ? handles.map((k) => `- \`${k}\``) : ['- *(all kinds — cross-cutting)*']),
    ``,
    ...(mod.runtime ? [`## Runnable Engine`, `- \`${mod.runtime.id}\` — ${mod.runtime.label}`, ``] : []),
    ...(mcpLines.length > 0 ? [`## MCP Tools`, ...mcpLines, ``] : []),
    `## Custom Notes`,
    `Use **Edit Notes** to keep your own documentation, caveats, or usage recipes for this module.`,
  ].join('\n');

  const defaultCode = JSON.stringify(
    {
      id: mod.id,
      label: mod.label,
      version: mod.version,
      crossCutting: Boolean(mod.crossCutting),
      handlesKinds: handles,
      runtime: mod.runtime ? { id: mod.runtime.id, label: mod.runtime.label } : null,
      mcpTools: (mod.mcpTools ?? []).map((t) => ({ name: t.name, input: t.inputDescription })),
    },
    null,
    2
  );

  return {
    kind: 'module',
    id: mod.id,
    title: `${mod.label} (Module)`,
    summary: `${mod.description} Handles: ${handles.length > 0 ? handles.join(', ') : 'all kinds'}.`,
    defaultMarkdown,
    defaultCode,
    codeLanguage: 'json',
  };
}

const docKey = (entry: DocEntry, slot: 'md' | 'code') => `haha.docs.${entry.kind}.${entry.id}.${slot}`;

export function loadDocSlot(entry: DocEntry, slot: 'md' | 'code'): string {
  const fallback = slot === 'md' ? entry.defaultMarkdown : entry.defaultCode;
  if (typeof window === 'undefined') return fallback;
  try {
    return window.localStorage.getItem(docKey(entry, slot)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveDocSlot(entry: DocEntry, slot: 'md' | 'code', value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(docKey(entry, slot), value);
  } catch {
    // ignore storage quota errors
  }
}

export function clearDocSlot(entry: DocEntry, slot: 'md' | 'code'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(docKey(entry, slot));
  } catch {
    // ignore
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Tiny safe Markdown -> HTML converter (zero external deps, fully HTML-escaped). */
export function renderSimpleMarkdown(md: string): string {
  const lines = md.split(/\r?\n/);
  const out: string[] = [];
  let inList = false;
  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };
  const inline = (txt: string) =>
    escapeHtml(txt)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      closeList();
      continue;
    }
    if (line.startsWith('### ')) {
      closeList();
      out.push(`<h3>${inline(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      closeList();
      out.push(`<h2>${inline(line.slice(3))}</h2>`);
    } else if (line.startsWith('# ')) {
      closeList();
      out.push(`<h1>${inline(line.slice(2))}</h1>`);
    } else if (line.startsWith('> ')) {
      closeList();
      out.push(`<blockquote>${inline(line.slice(2))}</blockquote>`);
    } else if (line.startsWith('- ')) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${inline(line.slice(2))}</li>`);
    } else {
      closeList();
      out.push(`<p>${inline(line)}</p>`);
    }
  }
  closeList();
  return out.join('\n');
}

export function openDocInNewTab(entry: DocEntry, markdown: string, code: string): void {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(entry.title)} — HAHA Workbench Docs</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background:#faf8f5; color:#14171a; max-width:820px; margin:2rem auto; padding:0 1.25rem; line-height:1.6; }
  h1,h2,h3 { line-height:1.25; }
  h1 { border-bottom:1px solid #d6d0c4; padding-bottom:0.4rem; }
  code { font-family: ui-monospace, monospace; background:#f2eee8; padding:0.1rem 0.3rem; border-radius:4px; font-size:0.9em; }
  pre { background:#f2eee8; border:1px solid #d6d0c4; padding:0.9rem; border-radius:8px; overflow:auto; }
  blockquote { margin:0.6rem 0; padding:0.35rem 0.8rem; border-left:3px solid #035388; background:#f2eee8; }
</style>
</head>
<body>
${renderSimpleMarkdown(markdown)}
<h2>Spec / Code</h2>
<pre><code>${escapeHtml(code)}</code></pre>
</body>
</html>`;
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener,noreferrer');
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
