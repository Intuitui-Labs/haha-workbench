import { GRAPH_DOM_SCALE_THRESHOLD, type AnyHahaDoc, type GraphEdge, type GraphNode } from '../../core/payloads.js';
import type { DecodeContext, ICodecPort } from '../../ports/ICodecPort.js';

interface PlacidCodeNode {
  id: string;
  label?: string;
  name?: string;
  kind?: string;
  layer?: string;
  pkg?: string;
  path?: string;
  parent_id?: string | null;
}

interface PlacidCodeEdge {
  id?: string;
  source?: string;
  target?: string;
  from?: string;
  to?: string;
  relation?: string;
  label?: string;
  layer?: string;
}

interface PlacidPackLike {
  pack_id?: string;
  title?: string;
  holons?: Array<{ id: string; label: string; rung_id?: string; parent_id?: string | null; category?: string }>;
  relators?: Array<{ id: string; label: string; relator_kind?: string; participant_ids?: string[] }>;
  impact_edges?: Array<{ id: string; source_id: string; target_id: string; edge_type?: string }>;
}

interface PlacidGraphLike {
  nodes?: PlacidCodeNode[];
  edges?: PlacidCodeEdge[];
  targetId?: string;
  schemaVersion?: string;
}

/**
 * Read-only import codec for existing Placid extracted graphs and Meta-Atlas snapshot packs.
 * Automatically recommends Matrix/Table view when node count exceeds GRAPH_DOM_SCALE_THRESHOLD (~300).
 */
export class PlacidImportCodec implements ICodecPort {
  readonly id = 'placid-import';
  readonly label = 'Placid Graph / Pack (Read-Only Import)';
  readonly extensions = ['.placid.json', '.json'];

  canDecode(raw: string): boolean {
    try {
      const p = JSON.parse(raw) as Record<string, unknown>;
      if (p.envelope && p.payload) return false;
      if (Array.isArray(p.holons) || Array.isArray(p.impact_edges)) return true;
      if (Array.isArray(p.nodes) && Array.isArray(p.edges)) {
        const e0 = (p.edges[0] ?? {}) as Record<string, unknown>;
        return 'source' in e0 || 'target' in e0 || 'relation' in e0 || 'targetId' in p;
      }
      return false;
    } catch {
      return false;
    }
  }

  decode(raw: string, context?: DecodeContext): AnyHahaDoc {
    const parsed = JSON.parse(raw) as PlacidGraphLike & PlacidPackLike;
    const now = context?.now ?? new Date().toISOString();
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];

    if (Array.isArray(parsed.holons)) {
      for (const h of parsed.holons) {
        nodes.push({
          id: h.id,
          kind: `placid:${h.category ?? 'holon'}`,
          label: h.label,
          subtitle: h.rung_id,
          parentId: h.parent_id ?? undefined,
          meta: { rung_id: h.rung_id },
        });
      }
      for (const r of parsed.relators ?? []) {
        nodes.push({
          id: r.id,
          kind: `placid:relator`,
          label: r.label,
          subtitle: r.relator_kind,
        });
        for (const pid of r.participant_ids ?? []) {
          edges.push({
            id: `rel_${r.id}_${pid}`,
            from: r.id,
            to: pid,
            kind: 'placid:participant',
            label: r.relator_kind,
          });
        }
      }
      for (const ie of parsed.impact_edges ?? []) {
        edges.push({
          id: ie.id,
          from: ie.source_id,
          to: ie.target_id,
          kind: `placid:${ie.edge_type ?? 'impact'}`,
          label: ie.edge_type,
        });
      }
    } else {
      for (const n of parsed.nodes ?? []) {
        nodes.push({
          id: n.id,
          kind: `placid:${n.kind ?? 'node'}`,
          label: n.label ?? n.name ?? n.id,
          subtitle: n.layer ?? n.pkg,
          parentId: n.parent_id ?? undefined,
          meta: { path: n.path, layer: n.layer, pkg: n.pkg },
        });
      }
      (parsed.edges ?? []).forEach((e, idx) => {
        // Note: in Placid graphs, `source` is often the analyzer name (e.g. "scip") while `from`/`to` hold node IDs!
        const from = e.from ?? e.source ?? '';
        const to = e.to ?? e.target ?? '';
        if (!from || !to) return;
        edges.push({
          id: e.id ?? `pe_${idx + 1}`,
          from,
          to,
          kind: `placid:${e.relation ?? 'edge'}`,
          label: e.label ?? e.relation,
          meta: { analyzer: e.from ? e.source : undefined, layer: e.layer },
        });
      });
    }

    const validIds = new Set(nodes.map((n) => n.id));
    const filteredEdges = edges.filter((e) => validIds.has(e.from) && validIds.has(e.to));
    const suggestedView = nodes.length > GRAPH_DOM_SCALE_THRESHOLD ? 'matrix' : 'graph';

    return {
      envelope: {
        schemaVersion: '0.1',
        id: context?.id ?? parsed.pack_id ?? parsed.targetId ?? 'placid-import',
        title: context?.title ?? parsed.title ?? `Placid Import (${nodes.length} nodes)`,
        kind: 'graph',
        cartridges: ['generic'],
        time: { recordedAt: now },
        evidence: [],
        source: {
          codec: this.id,
          originPath: context?.originPath,
          importedAt: now,
          note:
            suggestedView === 'matrix'
              ? `Auto-routed to Matrix/Table view (${nodes.length} > ${GRAPH_DOM_SCALE_THRESHOLD} DOM threshold)`
              : undefined,
        },
        meta: { originalNodeCount: nodes.length, originalEdgeCount: edges.length },
      },
      payload: { kind: 'graph', nodes, edges: filteredEdges, suggestedView },
    };
  }
}
