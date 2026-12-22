import { renderThemeButton } from './theme.js';

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ALLOWED_SVG_TAGS = new Set([
  'svg',
  'g',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'path',
  'text',
  'tspan',
  'defs',
  'marker',
  'title',
  'desc',
]);

const FORBIDDEN_SVG_ATTR_PREFIX = /^on/i;

/**
 * Membersihkan markup SVG agar bebas XSS (menolak script, foreignObject, handler on*, javascript:).
 */
export function sanitizeSvg(rawSvg) {
  if (!rawSvg || typeof rawSvg !== 'string') return '';
  const trimmed = rawSvg.trim();
  if (!trimmed) return '';

  const parser = new DOMParser();
  const doc = parser.parseFromString(trimmed, 'image/svg+xml');
  if (doc.querySelector('parsererror')) {
    return '';
  }

  const root = doc.documentElement;
  if (!root || root.tagName.toLowerCase() !== 'svg') {
    return '';
  }

  function scrubElement(el) {
    const tag = el.tagName.toLowerCase();
    if (!ALLOWED_SVG_TAGS.has(tag)) {
      el.remove();
      return;
    }

    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (
        FORBIDDEN_SVG_ATTR_PREFIX.test(name) ||
        name === 'href' ||
        name === 'xlink:href' ||
        val.includes('javascript:') ||
        val.includes('data:text/html')
      ) {
        el.removeAttribute(attr.name);
      }
    }

    for (const child of Array.from(el.children)) {
      scrubElement(child);
    }
  }

  scrubElement(root);
  return root.outerHTML || '';
}

export function formatClock(totalSeconds) {
  const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export function formatDuration(totalSeconds) {
  const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}j ${m}m ${s}d`;
  if (m > 0) return `${m}m ${s}d`;
  return `${s} detik`;
}

export function formatDateTime(ms) {
  if (!ms) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(Number(ms)));
  } catch {
    return new Date(Number(ms)).toLocaleString();
  }
}

export function showToast(message, type = 'info') {
  let root = document.getElementById('toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast-root';
    document.body.appendChild(root);
  }
  root.className = 'toast-container';

  const item = document.createElement('div');
  item.className = `toast-item is-${type}`;
  item.textContent = message;
  root.appendChild(item);

  setTimeout(() => {
    item.remove();
  }, 3600);
}

export function showConfirmModal({
  title,
  message = '',
  detailsHtml = '',
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  danger = false,
}) {
  return new Promise((resolve) => {
    const root = document.getElementById('modal-root');
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>${escapeHtml(title)}</h3>
          <button type="button" class="modal-close" aria-label="Tutup">&times;</button>
        </div>
        <div class="modal-body">
          ${message ? `<p style="margin-top:0">${escapeHtml(message)}</p>` : ''}
          ${detailsHtml}
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" data-action="cancel">${escapeHtml(cancelLabel)}</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-action="confirm">
            ${escapeHtml(confirmLabel)}
          </button>
        </div>
      </div>
    `;

    const cleanup = (result) => {
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
      resolve(result);
    };

    const onKey = (e) => {
      if (e.key === 'Escape') cleanup(false);
    };

    document.addEventListener('keydown', onKey);
    backdrop.querySelector('.modal-close').addEventListener('click', () => cleanup(false));
    backdrop.querySelector('[data-action="cancel"]').addEventListener('click', () => cleanup(false));
    backdrop.querySelector('[data-action="confirm"]').addEventListener('click', () => cleanup(true));
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) cleanup(false);
    });

    root.appendChild(backdrop);
  });
}

export function showCustomModal({ title, bodyHtml, maxWidth = '640px' }) {
  const root = document.getElementById('modal-root');
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal-box" role="dialog" aria-modal="true" style="max-width:${escapeHtml(maxWidth)}">
      <div class="modal-header">
        <h3>${escapeHtml(title)}</h3>
        <button type="button" class="modal-close" aria-label="Tutup">&times;</button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
    </div>
  `;

  const close = () => {
    document.removeEventListener('keydown', onKey);
    backdrop.remove();
  };

  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };

  document.addEventListener('keydown', onKey);
  backdrop.querySelector('.modal-close').addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  root.appendChild(backdrop);
  return { modalEl: backdrop.querySelector('.modal-box'), close };
}

export function renderTopbarShell({ activeTab = 'lobby', subtitle = 'Simulasi SKD CPNS Berbasis CAT BKN' } = {}) {
  return `
    <header class="cat-topbar">
      <div class="cat-topbar-inner">
        <div class="brand-group">
          <img class="brand-emblem" src="./img/logo.svg" alt="" />
          <div>
            <h1 class="brand-title">Simulasi CAT BKN — SKD CPNS</h1>
            <p class="brand-sub">${escapeHtml(subtitle)}</p>
          </div>
        </div>
        <nav class="topbar-nav">
          <a href="#/" class="nav-tab ${activeTab === 'lobby' ? 'is-active' : ''}">Pilih Paket &amp; Aturan</a>
          <a href="#/history" class="nav-tab ${activeTab === 'history' ? 'is-active' : ''}">Riwayat Nilai &amp; Analisis</a>
          ${renderThemeButton()}
        </nav>
      </div>
    </header>
  `;
}
