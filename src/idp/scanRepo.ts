import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface RepoDepRow {
  name: string;
  version: string;
  scope: 'dependencies' | 'devDependencies' | 'peerDependencies';
}

export interface RepoDocRow {
  path: string;
  modifiedAt: string;
  ageDays: number;
  stale: boolean;
  bytes: number;
}

export interface RepoDirStat {
  dir: string;
  files: number;
}

export interface RepoGitCommit {
  hash: string;
  date: string;
  message: string;
}

export interface RepoIdpReport {
  repoPath: string;
  name: string;
  version?: string;
  description?: string;
  packageManager?: string;
  frameworks: string[];
  scripts: Array<{ name: string; cmd: string }>;
  deps: RepoDepRow[];
  docs: RepoDocRow[];
  directories: RepoDirStat[];
  hasPortalConfig: boolean;
  hasPnpmWorkspace: boolean;
  hasPyproject: boolean;
  hasPubspec: boolean;
  git: {
    available: boolean;
    branch?: string;
    dirtyCount?: number;
    commits: RepoGitCommit[];
  };
  scannedAt: string;
}

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'dist-web', '.next', '.astro', '.venv', 'venv', '__pycache__', '.tmp', 'target', 'coverage']);

async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function readJsonSafe(p: string): Promise<Record<string, unknown> | null> {
  try {
    const raw = await fs.readFile(p, 'utf8');
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function detectFrameworks(deps: RepoDepRow[], flags: { hasPyproject: boolean; hasPubspec: boolean }): string[] {
  const names = new Set(deps.map((d) => d.name));
  const out: string[] = [];
  if (names.has('react')) out.push('React');
  if (names.has('next')) out.push('Next.js');
  if (names.has('astro')) out.push('Astro');
  if (names.has('vite')) out.push('Vite');
  if (names.has('@xyflow/react')) out.push('React Flow');
  if (names.has('vitest')) out.push('Vitest');
  if (names.has('typescript')) out.push('TypeScript');
  if (names.has('zod')) out.push('Zod');
  if (names.has('@modelcontextprotocol/server') || names.has('@modelcontextprotocol/sdk')) out.push('MCP');
  if (flags.hasPyproject) out.push('Python');
  if (flags.hasPubspec) out.push('Flutter/Dart');
  return out;
}

export class RepoScanError extends Error {
  readonly code: string;
  readonly hints: string[];

  constructor(message: string, code: string, hints: string[]) {
    super(message);
    this.name = 'RepoScanError';
    this.code = code;
    this.hints = hints;
  }
}

const WINDOWS_DRIVE_RX = /^[a-zA-Z]:[\\/]/;
const PUBLISHED_PKG_HINT = 'Or consume the published package API via "@intuitui-labs/haha-workbench/idp" (scanLocalRepo).';

function buildPathHints(rawPath: string): string[] {
  const hints: string[] = [];
  if (process.platform !== 'win32' && WINDOWS_DRIVE_RX.test(rawPath)) {
    hints.push(`"${rawPath}" looks like a Windows drive path on ${process.platform}. Use a relative path (e.g. "." or "../my-repo") or a POSIX path.`);
  } else if (process.platform === 'win32' && rawPath.startsWith('/')) {
    hints.push(`"${rawPath}" looks like a POSIX path on Windows. Use a relative path (e.g. "." or "..\\my-repo").`);
  } else {
    hints.push('Use a relative path from the workspace root (e.g. "." or "../sibling-repo") instead of a machine-specific absolute path.');
  }
  hints.push('Configure extra repo scan roots with the HAHA_REPO_ROOTS environment variable.');
  hints.push(PUBLISHED_PKG_HINT);
  return hints;
}

/**
 * Pure local IDP repository scanner — real built-in code inside HAHA Workbench.
 * Requires ZERO running external Portal server; point at any local repo path.
 */
export async function scanLocalRepo(rawPath: string): Promise<RepoIdpReport> {
  const trimmed = rawPath.trim() || '.';
  if (process.platform !== 'win32' && WINDOWS_DRIVE_RX.test(trimmed)) {
    throw new RepoScanError(
      `Unsupported Windows drive path on ${process.platform}: ${trimmed}`,
      'UNSUPPORTED_OS_PATH',
      buildPathHints(trimmed)
    );
  }
  const repoPath = path.resolve(trimmed);
  let stat;
  try {
    stat = await fs.stat(repoPath);
  } catch {
    throw new RepoScanError(
      `Repository path not found: ${repoPath}`,
      'REPO_NOT_FOUND',
      buildPathHints(trimmed)
    );
  }
  if (!stat.isDirectory()) {
    throw new RepoScanError(
      `Not a directory: ${repoPath}`,
      'NOT_A_DIRECTORY',
      [
        'Pass the repository root directory (e.g. "."), not a file inside it.',
        PUBLISHED_PKG_HINT,
      ]
    );
  }

  const pkg = await readJsonSafe(path.join(repoPath, 'package.json'));
  const hasPortalConfig = await exists(path.join(repoPath, 'portal.config.json'));
  const hasPnpmWorkspace = await exists(path.join(repoPath, 'pnpm-workspace.yaml'));
  const hasPyproject = await exists(path.join(repoPath, 'pyproject.toml'));
  const hasPubspec = await exists(path.join(repoPath, 'pubspec.yaml'));

  const deps: RepoDepRow[] = [];
  for (const scope of ['dependencies', 'devDependencies', 'peerDependencies'] as const) {
    const map = pkg?.[scope];
    if (map && typeof map === 'object') {
      for (const [name, version] of Object.entries(map as Record<string, unknown>)) {
        deps.push({ name, version: String(version), scope });
      }
    }
  }
  deps.sort((a, b) => a.scope.localeCompare(b.scope) || a.name.localeCompare(b.name));

  const scripts: Array<{ name: string; cmd: string }> = [];
  if (pkg?.scripts && typeof pkg.scripts === 'object') {
    for (const [name, cmd] of Object.entries(pkg.scripts as Record<string, unknown>)) {
      scripts.push({ name, cmd: String(cmd) });
    }
  }

  // Walk shallow directory tree (depth <= 4) for directory stats & markdown docs
  const dirCounts = new Map<string, number>();
  const docs: RepoDocRow[] = [];
  const nowMs = Date.now();

  async function walk(dir: string, depth: number): Promise<void> {
    if (depth > 4) return;
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (SKIP_DIRS.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full, depth + 1);
      } else if (entry.isFile()) {
        const rel = path.relative(repoPath, full).replace(/\\/g, '/');
        const parts = rel.split('/');
        const bucket = parts.length > 1 ? parts.slice(0, Math.min(2, parts.length - 1)).join('/') : '(root)';
        dirCounts.set(bucket, (dirCounts.get(bucket) ?? 0) + 1);

        if (entry.name.endsWith('.md') && docs.length < 100) {
          try {
            const st = await fs.stat(full);
            const ageDays = Math.floor((nowMs - st.mtimeMs) / 86_400_000);
            docs.push({
              path: rel,
              modifiedAt: st.mtime.toISOString(),
              ageDays,
              stale: ageDays > 7,
              bytes: st.size,
            });
          } catch {
            // ignore stat error
          }
        }
      }
    }
  }

  await walk(repoPath, 0);
  docs.sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt));

  const directories = [...dirCounts.entries()]
    .map(([dir, files]) => ({ dir, files }))
    .sort((a, b) => b.files - a.files);

  // Git inspection (graceful fallback if not a git repo)
  let git: RepoIdpReport['git'] = { available: false, commits: [] };
  if (await exists(path.join(repoPath, '.git'))) {
    try {
      const [branchRes, statusRes, logRes] = await Promise.all([
        execFileAsync('git', ['branch', '--show-current'], { cwd: repoPath }),
        execFileAsync('git', ['status', '--short'], { cwd: repoPath }),
        execFileAsync('git', ['log', '-n', '8', '--date=short', '--format=%h\t%ad\t%s'], { cwd: repoPath }),
      ]);
      const commits: RepoGitCommit[] = logRes.stdout
        .trim()
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => {
          const [hash = '', date = '', ...rest] = line.split('\t');
          return { hash, date, message: rest.join('\t') };
        });
      git = {
        available: true,
        branch: branchRes.stdout.trim() || 'HEAD',
        dirtyCount: statusRes.stdout.trim() ? statusRes.stdout.trim().split(/\r?\n/).length : 0,
        commits,
      };
    } catch {
      git = { available: false, commits: [] };
    }
  }

  return {
    repoPath: repoPath.replace(/\\/g, '/'),
    name: typeof pkg?.name === 'string' ? pkg.name : path.basename(repoPath),
    version: typeof pkg?.version === 'string' ? pkg.version : undefined,
    description: typeof pkg?.description === 'string' ? pkg.description : undefined,
    packageManager: typeof pkg?.packageManager === 'string' ? pkg.packageManager : undefined,
    frameworks: detectFrameworks(deps, { hasPyproject, hasPubspec }),
    scripts,
    deps,
    docs,
    directories,
    hasPortalConfig,
    hasPnpmWorkspace,
    hasPyproject,
    hasPubspec,
    git,
    scannedAt: new Date().toISOString(),
  };
}
