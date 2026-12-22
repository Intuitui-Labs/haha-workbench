import type { AnyHahaDoc } from '../../core/payloads.js';
import type { ISchemaValidator, SchemaValidationIssue, SchemaValidationResult } from '../../ports/ISchemaValidator.js';

/**
 * Zero-dependency structural validator for HahaDoc envelopes & payloads.
 * Proves the ISchemaValidator port works with zero external validation library.
 */
export class PureSchemaAdapter implements ISchemaValidator<AnyHahaDoc> {
  readonly vendor = 'haha-pure';

  validate(input: unknown): SchemaValidationResult<AnyHahaDoc> {
    const issues: SchemaValidationIssue[] = [];
    if (!input || typeof input !== 'object') {
      return { ok: false, issues: [{ path: '', message: 'Document must be an object' }] };
    }
    const obj = input as Record<string, unknown>;
    const env = obj.envelope as Record<string, unknown> | undefined;
    const payload = obj.payload as Record<string, unknown> | undefined;

    if (!env || typeof env !== 'object') {
      issues.push({ path: 'envelope', message: 'Missing envelope object' });
    } else {
      if (env.schemaVersion !== '0.1') {
        issues.push({ path: 'envelope.schemaVersion', message: 'Expected schemaVersion "0.1"' });
      }
      if (typeof env.id !== 'string' || env.id.trim().length === 0) {
        issues.push({ path: 'envelope.id', message: 'envelope.id must be a non-empty string' });
      }
      if (typeof env.title !== 'string' || env.title.trim().length === 0) {
        issues.push({ path: 'envelope.title', message: 'envelope.title must be a non-empty string' });
      }
      if (env.kind !== 'graph' && env.kind !== 'table' && env.kind !== 'field') {
        issues.push({ path: 'envelope.kind', message: 'envelope.kind must be "graph", "table", or "field"' });
      }
      if (!Array.isArray(env.evidence)) {
        issues.push({ path: 'envelope.evidence', message: 'envelope.evidence must be an array' });
      }
    }

    if (!payload || typeof payload !== 'object') {
      issues.push({ path: 'payload', message: 'Missing payload object' });
    } else {
      if (env && payload.kind !== env.kind) {
        issues.push({ path: 'payload.kind', message: `payload.kind "${String(payload.kind)}" does not match envelope.kind "${String(env.kind)}"` });
      }
      if (payload.kind === 'graph') {
        if (!Array.isArray(payload.nodes)) issues.push({ path: 'payload.nodes', message: 'graph payload requires nodes[]' });
        if (!Array.isArray(payload.edges)) issues.push({ path: 'payload.edges', message: 'graph payload requires edges[]' });
        if (Array.isArray(payload.nodes)) {
          const seen = new Set<string>();
          payload.nodes.forEach((n, idx) => {
            const node = n as Record<string, unknown>;
            if (!node || typeof node.id !== 'string' || !node.id) {
              issues.push({ path: `payload.nodes[${idx}].id`, message: 'Node id must be a non-empty string' });
            } else if (seen.has(node.id)) {
              issues.push({ path: `payload.nodes[${idx}].id`, message: `Duplicate node id "${node.id}"` });
            } else {
              seen.add(node.id);
            }
          });
          if (Array.isArray(payload.edges)) {
            payload.edges.forEach((e, idx) => {
              const edge = e as Record<string, unknown>;
              if (!edge || typeof edge.id !== 'string') {
                issues.push({ path: `payload.edges[${idx}].id`, message: 'Edge id must be a string' });
              }
              if (typeof edge?.from === 'string' && !seen.has(edge.from)) {
                issues.push({ path: `payload.edges[${idx}].from`, message: `Unknown source node "${edge.from}"` });
              }
              if (typeof edge?.to === 'string' && !seen.has(edge.to)) {
                issues.push({ path: `payload.edges[${idx}].to`, message: `Unknown target node "${edge.to}"` });
              }
            });
          }
        }
      } else if (payload.kind === 'table') {
        if (!Array.isArray(payload.columns)) issues.push({ path: 'payload.columns', message: 'table payload requires columns[]' });
        if (!Array.isArray(payload.rows)) issues.push({ path: 'payload.rows', message: 'table payload requires rows[]' });
      } else if (payload.kind === 'field') {
        if (typeof payload.model !== 'string' || !payload.model) {
          issues.push({ path: 'payload.model', message: 'field payload requires model string' });
        }
        if (!payload.params || typeof payload.params !== 'object') {
          issues.push({ path: 'payload.params', message: 'field payload requires params record' });
        }
        if (!Array.isArray(payload.entities)) {
          issues.push({ path: 'payload.entities', message: 'field payload requires entities[]' });
        }
      } else {
        issues.push({ path: 'payload.kind', message: 'payload.kind must be "graph", "table", or "field"' });
      }
    }

    if (issues.length > 0) {
      return { ok: false, issues };
    }
    return { ok: true, value: input as AnyHahaDoc, issues: [] };
  }
}
