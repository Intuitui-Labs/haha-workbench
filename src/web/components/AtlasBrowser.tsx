import { useEffect, useMemo, useState } from 'react';
import {
  ATLAS_LEVELS,
  ATLAS_ONTOLOGY_KIND_META,
  ATLAS_TERMINOLOGY_GUARDRAILS,
  filterAtlasEntries,
  getAllAtlasDomains,
  getAtlasDomainsForWorkbench,
  getAtlasEntryRationaleStatus,
  renderAtlasDomainMarkdown,
  type AtlasLevel,
  type AtlasStatus,
  type AtlasWorkbenchId,
} from '../../core/atlas.js';
import { DownloadIcon } from './Icons.js';
import { Button, Card, Pill } from './ui.js';

const statusTone = (status: AtlasStatus): 'success' | 'warning' | 'neutral' => {
  if (status === 'built') return 'success';
  if (status === 'partial') return 'warning';
  return 'neutral';
};

export function AtlasBrowser({
  workbenchId,
  initialDomainId = 'general',
  onNotify,
}: {
  workbenchId?: string;
  initialDomainId?: string;
  onNotify?: (msg: string) => void;
}) {
  const [showAllDomains, setShowAllDomains] = useState(false);
  const [selectedDomainId, setSelectedDomainId] = useState(initialDomainId);
  const [scopeToWorkbench, setScopeToWorkbench] = useState(Boolean(workbenchId));
  const [levelFilter, setLevelFilter] = useState<AtlasLevel | 'all'>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    setSelectedDomainId(initialDomainId);
    setScopeToWorkbench(Boolean(workbenchId) && initialDomainId === 'general');
    setLevelFilter('all');
    setQuery('');
    if (workbenchId && !getAtlasDomainsForWorkbench(workbenchId, false).some((d) => d.id === initialDomainId)) {
      setShowAllDomains(true);
    }
  }, [initialDomainId, workbenchId]);

  const domains = useMemo(
    () => (workbenchId ? getAtlasDomainsForWorkbench(workbenchId, showAllDomains) : getAllAtlasDomains()),
    [workbenchId, showAllDomains]
  );

  const activeDomain = useMemo(() => {
    return domains.find((d) => d.id === selectedDomainId) ?? getAllAtlasDomains().find((d) => d.id === selectedDomainId) ?? domains[0]!;
  }, [domains, selectedDomainId]);

  const effectiveWb = scopeToWorkbench && workbenchId ? workbenchId : undefined;

  const filteredEntries = useMemo(
    () => filterAtlasEntries(activeDomain, { workbenchId: effectiveWb, level: levelFilter, query }),
    [activeDomain, effectiveWb, levelFilter, query]
  );

  const filteredLadders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeDomain.strengthLadders.filter((lad) => {
      if (effectiveWb && !lad.workbenches.includes(effectiveWb as AtlasWorkbenchId)) return false;
      if (!q) return true;
      const hay = `${lad.title} ${lad.context} ${lad.steps.map((s) => `${s.term} ${s.claim} ${s.whenToUse}`).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [activeDomain, effectiveWb, query]);

  const handleDownloadAtlasMd = () => {
    const md = renderAtlasDomainMarkdown(activeDomain, effectiveWb);
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atlas-${activeDomain.id}${effectiveWb ? `-${effectiveWb}` : ''}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.(`Exported Atlas Markdown for ${activeDomain.label}`);
  };

  return (
    <div className="atlas-root">
      <div className="atlas-domain-bar" role="tablist" aria-label="Atlas domains">
        {domains.map((d) => (
          <button
            key={d.id}
            type="button"
            role="tab"
            aria-selected={activeDomain.id === d.id}
            className={`atlas-chip${activeDomain.id === d.id ? ' is-active' : ''}`}
            onClick={() => setSelectedDomainId(d.id)}
            title={`${ATLAS_ONTOLOGY_KIND_META[d.ontologyKind].label} — ${ATLAS_ONTOLOGY_KIND_META[d.ontologyKind].description}`}
          >
            {d.label} <span className="ui-muted">({ATLAS_ONTOLOGY_KIND_META[d.ontologyKind].shortLabel})</span>
          </button>
        ))}
        {workbenchId && (
          <button
            type="button"
            className="atlas-chip atlas-chip-muted"
            onClick={() => setShowAllDomains((v) => !v)}
          >
            {showAllDomains ? 'Workbench domains only' : `+ All ${getAllAtlasDomains().length} domains`}
          </button>
        )}
      </div>

      <Card className="atlas-summary-card">
        <div className="atlas-summary-head">
          <div>
            <strong>{activeDomain.label}</strong>
            <Pill tone="accent" className="atlas-inline-pill">
              {ATLAS_ONTOLOGY_KIND_META[activeDomain.ontologyKind].shortLabel}
            </Pill>
            {activeDomain.rationaleStatus && (
              <Pill tone={activeDomain.rationaleStatus === 'verified' ? 'success' : 'warning'} className="atlas-inline-pill">
                {activeDomain.rationaleStatus}
              </Pill>
            )}
          </div>
          <Button onClick={handleDownloadAtlasMd} title="Download this Atlas view as Markdown">
            <DownloadIcon size={13} /> Atlas .md
          </Button>
        </div>
        <p className="ui-muted atlas-summary-text">{activeDomain.summary}</p>
        <div className="atlas-controls">
          <input
            type="search"
            className="ui-input atlas-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter terms, DSLs, formats (.xlsx, bpmn, functor)…"
            aria-label="Filter atlas entries"
          />
          <div className="atlas-level-row" role="group" aria-label="Epistemic level filter (E0-E3)">
            {(['all', 'E0', 'E1', 'E2', 'E3'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                className={`atlas-mini-btn${levelFilter === lvl ? ' is-active' : ''}`}
                onClick={() => setLevelFilter(lvl)}
                title="E0–E3 = EpistemicLevel (Intuition..Formal — disjoint from L0–L3 ArchitectureLayer, D1–D5 IndexingDepth, and V0–V4+ VerificationTier)"
              >
                {lvl === 'all' ? 'All E0–E3' : lvl}
              </button>
            ))}
            {workbenchId && (
              <button
                type="button"
                className={`atlas-mini-btn${scopeToWorkbench ? ' is-active' : ''}`}
                onClick={() => setScopeToWorkbench((v) => !v)}
                title="Toggle between entries used in this workbench vs. all workbenches in this domain"
              >
                {scopeToWorkbench ? `Scope: ${workbenchId}` : 'Scope: all workbenches'}
              </button>
            )}
          </div>
        </div>
        <div className="atlas-legend ui-muted">
          <Pill tone="success">built</Pill> runnable now · <Pill tone="warning">partial</Pill> in IR / one-way ·{' '}
          <Pill tone="neutral">reference</Pill> indexed for pull-on-demand ·{' '}
          <Pill tone="warning">unverified_seed</Pill> not yet Layer-M audited
        </div>
        <div className="atlas-legend ui-muted">
          {ATLAS_TERMINOLOGY_GUARDRAILS.map((g) => (
            <span key={g.token} title={g.meaning} style={{ marginRight: 8 }}>
              <code>{g.token}</code> {g.name}
            </span>
          ))}
        </div>
      </Card>

      <div className="atlas-sections">
        {ATLAS_LEVELS.map((lvl) => {
          const items = filteredEntries.filter((e) => e.level === lvl.id);
          if (items.length === 0) return null;
          return (
            <details key={lvl.id} className="atlas-section" open>
              <summary className="atlas-section-summary">
                <span><strong>{lvl.label}</strong></span>
                <Pill tone="neutral">{items.length}</Pill>
              </summary>
              <p className="ui-muted atlas-level-desc">{lvl.description}</p>
              <div className="atlas-entry-list">
                {items.map((item) => {
                  const rStatus = getAtlasEntryRationaleStatus(item);
                  return (
                    <div key={item.id} className="atlas-entry">
                      <div className="atlas-entry-head">
                        <strong>{item.name}</strong>
                        <div className="atlas-badges">
                          <Pill tone={statusTone(item.status)}>{item.status}</Pill>
                          <Pill tone={rStatus === 'verified' ? 'success' : 'warning'}>{rStatus}</Pill>
                          <Pill tone="neutral">{item.kind}</Pill>
                          {item.ecosystem && <Pill tone="accent">{item.ecosystem}</Pill>}
                        </div>
                      </div>
                      <p className="atlas-entry-summary">{item.summary}</p>
                      <div className="atlas-entry-meta ui-muted">
                        <span>Workbenches: {item.workbenches.join(', ')}</span>
                        {item.exportsTo && item.exportsTo.length > 0 && (
                          <span>· Formats: <code>{item.exportsTo.join(' ')}</code></span>
                        )}
                      </div>
                      {item.precaution && (
                        <div className="atlas-precaution">
                          <strong>Precaution:</strong> {item.precaution}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </details>
          );
        })}

        {filteredEntries.length === 0 && (
          <Card className="ui-muted">
            No level entries match this filter. Try switching to <strong>All Levels</strong> or <strong>Scope: all workbenches</strong>.
          </Card>
        )}

        {filteredLadders.length > 0 && (
          <details className="atlas-section" open>
            <summary className="atlas-section-summary">
              <span><strong>Strength Ladders (&ldquo;Don&rsquo;t Confuse With&rdquo;)</strong></span>
              <Pill tone="accent">{filteredLadders.length}</Pill>
            </summary>
            {filteredLadders.map((lad) => (
              <div key={lad.id} className="atlas-ladder">
                <div className="atlas-ladder-title"><strong>{lad.title}</strong></div>
                <p className="ui-muted atlas-level-desc">{lad.context}</p>
                <ol className="atlas-ladder-list">
                  {lad.steps.map((s) => (
                    <li key={s.rank}>
                      <strong>{s.term}</strong> — {s.claim}. <span className="ui-muted">Use for: {s.whenToUse}.</span>
                      {s.watchOut && <div className="atlas-watchout">Watch out: {s.watchOut}</div>}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </details>
        )}

        <details className="atlas-section" open>
          <summary className="atlas-section-summary">
            <span><strong>Common Formats (Corporate &amp; OSS)</strong></span>
            <Pill tone="neutral">{activeDomain.commonFormats.length}</Pill>
          </summary>
          <div className="atlas-table-wrap">
            <table className="atlas-table">
              <thead>
                <tr>
                  <th>Format</th>
                  <th>Ecosystem</th>
                  <th>Dir</th>
                  <th>Status</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {activeDomain.commonFormats.map((f) => (
                  <tr key={f.format}>
                    <td><code>{f.format}</code></td>
                    <td>{f.ecosystem}</td>
                    <td>{f.direction}</td>
                    <td><Pill tone={statusTone(f.status)}>{f.status}</Pill></td>
                    <td>{f.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>

        <details className="atlas-section" open>
          <summary className="atlas-section-summary">
            <span><strong>Precautions &amp; Common AI Traps</strong></span>
            <Pill tone="warning">{activeDomain.precautions.length}</Pill>
          </summary>
          <ul className="atlas-precaution-list">
            {activeDomain.precautions.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </details>
      </div>
    </div>
  );
}
