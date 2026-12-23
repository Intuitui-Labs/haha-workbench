/**
 * Domain-free Bitemporal Timeline & Change-Event contract.
 * Explicitly separates:
 *   - "world_changed": valid-time transition in the real world
 *   - "correction":    recorded-time revision ("we were wrong")
 * ZERO external runtime dependencies.
 */
import type { LocalizedText } from './visualSkin.js';

export type ChangeEventKind = 'world_changed' | 'correction';

export interface TimelineChangeEvent {
  id: string;
  kind: ChangeEventKind;
  validDate: string;
  recordedDate: string;
  targetIds?: string[];
  summary: string | LocalizedText;
  evidenceRef?: string;
}

export interface TimelineFilter {
  /** Show events whose validDate <= asOfValid (inclusive). */
  asOfValid?: string;
  /** Show events whose recordedDate <= asOfRecorded (inclusive). */
  asOfRecorded?: string;
  kind?: ChangeEventKind;
}

export function extractChangeLog(meta: Record<string, unknown> | undefined): TimelineChangeEvent[] {
  const raw = meta?.changeLog;
  if (!Array.isArray(raw)) return [];
  const out: TimelineChangeEvent[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const ev = item as Partial<TimelineChangeEvent>;
    if (
      typeof ev.id === 'string' &&
      (ev.kind === 'world_changed' || ev.kind === 'correction') &&
      typeof ev.validDate === 'string' &&
      typeof ev.recordedDate === 'string' &&
      ev.summary !== undefined
    ) {
      out.push({
        id: ev.id,
        kind: ev.kind,
        validDate: ev.validDate,
        recordedDate: ev.recordedDate,
        ...(Array.isArray(ev.targetIds) ? { targetIds: ev.targetIds.filter((x) => typeof x === 'string') } : {}),
        summary: ev.summary,
        ...(typeof ev.evidenceRef === 'string' ? { evidenceRef: ev.evidenceRef } : {}),
      });
    }
  }
  return out;
}

export function filterTimelineEvents(
  events: TimelineChangeEvent[],
  filter: TimelineFilter = {}
): TimelineChangeEvent[] {
  return events
    .filter((ev) => {
      if (filter.kind && ev.kind !== filter.kind) return false;
      if (filter.asOfValid && ev.validDate > filter.asOfValid) return false;
      if (filter.asOfRecorded && ev.recordedDate > filter.asOfRecorded) return false;
      return true;
    })
    .slice()
    .sort((a, b) => a.validDate.localeCompare(b.validDate) || a.recordedDate.localeCompare(b.recordedDate));
}

export function partitionBitemporal(events: TimelineChangeEvent[]): {
  worldChanged: TimelineChangeEvent[];
  corrections: TimelineChangeEvent[];
} {
  return {
    worldChanged: events.filter((e) => e.kind === 'world_changed'),
    corrections: events.filter((e) => e.kind === 'correction'),
  };
}
