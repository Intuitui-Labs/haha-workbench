import { lazy, Suspense, useMemo } from 'react';
import { Card } from './components/ui.js';

const LazyExcalidraw = lazy(async () => {
  await import('@excalidraw/excalidraw/index.css');
  const mod = await import('@excalidraw/excalidraw');
  return { default: mod.Excalidraw };
});

/**
 * Lazy-loaded Excalidraw (MIT) freehand Draw/Type/Diagram mode inside HAHA.
 * Zero initial bundle impact, zero leak into /core, /ports, or /runtime.
 */
export function DrawView({
  artifactId,
  theme,
}: {
  artifactId: string;
  theme: 'light' | 'dark';
}) {
  const storageKey = `haha.draw.${artifactId}`;

  const initialData = useMemo(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return undefined;
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return undefined;
    }
  }, [storageKey]);

  return (
    <div style={{ flex: 1, width: '100%', height: '100%', minHeight: 0, position: 'relative' }}>
      <Suspense
        fallback={
          <div className="haha-table-wrap">
            <Card>Loading Excalidraw sketch canvas…</Card>
          </div>
        }
      >
        <LazyExcalidraw
          theme={theme}
          initialData={initialData}
          onChange={(elements, appState) => {
            try {
              localStorage.setItem(
                storageKey,
                JSON.stringify({
                  elements,
                  appState: { viewBackgroundColor: appState.viewBackgroundColor, zoom: appState.zoom },
                })
              );
            } catch {
              // ignore quota errors
            }
          }}
        />
      </Suspense>
    </div>
  );
}
