import type { ConfidenceLevel, EvidenceLink, HahaDoc, ObserverFrame, TemporalRange } from './envelope.js';

export type PortSide = 'l' | 'r' | 't' | 'b';

export interface GraphPort {
  id: string;
  side?: PortSide;
  role?: string;
  label?: string;
}

export type NodeArchetype =
  | 'container'
  | 'entity'
  | 'relator'
  | 'stock'
  | 'flow'
  | 'atom'
  | 'rule'
  | 'enum'
  | 'slot';

export type EdgeSemantic =
  | 'inherits'
  | 'part_of'
  | 'defines'
  | 'constrains'
  | 'derives'
  | 'depends_on'
  | 'governs'
  | 'relates'
  | 'coarse_grains_to';

export interface GraphNode {
  id: string;
  kind: string;
  label: string;
  subtitle?: string;
  parentId?: string;
  ports?: GraphPort[];
  /** Optional hierarchical depth: 0 = macro container/rung, 1 = meso entity/holon, 2 = micro atom/slot. */
  level?: number;
  archetype?: NodeArchetype;
  collapsed?: boolean;
  /** Optional relative importance/size weight (e.g. child count or degree). */
  weight?: number;
  meta?: Record<string, unknown>;
  time?: TemporalRange;
  observer?: ObserverFrame;
  confidence?: ConfidenceLevel;
  evidence?: EvidenceLink[];
}

export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  fromPort?: string;
  toPort?: string;
  kind?: string;
  label?: string;
  /** Optional typed directed edge grammar (distinct SVG markers & routing). */
  semantic?: EdgeSemantic;
  directed?: boolean;
  bidir?: boolean;
  cardinality?: string;
  value?: number;
  unit?: string;
  meta?: Record<string, unknown>;
  confidence?: ConfidenceLevel;
  observer?: ObserverFrame;
}

export type GraphArrangement = 'dag-lr' | 'dag-tb' | 'nested' | 'swimlanes' | 'matrix';

export interface GraphPayload {
  kind: 'graph';
  nodes: GraphNode[];
  edges: GraphEdge[];
  suggestedView?: 'graph' | 'matrix';
  arrangement?: GraphArrangement;
}

export type TableColumnType = 'string' | 'number' | 'boolean' | 'set' | 'json';

export interface TableColumn {
  key: string;
  label: string;
  type: TableColumnType;
  role?: 'id' | 'condition' | 'outcome' | 'metric' | 'note';
}

export interface TableRow {
  id: string;
  cells: Record<string, unknown>;
  meta?: Record<string, unknown>;
}

export interface TablePayload {
  kind: 'table';
  columns: TableColumn[];
  rows: TableRow[];
  matrixMode?: boolean;
}

export interface FieldEntity {
  id: string;
  label?: string;
  x?: number;
  y?: number;
  phase?: number;
  omega?: number;
  meta?: Record<string, unknown>;
}

export interface FieldPayload {
  kind: 'field';
  model: string;
  params: Record<string, number>;
  t: number;
  entities: FieldEntity[];
  meta?: Record<string, unknown>;
}

export type AnyPayload = GraphPayload | TablePayload | FieldPayload;
export type AnyHahaDoc = HahaDoc<AnyPayload>;

export function isGraphDoc(doc: AnyHahaDoc): doc is HahaDoc<GraphPayload> {
  return doc.payload.kind === 'graph';
}

export function isTableDoc(doc: AnyHahaDoc): doc is HahaDoc<TablePayload> {
  return doc.payload.kind === 'table';
}

export function isFieldDoc(doc: AnyHahaDoc): doc is HahaDoc<FieldPayload> {
  return doc.payload.kind === 'field';
}

/**
 * Scale-tier guardrail learned from Placid's 4,641-node React Flow ceiling:
 * interactive DOM graphs stay crisp below ~300 nodes; larger graphs should route to Matrix/Table.
 */
export const GRAPH_DOM_SCALE_THRESHOLD = 300;

export function recommendedViewForDoc(doc: AnyHahaDoc): 'graph' | 'matrix' | 'field' {
  if (doc.payload.kind === 'table') return 'matrix';
  if (doc.payload.kind === 'field') return 'field';
  if (doc.payload.suggestedView === 'matrix') return 'matrix';
  return doc.payload.nodes.length > GRAPH_DOM_SCALE_THRESHOLD ? 'matrix' : 'graph';
}
