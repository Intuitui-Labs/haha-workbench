import type { PointerEvent as ReactPointerEvent } from 'react';
import type { DocDiff } from '../../core/diff.js';
import type { Diagnostic } from '../../core/envelope.js';
import type { ExtensionRecord, MissingDocRequirements } from '../../core/extensions.js';
import { formatAgentRef, type NudgeAction, type NudgeDoc } from '../../core/nudges.js';
import type { PatchReceipt } from '../../core/patch.js';
import { isGraphDoc, type AnyHahaDoc } from '../../core/payloads.js';
import type { CartridgeRegistry } from '../../core/registry.js';
import type { InspectorPanelSlot } from '../extensionSlots.js';
import { buildModuleDocEntry, type DocEntry } from '../moduleDocs.js';
import { ChevronRightIcon, InfoIcon } from './Icons.js';
import { Button, Card, Pill, SectionHeading, Select, ToggleRow } from './ui.js';

export type RightTrayTab = 'inspector' | 'modules' | 'nudges' | 'checks';

export function TrayPanel({
  rightTab,
  doc,
  activeProfileLabel,
  registry,
  enabledModules,
  diagnostics,
  nudges,
  openNudgeCount,
  selectedIds,
  nudgeAction,
  nudgeText,
  inspectorSlots = [],
  extensionRecords = [],
  missingRequirements,
  docDiff,
  undoCount,
  lastReceipt,
  onStartResize,
  onSelectTab,
  onClose,
  onOpenRawJson,
  onExportHtml,
  onCopyMermaid,
  onPreviewDemoDiff,
  onPinBaseline,
  onUndo,
  onToggleModule,
  onToggleExtension,
  onRetryExtension,
  onOpenDocs,
  onChangeNudgeAction,
  onChangeNudgeText,
  onAddNudge,
  onCopyBundle,
  onCopyAgentRef,
  onDismissNudge,
}: {
  rightTab: RightTrayTab;
  doc: AnyHahaDoc;
  activeProfileLabel: string;
  registry: CartridgeRegistry;
  enabledModules: string[];
  diagnostics: Diagnostic[];
  nudges: NudgeDoc;
  openNudgeCount: number;
  selectedIds: string[];
  nudgeAction: NudgeAction;
  nudgeText: string;
  inspectorSlots?: InspectorPanelSlot[];
  extensionRecords?: ExtensionRecord[];
  missingRequirements?: MissingDocRequirements;
  docDiff: DocDiff;
  undoCount: number;
  lastReceipt: PatchReceipt | null;
  onStartResize: (e: ReactPointerEvent) => void;
  onSelectTab: (tab: RightTrayTab) => void;
  onClose: () => void;
  onOpenRawJson: () => void;
  onExportHtml: () => void;
  onCopyMermaid: () => void;
  onPreviewDemoDiff: () => void;
  onPinBaseline: () => void;
  onUndo: () => void;
  onToggleModule: (id: string) => void;
  onToggleExtension?: (id: string) => void;
  onRetryExtension?: (id: string) => void;
  onOpenDocs: (entry: DocEntry) => void;
  onChangeNudgeAction: (action: NudgeAction) => void;
  onChangeNudgeText: (text: string) => void;
  onAddNudge: () => void;
  onCopyBundle: () => void;
  onCopyAgentRef: () => void;
  onDismissNudge: (id: string) => void;
}) {
  return (
    <>
      <div className="haha-splitter-v" onPointerDown={onStartResize} role="separator" aria-label="Resize side panel" />
      <aside className="haha-right-dock" aria-label="Right Side Panel">
        <div className="haha-tray-tabs">
          <button className={`haha-tray-tab${rightTab === 'inspector' ? ' active' : ''}`} onClick={() => onSelectTab('inspector')}>
            Inspector
          </button>
          <button className={`haha-tray-tab${rightTab === 'modules' ? ' active' : ''}`} onClick={() => onSelectTab('modules')}>
            Modules
          </button>
          <button className={`haha-tray-tab${rightTab === 'nudges' ? ' active' : ''}`} onClick={() => onSelectTab('nudges')}>
            Nudges{openNudgeCount > 0 ? ` (${openNudgeCount})` : ''}
          </button>
          <button className={`haha-tray-tab${rightTab === 'checks' ? ' active' : ''}`} onClick={() => onSelectTab('checks')}>
            Checks{diagnostics.length > 0 ? ` (${diagnostics.length})` : ''}
          </button>
          <Button
            variant="ghost"
            style={{ borderRadius: 0, padding: '0 0.45rem' }}
            onClick={onClose}
            aria-label="Close side panel"
            title="Close Side Panel (Ctrl+B)"
          >
            <ChevronRightIcon size={15} />
          </Button>
        </div>

        <div className="haha-tray-body">
          {rightTab === 'inspector' && (
            <>
              <Card>
                <SectionHeading>{doc.envelope.title}</SectionHeading>
                <div className="ui-muted">
                  kind: <code>{doc.envelope.kind}</code> · id: <code>{doc.envelope.id}</code>
                </div>
                {doc.envelope.observer && (
                  <div className="ui-muted" style={{ marginTop: '0.35rem' }}>
                    observer: <code>{doc.envelope.observer.observerId}</code> ({doc.envelope.observer.versionTag ?? 'v1'})
                    {doc.envelope.observer.lens ? ` · ${doc.envelope.observer.lens}` : ''}
                  </div>
                )}
                {doc.envelope.observer?.boundaryNote && (
                  <div className="ui-muted" style={{ marginTop: '0.25rem' }}>
                    boundary: {doc.envelope.observer.boundaryNote}
                  </div>
                )}
              </Card>

              {missingRequirements && missingRequirements.suggestions.length > 0 && (
                <Card tone="warn">
                  <SectionHeading aside={<Pill tone="warning">fallback</Pill>}>
                    Optional Extension Needed
                  </SectionHeading>
                  {missingRequirements.suggestions.map((s) => (
                    <div key={s.cartridgeId} className="ui-muted" style={{ marginTop: '0.25rem' }}>
                      {s.message}
                      {s.extensionId && onToggleExtension && (
                        <div style={{ marginTop: '0.3rem' }}>
                          <Button onClick={() => onToggleExtension(s.extensionId!)}>
                            {s.status === 'failed' ? 'Retry' : 'Enable'} {s.extensionId}
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </Card>
              )}

              {inspectorSlots.map((slot) => (
                <div key={slot.id}>
                  {slot.render({ doc, selectedIds, enabledModules })}
                </div>
              ))}

              <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                <Button onClick={onOpenRawJson}>Raw JSON</Button>
                <Button onClick={onExportHtml}>Export HTML</Button>
                {isGraphDoc(doc) && (
                  <>
                    <Button onClick={onCopyMermaid}>Copy Mermaid</Button>
                    <Button onClick={onPreviewDemoDiff}>Preview Diff</Button>
                  </>
                )}
                <Button onClick={onPinBaseline} disabled={!docDiff.hasChanges}>
                  Pin Baseline
                </Button>
                <Button onClick={onUndo} disabled={undoCount === 0}>
                  Undo ({undoCount})
                </Button>
              </div>

              {lastReceipt && (
                <Card>
                  <SectionHeading aside={<Pill tone="success">receipt</Pill>}>
                    Last Patch
                  </SectionHeading>
                  <div className="ui-muted">
                    id: <code>{lastReceipt.patchId}</code> · author: <code>{lastReceipt.author}</code>
                  </div>
                  <div className="ui-muted">
                    note: {lastReceipt.note ?? '—'}
                  </div>
                  <div className="ui-muted">
                    hash: <code>{lastReceipt.beforeHash.slice(6, 14)}</code> → <code>{lastReceipt.afterHash.slice(6, 14)}</code>
                  </div>
                </Card>
              )}
            </>
          )}

          {rightTab === 'modules' && (
            <>
              <div className="ui-muted">Active modules for <strong>{activeProfileLabel}</strong>:</div>
              {registry.list().map((c) => {
                const on = c.id === 'generic' || enabledModules.includes(c.id);
                const entry = buildModuleDocEntry(c);
                return (
                  <ToggleRow
                    key={c.id}
                    label={c.label}
                    description={c.description}
                    title={entry.summary}
                    checked={on}
                    disabled={c.id === 'generic'}
                    onChange={() => onToggleModule(c.id)}
                    accessory={
                      <button
                        type="button"
                        className="ui-inline-info-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenDocs(entry);
                        }}
                        aria-label={`Docs for ${c.label}`}
                        title={`README & inline notes for ${c.label}`}
                      >
                        <InfoIcon size={15} />
                      </button>
                    }
                  />
                );
              })}

              {extensionRecords.length > 0 && (
                <>
                  <div className="ui-muted" style={{ marginTop: '0.75rem' }}>
                    <strong>Extensions</strong> (default &amp; optional):
                  </div>
                  {extensionRecords.map((rec) => {
                    const m = rec.manifest;
                    const tone =
                      rec.status === 'active'
                        ? 'success'
                        : rec.status === 'failed' || rec.status === 'incompatible'
                          ? 'danger'
                          : rec.status === 'degraded' || rec.status === 'missing'
                            ? 'warning'
                            : 'neutral';
                    return (
                      <Card key={m.id}>
                        <SectionHeading aside={<Pill tone={tone}>{rec.status}</Pill>}>
                          {m.name}
                        </SectionHeading>
                        <div className="ui-muted">
                          <code>{m.tier}</code> · origin: <code>{m.origin.kind}</code> · v{m.version}
                        </div>
                        {rec.lastError && (
                          <div className="ui-muted" style={{ marginTop: '0.25rem' }}>
                            [{rec.lastError.code}] {rec.lastError.message}
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
                          {onToggleExtension && (
                            <Button onClick={() => onToggleExtension(m.id)}>
                              {rec.status === 'active' ? 'Disable' : 'Enable'}
                            </Button>
                          )}
                          {onRetryExtension && (rec.status === 'failed' || rec.status === 'degraded' || rec.status === 'missing') && (
                            <Button onClick={() => onRetryExtension(m.id)}>Retry</Button>
                          )}
                        </div>
                      </Card>
                    );
                  })}
                </>
              )}
            </>
          )}

          {rightTab === 'nudges' && (
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              <Card style={{ display: 'grid', gap: '0.4rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <span className="ui-muted">
                    Target:{' '}
                    <code>
                      {selectedIds.length > 0 ? formatAgentRef(selectedIds) : `@${doc.envelope.id}`}
                    </code>
                    {selectedIds.length > 1 ? ` (${selectedIds.length})` : ''}
                  </span>
                  <Button onClick={onCopyAgentRef}>
                    {selectedIds.length > 1 ? `Copy ${selectedIds.length} Refs` : 'Copy Ref'}
                  </Button>
                </div>
                <Select value={nudgeAction} onChange={(e) => onChangeNudgeAction(e.target.value as NudgeAction)}>
                  <option value="comment">comment</option>
                  <option value="question">question</option>
                  <option value="edit_proposal">edit_proposal</option>
                  <option value="move_nudge">move_nudge</option>
                  <option value="approve">approve</option>
                  <option value="reject">reject</option>
                </Select>
                <textarea
                  className="ui-textarea"
                  rows={2}
                  placeholder="Write an ID-anchored nudge for the agent..."
                  value={nudgeText}
                  onChange={(e) => onChangeNudgeText(e.target.value)}
                />
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <Button variant="primary" style={{ flex: 1 }} onClick={onAddNudge}>Add Nudge</Button>
                  <Button onClick={onCopyBundle}>Copy Bundle</Button>
                </div>
              </Card>
              {nudges.items.map((item) => (
                <Card key={item.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }} className="ui-muted">
                    <span><code>@{item.target.id}</code> · {item.action}</span>
                    <Pill tone={item.status === 'addressed' ? 'success' : 'neutral'}>{item.status}</Pill>
                  </div>
                  <div style={{ fontSize: 'var(--text-sm)', marginTop: '0.25rem' }}>{item.text}</div>
                  {item.status === 'open' && (
                    <Button style={{ marginTop: '0.35rem' }} onClick={() => onDismissNudge(item.id)}>Dismiss</Button>
                  )}
                </Card>
              ))}
              {nudges.items.length === 0 && <div className="ui-muted">No nudges yet. Select a node/edge/row to anchor one.</div>}
            </div>
          )}

          {rightTab === 'checks' && (
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              {diagnostics.map((d, idx) => (
                <Card key={idx} tone={d.severity}>
                  <strong style={{ fontSize: '0.8rem' }}>[{d.cartridgeId}] {d.code}</strong>
                  <div className="ui-muted">{d.message}</div>
                </Card>
              ))}
              {diagnostics.length === 0 && <div className="ui-muted">All checks clean — no diagnostics.</div>}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
