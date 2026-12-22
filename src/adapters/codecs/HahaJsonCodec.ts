import type { AnyHahaDoc } from '../../core/payloads.js';
import { canonicalStringify } from '../../core/serialize.js';
import type { DecodeContext, ICodecPort } from '../../ports/ICodecPort.js';

export class HahaJsonCodec implements ICodecPort {
  readonly id = 'haha-json';
  readonly label = 'HAHA Model JSON';
  readonly extensions = ['.model.json', '.json'];

  canDecode(raw: string): boolean {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      return Boolean(parsed && typeof parsed === 'object' && parsed.envelope && parsed.payload);
    } catch {
      return false;
    }
  }

  decode(raw: string, context?: DecodeContext): AnyHahaDoc {
    const doc = JSON.parse(raw) as AnyHahaDoc;
    if (context?.originPath) {
      doc.envelope.source = {
        codec: this.id,
        originPath: context.originPath,
        importedAt: context.now ?? new Date().toISOString(),
      };
    }
    return doc;
  }

  encode(doc: AnyHahaDoc): string {
    return canonicalStringify(doc, 2) + '\n';
  }
}
