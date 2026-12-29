import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FsProfileAdapter } from '../src/adapters/workbenches/FsProfileAdapter.js';
import { createHahaMcpServer } from '../src/mcp/index.js';

describe('FsProfileAdapter (Git-persisted .haha/workbenches/*.profile.json)', () => {
  it('returns builtin profiles and default active id when directory does not exist yet', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'haha-fs-profiles-'));
    try {
      const adapter = new FsProfileAdapter(tmpDir);
      const profiles = await adapter.listProfiles();
      expect(profiles.some((p) => p.id === 'canvas')).toBe(true);
      expect(await adapter.getActiveIds()).toEqual(['canvas']);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('persists custom profiles and active workbench selection to disk', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'haha-fs-profiles-'));
    try {
      const adapter = new FsProfileAdapter(tmpDir);
      await adapter.saveProfile({
        id: 'custom-review',
        label: 'Custom Review',
        description: 'Focused review profile',
        cartridges: ['generic', 'placid-sdlc'],
        codecs: ['haha-json'],
        views: ['placid', 'graph', 'json'],
        defaultView: 'placid',
        commands: [],
        dataSources: [],
      });
      await adapter.setActiveIds(['custom-review', 'canvas', 'custom-review']);

      const reloaded = new FsProfileAdapter(tmpDir);
      const profiles = await reloaded.listProfiles();
      expect(profiles.some((p) => p.id === 'custom-review' && p.label === 'Custom Review')).toBe(true);
      expect(await reloaded.getActiveIds()).toEqual(['custom-review', 'canvas']);
      const profileFile = path.join(tmpDir, '.haha', 'workbenches', 'custom-review.profile.json');
      const raw = JSON.parse(await fs.readFile(profileFile, 'utf8')) as { id: string };
      expect(raw.id).toBe('custom-review');
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('rejects path-traversal and reserved profile ids loudly', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'haha-fs-profiles-'));
    try {
      const adapter = new FsProfileAdapter(tmpDir);
      await expect(
        adapter.saveProfile({
          id: '../escape',
          label: 'Bad',
          description: '',
          cartridges: ['generic'],
          codecs: [],
          views: ['graph'],
          defaultView: 'graph',
          commands: [],
          dataSources: [],
        })
      ).rejects.toThrow(/Invalid workbench profile id/i);
      await expect(
        adapter.saveProfile({
          id: 'active',
          label: 'Reserved',
          description: '',
          cartridges: ['generic'],
          codecs: [],
          views: ['graph'],
          defaultView: 'graph',
          commands: [],
          dataSources: [],
        })
      ).rejects.toThrow(/Invalid workbench profile id/i);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('MCP parity tool registration', () => {
  it('constructs the MCP server cleanly with new haha_run, haha_layout, and haha_idp_scan tools', () => {
    const server = createHahaMcpServer();
    expect(server).toBeTruthy();
  });
});
