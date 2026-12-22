import type { Diagnostic } from '../../core/envelope.js';
import { GRAPH_DOM_SCALE_THRESHOLD, isGraphDoc, type AnyHahaDoc } from '../../core/payloads.js';
import type { HahaCartridge } from '../../core/registry.js';

export function validateGeneric(doc: AnyHahaDoc): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  if (isGraphDoc(doc)) {
    const ids = new Set(doc.payload.nodes.map((n) => n.id));
    for (const edge of doc.payload.edges) {
      if (!ids.has(edge.from)) {
        diagnostics.push({
          severity: 'error',
          code: 'generic:dangling_from',
          message: `Edge "${edge.id}" references missing source node "${edge.from}"`,
          targetId: edge.id,
        });
      }
      if (!ids.has(edge.to)) {
        diagnostics.push({
          severity: 'error',
          code: 'generic:dangling_to',
          message: `Edge "${edge.id}" references missing target node "${edge.to}"`,
          targetId: edge.id,
        });
      }
    }
    for (const node of doc.payload.nodes) {
      if (node.parentId && !ids.has(node.parentId)) {
        diagnostics.push({
          severity: 'warn',
          code: 'generic:orphan_parent',
          message: `Node "${node.id}" has missing parentId "${node.parentId}"`,
          targetId: node.id,
        });
      }
    }
    if (doc.payload.nodes.length > GRAPH_DOM_SCALE_THRESHOLD) {
      diagnostics.push({
        severity: 'info',
        code: 'generic:scale_hint',
        message: `Graph has ${doc.payload.nodes.length} nodes (>${GRAPH_DOM_SCALE_THRESHOLD}); Matrix/Table view recommended over DOM graph.`,
      });
    }
  }
  return diagnostics;
}

export const genericCartridge: HahaCartridge = {
  id: 'generic',
  label: 'Generic Fallback',
  version: '0.1.0',
  description: 'Always-on domain-free fallback module for Graph, Table/Relation, and Field/State artifacts.',
  handlesKinds: ['graph', 'table', 'field'],
  validate: validateGeneric,
};
