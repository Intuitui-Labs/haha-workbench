import { lazy, Suspense } from 'react';
import type { AtlasGraphScope } from '../../core/atlasGraph.js';
import type { DocDiff } from '../../core/diff.js';
import type { LayoutDoc } from '../../core/envelope.js';
import type { NudgeItem } from '../../core/nudges.js';
import {
  isFieldDoc,
  isGraphDoc,
  type AnyHahaDoc,
  type GraphEdge,
  type GraphNode,
} from '../../core/payloads.js';
import type { WorkbenchViewId } from '../../core/workbenches.js';
import type { VisualSkin } from '../../core/visualSkin.js';
import type { DesignConfig } from '../designTokens.js';
import type { SkinSourceId } from '../SkinnedModelView.js';
import { CloseIcon } from './Icons.js';
import { JsonTreeView } from './JsonTreeView.js';
import type { ActiveStageView } from './TopBar.js';
import { Button, Card } from './ui.js';

const AtlasExplorerView = lazy(() => import('../AtlasExplorerView.js').then((m) => ({ default: m.AtlasExplorerView })));
const DrawView = lazy(() => import('../DrawView.js').then((m) => ({ default: m.DrawView })));
const FieldSimView = lazy(() => import('../FieldSimView.js').then((m) => ({ default: m.FieldSimView })));
const GraphView = lazy(() => import('../GraphView.js').then((m) => ({ default: m.GraphView })));
const IdpPortalView = lazy(() => import('../IdpPortalView.js').then((m) => ({ default: m.IdpPortalView })));
const MatrixTableView = lazy(() => import('../MatrixTableView.js').then((m) => ({ default: m.MatrixTableView })));
const OssLicensesView = lazy(() => import('../OssLicensesView.js').then((m) => ({ default: m.OssLicensesView })));
const PlacidLatticeView = lazy(() => import('../PlacidLatticeView.js').then((m) => ({ default: m.PlacidLatticeView })));
const SettingsView = lazy(() => import('../SettingsView.js').then((m) => ({ default: m.SettingsView })));
const SkinnedModelView = lazy(() => import('../SkinnedModelView.js').then((m) => ({ default: m.SkinnedModelView })));
const SimulationTraceView = lazy(() => import('../SimulationTraceView.js').then((m) => ({ default: m.SimulationTraceView })));

export function StageRouter({
  view,
  defaultView,
  doc,
  layout,
  selectedIds,
  nudgeCounts,
  nudgeItems = [],
  direction,
  docDiff,
  removedNodes,
  removedEdges,
  showDiff,
  qcaActive,
  oscActive,
  resolvedTheme,
  design,
  showObserverBanner,
  headerCollapsed,
  portalSync,
  defaultRepoPath,
  skinSourceId,
  activeSkinId,
  customSkins,
  onAddCustomSkin,
  onRemoveCustomSkin,
  onOpenDressedGraph,
  onSelectSkin,
  onUpdateDesign,
  onToggleObserverBanner,
  onToggleHeaderCollapsed,
  onTogglePortalSync,
  onChangeDefaultRepoPath,
  onChangeView,
  onToggleDiff,
  onToggleDirection,
  onSelect,
  onNodeMoved,
  onToggleTableCell,
  onOpenIdpSample,
  onLoadDoc,
  onApplyOps,
}: {
  view: ActiveStageView;
  defaultView: WorkbenchViewId;
  doc: AnyHahaDoc;
  layout: LayoutDoc;
  selectedIds: string[];
  nudgeCounts: Record<string, number>;
  nudgeItems?: NudgeItem[];
  direction: 'RIGHT' | 'DOWN';
  docDiff: DocDiff;
  removedNodes: GraphNode[];
  removedEdges: GraphEdge[];
  showDiff: boolean;
  qcaActive: boolean;
  oscActive: boolean;
  resolvedTheme: 'light' | 'dark';
  design: DesignConfig;
  showObserverBanner: boolean;
  headerCollapsed: boolean;
  portalSync: boolean;
  defaultRepoPath: string;
  skinSourceId?: SkinSourceId;
  activeSkinId?: string | null;
  customSkins?: VisualSkin[];
  onAddCustomSkin?: (skin: VisualSkin) => void;
  onRemoveCustomSkin?: (skinId: string) => void;
  onOpenDressedGraph?: (scope: AtlasGraphScope) => void;
  onSelectSkin?: (skinId: string) => void;
  onUpdateDesign: (patch: Partial<DesignConfig>) => void;
  onToggleObserverBanner: () => void;
  onToggleHeaderCollapsed: () => void;
  onTogglePortalSync: () => void;
  onChangeDefaultRepoPath: (path: string) => void;
  onChangeView: (view: ActiveStageView) => void;
  onToggleDiff: () => void;
  onToggleDirection: () => void;
  onSelect: (ids: string[], type: 'node' | 'edge' | 'row' | 'entity') => void;
  onNodeMoved: (nodeId: string, x: number, y: number) => void;
  onToggleTableCell: (rowId: string, colKey: string, nextValue: number) => void;
  onOpenIdpSample: (id: string) => void;
  onLoadDoc?: (nextDoc: AnyHahaDoc, label?: string) => void;
  onApplyOps?: (ops: import('../../core/patch.js').PatchOp[], note: string) => void;
}) {
  const nudgesByTarget: Record<string, NudgeItem[]> = {};
  for (const item of nudgeItems) {
    (nudgesByTarget[item.target.id] ??= []).push(item);
  }

  return (
    <section className="haha-stage">
      <Suspense fallback={<div className="haha-table-wrap"><Card>Loading view…</Card></div>}>
      {showObserverBanner && view !== 'settings' && view !== 'oss' && view !== 'atlas' && view !== 'skin' && doc.envelope.observer && (
        <div className="haha-observer-banner">
          <div className="haha-observer-chip">
            <strong>Observer ({doc.envelope.observer.versionTag ?? 'v1'})</strong>:{' '}
            <code>{doc.envelope.observer.observerId}</code>
            {doc.envelope.observer.lens ? ` · ${doc.envelope.observer.lens}` : ''}
          </div>
          <Button variant="icon" onClick={onToggleObserverBanner} aria-label="Hide observer banner">
            <CloseIcon size={14} />
          </Button>
        </div>
      )}

      {view === 'settings' && (
        <SettingsView
          design={design}
          onUpdateDesign={onUpdateDesign}
          showObserverBanner={showObserverBanner}
          onToggleObserverBanner={onToggleObserverBanner}
          headerCollapsed={headerCollapsed}
          onToggleHeaderCollapsed={onToggleHeaderCollapsed}
          portalSync={portalSync}
          onTogglePortalSync={onTogglePortalSync}
          defaultRepoPath={defaultRepoPath}
          onChangeDefaultRepoPath={onChangeDefaultRepoPath}
          onClose={() => onChangeView(defaultView)}
        />
      )}

      {view === 'oss' && (
        <OssLicensesView onClose={() => onChangeView(defaultView)} />
      )}

      {view === 'atlas' && (
        <AtlasExplorerView
          onOpenDressedGraph={onOpenDressedGraph}
          onClose={() => onChangeView(defaultView)}
        />
      )}

      {view === 'skin' && (
        <SkinnedModelView
          doc={doc}
          layout={layout}
          nudges={nudgeItems}
          initialSourceId={skinSourceId ?? 'atlas'}
          activeSkinId={activeSkinId}
          customSkins={customSkins}
          onAddCustomSkin={onAddCustomSkin}
          onRemoveCustomSkin={onRemoveCustomSkin}
          onSelectSkin={onSelectSkin}
          onSelect={(ids, t) => onSelect(ids, t)}
          onClose={() => onChangeView(defaultView)}
        />
      )}

      {view === 'sim' && <SimulationTraceView />}

      {view === 'graph' && isGraphDoc(doc) && (
        <GraphView
          graph={doc.payload}
          layout={layout}
          selectedIds={selectedIds}
          nudgeCounts={nudgeCounts}
          nudgesByTarget={nudgesByTarget}
          direction={direction}
          diff={docDiff}
          removedNodes={removedNodes}
          removedEdges={removedEdges}
          showDiff={showDiff}
          onToggleDiff={onToggleDiff}
          onToggleDirection={onToggleDirection}
          onSelect={(ids, t) => onSelect(ids, t)}
          onNodeMoved={onNodeMoved}
          onSwitchToMatrix={() => onChangeView('matrix')}
        />
      )}

      {view === 'graph' && !isGraphDoc(doc) && (
        <div className="haha-table-wrap">
          <Card>
            Current item is <code>{doc.envelope.kind}</code>. Open{' '}
            <Button variant="primary" onClick={() => onChangeView(isFieldDoc(doc) ? 'field' : 'matrix')}>
              {isFieldDoc(doc) ? 'Field/Sim' : 'Matrix/Table'}
            </Button>.
          </Card>
        </div>
      )}

      {view === 'draw' && <DrawView artifactId={doc.envelope.id} theme={resolvedTheme} />}

      {view === 'matrix' && (
        <MatrixTableView
          doc={doc}
          qcaEnabled={qcaActive}
          selectedIds={selectedIds}
          onSelect={(ids, t) => onSelect(ids, t)}
          onToggleTableCell={onToggleTableCell}
        />
      )}

      {view === 'field' && isFieldDoc(doc) && (
        <FieldSimView
          field={doc.payload}
          oscEnabled={oscActive}
          onSelect={(ids) => onSelect(ids, 'entity')}
        />
      )}

      {view === 'field' && !isFieldDoc(doc) && (
        <div className="haha-table-wrap">
          <Card>Select the Kuramoto Ring item to run live RK4 dynamics.</Card>
        </div>
      )}

      {view === 'idp' && (
        <IdpPortalView
          defaultRepoPath={defaultRepoPath}
          onOpenSample={onOpenIdpSample}
        />
      )}

      {view === 'placid' && (
        <PlacidLatticeView
          doc={doc}
          selectedIds={selectedIds}
          onSelect={onSelect}
          onChangeView={onChangeView}
          onLoadDoc={onLoadDoc}
          onApplyOps={onApplyOps}
        />
      )}

      {view === 'json' && <JsonTreeView data={doc} title={`${doc.envelope.title} — JSON`} />}
      </Suspense>
    </section>
  );
}
