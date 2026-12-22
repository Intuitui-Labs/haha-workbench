import { useEffect, useRef, useState } from 'react';
import {
  clearDocSlot,
  loadDocSlot,
  openDocInNewTab,
  renderSimpleMarkdown,
  saveDocSlot,
  type DocEntry,
  type DocsTabId,
} from '../moduleDocs.js';
import { AtlasBrowser } from './AtlasBrowser.js';
import {
  CloseIcon,
  DownloadIcon,
  ExternalLinkIcon,
  MaximizeIcon,
  PanelRightIcon,
  PencilIcon,
  ResetIcon,
} from './Icons.js';
import { Button, Pill } from './ui.js';

type DocsTab = DocsTabId;
type DocsLayout = 'side' | 'modal';

const htmlStorageKey = (entry: DocEntry) => `haha.docs.${entry.kind}.${entry.id}.html`;

const ALLOWED_TAGS = new Set(['H1', 'H2', 'H3', 'P', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'STRONG', 'B', 'EM', 'I', 'CODE', 'BR', 'DIV']);

/** Strip unsafe tags/attributes so saved inline WYSIWYG HTML is always safe to render. */
function sanitizeRichHtml(rawHtml: string): string {
  if (typeof DOMParser === 'undefined') return rawHtml;
  const parsed = new DOMParser().parseFromString(rawHtml, 'text/html');
  const cleanNode = (node: Node): Node | null => {
    if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.textContent ?? '');
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    const el = node as HTMLElement;
    const tag = ALLOWED_TAGS.has(el.tagName) ? el.tagName.toLowerCase() : 'span';
    const next = document.createElement(tag);
    for (const child of Array.from(el.childNodes)) {
      const cleaned = cleanNode(child);
      if (cleaned) next.appendChild(cleaned);
    }
    return next;
  };
  const frag = document.createElement('div');
  for (const child of Array.from(parsed.body.childNodes)) {
    const cleaned = cleanNode(child);
    if (cleaned) frag.appendChild(cleaned);
  }
  return frag.innerHTML;
}

export function DocsPanel({
  entry,
  onClose,
  onNotify,
}: {
  entry: DocEntry | null;
  onClose: () => void;
  onNotify: (msg: string) => void;
}) {
  const [tab, setTab] = useState<DocsTab>('readme');
  const [layout, setLayout] = useState<DocsLayout>('side');
  const [editing, setEditing] = useState(false);
  const [rawMode, setRawMode] = useState(false);
  const [markdown, setMarkdown] = useState('');
  const [richHtml, setRichHtml] = useState('');
  const [code, setCode] = useState('');
  const [dirtyCode, setDirtyCode] = useState(false);
  const editorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!entry) return;
    const md = loadDocSlot(entry, 'md');
    setMarkdown(md);
    const savedHtml = typeof window !== 'undefined' ? window.localStorage.getItem(htmlStorageKey(entry)) : null;
    setRichHtml(savedHtml ? sanitizeRichHtml(savedHtml) : renderSimpleMarkdown(md));
    setCode(loadDocSlot(entry, 'code'));
    setEditing(false);
    setRawMode(false);
    setDirtyCode(false);
    setTab(entry.initialTab ?? (entry.kind === 'workbench' || entry.kind === 'atlas' ? 'atlas' : 'readme'));
  }, [entry]);

  useEffect(() => {
    if (!entry) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [entry, onClose]);

  useEffect(() => {
    if (editing && !rawMode && editorRef.current) {
      editorRef.current.innerHTML = richHtml;
      editorRef.current.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, rawMode]);

  if (!entry) return null;

  const execFmt = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
  };

  const handleSaveReadme = () => {
    if (rawMode) {
      saveDocSlot(entry, 'md', markdown);
      const rendered = renderSimpleMarkdown(markdown);
      setRichHtml(rendered);
      window.localStorage.removeItem(htmlStorageKey(entry));
    } else {
      const cleaned = sanitizeRichHtml(editorRef.current?.innerHTML ?? richHtml);
      setRichHtml(cleaned);
      window.localStorage.setItem(htmlStorageKey(entry), cleaned);
      const plain = editorRef.current?.innerText ?? markdown;
      setMarkdown(plain);
      saveDocSlot(entry, 'md', plain);
    }
    setEditing(false);
    onNotify(`Saved docs for ${entry.id}`);
  };

  const handleSaveCode = () => {
    saveDocSlot(entry, 'code', code);
    setDirtyCode(false);
    onNotify(`Saved spec/code for ${entry.id}`);
  };

  const handleReset = () => {
    if (tab === 'code') {
      clearDocSlot(entry, 'code');
      setCode(entry.defaultCode);
      setDirtyCode(false);
      onNotify(`Reset spec/code for ${entry.id}`);
    } else {
      clearDocSlot(entry, 'md');
      window.localStorage.removeItem(htmlStorageKey(entry));
      setMarkdown(entry.defaultMarkdown);
      const rendered = renderSimpleMarkdown(entry.defaultMarkdown);
      setRichHtml(rendered);
      if (editorRef.current) editorRef.current.innerHTML = rendered;
      setEditing(false);
      onNotify(`Reset README for ${entry.id}`);
    }
  };

  const handleDownloadMd = () => {
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${entry.kind}-${entry.id}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={layout === 'modal' ? 'docs-backdrop is-modal' : 'docs-backdrop is-side'}
      onClick={onClose}
      role="dialog"
      aria-label={`${entry.title} documentation`}
    >
      <div
        className={layout === 'modal' ? 'docs-sheet is-modal' : 'docs-sheet is-side'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="docs-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', minWidth: 0 }}>
            <strong className="docs-title">{entry.title}</strong>
            <Pill tone="accent">{entry.kind}</Pill>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0 }}>
            {tab === 'readme' && (
              <Button
                variant={editing ? 'primary' : 'icon'}
                onClick={() => setEditing((v) => !v)}
                title={editing ? 'Stop inline editing' : 'Edit inline (WYSIWYG)'}
                aria-label={editing ? 'Stop inline editing' : 'Edit inline'}
              >
                <PencilIcon size={15} />
              </Button>
            )}
            <Button
              variant="icon"
              onClick={() => setLayout((l) => (l === 'side' ? 'modal' : 'side'))}
              title={layout === 'side' ? 'Switch to floating panel' : 'Dock as side panel'}
              aria-label={layout === 'side' ? 'Switch to floating panel' : 'Dock as side panel'}
            >
              {layout === 'side' ? <MaximizeIcon size={15} /> : <PanelRightIcon size={15} />}
            </Button>
            <Button
              variant="icon"
              onClick={() => openDocInNewTab(entry, markdown, code)}
              title="Open in new tab"
              aria-label="Open documentation in new tab"
            >
              <ExternalLinkIcon size={15} />
            </Button>
            <Button variant="icon" onClick={onClose} aria-label="Close docs">
              <CloseIcon size={15} />
            </Button>
          </div>
        </div>

        <div className="haha-tray-tabs">
          <button className={`haha-tray-tab${tab === 'atlas' ? ' active' : ''}`} onClick={() => setTab('atlas')}>
            Atlas
          </button>
          <button className={`haha-tray-tab${tab === 'readme' ? ' active' : ''}`} onClick={() => setTab('readme')}>
            README{editing ? ' (editing)' : ''}
          </button>
          <button className={`haha-tray-tab${tab === 'code' ? ' active' : ''}`} onClick={() => setTab('code')}>
            Code / Spec{dirtyCode ? ' *' : ''}
          </button>
        </div>

        {tab === 'readme' && editing && (
          <div className="docs-wysiwyg-bar" role="toolbar" aria-label="Formatting toolbar">
            {!rawMode && (
              <>
                <Button onClick={() => execFmt('bold')} title="Bold"><strong>B</strong></Button>
                <Button onClick={() => execFmt('italic')} title="Italic"><em>I</em></Button>
                <Button onClick={() => execFmt('formatBlock', 'h2')} title="Heading">H2</Button>
                <Button onClick={() => execFmt('insertUnorderedList')} title="Bullet list">• List</Button>
                <Button onClick={() => execFmt('formatBlock', 'blockquote')} title="Callout">&gt;</Button>
              </>
            )}
            <Button
              active={rawMode}
              onClick={() => setRawMode((r) => !r)}
              style={{ marginLeft: 'auto' }}
              title="Toggle raw Markdown view"
            >
              {rawMode ? 'WYSIWYG' : 'Raw MD'}
            </Button>
          </div>
        )}

        <div className="docs-body">
          {tab === 'atlas' && (
            <AtlasBrowser
              workbenchId={entry.kind === 'workbench' ? entry.id : undefined}
              initialDomainId={entry.initialAtlasDomainId ?? 'general'}
              onNotify={onNotify}
            />
          )}

          {tab === 'readme' && !editing && (
            <div
              className="docs-md-body"
              // richHtml is sanitized via sanitizeRichHtml() or escaped via renderSimpleMarkdown()
              dangerouslySetInnerHTML={{ __html: richHtml }}
            />
          )}

          {tab === 'readme' && editing && !rawMode && (
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              className="docs-md-body docs-editable"
              aria-label="Inline WYSIWYG editor"
            />
          )}

          {tab === 'readme' && editing && rawMode && (
            <textarea
              className="ui-textarea docs-editor"
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              aria-label="Raw Markdown editor"
            />
          )}

          {tab === 'code' && (
            <textarea
              className="ui-textarea docs-editor docs-code"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setDirtyCode(true);
              }}
              spellCheck={false}
              aria-label="Edit spec or code snippet"
            />
          )}
        </div>

        <div className="docs-foot">
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            {tab === 'readme' && editing && (
              <>
                <Button variant="primary" onClick={handleSaveReadme}>Save</Button>
                <Button onClick={() => setEditing(false)}>Cancel</Button>
                <Button onClick={handleReset}>
                  <ResetIcon size={14} /> Reset
                </Button>
              </>
            )}
            {tab === 'readme' && !editing && (
              <Button onClick={() => setEditing(true)}>
                <PencilIcon size={14} /> Edit inline
              </Button>
            )}
            {tab === 'atlas' && (
              <span className="ui-muted" style={{ fontSize: '0.76rem', alignSelf: 'center' }}>
                Reference index (read-only) · use <strong>README</strong> for notes
              </span>
            )}
            {tab === 'code' && (
              <>
                <Button variant="primary" onClick={handleSaveCode}>Save</Button>
                <Button onClick={handleReset}>
                  <ResetIcon size={14} /> Reset
                </Button>
              </>
            )}
            <Button onClick={handleDownloadMd}>
              <DownloadIcon size={14} /> .md
            </Button>
          </div>
          {tab === 'code' && (
            <Button
              onClick={() => {
                void navigator.clipboard.writeText(code);
                onNotify('Copied spec/code');
              }}
            >
              Copy Code
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
