import type { HahaDoc } from './envelope.js';
import type { GraphEdge, GraphNode, GraphPayload } from './payloads.js';
import type { HahaCartridge } from './registry.js';
import { BUILTIN_WORKBENCH_PROFILES, type WorkbenchProfile } from './workbenches.js';

export interface CapabilityGraphInput {
  workbenches?: WorkbenchProfile[];
  modules: Array<Pick<HahaCartridge, 'id' | 'label' | 'description' | 'handlesKinds' | 'crossCutting' | 'runtime' | 'mcpTools'>>;
  now?: string;
}

const CORE_CAPABILITIES: Array<{ id: string; label: string; subtitle: string }> = [
  { id: 'cap:ir', label: 'Canonical IR', subtitle: 'ArtifactEnvelope · Graph / Table / Field' },
  { id: 'cap:ports', label: 'Hexagonal Ports', subtitle: 'Standard Schema v1 · Storage · Layout · Codecs' },
  { id: 'cap:patch', label: 'Patch & Undo', subtitle: 'applyPatchBatch · inverseOps · receipts' },
  { id: 'cap:diff', label: 'Visual PR Diff', subtitle: 'diffDocs · +added / ~mod / -removed' },
  { id: 'cap:nudges', label: 'Nudge Queue', subtitle: 'ID-anchored comments · multi-select refs' },
];

const SHELL_CAPABILITIES: Array<{ id: string; label: string; subtitle: string }> = [
  { id: 'ui:search', label: 'Search (Ctrl+K)', subtitle: 'Workbenches · Modules · Nodes · Actions' },
  { id: 'ui:docs', label: 'DocsPanel (WYSIWYG)', subtitle: 'Side / Modal / New Tab · Inline Pencil Edit' },
  { id: 'ui:settings', label: 'Global Settings', subtitle: 'Swiss-Silk · Custom Theme · Citra-Lab A11y' },
  { id: 'ui:audit-pin', label: 'AuditPin Notes', subtitle: 'Offline localStorage · owner / agent roles' },
  { id: 'ui:idp-scan', label: 'Local Repo Scanner', subtitle: 'Built-in /api/haha/idp (no :4242 required)' },
  { id: 'ui:oss', label: 'OSS & Licenses', subtitle: 'Verified runtime, dev & vendored credits' },
  { id: 'spine:cli-mcp', label: 'CLI · MCP · HTML', subtitle: 'haha · haha-mcp (Apache-2.0 SDK) · snapshot' },
];

/**
 * Pure zero-dep generator producing the REAL, accurate 4-level hierarchical capability graph
 * directly from live Workbench profiles, registered Modules, and implemented Shell capabilities:
 *   Level 0: Platform layers (Core Substrate, Workbenches, Modules, Capabilities, Shell/Spine)
 *   Level 1: Workbenches (Canvas, Math & Sets, Ontology, IDP, Placid)
 *   Level 2: Modules (generic, cybernetics-frame, qca-sets, oscillators, ontology-dag, placid-sdlc, idp-portal)
 *   Level 3: Leaf capabilities (Views, Codecs, Runtimes, MCP tools)
 */
export function buildHahaCapabilityGraph(input: CapabilityGraphInput): HahaDoc<GraphPayload> {
  const workbenches = input.workbenches ?? BUILTIN_WORKBENCH_PROFILES;
  const now = input.now ?? '2026-12-22T00:00:00.000Z';

  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const seenNodes = new Set<string>();
  const seenEdges = new Set<string>();

  const addNode = (node: GraphNode) => {
    if (seenNodes.has(node.id)) return;
    seenNodes.add(node.id);
    nodes.push(node);
  };

  const addEdge = (edge: GraphEdge) => {
    if (seenEdges.has(edge.id)) return;
    seenEdges.add(edge.id);
    edges.push(edge);
  };

  // Level 0 — Architectural layer containers
  addNode({ id: 'layer:core', kind: 'ontology:rung', label: 'L0 · Core & Ports (0 deps)', level: 0, archetype: 'container', subtitle: 'src/core · src/ports' });
  addNode({ id: 'layer:workbenches', kind: 'ontology:rung', label: 'L1 · Workbenches', level: 0, archetype: 'container', subtitle: `${workbenches.length} header profiles` });
  addNode({ id: 'layer:modules', kind: 'ontology:rung', label: 'L2 · Modules', level: 0, archetype: 'container', subtitle: `${input.modules.length} pluggable modules` });
  addNode({ id: 'layer:capabilities', kind: 'ontology:rung', label: 'L3 · Views, Codecs & Runtimes', level: 0, archetype: 'container', subtitle: 'Live indexed capabilities' });
  addNode({ id: 'layer:shell', kind: 'ontology:rung', label: 'Shell · UI & Agent Spine', level: 0, archetype: 'container', subtitle: 'src/web · src/cli · src/mcp' });

  for (const c of CORE_CAPABILITIES) {
    addNode({ id: c.id, kind: 'capability:core', label: c.label, subtitle: c.subtitle, parentId: 'layer:core', level: 1, archetype: 'entity' });
  }

  for (const s of SHELL_CAPABILITIES) {
    addNode({ id: s.id, kind: 'capability:shell', label: s.label, subtitle: s.subtitle, parentId: 'layer:shell', level: 1, archetype: 'entity' });
  }

  // Level 1 — Workbenches
  for (const wb of workbenches) {
    const wbNodeId = `wb:${wb.id}`;
    addNode({
      id: wbNodeId,
      kind: 'capability:workbench',
      label: wb.label,
      subtitle: `${wb.views.length} views · ${wb.cartridges.length} modules · ${wb.codecs.length} codecs`,
      parentId: 'layer:workbenches',
      level: 1,
      archetype: 'entity',
      weight: wb.views.length + wb.cartridges.length,
    });

    for (const modId of wb.cartridges) {
      addEdge({
        id: `e:${wb.id}->mod:${modId}`,
        from: wbNodeId,
        to: `mod:${modId}`,
        semantic: 'depends_on',
        label: 'uses',
      });
    }

    for (const viewId of wb.views) {
      const capId = `view:${viewId}`;
      addNode({
        id: capId,
        kind: 'capability:view',
        label: `View: ${viewId}`,
        parentId: 'layer:capabilities',
        level: 2,
        archetype: 'atom',
      });
      addEdge({
        id: `e:${wb.id}->${capId}`,
        from: wbNodeId,
        to: capId,
        semantic: 'derives',
        label: viewId === wb.defaultView ? 'default' : 'view',
      });
    }

    for (const codecId of wb.codecs) {
      const capId = `codec:${codecId}`;
      addNode({
        id: capId,
        kind: 'capability:codec',
        label: `Codec: ${codecId}`,
        parentId: 'layer:capabilities',
        level: 2,
        archetype: 'atom',
      });
      addEdge({
        id: `e:${wb.id}->${capId}`,
        from: wbNodeId,
        to: capId,
        semantic: 'depends_on',
        label: 'codec',
      });
    }
  }

  // Level 2 — Modules & their Level 3 runtimes / MCP tools
  for (const mod of input.modules) {
    const modNodeId = `mod:${mod.id}`;
    addNode({
      id: modNodeId,
      kind: 'capability:module',
      label: mod.label,
      subtitle: mod.crossCutting ? 'cross-cutting overlay' : (mod.handlesKinds ?? []).join(' · '),
      parentId: 'layer:modules',
      level: 1,
      archetype: mod.crossCutting ? 'relator' : 'stock',
      weight: 1 + (mod.mcpTools?.length ?? 0) + (mod.runtime ? 2 : 0),
    });

    if (mod.runtime) {
      const rtId = `rt:${mod.runtime.id}`;
      addNode({
        id: rtId,
        kind: 'capability:runtime',
        label: `Runtime: ${mod.runtime.id}`,
        subtitle: mod.runtime.label,
        parentId: 'layer:capabilities',
        level: 2,
        archetype: 'atom',
      });
      addEdge({
        id: `e:${modNodeId}->${rtId}`,
        from: modNodeId,
        to: rtId,
        semantic: 'derives',
        label: 'runs',
      });
    }

    for (const tool of mod.mcpTools ?? []) {
      const toolId = `mcp:${tool.name}`;
      addNode({
        id: toolId,
        kind: 'capability:mcp-tool',
        label: `MCP: ${tool.name}`,
        parentId: 'layer:capabilities',
        level: 2,
        archetype: 'atom',
      });
      addEdge({
        id: `e:${modNodeId}->${toolId}`,
        from: modNodeId,
        to: toolId,
        semantic: 'derives',
        label: 'tool',
      });
    }
  }

  // High-level layer dependencies
  addEdge({ id: 'e:shell->core', from: 'layer:shell', to: 'layer:core', semantic: 'depends_on', label: 'consumes' });
  addEdge({ id: 'e:wb->core', from: 'layer:workbenches', to: 'layer:core', semantic: 'depends_on', label: 'profiles' });
  addEdge({ id: 'e:mod->core', from: 'layer:modules', to: 'layer:core', semantic: 'depends_on', label: 'ports only' });

  return {
    envelope: {
      schemaVersion: '0.1',
      id: 'haha-capability-atlas',
      title: 'HAHA Capability Atlas (Live)',
      kind: 'graph',
      description: 'Auto-generated 4-level layered map of Core/Ports, Workbenches, Modules, Capabilities (Views/Codecs/Runtimes/MCP), and Shell surfaces.',
      cartridges: ['generic', 'ontology-dag', 'cybernetics-frame'],
      tags: ['ontology', 'capabilities', 'live', 'layered'],
      confidence: 'observed',
      observer: {
        observerId: 'generator:buildHahaCapabilityGraph',
        versionTag: 'v0.1',
        lens: 'layered-capabilities',
        boundaryNote: 'Reflects actual registered Workbenches, Modules, Views, Codecs, Runtimes, and MCP tools inside haha-workbench. Excludes external C:\\x LikeC4 (gurudevi.c4).',
      },
      time: { recordedAt: now },
      evidence: [
        { label: 'workbenches.ts', ref: 'src/core/workbenches.ts' },
        { label: 'runtime.ts', ref: 'src/cartridges/runtime.ts' },
      ],
      meta: {},
    },
    payload: {
      kind: 'graph',
      nodes,
      edges,
    },
  };
}
