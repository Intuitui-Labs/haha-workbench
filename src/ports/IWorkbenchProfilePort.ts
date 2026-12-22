import type { WorkbenchProfile } from '../core/workbenches.js';

export interface IWorkbenchProfilePort {
  readonly name: string;
  listProfiles(): Promise<WorkbenchProfile[]>;
  saveProfile(profile: WorkbenchProfile): Promise<void>;
  getActiveIds(): Promise<string[]>;
  setActiveIds(ids: string[]): Promise<void>;
}
