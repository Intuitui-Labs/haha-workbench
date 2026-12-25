import type { AnyHahaDoc, TableColumn, TableColumnType, TablePayload, TableRow } from '../../core/payloads.js';
import type { DecodeContext, ICodecPort } from '../../ports/ICodecPort.js';

/**
 * Parse RFC 4180 CSV/TSV into string matrices without external dependencies.
 * Handles UTF-8 (incl. Sinhala/Tamil), quoted commas/newlines, and escaped quotes ("").
 */
export function parseDelimited(raw: string, delimiter: ',' | '\t' = ','): string[][] {
  const input = raw.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (input[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === ''));
}

function escapeCsvCell(value: unknown, delimiter: ',' | '\t' = ','): string {
  if (value === null || value === undefined) return '';
  const str = typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (str.includes(delimiter) || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const MISSING_CELL_TOKENS = new Set(['', 'null', 'na', 'n/a', 'unknown', '?']);

function parseCellValue(raw: string): unknown {
  const trimmed = raw.trim();
  if (MISSING_CELL_TOKENS.has(trimmed.toLowerCase())) return null;
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (/^-?(?:\d+|\d*\.\d+)$/.test(trimmed)) {
    const num = Number(trimmed);
    if (Number.isFinite(num)) return num;
  }
  return raw;
}

function inferColumnType(values: unknown[]): TableColumnType {
  const nonNull = values.filter((v) => v !== null && v !== undefined);
  if (nonNull.length === 0) return 'string';
  if (nonNull.every((v) => v === 0 || v === 1)) return 'set';
  if (nonNull.every((v) => typeof v === 'boolean')) return 'boolean';
  if (nonNull.every((v) => typeof v === 'number')) return 'number';
  return 'string';
}

export class CsvCodec implements ICodecPort {
  readonly id = 'csv';
  readonly label = 'CSV / TSV Table';
  readonly extensions = ['.csv', '.tsv'];

  canDecode(raw: string, context?: DecodeContext): boolean {
    const ext = context?.originPath?.toLowerCase() ?? '';
    if (ext.endsWith('.csv') || ext.endsWith('.tsv')) return true;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('{') || trimmed.startsWith('[') || trimmed.startsWith('flowchart') || trimmed.startsWith('graph ')) {
      return false;
    }
    const lines = trimmed.split(/\r?\n/);
    if (lines.length < 2) return false;
    const first = lines[0]!;
    return first.includes(',') || first.includes('\t');
  }

  decode(raw: string, context?: DecodeContext): AnyHahaDoc {
    const ext = context?.originPath?.toLowerCase() ?? '';
    const firstLine = raw.split(/\r?\n/, 1)[0] ?? '';
    const delimiter: ',' | '\t' =
      ext.endsWith('.tsv') || (!firstLine.includes(',') && firstLine.includes('\t')) ? '\t' : ',';

    const matrix = parseDelimited(raw, delimiter);
    if (matrix.length === 0) {
      throw new Error('CSV input is empty — expected a header row and at least one data row.');
    }

    const headers = matrix[0]!.map((h, i) => (h.trim() ? h.trim() : `col_${i + 1}`));
    const idIdx = headers.findIndex((h) => h.toLowerCase() === 'id' || h.toLowerCase().endsWith('id'));
    const dataRows = matrix.slice(1);

    const colValues: unknown[][] = headers.map(() => []);
    const rows: TableRow[] = dataRows.map((cells, rIdx) => {
      const record: Record<string, unknown> = {};
      headers.forEach((h, cIdx) => {
        const parsed = parseCellValue(cells[cIdx] ?? '');
        record[h] = parsed;
        colValues[cIdx]!.push(parsed);
      });
      const rawId = idIdx >= 0 ? record[headers[idIdx]!] : undefined;
      const id = typeof rawId === 'string' && rawId.trim() ? rawId.trim() : rawId !== null && rawId !== undefined ? String(rawId) : `row_${rIdx + 1}`;
      return { id, cells: record };
    });

    const columns: TableColumn[] = headers.map((h, i) => {
      const type = inferColumnType(colValues[i]!);
      const role: TableColumn['role'] = i === idIdx ? 'id' : undefined;
      return { key: h, label: h, type, ...(role ? { role } : {}) };
    });

    const payload: TablePayload = { kind: 'table', columns, rows };
    return {
      envelope: {
        schemaVersion: '0.1',
        id: context?.id ?? `csv:${context?.originPath?.split(/[\\/]/).pop()?.replace(/\.[^.]+$/, '') ?? 'table'}`,
        title: context?.title ?? (context?.originPath ? context.originPath.split(/[\\/]/).pop()! : 'Imported CSV Table'),
        kind: 'table',
        confidence: 'unknown',
        source: {
          codec: this.id,
          originPath: context?.originPath,
          importedAt: context?.now ?? new Date().toISOString(),
        },
        time: { recordedAt: context?.now ?? new Date().toISOString() },
        evidence: [],
        meta: {},
      },
      payload,
    };
  }

  encode(doc: AnyHahaDoc): string {
    if (doc.payload.kind !== 'table') {
      throw new Error(`CsvCodec.encode requires a table payload, got "${doc.payload.kind}".`);
    }
    const headers = doc.payload.columns.map((c) => c.key);
    const lines = [headers.map((h) => escapeCsvCell(h)).join(',')];
    for (const row of doc.payload.rows) {
      lines.push(headers.map((h) => escapeCsvCell(row.cells[h])).join(','));
    }
    return `${lines.join('\n')}\n`;
  }
}
