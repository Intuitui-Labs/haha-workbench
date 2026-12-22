/**
 * Universal Slide-out Side Panel for Inspecting Code and Formatted Markdown.
 */
export class SidePanel {
  constructor() {
    this.panel = document.getElementById('side-panel');
    this.title = document.getElementById('panel-title');
    this.badge = document.getElementById('panel-badge');
    this.meta = document.getElementById('panel-meta-info');
    this.content = document.getElementById('panel-content');
    this.toggleBtn = document.getElementById('toggle-view-btn');
    this.toggleLabel = document.getElementById('toggle-view-label');
    this.toggleIcon = document.getElementById('toggle-view-icon');
    this.copyPathBtn = document.getElementById('copy-path-btn');
    this.copyContentBtn = document.getElementById('copy-content-btn');

    this.currentFile = null;
    this.isRenderedMarkdown = true;

    // Keyboard Esc shortcut
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.close();
    });

    this.initResize();
  }

  initResize() {
    const handle = document.getElementById('side-panel-resize');
    if (!handle || !this.panel) return;
    const saved = Number(localStorage.getItem('portal.sidePanelWidth'));
    if (Number.isFinite(saved) && saved >= 300) {
      this.panel.style.setProperty('--side-panel-w', `${saved}px`);
    }

    let dragging = false;
    const applyWidth = (px) => {
      const clamped = Math.max(300, Math.min(Math.round(window.innerWidth * 0.92), Math.round(px)));
      this.panel.style.setProperty('--side-panel-w', `${clamped}px`);
      localStorage.setItem('portal.sidePanelWidth', String(clamped));
    };

    handle.addEventListener('mousedown', (e) => {
      e.preventDefault();
      dragging = true;
      handle.classList.add('dragging');
      this.panel.classList.remove('fullscreen');
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'col-resize';
    });

    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      applyWidth(window.innerWidth - e.clientX);
    });

    window.addEventListener('mouseup', () => {
      if (!dragging) return;
      dragging = false;
      handle.classList.remove('dragging');
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    });

    handle.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const cur = this.panel.getBoundingClientRect().width;
      applyWidth(e.key === 'ArrowLeft' ? cur + 32 : cur - 32);
    });
  }

  openCustom({ title, badge, meta, markdown, html }) {
    if (!this.panel) return;
    this.panel.classList.add('open');
    this.title.textContent = title || 'Profile';
    this.badge.textContent = badge || 'PROFILE';
    this.meta.textContent = meta || '';
    if (this.toggleBtn) this.toggleBtn.style.display = 'none';
    if (this.copyPathBtn) this.copyPathBtn.style.display = 'none';
    if (this.copyContentBtn) this.copyContentBtn.style.display = 'none';

    if (html) {
      this.content.innerHTML = html;
    } else if (markdown) {
      this.content.innerHTML = `<div class="markdown-view">${this.formatMarkdown(markdown)}</div>`;
    }

    // Bind any clickable links in the content
    this.content.querySelectorAll('.clickable-link').forEach(link => {
      link.addEventListener('click', () => {
        const path = link.getAttribute('data-path');
        if (path) this.open(path);
      });
    });
  }

  async open(filePath) {
    if (!this.panel) return;

    this.panel.classList.add('open');
    if (this.copyPathBtn) this.copyPathBtn.style.display = '';
    if (this.copyContentBtn) this.copyContentBtn.style.display = '';
    this.title.textContent = filePath;
    const hasExt = filePath.includes('.') && !filePath.endsWith('.');
    const initialBadge = hasExt ? filePath.split('.').pop().toUpperCase() : 'MODULE';
    this.badge.textContent = initialBadge;
    this.meta.textContent = 'Loading...';
    this.content.innerHTML = '<div style="padding: 1.5rem; color: var(--text-muted);"><span class="loading-spinner"></span> Loading resource contents...</div>';

    try {
      const apiBase = (window.location.protocol === 'file:' || window.location.origin === 'null') ? 'http://localhost:4242' : '';
      const res = await fetch(apiBase + '/api/file?path=' + encodeURIComponent(filePath));
      if (!res.ok) {
        let errMsg = `HTTP ${res.status} (${res.statusText})`;
        try {
          const errData = await res.json();
          if (errData.error) errMsg = errData.error;
        } catch (e) {}
        throw new Error(errMsg);
      }
      const data = await res.json();
      this.currentFile = data;

      const badgeName = data.kind ? data.kind.toUpperCase() : (data.ext ? data.ext.toUpperCase() : 'FILE');
      this.badge.textContent = badgeName;
      this.meta.textContent = `${data.lines} ${data.kind === 'dir' || data.kind === 'package' ? 'entries' : 'lines'} • ${(data.size / 1024).toFixed(1)} KB`;

      const isMd = data.ext === 'md';
      if (this.toggleBtn) {
        this.toggleBtn.style.display = isMd ? 'flex' : 'none';
      }
      this.isRenderedMarkdown = isMd;

      this.render();
    } catch (err) {
      this.content.innerHTML = `
        <div style="padding: 1.5rem; background: rgba(239, 68, 68, 0.08); border: 1px solid var(--danger); border-radius: 8px; margin: 1rem;">
          <h4 style="color: var(--danger); margin: 0 0 0.5rem 0;">⚠️ Error Loading Resource</h4>
          <p style="color: var(--text); font-family: var(--font-sans); font-size: var(--text-base); line-height: var(--leading-base); margin: 0 0 0.75rem 0;">
            Could not fetch <code>${this.escapeHtml(filePath)}</code>: <strong>${this.escapeHtml(err.message)}</strong>
          </p>
          <div style="font-family: var(--font-sm); font-size: var(--text-sm); color: var(--text-muted); line-height: var(--leading-sm); letter-spacing: var(--tracking-sm); margin-bottom: 1rem;">
            Ensure the Sovereign Dev Portal server is active on <code>http://localhost:4242</code> and that the path exists within the repository root.
          </div>
          <button class="panel-btn" id="retry-fetch-btn" style="padding: 0.4rem 0.85rem; cursor: pointer;">
            Retry
          </button>
        </div>
      `;
      document.getElementById('retry-fetch-btn')?.addEventListener('click', () => this.open(filePath));
    }
  }

  render() {
    if (!this.currentFile) return;

    if (this.currentFile.ext === 'md' && this.isRenderedMarkdown) {
      if (this.toggleLabel) this.toggleLabel.textContent = 'Raw';
      if (this.toggleIcon) this.toggleIcon.textContent = '💻';
      this.content.innerHTML = `<div class="markdown-view">${this.formatMarkdown(this.currentFile.content)}</div>`;
    } else {
      if (this.toggleLabel) this.toggleLabel.textContent = 'Formatted';
      if (this.toggleIcon) this.toggleIcon.textContent = '📄';
      this.content.innerHTML = `<pre class="code-view"><code>${this.escapeHtml(this.currentFile.content)}</code></pre>`;
    }

    // Bind clickable links inside the side panel content (e.g. directory files, cross-references)
    this.content.querySelectorAll('.clickable-link').forEach(link => {
      link.addEventListener('click', () => {
        const path = link.getAttribute('data-path');
        if (path) this.open(path);
      });
    });
  }

  toggleMarkdownView() {
    this.isRenderedMarkdown = !this.isRenderedMarkdown;
    this.render();
  }

  toggleMaximize() {
    this.panel.classList.toggle('fullscreen');
  }

  close() {
    this.panel.classList.remove('open');
    this.panel.classList.remove('fullscreen');
  }

  copyPath() {
    if (!this.currentFile) return;
    navigator.clipboard.writeText(this.currentFile.path).then(() => {
      alert('Copied path: ' + this.currentFile.path);
    });
  }

  copyContent() {
    if (!this.currentFile) return;
    navigator.clipboard.writeText(this.currentFile.content).then(() => {
      alert(`File content copied to clipboard (${this.currentFile.lines} lines).`);
    });
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  formatMarkdown(md) {
    if (!md) return '';
    let html = this.escapeHtml(md);

    // Code blocks
    html = html.replace(/```([a-zA-Z0-9_\-]+)?\n([\s\S]*?)```/g, (match, lang, code) => {
      return `<pre><code>${code}</code></pre>`;
    });

    // Headers
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

    // Blockquotes & Alerts
    html = html.replace(/^\> \[!NOTE\] (.*$)/gim, '<blockquote class="alert-note"><strong>NOTE:</strong> $1</blockquote>');
    html = html.replace(/^\> \[!IMPORTANT\] (.*$)/gim, '<blockquote class="alert-important"><strong>IMPORTANT:</strong> $1</blockquote>');
    html = html.replace(/^\> \[!WARNING\] (.*$)/gim, '<blockquote class="alert-warning"><strong>WARNING:</strong> $1</blockquote>');
    html = html.replace(/^\> (.*$)/gim, '<blockquote>$1</blockquote>');

    // Horizontal rules
    html = html.replace(/^---$/gim, '<hr style="border: none; border-top: 1px solid var(--border); margin: 1.25rem 0;">');

    // Bold, Italic, Inline Code
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Bullet lists
    html = html.replace(/^\s*-\s+(.*$)/gim, '<li>$1</li>');
    html = html.replace(/((?:<li>.*?<\/li>\s*)+)/g, '<ul>$1</ul>');

    // Markdown Links [text](url) -> Clickable Links if relative file
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, text, href) => {
      if (href.startsWith('http://') || href.startsWith('https://')) {
        return `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
      }
      return `<span class="clickable-link" data-path="${href}">${text}</span>`;
    });

    // Paragraphs
    html = html.split('\n\n').map(p => {
      p = p.trim();
      if (p.startsWith('<h') || p.startsWith('<pre') || p.startsWith('<ul') || p.startsWith('<block')) return p;
      return `<p>${p.replace(/\n/g, '<br>')}</p>`;
    }).join('\n');

    return html;
  }
}
