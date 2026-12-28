/**
 * Declarative, composable Workbench Profiles (`Canvas`, `Math & Sets`, `Ontology`, `IDP`, `Placid`).
 * Zero external deps — pure core composition engine.
 */

export type WorkbenchViewId = 'graph' | 'draw' | 'matrix' | 'field' | 'idp' | 'placid' | 'json';

export interface WorkbenchDataSource {
  label: string;
  kind: 'sample' | 'file' | 'portal-api';
  ref: string;
}

export interface WorkbenchProfile {
  id: string;
  label: string;
  description: string;
  cartridges: string[];
  codecs: string[];
  views: WorkbenchViewId[];
  defaultView: WorkbenchViewId;
  commands: string[];
  dataSources: WorkbenchDataSource[];
  defaultTrayTab?: 'nudges' | 'inspector' | 'modules' | 'workbenches';
}

export interface ComposedWorkbench {
  activeIds: string[];
  labels: string[];
  cartridges: string[];
  codecs: string[];
  views: WorkbenchViewId[];
  defaultView: WorkbenchViewId;
  commands: string[];
  dataSources: WorkbenchDataSource[];
}

export const BUILTIN_WORKBENCH_PROFILES: WorkbenchProfile[] = [
  {
    id: 'canvas',
    label: 'Canvas',
    description: 'General H⇄A loop: pin-locked graphs, Mermaid/.canvas, nudges, and receipts.',
    cartridges: ['generic', 'cybernetics-frame'],
    codecs: ['haha-json', 'json-canvas', 'mermaid'],
    views: ['graph', 'draw', 'matrix', 'json'],
    defaultView: 'graph',
    commands: ['import-file', 'relayout', 'open-inspector', 'export-html'],
    dataSources: [{ label: 'System Loop', kind: 'sample', ref: 'system-loop' }],
    defaultTrayTab: 'nudges',
  },
  {
    id: 'math',
    label: 'Math & Sets',
    description: 'Runnable crisp-set QCA truth tables, Boolean minimization, and live RK4 Kuramoto sims.',
    cartridges: ['generic', 'qca-sets', 'oscillators', 'cybernetics-frame'],
    codecs: ['haha-json', 'table-json'],
    views: ['matrix', 'field', 'json'],
    defaultView: 'matrix',
    commands: ['import-file', 'open-inspector', 'export-html'],
    dataSources: [
      { label: 'csQCA Cases', kind: 'sample', ref: 'qca-policy-cases' },
      { label: 'Kuramoto Ring', kind: 'sample', ref: 'kuramoto-ring' },
    ],
    defaultTrayTab: 'inspector',
  },
  {
    id: 'ontology',
    label: 'Ontology',
    description: 'YAML/LinkML & Meta-Atlas packs: hierarchical encapsulation, variable levels, asymmetric DAG.',
    cartridges: ['generic', 'ontology-dag', 'cybernetics-frame'],
    codecs: ['yaml-ontology', 'haha-json', 'mermaid'],
    views: ['graph', 'draw', 'matrix', 'json'],
    defaultView: 'graph',
    commands: ['import-file', 'relayout', 'open-inspector', 'export-html'],
    dataSources: [{ label: 'Meta-Kernel Ontology', kind: 'sample', ref: 'meta-kernel-ontology' }],
    defaultTrayTab: 'inspector',
  },
  {
    id: 'idp',
    label: 'IDP (Platform)',
    description: 'Repo walkthrough, deps, drift & docs backed by Sovereign Portal (:4242) or JSON snapshot.',
    cartridges: ['generic', 'idp-portal'],
    codecs: ['table-json', 'haha-json'],
    views: ['idp', 'matrix', 'json'],
    defaultView: 'idp',
    commands: ['import-file', 'open-inspector', 'export-html'],
    dataSources: [{ label: 'Portal API (:4242)', kind: 'portal-api', ref: 'http://localhost:4242' }],
    defaultTrayTab: 'inspector',
  },
  {
    id: 'placid',
    label: 'Placid (SDLC)',
    description: 'Multi-axis SDLC lattice (Role × Layer × Tool), directory-depth rollup, 1–6 hop blast radius & DSM matrix.',
    cartridges: ['generic', 'placid-sdlc', 'ontology-dag'],
    codecs: ['placid-import', 'yaml-ontology'],
    views: ['placid', 'graph', 'draw', 'matrix', 'json'],
    defaultView: 'placid',
    commands: ['import-file', 'relayout', 'open-inspector', 'export-html'],
    dataSources: [{ label: 'Placid Pack', kind: 'sample', ref: 'placid-sdlc-pack' }],
    defaultTrayTab: 'inspector',
  },
];

function dedupe<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}

/** Merge 1 or more WorkbenchProfiles cleanly into one coherent runtime session. */
export function composeWorkbenches(
  activeIds: string[],
  profiles: WorkbenchProfile[] = BUILTIN_WORKBENCH_PROFILES
): ComposedWorkbench {
  const byId = new Map(profiles.map((p) => [p.id, p]));
  const selected = activeIds.map((id) => byId.get(id)).filter((p): p is WorkbenchProfile => Boolean(p));
  const effective = selected.length > 0 ? selected : [profiles[0]!];

  const views = dedupe(effective.flatMap((p) => p.views));
  const dataSources: WorkbenchDataSource[] = [];
  const seenRefs = new Set<string>();
  for (const p of effective) {
    for (const ds of p.dataSources) {
      if (!seenRefs.has(ds.ref)) {
        seenRefs.add(ds.ref);
        dataSources.push(ds);
      }
    }
  }

  return {
    activeIds: effective.map((p) => p.id),
    labels: effective.map((p) => p.label),
    cartridges: dedupe(['generic', ...effective.flatMap((p) => p.cartridges)]),
    codecs: dedupe(effective.flatMap((p) => p.codecs)),
    views: views.includes('json') ? views : [...views, 'json'],
    defaultView: effective[0]!.defaultView,
    commands: dedupe(effective.flatMap((p) => p.commands)),
    dataSources,
  };
}
