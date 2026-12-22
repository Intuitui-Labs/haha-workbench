import type { AnyHahaDoc } from '../core/payloads.js';

export interface DecodeContext {
  originPath?: string;
  id?: string;
  title?: string;
  now?: string;
}

export interface ICodecPort {
  readonly id: string;
  readonly label: string;
  readonly extensions: string[];
  canDecode(raw: string, context?: DecodeContext): boolean;
  decode(raw: string, context?: DecodeContext): AnyHahaDoc;
  encode?(doc: AnyHahaDoc): string;
}
