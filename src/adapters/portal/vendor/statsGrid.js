/**
 * Reusable Metric Cards & Stats Grid Component.
 */
export class StatsGrid {
  static render(items) {
    return `
      <div class="stats-grid">
        ${items.map(item => `
          <div class="stat-card ${item.variant || ''}">
            <div class="stat-card-header">
              <span class="stat-label">${item.label}</span>
              ${item.badge ? `<span class="ed-status-text">${item.badge}</span>` : ''}
            </div>
            <div class="stat-value" style="${item.color ? `color: ${item.color}` : ''}">
              ${item.value}
            </div>
            ${item.subtext ? `<div class="stat-subtext">${item.subtext}</div>` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }
}
