export interface SidePanelDocument {
  title: string;
  badge?: string;
  meta?: string;
  content: string;
  mode?: 'markdown' | 'raw';
}

export interface ISidePanelPort {
  readonly name: string;
  open(doc: SidePanelDocument): void;
  close(): void;
  isOpen(): boolean;
}
