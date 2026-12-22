import { CloseIcon } from './Icons.js';
import { Button } from './ui.js';

export function SidePanelHost({ onClose }: { onClose: () => void }) {
  return (
    <div id="side-panel" aria-label="Inspector Side Panel">
      <div id="side-panel-resize" />
      <div className="haha-sp-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <strong id="panel-title">Inspector</strong>
          <span id="panel-badge" className="ui-pill" />
        </div>
        <Button variant="icon" onClick={onClose} aria-label="Close side panel">
          <CloseIcon size={15} />
        </Button>
      </div>
      <div
        id="panel-meta-info"
        className="ui-muted"
        style={{ padding: '0.4rem 0.95rem', borderBottom: '1px solid var(--border)' }}
      />
      <div id="panel-content" />
    </div>
  );
}
