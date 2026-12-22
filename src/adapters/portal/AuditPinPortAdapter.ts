import type { INudgePinPort, NudgePinConfig } from '../../ports/INudgePinPort.js';

/**
 * Hexagonal adapter around the vendored Portal Lego brick (`vendor/auditPin.js`).
 * Works offline (`apiBase: null` + localStorage drafts) or synced to Portal (`http://localhost:4242`).
 */
export class AuditPinPortAdapter implements INudgePinPort {
  readonly name = 'portal-audit-pin';
  private mounted = false;

  mount(config: NudgePinConfig): void {
    if (this.mounted || typeof document === 'undefined') return;
    void import('./vendor/auditPin.js').then(({ initAuditPin }) => {
      // Pass `null` verbatim (not `undefined`) so vendored auditPin.js enters true offline localStorage mode
      // instead of defaulting to same-origin Portal `/api/portal/*` requests.
      (initAuditPin as (opts: NudgePinConfig) => void)({
        apiBase: config.apiBase,
        storagePrefix: config.storagePrefix,
        author: config.author ?? 'owner',
        replyAuthor: config.replyAuthor ?? 'agent',
      });
      this.mounted = true;
    });
  }

  unmount(): void {
    this.mounted = false;
  }

  isMounted(): boolean {
    return this.mounted;
  }
}

/** Headless/test adapter proving INudgePinPort swaps cleanly with zero DOM. */
export class InMemoryNudgePinAdapter implements INudgePinPort {
  readonly name = 'memory-nudge-pin';
  public lastConfig: NudgePinConfig | null = null;
  private mounted = false;

  mount(config: NudgePinConfig): void {
    this.lastConfig = config;
    this.mounted = true;
  }

  unmount(): void {
    this.mounted = false;
  }

  isMounted(): boolean {
    return this.mounted;
  }
}
