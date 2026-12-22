import { ApiError } from './api-error.js';
import {
  PRACTICE_DURATION_SECONDS,
  SKD_RULES,
  displayNumbers,
  evaluateAttempt,
  getModeQuestionRange,
  orderQuestions,
  resolveDurationSeconds,
  selectPracticeQuestions,
  summarizeSubtopics,
  validatePackagePayload,
} from './shared/rules.js';
import { buildSandboxQuestions } from './shared/sandbox.js';

const DEFAULT_DB_NAME = 'cat_tryout_browser_v1';
const DEFAULT_SETTINGS = {
  participant_name: 'Peserta Simulasi',
  participant_number: '26-0001-0110',
  default_track: 'umum',
  strict_bkn: true,
  shuffle_questions: true,
  show_sandbox: true,
  font_scale: 1.0,
};

function deepClone(value) {
  return value === undefined ? undefined : structuredClone(value);
}

export function createMemoryStore() {
  let state = null;
  const questionMap = new Map();

  return {
    async getState() {
      return deepClone(state);
    },
    async setState(nextState) {
      state = deepClone(nextState);
    },
    async getPackageQuestions(packageId) {
      return deepClone(questionMap.get(Number(packageId)) || []);
    },
    async setPackageQuestions(packageId, questions) {
      questionMap.set(Number(packageId), deepClone(questions || []));
    },
    async deletePackageQuestions(packageId) {
      questionMap.delete(Number(packageId));
    },
  };
}

export function createIndexedDbStore(dbName = DEFAULT_DB_NAME) {
  let dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(dbName, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('kv')) {
          db.createObjectStore('kv');
        }
        if (!db.objectStoreNames.contains('package_questions')) {
          db.createObjectStore('package_questions');
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error || new Error('Gagal membuka IndexedDB.'));
      };
    });
    return dbPromise;
  }

  async function runTx(storeName, mode, operation) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      let reqResult;
      const req = operation(store);
      if (req) {
        req.onsuccess = () => {
          reqResult = req.result;
        };
        req.onerror = () => reject(req.error || new Error(`Operasi IndexedDB gagal (${storeName}).`));
      }
      tx.oncomplete = () => resolve(reqResult);
      tx.onerror = () => reject(tx.error || new Error(`Transaksi IndexedDB gagal (${storeName}).`));
      tx.onabort = () => reject(tx.error || new Error(`Transaksi IndexedDB dibatalkan (${storeName}).`));
    });
  }

  return {
    async getState() {
      const res = await runTx('kv', 'readonly', (store) => store.get('state'));
      return res || null;
    },
    async setState(nextState) {
      await runTx('kv', 'readwrite', (store) => store.put(nextState, 'state'));
    },
    async getPackageQuestions(packageId) {
      const res = await runTx('package_questions', 'readonly', (store) => store.get(Number(packageId)));
      return Array.isArray(res) ? res : [];
    },
    async setPackageQuestions(packageId, questions) {
      await runTx('package_questions', 'readwrite', (store) =>
        store.put(Array.isArray(questions) ? questions : [], Number(packageId))
      );
    },
    async deletePackageQuestions(packageId) {
      await runTx('package_questions', 'readwrite', (store) => store.delete(Number(packageId)));
    },
  };
}

async function defaultFetchJson(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} saat memuat ${url}`);
  }
  return res.json();
}

function comparePosition(a, b) {
  return Number(a.position ?? a.question_no) - Number(b.position ?? b.question_no);
}

function clampDeltaSec(deltaSec, attempt) {
  const durationSeconds = attempt.is_practice ? 0 : attempt.duration_seconds;
  const parsed = Number(deltaSec);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.min(Math.round(parsed), Math.max(Number(durationSeconds) || 0, 7800));
}

function normalizeSettingsPatch(current, patch = {}) {
  const next = { ...DEFAULT_SETTINGS, ...current };
  if (patch.participant_name !== undefined) {
    next.participant_name = String(patch.participant_name).trim().slice(0, 80) || 'Peserta Simulasi';
  }
  if (patch.participant_number !== undefined) {
    next.participant_number = String(patch.participant_number).trim().slice(0, 40) || '26-0001-0110';
  }
  if (patch.default_track !== undefined) {
    if (!SKD_RULES.tracks[patch.default_track]) {
      throw new ApiError(`Jalur Passing Grade tidak valid: ${patch.default_track}`, 400);
    }
    next.default_track = patch.default_track;
  }
  if (patch.strict_bkn !== undefined) {
    next.strict_bkn = Boolean(patch.strict_bkn);
  }
  if (patch.shuffle_questions !== undefined) {
    next.shuffle_questions = Boolean(patch.shuffle_questions);
  }
  if (patch.show_sandbox !== undefined) {
    next.show_sandbox = Boolean(patch.show_sandbox);
  }
  if (patch.font_scale !== undefined) {
    const parsed = Number(patch.font_scale);
    if (!Number.isFinite(parsed) || parsed < 0.85 || parsed > 1.35) {
      throw new ApiError('Ukuran font harus di antara 0.85 sampai 1.35.', 400);
    }
    next.font_scale = Number(parsed.toFixed(2));
  }
  return next;
}

// Latihan bisa ditinggal lalu dilanjutkan, jadi yang dihitung hanya waktu mengerjakan
function sumAnswerSeconds(attempt) {
  return (attempt.answers || []).reduce((sum, a) => sum + Number(a.time_spent_sec || 0), 0);
}

/** Nomor soal yang jawaban terakhirnya belum optimal (salah, atau TKP di bawah 5). */
function getWrongQuestionNos(state, packageId) {
  const latest = new Map();
  const finished = state.attempts
    .filter(
      (a) =>
        Number(a.package_id) === Number(packageId) && (a.status === 'completed' || a.status === 'timeout')
    )
    .sort((a, b) => Number(a.finished_at) - Number(b.finished_at) || Number(a.id) - Number(b.id));
  for (const attempt of finished) {
    for (const ans of attempt.answers || []) {
      if (ans.selected_key) latest.set(Number(ans.question_no), Number(ans.score_earned || 0));
    }
  }
  return new Set([...latest].filter(([, score]) => score < 5).map(([no]) => no));
}

function formatAttemptMeta(attempt, state) {
  const pkg = state.packages.find((p) => Number(p.id) === Number(attempt.package_id)) || null;
  const bank = pkg
    ? state.banks.find((b) => Number(b.id) === Number(pkg.bank_id)) || null
    : state.banks[0] || null;

  return {
    id: Number(attempt.id),
    package_id: Number(attempt.package_id),
    package_code: attempt.package_code || pkg?.code,
    package_title: attempt.package_title || pkg?.title || 'Paket SKD',
    is_sandbox: attempt.is_sandbox !== undefined ? Boolean(attempt.is_sandbox) : Boolean(pkg?.is_sandbox),
    bank_name: attempt.bank_name || bank?.name || 'SKD CPNS (Standar CAT BKN)',
    participant_name: attempt.participant_name,
    participant_number: attempt.participant_number,
    mode: attempt.mode,
    is_practice: Boolean(attempt.is_practice),
    focus_label: attempt.focus_label || null,
    track: attempt.track,
    strict_bkn: Boolean(attempt.strict_bkn),
    status: attempt.status,
    question_count: Number(attempt.question_count),
    duration_seconds: Number(attempt.duration_seconds),
    current_question_no: Number(attempt.current_question_no),
    started_at: Number(attempt.started_at),
    deadline_at: Number(attempt.deadline_at),
    finished_at: attempt.finished_at !== null && attempt.finished_at !== undefined ? Number(attempt.finished_at) : null,
    score_twk: Number(attempt.score_twk || 0),
    score_tiu: Number(attempt.score_tiu || 0),
    score_tkp: Number(attempt.score_tkp || 0),
    score_total: Number(attempt.score_total || 0),
    passed_twk: attempt.passed_twk === null || attempt.passed_twk === undefined ? null : Boolean(attempt.passed_twk),
    passed_tiu: attempt.passed_tiu === null || attempt.passed_tiu === undefined ? null : Boolean(attempt.passed_tiu),
    passed_tkp: attempt.passed_tkp === null || attempt.passed_tkp === undefined ? null : Boolean(attempt.passed_tkp),
    passed_overall:
      attempt.passed_overall === null || attempt.passed_overall === undefined ? null : Boolean(attempt.passed_overall),
  };
}

export function createBrowserApi({ storage, fetchJson } = {}) {
  const store = storage || (typeof indexedDB !== 'undefined' ? createIndexedDbStore() : createMemoryStore());
  const loadJson = fetchJson || defaultFetchJson;

  let initPromise = null;
  let lockChain = Promise.resolve();

  function withLock(fn) {
    const run = lockChain.then(fn, fn);
    lockChain = run.catch(() => {});
    return run;
  }

  function createInitialState() {
    const now = Date.now();
    return {
      schema_version: 1,
      nextPackageId: 5,
      nextAttemptId: 1,
      sandbox_seeded: true,
      settings: { ...DEFAULT_SETTINGS },
      banks: [
        {
          id: 1,
          slug: 'skd-cpns',
          name: 'SKD CPNS (Standar CAT BKN)',
          description: 'Seleksi Kompetensi Dasar: 30 TWK, 35 TIU, 45 TKP — 110 soal dalam 100 menit (maks. 550 poin).',
          created_at: now,
        },
      ],
      packages: [
        {
          id: 1,
          bank_id: 1,
          code: 'paket-1',
          title: 'Paket 1',
          description: 'Paket Try Out SKD 1 (110 soal: 30 TWK, 35 TIU, 45 TKP). Menunggu diisi soal.',
          is_sandbox: false,
          sort_order: 1,
          created_at: now,
          question_count: 0,
          counts: { total: 0, TWK: 0, TIU: 0, TKP: 0 },
          source_hash: null,
          user_modified: false,
        },
        {
          id: 2,
          bank_id: 1,
          code: 'paket-2',
          title: 'Paket 2',
          description: 'Paket Try Out SKD 2 (110 soal: 30 TWK, 35 TIU, 45 TKP). Menunggu diisi soal.',
          is_sandbox: false,
          sort_order: 2,
          created_at: now,
          question_count: 0,
          counts: { total: 0, TWK: 0, TIU: 0, TKP: 0 },
          source_hash: null,
          user_modified: false,
        },
        {
          id: 3,
          bank_id: 1,
          code: 'paket-3',
          title: 'Paket 3',
          description: 'Paket Try Out SKD 3 (110 soal: 30 TWK, 35 TIU, 45 TKP). Menunggu diisi soal.',
          is_sandbox: false,
          sort_order: 3,
          created_at: now,
          question_count: 0,
          counts: { total: 0, TWK: 0, TIU: 0, TKP: 0 },
          source_hash: null,
          user_modified: false,
        },
        {
          id: 4,
          bank_id: 1,
          code: 'sandbox-cangkang',
          title: 'Sandbox Uji Cangkang (Placeholder)',
          description:
            '110 slot placeholder non-asli + contoh SVG figural untuk mengetes timer, klik Simpan & Lanjutkan, grid warna merah-hijau, Result, dan Riwayat.',
          is_sandbox: true,
          sort_order: 99,
          created_at: now,
          question_count: 110,
          counts: { total: 110, TWK: 30, TIU: 35, TKP: 45 },
          source_hash: null,
          user_modified: false,
        },
      ],
      attempts: [],
    };
  }

  async function finalizeAttemptRecord(state, attempt, { reason = 'completed', activeQuestionNo, deltaSec = 0 } = {}) {
    if (attempt.status !== 'in_progress') {
      return false;
    }

    const validReason = ['completed', 'timeout', 'abandoned'].includes(reason) ? reason : 'completed';
    const now = Date.now();
    const effectiveStatus =
      validReason !== 'abandoned' && now >= Number(attempt.deadline_at) ? 'timeout' : validReason;
    const finishedAt = effectiveStatus === 'timeout' ? Math.min(now, Number(attempt.deadline_at)) : now;
    const addSec = clampDeltaSec(deltaSec, attempt);

    if (activeQuestionNo !== undefined && addSec > 0) {
      const activeAns = attempt.answers.find((a) => Number(a.question_no) === Number(activeQuestionNo));
      if (activeAns) {
        activeAns.time_spent_sec = Number(activeAns.time_spent_sec || 0) + addSec;
      }
    }

    const pkgQuestions = await store.getPackageQuestions(attempt.package_id);
    const qMap = new Map(pkgQuestions.map((q) => [Number(q.question_no), q]));

    let scoreTwk = 0;
    let scoreTiu = 0;
    let scoreTkp = 0;

    for (const ans of attempt.answers) {
      const q = qMap.get(Number(ans.question_no));
      let earned = 0;
      let isCorrect = false;
      const subtest = q?.subtest || ans.subtest;

      if (q) {
        ans.subtest = q.subtest;
        ans.subtopic = q.subtopic;
      }

      if (ans.selected_key && q) {
        const picked = q.options.find((o) => o.key === ans.selected_key);
        earned = picked ? Number(picked.score || 0) : 0;
        isCorrect = ans.selected_key === q.correct_key;
      }

      ans.score_earned = earned;
      ans.is_correct = isCorrect;

      if (subtest === 'TWK') scoreTwk += earned;
      else if (subtest === 'TIU') scoreTiu += earned;
      else if (subtest === 'TKP') scoreTkp += earned;
    }

    const evalRes = evaluateAttempt({
      mode: attempt.mode,
      track: attempt.track,
      scoreTwk,
      scoreTiu,
      scoreTkp,
    });

    attempt.status = effectiveStatus;
    attempt.finished_at = finishedAt;
    attempt.score_twk = scoreTwk;
    attempt.score_tiu = scoreTiu;
    attempt.score_tkp = scoreTkp;
    attempt.score_total = evalRes.score_total;
    attempt.passed_twk = evalRes.passed_twk;
    attempt.passed_tiu = evalRes.passed_tiu;
    attempt.passed_tkp = evalRes.passed_tkp;
    attempt.passed_overall = evalRes.passed_overall;

    return true;
  }

  async function finalizeExpiredAttemptsInternal(state) {
    const now = Date.now();
    let changed = false;
    for (const attempt of state.attempts) {
      if (attempt.status === 'in_progress' && now >= Number(attempt.deadline_at)) {
        const didFinalize = await finalizeAttemptRecord(state, attempt, { reason: 'timeout' });
        if (didFinalize) changed = true;
      }
    }
    return changed;
  }

  function buildActiveAttemptSummary(state) {
    const activeRows = state.attempts
      .filter((a) => a.status === 'in_progress')
      .sort((a, b) => Number(b.started_at) - Number(a.started_at));
    if (activeRows.length === 0) return null;

    const active = activeRows[0];
    const total = active.answers.length;
    const answered = active.answers.filter((a) => a.selected_key !== null).length;

    return {
      ...formatAttemptMeta(active, state),
      answered_count: answered,
      unanswered_count: total - answered,
      server_now: Date.now(),
    };
  }

  async function buildAttemptResultPayload(state, attempt) {
    const formatted = formatAttemptMeta(attempt, state);
    const pkgQuestions = await store.getPackageQuestions(attempt.package_id);
    const qMap = new Map(pkgQuestions.map((q) => [Number(q.question_no), q]));

    const evalDetails = evaluateAttempt({
      mode: formatted.mode,
      track: formatted.track,
      scoreTwk: formatted.score_twk,
      scoreTiu: formatted.score_tiu,
      scoreTkp: formatted.score_tkp,
    });

    const subtestSummary = {
      TWK: { count: 0, answered: 0, correct: 0, wrong: 0, blank: 0, score: 0, maxScore: 150, timeSec: 0 },
      TIU: { count: 0, answered: 0, correct: 0, wrong: 0, blank: 0, score: 0, maxScore: 175, timeSec: 0 },
      TKP: {
        count: 0,
        answered: 0,
        score5: 0,
        score4: 0,
        score1to3: 0,
        blank: 0,
        score: 0,
        maxScore: 225,
        timeSec: 0,
      },
    };

    const subtopicMap = new Map();
    const sortedAnswers = attempt.answers
      .slice()
      .sort(comparePosition);

    const displayNos = displayNumbers(sortedAnswers.map((a) => a.question_no), formatted.is_practice);

    const detailedQuestions = sortedAnswers.map((item, idx) => {
      const q = qMap.get(Number(item.question_no));
      const sub = q?.subtest || item.subtest;
      const subtopic = q?.subtopic || item.subtopic || 'Umum';
      const scoreEarned = Number(item.score_earned || 0);
      const timeSec = Number(item.time_spent_sec || 0);
      const isAnswered = item.selected_key !== null && item.selected_key !== undefined;
      const isCorrect = Boolean(item.is_correct);

      const summary = subtestSummary[sub];
      if (summary) {
        summary.count += 1;
        summary.score += scoreEarned;
        summary.timeSec += timeSec;
        if (isAnswered) summary.answered += 1;
        else summary.blank += 1;

        if (sub === 'TWK' || sub === 'TIU') {
          if (isAnswered) {
            if (isCorrect) summary.correct += 1;
            else summary.wrong += 1;
          }
        } else if (isAnswered) {
          if (scoreEarned === 5) summary.score5 += 1;
          else if (scoreEarned === 4) summary.score4 += 1;
          else summary.score1to3 += 1;
        }
      }

      const stKey = `${sub}::${subtopic}`;
      if (!subtopicMap.has(stKey)) {
        subtopicMap.set(stKey, {
          subtest: sub,
          subtopic,
          total: 0,
          answered: 0,
          optimal_count: 0,
          earned_score: 0,
          max_score: 0,
          total_time_sec: 0,
        });
      }
      const st = subtopicMap.get(stKey);
      st.total += 1;
      if (isAnswered) st.answered += 1;
      if (sub === 'TKP' ? scoreEarned === 5 : isCorrect) st.optimal_count += 1;
      st.earned_score += scoreEarned;
      st.max_score += 5;
      st.total_time_sec += timeSec;

      return {
        question_no: Number(item.question_no),
        display_no: displayNos[idx],
        flagged: Boolean(item.flagged),
        subtest: sub,
        subtopic,
        difficulty: q?.difficulty || 'sedang',
        stem: q?.stem || 'Detail butir soal tidak lagi tersedia (paket diubah atau berasal dari backup perangkat lain).',
        media_svg: q?.media_svg || null,
        options: q?.options || [],
        selected_key: item.selected_key || null,
        correct_key: q?.correct_key || '-',
        score_earned: scoreEarned,
        is_correct: isCorrect,
        time_spent_sec: timeSec,
        explanation:
          q?.explanation || 'Pembahasan tidak tersedia karena soal pada paket ini sudah dihapus/diubah.',
      };
    });

    if (formatted.is_practice) {
      for (const s of Object.values(subtestSummary)) s.maxScore = s.count * 5;
    }

    const subtopicBreakdown = Array.from(subtopicMap.values())
      .map((s) => ({
        ...s,
        accuracy_pct: s.max_score > 0 ? Math.round((s.earned_score / s.max_score) * 100) : 0,
        avg_time_sec: s.total > 0 ? Math.round((s.total_time_sec / s.total) * 10) / 10 : 0,
      }))
      .sort((a, b) => a.accuracy_pct - b.accuracy_pct || b.total_time_sec - a.total_time_sec);

    const usedSeconds = formatted.is_practice
      ? sumAnswerSeconds(attempt)
      : formatted.finished_at && formatted.started_at
        ? Math.min(
            formatted.duration_seconds,
            Math.max(0, Math.round((formatted.finished_at - formatted.started_at) / 1000))
          )
        : 0;

    return {
      attempt: {
        ...formatted,
        used_seconds: usedSeconds,
        thresholds: evalDetails.thresholds,
        passed_total: evalDetails.passed_total,
      },
      subtest_summary: subtestSummary,
      subtopic_breakdown: subtopicBreakdown,
      questions: detailedQuestions,
    };
  }

  /**
   * Payload sesi aktif untuk UI CAT.
   * KETAT: Ketika status === 'in_progress', kunci jawaban, skor opsi, pembahasan,
   * dan label subtopik TIDAK BOLEH dikirim ke klien.
   */
  async function buildAttemptPayload(state, attempt) {
    const formatted = formatAttemptMeta(attempt, state);
    const pkgQuestions = await store.getPackageQuestions(attempt.package_id);
    const qMap = new Map(pkgQuestions.map((q) => [Number(q.question_no), q]));

    const sortedAnswers = attempt.answers
      .slice()
      .sort(comparePosition);

    const displayNos = displayNumbers(sortedAnswers.map((a) => a.question_no), formatted.is_practice);

    const questions = sortedAnswers.map((ans, idx) => {
      const q = qMap.get(Number(ans.question_no));
      const sanitizedOptions = (q?.options || []).map((o) => ({
        key: o.key,
        text: o.text,
        svg: o.svg || null,
      }));

      return {
        question_no: Number(ans.question_no),
        display_no: displayNos[idx],
        flagged: Boolean(ans.flagged),
        subtest: q?.subtest || ans.subtest,
        stem: q?.stem || '',
        media_svg: q?.media_svg || null,
        options: sanitizedOptions,
        selected_key: ans.selected_key || null,
        saved: ans.selected_key !== null && ans.selected_key !== undefined,
        saved_at: ans.saved_at !== null && ans.saved_at !== undefined ? Number(ans.saved_at) : null,
        time_spent_sec: Number(ans.time_spent_sec || 0),
      };
    });

    const answeredCount = questions.filter((q) => q.saved).length;

    return {
      attempt: {
        ...formatted,
        answered_count: answeredCount,
        unanswered_count: questions.length - answeredCount,
        server_now: Date.now(),
      },
      questions,
      track_info: SKD_RULES.tracks[formatted.track] || SKD_RULES.tracks.umum,
    };
  }

  async function requireActiveAttemptForMutation(state, attemptId) {
    const id = Number(attemptId);
    const attempt = state.attempts.find((a) => Number(a.id) === id);
    if (!attempt) {
      throw new ApiError('Sesi ujian tidak ditemukan.', 404);
    }
    if (attempt.status === 'in_progress' && Date.now() >= Number(attempt.deadline_at)) {
      await finalizeAttemptRecord(state, attempt, { reason: 'timeout' });
      await store.setState(state);
      const finishedResult = await buildAttemptResultPayload(state, attempt);
      throw new ApiError('Waktu ujian telah habis dan sesi otomatis diselesaikan.', 409, {
        code: 'ATTEMPT_CLOSED',
        reason: 'timeout',
        attempt: finishedResult.attempt,
      });
    }
    if (attempt.status !== 'in_progress') {
      throw new ApiError(`Sesi ujian sudah berakhir (${attempt.status}).`, 409, {
        code: 'ATTEMPT_CLOSED',
        reason: attempt.status,
      });
    }
    return attempt;
  }

  async function loadManifestSafe() {
    try {
      const manifest = await loadJson('./static-banks/manifest.json');
      if (manifest && Array.isArray(manifest.packages)) {
        return manifest;
      }
    } catch {
      // Abaikan jika manifest gagal diakses (mis. saat offline dengan cache browser yang sudah terisi)
    }
    return null;
  }

  async function ensureInitialized() {
    if (initPromise) return initPromise;

    initPromise = withLock(async () => {
      let state = await store.getState();
      let stateChanged = false;

      if (!state) {
        state = createInitialState();
        await store.setPackageQuestions(4, buildSandboxQuestions());
        stateChanged = true;
      } else {
        state.settings = normalizeSettingsPatch({}, state.settings);
      }

      if (await finalizeExpiredAttemptsInternal(state)) {
        stateChanged = true;
      }

      const manifest = await loadManifestSafe();
      if (manifest) {
        const defaultBank = state.banks[0];
        for (const entry of manifest.packages) {
          const targetBank =
            state.banks.find((b) => b.slug === (entry.bank || 'skd-cpns')) || defaultBank;
          let pkg = state.packages.find(
            (p) => Number(p.bank_id) === Number(targetBank.id) && p.code === entry.code
          );

          if (!pkg) {
            const maxSort = state.packages
              .filter((p) => Number(p.bank_id) === Number(targetBank.id) && !p.is_sandbox)
              .reduce((m, p) => Math.max(m, Number(p.sort_order || 0)), 0);
            pkg = {
              id: state.nextPackageId++,
              bank_id: Number(targetBank.id),
              code: entry.code,
              title: entry.title || entry.code,
              description: entry.description || '',
              is_sandbox: false,
              sort_order: maxSort + 1,
              created_at: Date.now(),
              question_count: 0,
              counts: { total: 0, TWK: 0, TIU: 0, TKP: 0 },
              source_hash: null,
              user_modified: false,
            };
            state.packages.push(pkg);
            stateChanged = true;
          }

          const hasActiveOnPkg = state.attempts.some(
            (a) => Number(a.package_id) === Number(pkg.id) && a.status === 'in_progress'
          );

          if (
            !hasActiveOnPkg &&
            !pkg.user_modified &&
            (pkg.source_hash !== entry.hash || pkg.question_count === 0)
          ) {
            try {
              const rawPayload = await loadJson(entry.file);
              const validation = validatePackagePayload(rawPayload);
              if (validation.valid) {
                await store.setPackageQuestions(pkg.id, validation.normalizedQuestions);
                pkg.title = entry.title || pkg.title;
                pkg.description = entry.description || pkg.description;
                pkg.counts = validation.stats;
                pkg.question_count = validation.normalizedQuestions.length;
                pkg.source_hash = entry.hash;
                stateChanged = true;
              }
            } catch {
              // Biarkan kondisi paket saat ini jika file statis belum bisa diunduh
            }
          }
        }
      }

      if (stateChanged) {
        await store.setState(state);
      }
    }).catch((err) => {
      initPromise = null;
      throw err;
    });

    return initPromise;
  }

  return {
    async getBootstrap() {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        if (await finalizeExpiredAttemptsInternal(state)) {
          await store.setState(state);
        }

        const sortedPkgs = state.packages
          .slice()
          .sort(
            (a, b) =>
              Number(a.is_sandbox) - Number(b.is_sandbox) ||
              Number(a.sort_order) - Number(b.sort_order) ||
              Number(a.id) - Number(b.id)
          );

        const byBank = new Map();
        for (const pkg of sortedPkgs) {
          const bankId = Number(pkg.bank_id);
          if (!byBank.has(bankId)) byBank.set(bankId, []);

          const finishedForPkg = state.attempts.filter(
            (a) =>
              Number(a.package_id) === Number(pkg.id) &&
              !a.is_practice &&
              (a.status === 'completed' || a.status === 'timeout')
          );
          const fullScores = finishedForPkg
            .filter((a) => a.mode === 'full')
            .map((a) => Number(a.score_total || 0));

          const counts = pkg.counts || { total: 0, TWK: 0, TIU: 0, TKP: 0 };
          const qCount = Number(pkg.question_count || 0);
          const twkCount = Number(counts.TWK || 0);
          const tiuCount = Number(counts.TIU || 0);
          const tkpCount = Number(counts.TKP || 0);

          byBank.get(bankId).push({
            id: Number(pkg.id),
            bank_id: bankId,
            code: pkg.code,
            title: pkg.title,
            description: pkg.description,
            is_sandbox: Boolean(pkg.is_sandbox),
            sort_order: Number(pkg.sort_order),
            question_count: qCount,
            counts: {
              total: qCount,
              TWK: twkCount,
              TIU: tiuCount,
              TKP: tkpCount,
            },
            ready_full: twkCount === 30 && tiuCount === 35 && tkpCount === 45 && qCount === 110,
            ready_twk: twkCount === 30,
            ready_tiu: tiuCount === 35,
            ready_tkp: tkpCount === 45,
            attempt_count: finishedForPkg.length,
            best_score: fullScores.length > 0 ? Math.max(...fullScores) : null,
            created_at: Number(pkg.created_at),
          });
        }

        const banks = state.banks.map((b) => ({
          id: Number(b.id),
          slug: b.slug,
          name: b.name,
          description: b.description,
          created_at: Number(b.created_at),
          packages: byBank.get(Number(b.id)) || [],
        }));

        return {
          rules: SKD_RULES,
          settings: deepClone(state.settings),
          banks,
          active_attempt: buildActiveAttemptSummary(state),
          server_now: Date.now(),
        };
      });
    },

    async updateSettings(patch) {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        state.settings = normalizeSettingsPatch(state.settings, patch || {});
        await store.setState(state);
        return { settings: deepClone(state.settings) };
      });
    },

    async createPackage(payload = {}) {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        const cleanTitle = String(payload.title || '').trim();
        if (!cleanTitle) {
          throw new ApiError('Judul paket tidak boleh kosong.', 400);
        }
        const cleanCode = String(payload.code || cleanTitle)
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
        if (!cleanCode) {
          throw new ApiError('Kode paket tidak valid.', 400);
        }

        const bank = payload.bank_id
          ? state.banks.find((b) => Number(b.id) === Number(payload.bank_id))
          : state.banks.find((b) => b.slug === 'skd-cpns');
        if (!bank) {
          throw new ApiError('Bank soal tidak ditemukan.', 404);
        }

        const existing = state.packages.find(
          (p) => Number(p.bank_id) === Number(bank.id) && p.code === cleanCode
        );
        if (existing) {
          throw new ApiError(`Paket dengan kode "${cleanCode}" sudah ada di bank ini.`, 409);
        }

        const maxOrder = state.packages
          .filter((p) => Number(p.bank_id) === Number(bank.id) && !p.is_sandbox)
          .reduce((m, p) => Math.max(m, Number(p.sort_order || 0)), 0);

        const now = Date.now();
        const created = {
          id: state.nextPackageId++,
          bank_id: Number(bank.id),
          code: cleanCode,
          title: cleanTitle,
          description: String(payload.description || '').trim(),
          is_sandbox: false,
          sort_order: maxOrder + 1,
          created_at: now,
          question_count: 0,
          counts: { total: 0, TWK: 0, TIU: 0, TKP: 0 },
          source_hash: null,
          user_modified: false,
        };
        state.packages.push(created);
        await store.setState(state);

        return {
          package: {
            id: created.id,
            bank_id: created.bank_id,
            code: created.code,
            title: created.title,
            description: created.description,
            is_sandbox: created.is_sandbox,
            sort_order: created.sort_order,
            created_at: created.created_at,
          },
        };
      });
    },

    async importPackage(packageId, payload) {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        const pkg = state.packages.find((p) => Number(p.id) === Number(packageId));
        if (!pkg) {
          throw new ApiError('Paket soal tidak ditemukan.', 404);
        }

        if (await finalizeExpiredAttemptsInternal(state)) {
          await store.setState(state);
        }

        const active = state.attempts.find(
          (a) => Number(a.package_id) === Number(pkg.id) && a.status === 'in_progress'
        );
        if (active) {
          throw new ApiError(
            'Paket ini sedang dipakai oleh sesi ujian yang masih aktif. Selesaikan atau batalkan sesi terlebih dahulu.',
            409
          );
        }

        const validation = validatePackagePayload(payload, {
          allowPartial: Boolean(payload && payload.allowPartial),
        });
        if (!validation.valid) {
          throw new ApiError(`Validasi paket gagal (${validation.errors.length} masalah).`, 400, {
            code: 'VALIDATION_FAILED',
            errors: validation.errors,
            stats: validation.stats,
          });
        }

        await store.setPackageQuestions(pkg.id, validation.normalizedQuestions);
        pkg.question_count = validation.normalizedQuestions.length;
        pkg.counts = validation.stats;
        pkg.user_modified = true;
        if (payload && typeof payload.description === 'string' && payload.description.trim()) {
          pkg.description = payload.description.trim();
        }
        await store.setState(state);

        return {
          package_id: Number(pkg.id),
          title: pkg.title,
          imported_count: validation.normalizedQuestions.length,
          stats: validation.stats,
        };
      });
    },

    async clearPackageQuestions(packageId) {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        const pkg = state.packages.find((p) => Number(p.id) === Number(packageId));
        if (!pkg) {
          throw new ApiError('Paket soal tidak ditemukan.', 404);
        }

        if (await finalizeExpiredAttemptsInternal(state)) {
          await store.setState(state);
        }

        const active = state.attempts.find(
          (a) => Number(a.package_id) === Number(pkg.id) && a.status === 'in_progress'
        );
        if (active) {
          throw new ApiError(
            'Paket ini sedang memiliki sesi aktif. Selesaikan atau batalkan sesi sebelum mengosongkan soal.',
            409
          );
        }

        const existingQuestions = await store.getPackageQuestions(pkg.id);
        const deletedCount = existingQuestions.length || Number(pkg.question_count || 0);
        await store.deletePackageQuestions(pkg.id);
        pkg.question_count = 0;
        pkg.counts = { total: 0, TWK: 0, TIU: 0, TKP: 0 };
        pkg.user_modified = true;
        await store.setState(state);

        return {
          package_id: Number(pkg.id),
          title: pkg.title,
          deleted_questions: deletedCount,
        };
      });
    },

    async restoreSandbox() {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        const pkg = state.packages.find((p) => p.code === 'sandbox-cangkang');
        if (!pkg) {
          throw new ApiError('Paket sandbox tidak ditemukan.', 404);
        }

        if (await finalizeExpiredAttemptsInternal(state)) {
          await store.setState(state);
        }

        const active = state.attempts.find(
          (a) => Number(a.package_id) === Number(pkg.id) && a.status === 'in_progress'
        );
        if (active) {
          throw new ApiError(
            'Paket ini sedang dipakai oleh sesi ujian yang masih aktif. Selesaikan atau batalkan sesi terlebih dahulu.',
            409
          );
        }

        const questions = buildSandboxQuestions();
        await store.setPackageQuestions(pkg.id, questions);
        pkg.question_count = questions.length;
        pkg.counts = { total: 110, TWK: 30, TIU: 35, TKP: 45 };
        pkg.user_modified = false;
        await store.setState(state);

        return {
          package_id: Number(pkg.id),
          title: pkg.title,
          imported_count: questions.length,
        };
      });
    },

    async startAttempt(payload = {}) {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        if (await finalizeExpiredAttemptsInternal(state)) {
          await store.setState(state);
        }

        const existingActive = buildActiveAttemptSummary(state);
        if (existingActive) {
          throw new ApiError(
            `Masih ada sesi ujian aktif (${existingActive.package_title}). Lanjutkan atau batalkan sesi aktif terlebih dahulu.`,
            409,
            {
              code: 'ACTIVE_ATTEMPT_EXISTS',
              active_attempt: existingActive,
            }
          );
        }

        const pkg = state.packages.find((p) => Number(p.id) === Number(payload.package_id));
        if (!pkg) {
          throw new ApiError('Paket soal tidak ditemukan.', 404);
        }
        const bank = state.banks.find((b) => Number(b.id) === Number(pkg.bank_id));

        const practice = payload.practice && typeof payload.practice === 'object' ? payload.practice : null;
        const mode = practice ? 'practice' : payload.mode || 'full';
        const range = getModeQuestionRange(practice ? 'full' : mode);
        const settings = state.settings;
        const chosenTrack =
          payload.track && SKD_RULES.tracks[payload.track] ? payload.track : settings.default_track;
        const chosenStrict = practice
          ? false
          : payload.strict_bkn !== undefined ? Boolean(payload.strict_bkn) : settings.strict_bkn;

        const durationSeconds = payload.duration_seconds;
        const resolvedDuration = practice
          ? PRACTICE_DURATION_SECONDS
          : durationSeconds !== undefined && Number.isFinite(Number(durationSeconds))
            ? Math.max(1, Math.round(Number(durationSeconds)))
            : resolveDurationSeconds({
                mode,
                track: chosenTrack,
                extendedTime: Boolean(payload.extended_time),
              });

        const allQuestions = await store.getPackageQuestions(pkg.id);
        const available = allQuestions.filter(
          (q) => q.question_no >= range.startNo && q.question_no <= range.endNo
        );

        if (available.length === 0) {
          throw new ApiError(
            `Paket "${pkg.title}" masih kosong (0 soal). Silakan isi/import paket soal terlebih dahulu sebelum memulai ujian.`,
            400,
            { code: 'PACKAGE_EMPTY' }
          );
        }

        if (!practice && available.length !== range.count) {
          throw new ApiError(
            `Paket "${pkg.title}" belum lengkap untuk mode ${range.label} (${available.length}/${range.count} soal).`,
            400,
            { code: 'PACKAGE_INCOMPLETE' }
          );
        }

        const picked = practice
          ? selectPracticeQuestions(available, practice, getWrongQuestionNos(state, pkg.id))
          : { questions: available, label: null };
        if (!picked) {
          throw new ApiError('Fokus latihan tidak dikenal.', 400);
        }
        if (picked.questions.length === 0) {
          throw new ApiError('Tidak ada soal yang cocok dengan fokus latihan ini.', 400, {
            code: 'PRACTICE_EMPTY',
          });
        }
        const questions = orderQuestions(picked.questions, Boolean(payload.shuffle));

        const startedAt = Date.now();
        const deadlineAt = startedAt + resolvedDuration * 1000;
        const firstQuestionNo = Number(questions[0].question_no);

        const attempt = {
          id: state.nextAttemptId++,
          package_id: Number(pkg.id),
          package_code: pkg.code,
          package_title: pkg.title,
          is_sandbox: Boolean(pkg.is_sandbox),
          bank_name: bank?.name || 'SKD CPNS (Standar CAT BKN)',
          participant_name: settings.participant_name,
          participant_number: settings.participant_number,
          mode,
          is_practice: Boolean(practice),
          focus_label: picked.label,
          track: chosenTrack,
          strict_bkn: chosenStrict,
          status: 'in_progress',
          question_count: questions.length,
          duration_seconds: resolvedDuration,
          current_question_no: firstQuestionNo,
          started_at: startedAt,
          deadline_at: deadlineAt,
          finished_at: null,
          score_twk: 0,
          score_tiu: 0,
          score_tkp: 0,
          score_total: 0,
          passed_twk: null,
          passed_tiu: null,
          passed_tkp: null,
          passed_overall: null,
          answers: questions.map((q, idx) => ({
            question_no: Number(q.question_no),
            position: idx + 1,
            flagged: false,
            subtest: q.subtest,
            subtopic: q.subtopic,
            selected_key: null,
            score_earned: 0,
            is_correct: false,
            time_spent_sec: 0,
            saved_at: null,
          })),
        };

        state.attempts.push(attempt);
        await store.setState(state);

        return buildAttemptPayload(state, attempt);
      });
    },

    async getAttempt(attemptId) {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        const attempt = state.attempts.find((a) => Number(a.id) === Number(attemptId));
        if (!attempt) {
          throw new ApiError('Sesi ujian tidak ditemukan.', 404);
        }
        if (attempt.status === 'in_progress' && Date.now() >= Number(attempt.deadline_at)) {
          await finalizeAttemptRecord(state, attempt, { reason: 'timeout' });
          await store.setState(state);
        }
        return buildAttemptPayload(state, attempt);
      });
    },

    async saveAnswer(attemptId, payload = {}) {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        const attempt = await requireActiveAttemptForMutation(state, attemptId);

        const qNo = Number(payload.question_no);
        const cleanKey = String(payload.selected_key || '').trim().toUpperCase();
        if (!['A', 'B', 'C', 'D', 'E'].includes(cleanKey)) {
          throw new ApiError('Pilihan jawaban harus berupa A, B, C, D, atau E.', 400);
        }

        const targetRow = attempt.answers.find((a) => Number(a.question_no) === qNo);
        if (!targetRow) {
          throw new ApiError(`Nomor soal ${qNo} tidak ditemukan dalam sesi ini.`, 404);
        }

        let nextNo = payload.next_question_no !== undefined ? Number(payload.next_question_no) : qNo;
        if (nextNo !== qNo && !attempt.answers.some((a) => Number(a.question_no) === nextNo)) {
          nextNo = qNo;
        }

        const addSec = clampDeltaSec(payload.delta_sec, attempt);
        const now = Date.now();

        targetRow.selected_key = cleanKey;
        targetRow.saved_at = now;
        targetRow.time_spent_sec = Number(targetRow.time_spent_sec || 0) + addSec;
        attempt.current_question_no = nextNo;

        await store.setState(state);

        const answeredCount = attempt.answers.filter((a) => a.selected_key !== null).length;
        return {
          attempt_id: Number(attempt.id),
          question_no: qNo,
          selected_key: cleanKey,
          saved_at: now,
          current_question_no: nextNo,
          answered_count: answeredCount,
          unanswered_count: attempt.answers.length - answeredCount,
          server_now: now,
        };
      });
    },

    async navigateAttempt(attemptId, payload = {}) {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        const attempt = await requireActiveAttemptForMutation(state, attemptId);

        const toNo = Number(payload.to_question_no);
        const toRow = attempt.answers.find((a) => Number(a.question_no) === toNo);
        if (!toRow) {
          throw new ApiError(`Nomor soal tujuan ${toNo} tidak ada pada sesi ini.`, 404);
        }

        const addSec = clampDeltaSec(payload.delta_sec, attempt);
        if (payload.from_question_no !== undefined && addSec > 0) {
          const fromRow = attempt.answers.find(
            (a) => Number(a.question_no) === Number(payload.from_question_no)
          );
          if (fromRow) {
            fromRow.time_spent_sec = Number(fromRow.time_spent_sec || 0) + addSec;
          }
        }
        attempt.current_question_no = toNo;

        await store.setState(state);

        return {
          attempt_id: Number(attempt.id),
          current_question_no: toNo,
          server_now: Date.now(),
        };
      });
    },

    // Tanda ragu-ragu hanya ada di mode latihan karena CAT BKN asli tidak memilikinya
    async flagQuestion(attemptId, payload = {}) {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        const attempt = await requireActiveAttemptForMutation(state, attemptId);
        if (!attempt.is_practice) {
          throw new ApiError('Tanda ragu-ragu hanya tersedia di mode latihan.', 400);
        }
        const row = attempt.answers.find((a) => Number(a.question_no) === Number(payload.question_no));
        if (!row) {
          throw new ApiError(`Nomor soal ${payload.question_no} tidak ditemukan dalam sesi ini.`, 404);
        }
        row.flagged = Boolean(payload.flagged);
        await store.setState(state);
        return { question_no: Number(row.question_no), flagged: row.flagged, server_now: Date.now() };
      });
    },

    async getPracticeOptions() {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        if (await finalizeExpiredAttemptsInternal(state)) {
          await store.setState(state);
        }
        const sorted = state.packages
          .filter((p) => Number(p.question_count) > 0)
          .sort(
            (a, b) =>
              Number(a.is_sandbox) - Number(b.is_sandbox) || Number(a.sort_order) - Number(b.sort_order)
          );
        const packages = [];
        for (const pkg of sorted) {
          packages.push({
            id: Number(pkg.id),
            title: pkg.title,
            is_sandbox: Boolean(pkg.is_sandbox),
            counts: { ...pkg.counts, total: Number(pkg.question_count) },
            wrong_count: getWrongQuestionNos(state, pkg.id).size,
            subtopics: summarizeSubtopics(await store.getPackageQuestions(pkg.id)),
          });
        }
        return { packages, settings: deepClone(state.settings) };
      });
    },

    async finishAttempt(attemptId, payload = {}) {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        const attempt = state.attempts.find((a) => Number(a.id) === Number(attemptId));
        if (!attempt) {
          throw new ApiError('Sesi ujian tidak ditemukan.', 404);
        }

        const changed = await finalizeAttemptRecord(state, attempt, {
          reason: payload.reason || 'completed',
          activeQuestionNo: payload.active_question_no,
          deltaSec: payload.delta_sec,
        });
        if (changed) {
          await store.setState(state);
        }

        return buildAttemptResultPayload(state, attempt);
      });
    },

    async getAttemptResult(attemptId) {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        const attempt = state.attempts.find((a) => Number(a.id) === Number(attemptId));
        if (!attempt) {
          throw new ApiError('Hasil sesi tidak ditemukan.', 404);
        }

        if (attempt.status === 'in_progress' && Date.now() >= Number(attempt.deadline_at)) {
          await finalizeAttemptRecord(state, attempt, { reason: 'timeout' });
          await store.setState(state);
        }
        if (attempt.status === 'in_progress') {
          throw new ApiError('Sesi ujian ini masih berlangsung dan belum diselesaikan.', 400);
        }

        return buildAttemptResultPayload(state, attempt);
      });
    },

    async getHistory() {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        if (await finalizeExpiredAttemptsInternal(state)) {
          await store.setState(state);
        }

        const finished = state.attempts
          .filter((a) => a.status === 'completed' || a.status === 'timeout')
          .slice()
          .sort((a, b) => Number(b.started_at) - Number(a.started_at));

        const attempts = finished.map((raw) => {
          const f = formatAttemptMeta(raw, state);
          const usedSeconds = f.is_practice
            ? sumAnswerSeconds(raw)
            : f.finished_at && f.started_at
              ? Math.min(f.duration_seconds, Math.max(0, Math.round((f.finished_at - f.started_at) / 1000)))
              : 0;
          return {
            ...f,
            used_seconds: usedSeconds,
          };
        });

        const fullAttempts = attempts.filter((a) => a.mode === 'full');
        const fullOrdered = fullAttempts.slice().reverse();

        const trend = fullOrdered.map((a, idx) => ({
          index: idx + 1,
          attempt_id: a.id,
          package_title: a.package_title,
          started_at: a.started_at,
          score_twk: a.score_twk,
          score_tiu: a.score_tiu,
          score_tkp: a.score_tkp,
          score_total: a.score_total,
          passed_overall: a.passed_overall,
        }));

        const subtopicAgg = new Map();
        for (const attempt of finished) {
          for (const ans of attempt.answers || []) {
            const subtest = ans.subtest;
            const subtopic = ans.subtopic || 'Umum';
            const key = `${subtest}::${subtopic}`;
            if (!subtopicAgg.has(key)) {
              subtopicAgg.set(key, {
                subtest,
                subtopic,
                total_items: 0,
                optimal_items: 0,
                earned_score: 0,
                max_score: 0,
                total_time_sec: 0,
              });
            }
            const agg = subtopicAgg.get(key);
            const earned = Number(ans.score_earned || 0);
            agg.total_items += 1;
            if (subtest === 'TKP' ? earned === 5 : Boolean(ans.is_correct)) {
              agg.optimal_items += 1;
            }
            agg.earned_score += earned;
            agg.max_score += 5;
            agg.total_time_sec += Number(ans.time_spent_sec || 0);
          }
        }

        const subtopicWeaknesses = Array.from(subtopicAgg.values())
          .map((r) => ({
            subtest: r.subtest,
            subtopic: r.subtopic,
            total_items: r.total_items,
            optimal_items: r.optimal_items,
            accuracy_pct: r.max_score > 0 ? Math.round((r.earned_score / r.max_score) * 100) : 0,
            avg_time_sec: r.total_items > 0 ? Math.round((r.total_time_sec / r.total_items) * 10) / 10 : 0,
          }))
          .sort((a, b) => a.accuracy_pct - b.accuracy_pct || b.total_items - a.total_items);

        const highestFullScore =
          fullAttempts.length > 0 ? Math.max(...fullAttempts.map((a) => a.score_total)) : null;
        const avgFullScore =
          fullAttempts.length > 0
            ? Math.round(fullAttempts.reduce((sum, a) => sum + a.score_total, 0) / fullAttempts.length)
            : null;
        const fullPassCount = fullAttempts.filter((a) => a.passed_overall === true).length;

        return {
          summary: {
            total_sessions: attempts.length,
            total_full_sessions: fullAttempts.length,
            highest_score: highestFullScore,
            average_score: avgFullScore,
            pass_count: fullPassCount,
            pass_rate_pct:
              fullAttempts.length > 0 ? Math.round((fullPassCount / fullAttempts.length) * 100) : null,
          },
          trend,
          subtopic_weaknesses: subtopicWeaknesses,
          attempts,
        };
      });
    },

    async deleteAttempt(attemptId) {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        const id = Number(attemptId);
        const idx = state.attempts.findIndex((a) => Number(a.id) === id);
        if (idx === -1) {
          throw new ApiError('Sesi riwayat tidak ditemukan.', 404);
        }
        state.attempts.splice(idx, 1);
        await store.setState(state);
        return { deleted_id: id };
      });
    },

    async exportBackup() {
      await ensureInitialized();
      return withLock(async () => {
        const state = await store.getState();
        if (await finalizeExpiredAttemptsInternal(state)) {
          await store.setState(state);
        }

        const attempts = state.attempts
          .filter((a) => a.status === 'completed' || a.status === 'timeout')
          .map((a) => {
            const meta = formatAttemptMeta(a, state);
            return {
              ...deepClone(a),
              package_code: meta.package_code,
              package_title: meta.package_title,
              is_sandbox: meta.is_sandbox,
              bank_name: meta.bank_name,
            };
          });

        return {
          format: 'cat-tryout-backup-v1',
          exported_at: Date.now(),
          settings: deepClone(state.settings),
          attempts,
        };
      });
    },

    async importBackup(data) {
      await ensureInitialized();
      return withLock(async () => {
        if (!data || typeof data !== 'object' || data.format !== 'cat-tryout-backup-v1' || !Array.isArray(data.attempts)) {
          throw new ApiError('Format file backup tidak valid (harus cat-tryout-backup-v1).', 400);
        }

        const state = await store.getState();
        if (data.settings && typeof data.settings === 'object') {
          try {
            state.settings = normalizeSettingsPatch(state.settings, data.settings);
          } catch {
            // Abaikan pengaturan yang tidak kompatibel pada file backup
          }
        }

        const dedupKeys = new Set(
          state.attempts.map((a) => {
            const meta = formatAttemptMeta(a, state);
            return `${a.started_at}::${meta.package_code || a.package_id}::${a.mode}`;
          })
        );

        let importedCount = 0;
        let skippedCount = 0;

        for (const item of data.attempts) {
          if (!item || typeof item !== 'object') {
            skippedCount += 1;
            continue;
          }
          if (!['completed', 'timeout'].includes(item.status)) {
            skippedCount += 1;
            continue;
          }

          const pkgCode = item.package_code ? String(item.package_code) : null;
          const localPkg = pkgCode ? state.packages.find((p) => p.code === pkgCode) : null;
          const key = `${item.started_at}::${pkgCode || item.package_id}::${item.mode}`;

          if (dedupKeys.has(key)) {
            skippedCount += 1;
            continue;
          }
          dedupKeys.add(key);

          const cloned = deepClone(item);
          cloned.id = state.nextAttemptId++;
          cloned.package_id = localPkg ? Number(localPkg.id) : 0;
          cloned.package_code = localPkg?.code || pkgCode || 'imported';
          cloned.package_title = cloned.package_title || localPkg?.title || 'Paket Arsip';
          cloned.answers = Array.isArray(cloned.answers)
            ? cloned.answers.map((ans) => ({
                question_no: Number(ans.question_no),
                position: ans.position ? Number(ans.position) : null,
                flagged: Boolean(ans.flagged),
                subtest: ans.subtest || 'TWK',
                subtopic: ans.subtopic || 'Umum',
                selected_key: ans.selected_key || null,
                score_earned: Number(ans.score_earned || 0),
                is_correct: Boolean(ans.is_correct),
                time_spent_sec: Number(ans.time_spent_sec || 0),
                saved_at: ans.saved_at || null,
              }))
            : [];

          state.attempts.push(cloned);
          importedCount += 1;
        }

        await store.setState(state);
        return {
          imported_attempts: importedCount,
          skipped_attempts: skippedCount,
          total_attempts: state.attempts.length,
        };
      });
    },
  };
}

let defaultBrowserApi = null;

export function getDefaultBrowserApi() {
  if (!defaultBrowserApi) {
    defaultBrowserApi = createBrowserApi();
  }
  return defaultBrowserApi;
}
