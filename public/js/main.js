import { renderLobby } from './views/lobby.js';
import { renderExam } from './views/exam.js';
import { renderResult } from './views/result.js';
import { renderHistory } from './views/history.js';
import { escapeHtml } from './utils.js';
import { initTheme } from './theme.js';

initTheme();

const appRoot = document.getElementById('app');
let activeCleanup = null;

function navigate(hash) {
  if (window.location.hash === hash) {
    renderRoute();
  } else {
    window.location.hash = hash;
  }
}

async function renderRoute() {
  await renderView();
  window.scrollTo(0, 0);
}

async function renderView() {
  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }

  const hash = window.location.hash || '#/';
  try {
    let match;
    if ((match = hash.match(/^#\/exam\/(\d+)$/))) {
      activeCleanup = await renderExam(appRoot, { attemptId: Number(match[1]), navigate });
      return;
    }
    if ((match = hash.match(/^#\/result\/(\d+)$/))) {
      activeCleanup = await renderResult(appRoot, { attemptId: Number(match[1]), navigate });
      return;
    }
    if (hash === '#/history') {
      activeCleanup = await renderHistory(appRoot, { navigate });
      return;
    }
    activeCleanup = await renderLobby(appRoot, { navigate });
  } catch (err) {
    appRoot.innerHTML = `
      <main class="page-container">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Gagal Memuat Halaman</h2>
          </div>
          <div class="card-body">
            <p style="color:var(--red-text); margin-top:0;">${escapeHtml(err.message || 'Kesalahan tidak diketahui')}</p>
            <a href="#/" class="btn btn-primary">Kembali ke Lobby</a>
          </div>
        </div>
      </main>
    `;
  }
}

window.addEventListener('hashchange', renderRoute);
renderRoute();
