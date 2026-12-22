import { useMemo, useState } from 'react';
import { ChevronLeftIcon, ExternalLinkIcon } from './components/Icons.js';
import { Button, Card, Pill, SectionHeading } from './components/ui.js';

export interface OssEntry {
  name: string;
  version: string;
  license: string;
  scope: 'Runtime' | 'Dev / Tooling' | 'Transitive' | 'Vendored';
  role: string;
  url?: string;
}

/** Exact versions & licenses read directly from node_modules/package.json on 2026-12-22. */
export const OSS_INVENTORY: OssEntry[] = [
  // Runtime dependencies
  { name: 'react', version: '19.3.1', license: 'MIT', scope: 'Runtime', role: 'Web UI rendering engine', url: 'https://react.dev/' },
  { name: 'react-dom', version: '19.3.1', license: 'MIT', scope: 'Runtime', role: 'DOM bindings for React 19', url: 'https://react.dev/' },
  { name: '@xyflow/react', version: '13.1.0', license: 'MIT', scope: 'Runtime', role: 'Interactive Graph canvas & node/edge controls', url: 'https://reactflow.dev' },
  { name: 'elkjs', version: '0.12.2', license: 'EPL-2.0 OR GPL-3.0-or-later', scope: 'Runtime', role: 'Hierarchical compound graph layout (consumed under EPL-2.0)', url: 'https://github.com/kieler/elkjs' },
  { name: '@excalidraw/excalidraw', version: '0.18.1', license: 'MIT', scope: 'Runtime', role: 'Lazy-loaded freehand Draw canvas', url: 'https://github.com/excalidraw/excalidraw' },
  { name: '@modelcontextprotocol/server', version: '2.6.0', license: 'Apache-2.0', scope: 'Runtime', role: 'Stdio MCP server exposing HAHA tools to agents', url: 'https://modelcontextprotocol.io' },
  { name: 'zod', version: '4.6.7', license: 'MIT', scope: 'Runtime', role: 'Schema validation adapter (via Standard Schema v1 port)', url: 'https://zod.dev' },
  { name: 'yaml', version: '2.9.1', license: 'ISC', scope: 'Runtime', role: 'YAML/LinkML & Placid pack parser in YamlOntologyCodec', url: 'https://eemeli.org/yaml/' },

  // Notable transitive OSS packages already bundled via Excalidraw
  { name: 'mermaid', version: '11.17.2', license: 'MIT', scope: 'Transitive', role: 'Bundled via Excalidraw (available alongside lightweight MermaidCodec)', url: 'https://mermaid.js.org' },
  { name: '@excalidraw/mermaid-to-excalidraw', version: '2.2.2', license: 'MIT', scope: 'Transitive', role: 'Mermaid-to-Excalidraw conversion (bundled via Excalidraw)', url: 'https://github.com/excalidraw/mermaid-to-excalidraw' },

  // Dev & build tooling
  { name: 'typescript', version: '5.9.3', license: 'Apache-2.0', scope: 'Dev / Tooling', role: 'Type checking & library declarations', url: 'https://www.typescriptlang.org/' },
  { name: 'vite', version: '8.4.5', license: 'MIT', scope: 'Dev / Tooling', role: 'Web bundler, dev server & built-in /api/haha/idp middleware', url: 'https://vite.dev' },
  { name: '@vitejs/plugin-react', version: '6.3.1', license: 'MIT', scope: 'Dev / Tooling', role: 'React Fast Refresh & JSX transform for Vite', url: 'https://github.com/vitejs/vite-plugin-react' },
  { name: 'vitest', version: '5.1.2', license: 'MIT', scope: 'Dev / Tooling', role: 'Unit, codec, capability & purity test suite', url: 'https://vitest.dev' },
  { name: 'tsx', version: '4.23.16', license: 'MIT', scope: 'Dev / Tooling', role: 'TypeScript execution helper for tooling', url: 'https://tsx.hirok.io' },

  // Vendored zero-dep internal bricks
  { name: 'Sovereign Portal Bricks', version: 'vendored 2026-12-22', license: 'Internal (C:\\x)', scope: 'Vendored', role: 'theme.css, base.css, auditPin.js (patched owner/agent), sidePanel.js, typeLab.js, freshnessBanner.js, statsGrid.js, dataTable.js' },
];

type LicenseFilter = 'All' | 'MIT' | 'Apache-2.0' | 'EPL-2.0' | 'ISC' | 'Vendored';

function licenseTone(license: string): 'success' | 'accent' | 'warning' | 'neutral' {
  if (license === 'MIT' || license === 'ISC') return 'success';
  if (license.startsWith('Apache')) return 'accent';
  if (license.includes('EPL')) return 'warning';
  return 'neutral';
}

export function OssLicensesView({ onClose }: { onClose: () => void }) {
  const [filter, setFilter] = useState<LicenseFilter>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return OSS_INVENTORY.filter((item) => {
      if (filter !== 'All') {
        if (filter === 'Vendored' && item.scope !== 'Vendored') return false;
        else if (filter === 'EPL-2.0' && !item.license.includes('EPL-2.0')) return false;
        else if (filter !== 'Vendored' && filter !== 'EPL-2.0' && item.license !== filter) return false;
      }
      if (!q) return true;
      return `${item.name} ${item.role} ${item.license} ${item.scope}`.toLowerCase().includes(q);
    });
  }, [filter, query]);

  const counts = useMemo(() => {
    const mit = OSS_INVENTORY.filter((x) => x.license === 'MIT').length;
    const apache = OSS_INVENTORY.filter((x) => x.license === 'Apache-2.0').length;
    const epl = OSS_INVENTORY.filter((x) => x.license.includes('EPL-2.0')).length;
    return { total: OSS_INVENTORY.length, mit, apache, epl };
  }, []);

  return (
    <div className="haha-table-wrap" style={{ maxWidth: '920px', margin: '0 auto', width: '100%' }}>
      <Card>
        <SectionHeading
          aside={
            <Button onClick={onClose}>
              <ChevronLeftIcon size={15} /> Back to Workbench
            </Button>
          }
        >
          OSS &amp; Licenses
        </SectionHeading>
        <div className="ui-muted">
          Verified directly from installed <code>node_modules/**/package.json</code>. HAHA&apos;s own Core IR (<code>src/core</code>) and Hexagonal Ports (<code>src/ports</code>) carry <strong>0 external runtime dependencies</strong>.
        </div>
        <div className="haha-stats-grid" style={{ marginTop: '0.75rem' }}>
          <Card><div className="ui-muted">Listed Credits</div><div className="haha-kpi">{counts.total}</div></Card>
          <Card><div className="ui-muted">MIT Licensed</div><div className="haha-kpi">{counts.mit}</div></Card>
          <Card><div className="ui-muted">Apache-2.0</div><div className="haha-kpi">{counts.apache}</div></Card>
          <Card><div className="ui-muted">EPL-2.0 (elkjs)</div><div className="haha-kpi">{counts.epl}</div></Card>
        </div>
      </Card>

      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center', marginBottom: '0.75rem' }}>
          {(['All', 'MIT', 'Apache-2.0', 'EPL-2.0', 'ISC', 'Vendored'] as LicenseFilter[]).map((f) => (
            <Button key={f} active={filter === f} onClick={() => setFilter(f)}>
              {f}
            </Button>
          ))}
          <input
            className="ui-input"
            style={{ maxWidth: '240px', marginLeft: 'auto' }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter packages…"
            aria-label="Filter OSS packages"
          />
        </div>

        <div style={{ overflow: 'auto' }}>
          <table className="haha-table">
            <thead>
              <tr>
                <th>Package / Brick</th>
                <th>Version</th>
                <th>License</th>
                <th>Scope</th>
                <th>Role in HAHA Workbench</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.name}>
                  <td>
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', textDecoration: 'none' }}
                      >
                        <code>{item.name}</code>
                        <ExternalLinkIcon size={12} />
                      </a>
                    ) : (
                      <code>{item.name}</code>
                    )}
                  </td>
                  <td><code>{item.version}</code></td>
                  <td><Pill tone={licenseTone(item.license)}>{item.license}</Pill></td>
                  <td><Pill>{item.scope}</Pill></td>
                  <td className="ui-muted">{item.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <SectionHeading>License Notice Summary</SectionHeading>
        <div className="ui-muted">
          <code>@intuitui-labs/haha-workbench</code> itself is released under the <strong>MIT License</strong>.
          <code> elkjs</code> is dual-licensed <code>EPL-2.0 OR GPL-3.0-or-later</code> and consumed here under <strong>EPL-2.0</strong> as an unmodified npm dependency behind <code>ILayoutPort</code>.
          <code> @modelcontextprotocol/server</code> and <code>typescript</code> are <strong>Apache-2.0</strong>.
          <code> yaml</code> is <strong>ISC</strong>.
        </div>
      </Card>
    </div>
  );
}
