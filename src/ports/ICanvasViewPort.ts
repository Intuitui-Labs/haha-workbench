import type { LayoutDoc } from '../core/envelope.js';
import type { AnyHahaDoc } from '../core/payloads.js';

export type BuiltinViewId = 'graph' | 'matrix' | 'field' | 'json';

export interface ViewSelectionEvent {
  ids: string[];
  targetType: 'node' | 'edge' | 'row' | 'cell' | 'entity';
}

export interface ICanvasViewPort {
  readonly id: string;
  readonly label: string;
  supports(doc: AnyHahaDoc): boolean;
  mount(container: HTMLElement, state: { doc: AnyHahaDoc; layout: LayoutDoc }): void;
  update(state: { doc: AnyHahaDoc; layout: LayoutDoc }): void;
  destroy(): void;
  onSelect?(cb: (sel: ViewSelectionEvent) => void): void;
}
