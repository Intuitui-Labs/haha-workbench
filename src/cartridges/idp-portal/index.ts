import type { HahaCartridge } from '../../core/registry.js';

export const idpPortalCartridge: HahaCartridge = {
  id: 'idp-portal',
  label: 'IDP (Sovereign Portal)',
  version: '0.1.0',
  description: 'Connects HAHA to Sovereign Dev Portal (:4242) via IPortalDataPort with offline JSON snapshot fallback.',
  handlesKinds: ['table', 'graph'],
};
