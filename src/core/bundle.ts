/**
 * Zero-dependency WorkspaceBundle contract linking multiple HahaDocs
 * (Graph | Table | Field) over shared canonical entity IDs.
 */
import type { AnyHahaDoc, GraphEdge, GraphNode, TableRow } from './payloads.js';
import { extractChangeLog, filterTimelineEvents, type TimelineChangeEvent, type TimelineFilter } from './timeline.js';

export type BundleLinkRelation =
  | 'describes'
  | 'aggregates'
  | 'measures'
  | 'constrains'
  | 'aligns_to'
  | 'compares';

export interface BundleStandardRef {
  name: string;
  version?: string;
  url?: string;
  evidenceKind: 'primary_source_read' | 'secondary_only' | 'unverified_seed';
  note?: string;
}

export interface BundleLinkRef {
  fromDocId: string;
  fromId: string;
  toDocId: string;
  toId: string;
  relation: BundleLinkRelation;
  note?: string;
}

export interface WorkspaceBundle {
  schemaVersion: '0.1';
  id: string;
  title: string;
  description?: string;
  standards?: BundleStandardRef[];
  docs: AnyHahaDoc[];
  links: BundleLinkRef[];
  meta?: Record<string, unknown>;
}

export interface BundleValidationResult {
  ok: boolean;
  errors: string[];
  checkedLinks: number;
}

function collectDocEntityIds(doc: AnyHahaDoc): Set<string> {
  const ids = new Set<string>([doc.envelope.id]);
  if (doc.payload.kind === 'graph') {
    for (const n of doc.payload.nodes) ids.add(n.id);
    for (const e of doc.payload.edges) ids.add(e.id);
  } else if (doc.payload.kind === 'table') {
    for (const r of doc.payload.rows) ids.add(r.id);
  } else if (doc.payload.kind === 'field') {
    for (const ent of doc.payload.entities) ids.add(ent.id);
  }
  return ids;
}

/** Verifies every BundleLinkRef resolves to real doc and entity IDs inside the bundle. */
export function validateBundleLinks(bundle: WorkspaceBundle): BundleValidationResult {
  const errors: string[] = [];
  const docIds = new Map<string, Set<string>>();
  for (const doc of bundle.docs) {
    if (docIds.has(doc.envelope.id)) {
      errors.push(`Duplicate doc id "${doc.envelope.id}" inside bundle "${bundle.id}".`);
    }
    docIds.set(doc.envelope.id, collectDocEntityIds(doc));
  }

  for (const link of bundle.links) {
    const src = docIds.get(link.fromDocId);
    if (!src) {
      errors.push(`Dangling link source doc "${link.fromDocId}" (fromId="${link.fromId}").`);
    } else if (!src.has(link.fromId)) {
      errors.push(`Dangling link source entity "${link.fromId}" in doc "${link.fromDocId}".`);
    }

    const dst = docIds.get(link.toDocId);
    if (!dst) {
      errors.push(`Dangling link target doc "${link.toDocId}" (toId="${link.toId}").`);
    } else if (!dst.has(link.toId)) {
      errors.push(`Dangling link target entity "${link.toId}" in doc "${link.toDocId}".`);
    }
  }

  return { ok: errors.length === 0, errors, checkedLinks: bundle.links.length };
}

export interface BundleEntityMatch {
  entityId: string;
  nodes: Array<{ docId: string; node: GraphNode }>;
  edges: Array<{ docId: string; edge: GraphEdge }>;
  rows: Array<{ docId: string; row: TableRow }>;
  links: BundleLinkRef[];
}

/** Cross-artifact query returning every node, edge, row, and link referencing entityId. */
export function queryBundleByEntity(bundle: WorkspaceBundle, entityId: string): BundleEntityMatch {
  const nodes: BundleEntityMatch['nodes'] = [];
  const edges: BundleEntityMatch['edges'] = [];
  const rows: BundleEntityMatch['rows'] = [];

  for (const doc of bundle.docs) {
    if (doc.payload.kind === 'graph') {
      for (const node of doc.payload.nodes) {
        if (node.id === entityId) nodes.push({ docId: doc.envelope.id, node });
      }
      for (const edge of doc.payload.edges) {
        if (edge.id === entityId || edge.from === entityId || edge.to === entityId) {
          edges.push({ docId: doc.envelope.id, edge });
        }
      }
    } else if (doc.payload.kind === 'table') {
      for (const row of doc.payload.rows) {
        if (row.id === entityId) rows.push({ docId: doc.envelope.id, row });
      }
    }
  }

  const links = bundle.links.filter((l) => l.fromId === entityId || l.toId === entityId);
  return { entityId, nodes, edges, rows, links };
}

/** Collects and filters bitemporal changeLog events across every doc in the bundle. */
export function sliceBundleByTime(
  bundle: WorkspaceBundle,
  filter: TimelineFilter = {}
): Array<{ docId: string; event: TimelineChangeEvent }> {
  const all: Array<{ docId: string; event: TimelineChangeEvent }> = [];
  for (const doc of bundle.docs) {
    const events = filterTimelineEvents(extractChangeLog(doc.envelope.meta), filter);
    for (const event of events) {
      all.push({ docId: doc.envelope.id, event });
    }
  }
  return all.sort(
    (a, b) =>
      a.event.validDate.localeCompare(b.event.validDate) ||
      a.event.recordedDate.localeCompare(b.event.recordedDate)
  );
}
