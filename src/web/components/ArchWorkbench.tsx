import { useMemo, useState } from 'react';
import {
  INVARIANT_PRESETS,
  computeModuleBlastRadius,
  evaluateArchitectureRules,
  normalizeAdr,
  validateAdr,
  validateModulePaths,
  type AdrStatus,
  type ArchAdr,
  type RequirementItem,
} from '../../cartridges/placid-sdlc/index.js';
import type { GraphPayload } from '../../core/payloads.js';
import { Button, Pill, Select } from './ui.js';

type ArchTab = 'modules' | 'checks' | 'adr' | 'invariants';

const RUNNABLE_ARCH_TOOLS: Array<{ id: string; label: string; summary: string }> = [
  {
    id: 'arch:depcruise-archunit',
    label: 'ArchUnit & depcruise',
    summary: 'Dual-port static import/cycle verification over the real repo.',
  },
  {
    id: 'arch:purity-gate',
    label: 'Zero-Dep Purity Gate',
    summary: 'Enforce zero UI/layout/schema/Node imports inside core & cartridges.',
  },
  {
    id: 'dev:tsc-check',
    label: 'TypeScript Check',
    summary: 'Strict workspace-wide type boundary verification.',
  },
];

const fieldBox: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '0.5rem 0.6rem',
  borderRadius: '7px',
  border: '1px solid rgba(15, 23, 42, 0.14)',
  background: 'var(--bg-elevated, #ffffff)',
  color: 'inherit',
  fontSize: '0.82rem',
  fontFamily: 'inherit',
  lineHeight: 1.45,
};

const cardStyle: React.CSSProperties = {
  background: 'rgba(15, 23, 42, 0.025)',
  border: '1px solid rgba(15, 23, 42, 0.08)',
  borderRadius: '8px',
  padding: '0.7rem 0.85rem',
};

const tabBtn = (active: boolean): React.CSSProperties => ({
  border: 'none',
  borderBottom: active ? '2px solid var(--accent, #1d5b93)' : '2px solid transparent',
  background: 'transparent',
  padding: '0.4rem 0.55rem',
  fontSize: '0.78rem',
  fontWeight: active ? 700 : 500,
  cursor: 'pointer',
  color: active ? 'var(--accent, #1d5b93)' : 'inherit',
  opacity: active ? 1 : 0.72,
  whiteSpace: 'nowrap',
  transition: 'all 120ms ease',
});

function toLines(v: string[]): string {
  return v.join('\n');
}

function fromLines(v: string): string[] {
  return v.split('\n').map((s) => s.trim()).filter(Boolean);
}

/**
 * Full-canvas tabbed System Architect workspace scoped to one `req:*` node.
 * Grounds impacted modules and blast radius directly in the active GraphPayload.
 */
export function ArchWorkbench({
  req,
  graph,
  impactedModules,
  invariants,
  canMutate,
  onChangeImpactedModules,
  onChangeInvariants,
  onSaveAdr,
  onAttachReceipt,
}: {
  req: RequirementItem;
  graph: GraphPayload;
  impactedModules: string[];
  invariants: string[];
  canMutate: boolean;
  onChangeImpactedModules: (next: string[]) => void;
  onChangeInvariants: (next: string[]) => void;
  onSaveAdr: (adr: ArchAdr) => void;
  onAttachReceipt?: (receiptLine: string) => void;
}) {
  const [tab, setTab] = useState<ArchTab>('modules');
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [depth, setDepth] = useState<number>(2);
  const [adr, setAdr] = useState<ArchAdr>(() => normalizeAdr(req.data.adr, req.data.title));
  const [runningToolId, setRunningToolId] = useState<string | null>(null);
  const [toolResult, setToolResult] = useState<{
    toolId: string;
    label: string;
    ok: boolean;
    summary: string;
    durationMs: number;
    outputTail: string;
  } | null>(null);

  const matches = useMemo(
    () => validateModulePaths(graph, impactedModules),
    [graph, impactedModules]
  );

  const ruleReport = useMemo(
    () => evaluateArchitectureRules(graph, impactedModules),
    [graph, impactedModules]
  );

  const matchedCount = matches.filter((m) => m.matched).length;

  const activeBlastPath = useMemo(() => {
    if (selectedPath && impactedModules.includes(selectedPath)) return selectedPath;
    return matches.find((m) => m.matched)?.path ?? impactedModules[0] ?? '';
  }, [selectedPath, impactedModules, matches]);

  const blast = useMemo(() => {
    if (!activeBlastPath) return null;
    return computeModuleBlastRadius(graph, activeBlastPath, depth);
  }, [graph, activeBlastPath, depth]);

  const adrValidation = useMemo(() => validateAdr(adr), [adr]);

  const addPresetInvariant = (preset: string) => {
    if (!canMutate || invariants.includes(preset)) return;
    onChangeInvariants([...invariants, preset]);
  };

  const handleRunArchTool = async (toolId: string, label: string) => {
    setRunningToolId(toolId);
    setToolResult(null);
    try {
      const res = await fetch(`/api/haha/placid/run-tool?toolId=${encodeURIComponent(toolId)}`);
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        setToolResult({
          toolId,
          label,
          ok: false,
          durationMs: 0,
          summary: 'Live tool runner requires "pnpm run dev" or "pnpm run preview".',
          outputTail: '',
        });
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        label?: string;
        durationMs?: number;
        summary?: string;
        outputTail?: string;
        error?: string;
      };
      setToolResult({
        toolId,
        label: data.label ?? label,
        ok: Boolean(data.ok),
        durationMs: data.durationMs ?? 0,
        summary: data.summary ?? data.error ?? `HTTP ${res.status}`,
        outputTail: data.outputTail ?? '',
      });
    } catch (err) {
      setToolResult({
        toolId,
        label,
        ok: false,
        durationMs: 0,
        summary: err instanceof Error ? err.message : String(err),
        outputTail: '',
      });
    } finally {
      setRunningToolId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      {/* Clean single-line underline tab bar */}
      <div style={{ display: 'flex', gap: '0.15rem', borderBottom: '1px solid rgba(15, 23, 42, 0.08)', marginBottom: '0.75rem', flexShrink: 0 }}>
        <button type="button" style={tabBtn(tab === 'modules')} onClick={() => setTab('modules')}>
          Modules ({impactedModules.length})
        </button>
        <button type="button" style={tabBtn(tab === 'checks')} onClick={() => setTab('checks')}>
          Checks ({ruleReport.passedCount}/{ruleReport.total})
        </button>
        <button type="button" style={tabBtn(tab === 'adr')} onClick={() => setTab('adr')}>
          ADR ({adr.status})
        </button>
        <button type="button" style={tabBtn(tab === 'invariants')} onClick={() => setTab('invariants')}>
          Invariants ({invariants.length})
        </button>
      </div>

      {/* Tab body — owns entire center canvas */}
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {tab === 'modules' && (
          <>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              <span className="ui-muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                Impacted Modules / Paths{' '}
                <span style={{ fontWeight: 400 }}>
                  ({matchedCount}/{matches.length} matched in active graph)
                </span>
              </span>
              <textarea
                rows={4}
                disabled={!canMutate}
                placeholder={'src/cartridges/placid-sdlc/cycle.ts\nsrc/web/components/RoleCyclePanel.tsx\nreq:offline-export-receipts'}
                value={toLines(impactedModules)}
                onChange={(e) => onChangeImpactedModules(fromLines(e.target.value))}
                style={fieldBox}
              />
            </label>

            {matches.length > 0 && (
              <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>Graph Validation</span>
                  <span className="ui-muted" style={{ fontSize: '0.72rem' }}>
                    Click a matched path to inspect blast radius
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  {matches.map((m) => (
                    <button
                      key={m.path}
                      type="button"
                      onClick={() => setSelectedPath(m.path)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        textAlign: 'left',
                        padding: '0.35rem 0.55rem',
                        borderRadius: '6px',
                        border:
                          activeBlastPath === m.path
                            ? '1px solid var(--accent, #1d5b93)'
                            : '1px solid rgba(15, 23, 42, 0.08)',
                        background:
                          activeBlastPath === m.path
                            ? 'rgba(29, 91, 147, 0.08)'
                            : 'var(--bg-elevated, #ffffff)',
                        cursor: 'pointer',
                        fontSize: '0.78rem',
                        color: 'inherit',
                      }}
                    >
                      <code style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {m.path}
                      </code>
                      <Pill tone={m.matched ? 'success' : 'warning'}>
                        {m.matched ? m.matchKind : 'unmatched'}
                      </Pill>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>Blast Radius</span>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem' }}>
                  <span className="ui-muted">Depth</span>
                  <Select value={String(depth)} onChange={(e) => setDepth(Number(e.target.value))}>
                    {[1, 2, 3, 4, 5].map((d) => (
                      <option key={d} value={String(d)}>{d} hop{d > 1 ? 's' : ''}</option>
                    ))}
                  </Select>
                </label>
              </div>
              {!blast ? (
                <div className="ui-muted" style={{ fontSize: '0.77rem' }}>
                  Add a module path matching a node in the active graph to inspect upstream/downstream impact.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.78rem' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
                    <Pill tone="accent">upstream {blast.upstream.length}</Pill>
                    <Pill tone="accent">downstream {blast.downstream.length}</Pill>
                    {blast.affectedLayers.map((l) => (
                      <Pill key={l}>{l}</Pill>
                    ))}
                  </div>
                  {blast.boundaryCrossings.length > 0 && (
                    <div className="ui-muted" style={{ fontSize: '0.73rem' }}>
                      Crossings: {blast.boundaryCrossings.join(', ')}
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'checks' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            {/* Overall Architecture Verdict Banner */}
            <div
              style={{
                ...cardStyle,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                background:
                  ruleReport.verdict === 'solid'
                    ? 'rgba(21, 128, 61, 0.08)'
                    : 'rgba(180, 83, 9, 0.08)',
                borderColor:
                  ruleReport.verdict === 'solid'
                    ? 'rgba(21, 128, 61, 0.28)'
                    : 'rgba(180, 83, 9, 0.28)',
              }}
            >
              <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                Architecture: {ruleReport.verdict === 'solid' ? 'Solid' : 'Violated'}
                <span style={{ fontWeight: 400, marginLeft: '0.4rem', fontSize: '0.76rem' }}>
                  {ruleReport.passedCount}/{ruleReport.total} rules passing ({ruleReport.scorePct}%)
                </span>
              </div>
              <Pill tone={ruleReport.verdict === 'solid' ? 'success' : 'warning'}>
                {ruleReport.verdict === 'solid' ? 'solid' : `${ruleReport.failedCount} failing`}
              </Pill>
            </div>

            {/* Inline Graph Rules */}
            <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <span style={{ fontSize: '0.76rem', fontWeight: 700 }}>Inline Graph Rules</span>
              {ruleReport.results.map((r) => (
                <div
                  key={r.id}
                  style={{
                    padding: '0.45rem 0.55rem',
                    borderRadius: '6px',
                    border: '1px solid rgba(15, 23, 42, 0.08)',
                    background: 'var(--bg-elevated, #ffffff)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.25rem',
                    fontSize: '0.77rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
                    <span style={{ fontWeight: 600 }}>{r.label}</span>
                    <Pill tone={r.passed ? 'success' : r.severity === 'error' ? 'danger' : 'warning'}>
                      {r.passed ? 'pass' : `${r.violations.length} fail`}
                    </Pill>
                  </div>
                  {!r.passed && (
                    <>
                      <div className="ui-muted" style={{ fontSize: '0.72rem' }}>{r.hint}</div>
                      <div style={{ fontSize: '0.72rem', fontFamily: 'monospace', opacity: 0.88 }}>
                        {r.violations.slice(0, 4).join(' · ')}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>

            {/* Runnable External Enforcement Tools */}
            <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <span style={{ fontSize: '0.76rem', fontWeight: 700 }}>Architect Verification Tools</span>
              {RUNNABLE_ARCH_TOOLS.map((tool) => (
                <div
                  key={tool.id}
                  style={{
                    padding: '0.45rem 0.55rem',
                    borderRadius: '6px',
                    border: '1px solid rgba(15, 23, 42, 0.08)',
                    background: 'var(--bg-elevated, #ffffff)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    fontSize: '0.76rem',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }}>{tool.label}</div>
                    <div className="ui-muted" style={{ fontSize: '0.71rem' }}>{tool.summary}</div>
                  </div>
                  <Button
                    disabled={runningToolId !== null}
                    onClick={() => void handleRunArchTool(tool.id, tool.label)}
                  >
                    {runningToolId === tool.id ? 'Running…' : 'Run'}
                  </Button>
                </div>
              ))}

              {toolResult && (
                <div
                  style={{
                    padding: '0.5rem 0.6rem',
                    borderRadius: '6px',
                    border: toolResult.ok ? '1px solid rgba(21, 128, 61, 0.25)' : '1px solid rgba(185, 28, 28, 0.25)',
                    background: toolResult.ok ? 'rgba(21, 128, 61, 0.05)' : 'rgba(185, 28, 28, 0.05)',
                    fontSize: '0.74rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.3rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <strong>
                      {toolResult.label}: {toolResult.ok ? 'PASS' : 'FAIL'}
                      {toolResult.durationMs ? ` (${toolResult.durationMs}ms)` : ''}
                    </strong>
                    {canMutate && onAttachReceipt && (
                      <Button
                        onClick={() =>
                          onAttachReceipt(
                            `${toolResult.toolId} ${toolResult.ok ? 'PASS' : 'FAIL'} (${toolResult.durationMs}ms) — ${toolResult.summary}`
                          )
                        }
                      >
                        Attach Receipt
                      </Button>
                    )}
                  </div>
                  <div>{toolResult.summary}</div>
                  {toolResult.outputTail && (
                    <pre style={{ margin: 0, maxHeight: '110px', overflow: 'auto', fontSize: '0.68rem', whiteSpace: 'pre-wrap' }}>
                      {toolResult.outputTail.replace(/\x1b\[[0-9;]*m/g, '')}
                    </pre>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'adr' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {!adrValidation.ok && (
              <div
                style={{
                  ...cardStyle,
                  background: 'rgba(180, 83, 9, 0.08)',
                  borderColor: 'rgba(180, 83, 9, 0.28)',
                  fontSize: '0.77rem',
                  color: '#92400e',
                }}
              >
                <strong>ADR incomplete:</strong> {adrValidation.warnings.join(' ')}
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1, minWidth: '180px' }}>
                <span className="ui-muted" style={{ fontSize: '0.76rem', fontWeight: 600 }}>ADR Title</span>
                <input
                  type="text"
                  disabled={!canMutate}
                  value={adr.title}
                  onChange={(e) => setAdr((prev) => ({ ...prev, title: e.target.value }))}
                  style={fieldBox}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', width: '140px' }}>
                <span className="ui-muted" style={{ fontSize: '0.76rem', fontWeight: 600 }}>Status</span>
                <Select
                  disabled={!canMutate}
                  value={adr.status}
                  onChange={(e) => setAdr((prev) => ({ ...prev, status: e.target.value as AdrStatus }))}
                >
                  <option value="proposed">proposed</option>
                  <option value="accepted">accepted</option>
                  <option value="superseded">superseded</option>
                </Select>
              </label>
            </div>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <span className="ui-muted" style={{ fontSize: '0.76rem', fontWeight: 600 }}>Context</span>
              <textarea
                rows={3}
                disabled={!canMutate}
                placeholder="What forces, constraints, or problem triggered this decision?"
                value={adr.context}
                onChange={(e) => setAdr((prev) => ({ ...prev, context: e.target.value }))}
                style={fieldBox}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <span className="ui-muted" style={{ fontSize: '0.76rem', fontWeight: 600 }}>Decision</span>
              <textarea
                rows={3}
                disabled={!canMutate}
                placeholder="What approach are we committing to?"
                value={adr.decision}
                onChange={(e) => setAdr((prev) => ({ ...prev, decision: e.target.value }))}
                style={fieldBox}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <span className="ui-muted" style={{ fontSize: '0.76rem', fontWeight: 600 }}>Consequences &amp; Trade-offs</span>
              <textarea
                rows={3}
                disabled={!canMutate}
                placeholder="What gets easier, harder, or needs follow-up?"
                value={adr.consequences}
                onChange={(e) => setAdr((prev) => ({ ...prev, consequences: e.target.value }))}
                style={fieldBox}
              />
            </label>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Button
                variant="primary"
                disabled={!canMutate}
                onClick={() => onSaveAdr({ ...adr, updatedAt: new Date().toISOString() })}
              >
                Save ADR
              </Button>
              {adrValidation.ok && <Pill tone="success">Complete</Pill>}
            </div>
          </div>
        )}

        {tab === 'invariants' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              <span className="ui-muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                Architectural Invariants / Constraints <span style={{ fontWeight: 400 }}>(one per line)</span>
              </span>
              <textarea
                rows={6}
                disabled={!canMutate}
                placeholder="Zero external runtime deps in src/cartridges/placid-sdlc/"
                value={toLines(invariants)}
                onChange={(e) => onChangeInvariants(fromLines(e.target.value))}
                style={fieldBox}
              />
            </label>

            <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <span className="ui-muted" style={{ fontSize: '0.74rem', fontWeight: 600 }}>
                Quick Starter Invariants
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {INVARIANT_PRESETS.map((preset) => {
                  const added = invariants.includes(preset);
                  return (
                    <button
                      key={preset}
                      type="button"
                      disabled={!canMutate || added}
                      onClick={() => addPresetInvariant(preset)}
                      style={{
                        border: '1px solid rgba(15, 23, 42, 0.14)',
                        background: added ? 'rgba(21, 128, 61, 0.08)' : 'var(--bg-elevated, #ffffff)',
                        color: added ? '#15803d' : 'inherit',
                        borderRadius: '999px',
                        padding: '3px 9px',
                        fontSize: '0.73rem',
                        cursor: canMutate && !added ? 'pointer' : 'default',
                      }}
                    >
                      {added ? '✓ ' : '+ '}
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
