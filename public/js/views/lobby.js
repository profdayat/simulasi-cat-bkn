import { api } from '../api.js';
import {
  escapeHtml,
  formatClock,
  renderTopbarShell,
  showConfirmModal,
  showCustomModal,
  showToast,
} from '../utils.js';
import { openPracticeModal } from './practice-modal.js';

export async function renderLobby(container, { navigate }) {
  let cleanups = [];

  const registerCleanup = (fn) => cleanups.push(fn);
  const runCleanups = () => {
    for (const fn of cleanups) fn();
    cleanups = [];
  };

  async function loadAndRender() {
    runCleanups();
    const bootstrap = await api.getBootstrap();
    renderContent(bootstrap);
  }

  function renderContent(bootstrap) {
    const staticMode = api.isStaticMode();
    const { rules, settings, banks, active_attempt: activeAttempt, server_now: serverNow } = bootstrap;
    const serverOffset = serverNow - Date.now();
    const selectedTrack = rules.tracks[settings.default_track] || rules.tracks.umum;
    const allPackages = banks.flatMap((b) =>
      b.packages.map((p) => ({ ...p, bank_name: b.name, bank_slug: b.slug }))
    );

    const visiblePackages = settings.show_sandbox
      ? allPackages
      : allPackages.filter((p) => !p.is_sandbox);

    const activeBannerHtml = activeAttempt
      ? `
        <div class="active-session-banner">
          <div>
            <h3>Sesi Ujian Aktif Sedang Berjalan — ${escapeHtml(activeAttempt.package_title)}</h3>
            <p>
              Mode: <strong>${escapeHtml(activeAttempt.is_practice ? `Latihan ${activeAttempt.focus_label}` : rules.modes[activeAttempt.mode]?.label || activeAttempt.mode)}</strong>
              &bull; Terjawab: <strong>${activeAttempt.answered_count}/${activeAttempt.question_count}</strong>
              &bull; Sisa Waktu: <strong id="active-resume-clock">${activeAttempt.is_practice ? 'Tanpa batas' : '--:--:--'}</strong>
            </p>
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="btn-resume-active">Lanjutkan Ujian</button>
            <button type="button" class="btn btn-ghost-danger" id="btn-cancel-active">Batalkan Sesi</button>
          </div>
        </div>
      `
      : '';

    const packagesHtml = visiblePackages
      .map((pkg) => {
        const isReadyFull = pkg.ready_full;
        const statusBadge = pkg.is_sandbox
          ? `<span class="badge badge-blue">Sandbox Uji Cangkang (${pkg.question_count}/110 Slot)</span>`
          : isReadyFull
            ? `<span class="badge badge-green">Siap Dikerjakan (${pkg.question_count}/110 Soal)</span>`
            : pkg.question_count === 0
              ? `<span class="badge badge-gray">0/110 Soal &mdash; Kosong</span>`
              : `<span class="badge badge-amber">Sebagian (${pkg.question_count}/110 Soal)</span>`;

        const disableStart = Boolean(activeAttempt);

        return `
          <article class="pkg-card ${pkg.is_sandbox ? 'is-sandbox' : ''} ${pkg.question_count === 0 ? 'is-empty' : ''}">
            <div>
              <div class="pkg-head">
                <h3 class="pkg-title">${escapeHtml(pkg.title)}</h3>
                ${statusBadge}
              </div>
              <p class="pkg-desc">${escapeHtml(pkg.description)}</p>
            </div>

            <div class="pkg-composition">
              <div class="comp-box">
                <div class="comp-label">TWK</div>
                <div class="comp-val">${pkg.counts.TWK} / 30</div>
              </div>
              <div class="comp-box">
                <div class="comp-label">TIU</div>
                <div class="comp-val">${pkg.counts.TIU} / 35</div>
              </div>
              <div class="comp-box">
                <div class="comp-label">TKP</div>
                <div class="comp-val">${pkg.counts.TKP} / 45</div>
              </div>
            </div>

            <div class="pkg-meta">
              <span>Riwayat selesai: <strong>${pkg.attempt_count}x</strong></span>
              <span>Skor terbaik: <strong>${pkg.best_score !== null ? `${pkg.best_score} / 550` : '-'}</strong></span>
            </div>

            <div class="pkg-actions">
              ${
                isReadyFull
                  ? `
                    <button
                      type="button"
                      class="btn btn-primary"
                      data-start-pkg="${pkg.id}"
                      data-mode="full"
                      ${disableStart ? 'disabled title="Selesaikan atau batalkan sesi aktif terlebih dahulu"' : ''}
                    >
                      Mulai Try Out SKD (110 Soal &bull; <span class="js-duration-hint">${selectedTrack.code === 'disabilitas' ? '100 / 130' : '100'}</span> Menit)
                    </button>
                  `
                  : `
                    <button type="button" class="btn btn-outline" disabled>
                      Belum Bisa Dimulai &mdash; Bank Soal Masih Kosong
                    </button>
                  `
              }

              ${
                pkg.question_count > 0
                  ? `<button type="button" class="btn btn-blue" data-practice-pkg="${pkg.id}" ${disableStart ? 'disabled title="Selesaikan atau batalkan sesi aktif terlebih dahulu"' : ''}>Mode Latihan (Tanpa Timer)</button>`
                  : ''
              }

              <div class="pkg-subactions">
                ${
                  pkg.ready_twk
                    ? `<button type="button" class="btn btn-outline btn-sm" data-start-pkg="${pkg.id}" data-mode="twk" ${disableStart ? 'disabled' : ''}>Drill TWK (30)</button>`
                    : ''
                }
                ${
                  pkg.ready_tiu
                    ? `<button type="button" class="btn btn-outline btn-sm" data-start-pkg="${pkg.id}" data-mode="tiu" ${disableStart ? 'disabled' : ''}>Drill TIU (35)</button>`
                    : ''
                }
                ${
                  pkg.ready_tkp
                    ? `<button type="button" class="btn btn-outline btn-sm" data-start-pkg="${pkg.id}" data-mode="tkp" ${disableStart ? 'disabled' : ''}>Drill TKP (45)</button>`
                    : ''
                }

                ${
                  !pkg.is_sandbox
                    ? `<button type="button" class="btn btn-outline btn-sm" data-import-pkg="${pkg.id}" data-pkg-title="${escapeHtml(pkg.title)}">Import JSON</button>`
                    : ''
                }
                ${
                  pkg.is_sandbox && pkg.question_count === 0
                    ? `<button type="button" class="btn btn-blue btn-sm" id="btn-restore-sandbox">Pulihkan 110 Slot Sandbox</button>`
                    : ''
                }
                ${
                  pkg.question_count > 0
                    ? `<button type="button" class="btn btn-ghost-danger btn-sm" data-clear-pkg="${pkg.id}" data-pkg-title="${escapeHtml(pkg.title)}" ${disableStart ? 'disabled' : ''}>Kosongkan</button>`
                    : ''
                }
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    container.innerHTML = `
      ${renderTopbarShell({
        activeTab: 'lobby',
        subtitle: staticMode
          ? 'Mode Online • Penyimpanan Browser (IndexedDB) • KepmenPANRB 674/2026'
          : 'Cangkang CAT BKN Lokal • Tanpa Login • SQLite',
      })}
      <main class="page-container">
        ${activeBannerHtml}

        <div class="lobby-grid">
          <section class="card">
            <div class="card-header">
              <h2 class="card-title">Identitas &amp; Aturan Ujian (Tanpa Login)</h2>
            </div>
            <div class="card-body">
              <div class="form-group">
                <label class="form-label" for="inp-name">Nama Peserta</label>
                <input class="form-control" id="inp-name" type="text" maxlength="80" value="${escapeHtml(settings.participant_name)}" />
              </div>

              <div class="form-group">
                <label class="form-label" for="inp-number">Nomor Peserta Simulasi</label>
                <input class="form-control" id="inp-number" type="text" maxlength="40" value="${escapeHtml(settings.participant_number)}" />
              </div>

              <div class="form-group">
                <label class="form-label" for="sel-track">Jalur Passing Grade (KepmenPANRB 674/2026)</label>
                <select class="form-control" id="sel-track">
                  ${Object.values(rules.tracks)
                    .map(
                      (t) =>
                        `<option value="${t.code}" ${t.code === settings.default_track ? 'selected' : ''}>${escapeHtml(t.label)}</option>`
                    )
                    .join('')}
                </select>
                <div class="track-summary-box" id="track-summary-box">
                  <strong>Ambang Batas:</strong> ${escapeHtml(selectedTrack.description)}
                </div>
                ${
                  rules.specialNote
                    ? `<div style="font-size:11.5px; color:var(--text-muted); margin-top:6px;">${escapeHtml(rules.specialNote)}</div>`
                    : ''
                }
              </div>

              <div class="form-group" id="wrap-extended-time" style="display:${settings.default_track === 'disabilitas' ? 'block' : 'none'};">
                <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12.5px;">
                  <input type="checkbox" id="chk-extended-time" />
                  <span>Gunakan batas waktu khusus Disabilitas Netra (<strong>130 menit</strong>)</span>
                </label>
              </div>

              <div class="switch-row">
                <div>
                  <div class="switch-row-title">Strict Mode CAT BKN</div>
                  <div class="switch-row-desc">
                    Klik opsi A–E saja belum menyimpan jawaban sebelum tombol <strong>Simpan dan Lanjutkan</strong> ditekan (kotak tetap merah).
                  </div>
                </div>
                <input type="checkbox" id="chk-strict-bkn" ${settings.strict_bkn ? 'checked' : ''} style="width:18px; height:18px; accent-color:var(--bkn-blue); cursor:pointer;" />
              </div>

              <div class="switch-row">
                <div>
                  <div class="switch-row-title">Acak Urutan Soal</div>
                  <div class="switch-row-desc">
                    Soal diacak di dalam TWK, TIU, dan TKP setiap kali ujian dimulai. Pilihan A–E tidak diacak.
                  </div>
                </div>
                <input type="checkbox" id="chk-shuffle" aria-label="Acak Urutan Soal" ${settings.shuffle_questions ? 'checked' : ''} style="width:18px; height:18px; accent-color:var(--bkn-blue); cursor:pointer;" />
              </div>

              <div class="switch-row">
                <div>
                  <div class="switch-row-title">Tampilkan Sandbox Uji Cangkang</div>
                  <div class="switch-row-desc">
                    Menampilkan paket placeholder non-asli (110 slot) untuk mengetes timer, grid, Result, dan Riwayat.
                  </div>
                </div>
                <input type="checkbox" id="chk-show-sandbox" ${settings.show_sandbox ? 'checked' : ''} style="width:18px; height:18px; accent-color:var(--bkn-blue); cursor:pointer;" />
              </div>

              <div style="margin-top:12px;">
                <button type="button" class="btn btn-primary" id="btn-save-settings" style="width:100%;">Simpan Pengaturan Peserta</button>
              </div>
            </div>
          </section>

          <section class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Pilih Bank Soal &amp; Paket SKD</h2>
                <span style="font-size:12px; color:var(--text-muted);">
                  Kisi-kisi resmi KepmenPANRB No. 674/2026 (30 TWK, 35 TIU, 45 TKP) &mdash; Gunakan Import JSON untuk menambah atau memperbarui paket.
                </span>
              </div>
              <button type="button" class="btn btn-outline btn-sm" id="btn-add-package">+ Tambah Paket</button>
            </div>
            <div class="card-body">
              <div class="packages-list">
                ${packagesHtml || '<p style="margin:0;color:var(--text-muted);">Tidak ada paket yang ditampilkan. Aktifkan kembali Sandbox atau buat paket baru.</p>'}
              </div>
            </div>
          </section>
        </div>
      </main>
    `;

    // Countdown timer pada banner sesi aktif
    if (activeAttempt) {
      const clockEl = container.querySelector('#active-resume-clock');
      let autoReloaded = false;
      const tickActive = () => {
        const remain = Math.max(0, Math.ceil((activeAttempt.deadline_at - (Date.now() + serverOffset)) / 1000));
        if (activeAttempt.is_practice) return;
        if (clockEl) clockEl.textContent = formatClock(remain);
        if (remain <= 0 && !autoReloaded) {
          autoReloaded = true;
          clearInterval(timerId);
          loadAndRender();
        }
      };
      tickActive();
      const timerId = setInterval(tickActive, 500);
      registerCleanup(() => clearInterval(timerId));

      container.querySelector('#btn-resume-active')?.addEventListener('click', () => {
        navigate(`#/exam/${activeAttempt.id}`);
      });

      container.querySelector('#btn-cancel-active')?.addEventListener('click', async () => {
        const ok = await showConfirmModal({
          title: 'Batalkan Sesi Ujian Aktif?',
          message: `Sesi "${activeAttempt.package_title}" akan ditutup dengan status dibatalkan dan tidak dihitung ke statistik riwayat nilai.`,
          confirmLabel: 'Ya, Batalkan Sesi',
          danger: true,
        });
        if (!ok) return;
        await api.finishAttempt(activeAttempt.id, { reason: 'abandoned' });
        showToast('Sesi aktif berhasil dibatalkan.', 'info');
        await loadAndRender();
      });
    }

    // Track selector preview
    const selTrack = container.querySelector('#sel-track');
    const summaryBox = container.querySelector('#track-summary-box');
    const wrapExtended = container.querySelector('#wrap-extended-time');

    selTrack?.addEventListener('change', async () => {
      const code = selTrack.value;
      const cfg = rules.tracks[code];
      if (summaryBox && cfg) {
        summaryBox.innerHTML = `<strong>Ambang Batas:</strong> ${escapeHtml(cfg.description)}`;
      }
      if (wrapExtended) {
        wrapExtended.style.display = code === 'disabilitas' ? 'block' : 'none';
      }
      await api.updateSettings({ default_track: code });
      showToast(`Jalur Passing Grade diatur ke ${cfg.shortLabel}.`, 'success');
    });

    container.querySelector('#chk-strict-bkn')?.addEventListener('change', async (e) => {
      await api.updateSettings({ strict_bkn: e.target.checked });
      showToast(
        e.target.checked ? 'Strict Mode CAT BKN diaktifkan.' : 'Auto-simpan opsi diaktifkan.',
        'info'
      );
    });

    container.querySelector('#chk-shuffle')?.addEventListener('change', async (e) => {
      await api.updateSettings({ shuffle_questions: e.target.checked });
      showToast(e.target.checked ? 'Urutan soal akan diacak.' : 'Urutan soal mengikuti paket.', 'info');
    });

    container.querySelectorAll('[data-practice-pkg]').forEach((btn) => {
      btn.addEventListener('click', () =>
        openPracticeModal({ navigate, packageId: btn.getAttribute('data-practice-pkg') })
      );
    });

    container.querySelector('#chk-show-sandbox')?.addEventListener('change', async (e) => {
      await api.updateSettings({ show_sandbox: e.target.checked });
      await loadAndRender();
    });

    container.querySelector('#btn-save-settings')?.addEventListener('click', async () => {
      const name = container.querySelector('#inp-name')?.value || '';
      const num = container.querySelector('#inp-number')?.value || '';
      await api.updateSettings({
        participant_name: name,
        participant_number: num,
      });
      showToast(
        staticMode ? 'Profil peserta tersimpan di browser.' : 'Profil peserta lokal tersimpan di SQLite.',
        'success'
      );
    });

    // Start exam buttons
    container.querySelectorAll('[data-start-pkg]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const packageId = Number(btn.getAttribute('data-start-pkg'));
        const mode = btn.getAttribute('data-mode') || 'full';
        const track = selTrack?.value || settings.default_track;
        const strictBkn = container.querySelector('#chk-strict-bkn')?.checked ?? settings.strict_bkn;
        const extendedTime =
          track === 'disabilitas' && Boolean(container.querySelector('#chk-extended-time')?.checked);

        try {
          btn.disabled = true;
          const res = await api.startAttempt({
            package_id: packageId,
            mode,
            track,
            strict_bkn: strictBkn,
            extended_time: extendedTime,
            shuffle: container.querySelector('#chk-shuffle')?.checked ?? settings.shuffle_questions,
          });
          navigate(`#/exam/${res.attempt.id}`);
        } catch (err) {
          btn.disabled = false;
          showToast(err.message || 'Gagal memulai sesi ujian.', 'error');
          if (err.code === 'ACTIVE_ATTEMPT_EXISTS') {
            await loadAndRender();
          }
        }
      });
    });

    // Restore sandbox
    container.querySelector('#btn-restore-sandbox')?.addEventListener('click', async () => {
      await api.restoreSandbox();
      showToast('110 slot Sandbox Uji Cangkang berhasil dipulihkan.', 'success');
      await loadAndRender();
    });

    // Clear package questions
    container.querySelectorAll('[data-clear-pkg]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pkgId = Number(btn.getAttribute('data-clear-pkg'));
        const title = btn.getAttribute('data-pkg-title');
        const ok = await showConfirmModal({
          title: `Kosongkan ${title}?`,
          message: `Semua butir soal di "${title}" akan dihapus (menjadi 0/110 soal).`,
          confirmLabel: 'Kosongkan Soal',
          danger: true,
        });
        if (!ok) return;
        await api.clearPackageQuestions(pkgId);
        showToast(`Soal di ${title} berhasil dikosongkan.`, 'info');
        await loadAndRender();
      });
    });

    // Add package modal
    container.querySelector('#btn-add-package')?.addEventListener('click', () => {
      const { modalEl, close } = showCustomModal({
        title: 'Tambah Paket Soal Baru',
        maxWidth: '460px',
        bodyHtml: `
          <form id="form-add-pkg">
            <div class="form-group">
              <label class="form-label" for="new-pkg-title">Nama Paket</label>
              <input class="form-control" id="new-pkg-title" required placeholder="Misal: Paket 4" />
            </div>
            <div class="form-group">
              <label class="form-label" for="new-pkg-code">Kode Unik (opsional)</label>
              <input class="form-control" id="new-pkg-code" placeholder="Misal: paket-4" />
            </div>
            <div class="form-group">
              <label class="form-label" for="new-pkg-desc">Deskripsi Singkat</label>
              <input class="form-control" id="new-pkg-desc" placeholder="Catatan paket SKD" />
            </div>
            <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:16px;">
              <button type="button" class="btn btn-outline" id="btn-cancel-pkg">Batal</button>
              <button type="submit" class="btn btn-primary">Simpan Paket</button>
            </div>
          </form>
        `,
      });

      modalEl.querySelector('#btn-cancel-pkg').addEventListener('click', close);
      modalEl.querySelector('#form-add-pkg').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await api.createPackage({
            title: modalEl.querySelector('#new-pkg-title').value,
            code: modalEl.querySelector('#new-pkg-code').value,
            description: modalEl.querySelector('#new-pkg-desc').value,
          });
          close();
          showToast('Paket baru berhasil dibuat.', 'success');
          await loadAndRender();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    // Import JSON modal
    container.querySelectorAll('[data-import-pkg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pkgId = Number(btn.getAttribute('data-import-pkg'));
        const pkgTitle = btn.getAttribute('data-pkg-title');

        const { modalEl, close } = showCustomModal({
          title: `Import Paket Soal JSON — ${pkgTitle}`,
          maxWidth: '680px',
          bodyHtml: `
            <p style="margin-top:0; font-size:12.5px; color:var(--text-secondary);">
              Pilih file <code>.json</code> atau tempel isi array/object <code>{ "questions": [...] }</code> yang berisi
              tepat <strong>110 soal</strong> (No. 1–30 TWK, 31–65 TIU, 66–110 TKP).
            </p>
            <div class="form-group">
              <label class="form-label" for="import-file-input">Unggah File JSON</label>
              <input type="file" id="import-file-input" accept=".json,application/json" class="form-control" />
            </div>
            <div class="form-group">
              <label class="form-label" for="import-json-text">Atau Tempel JSON di Sini</label>
              <textarea id="import-json-text" class="code-textarea" placeholder='{"questions": [...]}'></textarea>
            </div>
            <div id="import-error-box"></div>
            <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
              <button type="button" class="btn btn-outline" id="btn-import-cancel">Batal</button>
              <button type="button" class="btn btn-primary" id="btn-import-submit">${staticMode ? 'Validasi &amp; Import ke Browser' : 'Validasi &amp; Import ke SQLite'}</button>
            </div>
          `,
        });

        const fileInput = modalEl.querySelector('#import-file-input');
        const textArea = modalEl.querySelector('#import-json-text');
        const errBox = modalEl.querySelector('#import-error-box');

        fileInput.addEventListener('change', async () => {
          const file = fileInput.files?.[0];
          if (!file) return;
          textArea.value = await file.text();
        });

        modalEl.querySelector('#btn-import-cancel').addEventListener('click', close);
        modalEl.querySelector('#btn-import-submit').addEventListener('click', async () => {
          errBox.innerHTML = '';
          const raw = textArea.value.trim();
          if (!raw) {
            errBox.innerHTML = '<p style="color:var(--red-text);font-size:12.5px;">JSON belum diisi.</p>';
            return;
          }
          let parsed;
          try {
            parsed = JSON.parse(raw);
          } catch (parseErr) {
            errBox.innerHTML = `<p style="color:var(--red-text);font-size:12.5px;">Format JSON tidak valid: ${escapeHtml(parseErr.message)}</p>`;
            return;
          }

          try {
            const payload = Array.isArray(parsed) ? { questions: parsed } : parsed;
            const res = await api.importPackage(pkgId, payload);
            close();
            showToast(`Berhasil mengimpor ${res.imported_count} soal ke ${pkgTitle}.`, 'success');
            await loadAndRender();
          } catch (err) {
            const items = (err.errors || [])
              .slice(0, 15)
              .map((msg) => `<li>${escapeHtml(msg)}</li>`)
              .join('');
            errBox.innerHTML = `
              <div style="background:var(--red-soft); border:1px solid var(--red-line); border-radius:6px; padding:10px 12px;">
                <strong style="color:var(--red-text); font-size:12.5px;">${escapeHtml(err.message)}</strong>
                ${items ? `<ul class="error-list">${items}</ul>` : ''}
              </div>
            `;
          }
        });
      });
    });
  }

  await loadAndRender();

  return () => {
    runCleanups();
  };
}
