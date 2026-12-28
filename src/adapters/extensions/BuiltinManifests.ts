/**
 * Built-in workbench profiles declared as HahaExtensionManifests —
 * dogfooding the exact same manifest format used by external GitHub repos.
 * Default tier: `canvas`, `ontology`. Optional tier: `math`, `idp`, `placid`.
 */

import type { HahaExtensionManifest } from '../../core/extensions.js';
import { BUILTIN_WORKBENCH_PROFILES } from '../../core/workbenches.js';

export const DEFAULT_ENABLED_EXTENSION_IDS = ['canvas', 'ontology'] as const;

function profileById(id: string) {
  return BUILTIN_WORKBENCH_PROFILES.find((p) => p.id === id);
}

export const BUILTIN_EXTENSION_MANIFESTS: HahaExtensionManifest[] = [
  {
    id: 'canvas',
    name: 'Canvas Workbench',
    version: '0.1.0',
    tier: 'default',
    origin: { kind: 'builtin', entryHint: 'src/cartridges/cybernetics-frame' },
    coreApiVersion: '^0.1.0',
    description: 'General H⇄A loop: pin-locked graphs, Mermaid/.canvas, nudges, and receipts.',
    provides: {
      profile: profileById('canvas'),
      cartridges: ['generic', 'cybernetics-frame'],
      codecs: ['haha-json', 'json-canvas', 'mermaid'],
      views: ['graph', 'draw', 'matrix', 'json'],
      commands: ['import-file', 'relayout', 'open-inspector', 'export-html'],
    },
  },
  {
    id: 'ontology',
    name: 'Ontology Workbench',
    version: '0.1.0',
    tier: 'default',
    origin: { kind: 'builtin', entryHint: 'src/cartridges/ontology-dag' },
    coreApiVersion: '^0.1.0',
    description: 'YAML/LinkML & Meta-Atlas packs: hierarchical encapsulation and asymmetric DAG.',
    provides: {
      profile: profileById('ontology'),
      cartridges: ['generic', 'ontology-dag', 'cybernetics-frame'],
      codecs: ['yaml-ontology', 'haha-json', 'mermaid'],
      views: ['graph', 'draw', 'matrix', 'json'],
      commands: ['import-file', 'relayout', 'open-inspector', 'export-html'],
    },
  },
  {
    id: 'math',
    name: 'Math & Sets Workbench',
    version: '0.1.0',
    tier: 'optional',
    origin: { kind: 'builtin', entryHint: 'src/cartridges/qca-sets' },
    coreApiVersion: '^0.1.0',
    description: 'Optional crisp-set QCA truth tables, Boolean minimization, and live RK4 Kuramoto sims.',
    provides: {
      profile: profileById('math'),
      cartridges: ['generic', 'qca-sets', 'oscillators', 'cybernetics-frame'],
      codecs: ['haha-json', 'table-json'],
      views: ['matrix', 'field', 'json'],
      commands: ['import-file', 'open-inspector', 'export-html'],
    },
  },
  {
    id: 'idp',
    name: 'IDP (Platform) Workbench',
    version: '0.1.0',
    tier: 'optional',
    origin: { kind: 'builtin', entryHint: 'src/cartridges/idp-portal' },
    coreApiVersion: '^0.1.0',
    description: 'Optional repo walkthrough, deps, drift & docs backed by Portal API (:4242) or JSON snapshot.',
    provides: {
      profile: profileById('idp'),
      cartridges: ['generic', 'idp-portal'],
      codecs: ['table-json', 'haha-json'],
      views: ['idp', 'matrix', 'json'],
      commands: ['import-file', 'open-inspector', 'export-html'],
    },
  },
  {
    id: 'placid',
    name: 'Placid (SDLC) Workbench',
    version: '0.1.0',
    tier: 'optional',
    origin: { kind: 'builtin', entryHint: 'src/cartridges/placid-sdlc' },
    coreApiVersion: '^0.1.0',
    description:
      'Optional SDLC code topology, directory-depth rollup, 1–3 hop blast radius & DSM matrix. Can be backed by or replaced with the external Intuitui-Labs/placid repo.',
    provides: {
      profile: profileById('placid'),
      cartridges: ['generic', 'placid-sdlc', 'ontology-dag'],
      codecs: ['placid-import', 'yaml-ontology'],
      views: ['graph', 'draw', 'matrix', 'json'],
      panelSlots: ['placid:blast-radius'],
      commands: ['import-file', 'relayout', 'open-inspector', 'export-html'],
    },
  },
];
