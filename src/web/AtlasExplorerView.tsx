import { useMemo, useState } from 'react';
import type {
  MetaregistryData,
  ModelingSystemsArena,
  SensemakingData,
  VerificationToolArena,
} from '../core/atlas.js';
import type { AtlasGraphScope } from '../core/atlasGraph.js';
import modelingJson from './generated/modelingSystems.json' with { type: 'json' };
import pipelineJson from './generated/pipeline.json' with { type: 'json' };
import sensemakingJson from './generated/sensemaking.json' with { type: 'json' };
import skinsJson from './generated/skins.json' with { type: 'json' };
import sourcesJson from './generated/sources.json' with { type: 'json' };
import verificationJson from './generated/verificationTools.json' with { type: 'json' };
import workbenchJson from './generated/workbench.json' with { type: 'json' };
import { Button, Card, Pill } from './components/ui.js';

type AtlasTab = 'scorecard' | 'modeling' | 'verification' | 'sources' | 'sensemaking' | 'workbench' | 'pipeline' | 'skins';

const vtArena = verificationJson as unknown as VerificationToolArena;
const modArena = modelingJson as unknown as ModelingSystemsArena;
const metaReg = sourcesJson as unknown as MetaregistryData;
const senseData = sensemakingJson as unknown as SensemakingData;
const wbData = workbenchJson as unknown as {
  components?: Record<string, { id: string; name: string; kind: string; path: string; verifiedBy?: string[] }>;
};
const pipeData = pipelineJson as unknown as {
  stages?: Record<string, { id: string; name: string; order: number; owner?: string; script?: string }>;
  adapters?: Record<string, { id: string; name: string; sourceId: string; status?: string }>;
};
const skinsData = skinsJson as unknown as {
  packs?: Record<string, { id: string; name: string; schemaVersion: string; layoutMode: string; license?: string; rationaleStatus?: string }>;
};

export function AtlasExplorerView({
  onOpenDressedGraph,
  onClose,
}: {
  onOpenDressedGraph?: (scope: AtlasGraphScope) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<AtlasTab>('scorecard');
  const [search, setSearch] = useState('');
  const [poolFilter, setPoolFilter] = useState<'all' | 'core' | 'newcomers' | 'archived'>('all');
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [lensFilter, setLensFilter] = useState<string>('all');

  const q = search.trim().toLowerCase();

  const modEntries = useMemo(() => {
    return Object.values(modArena.tools)
      .filter((t) => {
        if (poolFilter !== 'all' && t.pool !== poolFilter) return false;
        if (domainFilter !== 'all' && !t.servesDomains.includes(domainFilter)) return false;
        if (lensFilter !== 'all' && !t.appliesLenses.includes(lensFilter)) return false;
        if (q && !`${t.id} ${t.name} ${t.summary} ${t.formalismKind}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => a.id.localeCompare(b.id));
  }, [poolFilter, domainFilter, lensFilter, q]);

  const vtEntries = useMemo(() => {
    return Object.values(vtArena.tools)
      .filter((t) => {
        if (poolFilter !== 'all' && t.pool !== poolFilter) return false;
        if (q && !`${t.id} ${t.name} ${t.summary} ${t.verificationTier}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => a.id.localeCompare(b.id));
  }, [poolFilter, q]);

  const sources = useMemo(() => {
    return Object.values(metaReg.sources)
      .filter((s) => (!q || `${s.id} ${s.name} ${s.sourceKind} ${s.summary}`.toLowerCase().includes(q)))
      .sort((a, b) => a.id.localeCompare(b.id));
  }, [q]);

  const ff = senseData.fourFunctions;
  const domainKeys = Object.keys(modArena.reverseIndex?.byDomain ?? {}).sort();
  const lensKeys = Object.keys(modArena.reverseIndex?.byLens ?? {}).sort();

  const currentGraphScope: AtlasGraphScope =
    tab === 'modeling'
      ? 'modeling'
      : tab === 'verification'
        ? 'verification'
        : tab === 'sources'
          ? 'sources'
          : tab === 'workbench'
            ? 'workbench'
            : tab === 'pipeline'
              ? 'pipeline'
              : tab === 'skins'
                ? 'skins'
                : 'atlas';

  const wbComponents = Object.values(wbData.components ?? {}).sort((a, b) => a.id.localeCompare(b.id));
  const pipeStages = Object.values(pipeData.stages ?? {}).sort((a, b) => a.order - b.order);
  const pipeAdapters = Object.values(pipeData.adapters ?? {}).sort((a, b) => a.id.localeCompare(b.id));
  const skinPacks = Object.values(skinsData.packs ?? {}).sort((a, b) => a.id.localeCompare(b.id));

  return (
    <div className="haha-table-wrap" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18 }}>Atlas &amp; Epistemic Dashboard</h2>
          <div style={{ fontSize: 12, opacity: 0.75 }}>
            Live compiled views from <code>ontology/</code> · Arena #1 ({Object.keys(vtArena.tools).length}) · Arena #2 ({Object.keys(modArena.tools).length}) · Sources ({Object.keys(metaReg.sources).length}) · Workbench ({wbComponents.length})
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          {onOpenDressedGraph && (
            <Button variant="primary" onClick={() => onOpenDressedGraph(currentGraphScope)}>
              View as Dressed Graph →
            </Button>
          )}
          <Button onClick={onClose}>Back to Stage</Button>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        {([
          ['scorecard', '4-Function Scorecard'],
          ['workbench', `Workbench (${wbComponents.length})`],
          ['pipeline', `Pipeline (${pipeStages.length}+${pipeAdapters.length})`],
          ['skins', `Skins (${skinPacks.length})`],
          ['modeling', `Arena #2: Modeling (${Object.keys(modArena.tools).length})`],
          ['verification', `Arena #1: Verification (${Object.keys(vtArena.tools).length})`],
          ['sources', `Sources (${Object.keys(metaReg.sources).length})`],
          ['sensemaking', '4B Decisions & Traces'],
        ] as Array<[AtlasTab, string]>).map(([id, label]) => (
          <Button key={id} active={tab === id} onClick={() => setTab(id)}>
            {label}
          </Button>
        ))}
      </div>

      {(tab === 'modeling' || tab === 'verification' || tab === 'sources') && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by id, name, summary..."
            style={{ minWidth: 220, padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--fg)' }}
          />
          {tab !== 'sources' && (
            <div style={{ display: 'flex', gap: 4 }}>
              {(['all', 'core', 'newcomers', 'archived'] as const).map((p) => (
                <Button key={p} active={poolFilter === p} onClick={() => setPoolFilter(p)}>
                  {p}
                </Button>
              ))}
            </div>
          )}
          {tab === 'modeling' && (
            <>
              <select
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value)}
                aria-label="Filter by ApplicationDomain"
                style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--fg)' }}
              >
                <option value="all">All Domains (reverseIndex)</option>
                {domainKeys.map((d) => (
                  <option key={d} value={d}>{d} ({modArena.reverseIndex?.byDomain[d]?.length ?? 0})</option>
                ))}
              </select>
              <select
                value={lensFilter}
                onChange={(e) => setLensFilter(e.target.value)}
                aria-label="Filter by DisciplineLens"
                style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--fg)' }}
              >
                <option value="all">All Lenses</option>
                {lensKeys.map((l) => (
                  <option key={l} value={l}>{l} ({modArena.reverseIndex?.byLens[l]?.length ?? 0})</option>
                ))}
              </select>
            </>
          )}
        </div>
      )}

      {tab === 'scorecard' && ff && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
          <Card>
            <strong>1. What (Ontology)</strong>
            <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>{ff.what.withD1ToD5}/{ff.what.totalTools}</div>
            <div style={{ fontSize: 12, opacity: 0.75 }}>Arena #1 D1–D5 + Arena #2 ({Object.keys(modArena.tools).length} entries)</div>
          </Card>
          <Card>
            <strong>2. Where (Sources)</strong>
            <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>{ff.where.verifiedSources}/{ff.where.totalSources} verified</div>
            <div style={{ fontSize: 12, opacity: 0.75 }}>{ff.where.withDoesNotCover}/{ff.where.totalSources} declare <code>doesNotCover</code></div>
          </Card>
          <Card>
            <strong>3. How (Pipeline)</strong>
            <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>{ff.how.pulledSources}/{ff.how.totalSources} pulled</div>
            <div style={{ fontSize: 12, opacity: 0.75 }}>{ff.how.linkedTools}/{ff.what.totalTools} linked ({(ff.how.linkRatio * 100).toFixed(1)}%)</div>
          </Card>
          <Card>
            <strong>4A. Reconcile (Mechanical)</strong>
            <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>{ff.reconciliation4A.autoProvenanceCount} prov · {ff.reconciliation4A.autoOpenConflictsCount} conflicts</div>
            <div style={{ fontSize: 12, opacity: 0.75 }}>Auto-emitted on {ff.reconciliation4A.receiptsScanned} Arena #1 receipts (0 hand-typing)</div>
          </Card>
          <Card>
            <strong>4B. Make Sense (Decision)</strong>
            <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>{ff.sensemaking4B.activeTradeoffCards} cards · {ff.sensemaking4B.reasoningTraces} traces</div>
            <div style={{ fontSize: 12, opacity: 0.75 }}>{ff.sensemaking4B.resolvedConflicts} resolved / {ff.sensemaking4B.openManualConflicts} open (sparse by design)</div>
          </Card>
        </div>
      )}

      {tab === 'modeling' && (
        <div style={{ overflowX: 'auto' }}>
          <table className="haha-matrix">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Purpose / Formalism</th>
                <th>SPDX</th>
                <th>Evidence</th>
                <th>Domains</th>
                <th>Lenses</th>
              </tr>
            </thead>
            <tbody>
              {modEntries.map((t) => (
                <tr key={t.id}>
                  <td><code>{t.id}</code></td>
                  <td><strong>{t.name}</strong>{t.latestVersion ? <div style={{ fontSize: 11, opacity: 0.7 }}>{t.latestVersion}</div> : null}</td>
                  <td><Pill>{t.modelingPurpose}</Pill> <Pill>{t.formalismKind}</Pill></td>
                  <td><code>{t.spdxLicense ?? 'spec-only'}</code></td>
                  <td><Pill>{t.rationaleStatus === 'verified' ? 'verified' : 'seed'}</Pill></td>
                  <td style={{ fontSize: 11 }}>{t.servesDomains.join(', ')}</td>
                  <td style={{ fontSize: 11 }}>{t.appliesLenses.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'verification' && (
        <div style={{ overflowX: 'auto' }}>
          <table className="haha-matrix">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>D2 / Tier</th>
                <th>Pool</th>
                <th>SPDX</th>
                <th>Evidence</th>
                <th>Adoption</th>
              </tr>
            </thead>
            <tbody>
              {vtEntries.map((t) => (
                <tr key={t.id}>
                  <td><code>{t.id}</code></td>
                  <td><strong>{t.name}</strong></td>
                  <td>{t.d2Family} · <Pill>{t.verificationTier}</Pill></td>
                  <td><Pill>{t.pool}</Pill></td>
                  <td><code>{t.spdxLicense ?? '—'}</code></td>
                  <td><Pill>{t.evidenceKind}</Pill></td>
                  <td style={{ fontSize: 11 }}>{t.repoAdoption}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'sources' && (
        <div style={{ overflowX: 'auto' }}>
          <table className="haha-matrix">
            <thead>
              <tr>
                <th>ID</th>
                <th>Kind</th>
                <th>Acceptance</th>
                <th>Upstream Mod</th>
                <th>Last Pulled</th>
                <th>Evidence</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s.id}>
                  <td><code>{s.id}</code></td>
                  <td>{s.sourceKind}</td>
                  <td><Pill>{s.communityAcceptance}</Pill></td>
                  <td>{s.sourceModifiedAt ?? '—'}</td>
                  <td>{s.lastPulledAt ?? 'unpulled'}</td>
                  <td><Pill>{s.rationaleStatus}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'sensemaking' && (
        <div style={{ display: 'grid', gap: 10 }}>
          {Object.values(senseData.tradeoffs).map((tr) => (
            <Card key={tr.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <strong>{tr.question}</strong>
                <Pill>{tr.rationaleStatus}</Pill>
              </div>
              <div style={{ fontSize: 12, opacity: 0.75, marginTop: 4 }}>Candidates: {tr.candidates.join(', ')}</div>
              <div style={{ fontSize: 12, marginTop: 6 }}><strong>Non-claims:</strong> {tr.nonClaims}</div>
            </Card>
          ))}
          {Object.values(senseData.traces).map((tc) => (
            <Card key={tc.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <strong>{tc.question}</strong>
                <Pill>{tc.mode} · {tc.epistemicState}</Pill>
              </div>
              <div style={{ fontSize: 12, marginTop: 6 }}>{tc.conclusion}</div>
            </Card>
          ))}
        </div>
      )}
      {tab === 'workbench' && (
        <div style={{ overflowX: 'auto' }}>
          <table className="haha-matrix">
            <thead>
              <tr><th>ID</th><th>Name</th><th>Kind</th><th>Path</th><th>Verified By</th></tr>
            </thead>
            <tbody>
              {wbComponents.map((c) => (
                <tr key={c.id}>
                  <td><code>{c.id}</code></td>
                  <td><strong>{c.name}</strong></td>
                  <td><Pill>{c.kind}</Pill></td>
                  <td><code>{c.path}</code></td>
                  <td style={{ fontSize: 11 }}>{(c.verifiedBy ?? []).join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'pipeline' && (
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="haha-matrix">
              <thead>
                <tr><th>#</th><th>Stage</th><th>Owner</th><th>Script</th></tr>
              </thead>
              <tbody>
                {pipeStages.map((s) => (
                  <tr key={s.id}>
                    <td>{s.order}</td>
                    <td><strong>{s.name}</strong><div style={{ fontSize: 11, opacity: 0.7 }}><code>{s.id}</code></div></td>
                    <td><Pill>{s.owner ?? 'code'}</Pill></td>
                    <td><code>{s.script ?? '—'}</code></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="haha-matrix">
              <thead>
                <tr><th>Adapter</th><th>Source</th><th>Status</th></tr>
              </thead>
              <tbody>
                {pipeAdapters.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.name}</strong><div style={{ fontSize: 11, opacity: 0.7 }}><code>{a.id}</code></div></td>
                    <td><code>{a.sourceId}</code></td>
                    <td><Pill>{a.status ?? 'active'}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'skins' && (
        <div style={{ overflowX: 'auto' }}>
          <table className="haha-matrix">
            <thead>
              <tr><th>ID</th><th>Name</th><th>Schema</th><th>Layout</th><th>License</th><th>Status</th></tr>
            </thead>
            <tbody>
              {skinPacks.map((p) => (
                <tr key={p.id}>
                  <td><code>{p.id}</code></td>
                  <td><strong>{p.name}</strong></td>
                  <td><Pill>v{p.schemaVersion}</Pill></td>
                  <td><code>{p.layoutMode}</code></td>
                  <td><code>{p.license ?? '—'}</code></td>
                  <td><Pill>{p.rationaleStatus ?? '—'}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
