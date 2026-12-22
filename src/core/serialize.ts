/**
 * Zero-dependency deterministic JSON canonicalization and FNV-1a 64-bit content hashing.
 * Runs identically in Node.js, browsers, and edge workers.
 */

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortValue);
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    const keys = Object.keys(value as Record<string, unknown>).sort();
    for (const k of keys) {
      const v = (value as Record<string, unknown>)[k];
      if (v !== undefined) {
        out[k] = sortValue(v);
      }
    }
    return out;
  }
  return value;
}

export function canonicalStringify(value: unknown, space?: number): string {
  return JSON.stringify(sortValue(value), null, space);
}

/** Deterministic FNV-1a 64-bit hex digest (safe for content receipts & Git-friendly IDs). */
export function contentHash(value: unknown): string {
  const input = typeof value === 'string' ? value : canonicalStringify(value);
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  for (let i = 0; i < input.length; i++) {
    hash ^= BigInt(input.charCodeAt(i));
    hash = (hash * prime) & mask;
  }
  return `fnv64:${hash.toString(16).padStart(16, '0')}`;
}

export function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
