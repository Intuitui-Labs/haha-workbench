import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { runCli } from '../src/cli/index.js';
import { createEmptyLayout } from '../src/core/envelope.js';
import { createEmptyNudges } from '../src/core/nudges.js';
import type { AnyHahaDoc } from '../src/core/payloads.js';
import { ALLOWLISTED_ROLE_TOOLS, runAllowlistedTool } from '../src/server/repoApiPlugin.js';

async function withConsoleCapture<T>(fn: () => Promise<T>): Promise<{ result: T; out: string }> {
  const lines: string[] = [];
  const spy = vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
    lines.push(args.join(' '));
  });
  try {
    const result = await fn();
    return { result, out: lines.join('\n') };
  } finally {
    spy.mockRestore();
  }
}

async function seedGraphModel(dir: string): Promise<string> {
  const modelPath = path.join(dir, 'cycle.model.json');
  const layoutPath = path.join(dir, 'cycle.layout.json');
  const nudgesPath = path.join(dir, 'cycle.nudges.json');
  const now = '2026-12-28T00:00:00.000Z';
  const doc: AnyHahaDoc = {
    envelope: {
      schemaVersion: '0.1',
      id: 'cycle',
      title: 'Role CLI Test',
      kind: 'graph',
      cartridges: ['generic', 'placid-sdlc'],
      time: { recordedAt: now },
      evidence: [],
      meta: {},
    },
    payload: { kind: 'graph', nodes: [], edges: [] },
  };
  await fs.writeFile(modelPath, JSON.stringify(doc, null, 2), 'utf8');
  await fs.writeFile(layoutPath, JSON.stringify(createEmptyLayout('cycle', now), null, 2), 'utf8');
  await fs.writeFile(nudgesPath, JSON.stringify(createEmptyNudges('cycle'), null, 2), 'utf8');
  return modelPath;
}

describe('allowlisted role tool runner (repoApiPlugin)', () => {
  const origEnv = process.env.HAHA_PLACID_REPO;

  afterEach(() => {
    if (origEnv === undefined) delete process.env.HAHA_PLACID_REPO;
    else process.env.HAHA_PLACID_REPO = origEnv;
  });

  it('rejects non-allowlisted tool IDs loudly', async () => {
    await expect(runAllowlistedTool('shell:rm-rf')).rejects.toThrow(/not allowlisted/i);
    await expect(runAllowlistedTool('')).rejects.toThrow(/not allowlisted/i);
    expect(Object.keys(ALLOWLISTED_ROLE_TOOLS)).toContain('dev:placid-scip');
  });

  it('returns an actionable skip receipt when HAHA_PLACID_REPO directory is missing', async () => {
    const missingDir = path.join(os.tmpdir(), `haha-missing-placid-${process.pid}-${Date.now()}`);
    process.env.HAHA_PLACID_REPO = missingDir;
    const receipt = await runAllowlistedTool('dev:placid-scip');
    expect(receipt.ok).toBe(false);
    expect(receipt.exitCode).toBe(-1);
    expect(receipt.toolId).toBe('dev:placid-scip');
    expect(receipt.summary).toMatch(/directory not found/i);
    expect(receipt.outputTail).toContain('HAHA_PLACID_REPO');
  });
});

describe('haha role CLI subcommand', () => {
  it('lists tools and drives create -> queue -> gate -> handoff -> advance(--force) -> rework -> next-round', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'haha-role-cli-'));
    try {
      const modelPath = await seedGraphModel(tmpDir);

      // tools
      const toolsRun = await withConsoleCapture(() => runCli(['role', 'tools', '--role', 'pm']));
      expect(toolsRun.result).toBe(0);
      const toolsJson = JSON.parse(toolsRun.out) as { tools: Array<{ id: string }> };
      expect(toolsJson.tools.length).toBeGreaterThan(0);

      // create
      const createRun = await withConsoleCapture(() =>
        runCli(['role', 'create', modelPath, '--title', 'Test Role CLI', '--goal', 'Verify end-to-end CLI', '--role', 'pm'])
      );
      expect(createRun.result).toBe(0);
      const created = JSON.parse(createRun.out) as { ok: boolean; id: string; role: string };
      expect(created.ok).toBe(true);
      expect(created.role).toBe('pm');

      // queue
      const queueRun = await withConsoleCapture(() => runCli(['role', 'queue', modelPath, '--role', 'pm']));
      expect(queueRun.result).toBe(0);
      const queueJson = JSON.parse(queueRun.out) as { counts: { pm: number }; items: Array<{ id: string }> };
      expect(queueJson.counts.pm).toBe(1);
      expect(queueJson.items[0]?.id).toBe(created.id);

      // gate blocks before required fields are filled
      const gateRun = await withConsoleCapture(() => runCli(['role', 'gate', modelPath, '--id', created.id]));
      expect(gateRun.result).toBe(1);
      const gateJson = JSON.parse(gateRun.out) as { ok: boolean };
      expect(gateJson.ok).toBe(false);

      // handoff
      const handoffRun = await withConsoleCapture(() => runCli(['role', 'handoff', modelPath, '--id', created.id]));
      expect(handoffRun.result).toBe(0);
      expect(handoffRun.out).toContain('Product / Project Manager');

      // advance without --force fails closed
      const advBlocked = await withConsoleCapture(() => runCli(['role', 'advance', modelPath, '--id', created.id]));
      expect(advBlocked.result).toBe(1);

      // advance with --force moves pm -> ba
      const advForced = await withConsoleCapture(() =>
        runCli(['role', 'advance', modelPath, '--id', created.id, '--force', '--note', 'cli test override'])
      );
      expect(advForced.result).toBe(0);
      const advJson = JSON.parse(advForced.out) as { ok: boolean; toRole: string };
      expect(advJson.ok).toBe(true);
      expect(advJson.toRole).toBe('ba');

      // rework sends back to pm
      const reworkRun = await withConsoleCapture(() =>
        runCli(['role', 'rework', modelPath, '--id', created.id, '--to', 'pm', '--reason', 'needs KPIs'])
      );
      expect(reworkRun.result).toBe(0);
      const reworkJson = JSON.parse(reworkRun.out) as { ok: boolean; toRole: string };
      expect(reworkJson.toRole).toBe('pm');

      // next-round bumps round 1 -> 2
      const nextRoundRun = await withConsoleCapture(() =>
        runCli(['role', 'next-round', modelPath, '--id', created.id, '--feedback', 'Round 2'])
      );
      expect(nextRoundRun.result).toBe(0);
      const nextRoundJson = JSON.parse(nextRoundRun.out) as { ok: boolean; round: number };
      expect(nextRoundJson.round).toBe(2);

      // unknown subcommand rejects loudly
      await expect(runCli(['role', 'bogus', modelPath])).rejects.toThrow(/Unknown role subcommand/i);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});
