import type { ArtifactEnvelope, ObserverFrame } from './envelope.js';
import type { AnyHahaDoc, FieldEntity, GraphEdge, GraphNode, TableRow } from './payloads.js';
import { cloneJson, contentHash } from './serialize.js';

export type PatchOp =
  | { op: 'add_node'; node: GraphNode }
  | { op: 'update_node'; id: string; changes: Partial<Omit<GraphNode, 'id'>> }
  | { op: 'remove_node'; id: string }
  | { op: 'add_edge'; edge: GraphEdge }
  | { op: 'update_edge'; id: string; changes: Partial<Omit<GraphEdge, 'id'>> }
  | { op: 'remove_edge'; id: string }
  | { op: 'upsert_row'; row: TableRow }
  | { op: 'remove_row'; id: string }
  | { op: 'set_field_params'; params: Record<string, number> }
  | { op: 'upsert_field_entity'; entity: FieldEntity }
  | { op: 'set_envelope'; changes: Partial<Omit<ArtifactEnvelope, 'schemaVersion' | 'id' | 'kind'>> }
  | { op: 'set_meta'; key: string; value: unknown };

export interface PatchReceipt {
  patchId: string;
  appliedAt: string;
  author: string;
  opCount: number;
  beforeHash: string;
  afterHash: string;
  note?: string;
}

export interface PatchBatchResult {
  nextDoc: AnyHahaDoc;
  inverseOps: PatchOp[];
  receipt: PatchReceipt;
}

export function applyPatchBatch(
  doc: AnyHahaDoc,
  ops: PatchOp[],
  options: { author: string; observer?: ObserverFrame; note?: string; now?: string; patchId?: string }
): PatchBatchResult {
  const now = options.now ?? new Date().toISOString();
  const beforeHash = contentHash(doc);
  const nextDoc = cloneJson(doc);
  const inverseOps: PatchOp[] = [];

  for (const op of ops) {
    switch (op.op) {
      case 'add_node': {
        if (nextDoc.payload.kind !== 'graph') {
          throw new Error(`Op "add_node" requires graph payload, got "${nextDoc.payload.kind}"`);
        }
        if (nextDoc.payload.nodes.some((n) => n.id === op.node.id)) {
          throw new Error(`Node "${op.node.id}" already exists`);
        }
        nextDoc.payload.nodes.push(cloneJson(op.node));
        inverseOps.unshift({ op: 'remove_node', id: op.node.id });
        break;
      }
      case 'update_node': {
        if (nextDoc.payload.kind !== 'graph') {
          throw new Error(`Op "update_node" requires graph payload, got "${nextDoc.payload.kind}"`);
        }
        const idx = nextDoc.payload.nodes.findIndex((n) => n.id === op.id);
        if (idx === -1) throw new Error(`Node "${op.id}" not found`);
        const prev = cloneJson(nextDoc.payload.nodes[idx]!);
        const revert: Record<string, unknown> = {};
        for (const k of Object.keys(op.changes)) {
          revert[k] = (prev as unknown as Record<string, unknown>)[k];
        }
        nextDoc.payload.nodes[idx] = { ...prev, ...cloneJson(op.changes), id: op.id };
        inverseOps.unshift({ op: 'update_node', id: op.id, changes: revert as Partial<Omit<GraphNode, 'id'>> });
        break;
      }
      case 'remove_node': {
        if (nextDoc.payload.kind !== 'graph') {
          throw new Error(`Op "remove_node" requires graph payload, got "${nextDoc.payload.kind}"`);
        }
        const idx = nextDoc.payload.nodes.findIndex((n) => n.id === op.id);
        if (idx === -1) throw new Error(`Node "${op.id}" not found`);
        const removed = cloneJson(nextDoc.payload.nodes[idx]!);
        nextDoc.payload.nodes.splice(idx, 1);
        inverseOps.unshift({ op: 'add_node', node: removed });
        const droppedEdges = nextDoc.payload.edges.filter((e) => e.from === op.id || e.to === op.id);
        nextDoc.payload.edges = nextDoc.payload.edges.filter((e) => e.from !== op.id && e.to !== op.id);
        for (const edge of droppedEdges) {
          inverseOps.unshift({ op: 'add_edge', edge: cloneJson(edge) });
        }
        break;
      }
      case 'add_edge': {
        if (nextDoc.payload.kind !== 'graph') {
          throw new Error(`Op "add_edge" requires graph payload, got "${nextDoc.payload.kind}"`);
        }
        if (nextDoc.payload.edges.some((e) => e.id === op.edge.id)) {
          throw new Error(`Edge "${op.edge.id}" already exists`);
        }
        nextDoc.payload.edges.push(cloneJson(op.edge));
        inverseOps.unshift({ op: 'remove_edge', id: op.edge.id });
        break;
      }
      case 'update_edge': {
        if (nextDoc.payload.kind !== 'graph') {
          throw new Error(`Op "update_edge" requires graph payload, got "${nextDoc.payload.kind}"`);
        }
        const idx = nextDoc.payload.edges.findIndex((e) => e.id === op.id);
        if (idx === -1) throw new Error(`Edge "${op.id}" not found`);
        const prev = cloneJson(nextDoc.payload.edges[idx]!);
        const revert: Record<string, unknown> = {};
        for (const k of Object.keys(op.changes)) {
          revert[k] = (prev as unknown as Record<string, unknown>)[k];
        }
        nextDoc.payload.edges[idx] = { ...prev, ...cloneJson(op.changes), id: op.id };
        inverseOps.unshift({ op: 'update_edge', id: op.id, changes: revert as Partial<Omit<GraphEdge, 'id'>> });
        break;
      }
      case 'remove_edge': {
        if (nextDoc.payload.kind !== 'graph') {
          throw new Error(`Op "remove_edge" requires graph payload, got "${nextDoc.payload.kind}"`);
        }
        const idx = nextDoc.payload.edges.findIndex((e) => e.id === op.id);
        if (idx === -1) throw new Error(`Edge "${op.id}" not found`);
        const removed = cloneJson(nextDoc.payload.edges[idx]!);
        nextDoc.payload.edges.splice(idx, 1);
        inverseOps.unshift({ op: 'add_edge', edge: removed });
        break;
      }
      case 'upsert_row': {
        if (nextDoc.payload.kind !== 'table') {
          throw new Error(`Op "upsert_row" requires table payload, got "${nextDoc.payload.kind}"`);
        }
        const idx = nextDoc.payload.rows.findIndex((r) => r.id === op.row.id);
        if (idx === -1) {
          nextDoc.payload.rows.push(cloneJson(op.row));
          inverseOps.unshift({ op: 'remove_row', id: op.row.id });
        } else {
          const prev = cloneJson(nextDoc.payload.rows[idx]!);
          nextDoc.payload.rows[idx] = cloneJson(op.row);
          inverseOps.unshift({ op: 'upsert_row', row: prev });
        }
        break;
      }
      case 'remove_row': {
        if (nextDoc.payload.kind !== 'table') {
          throw new Error(`Op "remove_row" requires table payload, got "${nextDoc.payload.kind}"`);
        }
        const idx = nextDoc.payload.rows.findIndex((r) => r.id === op.id);
        if (idx === -1) throw new Error(`Row "${op.id}" not found`);
        const removed = cloneJson(nextDoc.payload.rows[idx]!);
        nextDoc.payload.rows.splice(idx, 1);
        inverseOps.unshift({ op: 'upsert_row', row: removed });
        break;
      }
      case 'set_field_params': {
        if (nextDoc.payload.kind !== 'field') {
          throw new Error(`Op "set_field_params" requires field payload, got "${nextDoc.payload.kind}"`);
        }
        const prev = cloneJson(nextDoc.payload.params);
        nextDoc.payload.params = { ...nextDoc.payload.params, ...op.params };
        inverseOps.unshift({ op: 'set_field_params', params: prev });
        break;
      }
      case 'upsert_field_entity': {
        if (nextDoc.payload.kind !== 'field') {
          throw new Error(`Op "upsert_field_entity" requires field payload, got "${nextDoc.payload.kind}"`);
        }
        const idx = nextDoc.payload.entities.findIndex((e) => e.id === op.entity.id);
        if (idx === -1) {
          nextDoc.payload.entities.push(cloneJson(op.entity));
        } else {
          const prev = cloneJson(nextDoc.payload.entities[idx]!);
          nextDoc.payload.entities[idx] = cloneJson(op.entity);
          inverseOps.unshift({ op: 'upsert_field_entity', entity: prev });
        }
        break;
      }
      case 'set_envelope': {
        const prevEnv = cloneJson(nextDoc.envelope);
        const revert: Record<string, unknown> = {};
        for (const k of Object.keys(op.changes)) {
          revert[k] = (prevEnv as unknown as Record<string, unknown>)[k];
        }
        nextDoc.envelope = {
          ...nextDoc.envelope,
          ...cloneJson(op.changes),
          schemaVersion: '0.1',
          id: doc.envelope.id,
          kind: doc.envelope.kind,
        };
        inverseOps.unshift({ op: 'set_envelope', changes: revert as Partial<Omit<ArtifactEnvelope, 'schemaVersion' | 'id' | 'kind'>> });
        break;
      }
      case 'set_meta': {
        const prev = cloneJson(nextDoc.envelope.meta[op.key]);
        nextDoc.envelope.meta[op.key] = cloneJson(op.value);
        inverseOps.unshift({ op: 'set_meta', key: op.key, value: prev });
        break;
      }
    }
  }

  nextDoc.envelope.time = {
    ...(nextDoc.envelope.time ?? {}),
    recordedAt: now,
  };
  if (options.observer) {
    nextDoc.envelope.observer = cloneJson(options.observer);
  }

  const afterHash = contentHash(nextDoc);
  const patchId = options.patchId ?? `p_${afterHash.slice(6, 14)}_${ops.length}`;
  return {
    nextDoc,
    inverseOps,
    receipt: {
      patchId,
      appliedAt: now,
      author: options.author,
      opCount: ops.length,
      beforeHash,
      afterHash,
      note: options.note,
    },
  };
}
