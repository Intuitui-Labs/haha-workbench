import { describe, expect, it } from 'vitest';
import { applyPatchBatch } from '../src/core/patch.js';
import { isGraphDoc, type AnyHahaDoc } from '../src/core/payloads.js';
import {
  advanceRequirementOps,
  buildRoleAgentPrompt,
  countRequirementsByRole,
  createRequirementOps,
  evaluateRoleGate,
  listRequirementsForRole,
  placidSdlcCartridge,
  readRequirement,
  reworkRequirementOps,
  startNextRoundOps,
  updateRequirementOps,
} from '../src/cartridges/placid-sdlc/index.js';

function makeEmptyGraphDoc(): AnyHahaDoc {
  return {
    envelope: {
      schemaVersion: '0.1',
      id: 'dogfood-cycle',
      title: 'Placid Role Cycle Dogfood',
      kind: 'graph',
      cartridges: ['generic', 'placid-sdlc'],
      time: { recordedAt: '2026-12-28T00:00:00.000Z' },
      evidence: [],
      meta: {},
    },
    payload: { kind: 'graph', nodes: [], edges: [] },
  };
}

describe('placid-sdlc cyclical role workflow (full dogfood round)', () => {
  it('moves a requirement through PM -> BA -> Arch -> Dev -> QA -> rework -> QA -> Ops -> Round 2 via PatchOps', () => {
    let doc = makeEmptyGraphDoc();
    if (!isGraphDoc(doc)) throw new Error('expected graph');

    // 1. Direct dev intake of user requirement into PM queue
    const created = createRequirementOps(doc.payload, {
      title: 'Role Switcher & Cyclical Workflow',
      goal: 'Let a dev run PM/BA/Arch/Dev/QA/Ops via UI or delegate any role to agents over one shared substrate.',
      actor: 'human:dev',
      now: '2026-12-28T00:00:00.000Z',
    });
    doc = applyPatchBatch(doc, created.ops, { author: 'human:dev', note: 'intake' }).nextDoc;
    if (!isGraphDoc(doc)) throw new Error('expected graph');
    expect(countRequirementsByRole(doc.payload).pm).toBe(1);

    const getReq = () => {
      if (!isGraphDoc(doc)) throw new Error('expected graph');
      const node = doc.payload.nodes.find((n) => n.id === created.id)!;
      return readRequirement(node);
    };

    // PM gate blocks before KPIs & scopeApproved
    expect(advanceRequirementOps(getReq()).ok).toBe(false);
    const pmPrompt = buildRoleAgentPrompt(getReq(), 'pm');
    expect(pmPrompt).toContain('Product / Project Manager');
    expect(pmPrompt).toContain('placid_role_patch');

    // Complete PM (e.g. dev acting as PM or agent) and advance -> BA
    doc = applyPatchBatch(
      doc,
      updateRequirementOps(getReq(), { kpis: ['100% single-substrate role parity'], scopeApproved: true }, { role: 'pm', actor: 'agent:mcp' }),
      { author: 'agent:mcp', note: 'pm complete' }
    ).nextDoc;
    const pmAdv = advanceRequirementOps(getReq(), { actor: 'human:dev' });
    expect(pmAdv.ok).toBe(true);
    expect(pmAdv.toRole).toBe('ba');
    doc = applyPatchBatch(doc, pmAdv.ops, { author: 'human:dev', note: 'pm->ba' }).nextDoc;

    // BA completes spec -> Architect
    doc = applyPatchBatch(
      doc,
      updateRequirementOps(getReq(), {
        acceptanceCriteria: ['Role switcher shows live queue counts'],
        businessRules: ['Exit gate blocks advancing when required fields are empty'],
      }, { role: 'ba', actor: 'agent:mcp' }),
      { author: 'agent:mcp', note: 'ba complete' }
    ).nextDoc;
    doc = applyPatchBatch(doc, advanceRequirementOps(getReq()).ops, { author: 'agent:mcp', note: 'ba->arch' }).nextDoc;
    expect(getReq().data.activeRole).toBe('architect');

    // Architect -> Dev
    doc = applyPatchBatch(
      doc,
      updateRequirementOps(getReq(), {
        impactedModules: ['src/cartridges/placid-sdlc/cycle.ts', 'src/web/components/RoleCyclePanel.tsx'],
        invariants: ['Zero external runtime deps in placid-sdlc'],
      }, { role: 'architect', actor: 'human:dev' }),
      { author: 'human:dev', note: 'arch complete' }
    ).nextDoc;
    doc = applyPatchBatch(doc, advanceRequirementOps(getReq()).ops, { author: 'human:dev', note: 'arch->dev' }).nextDoc;
    expect(getReq().data.activeRole).toBe('dev');

    // Dev -> QA
    doc = applyPatchBatch(
      doc,
      updateRequirementOps(getReq(), {
        implementationNotes: 'Implemented cycle.ts, MCP tools, and RoleCyclePanel.',
        changedFiles: ['src/cartridges/placid-sdlc/cycle.ts', 'src/web/components/RoleCyclePanel.tsx'],
      }, { role: 'dev', actor: 'human:dev' }),
      { author: 'human:dev', note: 'dev complete' }
    ).nextDoc;
    doc = applyPatchBatch(doc, advanceRequirementOps(getReq()).ops, { author: 'human:dev', note: 'dev->qa' }).nextDoc;
    expect(getReq().data.activeRole).toBe('qa');

    // QA sends back to BA for rework
    doc = applyPatchBatch(
      doc,
      reworkRequirementOps(getReq(), 'ba', { actor: 'human:qa', reason: 'Clarify Round N+1 feedback carry-over rule' }),
      { author: 'human:qa', note: 'qa->ba rework' }
    ).nextDoc;
    expect(getReq().data.activeRole).toBe('ba');
    expect(listRequirementsForRole(doc.payload as typeof doc.payload & { kind: 'graph' }, 'ba')).toHaveLength(1);

    // Jump straight through updated rework -> QA pass -> Ops -> Released
    doc = applyPatchBatch(
      doc,
      updateRequirementOps(getReq(), {
        businessRules: [
          'Exit gate blocks advancing when required fields are empty',
          'Round N+1 resets scopeApproved and qaPassed while preserving feedback',
        ],
      }, { role: 'ba', actor: 'human:dev' }),
      { author: 'human:dev', note: 'ba rework' }
    ).nextDoc;
    doc = applyPatchBatch(doc, advanceRequirementOps(getReq()).ops, { author: 'human:dev', note: 'ba->arch' }).nextDoc;
    doc = applyPatchBatch(doc, advanceRequirementOps(getReq()).ops, { author: 'human:dev', note: 'arch->dev' }).nextDoc;
    doc = applyPatchBatch(doc, advanceRequirementOps(getReq()).ops, { author: 'human:dev', note: 'dev->qa' }).nextDoc;
    doc = applyPatchBatch(
      doc,
      updateRequirementOps(getReq(), { verificationEvidence: ['vitest tests/placid.cycle.test.ts passed'], qaPassed: true }, { role: 'qa', actor: 'agent:mcp' }),
      { author: 'agent:mcp', note: 'qa pass' }
    ).nextDoc;
    doc = applyPatchBatch(doc, advanceRequirementOps(getReq()).ops, { author: 'agent:mcp', note: 'qa->ops' }).nextDoc;
    expect(getReq().data.activeRole).toBe('ops');

    // Ops releases
    doc = applyPatchBatch(
      doc,
      updateRequirementOps(getReq(), { releaseNotes: 'Shipped Role Cycle v0.3.0', feedback: 'Add keyboard shortcut for role switch' }, { role: 'ops', actor: 'human:dev' }),
      { author: 'human:dev', note: 'ops notes' }
    ).nextDoc;
    doc = applyPatchBatch(doc, advanceRequirementOps(getReq()).ops, { author: 'human:dev', note: 'release' }).nextDoc;
    expect(getReq().data.status).toBe('released');

    // Start Round 2 carrying feedback back to PM
    doc = applyPatchBatch(
      doc,
      startNextRoundOps(getReq(), { actor: 'human:dev', startRole: 'pm', feedback: 'Add keyboard shortcut for role switch' }),
      { author: 'human:dev', note: 'round 2' }
    ).nextDoc;
    const r2 = getReq();
    expect(r2.data.round).toBe(2);
    expect(r2.data.status).toBe('active');
    expect(r2.data.activeRole).toBe('pm');
    expect(r2.data.scopeApproved).toBe(false);
    expect(r2.data.qaPassed).toBe(false);
    expect(r2.data.feedback).toBe('Add keyboard shortcut for role switch');
    expect(evaluateRoleGate(r2, 'pm').ok).toBe(false);
  });

  it('exposes placid_role_queue, placid_role_gate, placid_role_patch, and placid_agent_handoff MCP tools', () => {
    const byName = new Map((placidSdlcCartridge.mcpTools ?? []).map((t) => [t.name, t]));
    expect(byName.has('placid_role_queue')).toBe(true);
    expect(byName.has('placid_role_gate')).toBe(true);
    expect(byName.has('placid_role_patch')).toBe(true);
    expect(byName.has('placid_agent_handoff')).toBe(true);

    let doc = makeEmptyGraphDoc();
    const createRes = byName.get('placid_role_patch')!.execute(doc, {
      action: 'create',
      title: 'MCP-driven requirement',
      role: 'ba',
    }) as { result: { id: string; ops: Parameters<typeof applyPatchBatch>[1] } };
    doc = applyPatchBatch(doc, createRes.result.ops, { author: 'agent:mcp', note: 'mcp create' }).nextDoc;

    const queueRes = byName.get('placid_role_queue')!.execute(doc, { role: 'ba' }) as {
      result: { counts: Record<string, number>; items: Array<{ id: string }> };
    };
    expect(queueRes.result.counts.ba).toBe(1);
    expect(queueRes.result.items[0]?.id).toBe(createRes.result.id);

    const handoffRes = byName.get('placid_agent_handoff')!.execute(doc, { reqId: createRes.result.id }) as {
      result: { prompt: string };
    };
    expect(handoffRes.result.prompt).toContain('Business Analyst');

    expect(byName.has('placid_role_tools')).toBe(true);
    const toolsRes = byName.get('placid_role_tools')!.execute(doc, { role: 'architect', mode: 'bridge' }) as {
      result: {
        summary: Record<string, { inline: number; embed: number; bridge: number }>;
        tools: Array<{ id: string; role: string; mode: string }>;
      };
    };
    expect(toolsRes.result.tools.length).toBeGreaterThanOrEqual(2);
    expect(toolsRes.result.tools.every((t) => t.role === 'architect' && t.mode === 'bridge')).toBe(true);
    expect(toolsRes.result.summary.pm!.inline).toBeGreaterThanOrEqual(1);
    expect(toolsRes.result.summary.dev!.bridge).toBeGreaterThanOrEqual(1);
  });
});
