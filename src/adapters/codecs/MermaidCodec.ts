import type { AnyHahaDoc, GraphEdge, GraphNode } from '../../core/payloads.js';
import type { DecodeContext, ICodecPort } from '../../ports/ICodecPort.js';

function cleanLabel(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  return raw.replace(/^["'\[\(\{]+|["'\]\)\}]+$/g, '').trim() || fallback;
}

function sanitizeId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, '_');
}

/**
 * Lightweight Mermaid flowchart <-> GraphPayload codec (no heavy Mermaid runtime required!).
 * Parses lines like: A["Label A"] -->|edge label| B["Label B"]
 */
export class MermaidCodec implements ICodecPort {
  readonly id = 'mermaid';
  readonly label = 'Mermaid Flowchart';
  readonly extensions = ['.mmd', '.mermaid'];

  canDecode(raw: string, context?: DecodeContext): boolean {
    if (context?.originPath && /\.(mmd|mermaid)$/i.test(context.originPath)) return true;
    return /^\s*(flowchart|graph)\s+(TD|TB|BT|RL|LR)\b/m.test(raw);
  }

  decode(raw: string, context?: DecodeContext): AnyHahaDoc {
    const now = context?.now ?? new Date().toISOString();
    const nodesMap = new Map<string, GraphNode>();
    const edges: GraphEdge[] = [];
    const lines = raw.split(/\r?\n/);

    const ensureNode = (id: string, label?: string): void => {
      const cleanId = id.trim();
      if (!cleanId) return;
      const existing = nodesMap.get(cleanId);
      if (!existing) {
        nodesMap.set(cleanId, {
          id: cleanId,
          kind: 'generic:node',
          label: cleanLabel(label, cleanId),
        });
      } else if (label && existing.label === cleanId) {
        existing.label = cleanLabel(label, cleanId);
      }
    };

    const edgeRegex =
      /^\s*([A-Za-z0-9_.-]+)(\s*\[[^\]]*\]|\s*\([^)]*\)|\s*\{[^}]*\})?\s*(?:-->|-.->|==>|---)\s*(?:\|([^|]+)\|)?\s*([A-Za-z0-9_.-]+)(\s*\[[^\]]*\]|\s*\([^)]*\)|\s*\{[^}]*\})?\s*$/;
    const nodeOnlyRegex = /^\s*([A-Za-z0-9_.-]+)\s*(\[[^\]]*\]|\([^)]*\)|\{[^}]*\})\s*$/;

    let edgeIdx = 1;
    let currentSubgraph: string | undefined;

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('%%') || /^(flowchart|graph)\s+/i.test(trimmed)) continue;
      if (trimmed.startsWith('subgraph ')) {
        const rest = trimmed.slice('subgraph '.length).trim();
        const m = rest.match(/^([A-Za-z0-9_.-]+)(?:\s*\[([^\]]+)\])?/);
        if (m) {
          currentSubgraph = m[1];
          nodesMap.set(currentSubgraph!, {
            id: currentSubgraph!,
            kind: 'generic:group',
            label: cleanLabel(m[2], currentSubgraph!),
          });
        }
        continue;
      }
      if (trimmed === 'end') {
        currentSubgraph = undefined;
        continue;
      }

      const em = trimmed.match(edgeRegex);
      if (em) {
        const [, fromId, fromLbl, edgeLbl, toId, toLbl] = em;
        ensureNode(fromId!, fromLbl);
        ensureNode(toId!, toLbl);
        if (currentSubgraph) {
          const fn = nodesMap.get(fromId!);
          const tn = nodesMap.get(toId!);
          if (fn && !fn.parentId && fn.id !== currentSubgraph) fn.parentId = currentSubgraph;
          if (tn && !tn.parentId && tn.id !== currentSubgraph) tn.parentId = currentSubgraph;
        }
        edges.push({
          id: `e_${edgeIdx++}`,
          from: fromId!,
          to: toId!,
          label: edgeLbl?.trim() || undefined,
          kind: 'generic:flow',
        });
        continue;
      }

      const nm = trimmed.match(nodeOnlyRegex);
      if (nm) {
        ensureNode(nm[1]!, nm[2]);
        if (currentSubgraph) {
          const node = nodesMap.get(nm[1]!);
          if (node && !node.parentId && node.id !== currentSubgraph) node.parentId = currentSubgraph;
        }
      }
    }

    return {
      envelope: {
        schemaVersion: '0.1',
        id: context?.id ?? 'imported-mermaid',
        title: context?.title ?? 'Imported Mermaid Flowchart',
        kind: 'graph',
        cartridges: ['generic'],
        time: { recordedAt: now },
        evidence: [],
        source: { codec: this.id, originPath: context?.originPath, importedAt: now },
        meta: {},
      },
      payload: { kind: 'graph', nodes: [...nodesMap.values()], edges },
    };
  }

  encode(doc: AnyHahaDoc): string {
    if (doc.payload.kind !== 'graph') {
      throw new Error(`MermaidCodec only encodes graph docs, got "${doc.payload.kind}"`);
    }
    const out: string[] = ['flowchart LR'];
    for (const n of doc.payload.nodes) {
      const label = n.label.replace(/"/g, "'");
      out.push(`  ${sanitizeId(n.id)}["${label}"]`);
    }
    for (const e of doc.payload.edges) {
      const arrow = e.label ? `-->|"${e.label.replace(/"/g, "'")}"|` : '-->';
      out.push(`  ${sanitizeId(e.from)} ${arrow} ${sanitizeId(e.to)}`);
    }
    return out.join('\n') + '\n';
  }
}
