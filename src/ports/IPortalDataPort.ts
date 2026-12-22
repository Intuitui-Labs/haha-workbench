export interface PortalSnapshotSummary {
  online: boolean;
  source: string;
  projectName?: string;
  tabs: string[];
  stats: Array<{ label: string; value: string | number; note?: string }>;
  driftStatus?: string;
  macroLayers?: Array<{ name: string; count: number; items: string[] }>;
  note?: string;
}

export interface IPortalDataPort {
  readonly name: string;
  loadSummary(apiBase?: string): Promise<PortalSnapshotSummary>;
}
