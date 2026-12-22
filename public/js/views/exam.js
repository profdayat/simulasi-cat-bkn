import { api } from '../api.js';
import {
  escapeHtml,
  formatClock,
  sanitizeSvg,
  showConfirmModal,
  showToast,
} from '../utils.js';
import { renderThemeButton } from '../theme.js';

export async function renderExam(container, { attemptId, navigate }) {
  const payload = await api.getAttempt(attemptId);
  const { attempt, questions } = payload;

  if (attempt.status !== 'in_progress') {
    if (attempt.status === 'abandoned') {
      navigate('#/');
    } else {
      navigate(`#/result/${attempt.id}`);
    }
    return () => {};
  }

  let fontScale = 1.0;
  try {
    const boot = await api.getBootstrap();
    fontScale = Number(boot.settings?.font_scale) || 1.0;
  } catch {
    fontScale = 1.0;
  }

  const questionMap = new Map(questions.map((q) => [q.question_no, q]));
  let activeQuestionNo = attempt.current_question_no || questions[0].question_no;
  let draftSelectedKey = questionMap.get(activeQuestionNo)?.selected_key || null;
  let questionEnteredAt = Date.now();
  let isBusy = false;
  let finishLock = false;
  let serverOffsetMs = attempt.server_now - Date.now();
  let timerInterval = null;
  let disposed = false;
  let navOpen = false;
  let renderedQuestionNo = null;
  const isPractice = attempt.is_practice;
  const finishLabel = isPractice ? 'Selesai Latihan' : 'Selesai Ujian';

  const beforeUnloadHandler = (e) => {
    e.preventDefault();
    e.returnValue = '';
  };
  window.addEventListener('beforeunload', beforeUnloadHandler);

  function flushElapsedSec() {
    const now = Date.now();
    const sec = Math.max(0, Math.round((now - questionEnteredAt) / 1000));
    questionEnteredAt = now;
    return sec;
  }

  function getRemainingSec() {
    return Math.max(0, Math.ceil((attempt.deadline_at - (Date.now() + serverOffsetMs)) / 1000));
  }

  function getCounts() {
    let answered = 0;
    for (const q of questions) {
      if (q.saved) answered += 1;
    }
    return {
      total: questions.length,
      answered,
      unanswered: questions.length - answered,
    };
  }

  function getSubtestLabel(code) {
    if (code === 'TWK') return 'TWK — Tes Wawasan Kebangsaan';
    if (code === 'TIU') return 'TIU — Tes Intelegensi Umum';
    return 'TKP — Tes Karakteristik Pribadi';
  }

  function getNextQuestionNo(currentNo) {
    const idx = questions.findIndex((q) => q.question_no === currentNo);
    if (idx >= 0 && idx + 1 < questions.length) {
      return questions[idx + 1].question_no;
    }
    return currentNo;
  }

  function getPrevQuestionNo(currentNo) {
    const idx = questions.findIndex((q) => q.question_no === currentNo);
    if (idx > 0) {
      return questions[idx - 1].question_no;
    }
    return currentNo;
  }

  function renderFullLayout() {
    const counts = getCounts();
    const q = questionMap.get(activeQuestionNo);
    const hasUnsavedDraft =
      attempt.strict_bkn && draftSelectedKey !== null && draftSelectedKey !== q.selected_key;

    const groups = ['TWK', 'TIU', 'TKP']
      .map((sub) => ({ sub, items: questions.filter((x) => x.subtest === sub) }))
      .filter((grp) => grp.items.length > 0)
      .map((grp) => ({
        ...grp,
        range: `${grp.items[0].display_no}–${grp.items[grp.items.length - 1].display_no}`,
      }));

    // innerHTML diganti total setiap render, jadi posisi gulir dan fokus disimpan dulu
    const previousScroll = container.querySelector('.nav-grid-scroll')?.scrollTop ?? 0;
    const hadOptionFocus = document.activeElement?.name === 'cat-option';

    const remain = getRemainingSec();
    const timerClass = isPractice
      ? ''
      : remain <= 300 ? 'timer-critical' : remain <= 600 ? 'timer-warning' : '';

    const isFirst = activeQuestionNo === questions[0].question_no;
    const isLast = activeQuestionNo === questions[questions.length - 1].question_no;

    container.innerHTML = `
      <div class="exam-shell ${navOpen ? 'is-nav-open' : ''}" style="--question-font-scale:${fontScale};">
        <header class="cat-topbar">
          <div class="cat-topbar-inner">
            <div class="brand-group">
              <img class="brand-emblem" src="./img/logo.svg" alt="" />
              <div>
                <h1 class="brand-title">Simulasi CAT BKN &mdash; ${escapeHtml(attempt.package_title)}</h1>
                <p class="brand-sub">
                  ${escapeHtml(attempt.bank_name || 'SKD CPNS')} &bull;
                  ${
                    isPractice
                      ? `Mode Latihan: ${escapeHtml(attempt.focus_label)}`
                      : attempt.strict_bkn
                        ? 'Strict Mode CAT BKN Aktif'
                        : 'Auto-Simpan Aktif'
                  }
                </p>
              </div>
            </div>

            <div class="exam-header-tools">
              <div class="participant-pill">
                <span class="p-name">${escapeHtml(attempt.participant_name)}</span>
                <span class="p-num">No. ${escapeHtml(attempt.participant_number)}</span>
              </div>
              <button type="button" class="btn-header-tool" id="btn-font-dec" title="Perkecil Teks Soal">A-</button>
              <button type="button" class="btn-header-tool" id="btn-font-inc" title="Perbesar Teks Soal">A+</button>
              <button type="button" class="btn-header-tool" id="btn-fullscreen" title="Layar Penuh">Layar Penuh</button>
              ${renderThemeButton()}
              <button type="button" class="btn btn-danger" id="btn-finish-exam">${finishLabel}</button>
            </div>
          </div>
        </header>

        <section class="exam-metrics-strip">
          <div class="exam-metrics-inner">
            <div class="metric-tile metric-timer ${timerClass}" id="metric-timer-box">
              <span class="metric-label">Batas Waktu</span>
              <span class="metric-value" id="exam-clock">${isPractice ? 'Tanpa batas' : formatClock(remain)}</span>
            </div>
            <div class="metric-tile">
              <span class="metric-label">Jumlah Soal</span>
              <span class="metric-value">${counts.total}</span>
            </div>
            <div class="metric-tile metric-answered">
              <span class="metric-label">Soal Dijawab</span>
              <span class="metric-value" id="metric-answered-val">${counts.answered}</span>
            </div>
            <div class="metric-tile metric-unanswered">
              <span class="metric-label">Belum Dijawab</span>
              <span class="metric-value" id="metric-unanswered-val">${counts.unanswered}</span>
            </div>
            <div class="metric-tile">
              <span class="metric-label">Subtes Aktif</span>
              <span class="metric-value">${escapeHtml(q.subtest)}</span>
            </div>
          </div>
        </section>

        <main class="exam-workspace">
          <section class="question-card" id="question-card">
            <div class="question-card-head">
              <div class="question-type-row">
                <span class="question-no-label">Soal No. ${q.display_no}</span>
                <span class="question-subtest-pill">${escapeHtml(getSubtestLabel(q.subtest))}</span>
              </div>
              <div>
                ${q.flagged ? '<span class="badge badge-amber">Ragu-ragu</span>' : ''}
                ${
                  q.saved
                    ? `<span class="badge badge-green">Sudah Dijawab (${escapeHtml(q.selected_key)})</span>`
                    : `<span class="badge badge-red">Belum Dijawab</span>`
                }
              </div>
            </div>

            <div class="question-card-body">
              <p class="question-stem">${escapeHtml(q.stem)}</p>

              ${
                q.media_svg
                  ? `<div class="question-svg-wrap">${sanitizeSvg(q.media_svg)}</div>`
                  : ''
              }

              ${
                hasUnsavedDraft
                  ? `<div class="unsaved-notice">
                      Pilihan <strong>${escapeHtml(draftSelectedKey)}</strong> belum tersimpan ke sistem. Klik <strong>Simpan dan Lanjutkan</strong> agar kotak nomor berubah hijau.
                    </div>`
                  : ''
              }

              <div class="options-list" role="radiogroup" aria-label="Pilihan Jawaban Soal ${q.display_no}">
                ${q.options
                  .map((opt) => {
                    const isSelected = draftSelectedKey === opt.key;
                    const optSvg = opt.svg ? sanitizeSvg(opt.svg) : '';
                    return `
                      <label class="option-item ${isSelected ? 'is-selected' : ''}" data-opt-key="${opt.key}">
                        <input
                          type="radio"
                          name="cat-option"
                          value="${opt.key}"
                          ${isSelected ? 'checked' : ''}
                        />
                        <span class="option-key">${opt.key}.</span>
                        <div class="option-content">
                          <div>${escapeHtml(opt.text)}</div>
                          ${optSvg ? `<div class="option-svg-box">${optSvg}</div>` : ''}
                        </div>
                      </label>
                    `;
                  })
                  .join('')}
              </div>
            </div>

            <div class="question-card-footer">
              <div class="footer-left-actions">
                <button
                  type="button"
                  class="btn btn-success btn-lg"
                  id="btn-save-next"
                >
                  Simpan dan Lanjutkan
                </button>
                <button
                  type="button"
                  class="btn btn-outline btn-lg"
                  id="btn-skip-next"
                >
                  Lewatkan Soal ini
                </button>
                ${
                  isPractice
                    ? `<button type="button" class="btn btn-lg btn-flag" id="btn-flag" aria-pressed="${q.flagged}">${q.flagged ? 'Hapus Tanda Ragu' : 'Tandai Ragu-ragu'}</button>`
                    : ''
                }
              </div>
              <div class="footer-right-actions">
                <button
                  type="button"
                  class="btn btn-outline"
                  id="btn-prev-soal"
                  ${isFirst ? 'disabled' : ''}
                >
                  &larr; Sebelumnya
                </button>
                ${
                  isLast
                    ? `<button type="button" class="btn btn-danger" id="btn-finish-bottom">${finishLabel}</button>`
                    : ''
                }
              </div>
            </div>
          </section>

          <button type="button" class="nav-fab" id="btn-nav-open" aria-controls="nav-panel">
            Nomor Soal ${q.display_no} <span>(${counts.answered}/${counts.total})</span>
          </button>
          <div class="nav-backdrop" id="nav-backdrop"></div>
          <aside class="nav-panel" id="nav-panel" aria-label="Panel Navigasi Nomor Soal">
            <h2 class="nav-panel-title">
              <span>Navigasi Nomor Soal</span>
              <span style="font-size:11.5px; color:var(--text-muted);">${counts.answered}/${counts.total}</span>
              <button type="button" class="btn btn-outline btn-sm nav-close" id="btn-nav-close">Tutup</button>
            </h2>

            <div class="nav-legend">
              <span class="legend-dot"><span class="dot-swatch dot-answered"></span> Dijawab (${counts.answered})</span>
              <span class="legend-dot"><span class="dot-swatch dot-unanswered"></span> Belum (${counts.unanswered})</span>
              <span class="legend-dot"><span class="dot-swatch dot-current"></span> Aktif</span>
              ${isPractice ? '<span class="legend-dot"><span class="dot-swatch dot-flagged"></span> Ragu-ragu</span>' : ''}
            </div>

            ${
              groups.length > 1
                ? `
                  <div class="subtest-jump-bar">
                    ${groups
                      .map(
                        (grp) =>
                          `<button type="button" class="subtest-jump-btn" data-jump-no="${grp.items[0].question_no}">${grp.sub} ${grp.range}</button>`
                      )
                      .join('')}
                  </div>
                `
                : ''
            }

            <div class="nav-grid-scroll">
              ${groups
                .map(
                  (grp) => `
                    <div class="grid-group">
                      <div class="grid-group-label">${grp.sub} (${grp.range})</div>
                      <div class="question-grid">
                        ${grp.items
                          .map((item) => {
                            const statusCls = item.saved ? 'is-answered' : 'is-unanswered';
                            const currentCls = item.question_no === activeQuestionNo ? 'is-current' : '';
                            const flagCls = item.flagged ? 'is-flagged' : '';
                            return `
                              <button
                                type="button"
                                class="q-tile ${statusCls} ${currentCls} ${flagCls}"
                                data-tile-no="${item.question_no}"
                                title="Soal No. ${item.display_no} (${item.saved ? `Dijawab ${item.selected_key}` : 'Belum Dijawab'}${item.flagged ? ', ragu-ragu' : ''})"
                              >
                                ${item.display_no}
                              </button>
                            `;
                          })
                          .join('')}
                      </div>
                    </div>
                  `
                )
                .join('')}
            </div>
          </aside>
        </main>
      </div>
    `;

    bindEvents();
    restoreViewState(previousScroll, hadOptionFocus);
  }

  function restoreViewState(previousScroll, hadOptionFocus) {
    const scroller = container.querySelector('.nav-grid-scroll');
    const tile = container.querySelector('.q-tile.is-current');
    if (scroller) {
      scroller.scrollTop = previousScroll;
      if (tile) {
        const box = scroller.getBoundingClientRect();
        const rect = tile.getBoundingClientRect();
        if (rect.top < box.top || rect.bottom > box.bottom) {
          scroller.scrollTop += rect.top - box.top - box.height / 2;
        }
      }
    }

    if (hadOptionFocus) {
      container.querySelector('input[name="cat-option"]:checked')?.focus({ preventScroll: true });
    }

    // Saat pindah soal, tampilkan soal baru dari awal bila bagian atasnya terlewat
    if (renderedQuestionNo !== null && renderedQuestionNo !== activeQuestionNo) {
      const card = container.querySelector('#question-card');
      if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView();
    }
    renderedQuestionNo = activeQuestionNo;
  }

  function setNavOpen(open) {
    navOpen = open;
    container.querySelector('.exam-shell')?.classList.toggle('is-nav-open', open);
  }

  async function toggleFlag() {
    const q = questionMap.get(activeQuestionNo);
    if (isBusy || finishLock) return;
    isBusy = true;
    try {
      const res = await api.flagQuestion(attempt.id, { question_no: q.question_no, flagged: !q.flagged });
      q.flagged = res.flagged;
      renderFullLayout();
    } catch (err) {
      showToast(err.message || 'Gagal menandai soal.', 'error');
    } finally {
      isBusy = false;
    }
  }

  // Pintasan hanya untuk latihan; di ujian CAT BKN asli semua dilakukan dengan mouse
  async function onKeydown(e) {
    if (e.key === 'Escape' && navOpen) {
      setNavOpen(false);
      return;
    }
    if (!isPractice || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (document.querySelector('.modal-backdrop')) return;

    const key = e.key.toUpperCase();
    if (/^[A-E]$/.test(key)) {
      e.preventDefault();
      draftSelectedKey = key;
      await commitAnswer({ advance: false });
    } else if (key === 'R') {
      e.preventDefault();
      await toggleFlag();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      await jumpToQuestion(getNextQuestionNo(activeQuestionNo), false);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      await jumpToQuestion(getPrevQuestionNo(activeQuestionNo), false);
    } else if (e.key === 'Enter' && !e.target.closest?.('button, a')) {
      e.preventDefault();
      container.querySelector('#btn-save-next')?.click();
    }
  }
  document.addEventListener('keydown', onKeydown);

  function bindEvents() {
    // Font size controls
    container.querySelector('#btn-font-dec')?.addEventListener('click', async () => {
      fontScale = Math.max(0.85, Math.round((fontScale - 0.1) * 100) / 100);
      container.querySelector('.exam-shell')?.style.setProperty('--question-font-scale', String(fontScale));
      api.updateSettings({ font_scale: fontScale }).catch(() => {});
    });

    container.querySelector('#btn-font-inc')?.addEventListener('click', async () => {
      fontScale = Math.min(1.35, Math.round((fontScale + 0.1) * 100) / 100);
      container.querySelector('.exam-shell')?.style.setProperty('--question-font-scale', String(fontScale));
      api.updateSettings({ font_scale: fontScale }).catch(() => {});
    });

    container.querySelector('#btn-fullscreen')?.addEventListener('click', async () => {
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
      } catch {
        showToast('Browser menolak mode layar penuh.', 'warning');
      }
    });

    // Option clicks
    container.querySelectorAll('input[name="cat-option"]').forEach((radio) => {
      radio.addEventListener('change', async (e) => {
        const picked = e.target.value;
        draftSelectedKey = picked;

        if (!attempt.strict_bkn) {
          await commitAnswer({ advance: false });
          return;
        }
        renderFullLayout();
      });
    });

    // Simpan dan Lanjutkan
    container.querySelector('#btn-save-next')?.addEventListener('click', async () => {
      if (!draftSelectedKey) {
        showToast('Pilih salah satu opsi A–E terlebih dahulu, atau klik "Lewatkan Soal ini".', 'warning');
        return;
      }
      await commitAnswer({ advance: true });
    });

    // Lewatkan Soal ini (membuang pilihan draft yang belum disimpan!)
    container.querySelector('#btn-skip-next')?.addEventListener('click', async () => {
      const targetNo = getNextQuestionNo(activeQuestionNo);
      await jumpToQuestion(targetNo, true);
    });

    // Sebelumnya
    container.querySelector('#btn-prev-soal')?.addEventListener('click', async () => {
      const targetNo = getPrevQuestionNo(activeQuestionNo);
      await jumpToQuestion(targetNo, false);
    });

    // Grid tiles & Subtest jumps
    container.querySelectorAll('[data-tile-no]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const no = Number(btn.getAttribute('data-tile-no'));
        setNavOpen(false);
        if (no !== activeQuestionNo) {
          await jumpToQuestion(no, false);
        }
      });
    });

    container.querySelectorAll('[data-jump-no]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const no = Number(btn.getAttribute('data-jump-no'));
        setNavOpen(false);
        if (no !== activeQuestionNo) {
          await jumpToQuestion(no, false);
        }
      });
    });

    container.querySelector('#btn-flag')?.addEventListener('click', toggleFlag);
    container.querySelector('#btn-nav-open')?.addEventListener('click', () => setNavOpen(true));
    container.querySelector('#btn-nav-close')?.addEventListener('click', () => setNavOpen(false));
    container.querySelector('#nav-backdrop')?.addEventListener('click', () => setNavOpen(false));

    // Selesai Ujian buttons
    container.querySelector('#btn-finish-exam')?.addEventListener('click', handleManualFinish);
    container.querySelector('#btn-finish-bottom')?.addEventListener('click', handleManualFinish);
  }

  async function commitAnswer({ advance }) {
    if (isBusy || finishLock) return;
    isBusy = true;

    const q = questionMap.get(activeQuestionNo);
    const isLastQuestion = activeQuestionNo === questions[questions.length - 1].question_no;
    const nextNo = advance ? getNextQuestionNo(activeQuestionNo) : activeQuestionNo;
    const deltaSec = flushElapsedSec();

    try {
      const res = await api.saveAnswer(attempt.id, {
        question_no: activeQuestionNo,
        selected_key: draftSelectedKey,
        next_question_no: nextNo,
        delta_sec: deltaSec,
      });
      if (res.server_now) serverOffsetMs = res.server_now - Date.now();

      q.selected_key = res.selected_key;
      q.saved = true;
      q.saved_at = res.saved_at;

      if (advance && isLastQuestion) {
        showToast(`Jawaban soal terakhir tersimpan. Periksa kotak merah atau klik "${finishLabel}".`, 'success');
      }

      activeQuestionNo = res.current_question_no;
      draftSelectedKey = questionMap.get(activeQuestionNo)?.selected_key || null;
      renderFullLayout();
    } catch (err) {
      if (err.code === 'ATTEMPT_CLOSED') {
        await handleClosedRedirect(err.data?.reason);
        return;
      }
      showToast(err.message || 'Gagal menyimpan jawaban.', 'error');
    } finally {
      isBusy = false;
    }
  }

  async function jumpToQuestion(targetNo, isSkipButton) {
    if (isBusy || finishLock) return;
    if (targetNo === activeQuestionNo) {
      if (isSkipButton) {
        showToast('Ini adalah nomor soal terakhir. Gunakan panel navigasi untuk meninjau nomor lain.', 'info');
      }
      return;
    }

    isBusy = true;
    const deltaSec = flushElapsedSec();
    try {
      const res = await api.navigateAttempt(attempt.id, {
        from_question_no: activeQuestionNo,
        to_question_no: targetNo,
        delta_sec: deltaSec,
      });
      if (res.server_now) serverOffsetMs = res.server_now - Date.now();

      activeQuestionNo = res.current_question_no;
      draftSelectedKey = questionMap.get(activeQuestionNo)?.selected_key || null;
      renderFullLayout();
    } catch (err) {
      if (err.code === 'ATTEMPT_CLOSED') {
        await handleClosedRedirect(err.data?.reason);
        return;
      }
      showToast(err.message || 'Gagal berpindah soal.', 'error');
    } finally {
      isBusy = false;
    }
  }

  async function handleManualFinish() {
    if (finishLock) return;
    const counts = getCounts();
    const warningHtml =
      counts.unanswered > 0
        ? `<div style="background:var(--red-soft); border:1px solid var(--red-line); border-radius:6px; padding:10px 12px; color:var(--red-ink); font-size:13px;">
            Masih ada <strong>${counts.unanswered} soal berwarna MERAH (belum dijawab)</strong> dari ${counts.total} soal. Soal yang belum disimpan bernilai 0.
           </div>`
        : `<div style="background:var(--green-soft); border:1px solid var(--green-line); border-radius:6px; padding:10px 12px; color:var(--green-ink); font-size:13px;">
            Seluruh <strong>${counts.total} soal</strong> sudah tersimpan (hijau). Siap mengakhiri ujian dan melihat hasil nilai.
           </div>`;

    const confirmed = await showConfirmModal({
      title: `Konfirmasi ${finishLabel}`,
      message: 'Setelah diakhiri, jawaban tidak dapat diubah lagi dan nilai langsung dihitung.',
      detailsHtml: warningHtml,
      confirmLabel: `Ya, ${finishLabel} Sekarang`,
      cancelLabel: 'Kembali Mengerjakan',
      danger: counts.unanswered > 0,
    });

    if (!confirmed) return;
    await finalizeSession('completed');
  }

  async function finalizeSession(reason) {
    if (finishLock || disposed) return;
    finishLock = true;
    const deltaSec = flushElapsedSec();

    try {
      await api.finishAttempt(attempt.id, {
        reason,
        active_question_no: activeQuestionNo,
        delta_sec: deltaSec,
      });
      window.removeEventListener('beforeunload', beforeUnloadHandler);
      if (timerInterval) clearInterval(timerInterval);
      navigate(`#/result/${attempt.id}`);
    } catch (err) {
      finishLock = false;
      showToast(err.message || 'Gagal menyelesaikan ujian.', 'error');
    }
  }

  async function handleClosedRedirect(reason) {
    window.removeEventListener('beforeunload', beforeUnloadHandler);
    if (timerInterval) clearInterval(timerInterval);
    showToast(
      reason === 'timeout'
        ? 'Waktu ujian habis. Sesi otomatis diselesaikan.'
        : 'Sesi ujian telah berakhir.',
      'warning'
    );
    navigate(`#/result/${attempt.id}`);
  }

  function tickCountdown() {
    if (isPractice || disposed || finishLock) return;
    const remain = getRemainingSec();
    const clockEl = container.querySelector('#exam-clock');
    const timerBox = container.querySelector('#metric-timer-box');

    if (clockEl) clockEl.textContent = formatClock(remain);
    if (timerBox) {
      timerBox.classList.toggle('timer-critical', remain <= 300);
      timerBox.classList.toggle('timer-warning', remain > 300 && remain <= 600);
    }

    if (remain <= 0) {
      showToast('Waktu 00:00:00 tercapai. Mengirim jawaban otomatis...', 'warning');
      finalizeSession('timeout');
    }
  }

  renderFullLayout();
  timerInterval = setInterval(tickCountdown, 250);

  return () => {
    disposed = true;
    if (timerInterval) clearInterval(timerInterval);
    document.removeEventListener('keydown', onKeydown);
    window.removeEventListener('beforeunload', beforeUnloadHandler);
  };
}
