import { useState } from 'react';
import { Button, Card, Pill, SectionHeading } from './ui.js';

function JsonNode({
  name,
  value,
  depth,
  defaultOpenDepth,
  forceOpen,
}: {
  name?: string;
  value: unknown;
  depth: number;
  defaultOpenDepth: number;
  forceOpen: boolean | null;
}) {
  const isArr = Array.isArray(value);
  const isObj = value !== null && typeof value === 'object' && !isArr;

  if (!isArr && !isObj) {
    const rendered = typeof value === 'string' ? `"${value}"` : String(value);
    const color =
      typeof value === 'string'
        ? 'var(--success)'
        : typeof value === 'number'
          ? 'var(--accent)'
          : typeof value === 'boolean'
            ? 'var(--warning)'
            : 'var(--text-muted)';
    return (
      <div className="json-leaf" style={{ paddingLeft: `${depth * 14}px` }}>
        {name !== undefined && <span className="json-key">{name}: </span>}
        <span style={{ color, fontFamily: 'var(--font-mono)', fontSize: 'var(--text-mono)' }}>{rendered}</span>
      </div>
    );
  }

  const entries = isArr
    ? (value as unknown[]).map((v, i) => [String(i), v] as const)
    : Object.entries(value as Record<string, unknown>);
  const summaryLabel = isArr ? `[${entries.length}]` : `{${entries.length}}`;
  const isOpen = forceOpen !== null ? forceOpen : depth < defaultOpenDepth;

  return (
    <details
      key={`${String(forceOpen)}-${depth}-${entries.length}`}
      open={isOpen}
      className="json-branch"
      style={{ paddingLeft: depth > 0 ? '14px' : '0' }}
    >
      <summary className="json-summary">
        {name !== undefined && <span className="json-key">{name} </span>}
        <Pill>{summaryLabel}</Pill>
      </summary>
      {entries.length === 0 ? (
        <div className="ui-muted" style={{ paddingLeft: '14px' }}>(empty)</div>
      ) : (
        entries.map(([k, v]) => (
          <JsonNode
            key={k}
            name={k}
            value={v}
            depth={depth + 1}
            defaultOpenDepth={defaultOpenDepth}
            forceOpen={forceOpen}
          />
        ))
      )}
    </details>
  );
}

/** Collapsible recursive JSON viewer (replaces giant flat `<pre>` dumps — `note_1797942819771`). */
export function JsonTreeView({ data, title = 'Canonical Document JSON' }: { data: unknown; title?: string }) {
  const [forceOpen, setForceOpen] = useState<boolean | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="haha-table-wrap">
      <Card>
        <SectionHeading
          aside={
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
              <Button onClick={() => setForceOpen(true)}>Expand All</Button>
              <Button onClick={() => setForceOpen(false)}>Collapse All</Button>
              <Button onClick={() => setForceOpen(null)}>Default</Button>
              <Button variant="primary" onClick={() => void handleCopy()}>
                {copied ? 'Copied' : 'Copy JSON'}
              </Button>
            </div>
          }
        >
          {title}
        </SectionHeading>
        <div className="json-tree-root">
          <JsonNode value={data} depth={0} defaultOpenDepth={2} forceOpen={forceOpen} />
        </div>
      </Card>
    </div>
  );
}
