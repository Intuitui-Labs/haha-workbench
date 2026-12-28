import { YamlOntologyCodec } from '../adapters/codecs/YamlOntologyCodec.js';
import { BUILTIN_EXTENSION_MANIFESTS } from '../adapters/extensions/BuiltinManifests.js';
import { buildHahaCapabilityGraph } from '../core/capabilityGraph.js';
import type { LayoutDoc } from '../core/envelope.js';
import type { NudgeDoc } from '../core/nudges.js';
import type { AnyHahaDoc } from '../core/payloads.js';
import systemLoopModel from '../../examples/system-loop/system-loop.model.json';
import systemLoopNudges from '../../examples/system-loop/system-loop.nudges.json';
import qcaModel from '../../examples/qca-policy-cases/qca-policy-cases.model.json';
import kuramotoModel from '../../examples/kuramoto-ring/kuramoto-ring.model.json';

export interface SampleWorkspace {
  id: string;
  label: string;
  workbench: string;
  doc: AnyHahaDoc;
  layout: LayoutDoc | null;
  nudges: NudgeDoc;
}

const ONTOLOGY_DEMO_YAML = `name: haha_meta_ontology
title: HAHA Meta-Ontology (LinkML YAML)
enums:
  EdgeSemantic:
    permissible_values:
      inherits: {}
      part_of: {}
      constrains: {}
      derives: {}
      depends_on: {}
      governs: {}
classes:
  Artifact:
    tree_root: true
    description: Top-level canonical unit with observer/time/evidence envelope
    attributes:
      id:
        range: string
        required: true
      observer:
        range: ObserverFrame
      evidence:
        range: EvidenceLink
        multivalued: true
        inlined_as_list: true
  ObserverFrame:
    description: 2nd-order distinction & boundary cut inside the model
    attributes:
      observerId:
        range: string
        required: true
      lens:
        range: string
  EvidenceLink:
    description: Verifiable source reference attached to an artifact or edge
    attributes:
      ref:
        range: string
        required: true
  GraphArtifact:
    is_a: Artifact
    description: Hierarchical recursive port-graph payload
    attributes:
      edge_semantics:
        range: EdgeSemantic
  TableArtifact:
    is_a: Artifact
    description: Tabular/set-theoretic relation (QCA, DSM, evals)
  FieldArtifact:
    is_a: Artifact
    description: Continuous dynamical state/field payload
`;

const PLACID_PACK_DEMO_YAML = `pack_id: placid-sdlc-pack
title: Placid SDLC Pack (Hierarchical Rungs)
rungs:
  - id: r_intent
    label: Intent & Ontology
    rank: 0
  - id: r_exec
    label: Execution & Graph
    rank: 1
  - id: r_verify
    label: Verification & Evidence
    rank: 2
holons:
  - id: h_meta
    label: Meta-Kernel
    rung_id: r_intent
    category: schema
  - id: h_spec
    label: EARS Spec
    rung_id: r_intent
    category: contract
  - id: h_ast
    label: AST Code Graph
    rung_id: r_exec
    category: extractor
  - id: h_wbs
    label: Work Items (CPM)
    rung_id: r_exec
    category: plan
  - id: h_gate
    label: SHACL / Tests
    rung_id: r_verify
    category: gate
relators:
  - id: rel_bind
    label: Verifies Binding
    relator_kind: VERIFIED_BY
    participant_ids: [h_spec, h_gate, h_ast]
atoms:
  - id: a_p1
    title: Zero Bypass Rule
    atom_kind: P
rulings:
  - id: rl_r1
    title: Receipts Required
    status: R
impact_edges:
  - source_id: h_meta
    target_id: h_spec
    edge_type: DEFINES
  - source_id: h_spec
    target_id: h_wbs
    edge_type: GOVERNS
  - source_id: h_wbs
    target_id: h_ast
    edge_type: DEPENDS_ON
  - source_id: h_gate
    target_id: h_ast
    edge_type: CONSTRAINS
  - source_id: a_p1
    target_id: rl_r1
    edge_type: DERIVES
  - source_id: rl_r1
    target_id: h_gate
    edge_type: CONSTRAINS
`;

const yamlCodec = new YamlOntologyCodec();

const metaOntologyDoc = yamlCodec.decode(ONTOLOGY_DEMO_YAML, {
  id: 'meta-kernel-ontology',
  originPath: 'built-in/meta-kernel.linkml.yaml',
  now: '2026-12-22T12:00:00.000Z',
});

const placidPackDoc = yamlCodec.decode(PLACID_PACK_DEMO_YAML, {
  id: 'placid-sdlc-pack',
  originPath: 'built-in/placid-sdlc.pack.yaml',
  now: '2026-12-22T12:00:00.000Z',
});

const manifestModules = (() => {
  const seen = new Map<string, { id: string; label: string; version: string; description: string }>();
  for (const m of BUILTIN_EXTENSION_MANIFESTS) {
    for (const cid of m.provides?.cartridges ?? []) {
      if (!seen.has(cid)) {
        seen.set(cid, {
          id: cid,
          label: cid,
          version: m.version,
          description: m.description ?? cid,
        });
      }
    }
  }
  return [...seen.values()];
})();

const capabilityAtlasDoc = buildHahaCapabilityGraph({
  modules: manifestModules,
  now: '2026-12-22T12:00:00.000Z',
});

export const SAMPLE_WORKSPACES: SampleWorkspace[] = [
  {
    id: 'system-loop',
    label: 'System Loop (Canvas)',
    workbench: 'canvas',
    doc: systemLoopModel as AnyHahaDoc,
    layout: null,
    nudges: systemLoopNudges as NudgeDoc,
  },
  {
    id: 'haha-capability-atlas',
    label: 'HAHA Capability Atlas (Live 4-Level)',
    workbench: 'ontology',
    doc: capabilityAtlasDoc,
    layout: null,
    nudges: { schemaVersion: '0.1', artifactId: capabilityAtlasDoc.envelope.id, items: [] },
  },
  {
    id: 'meta-kernel-ontology',
    label: 'Meta-Ontology (LinkML Demo)',
    workbench: 'ontology',
    doc: metaOntologyDoc,
    layout: null,
    nudges: { schemaVersion: '0.1', artifactId: metaOntologyDoc.envelope.id, items: [] },
  },
  {
    id: 'placid-sdlc-pack',
    label: 'Placid SDLC Pack (YAML Rungs)',
    workbench: 'placid',
    doc: placidPackDoc,
    layout: null,
    nudges: { schemaVersion: '0.1', artifactId: placidPackDoc.envelope.id, items: [] },
  },
  {
    id: 'qca-policy-cases',
    label: 'csQCA Cases (Table · Runnable)',
    workbench: 'math',
    doc: qcaModel as AnyHahaDoc,
    layout: null,
    nudges: { schemaVersion: '0.1', artifactId: 'qca-policy-cases', items: [] },
  },
  {
    id: 'kuramoto-ring',
    label: 'Kuramoto Ring (Field · Live)',
    workbench: 'math',
    doc: kuramotoModel as AnyHahaDoc,
    layout: null,
    nudges: { schemaVersion: '0.1', artifactId: 'kuramoto-ring', items: [] },
  },
];
