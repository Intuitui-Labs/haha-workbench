import { useEffect, useMemo, useRef, useState } from 'react';
import { CloseIcon, SearchIcon } from './Icons.js';
import { Pill } from './ui.js';

export interface SearchItem {
  id: string;
  group: 'Workbenches' | 'Modules' | 'Atlas' | 'Artifacts' | 'Nodes & Edges' | 'Views & Actions';
  label: string;
  subtitle?: string;
  keywords?: string;
  run: () => void;
}

export function SearchPalette({
  open,
  items,
  onClose,
}: {
  open: boolean;
  items: SearchItem[];
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setCursor(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 36);
    return items
      .filter((it) => {
        const hay = `${it.label} ${it.subtitle ?? ''} ${it.group} ${it.keywords ?? ''}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 40);
  }, [items, query]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  if (!open) return null;

  const runItem = (it: SearchItem | undefined) => {
    if (!it) return;
    onClose();
    it.run();
  };

  return (
    <div className="palette-backdrop" onClick={onClose} role="dialog" aria-label="Search HAHA Workbench">
      <div className="palette-modal" onClick={(e) => e.stopPropagation()}>
        <div className="palette-input-row">
          <SearchIcon size={17} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <input
            ref={inputRef}
            className="palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setCursor((c) => Math.min(filtered.length - 1, c + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setCursor((c) => Math.max(0, c - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                runItem(filtered[cursor]);
              }
            }}
            placeholder="Search workbenches, modules, nodes, edges, views, actions…"
            aria-label="Global search query"
          />
          <button type="button" className="ui-btn ui-btn-icon" onClick={onClose} aria-label="Close search">
            <CloseIcon size={15} />
          </button>
        </div>

        <div className="palette-results" role="listbox">
          {filtered.length === 0 ? (
            <div className="ui-muted" style={{ padding: '1.25rem', textAlign: 'center' }}>
              No matches for <code>{query}</code>.
            </div>
          ) : (
            filtered.map((it, idx) => (
              <button
                key={it.id}
                type="button"
                role="option"
                aria-selected={idx === cursor}
                className={`palette-row${idx === cursor ? ' is-active' : ''}`}
                onMouseEnter={() => setCursor(idx)}
                onClick={() => runItem(it)}
              >
                <div style={{ minWidth: 0, textAlign: 'left' }}>
                  <div className="palette-row-label">{it.label}</div>
                  {it.subtitle && <div className="ui-muted palette-row-sub">{it.subtitle}</div>}
                </div>
                <Pill>{it.group}</Pill>
              </button>
            ))
          )}
        </div>

        <div className="palette-foot ui-muted">
          <span>↑↓ navigate · Enter open · Esc close</span>
          <span>Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}
