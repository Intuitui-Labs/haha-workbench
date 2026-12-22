import type { AnyHahaDoc } from './payloads.js';
import { canonicalStringify } from './serialize.js';

export interface EntityDelta {
  id: string;
  status: 'added' | 'removed' | 'modified';
  changedFields?: string[];
}

export interface DocDiff {
  artifactId: string;
  envelopeChanged: string[];
  nodes: EntityDelta[];
  edges: EntityDelta[];
  rows: EntityDelta[];
  paramsChanged: string[];
  hasChanges: boolean;
}

function changedKeys(a: Record<string, unknown>, b: Record<string, unknown>): string[] {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const changed: string[] = [];
  for (const k of [...keys].sort()) {
    if (canonicalStringify(a[k]) !== canonicalStringify(b[k])) {
      changed.push(k);
    }
  }
  return changed;
}

function diffById(
  baseItems: Array<{ id: string }>,
  nextItems: Array<{ id: string }>
): EntityDelta[] {
  const baseMap = new Map(baseItems.map((item) => [item.id, item]));
  const nextMap = new Map(nextItems.map((item) => [item.id, item]));
  const allIds = [...new Set([...baseMap.keys(), ...nextMap.keys()])].sort();
  const out: EntityDelta[] = [];

  for (const id of allIds) {
    const a = baseMap.get(id);
    const b = nextMap.get(id);
    if (!a && b) {
      out.push({ id, status: 'added' });
    } else if (a && !b) {
      out.push({ id, status: 'removed' });
    } else if (a && b) {
      const fields = changedKeys(a as unknown as Record<string, unknown>, b as unknown as Record<string, unknown>);
      if (fields.length > 0) {
        out.push({ id, status: 'modified', changedFields: fields });
      }
    }
  }
  return out;
}

export function diffDocs(base: AnyHahaDoc, next: AnyHahaDoc): DocDiff {
  const envelopeChanged = changedKeys(
    base.envelope as unknown as Record<string, unknown>,
    next.envelope as unknown as Record<string, unknown>
  );

  const nodes =
    base.payload.kind === 'graph' && next.payload.kind === 'graph'
      ? diffById(base.payload.nodes, next.payload.nodes)
      : [];
  const edges =
    base.payload.kind === 'graph' && next.payload.kind === 'graph'
      ? diffById(base.payload.edges, next.payload.edges)
      : [];
  const rows =
    base.payload.kind === 'table' && next.payload.kind === 'table'
      ? diffById(base.payload.rows, next.payload.rows)
      : [];
  const paramsChanged =
    base.payload.kind === 'field' && next.payload.kind === 'field'
      ? changedKeys(base.payload.params, next.payload.params)
      : [];

  return {
    artifactId: next.envelope.id,
    envelopeChanged,
    nodes,
    edges,
    rows,
    paramsChanged,
    hasChanges:
      envelopeChanged.length > 0 ||
      nodes.length > 0 ||
      edges.length > 0 ||
      rows.length > 0 ||
      paramsChanged.length > 0,
  };
}
