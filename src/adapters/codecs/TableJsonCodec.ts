import type { AnyHahaDoc, TableColumn, TableColumnType, TableRow } from '../../core/payloads.js';
import type { DecodeContext, ICodecPort } from '../../ports/ICodecPort.js';

function inferType(values: unknown[]): TableColumnType {
  const nonNull = values.filter((v) => v !== null && v !== undefined);
  if (nonNull.length === 0) return 'string';
  if (nonNull.every((v) => typeof v === 'boolean')) return 'boolean';
  if (nonNull.every((v) => typeof v === 'number')) return 'number';
  if (nonNull.every((v) => v === 0 || v === 1)) return 'set';
  if (nonNull.some((v) => typeof v === 'object')) return 'json';
  return 'string';
}

/**
 * Generic JSON array <-> TablePayload codec.
 * Lets any flat dataset, eval output, or report open straight inside HAHA without building a one-off HTML dashboard.
 */
export class TableJsonCodec implements ICodecPort {
  readonly id = 'table-json';
  readonly label = 'Tabular JSON Array';
  readonly extensions = ['.table.json', '.json'];

  canDecode(raw: string): boolean {
    try {
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) && (parsed.length === 0 || (typeof parsed[0] === 'object' && parsed[0] !== null));
    } catch {
      return false;
    }
  }

  decode(raw: string, context?: DecodeContext): AnyHahaDoc {
    const arr = JSON.parse(raw) as Array<Record<string, unknown>>;
    const now = context?.now ?? new Date().toISOString();
    const keySet = new Set<string>();
    for (const item of arr) {
      for (const k of Object.keys(item)) keySet.add(k);
    }
    const keys = [...keySet];
    const columns: TableColumn[] = keys.map((key) => ({
      key,
      label: key,
      type: inferType(arr.map((r) => r[key])),
      role: key === 'id' ? 'id' : 'metric',
    }));
    const rows: TableRow[] = arr.map((item, idx) => ({
      id: typeof item.id === 'string' && item.id ? item.id : `row_${idx + 1}`,
      cells: { ...item },
    }));

    return {
      envelope: {
        schemaVersion: '0.1',
        id: context?.id ?? 'imported-table',
        title: context?.title ?? 'Imported Table Dataset',
        kind: 'table',
        cartridges: ['generic'],
        time: { recordedAt: now },
        evidence: [],
        source: { codec: this.id, originPath: context?.originPath, importedAt: now },
        meta: {},
      },
      payload: { kind: 'table', columns, rows },
    };
  }

  encode(doc: AnyHahaDoc): string {
    if (doc.payload.kind !== 'table') {
      throw new Error(`TableJsonCodec only encodes table docs, got "${doc.payload.kind}"`);
    }
    return JSON.stringify(
      doc.payload.rows.map((r) => ({ id: r.id, ...r.cells })),
      null,
      2
    ) + '\n';
  }
}
