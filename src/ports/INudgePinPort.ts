export interface NudgePinConfig {
  /** Base URL for note sync (e.g. "http://localhost:4242"), or null for offline localStorage-only mode. */
  apiBase: string | null;
  storagePrefix: string;
  author?: string;
  replyAuthor?: string;
}

export interface INudgePinPort {
  readonly name: string;
  mount(config: NudgePinConfig): void;
  unmount(): void;
  isMounted(): boolean;
}
