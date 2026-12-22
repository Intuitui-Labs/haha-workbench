import type { AnyHahaDoc, GraphEdge, GraphNode } from '../../core/payloads.js';
import type { DecodeContext, ICodecPort } from '../../ports/ICodecPort.js';

interface JsonCanvasNode {
  id: string;
  type: 'text' | 'file' | 'link' | 'group';
  x: number;
  y: number;
  width: number;
  height: number;
  text?: string;
  file?: string;
  url?: string;
  label?: string;
  color?: string;
}

interface JsonCanvasEdge {
  id: string;
  fromNode: string;
  toNode: string;
  fromSide?: 'top' | 'right' | 'bottom' | 'left';
  toSide?: 'top' | 'right' | 'bottom' | 'left';
  label?: string;
}

interface JsonCanvasFile {
  nodes: JsonCanvasNode[];
  edges: JsonCanvasEdge[];
}

/** Bidirectional JSON Canvas (.canvas, MIT open spec) codec. */
export class JsonCanvasCodec implements ICodecPort {
  readonly id = 'json-canvas';
  readonly label = 'JSON Canvas (.canvas)';
  readonly extensions = ['.canvas'];

  canDecode(raw: string, context?: DecodeContext): boolean {
    if (context?.originPath?.endsWith('.canvas')) return true;
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      return (
        Array.isArray(parsed.nodes) &&
        Array.isArray(parsed.edges) &&
        !parsed.envelope &&
        (parsed.edges.length === 0 || 'fromNode' in (parsed.edges[0] as object))
      );
    } catch {
      return false;
    }
  }

  decode(raw: string, context?: DecodeContext): AnyHahaDoc {
    const parsed = JSON.parse(raw) as JsonCanvasFile;
    const now = context?.now ?? new Date().toISOString();
    const nodes: GraphNode[] = (parsed.nodes ?? []).map((n) => ({
      id: n.id,
      kind: n.type === 'group' ? 'generic:group' : `canvas:${n.type}`,
      label: n.label ?? n.text ?? n.file ?? n.url ?? n.id,
      meta: { x: n.x, y: n.y, w: n.width, h: n.height, color: n.color, url: n.url, file: n.file },
    }));
    const edges: GraphEdge[] = (parsed.edges ?? []).map((e) => ({
      id: e.id,
      from: e.fromNode,
      to: e.toNode,
      label: e.label,
      kind: 'generic:link',
    }));
    return {
      envelope: {
        schemaVersion: '0.1',
        id: context?.id ?? 'imported-canvas',
        title: context?.title ?? 'Imported JSON Canvas',
        kind: 'graph',
        cartridges: ['generic'],
        time: { recordedAt: now },
        evidence: [],
        source: { codec: this.id, originPath: context?.originPath, importedAt: now },
        meta: {},
      },
      payload: { kind: 'graph', nodes, edges },
    };
  }

  encode(doc: AnyHahaDoc): string {
    if (doc.payload.kind !== 'graph') {
      throw new Error(`JsonCanvasCodec only encodes graph docs, got "${doc.payload.kind}"`);
    }
    const cols = Math.max(1, Math.ceil(Math.sqrt(doc.payload.nodes.length)));
    const nodes: JsonCanvasNode[] = doc.payload.nodes.map((n, idx) => {
      const m = n.meta ?? {};
      const x = typeof m.x === 'number' ? m.x : (idx % cols) * 280;
      const y = typeof m.y === 'number' ? m.y : Math.floor(idx / cols) * 140;
      return {
        id: n.id,
        type: n.kind === 'generic:group' ? 'group' : 'text',
        x,
        y,
        width: typeof m.w === 'number' ? m.w : 220,
        height: typeof m.h === 'number' ? m.h : 80,
        text: n.label,
      };
    });
    const edges: JsonCanvasEdge[] = doc.payload.edges.map((e) => ({
      id: e.id,
      fromNode: e.from,
      toNode: e.to,
      label: e.label,
    }));
    return JSON.stringify({ nodes, edges }, null, 2) + '\n';
  }
}
