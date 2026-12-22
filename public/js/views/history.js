import { api } from '../api.js';
import {
  escapeHtml,
  formatDateTime,
  formatDuration,
  renderTopbarShell,
  showConfirmModal,
  showToast,
} from '../utils.js';
import { openPracticeModal } from './practice-modal.js';

function renderTrendChart(trend) {
  if (!trend || trend.length === 0) {
    return `
      <div style="padding:26px 12px; text-align:center; color:var(--text-muted); font-size:13px;">
        Belum ada sesi <strong>Full SKD (110 Soal)</strong> yang selesai untuk ditampilkan ke grafik tren nilai.
      </div>
    `;
  }

  const width = 760;
  const height = 230;
  const padLeft = 44;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 36;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xPos = (idx) => {
    if (trend.length === 1) return padLeft + plotW / 2;
    return padLeft + (idx / (trend.length - 1)) * plotW;
  };
  const yPos = (score) => padTop + plotH - (Math.max(0, Math.min(550, score)) / 550) * plotH;

  const yTicks = [0, 150, 311, 400, 550];
  const gridLines = yTicks
    .map((val) => {
      const y = yPos(val);
      return `
        <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" style="stroke:${val === 311 ? '#93C5FD' : 'var(--border-light)'}" stroke-dasharray="${val === 311 ? '4 4' : 'none'}" />
        <text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" font-size="11" style="fill:var(--text-muted)">${val}</text>
      `;
    })
    .join('');

  const points = trend.map((pt, idx) => `${xPos(idx)},${yPos(pt.score_total)}`).join(' ');
  const dots = trend
    .map((pt, idx) => {
      const cx = xPos(idx);
      const cy = yPos(pt.score_total);
      const fill = pt.passed_overall ? '#198754' : '#DC3545';
      return `
        <g>
          <circle cx="${cx}" cy="${cy}" r="5.5" fill="${fill}" style="stroke:var(--surface)" stroke-width="2">
            <title>${escapeHtml(pt.package_title)} — Skor ${pt.score_total} (TWK ${pt.score_twk}, TIU ${pt.score_tiu}, TKP ${pt.score_tkp})</title>
          </circle>
          <text x="${cx}" y="${cy - 10}" text-anchor="middle" font-size="11" font-weight="700" style="fill:var(--heading)">${pt.score_total}</text>
          <text x="${cx}" y="${height - 12}" text-anchor="middle" font-size="10.5" style="fill:var(--text-secondary)">#${pt.index}</text>
        </g>
      `;
    })
    .join('');

  return `
    <div class="chart-wrap">
      <svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Grafik Tren Skor SKD">
        ${gridLines}
        ${trend.length > 1 ? `<polyline fill="none" style="stroke:var(--heading)" stroke-width="2.5" points="${points}" />` : ''}
        ${dots}
      </svg>
    </div>
  `;
}

export async function renderHistory(container, { navigate }) {
  const staticMode = api.isStaticMode();

  async function loadAndRender() {
    const data = await api.getHistory();
    const { summary, trend, subtopic_weaknesses: weaknesses, attempts } = data;

    container.innerHTML = `
      ${renderTopbarShell({ activeTab: 'history', subtitle: 'Riwayat Nilai & Analisis Kelemahan SKD' })}
      <main class="page-container">
        <section class="scorecard-grid">
          <div class="scorecard">
            <div class="metric-label">Total Sesi Selesai</div>
            <div class="scorecard-num">${summary.total_sessions}</div>
            <div style="font-size:12px; color:var(--text-muted);">${summary.total_full_sessions} sesi Full SKD (110 soal)</div>
          </div>
          <div class="scorecard">
            <div class="metric-label">Skor Tertinggi (Full SKD)</div>
            <div class="scorecard-num">${summary.highest_score !== null ? summary.highest_score : '-'}</div>
            <div style="font-size:12px; color:var(--text-muted);">Dari skala maksimal 550</div>
          </div>
          <div class="scorecard">
            <div class="metric-label">Rata-Rata Skor (Full SKD)</div>
            <div class="scorecard-num">${summary.average_score !== null ? summary.average_score : '-'}</div>
            <div style="font-size:12px; color:var(--text-muted);">Rata-rata seluruh percobaan penuh</div>
          </div>
          <div class="scorecard">
            <div class="metric-label">Rasio Lulus Passing Grade</div>
            <div class="scorecard-num">${summary.pass_rate_pct !== null ? `${summary.pass_rate_pct}%` : '-'}</div>
            <div style="font-size:12px; color:var(--text-muted);">${summary.pass_count} kali lulus PG</div>
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <h2 class="card-title">Tren Skor Total Full SKD</h2>
            <span style="font-size:12px; color:var(--text-muted);">Hijau = Lulus PG &bull; Merah = Belum Lulus PG</span>
          </div>
          <div class="card-body">
            ${renderTrendChart(trend)}
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <h2 class="card-title">Daftar Riwayat Nilai</h2>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              ${
                staticMode
                  ? `
                    <button type="button" class="btn btn-outline btn-sm" id="btn-export-backup">Export Backup</button>
                    <button type="button" class="btn btn-outline btn-sm" id="btn-import-backup">Import Backup</button>
                    <input type="file" id="inp-import-backup" accept=".json,application/json" style="display:none;" />
                  `
                  : ''
              }
              <button type="button" class="btn btn-primary btn-sm" id="btn-to-lobby">+ Mulai Latihan Baru</button>
            </div>
          </div>
          <div class="card-body data-table-wrap">
            ${
              attempts.length === 0
                ? `<p style="margin:0; color:var(--text-muted); text-align:center; padding:18px;">
                    Belum ada riwayat ujian selesai. Kerjakan Try Out dari Lobby untuk melihat skor dan analisis salah di sini.
                  </p>`
                : `
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Waktu</th>
                        <th>Paket</th>
                        <th>Mode</th>
                        <th>Jalur PG</th>
                        <th>TWK</th>
                        <th>TIU</th>
                        <th>TKP</th>
                        <th>Total</th>
                        <th>Durasi</th>
                        <th>Status PG</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${attempts
                        .map((a) => {
                          const pgBadge =
                            a.passed_overall === true
                              ? '<span class="badge badge-green">Lulus PG</span>'
                              : a.passed_overall === false
                                ? '<span class="badge badge-red">Tidak Lulus</span>'
                                : '<span class="badge badge-gray">Selesai</span>';
                          return `
                            <tr>
                              <td style="white-space:nowrap;">${formatDateTime(a.started_at)}</td>
                              <td>
                                <strong>${escapeHtml(a.package_title)}</strong>
                                ${a.is_sandbox ? '<span class="badge badge-blue">Sandbox</span>' : ''}
                              </td>
                              <td>${a.is_practice ? `Latihan: ${escapeHtml(a.focus_label || '-')}` : escapeHtml(a.mode.toUpperCase())}</td>
                              <td>${a.is_practice ? '-' : escapeHtml(a.track)}</td>
                              <td>${a.score_twk}</td>
                              <td>${a.score_tiu}</td>
                              <td>${a.score_tkp}</td>
                              <td><strong>${a.score_total}</strong></td>
                              <td style="white-space:nowrap;">${formatDuration(a.used_seconds)}</td>
                              <td>${pgBadge}</td>
                              <td style="white-space:nowrap;">
                                <button type="button" class="btn btn-primary btn-sm" data-open-result="${a.id}">Cek Result</button>
                                <button type="button" class="btn btn-ghost-danger btn-sm" data-del-attempt="${a.id}">Hapus</button>
                              </td>
                            </tr>
                          `;
                        })
                        .join('')}
                    </tbody>
                  </table>
                `
            }
          </div>
        </section>

        ${
          weaknesses.length > 0
            ? `
              <section class="card">
                <div class="card-header">
                  <h2 class="card-title">Akumulasi Akurasi Per Subtopik (Seluruh Riwayat)</h2>
                  <button type="button" class="btn btn-blue btn-sm" id="btn-practice-wrong">Latih Soal yang Pernah Salah</button>
                </div>
                <div class="card-body data-table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Subtes</th>
                        <th>Subtopik</th>
                        <th>Total Soal Dikerjakan</th>
                        <th>Optimal (Benar / Skor 5)</th>
                        <th>Capaian Poin</th>
                        <th>Rata-rata Waktu</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${weaknesses
                        .map(
                          (w) => `
                            <tr>
                              <td><span class="badge badge-navy">${w.subtest}</span></td>
                              <td><strong>${escapeHtml(w.subtopic)}</strong></td>
                              <td>${w.total_items}</td>
                              <td>${w.optimal_items} / ${w.total_items}</td>
                              <td>
                                <span class="badge ${w.accuracy_pct >= 75 ? 'badge-green' : w.accuracy_pct >= 50 ? 'badge-amber' : 'badge-red'}">
                                  ${w.accuracy_pct}%
                                </span>
                              </td>
                              <td>${w.avg_time_sec} dtk</td>
                              <td>
                                <button type="button" class="btn btn-outline btn-sm" data-practice-subtest="${w.subtest}" data-practice-subtopic="${escapeHtml(w.subtopic)}">Latih</button>
                              </td>
                            </tr>
                          `
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>
              </section>
            `
            : ''
        }
      </main>
    `;

    container.querySelector('#btn-practice-wrong')?.addEventListener('click', () =>
      openPracticeModal({ navigate, focus: 'wrong' })
    );
    container.querySelectorAll('[data-practice-subtopic]').forEach((btn) => {
      btn.addEventListener('click', () =>
        openPracticeModal({
          navigate,
          focus: 'subtopic',
          subtest: btn.getAttribute('data-practice-subtest'),
          subtopic: btn.getAttribute('data-practice-subtopic'),
        })
      );
    });

    container.querySelector('#btn-to-lobby')?.addEventListener('click', () => navigate('#/'));

    if (staticMode) {
      container.querySelector('#btn-export-backup')?.addEventListener('click', async () => {
        try {
          const backup = await api.exportBackup();
          const dateTag = new Date().toISOString().slice(0, 10);
          const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `simulasi-cat-bkn-backup-${dateTag}.json`;
          document.body.appendChild(link);
          link.click();
          link.remove();
          URL.revokeObjectURL(url);
          showToast(`Backup berhasil diunduh (${backup.attempts.length} riwayat).`, 'success');
        } catch (err) {
          showToast(err.message || 'Gagal mengekspor backup.', 'error');
        }
      });

      const backupInput = container.querySelector('#inp-import-backup');
      container.querySelector('#btn-import-backup')?.addEventListener('click', () => {
        backupInput?.click();
      });

      backupInput?.addEventListener('change', async () => {
        const file = backupInput.files?.[0];
        if (!file) return;
        try {
          const parsed = JSON.parse(await file.text());
          const res = await api.importBackup(parsed);
          showToast(
            `Backup diimpor: ${res.imported_attempts} sesi baru (${res.skipped_attempts} duplikat dilewati).`,
            'success'
          );
          await loadAndRender();
        } catch (err) {
          showToast(err.message || 'File backup JSON tidak valid.', 'error');
        } finally {
          backupInput.value = '';
        }
      });
    }

    container.querySelectorAll('[data-open-result]').forEach((btn) => {
      btn.addEventListener('click', () => {
        navigate(`#/result/${btn.getAttribute('data-open-result')}`);
      });
    });

    container.querySelectorAll('[data-del-attempt]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.getAttribute('data-del-attempt'));
        const ok = await showConfirmModal({
          title: 'Hapus Riwayat Ujian?',
          message: staticMode
            ? 'Data nilai dan detail jawaban sesi ini akan dihapus permanen dari penyimpanan browser.'
            : 'Data nilai dan detail jawaban sesi ini akan dihapus permanen dari SQLite.',
          confirmLabel: 'Hapus Riwayat',
          danger: true,
        });
        if (!ok) return;
        await api.deleteAttempt(id);
        showToast('Riwayat sesi berhasil dihapus.', 'info');
        await loadAndRender();
      });
    });
  }

  await loadAndRender();
  return () => {};
}
