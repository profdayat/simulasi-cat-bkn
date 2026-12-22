import { api } from '../api.js';
import {
  escapeHtml,
  formatDateTime,
  formatDuration,
  renderTopbarShell,
  sanitizeSvg,
} from '../utils.js';
import { openPracticeModal } from './practice-modal.js';

export async function renderResult(container, { attemptId, navigate }) {
  const data = await api.getAttemptResult(attemptId);
  const { attempt, subtest_summary: summary, subtopic_breakdown: subtopics, questions } = data;

  let activeSubtestFilter = 'ALL';
  let activeStatusFilter = 'ALL';
  let jumpNumber = '';

  const isPractice = attempt.is_practice;
  const hasTkp = questions.some((q) => q.subtest === 'TKP');

  function getBannerMeta() {
    if (attempt.passed_overall === true) {
      return {
        cls: 'is-pass',
        label: 'LULUS PASSING GRADE',
        sub: `Memenuhi ambang batas jalur ${attempt.thresholds.trackLabel}`,
      };
    }
    if (attempt.passed_overall === false) {
      return {
        cls: 'is-fail',
        label: 'TIDAK LULUS PASSING GRADE',
        sub: `Belum memenuhi ambang batas jalur ${attempt.thresholds.trackLabel}`,
      };
    }
    return {
      cls: 'is-neutral',
      label: 'HASIL LATIHAN SELESAI',
      sub: isPractice ? `Fokus: ${attempt.focus_label}` : `Jalur ${attempt.thresholds.trackLabel}`,
    };
  }

  function showsSubtest(code) {
    if (isPractice) return summary[code].count > 0;
    return attempt.mode === 'full' || attempt.mode === code.toLowerCase();
  }

  function renderScorecards() {
    const cards = [];

    if (showsSubtest('TWK')) {
      const s = summary.TWK;
      const min = attempt.thresholds.twkMin;
      const pct = Math.round((s.score / s.maxScore) * 100);
      const pgBadge =
        attempt.passed_twk === true
          ? `<span class="badge badge-green">Lulus PG (&ge; ${min})</span>`
          : attempt.passed_twk === false
            ? `<span class="badge badge-red">Kurang ${min - s.score} poin (&ge; ${min})</span>`
            : `<span class="badge badge-navy">${isPractice ? 'Latihan' : 'Tanpa PG terpisah'}</span>`;

      cards.push(`
        <div class="scorecard">
          <div class="scorecard-head">
            <strong>TWK</strong>
            ${pgBadge}
          </div>
          <div class="scorecard-num">${s.score} <span style="font-size:14px; font-weight:500; color:var(--text-muted);">/ ${s.maxScore}</span></div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%; background:${attempt.passed_twk === false ? 'var(--red)' : 'var(--green)'};"></div>
          </div>
          <div style="font-size:12px; color:var(--text-secondary);">
            Benar: <strong>${s.correct}</strong> &bull; Salah: <strong>${s.wrong}</strong> &bull; Kosong: <strong>${s.blank}</strong>
          </div>
        </div>
      `);
    }

    if (showsSubtest('TIU')) {
      const s = summary.TIU;
      const min = attempt.thresholds.tiuMin;
      const pct = Math.round((s.score / s.maxScore) * 100);
      const pgBadge =
        attempt.passed_tiu === true
          ? `<span class="badge badge-green">Lulus PG (&ge; ${min})</span>`
          : attempt.passed_tiu === false
            ? `<span class="badge badge-red">Kurang ${min - s.score} poin (&ge; ${min})</span>`
            : `<span class="badge badge-navy">Latihan</span>`;

      cards.push(`
        <div class="scorecard">
          <div class="scorecard-head">
            <strong>TIU</strong>
            ${pgBadge}
          </div>
          <div class="scorecard-num">${s.score} <span style="font-size:14px; font-weight:500; color:var(--text-muted);">/ ${s.maxScore}</span></div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%; background:${attempt.passed_tiu === false ? 'var(--red)' : 'var(--green)'};"></div>
          </div>
          <div style="font-size:12px; color:var(--text-secondary);">
            Benar: <strong>${s.correct}</strong> &bull; Salah: <strong>${s.wrong}</strong> &bull; Kosong: <strong>${s.blank}</strong>
          </div>
        </div>
      `);
    }

    if (showsSubtest('TKP')) {
      const s = summary.TKP;
      const min = attempt.thresholds.tkpMin;
      const pct = Math.round((s.score / s.maxScore) * 100);
      const pgBadge =
        attempt.passed_tkp === true
          ? `<span class="badge badge-green">Lulus PG (&ge; ${min})</span>`
          : attempt.passed_tkp === false
            ? `<span class="badge badge-red">Kurang ${min - s.score} poin (&ge; ${min})</span>`
            : `<span class="badge badge-navy">${isPractice ? 'Latihan' : 'Tanpa PG terpisah'}</span>`;

      cards.push(`
        <div class="scorecard">
          <div class="scorecard-head">
            <strong>TKP</strong>
            ${pgBadge}
          </div>
          <div class="scorecard-num">${s.score} <span style="font-size:14px; font-weight:500; color:var(--text-muted);">/ ${s.maxScore}</span></div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%; background:${attempt.passed_tkp === false ? 'var(--red)' : 'var(--green)'};"></div>
          </div>
          <div style="font-size:12px; color:var(--text-secondary);">
            Skor 5: <strong>${s.score5}</strong> &bull; Skor 4: <strong>${s.score4}</strong> &bull; 1–3: <strong>${s.score1to3}</strong> &bull; Kosong: <strong>${s.blank}</strong>
          </div>
        </div>
      `);
    }

    if (attempt.mode === 'full' && attempt.thresholds.totalMin !== null) {
      const minTotal = attempt.thresholds.totalMin;
      const pct = Math.round((attempt.score_total / 550) * 100);
      cards.push(`
        <div class="scorecard">
          <div class="scorecard-head">
            <strong>Ambang Total</strong>
            ${
              attempt.passed_total
                ? `<span class="badge badge-green">Lulus (&ge; ${minTotal})</span>`
                : `<span class="badge badge-red">Kurang ${minTotal - attempt.score_total} poin</span>`
            }
          </div>
          <div class="scorecard-num">${attempt.score_total} <span style="font-size:14px; font-weight:500; color:var(--text-muted);">/ 550</span></div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%; background:${attempt.passed_total ? 'var(--green)' : 'var(--red)'};"></div>
          </div>
          <div style="font-size:12px; color:var(--text-secondary);">
            Minimal total jalur ${escapeHtml(attempt.thresholds.trackLabel)}: <strong>${minTotal}</strong>
          </div>
        </div>
      `);
    }

    return cards.join('');
  }

  function getFilteredQuestions() {
    return questions.filter((q) => {
      if (activeSubtestFilter !== 'ALL' && q.subtest !== activeSubtestFilter) return false;
      if (jumpNumber && q.question_no !== Number(jumpNumber)) return false;

      if (activeStatusFilter === 'WRONG') {
        if (q.subtest === 'TKP') {
          return q.selected_key !== null && q.score_earned < 5;
        }
        return q.selected_key !== null && !q.is_correct;
      }
      if (activeStatusFilter === 'BLANK') {
        return q.selected_key === null;
      }
      if (activeStatusFilter === 'FLAGGED') return q.flagged;
      if (activeStatusFilter === 'TKP_LT5') {
        return q.subtest === 'TKP' && q.score_earned < 5;
      }
      if (activeStatusFilter === 'OPTIMAL') {
        return q.subtest === 'TKP' ? q.score_earned === 5 : q.is_correct;
      }
      return true;
    });
  }

  function renderReviewCards() {
    const filtered = getFilteredQuestions();
    if (filtered.length === 0) {
      return `
        <div class="card">
          <div class="card-body" style="text-align:center; color:var(--text-muted);">
            Tidak ada soal yang cocok dengan filter saat ini.
          </div>
        </div>
      `;
    }

    return filtered
      .map((q) => {
        let statusBadge = '';
        if (q.selected_key === null) {
          statusBadge = '<span class="badge badge-gray">Kosong (0 poin)</span>';
        } else if (q.subtest === 'TKP') {
          const cls =
            q.score_earned === 5
              ? 'badge-green'
              : q.score_earned === 4
                ? 'badge-blue'
                : 'badge-amber';
          statusBadge = `<span class="badge ${cls}">Jawaban ${q.selected_key} &mdash; Bobot ${q.score_earned}/5</span>`;
        } else if (q.is_correct) {
          statusBadge = `<span class="badge badge-green">Benar (+5 poin)</span>`;
        } else {
          statusBadge = `<span class="badge badge-red">Salah (0 poin &bull; Kunci: ${q.correct_key})</span>`;
        }

        return `
          <article class="review-item" id="review-no-${q.question_no}">
            <div class="review-item-head">
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <strong>Soal No. ${q.display_no}</strong>
                ${q.display_no !== q.question_no ? `<span style="font-size:12px; color:var(--text-muted);">(No. ${q.question_no} di paket)</span>` : ''}
                ${q.flagged ? '<span class="badge badge-amber">Ragu-ragu</span>' : ''}
                <span class="badge badge-navy">${q.subtest}</span>
                <span class="badge badge-gray">${escapeHtml(q.subtopic)}</span>
                <span style="font-size:12px; color:var(--text-muted);">Waktu: ${q.time_spent_sec} dtk</span>
              </div>
              <div>${statusBadge}</div>
            </div>
            <div class="review-item-body">
              <p class="question-stem" style="margin-bottom:10px;">${escapeHtml(q.stem)}</p>
              ${q.media_svg ? `<div class="question-svg-wrap">${sanitizeSvg(q.media_svg)}</div>` : ''}

              <div class="review-options">
                ${q.options
                  .map((opt) => {
                    const isPicked = q.selected_key === opt.key;
                    const isBest = opt.key === q.correct_key;
                    let cls = '';
                    if (isBest) cls = 'opt-correct';
                    else if (isPicked && !isBest) cls = 'opt-wrong-picked';

                    const tags = [];
                    if (isPicked) tags.push('<span class="badge badge-blue">Jawaban Kamu</span>');
                    if (isBest) tags.push('<span class="badge badge-green">Kunci / Skor 5</span>');
                    if (q.subtest === 'TKP') {
                      tags.push(`<span class="badge badge-gray">Bobot ${opt.score}</span>`);
                    }

                    const optSvg = opt.svg ? sanitizeSvg(opt.svg) : '';

                    return `
                      <div class="review-opt ${cls}">
                        <div style="display:flex; gap:8px; align-items:flex-start;">
                          <strong>${opt.key}.</strong>
                          <div>
                            <div>${escapeHtml(opt.text)}</div>
                            ${optSvg ? `<div class="option-svg-box">${optSvg}</div>` : ''}
                          </div>
                        </div>
                        <div style="display:flex; gap:5px; flex-wrap:wrap; flex-shrink:0;">
                          ${tags.join('')}
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>

              <div class="review-explanation">
                <strong>Pembahasan:</strong> ${escapeHtml(q.explanation)}
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderPage() {
    const banner = getBannerMeta();
    const maxTotal =
      isPractice ? questions.length * 5 : attempt.mode === 'twk' ? 150 : attempt.mode === 'tiu' ? 175 : attempt.mode === 'tkp' ? 225 : 550;

    const availableSubtests = ['ALL'];
    if (questions.some((q) => q.subtest === 'TWK')) availableSubtests.push('TWK');
    if (questions.some((q) => q.subtest === 'TIU')) availableSubtests.push('TIU');
    if (questions.some((q) => q.subtest === 'TKP')) availableSubtests.push('TKP');

    const statusOptions = [
      { code: 'ALL', label: `Semua (${questions.length})` },
      {
        code: 'WRONG',
        label: `Salah (${
          questions.filter((q) =>
            q.subtest === 'TKP'
              ? q.selected_key !== null && q.score_earned < 5
              : q.selected_key !== null && !q.is_correct
          ).length
        })`,
      },
      {
        code: 'BLANK',
        label: `Kosong (${questions.filter((q) => q.selected_key === null).length})`,
      },
    ];
    if (questions.some((q) => q.flagged)) {
      statusOptions.push({
        code: 'FLAGGED',
        label: `Ragu-ragu (${questions.filter((q) => q.flagged).length})`,
      });
    }
    if (hasTkp) {
      statusOptions.push({
        code: 'TKP_LT5',
        label: `TKP < 5 (${questions.filter((q) => q.subtest === 'TKP' && q.score_earned < 5).length})`,
      });
    }
    statusOptions.push({
      code: 'OPTIMAL',
      label: `Benar / Skor 5 (${
        questions.filter((q) => (q.subtest === 'TKP' ? q.score_earned === 5 : q.is_correct)).length
      })`,
    });

    container.innerHTML = `
      ${renderTopbarShell({ activeTab: 'history', subtitle: 'Hasil Nilai & Pembahasan Try Out CAT' })}
      <main class="page-container">
        <div class="result-banner ${banner.cls}">
          <div>
            <div style="font-size:12px; opacity:0.88; font-weight:600; text-transform:uppercase;">
              ${escapeHtml(attempt.package_title)} &bull; ${escapeHtml(attempt.participant_name)} (${escapeHtml(attempt.participant_number)})
            </div>
            <h2 style="margin:4px 0; font-size:22px;">${banner.label}</h2>
            <p style="margin:0; font-size:13px; opacity:0.92;">
              ${escapeHtml(banner.sub)} &bull; Waktu dipakai: <strong>${formatDuration(attempt.used_seconds)}</strong>
              &bull; Selesai: ${formatDateTime(attempt.finished_at)}
              ${attempt.status === 'timeout' ? ' (Auto-Submit Habis Waktu)' : ''}
            </p>
          </div>
          <div style="text-align:right;">
            <div style="font-size:12px; opacity:0.85;">Skor Total</div>
            <div class="result-score-big">${attempt.score_total} <span style="font-size:16px; font-weight:500;">/ ${maxTotal}</span></div>
          </div>
        </div>

        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" id="btn-back-lobby">&larr; Kembali ke Pilih Paket</button>
          <button type="button" class="btn btn-outline" id="btn-go-history">Lihat Semua Riwayat &amp; Grafik</button>
          <button type="button" class="btn btn-blue" id="btn-practice-wrong">Latih Soal yang Pernah Salah</button>
        </div>

        <section class="scorecard-grid">
          ${renderScorecards()}
        </section>

        <section class="card">
          <div class="card-header">
            <h3 class="card-title">Analisis Kelemahan Subtopik &amp; Ritme Waktu</h3>
            <span style="font-size:12px; color:var(--text-muted);">Diurutkan dari capaian skor terendah (prioritas latihan)</span>
          </div>
          <div class="card-body data-table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Subtes</th>
                  <th>Subtopik</th>
                  <th>Butir</th>
                  <th>Optimal (Benar / Skor 5)</th>
                  <th>Capaian Poin</th>
                  <th>Rata-rata Waktu / Soal</th>
                </tr>
              </thead>
              <tbody>
                ${subtopics
                  .map(
                    (st) => `
                      <tr>
                        <td><span class="badge badge-navy">${st.subtest}</span></td>
                        <td><strong>${escapeHtml(st.subtopic)}</strong></td>
                        <td>${st.total}</td>
                        <td>${st.optimal_count} / ${st.total}</td>
                        <td>
                          <span class="badge ${st.accuracy_pct >= 75 ? 'badge-green' : st.accuracy_pct >= 50 ? 'badge-amber' : 'badge-red'}">
                            ${st.earned_score}/${st.max_score} (${st.accuracy_pct}%)
                          </span>
                        </td>
                        <td>${st.avg_time_sec} dtk ${st.avg_time_sec > 54 ? '<span class="badge badge-amber">Lambat (&gt;54d)</span>' : ''}</td>
                      </tr>
                    `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <h3 class="card-title">Bedah Jawaban &amp; Pembahasan</h3>
            <div style="display:flex; align-items:center; gap:8px;">
              <label for="jump-select" style="font-size:12px; font-weight:600;">Lompat ke No:</label>
              <select id="jump-select" class="form-control" style="width:auto; padding:5px 9px;">
                <option value="">Semua Nomor</option>
                ${questions
                  .map(
                    (q) =>
                      `<option value="${q.question_no}" ${String(q.question_no) === jumpNumber ? 'selected' : ''}>No. ${q.display_no} (${q.subtest})</option>`
                  )
                  .join('')}
              </select>
            </div>
          </div>
          <div class="card-body" style="display:flex; flex-direction:column; gap:14px;">
            <div class="filter-bar">
              <div class="filter-pills">
                ${availableSubtests
                  .map(
                    (sub) => `
                      <button type="button" class="filter-pill ${activeSubtestFilter === sub ? 'is-active' : ''}" data-sub-filter="${sub}">
                        ${sub === 'ALL' ? 'Semua Subtes' : sub}
                      </button>
                    `
                  )
                  .join('')}
              </div>

              <div class="filter-pills">
                ${statusOptions
                  .map(
                    (st) => `
                      <button type="button" class="filter-pill ${activeStatusFilter === st.code ? 'is-active' : ''}" data-status-filter="${st.code}">
                        ${escapeHtml(st.label)}
                      </button>
                    `
                  )
                  .join('')}
              </div>
            </div>

            <div class="review-list" id="review-list">
              ${renderReviewCards()}
            </div>
          </div>
        </section>
      </main>
    `;

    container.querySelector('#btn-back-lobby')?.addEventListener('click', () => navigate('#/'));
    container.querySelector('#btn-go-history')?.addEventListener('click', () => navigate('#/history'));

    container.querySelector('#btn-practice-wrong')?.addEventListener('click', () =>
      openPracticeModal({ navigate, packageId: attempt.package_id, focus: 'wrong' })
    );

    container.querySelectorAll('[data-sub-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeSubtestFilter = btn.getAttribute('data-sub-filter');
        jumpNumber = '';
        renderPage();
      });
    });

    container.querySelectorAll('[data-status-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeStatusFilter = btn.getAttribute('data-status-filter');
        jumpNumber = '';
        renderPage();
      });
    });

    container.querySelector('#jump-select')?.addEventListener('change', (e) => {
      jumpNumber = e.target.value;
      renderPage();
    });
  }

  renderPage();
  return () => {};
}
