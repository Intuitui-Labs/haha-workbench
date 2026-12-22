import type { Diagnostic } from './envelope.js';
import type { AnyHahaDoc } from './payloads.js';
import type { ICodecPort } from '../ports/ICodecPort.js';
import type { IRuntimePort } from '../ports/IRuntimePort.js';
import type { ISchemaValidator } from '../ports/ISchemaValidator.js';

export interface CartridgeMcpToolSpec {
  name: string;
  description: string;
  inputDescription: string;
  execute(doc: AnyHahaDoc, args: Record<string, unknown>): Promise<{ doc?: AnyHahaDoc; result: unknown }> | { doc?: AnyHahaDoc; result: unknown };
}

export interface HahaCartridge {
  id: string;
  label: string;
  version: string;
  description: string;
  /** Optional kinds handled by this cartridge (e.g. "cybernetics-frame", "qca-sets"). */
  handlesKinds?: string[];
  /** Cross-cutting cartridges apply overlays/validators to any doc regardless of kind. */
  crossCutting?: boolean;
  schema?: ISchemaValidator;
  adapters?: ICodecPort[];
  validate?(doc: AnyHahaDoc): Diagnostic[];
  runtime?: IRuntimePort;
  mcpTools?: CartridgeMcpToolSpec[];
}

export interface CartridgeRegistry {
  list(): HahaCartridge[];
  get(id: string): HahaCartridge | undefined;
  activeFor(doc: AnyHahaDoc, enabledIds?: string[]): HahaCartridge[];
  validateDoc(doc: AnyHahaDoc, enabledIds?: string[]): Diagnostic[];
  getRuntime(cartridgeId: string): IRuntimePort | undefined;
  getMcpTools(enabledIds?: string[]): CartridgeMcpToolSpec[];
}

export function createCartridgeRegistry(cartridges: HahaCartridge[], fallback: HahaCartridge): CartridgeRegistry {
  const byId = new Map<string, HahaCartridge>();
  byId.set(fallback.id, fallback);
  for (const c of cartridges) {
    byId.set(c.id, c);
  }

  return {
    list(): HahaCartridge[] {
      return [...byId.values()];
    },
    get(id: string): HahaCartridge | undefined {
      return byId.get(id);
    },
    activeFor(doc: AnyHahaDoc, enabledIds?: string[]): HahaCartridge[] {
      const allowed = enabledIds ? new Set(enabledIds) : null;
      const requested = new Set(doc.envelope.cartridges ?? []);
      const result: HahaCartridge[] = [fallback];
      for (const c of byId.values()) {
        if (c.id === fallback.id) continue;
        if (allowed && !allowed.has(c.id)) continue;
        if (c.crossCutting || requested.has(c.id) || (c.handlesKinds ?? []).includes(doc.envelope.kind)) {
          result.push(c);
        }
      }
      return result;
    },
    validateDoc(doc: AnyHahaDoc, enabledIds?: string[]): Diagnostic[] {
      const diagnostics: Diagnostic[] = [];
      for (const c of this.activeFor(doc, enabledIds)) {
        if (c.validate) {
          for (const d of c.validate(doc)) {
            diagnostics.push({ ...d, cartridgeId: d.cartridgeId ?? c.id });
          }
        }
      }
      return diagnostics;
    },
    getRuntime(cartridgeId: string): IRuntimePort | undefined {
      return byId.get(cartridgeId)?.runtime;
    },
    getMcpTools(enabledIds?: string[]): CartridgeMcpToolSpec[] {
      const allowed = enabledIds ? new Set(enabledIds) : null;
      const tools: CartridgeMcpToolSpec[] = [];
      for (const c of byId.values()) {
        if (allowed && c.id !== fallback.id && !allowed.has(c.id)) continue;
        if (c.mcpTools) tools.push(...c.mcpTools);
      }
      return tools;
    },
  };
}
