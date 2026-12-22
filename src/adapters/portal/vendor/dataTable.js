/**
 * Reusable Data Table Component.
 */
export class DataTable {
  static render({ columns, rows, onRowClick = null, tableId = 'data-table' }) {
    return `
      <table class="matrix-table" id="${tableId}">
        <thead>
          <tr>
            ${columns.map(col => `<th>${col.label}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows.map((row, idx) => `
            <tr data-row-index="${idx}">
              ${columns.map(col => {
                const val = typeof col.render === 'function' ? col.render(row) : (row[col.key] ?? '');
                return `<td>${val}</td>`;
              }).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }
}
