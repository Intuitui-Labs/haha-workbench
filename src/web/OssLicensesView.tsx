import { useMemo, useState } from 'react';
import { ChevronLeftIcon, ExternalLinkIcon } from './components/Icons.js';
import { Button, Card, Pill, SectionHeading } from './components/ui.js';
import generatedInventory from './generated/ossInventory.json';

export interface OssEntry {
  name: string;
  version: string;
  license: string;
  scope: string;
  role: string;
  url?: string;
}

export const OSS_INVENTORY: OssEntry[] = generatedInventory.entries;

function licenseTone(license: string): 'success' | 'accent' | 'warning' | 'neutral' {
  if (license === 'MIT' || license === 'ISC' || license === 'BSD-3-Clause') return 'success';
  if (license.startsWith('Apache')) return 'accent';
  if (license.includes('EPL')) return 'warning';
  return 'neutral';
}

function normalizeLicenseKey(license: string): string {
  if (license.includes('EPL-2.0')) return 'EPL-2.0';
  if (license.toLowerCase().includes('vendored')) return 'Vendored';
  return license;
}

export function OssLicensesView({ onClose }: { onClose: () => void }) {
  const [filter, setFilter] = useState<string>('All');
  const [query, setQuery] = useState('');

  const filterButtons = useMemo(() => {
    const keys = new Set<string>();
    for (const item of OSS_INVENTORY) {
      keys.add(item.scope === 'Vendored' ? 'Vendored' : normalizeLicenseKey(item.license));
    }
    return ['All', ...[...keys].sort()];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return OSS_INVENTORY.filter((item) => {
      if (filter !== 'All') {
        const key = item.scope === 'Vendored' ? 'Vendored' : normalizeLicenseKey(item.license);
        if (key !== filter) return false;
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
          Generated dynamically from <code>{generatedInventory.source}</code> via{' '}
          <code>pnpm run oss:generate</code>. HAHA&apos;s Core IR (<code>src/core</code>) and Hexagonal Ports (<code>src/ports</code>) carry <strong>0 external runtime dependencies</strong>.
        </div>
        <div className="haha-stats-grid" style={{ marginTop: '0.75rem' }}>
          <Card><div className="ui-muted">Listed Credits</div><div className="haha-kpi">{counts.total}</div></Card>
          <Card><div className="ui-muted">MIT Licensed</div><div className="haha-kpi">{counts.mit}</div></Card>
          <Card><div className="ui-muted">Apache-2.0</div><div className="haha-kpi">{counts.apache}</div></Card>
          <Card><div className="ui-muted">EPL-2.0</div><div className="haha-kpi">{counts.epl}</div></Card>
        </div>
      </Card>

      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center', marginBottom: '0.75rem' }}>
          {filterButtons.map((f) => (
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
                <th>Description / Files</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={`${item.scope}:${item.name}`}>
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
          <code>{generatedInventory.packageName}</code> v<code>{generatedInventory.packageVersion}</code> is released under the{' '}
          <strong>{generatedInventory.packageLicense} License</strong>. Dual-licensed dependencies (such as <code>elkjs</code>) are consumed under their permissive option behind hexagonal ports.
        </div>
      </Card>
    </div>
  );
}
