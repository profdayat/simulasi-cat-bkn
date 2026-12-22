import { api } from '../api.js';
import { escapeHtml, showCustomModal, showToast } from '../utils.js';

/**
 * Dialog mode latihan. Semua parameter opsional dan hanya menentukan pilihan awal.
 * focus: 'all' | 'TWK' | 'TIU' | 'TKP' | 'wrong' | 'subtopic'
 */
export async function openPracticeModal({ navigate, packageId, focus = 'all', subtest, subtopic }) {
  let options;
  try {
    options = await api.getPracticeOptions();
  } catch (err) {
    showToast(err.message || 'Gagal memuat pilihan latihan.', 'error');
    return;
  }

  const { packages, settings } = options;
  if (packages.length === 0) {
    showToast('Belum ada paket yang berisi soal.', 'warning');
    return;
  }

  const hasSubtopic = (p) => p.subtopics.some((s) => s.subtest === subtest && s.subtopic === subtopic);
  const initial =
    packages.find((p) => p.id === Number(packageId)) ||
    (focus === 'subtopic' && packages.find(hasSubtopic)) ||
    (focus === 'wrong' && packages.find((p) => p.wrong_count > 0)) ||
    packages[0];

  const { modalEl, close } = showCustomModal({
    title: 'Mode Latihan',
    maxWidth: '480px',
    bodyHtml: `
      <p style="margin-top:0; font-size:12.5px; color:var(--text-secondary);">
        Tanpa batas waktu, jawaban langsung tersimpan, dan soal bisa ditandai ragu-ragu.
        Hasilnya tidak masuk ke statistik kelulusan passing grade.
      </p>
      <div class="form-group">
        <label class="form-label" for="practice-pkg">Paket</label>
        <select class="form-control" id="practice-pkg">
          ${packages
            .map((p) => `<option value="${p.id}" ${p.id === initial.id ? 'selected' : ''}>${escapeHtml(p.title)}</option>`)
            .join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label" for="practice-focus">Fokus Latihan</label>
        <select class="form-control" id="practice-focus"></select>
      </div>
      <label style="display:flex; align-items:center; gap:8px; font-size:13px; cursor:pointer;">
        <input type="checkbox" id="practice-shuffle" ${settings.shuffle_questions ? 'checked' : ''} />
        <span>Acak urutan soal</span>
      </label>
      <p class="shortcut-hint">
        Pintasan: <kbd>A</kbd>–<kbd>E</kbd> pilih jawaban, <kbd>←</kbd> <kbd>→</kbd> pindah soal,
        <kbd>R</kbd> ragu-ragu, <kbd>Enter</kbd> simpan dan lanjut.
      </p>
      <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:16px;">
        <button type="button" class="btn btn-outline" id="practice-cancel">Batal</button>
        <button type="button" class="btn btn-primary" id="practice-start"></button>
      </div>
    `,
  });

  const pkgSelect = modalEl.querySelector('#practice-pkg');
  const focusSelect = modalEl.querySelector('#practice-focus');
  const startBtn = modalEl.querySelector('#practice-start');
  let choices = [];
  let wanted = { focus, subtest, subtopic };

  function refreshStart() {
    const count = choices[Number(focusSelect.value)]?.count || 0;
    startBtn.disabled = count === 0;
    startBtn.textContent = count > 0 ? `Mulai Latihan (${count} Soal)` : 'Tidak Ada Soal';
  }

  function refreshFocus() {
    const pkg = packages.find((p) => p.id === Number(pkgSelect.value));
    const general = [
      { focus: 'all', label: 'Semua subtes', count: pkg.counts.total },
      { focus: 'wrong', label: 'Soal yang pernah salah', count: pkg.wrong_count },
      ...['TWK', 'TIU', 'TKP'].map((s) => ({ focus: s, label: s, count: pkg.counts[s] })),
    ];
    const topics = pkg.subtopics.map((s) => ({
      focus: 'subtopic',
      subtest: s.subtest,
      subtopic: s.subtopic,
      label: `${s.subtest}: ${s.subtopic}`,
      count: s.count,
    }));
    choices = [...general, ...topics];

    const matched = choices.findIndex(
      (c) =>
        c.focus === wanted.focus &&
        (c.focus !== 'subtopic' || (c.subtest === wanted.subtest && c.subtopic === wanted.subtopic))
    );
    const selected = Math.max(0, matched);
    const toOption = (c, idx) =>
      `<option value="${idx}" ${idx === selected ? 'selected' : ''}>${escapeHtml(c.label)} (${c.count})</option>`;
    focusSelect.innerHTML = `
      <optgroup label="Umum">${general.map(toOption).join('')}</optgroup>
      <optgroup label="Per subtopik">${topics.map((c, i) => toOption(c, i + general.length)).join('')}</optgroup>
    `;
    refreshStart();
  }

  pkgSelect.addEventListener('change', refreshFocus);
  focusSelect.addEventListener('change', () => {
    wanted = choices[Number(focusSelect.value)];
    refreshStart();
  });
  modalEl.querySelector('#practice-cancel').addEventListener('click', close);

  startBtn.addEventListener('click', async () => {
    const choice = choices[Number(focusSelect.value)];
    startBtn.disabled = true;
    try {
      const res = await api.startAttempt({
        package_id: Number(pkgSelect.value),
        practice: { focus: choice.focus, subtest: choice.subtest, subtopic: choice.subtopic },
        shuffle: modalEl.querySelector('#practice-shuffle').checked,
      });
      close();
      navigate(`#/exam/${res.attempt.id}`);
    } catch (err) {
      startBtn.disabled = false;
      showToast(err.message || 'Gagal memulai latihan.', 'error');
    }
  });

  refreshFocus();
}
