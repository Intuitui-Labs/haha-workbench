import { useEffect, useMemo, useState } from 'react';
import type { RepoIdpReport } from '../idp/scanRepo.js';
import { Button, Card, Pill, SectionHeading, Select } from './components/ui.js';

interface RepoPreset {
  id: string;
  label: string;
  path: string;
}

type IdpTab = 'overview' | 'deps' | 'docs' | 'structure' | 'git';

/**
 * Real built-in IDP view running directly against HAHA's own `/api/haha/idp` middleware.
 * Connects to ANY local repo path — ZERO dependency on an external Portal server on :4242.
 */
export function IdpPortalView({
  defaultRepoPath = '',
  onOpenSample,
}: {
  defaultRepoPath?: string;
  onOpenSample: (sampleId: string) => void;
}) {
  const initialTarget = defaultRepoPath.trim() || '.';
  const [presets, setPresets] = useState<RepoPreset[]>([]);
  const [repoPath, setRepoPath] = useState(initialTarget);
  const [inputPath, setInputPath] = useState(initialTarget);
  const [report, setReport] = useState<RepoIdpReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorHints, setErrorHints] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<IdpTab>('overview');
  const [depQuery, setDepQuery] = useState('');

  useEffect(() => {
    void fetch('/api/haha/repos')
      .then((r) => (r.ok ? r.json() : { repos: [] }))
      .then((data: { repos?: RepoPreset[] }) => {
        if (Array.isArray(data.repos)) setPresets(data.repos);
      })
      .catch(() => {});
  }, []);

  const loadRepo = (target: string) => {
    const trimmed = target.trim() || '.';
    setLoading(true);
    setError(null);
    setErrorHints([]);
    void fetch(`/api/haha/idp?path=${encodeURIComponent(trimmed)}`)
      .then(async (r) => {
        const contentType = r.headers.get('content-type') ?? '';
        if (!contentType.includes('application/json')) {
          const err = new Error('Local IDP API (/api/haha/idp) is not active in this static hosting mode.') as Error & { hints?: string[] };
          err.hints = [
            'Run "pnpm run dev" or "pnpm run preview" locally to enable live repo scanning.',
            'Use relative paths (e.g. "." or "../my-repo") instead of machine-specific absolute paths.',
            'Or import a pre-generated JSON snapshot / consume the published "@intuitui-labs/haha-workbench/idp" package.',
          ];
          throw err;
        }
        const body = (await r.json()) as RepoIdpReport & { error?: string; hints?: string[] };
        if (!r.ok) {
          const err = new Error(body.error || `HTTP ${r.status}`) as Error & { hints?: string[] };
          err.hints = Array.isArray(body.hints) ? body.hints : [];
          throw err;
        }
        return body;
      })
      .then((data) => {
        setReport(data);
        setRepoPath(trimmed);
        setInputPath(trimmed);
      })
      .catch((err: unknown) => {
        setReport(null);
        setError(err instanceof Error ? err.message : String(err));
        const hints = (err as { hints?: string[] })?.hints;
        setErrorHints(
          Array.isArray(hints) && hints.length > 0
            ? hints
            : [
                'Start the dev/preview server with "pnpm run dev" to enable /api/haha/idp.',
                'Use a relative path like "." or "../sibling-repo" rather than a hardcoded path.',
                'Or install/use the published "@intuitui-labs/haha-workbench/idp" export directly.',
              ]
        );
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRepo(defaultRepoPath);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultRepoPath]);

  const filteredDeps = useMemo(() => {
    if (!report) return [];
    const q = depQuery.trim().toLowerCase();
    return q
      ? report.deps.filter((d) => d.name.toLowerCase().includes(q) || d.scope.toLowerCase().includes(q))
      : report.deps;
  }, [report, depQuery]);

  const staleDocsCount = useMemo(() => report?.docs.filter((d) => d.stale).length ?? 0, [report]);

  return (
    <div className="haha-table-wrap">
      <Card>
        <SectionHeading aside={report ? <Pill tone="success">Live Local Scan</Pill> : <Pill tone="neutral">Idle</Pill>}>
          IDP — Local Repo Intelligence
        </SectionHeading>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          {presets.length > 0 && (
            <Select
              value={presets.some((p) => p.path === repoPath) ? repoPath : ''}
              onChange={(e) => {
                if (e.target.value) loadRepo(e.target.value);
              }}
              aria-label="Pick local repository"
            >
              <option value="">Pick repo…</option>
              {presets.map((p) => (
                <option key={p.path} value={p.path}>{p.label}</option>
              ))}
            </Select>
          )}
          <input
            className="ui-input"
            style={{ flex: '1 1 260px' }}
            value={inputPath}
            onChange={(e) => setInputPath(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') loadRepo(inputPath);
            }}
            placeholder="Relative path (e.g. . or ../my-repo)"
            aria-label="Target repository path"
          />
          <Button variant="primary" onClick={() => loadRepo(inputPath)} disabled={loading}>
            {loading ? 'Scanning…' : 'Scan Repo'}
          </Button>
        </div>
        {error && (
          <Card tone="error" style={{ marginTop: '0.65rem' }}>
            <div>{error}</div>
            {errorHints.length > 0 && (
              <ul className="ui-muted" style={{ margin: '0.45rem 0 0', paddingLeft: '1.2rem', fontSize: '0.82rem' }}>
                {errorHints.map((hint, i) => (
                  <li key={i}>{hint}</li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </Card>

      {report && (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
            {([
              ['overview', 'Overview'],
              ['deps', `Deps (${report.deps.length})`],
              ['docs', `Docs (${report.docs.length})`],
              ['structure', `Structure (${report.directories.length})`],
              ['git', `Git (${report.git.commits.length})`],
            ] as Array<[IdpTab, string]>).map(([id, label]) => (
              <Button key={id} active={tab === id} onClick={() => setTab(id)}>
                {label}
              </Button>
            ))}
          </div>

          {tab === 'overview' && (
            <>
              <div className="haha-stats-grid">
                <Card>
                  <div className="ui-muted">Package</div>
                  <div className="haha-kpi">{report.version ?? '—'}</div>
                  <div className="ui-muted">{report.name}</div>
                </Card>
                <Card>
                  <div className="ui-muted">Dependencies</div>
                  <div className="haha-kpi">{report.deps.length}</div>
                </Card>
                <Card>
                  <div className="ui-muted">Markdown Docs</div>
                  <div className="haha-kpi">{report.docs.length}</div>
                  <div className="ui-muted">{staleDocsCount} stale (&gt;7d)</div>
                </Card>
                <Card>
                  <div className="ui-muted">Git</div>
                  <div className="haha-kpi">{report.git.available ? report.git.branch : 'N/A'}</div>
                  <div className="ui-muted">{report.git.available ? `${report.git.dirtyCount} uncommitted` : 'no .git'}</div>
                </Card>
              </div>
              <Card>
                <SectionHeading>Detected Stack &amp; Signals</SectionHeading>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {report.frameworks.map((fw) => <Pill key={fw} tone="accent">{fw}</Pill>)}
                  {report.hasPortalConfig && <Pill tone="success">portal.config.json</Pill>}
                  {report.hasPnpmWorkspace && <Pill tone="success">pnpm-workspace</Pill>}
                  {report.hasPyproject && <Pill>pyproject.toml</Pill>}
                  {report.hasPubspec && <Pill>pubspec.yaml</Pill>}
                </div>
                {report.description && <p className="ui-muted" style={{ marginTop: '0.55rem' }}>{report.description}</p>}
              </Card>
              <Card>
                <SectionHeading>Scripts ({report.scripts.length})</SectionHeading>
                <table className="haha-table">
                  <thead><tr><th>Name</th><th>Command</th></tr></thead>
                  <tbody>
                    {report.scripts.map((s) => (
                      <tr key={s.name}><td><code>{s.name}</code></td><td><code>{s.cmd}</code></td></tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            </>
          )}

          {tab === 'deps' && (
            <Card>
              <SectionHeading aside={<input className="ui-input" style={{ width: '220px' }} placeholder="Filter deps…" value={depQuery} onChange={(e) => setDepQuery(e.target.value)} />}>
                Dependencies ({filteredDeps.length})
              </SectionHeading>
              <table className="haha-table">
                <thead><tr><th>Name</th><th>Version</th><th>Scope</th></tr></thead>
                <tbody>
                  {filteredDeps.map((d) => (
                    <tr key={`${d.scope}:${d.name}`}>
                      <td><code>{d.name}</code></td>
                      <td><code>{d.version}</code></td>
                      <td><Pill>{d.scope}</Pill></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          {tab === 'docs' && (
            <Card>
              <SectionHeading aside={staleDocsCount > 0 ? <Pill tone="warning">{staleDocsCount} stale</Pill> : <Pill tone="success">All fresh</Pill>}>
                Docs &amp; Freshness
              </SectionHeading>
              <table className="haha-table">
                <thead><tr><th>Path</th><th>Age</th><th>Status</th><th>Size</th></tr></thead>
                <tbody>
                  {report.docs.map((d) => (
                    <tr key={d.path}>
                      <td><code>{d.path}</code></td>
                      <td>{d.ageDays}d</td>
                      <td><Pill tone={d.stale ? 'warning' : 'success'}>{d.stale ? 'stale' : 'fresh'}</Pill></td>
                      <td>{d.bytes} B</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          {tab === 'structure' && (
            <Card>
              <SectionHeading>Directory Rollup (depth 2)</SectionHeading>
              <table className="haha-table">
                <thead><tr><th>Directory</th><th>Files</th></tr></thead>
                <tbody>
                  {report.directories.map((dir) => (
                    <tr key={dir.dir}><td><code>{dir.dir}</code></td><td>{dir.files}</td></tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          {tab === 'git' && (
            <Card>
              <SectionHeading aside={report.git.available ? <Pill tone="accent">{report.git.branch}</Pill> : <Pill>No Git</Pill>}>
                Recent Commits
              </SectionHeading>
              {report.git.commits.length === 0 ? (
                <div className="ui-muted">No commits found.</div>
              ) : (
                <table className="haha-table">
                  <thead><tr><th>Hash</th><th>Date</th><th>Message</th></tr></thead>
                  <tbody>
                    {report.git.commits.map((c) => (
                      <tr key={c.hash}><td><code>{c.hash}</code></td><td>{c.date}</td><td>{c.message}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          )}
        </>
      )}

      <Card>
        <SectionHeading>Jump to Related Ontology / Architecture</SectionHeading>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
          <Button onClick={() => onOpenSample('meta-kernel-ontology')}>Meta-Ontology (LinkML)</Button>
          <Button onClick={() => onOpenSample('placid-sdlc-pack')}>Placid SDLC Pack</Button>
        </div>
      </Card>
    </div>
  );
}
