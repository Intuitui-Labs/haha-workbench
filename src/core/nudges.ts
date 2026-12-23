import { contentHash } from './serialize.js';

export type NudgeTargetType = 'node' | 'edge' | 'cell' | 'row' | 'entity' | 'region' | 'view' | 'doc';
export type NudgeAction = 'comment' | 'move_nudge' | 'edit_proposal' | 'question' | 'approve' | 'reject';
export type NudgeStatus = 'open' | 'addressed' | 'dismissed';

export interface NudgeTarget {
  type: NudgeTargetType;
  id: string;
  field?: string;
}

export interface NudgeReceipt {
  patchId: string;
  beforeHash?: string;
  afterHash?: string;
  resolvedBy: string;
  resolvedAt: string;
  note?: string;
}

export interface NudgeItem {
  id: string;
  target: NudgeTarget;
  action: NudgeAction;
  text: string;
  author: string;
  createdAt: string;
  status: NudgeStatus;
  hintPos?: { x: number; y: number };
  proposedValue?: unknown;
  receipt?: NudgeReceipt;
}

export interface NudgeDoc {
  schemaVersion: '0.1';
  artifactId: string;
  items: NudgeItem[];
}

export function createEmptyNudges(artifactId: string): NudgeDoc {
  return { schemaVersion: '0.1', artifactId, items: [] };
}

export function addNudge(
  doc: NudgeDoc,
  input: Omit<NudgeItem, 'id' | 'createdAt' | 'status'> & { id?: string; createdAt?: string }
): { next: NudgeDoc; item: NudgeItem } {
  const createdAt = input.createdAt ?? new Date().toISOString();
  const id = input.id ?? `ndg_${contentHash(`${input.target.type}:${input.target.id}:${input.text}:${createdAt}`).slice(6, 14)}`;
  const item: NudgeItem = {
    id,
    target: input.target,
    action: input.action,
    text: input.text,
    author: input.author,
    createdAt,
    status: 'open',
    hintPos: input.hintPos,
    proposedValue: input.proposedValue,
  };
  return {
    next: { ...doc, items: [...doc.items, item] },
    item,
  };
}

export function resolveNudge(
  doc: NudgeDoc,
  nudgeId: string,
  receipt: NudgeReceipt
): NudgeDoc {
  const found = doc.items.some((i) => i.id === nudgeId);
  if (!found) throw new Error(`Nudge "${nudgeId}" not found`);
  return {
    ...doc,
    items: doc.items.map((item) =>
      item.id === nudgeId ? { ...item, status: 'addressed', receipt } : item
    ),
  };
}

export function dismissNudge(
  doc: NudgeDoc,
  nudgeId: string,
  by: string,
  note?: string,
  now = new Date().toISOString()
): NudgeDoc {
  const found = doc.items.some((i) => i.id === nudgeId);
  if (!found) throw new Error(`Nudge "${nudgeId}" not found`);
  return {
    ...doc,
    items: doc.items.map((item) =>
      item.id === nudgeId
        ? {
            ...item,
            status: 'dismissed',
            receipt: { patchId: 'dismissed', resolvedBy: by, resolvedAt: now, note },
          }
        : item
    ),
  };
}

export function formatAgentRef(ids: string[]): string {
  return ids.map((id) => `@${id}`).join(' ');
}

export function buildNudgeBundle(doc: NudgeDoc, selectionIds: string[] = []): {
  artifactId: string;
  selectionRef: string;
  openCount: number;
  items: NudgeItem[];
} {
  const open = doc.items.filter((i) => i.status === 'open');
  return {
    artifactId: doc.artifactId,
    selectionRef: formatAgentRef(selectionIds),
    openCount: open.length,
    items: open,
  };
}

export type NudgePinShape = 'circle' | 'diamond' | 'rounded' | 'square' | 'triangle';

export interface NudgeActionMeta {
  glyph: string;
  label: string;
  motivation: string;
  shape: NudgePinShape;
}

/**
 * CVD-safe per-action visual grammar and W3C Web Annotation motivation mapping.
 * Encodes action via distinct shape + glyph (never color alone).
 */
export const NUDGE_ACTION_META: Record<NudgeAction, NudgeActionMeta> = {
  comment:       { glyph: '≡', label: 'Comment',       motivation: 'oa:commenting',  shape: 'rounded' },
  question:      { glyph: '?', label: 'Question',      motivation: 'oa:questioning', shape: 'circle' },
  edit_proposal: { glyph: '±', label: 'Edit proposal', motivation: 'oa:editing',     shape: 'diamond' },
  move_nudge:    { glyph: '↔', label: 'Move',          motivation: 'oa:editing',     shape: 'triangle' },
  approve:       { glyph: '✓', label: 'Approve',       motivation: 'oa:assessing',   shape: 'square' },
  reject:        { glyph: '×', label: 'Reject',        motivation: 'oa:assessing',   shape: 'square' },
};

/**
 * Export a NudgeDoc as offline-parseable W3C Web Annotation (oa:Annotation) JSON-LD.
 * Uses an inline @context so rdflib/pySHACL validate without network lookups.
 */
export function toWebAnnotationJsonLd(
  doc: NudgeDoc,
  baseIri = 'https://intuituilabs.dev/haha/annotations#'
): Record<string, unknown> {
  const normalizedBase = baseIri.endsWith('#') || baseIri.endsWith('/') ? baseIri : `${baseIri}#`;
  const artifactBase = `${normalizedBase.replace(/#$/, '')}/artifact/${encodeURIComponent(doc.artifactId)}`;

  return {
    '@context': {
      oa: 'http://www.w3.org/ns/oa#',
      dcterms: 'http://purl.org/dc/terms/',
      rdf: 'http://www.w3.org/1999/02/22-rdf-syntax-ns#',
      haha: 'https://intuituilabs.dev/haha/annotations#',
      'oa:motivatedBy': { '@type': '@id' },
      'oa:hasSource': { '@type': '@id' },
    },
    '@graph': doc.items.map((item) => {
      const meta = NUDGE_ACTION_META[item.action] ?? NUDGE_ACTION_META.comment;
      const targetIri = `${artifactBase}#${encodeURIComponent(item.target.type)}:${encodeURIComponent(item.target.id)}${item.target.field ? `:${encodeURIComponent(item.target.field)}` : ''}`;
      return {
        '@id': `${normalizedBase}${encodeURIComponent(item.id)}`,
        '@type': 'oa:Annotation',
        'oa:motivatedBy': meta.motivation,
        'oa:hasTarget': {
          '@id': targetIri,
          '@type': 'oa:SpecificResource',
          'oa:hasSource': artifactBase,
          'haha:targetType': item.target.type,
          'haha:targetId': item.target.id,
          ...(item.target.field ? { 'haha:targetField': item.target.field } : {}),
        },
        'oa:hasBody': {
          '@type': 'oa:TextualBody',
          'rdf:value': item.text,
          'dcterms:format': 'text/plain',
          ...(item.proposedValue !== undefined
            ? { 'haha:proposedValueJson': JSON.stringify(item.proposedValue) }
            : {}),
        },
        'dcterms:creator': item.author,
        'dcterms:created': item.createdAt,
        'haha:action': item.action,
        'haha:status': item.status,
        'haha:artifactId': doc.artifactId,
        ...(item.receipt
          ? {
              'haha:receiptPatchId': item.receipt.patchId,
              'haha:resolvedBy': item.receipt.resolvedBy,
              'haha:resolvedAt': item.receipt.resolvedAt,
              ...(item.receipt.note ? { 'haha:receiptNote': item.receipt.note } : {}),
            }
          : {}),
      };
    }),
  };
}

