import { parse as parseYaml } from 'yaml';
import {
  GRAPH_DOM_SCALE_THRESHOLD,
  type AnyHahaDoc,
  type EdgeSemantic,
  type GraphEdge,
  type GraphNode,
} from '../../core/payloads.js';
import type { DecodeContext, ICodecPort } from '../../ports/ICodecPort.js';

function mapImpactSemantic(raw?: string): EdgeSemantic {
  const s = (raw ?? '').toUpperCase();
  if (s.includes('INHERIT') || s === 'IS_A') return 'inherits';
  if (s.includes('PART_OF') || s.includes('CONTAIN')) return 'part_of';
  if (s.includes('DEFINE')) return 'defines';
  if (s.includes('CONSTRAIN')) return 'constrains';
  if (s.includes('DERIVE')) return 'derives';
  if (s.includes('DEPEND')) return 'depends_on';
  if (s.includes('GOVERN')) return 'governs';
  if (s.includes('COARSE')) return 'coarse_grains_to';
  return 'relates';
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

/**
 * Real YAML Ontology & Pack codec behind ICodecPort (`yaml` dependency stays strictly here — zero in /core!).
 * Handles both:
 *   1. LinkML schemas (`classes`, `slots`, `enums`, `is_a`, `mixins`, `range`, `multivalued`)
 *   2. Meta-Atlas Pack YAML (`rungs`, `holons`, `relators`, `stocks`, `flows`, `atoms`, `rulings`, `impact_edges`)
 */
export class YamlOntologyCodec implements ICodecPort {
  readonly id = 'yaml-ontology';
  readonly label = 'YAML Ontology (LinkML / Pack)';
  readonly extensions = ['.linkml.yaml', '.pack.yaml', '.yaml', '.yml'];

  canDecode(raw: string, context?: DecodeContext): boolean {
    if (context?.originPath && /\.(yaml|yml)$/i.test(context.originPath)) return true;
    return /^(classes|rungs|holons|pack_id|id:.*linkml)/m.test(raw);
  }

  decode(raw: string, context?: DecodeContext): AnyHahaDoc {
    const parsed = asRecord(parseYaml(raw)) ?? {};
    const now = context?.now ?? new Date().toISOString();
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    const nodeIds = new Set<string>();
    const addNode = (node: GraphNode) => {
      if (nodeIds.has(node.id)) return;
      nodeIds.add(node.id);
      nodes.push(node);
    };

    const isPack = Array.isArray(parsed.rungs) || Array.isArray(parsed.holons) || typeof parsed.pack_id === 'string';
    const isLinkMl = Boolean(asRecord(parsed.classes) || asRecord(parsed.enums));

    if (isPack) {
      // Meta-Atlas Pack YAML (placid/ontology/packs/*/*.pack.yaml)
      const rungs = Array.isArray(parsed.rungs) ? parsed.rungs : [];
      for (const rRaw of rungs) {
        const r = asRecord(rRaw);
        if (!r || typeof r.id !== 'string') continue;
        addNode({
          id: `rung:${r.id}`,
          kind: 'ontology:rung',
          label: typeof r.label === 'string' ? r.label : r.id,
          subtitle: `rung rank=${String(r.rank ?? '')}`,
          level: 0,
          archetype: 'container',
          meta: { rank: r.rank },
        });
      }

      const holons = Array.isArray(parsed.holons) ? parsed.holons : [];
      for (const hRaw of holons) {
        const h = asRecord(hRaw);
        if (!h || typeof h.id !== 'string') continue;
        const parentId =
          typeof h.parent_id === 'string'
            ? h.parent_id
            : typeof h.rung_id === 'string' && nodeIds.has(`rung:${h.rung_id}`)
              ? `rung:${h.rung_id}`
              : undefined;
        addNode({
          id: h.id,
          kind: `ontology:${String(h.category ?? 'holon')}`,
          label: typeof h.label === 'string' ? h.label : h.id,
          subtitle: typeof h.category === 'string' ? h.category : undefined,
          parentId,
          level: typeof h.parent_id === 'string' ? 2 : 1,
          archetype: 'entity',
          meta: { rung_id: h.rung_id, description: h.description },
        });
      }

      const relators = Array.isArray(parsed.relators) ? parsed.relators : [];
      for (const relRaw of relators) {
        const rel = asRecord(relRaw);
        if (!rel || typeof rel.id !== 'string') continue;
        addNode({
          id: rel.id,
          kind: 'ontology:relator',
          label: typeof rel.label === 'string' ? rel.label : rel.id,
          subtitle: typeof rel.relator_kind === 'string' ? rel.relator_kind : 'relator',
          level: 1,
          archetype: 'relator',
        });
        const participants = Array.isArray(rel.participant_ids) ? rel.participant_ids : [];
        for (const pid of participants) {
          if (typeof pid === 'string') {
            edges.push({
              id: `rel:${rel.id}:${pid}`,
              from: rel.id,
              to: pid,
              semantic: 'relates',
              directed: true,
              label: typeof rel.relator_kind === 'string' ? rel.relator_kind : undefined,
            });
          }
        }
      }

      for (const sRaw of Array.isArray(parsed.stocks) ? parsed.stocks : []) {
        const s = asRecord(sRaw);
        if (!s || typeof s.id !== 'string') continue;
        addNode({
          id: s.id,
          kind: 'ontology:stock',
          label: typeof s.label === 'string' ? s.label : s.id,
          subtitle: typeof s.unit === 'string' ? `stock (${s.unit})` : 'stock',
          level: 1,
          archetype: 'stock',
        });
      }

      for (const fRaw of Array.isArray(parsed.flows) ? parsed.flows : []) {
        const f = asRecord(fRaw);
        if (!f || typeof f.id !== 'string') continue;
        if (typeof f.source_stock_id === 'string' && typeof f.target_stock_id === 'string') {
          edges.push({
            id: f.id,
            from: f.source_stock_id,
            to: f.target_stock_id,
            semantic: 'derives',
            directed: true,
            label: typeof f.label === 'string' ? f.label : f.id,
          });
        }
      }

      for (const aRaw of Array.isArray(parsed.atoms) ? parsed.atoms : []) {
        const a = asRecord(aRaw);
        if (!a || typeof a.id !== 'string') continue;
        addNode({
          id: a.id,
          kind: `ontology:atom:${String(a.atom_kind ?? 'N')}`,
          label: typeof a.title === 'string' ? a.title : typeof a.label === 'string' ? a.label : a.id,
          subtitle: `Atom ${String(a.atom_kind ?? 'N')}`,
          level: 2,
          archetype: 'atom',
        });
      }

      for (const ruleRaw of Array.isArray(parsed.rulings) ? parsed.rulings : []) {
        const rl = asRecord(ruleRaw);
        if (!rl || typeof rl.id !== 'string') continue;
        addNode({
          id: rl.id,
          kind: `ontology:ruling:${String(rl.status ?? 'T')}`,
          label: typeof rl.title === 'string' ? rl.title : rl.id,
          subtitle: `Ruling ${String(rl.status ?? 'T')}`,
          level: 2,
          archetype: 'rule',
        });
      }

      for (const ieRaw of Array.isArray(parsed.impact_edges) ? parsed.impact_edges : []) {
        const ie = asRecord(ieRaw);
        if (!ie || typeof ie.source_id !== 'string' || typeof ie.target_id !== 'string') continue;
        const eType = typeof ie.edge_type === 'string' ? ie.edge_type : 'RELATES';
        edges.push({
          id: typeof ie.id === 'string' ? ie.id : `ie:${ie.source_id}:${ie.target_id}:${eType}`,
          from: ie.source_id,
          to: ie.target_id,
          kind: `ontology:${eType}`,
          semantic: mapImpactSemantic(eType),
          directed: true,
          label: eType,
        });
      }
    } else if (isLinkMl) {
      // LinkML schema (*.linkml.yaml)
      const classes = asRecord(parsed.classes) ?? {};
      const enums = asRecord(parsed.enums) ?? {};
      const classNames = new Set(Object.keys(classes));
      const enumNames = new Set(Object.keys(enums));

      const hasRootContainer = Object.values(classes).some((c) => Boolean(asRecord(c)?.tree_root));
      if (hasRootContainer) {
        addNode({
          id: 'linkml:schema',
          kind: 'ontology:container',
          label: typeof parsed.title === 'string' ? parsed.title : String(parsed.name ?? 'LinkML Schema'),
          subtitle: 'schema root',
          level: 0,
          archetype: 'container',
        });
      }

      for (const [cName, cVal] of Object.entries(classes)) {
        const c = asRecord(cVal) ?? {};
        const isRoot = Boolean(c.tree_root);
        const parentRef = typeof c.is_a === 'string' && classNames.has(c.is_a) ? c.is_a : undefined;
        addNode({
          id: cName,
          kind: isRoot ? 'ontology:root' : 'ontology:class',
          label: cName,
          subtitle: typeof c.description === 'string' ? c.description.slice(0, 60) : isRoot ? 'tree_root' : 'class',
          parentId: hasRootContainer ? 'linkml:schema' : undefined,
          level: isRoot ? 0 : 1,
          archetype: isRoot ? 'container' : 'entity',
          meta: { description: c.description, abstract: c.abstract },
        });
        if (parentRef) {
          edges.push({
            id: `isa:${cName}:${parentRef}`,
            from: cName,
            to: parentRef,
            semantic: 'inherits',
            directed: true,
            label: 'is_a',
          });
        }
        for (const mix of Array.isArray(c.mixins) ? c.mixins : []) {
          if (typeof mix === 'string' && classNames.has(mix)) {
            edges.push({
              id: `mixin:${cName}:${mix}`,
              from: cName,
              to: mix,
              semantic: 'constrains',
              directed: true,
              label: 'mixin',
            });
          }
        }
        const attrs = asRecord(c.attributes) ?? {};
        for (const [slotName, slotVal] of Object.entries(attrs)) {
          const s = asRecord(slotVal) ?? {};
          const range = typeof s.range === 'string' ? s.range : undefined;
          const multivalued = Boolean(s.multivalued);
          const cardinality = multivalued ? '0..*' : s.required ? '1..1' : '0..1';
          if (range && (classNames.has(range) || enumNames.has(range))) {
            edges.push({
              id: `slot:${cName}:${slotName}:${range}`,
              from: cName,
              to: range,
              semantic: s.inlined_as_list || s.inlined ? 'part_of' : 'relates',
              directed: true,
              cardinality,
              label: `${slotName} [${cardinality}]`,
            });
          } else {
            addNode({
              id: `${cName}.${slotName}`,
              kind: 'ontology:slot',
              label: `${slotName}${range ? `: ${range}` : ''}`,
              subtitle: cardinality,
              parentId: cName,
              level: 2,
              archetype: 'slot',
            });
          }
        }
      }

      for (const [eName, eVal] of Object.entries(enums)) {
        const e = asRecord(eVal) ?? {};
        const pv = asRecord(e.permissible_values);
        addNode({
          id: eName,
          kind: 'ontology:enum',
          label: eName,
          subtitle: pv ? `${Object.keys(pv).length} values` : 'enum',
          level: 2,
          archetype: 'enum',
        });
      }
    }

    // Weight nodes proportionally by child count + incident degree for variable sizing.
    const childCounts = new Map<string, number>();
    const degCounts = new Map<string, number>();
    for (const n of nodes) {
      if (n.parentId) childCounts.set(n.parentId, (childCounts.get(n.parentId) ?? 0) + 1);
    }
    const validIds = new Set(nodes.map((n) => n.id));
    const cleanEdges = edges.filter((e) => validIds.has(e.from) && validIds.has(e.to));
    for (const e of cleanEdges) {
      degCounts.set(e.from, (degCounts.get(e.from) ?? 0) + 1);
      degCounts.set(e.to, (degCounts.get(e.to) ?? 0) + 1);
    }
    for (const n of nodes) {
      n.weight = (childCounts.get(n.id) ?? 0) * 2 + (degCounts.get(n.id) ?? 0);
    }

    const title =
      typeof parsed.title === 'string'
        ? parsed.title
        : typeof parsed.name === 'string'
          ? parsed.name
          : typeof parsed.pack_id === 'string'
            ? parsed.pack_id
            : context?.title ?? 'YAML Ontology';

    return {
      envelope: {
        schemaVersion: '0.1',
        id: context?.id ?? (typeof parsed.pack_id === 'string' ? parsed.pack_id : typeof parsed.name === 'string' ? parsed.name : 'yaml-ontology'),
        title,
        kind: 'graph',
        cartridges: ['generic', 'ontology-dag', 'cybernetics-frame'],
        time: { recordedAt: now },
        evidence: [],
        source: {
          codec: this.id,
          originPath: context?.originPath,
          importedAt: now,
          note: isPack ? 'Meta-Atlas Pack YAML' : isLinkMl ? 'LinkML Schema YAML' : 'YAML Graph',
        },
        meta: { format: isPack ? 'pack' : isLinkMl ? 'linkml' : 'yaml', rawYaml: raw },
      },
      payload: {
        kind: 'graph',
        nodes,
        edges: cleanEdges,
        arrangement: 'dag-lr',
        suggestedView: nodes.length > GRAPH_DOM_SCALE_THRESHOLD ? 'matrix' : 'graph',
      },
    };
  }
}
