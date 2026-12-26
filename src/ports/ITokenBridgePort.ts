/**
 * Zero-dependency hexagonal port for bidirectional design token sync
 * across DTCG JSON, CSS custom properties, Flutter Dart ThemeData, and TS source.
 */

export type TokenTargetFormat = 'dtcg' | 'css' | 'dart' | 'ts';

export interface DtcgTokenPatch {
  path: string;
  value: string | number;
  type?: 'color' | 'dimension' | 'fontFamily' | 'number';
  description?: string;
}

export interface TokenDiffEntry {
  format: TokenTargetFormat;
  file: string;
  before: string;
  after: string;
}

export interface ITokenBridgePort {
  readonly id: string;
  diff(patches: DtcgTokenPatch[]): Promise<TokenDiffEntry[]>;
  apply(patches: DtcgTokenPatch[], formats?: TokenTargetFormat[]): Promise<{ applied: TokenDiffEntry[] }>;
}
