import type { LayoutDoc } from '../core/envelope.js';
import type { GraphPayload } from '../core/payloads.js';

export interface LayoutOptions {
  direction?: 'RIGHT' | 'DOWN';
  nodeSpacing?: number;
  layerSpacing?: number;
  defaultWidth?: number;
  defaultHeight?: number;
  now?: string;
}

export interface ILayoutPort {
  readonly name: string;
  computeLayout(
    artifactId: string,
    graph: GraphPayload,
    current?: LayoutDoc | null,
    options?: LayoutOptions
  ): Promise<LayoutDoc>;
}
