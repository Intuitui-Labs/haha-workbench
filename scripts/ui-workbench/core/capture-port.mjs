/**
 * Universal Placid UI Workbench — Capture Port (Hexagonal Core, zero deps)
 * Mirrors src/ports/IUiCapturePort.ts for pure Node.js .mjs execution.
 */

export const VIEWPORTS = {
  mobile: { width: 390, height: 844 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1280, height: 800 },
};

export function makeCaptureResult(partial) {
  return {
    ok: Boolean(partial.ok),
    driver: String(partial.driver || 'unknown'),
    url: String(partial.url || ''),
    viewport: String(partial.viewport || 'mobile'),
    durationMs: Number.isFinite(partial.durationMs) ? Math.round(partial.durationMs) : 0,
    file: partial.file || null,
    publicUrl: partial.publicUrl || null,
    bytes: Number.isFinite(partial.bytes) ? partial.bytes : 0,
    reason: partial.reason || null,
    hint: partial.hint || null,
    note: partial.note || null,
    timestamp: new Date().toISOString(),
  };
}

export function assertCaptureAdapter(adapter) {
  const required = ['id', 'label', 'capabilities', 'probe', 'capture'];
  for (const key of required) {
    if (!(key in adapter)) {
      throw new Error(`Invalid capture adapter: missing '${key}'`);
    }
  }
  if (typeof adapter.probe !== 'function' || typeof adapter.capture !== 'function') {
    throw new Error(`Adapter '${adapter.id}' must expose probe() and capture()`);
  }
  return adapter;
}
