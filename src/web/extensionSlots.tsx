/**
 * Framework-level UI slot registry decoupling App.tsx & TrayPanel.tsx from
 * optional/external workbench internals. Any extension (built-in or external repo)
 * can contribute inspector cards without modifying the host shell.
 */

import type { ReactNode } from 'react';
import { isGraphDoc, type AnyHahaDoc } from '../core/payloads.js';
import type { BlastRadiusResult } from '../cartridges/placid-sdlc/index.js';
import { Card, SectionHeading } from './components/ui.js';

export interface InspectorSlotContext {
  doc: AnyHahaDoc;
  selectedIds: string[];
  enabledModules: string[];
}

export interface InspectorPanelSlot {
  id: string;
  extensionId: string;
  order: number;
  render(ctx: InspectorSlotContext): ReactNode;
}

export type BlastRadiusFn = (graph: Extract<AnyHahaDoc, { payload: { nodes: unknown[] } }>['payload'], centerId: string, maxHops?: number) => BlastRadiusResult;

/**
 * Dynamically creates the optional Placid Blast Radius inspector slot.
 * Because `placid-sdlc` is imported lazily inside `loadPlacidInspectorSlot()`,
 * core UI shells (App.tsx, TrayPanel.tsx) carry ZERO static runtime imports of placid.
 */
export async function loadPlacidInspectorSlot(): Promise<InspectorPanelSlot> {
  const { queryBlastRadius } = await import('../cartridges/placid-sdlc/index.js');
  return {
    id: 'placid:blast-radius',
    extensionId: 'placid',
    order: 10,
    render({ doc, selectedIds, enabledModules }) {
      if (!enabledModules.includes('placid-sdlc') || !isGraphDoc(doc) || !selectedIds[0]) {
        return null;
      }
      const result = queryBlastRadius(doc.payload, selectedIds[0], 2);
      return (
        <Card tone="info">
          <SectionHeading>
            Blast Radius (2-hop): <code>@{result.centerId}</code>
          </SectionHeading>
          <div className="ui-muted">
            Upstream ({result.upstream.length}): {result.upstream.map((u) => u.id).join(', ') || 'none'}
          </div>
          <div className="ui-muted">
            Downstream ({result.downstream.length}): {result.downstream.map((d) => d.id).join(', ') || 'none'}
          </div>
        </Card>
      );
    },
  };
}

export function sortInspectorSlots(slots: InspectorPanelSlot[]): InspectorPanelSlot[] {
  return [...slots].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}
