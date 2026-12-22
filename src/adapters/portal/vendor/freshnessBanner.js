/**
 * tooling/portal/ui/components/freshnessBanner.js
 *
 * Reusable Lego primitive: shows real file mtime / age for any /api/reports/<name>.json
 * snapshot so stale reports are never mistaken for live status.
 */

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export async function mountFreshnessBanner({ el, reportNames = [], onRefresh = null }) {
  if (!el || !reportNames.length) return;
  try {
    const metas = await Promise.all(
      reportNames.map((name) =>
        fetch(`/api/reports-meta?name=${encodeURIComponent(name)}`)
          .then((r) => r.json())
          .catch(() => ({ name, exists: false }))
      )
    );

    const anyMissing = metas.some((m) => !m.exists);
    const anyStale = metas.some((m) => m.isStale);
    const dot = anyMissing ? 'bad' : anyStale ? 'warn' : 'ok';

    const labels = metas.map((m) => {
      if (!m.exists) return `${m.name}: missing`;
      const day = String(m.updatedAt || '').slice(0, 10);
      const age = m.ageDays === 0 ? 'today' : `${m.ageDays}d ago`;
      return `${m.name}: ${day} (${age})`;
    });

    const prefix = anyMissing ? 'Snapshot missing' : anyStale ? 'Stale snapshot' : 'Fresh snapshot';
    el.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; flex-wrap:wrap; padding:0.5rem 0; margin-bottom:1rem; border-bottom:1px solid var(--border-subtle);">
        <span class="ed-status-text" style="font-size:var(--text-sm); color:var(--text-secondary);">
          <span class="ed-dot ${dot}" aria-hidden="true"></span>
          <strong>${esc(prefix)}</strong> — ${esc(labels.join(' · '))}
        </span>
        ${onRefresh ? '<button type="button" class="ed-action fb-refresh-btn" style="font-size:var(--text-sm); padding:0.25rem 0.65rem;">Reload</button>' : ''}
      </div>
    `;
    if (onRefresh) {
      el.querySelector('.fb-refresh-btn')?.addEventListener('click', onRefresh);
    }
  } catch {
    // Non-fatal decoration
  }
}
