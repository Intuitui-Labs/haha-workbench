/**
 * Phase 6: Read-only / Opt-in Git Worktree Inspector for Multi-Branch Previews
 * Lists existing worktrees for the active repo; never auto-merges or auto-pushes.
 */

import { execFileSync } from 'node:child_process';

export function listRepoWorktrees(repoRoot) {
  try {
    const out = execFileSync('git', ['-C', repoRoot, 'worktree', 'list', '--porcelain'], {
      encoding: 'utf8',
      timeout: 5000,
    });
    const worktrees = [];
    let current = {};
    for (const line of out.split('\n')) {
      if (!line.trim()) {
        if (current.path) worktrees.push(current);
        current = {};
        continue;
      }
      const [key, ...rest] = line.split(' ');
      const val = rest.join(' ');
      if (key === 'worktree') current.path = val;
      else if (key === 'HEAD') current.head = val;
      else if (key === 'branch') current.branch = val.replace(/^refs\/heads\//, '');
      else if (key === 'detached') current.detached = true;
    }
    if (current.path) worktrees.push(current);
    return { ok: true, worktrees };
  } catch (err) {
    return { ok: false, worktrees: [], error: String(err.message || err).slice(0, 200) };
  }
}
