import type { ISidePanelPort, SidePanelDocument } from '../../ports/ISidePanelPort.js';

/**
 * Hexagonal adapter around the vendored Portal Lego brick (`vendor/sidePanel.js`).
 * Requires the standard Portal DOM IDs (`#side-panel`, `#panel-title`, `#panel-content`, etc.) to be mounted.
 */
export class SidePanelPortAdapter implements ISidePanelPort {
  readonly name = 'portal-side-panel';
  private openState = false;
  private instance: { open: (doc: unknown) => void; close: () => void } | null = null;

  private ensureInstance(): Promise<{ open: (doc: unknown) => void; close: () => void } | null> {
    if (this.instance) return Promise.resolve(this.instance);
    if (typeof document === 'undefined' || !document.getElementById('side-panel')) {
      return Promise.resolve(null);
    }
    return import('./vendor/sidePanel.js').then(({ SidePanel }) => {
      this.instance = new SidePanel();
      return this.instance;
    });
  }

  open(doc: SidePanelDocument): void {
    this.openState = true;
    const titleEl = typeof document !== 'undefined' ? document.getElementById('panel-title') : null;
    const badgeEl = typeof document !== 'undefined' ? document.getElementById('panel-badge') : null;
    const metaEl = typeof document !== 'undefined' ? document.getElementById('panel-meta-info') : null;
    const contentEl = typeof document !== 'undefined' ? document.getElementById('panel-content') : null;
    const panelEl = typeof document !== 'undefined' ? document.getElementById('side-panel') : null;
    if (panelEl) panelEl.classList.add('open');
    if (titleEl) titleEl.textContent = doc.title;
    if (badgeEl) badgeEl.textContent = doc.badge ?? '';
    if (metaEl) metaEl.textContent = doc.meta ?? '';
    if (contentEl) {
      contentEl.innerHTML = '';
      const pre = document.createElement('pre');
      pre.style.whiteSpace = 'pre-wrap';
      pre.style.wordBreak = 'break-word';
      pre.style.margin = '0';
      pre.textContent = doc.content;
      contentEl.appendChild(pre);
    }
    void this.ensureInstance();
  }

  close(): void {
    this.openState = false;
    const panelEl = typeof document !== 'undefined' ? document.getElementById('side-panel') : null;
    if (panelEl) panelEl.classList.remove('open');
    this.instance?.close();
  }

  isOpen(): boolean {
    return this.openState;
  }
}

/** Null/test adapter proving ISidePanelPort swaps cleanly without DOM. */
export class NullSidePanelAdapter implements ISidePanelPort {
  readonly name = 'null-side-panel';
  public lastDoc: SidePanelDocument | null = null;
  private openState = false;

  open(doc: SidePanelDocument): void {
    this.lastDoc = doc;
    this.openState = true;
  }

  close(): void {
    this.openState = false;
  }

  isOpen(): boolean {
    return this.openState;
  }
}
