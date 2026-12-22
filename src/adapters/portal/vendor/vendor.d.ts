declare module './auditPin.js' {
  export interface InitAuditPinOptions {
    apiBase?: string | null;
    storagePrefix?: string;
    author?: string;
    replyAuthor?: string;
  }
  export function initAuditPin(options?: InitAuditPinOptions): void;
}

declare module './sidePanel.js' {
  export class SidePanel {
    constructor();
    open(file: unknown): void;
    openCustom(opts: { title: string; badge?: string; meta?: string; html: string }): void;
    close(): void;
  }
}

declare module './typeLab.js' {
  export function initTypeLab(sidePanel: unknown): void;
}
