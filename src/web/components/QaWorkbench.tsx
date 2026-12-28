import { useMemo, useState } from 'react';
import {
  normalizeQaCases,
  seedQaCasesFromBa,
  summarizeQaMatrix,
  type QaCaseStatus,
  type QaTestCase,
  type RequirementItem,
} from '../../cartridges/placid-sdlc/index.js';
import { Button, Pill, Select } from './ui.js';

type QaTab = 'matrix' | 'evidence';

const RUNNABLE_QA_TOOLS: Array<{ id: string; label: string; summary: string }> = [
  {
    id: 'qa:vitest',
    label: 'Vitest Suites',
    summary: 'Run cycle, lattice, and purity verification suites.',
  },
  {
    id: 'arch:depcruise-archunit',
    label: 'ArchUnit & depcruise',
    summary: 'Dual-port static import/cycle boundary verification.',
  },
  {
    id: 'arch:purity-gate',
    label: 'Zero-Dep Purity Gate',
    summary: 'Confirm core & cartridges import zero UI/Node deps.',
  },
  {
    id: 'dev:tsc-check',
    label: 'TypeScript Check',
    summary: 'Strict workspace-wide type checking.',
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
  padding: '0.65rem 0.8rem',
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

function statusTone(status: QaCaseStatus): 'success' | 'danger' | 'neutral' | 'warning' {
  if (status === 'pass') return 'success';
  if (status === 'fail') return 'danger';
  if (status === 'skipped') return 'neutral';
  return 'warning';
}

/**
 * Full-canvas tabbed QA & Verification workspace scoped to one `req:*` node.
 * Auto-seeds test cases from BA acceptance criteria & decision tables and
 * attaches live allowlisted verification receipts back onto the requirement.
 */
export function QaWorkbench({
  req,
  verificationEvidence,
  qaPassed,
  canMutate,
  onChangeEvidence,
  onChangeQaPassed,
  onSaveMatrix,
  onAttachReceipt,
  onReworkToDev,
}: {
  req: RequirementItem;
  verificationEvidence: string[];
  qaPassed: boolean;
  canMutate: boolean;
  onChangeEvidence: (next: string[]) => void;
  onChangeQaPassed: (next: boolean) => void;
  onSaveMatrix: (cases: QaTestCase[]) => void;
  onAttachReceipt: (receiptLine: string, ok: boolean) => void;
  onReworkToDev?: (reason: string) => void;
}) {
  const [tab, setTab] = useState<QaTab>('matrix');
  const [cases, setCases] = useState<QaTestCase[]>(() => {
    const persisted = normalizeQaCases(req.data.qaCases);
    if (persisted.length > 0) return persisted;
    return seedQaCasesFromBa(req.data, []);
  });
  const [newCaseTitle, setNewCaseTitle] = useState('');
  const [runningToolId, setRunningToolId] = useState<string | null>(null);
  const [toolResult, setToolResult] = useState<{
    toolId: string;
    label: string;
    ok: boolean;
    summary: string;
    durationMs: number;
    outputTail: string;
  } | null>(null);

  const summary = useMemo(
    () => summarizeQaMatrix(cases, req.data.acceptanceCriteria),
    [cases, req.data.acceptanceCriteria]
  );

  const handleSeedFromBa = () => {
    const seeded = seedQaCasesFromBa(req.data, cases);
    setCases(seeded);
  };

  const updateCaseStatus = (id: string, status: QaCaseStatus) => {
    setCases((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
    if (status === 'fail' && qaPassed) {
      onChangeQaPassed(false);
    }
  };

  const removeCase = (id: string) => {
    setCases((prev) => prev.filter((c) => c.id !== id));
  };

  const addManualCase = () => {
    const trimmed = newCaseTitle.trim();
    if (!trimmed) return;
    setCases((prev) => [
      ...prev,
      {
        id: `tc:m-${prev.length + 1}`,
        title: trimmed,
        source: 'manual',
        status: 'untested',
      },
    ]);
    setNewCaseTitle('');
  };

  const handleRunTool = async (toolId: string, label: string) => {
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
        <button type="button" style={tabBtn(tab === 'matrix')} onClick={() => setTab('matrix')}>
          Matrix ({summary.passed}/{summary.total})
        </button>
        <button type="button" style={tabBtn(tab === 'evidence')} onClick={() => setTab('evidence')}>
          Evidence ({verificationEvidence.length})
        </button>
      </div>

      {/* Tab body — owns entire center canvas */}
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
        {tab === 'matrix' && (
          <>
            {/* Summary strip */}
            <div style={{ ...cardStyle, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
                <Pill tone="success">pass {summary.passed}</Pill>
                <Pill tone={summary.failed > 0 ? 'danger' : 'neutral'}>fail {summary.failed}</Pill>
                <Pill tone="warning">untested {summary.untested}</Pill>
                <Pill tone="accent">AC {summary.coveragePct}%</Pill>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.76rem', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={qaPassed}
                    disabled={!canMutate || summary.hasFailure}
                    onChange={(e) => onChangeQaPassed(e.target.checked)}
                  />
                  <span>All Passed</span>
                </label>
                <Button disabled={!canMutate} onClick={handleSeedFromBa}>
                  Seed from BA
                </Button>
              </div>
            </div>

            {summary.hasFailure && (
              <div
                style={{
                  ...cardStyle,
                  background: 'rgba(185, 28, 28, 0.06)',
                  borderColor: 'rgba(185, 28, 28, 0.28)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  flexWrap: 'wrap',
                  fontSize: '0.78rem',
                }}
              >
                <span style={{ color: '#991b1b', fontWeight: 600 }}>
                  {summary.failed} test case{summary.failed > 1 ? 's' : ''} failing — blocked from Ops.
                </span>
                {canMutate && onReworkToDev && (
                  <Button onClick={() => onReworkToDev(`QA failed (${summary.failed} case(s))`)}>
                    Send Back to Dev
                  </Button>
                )}
              </div>
            )}

            {/* Matrix rows */}
            {cases.length === 0 ? (
              <div className="ui-muted" style={{ fontSize: '0.78rem', padding: '0.4rem 0.1rem' }}>
                No test cases yet. Add BA acceptance criteria or a decision table, then click <strong>Seed from BA</strong> (or add one below).
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {cases.map((tc) => (
                  <div
                    key={tc.id}
                    style={{
                      padding: '0.45rem 0.6rem',
                      borderRadius: '7px',
                      border: '1px solid rgba(15, 23, 42, 0.08)',
                      background: 'var(--bg-elevated, #ffffff)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '0.55rem',
                      fontSize: '0.77rem',
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <code style={{ fontSize: '0.7rem', opacity: 0.7 }}>{tc.sourceRef || tc.id}</code>
                        <Pill tone={tc.source === 'criteria' ? 'accent' : tc.source === 'decision_table' ? 'neutral' : 'neutral'}>
                          {tc.source === 'criteria' ? 'AC' : tc.source === 'decision_table' ? 'DT' : 'manual'}
                        </Pill>
                        <Pill tone={statusTone(tc.status)}>{tc.status}</Pill>
                      </div>
                      <div style={{ lineHeight: 1.4 }}>{tc.title}</div>
                      {tc.expected && (
                        <div className="ui-muted" style={{ fontSize: '0.71rem' }}>
                          Expected: {tc.expected}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flexShrink: 0 }}>
                      <Select
                        disabled={!canMutate}
                        value={tc.status}
                        onChange={(e) => updateCaseStatus(tc.id, e.target.value as QaCaseStatus)}
                      >
                        <option value="untested">untested</option>
                        <option value="pass">pass</option>
                        <option value="fail">fail</option>
                        <option value="skipped">skipped</option>
                      </Select>
                      {canMutate && (
                        <button
                          type="button"
                          aria-label={`Remove ${tc.id}`}
                          onClick={() => removeCase(tc.id)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            cursor: 'pointer',
                            opacity: 0.5,
                            fontSize: '0.9rem',
                            color: 'inherit',
                          }}
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Add custom test case + Save Matrix */}
            <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="text"
                disabled={!canMutate}
                placeholder="Add manual test case…"
                value={newCaseTitle}
                onChange={(e) => setNewCaseTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addManualCase();
                  }
                }}
                style={{ ...fieldBox, flex: 1, minWidth: '160px', padding: '0.38rem 0.55rem' }}
              />
              <Button disabled={!canMutate || !newCaseTitle.trim()} onClick={addManualCase}>
                + Add
              </Button>
              <Button variant="primary" disabled={!canMutate} onClick={() => onSaveMatrix(cases)}>
                Save Matrix
              </Button>
            </div>
          </>
        )}

        {tab === 'evidence' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
              <span className="ui-muted" style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                Verification Evidence / Receipts <span style={{ fontWeight: 400 }}>(one per line)</span>
              </span>
              <textarea
                rows={4}
                disabled={!canMutate}
                placeholder="qa:vitest PASS (401ms) — 16 passed"
                value={verificationEvidence.join('\n')}
                onChange={(e) =>
                  onChangeEvidence(
                    e.target.value
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean)
                  )
                }
                style={fieldBox}
              />
            </label>

            <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <span style={{ fontSize: '0.76rem', fontWeight: 700 }}>Runnable Verification Tools</span>
              {RUNNABLE_QA_TOOLS.map((tool) => (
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
                    onClick={() => void handleRunTool(tool.id, tool.label)}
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
                    {canMutate && (
                      <Button
                        onClick={() =>
                          onAttachReceipt(
                            `${toolResult.toolId} ${toolResult.ok ? 'PASS' : 'FAIL'} (${toolResult.durationMs}ms) — ${toolResult.summary}`,
                            toolResult.ok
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
      </div>
    </div>
  );
}
