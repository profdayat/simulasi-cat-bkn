const STORAGE_KEY = 'cat_tryout_theme';
const ORDER = ['system', 'light', 'dark'];
const LABELS = { system: 'Sistem', light: 'Terang', dark: 'Gelap' };

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

function getPreference() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return ORDER.includes(saved) ? saved : 'system';
  } catch {
    return 'system';
  }
}

function applyTheme() {
  const pref = getPreference();
  const dark = pref === 'dark' || (pref === 'system' && darkQuery.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.textContent = `Tema: ${LABELS[pref]}`;
  });
}

export function renderThemeButton() {
  return `<button type="button" class="btn-header-tool" data-theme-toggle title="Ganti tema: Sistem, Terang, Gelap">Tema: ${LABELS[getPreference()]}</button>`;
}

export function initTheme() {
  applyTheme();
  darkQuery.addEventListener('change', applyTheme);
  document.addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-theme-toggle]')) return;
    const next = ORDER[(ORDER.indexOf(getPreference()) + 1) % ORDER.length];
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Penyimpanan diblokir browser: tema tetap mengikuti sistem
    }
    applyTheme();
  });
}
