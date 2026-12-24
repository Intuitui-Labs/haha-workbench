export type ConfidenceLevel = 'observed' | 'surveyed' | 'estimated' | 'unknown';

export type TimeScale =
  | 'tick'
  | 'second'
  | 'minute'
  | 'hour'
  | 'day'
  | 'month'
  | 'year'
  | 'decade'
  | 'atemporal';

/**
 * 4-axis TemporalRange matching `#TemporalFrame` in `ontology/atlas.cue`:
 * - valid_time: `validFrom` / `validTo`
 * - recorded_time (provenance): `recordedAt`
 * - sim_time & delay: `simTime` / `delay`
 * - time_scale & serialOrder: `timeScale` / `serialOrder`
 */
export interface TemporalRange {
  validFrom?: string;
  validTo?: string;
  recordedAt: string;
  simTime?: number;
  delay?: number;
  timeScale?: TimeScale;
  serialOrder?: number;
}

export interface ObserverFrame {
  observerId: string;
  versionTag?: string;
  lens?: string;
  boundaryNote?: string;
}

export interface EvidenceLink {
  label: string;
  ref: string;
  note?: string;
}

export interface SourceRef {
  codec: string;
  originPath?: string;
  importedAt?: string;
  note?: string;
}

export type ArtifactKind = 'graph' | 'table' | 'field';

export interface ArtifactEnvelope {
  schemaVersion: '0.1';
  id: string;
  title: string;
  kind: ArtifactKind;
  description?: string;
  cartridges?: string[];
  tags?: string[];
  time?: TemporalRange;
  observer?: ObserverFrame;
  confidence?: ConfidenceLevel;
  evidence: EvidenceLink[];
  source?: SourceRef;
  meta: Record<string, unknown>;
}

export interface Diagnostic {
  severity: 'info' | 'warn' | 'error';
  code: string;
  message: string;
  targetId?: string;
  cartridgeId?: string;
}

export interface HahaDoc<TPayload = unknown> {
  envelope: ArtifactEnvelope;
  payload: TPayload;
}

export type PinMode = 'none' | 'pos' | 'size' | 'pos+size';

export interface LayoutNodeState {
  x: number;
  y: number;
  w?: number;
  h?: number;
  pinned: boolean;
  pinMode: PinMode;
}

export interface LayoutPoint {
  x: number;
  y: number;
}

export interface LayoutEdgeSection {
  startPoint: LayoutPoint;
  endPoint: LayoutPoint;
  bendPoints?: LayoutPoint[];
}

export interface LayoutEdgeState {
  sections?: LayoutEdgeSection[];
}

export interface LayoutDoc {
  schemaVersion: '0.1';
  artifactId: string;
  /**
   * Coordinates are stored relative to each node's parentId (or canvas origin if root).
   * This prevents nested compound groups from drifting during auto-relayout.
   */
  nodes: Record<string, LayoutNodeState>;
  /** Optional obstacle-avoiding edge routes emitted by layout adapters (e.g. ELK.js). */
  edges?: Record<string, LayoutEdgeState>;
  viewport: { x: number; y: number; zoom: number };
  updatedAt: string;
}

export function createEmptyLayout(artifactId: string, now = new Date().toISOString()): LayoutDoc {
  return {
    schemaVersion: '0.1',
    artifactId,
    nodes: {},
    viewport: { x: 0, y: 0, zoom: 1 },
    updatedAt: now,
  };
}
