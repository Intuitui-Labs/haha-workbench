import type { HahaExtensionManifest, HahaExtensionModule } from '../core/extensions.js';

export interface IExtensionConfigPort {
  readonly name: string;
  loadEnabledIds(): Promise<string[]>;
  saveEnabledIds(ids: string[]): Promise<void>;
  loadExternalManifests(): Promise<HahaExtensionManifest[]>;
  saveExternalManifest(manifest: HahaExtensionManifest): Promise<void>;
  removeExternalManifest(id: string): Promise<void>;
}

export interface IExtensionLoaderPort {
  readonly name: string;
  canLoad(manifest: HahaExtensionManifest): boolean;
  load(manifest: HahaExtensionManifest): Promise<HahaExtensionModule>;
}
