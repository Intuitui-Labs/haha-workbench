import type { DecodeContext, ICodecPort } from '../../ports/ICodecPort.js';
import { CsvCodec } from './CsvCodec.js';
import { HahaJsonCodec } from './HahaJsonCodec.js';
import { JsonCanvasCodec } from './JsonCanvasCodec.js';
import { MermaidCodec } from './MermaidCodec.js';
import { PlacidImportCodec } from './PlacidImportCodec.js';
import { TableJsonCodec } from './TableJsonCodec.js';
import { YamlOntologyCodec } from './YamlOntologyCodec.js';

export * from './CsvCodec.js';
export * from './HahaJsonCodec.js';
export * from './JsonCanvasCodec.js';
export * from './MermaidCodec.js';
export * from './TableJsonCodec.js';
export * from './PlacidImportCodec.js';
export * from './YamlOntologyCodec.js';

export function createDefaultCodecs(): ICodecPort[] {
  return [
    new HahaJsonCodec(),
    new JsonCanvasCodec(),
    new PlacidImportCodec(),
    new YamlOntologyCodec(),
    new TableJsonCodec(),
    new CsvCodec(),
    new MermaidCodec(),
  ];
}

export function detectCodec(raw: string, codecs: ICodecPort[], context?: DecodeContext): ICodecPort | undefined {
  return codecs.find((c) => c.canDecode(raw, context));
}
