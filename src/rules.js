/**
 * Aturan resmi SKD CPNS (KepmenPANRB No. 674 Tahun 2026)
 * serta validator struktur & pembobotan paket soal JSON.
 */

export const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E'];

export const SKD_RULES = {
  regulation: 'KepmenPANRB No. 674 Tahun 2026',
  specialNote:
    'Jalur khusus Olahragawan Berprestasi menggunakan ambang batas nilai terendah pelamar kategori tersebut.',
  subtests: {
    TWK: {
      code: 'TWK',
      label: 'Tes Wawasan Kebangsaan',
      startNo: 1,
      endNo: 30,
      count: 30,
      maxScore: 150,
      correctScore: 5,
      wrongScore: 0,
    },
    TIU: {
      code: 'TIU',
      label: 'Tes Intelegensi Umum',
      startNo: 31,
      endNo: 65,
      count: 35,
      maxScore: 175,
      correctScore: 5,
      wrongScore: 0,
    },
    TKP: {
      code: 'TKP',
      label: 'Tes Karakteristik Pribadi',
      startNo: 66,
      endNo: 110,
      count: 45,
      maxScore: 225,
      minWeight: 1,
      maxWeight: 5,
    },
  },
  totalQuestions: 110,
  totalMaxScore: 550,
  modes: {
    full: {
      code: 'full',
      label: 'Full SKD (110 Soal)',
      startNo: 1,
      endNo: 110,
      count: 110,
      defaultDurationSeconds: 100 * 60,
      netraDurationSeconds: 130 * 60,
    },
    twk: {
      code: 'twk',
      label: 'Drill TWK (30 Soal)',
      subtest: 'TWK',
      startNo: 1,
      endNo: 30,
      count: 30,
      defaultDurationSeconds: 27 * 60,
    },
    tiu: {
      code: 'tiu',
      label: 'Drill TIU (35 Soal)',
      subtest: 'TIU',
      startNo: 31,
      endNo: 65,
      count: 35,
      defaultDurationSeconds: 32 * 60,
    },
    tkp: {
      code: 'tkp',
      label: 'Drill TKP (45 Soal)',
      subtest: 'TKP',
      startNo: 66,
      endNo: 110,
      count: 45,
      defaultDurationSeconds: 41 * 60,
    },
  },
  tracks: {
    umum: {
      code: 'umum',
      label: 'Kebutuhan Umum',
      shortLabel: 'Umum',
      twkMin: 65,
      tiuMin: 80,
      tkpMin: 166,
      totalMin: null,
      defaultDurationSeconds: 100 * 60,
      description: 'TWK ≥ 65, TIU ≥ 80, dan TKP ≥ 166 (wajib lulus ketiganya)',
    },
    cumlaude: {
      code: 'cumlaude',
      label: 'Cumlaude / Diaspora',
      shortLabel: 'Cumlaude / Diaspora',
      twkMin: null,
      tiuMin: 85,
      tkpMin: null,
      totalMin: 311,
      defaultDurationSeconds: 100 * 60,
      description: 'Total SKD ≥ 311 dan TIU ≥ 85',
    },
    disabilitas: {
      code: 'disabilitas',
      label: 'Disabilitas / Putra-Putri Papua',
      shortLabel: 'Disabilitas / Papua',
      twkMin: null,
      tiuMin: 60,
      tkpMin: null,
      totalMin: 286,
      defaultDurationSeconds: 100 * 60,
      netraDurationSeconds: 130 * 60,
      description: 'Total SKD ≥ 286 dan TIU ≥ 60 (tersedia opsi 130 menit disabilitas sensorik netra)',
    },
  },
};

export function expectedSubtestForNumber(questionNo) {
  if (questionNo >= 1 && questionNo <= 30) return 'TWK';
  if (questionNo >= 31 && questionNo <= 65) return 'TIU';
  if (questionNo >= 66 && questionNo <= 110) return 'TKP';
  return null;
}

export function getModeQuestionRange(mode) {
  const cfg = SKD_RULES.modes[mode];
  if (!cfg) {
    throw new Error(`Mode ujian tidak dikenal: ${mode}`);
  }
  return {
    mode: cfg.code,
    label: cfg.label,
    subtest: cfg.subtest || null,
    startNo: cfg.startNo,
    endNo: cfg.endNo,
    count: cfg.count,
    defaultDurationSeconds: cfg.defaultDurationSeconds,
  };
}

export function resolveDurationSeconds({ mode = 'full', track = 'umum', extendedTime = false } = {}) {
  const modeCfg = SKD_RULES.modes[mode];
  if (!modeCfg) {
    throw new Error(`Mode ujian tidak dikenal: ${mode}`);
  }
  if (mode === 'full' && track === 'disabilitas' && extendedTime) {
    return SKD_RULES.modes.full.netraDurationSeconds;
  }
  return modeCfg.defaultDurationSeconds;
}

/** Sesi latihan tidak berbatas waktu; tenggat sengaja dibuat sangat jauh. */
export const PRACTICE_DURATION_SECONDS = 10 * 365 * 24 * 60 * 60;

const PRACTICE_SUBTESTS = ['TWK', 'TIU', 'TKP'];

/**
 * Mengurutkan soal per subtes (TWK, TIU, TKP). Jika shuffle aktif, urutan diacak
 * di dalam subtes masing-masing; opsi A–E tidak pernah diacak.
 */
export function orderQuestions(questions, shuffle = false, random = Math.random) {
  const sorted = questions.slice().sort((a, b) => Number(a.question_no) - Number(b.question_no));
  if (!shuffle) return sorted;
  return PRACTICE_SUBTESTS.flatMap((sub) => {
    const group = sorted.filter((q) => q.subtest === sub);
    for (let i = group.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [group[i], group[j]] = [group[j], group[i]];
    }
    return group;
  });
}

/**
 * Nomor yang dilihat peserta. question_no tetap menjadi identitas soal di paket,
 * sedangkan display_no selalu berurutan walau soal diacak.
 */
export function displayNumbers(orderedNos, isPractice = false) {
  if (isPractice) return orderedNos.map((_, idx) => idx + 1);
  return orderedNos.map(Number).sort((a, b) => a - b);
}

/**
 * Memilih soal latihan dari satu paket.
 * focus: all | TWK | TIU | TKP | wrong | subtopic
 */
export function selectPracticeQuestions(questions, practice = {}, wrongNos = new Set()) {
  const { focus = 'all', subtest, subtopic } = practice || {};
  if (focus === 'all') return { questions: questions.slice(), label: 'Semua Subtes' };
  if (PRACTICE_SUBTESTS.includes(focus)) {
    return { questions: questions.filter((q) => q.subtest === focus), label: focus };
  }
  if (focus === 'wrong') {
    return {
      questions: questions.filter((q) => wrongNos.has(Number(q.question_no))),
      label: 'Soal yang Pernah Salah',
    };
  }
  if (focus === 'subtopic') {
    return {
      questions: questions.filter((q) => q.subtest === subtest && q.subtopic === subtopic),
      label: `${subtest}: ${subtopic}`,
    };
  }
  return null;
}

/** Ringkasan subtopik satu paket untuk pilihan fokus latihan. */
export function summarizeSubtopics(questions) {
  const map = new Map();
  for (const q of orderQuestions(questions)) {
    const key = `${q.subtest}::${q.subtopic}`;
    if (!map.has(key)) map.set(key, { subtest: q.subtest, subtopic: q.subtopic, count: 0 });
    map.get(key).count += 1;
  }
  return Array.from(map.values());
}

/**
 * Menghitung status kelulusan Passing Grade SKD.
 */
export function evaluateAttempt({
  mode = 'full',
  track = 'umum',
  scoreTwk = 0,
  scoreTiu = 0,
  scoreTkp = 0,
}) {
  const trackCfg = SKD_RULES.tracks[track] || SKD_RULES.tracks.umum;
  const twk = Number(scoreTwk) || 0;
  const tiu = Number(scoreTiu) || 0;
  const tkp = Number(scoreTkp) || 0;
  const score_total = twk + tiu + tkp;

  const thresholds = {
    track: trackCfg.code,
    trackLabel: trackCfg.label,
    twkMin: trackCfg.twkMin,
    tiuMin: trackCfg.tiuMin,
    tkpMin: trackCfg.tkpMin,
    totalMin: trackCfg.totalMin,
  };

  if (mode === 'practice') {
    return {
      score_total,
      passed_twk: null,
      passed_tiu: null,
      passed_tkp: null,
      passed_total: null,
      passed_overall: null,
      thresholds,
    };
  }

  if (mode === 'twk') {
    const passed_twk = trackCfg.twkMin != null ? twk >= trackCfg.twkMin : twk >= SKD_RULES.tracks.umum.twkMin;
    return {
      score_total: twk,
      passed_twk,
      passed_tiu: null,
      passed_tkp: null,
      passed_total: null,
      passed_overall: passed_twk,
      thresholds: {
        ...thresholds,
        twkMin: trackCfg.twkMin ?? SKD_RULES.tracks.umum.twkMin,
      },
    };
  }

  if (mode === 'tiu') {
    const passed_tiu = tiu >= trackCfg.tiuMin;
    return {
      score_total: tiu,
      passed_twk: null,
      passed_tiu,
      passed_tkp: null,
      passed_total: null,
      passed_overall: passed_tiu,
      thresholds,
    };
  }

  if (mode === 'tkp') {
    const min = trackCfg.tkpMin ?? SKD_RULES.tracks.umum.tkpMin;
    const passed_tkp = tkp >= min;
    return {
      score_total: tkp,
      passed_twk: null,
      passed_tiu: null,
      passed_tkp,
      passed_total: null,
      passed_overall: passed_tkp,
      thresholds: {
        ...thresholds,
        tkpMin: min,
      },
    };
  }

  // Full SKD (110 soal)
  if (trackCfg.code === 'umum') {
    const passed_twk = twk >= trackCfg.twkMin;
    const passed_tiu = tiu >= trackCfg.tiuMin;
    const passed_tkp = tkp >= trackCfg.tkpMin;
    return {
      score_total,
      passed_twk,
      passed_tiu,
      passed_tkp,
      passed_total: null,
      passed_overall: passed_twk && passed_tiu && passed_tkp,
      thresholds,
    };
  }

  // Cumlaude / Disabilitas: menguji ambang TIU & ambang total kumulatif
  const passed_tiu = tiu >= trackCfg.tiuMin;
  const passed_total = score_total >= trackCfg.totalMin;
  return {
    score_total,
    passed_twk: null,
    passed_tiu,
    passed_tkp: null,
    passed_total,
    passed_overall: passed_tiu && passed_total,
    thresholds,
  };
}

/**
 * Memvalidasi payload JSON paket soal SKD.
 */
export function validatePackagePayload(payload, { allowPartial = false } = {}) {
  const errors = [];
  const rawList = Array.isArray(payload)
    ? payload
    : payload && typeof payload === 'object' && Array.isArray(payload.questions)
      ? payload.questions
      : null;

  if (!rawList) {
    return {
      valid: false,
      errors: ['Payload harus berupa array soal atau object dengan properti "questions" berupa array.'],
      normalizedQuestions: [],
      stats: { total: 0, TWK: 0, TIU: 0, TKP: 0 },
    };
  }

  if (!allowPartial && rawList.length !== SKD_RULES.totalQuestions) {
    errors.push(`Jumlah soal harus tepat ${SKD_RULES.totalQuestions} untuk paket SKD penuh (ditemukan ${rawList.length}).`);
  }

  const seenNos = new Set();
  const normalizedQuestions = [];
  const stats = { total: 0, TWK: 0, TIU: 0, TKP: 0 };

  for (let i = 0; i < rawList.length; i++) {
    const q = rawList[i];
    const rowLabel = `Item #${i + 1}`;

    if (!q || typeof q !== 'object') {
      errors.push(`${rowLabel}: format soal harus berupa object.`);
      continue;
    }

    const questionNo = Number(q.question_no ?? q.number ?? q.no);
    if (!Number.isInteger(questionNo) || questionNo < 1 || questionNo > 110) {
      errors.push(`${rowLabel}: question_no harus bilangan bulat 1..110.`);
      continue;
    }

    if (seenNos.has(questionNo)) {
      errors.push(`Nomor soal duplikat: ${questionNo}.`);
      continue;
    }
    seenNos.add(questionNo);

    const subtest = String(q.subtest || '').trim().toUpperCase();
    const expectedSub = expectedSubtestForNumber(questionNo);
    if (!['TWK', 'TIU', 'TKP'].includes(subtest)) {
      errors.push(`Soal No. ${questionNo}: subtest harus TWK, TIU, atau TKP.`);
      continue;
    }
    if (subtest !== expectedSub) {
      errors.push(`Soal No. ${questionNo}: subtest "${subtest}" tidak sesuai rentang resmi SKD (seharusnya ${expectedSub}).`);
    }

    const stem = String(q.stem ?? q.question ?? '').trim();
    if (!stem) {
      errors.push(`Soal No. ${questionNo}: teks pertanyaan (stem) tidak boleh kosong.`);
    }

    const explanation = typeof q.explanation === 'string' ? q.explanation.trim() : '';
    if (typeof q.explanation !== 'string') {
      errors.push(`Soal No. ${questionNo}: field "explanation" harus berupa string.`);
    }

    if (!Array.isArray(q.options) || q.options.length !== 5) {
      errors.push(`Soal No. ${questionNo}: options harus berupa array tepat 5 pilihan (A–E).`);
      continue;
    }

    const normalizedOpts = [];
    const seenKeys = new Set();
    let optValid = true;

    for (let j = 0; j < q.options.length; j++) {
      const opt = q.options[j];
      if (!opt || typeof opt !== 'object') {
        errors.push(`Soal No. ${questionNo} opsi #${j + 1}: format harus object.`);
        optValid = false;
        break;
      }
      const key = String(opt.key || '').trim().toUpperCase();
      if (!OPTION_KEYS.includes(key)) {
        errors.push(`Soal No. ${questionNo}: key opsi "${opt.key}" tidak valid (harus A–E).`);
        optValid = false;
        break;
      }
      if (seenKeys.has(key)) {
        errors.push(`Soal No. ${questionNo}: key opsi "${key}" duplikat.`);
        optValid = false;
        break;
      }
      seenKeys.add(key);

      const text = String(opt.text ?? '').trim();
      const svg = typeof opt.svg === 'string' && opt.svg.trim() ? opt.svg.trim() : null;
      if (!text && !svg) {
        errors.push(`Soal No. ${questionNo} opsi ${key}: minimal memiliki text atau svg.`);
        optValid = false;
        break;
      }

      const score = Number(opt.score);
      if (!Number.isInteger(score)) {
        errors.push(`Soal No. ${questionNo} opsi ${key}: score harus bilangan bulat.`);
        optValid = false;
        break;
      }

      normalizedOpts.push({ key, text, svg, score });
    }

    if (!optValid) continue;

    // Pastikan urutan A..E konsisten saat disimpan
    normalizedOpts.sort((a, b) => OPTION_KEYS.indexOf(a.key) - OPTION_KEYS.indexOf(b.key));
    if (OPTION_KEYS.some((k, idx) => normalizedOpts[idx]?.key !== k)) {
      errors.push(`Soal No. ${questionNo}: key opsi harus lengkap A, B, C, D, dan E.`);
      continue;
    }

    let derivedCorrectKey = null;
    if (subtest === 'TWK' || subtest === 'TIU') {
      const fiveOpts = normalizedOpts.filter((o) => o.score === 5);
      const zeroOpts = normalizedOpts.filter((o) => o.score === 0);
      if (fiveOpts.length !== 1 || zeroOpts.length !== 4) {
        errors.push(`Soal No. ${questionNo} (${subtest}): wajib tepat 1 opsi bernilai 5 dan 4 opsi bernilai 0.`);
        continue;
      }
      derivedCorrectKey = fiveOpts[0].key;
    } else {
      const sortedScores = normalizedOpts.map((o) => o.score).slice().sort((a, b) => a - b);
      if (sortedScores.join(',') !== '1,2,3,4,5') {
        errors.push(`Soal No. ${questionNo} (TKP): skor 5 opsi harus berupa permutasi [1, 2, 3, 4, 5].`);
        continue;
      }
      derivedCorrectKey = normalizedOpts.find((o) => o.score === 5).key;
    }

    if (q.correct_key !== undefined && q.correct_key !== null && String(q.correct_key).trim() !== '') {
      const givenKey = String(q.correct_key).trim().toUpperCase();
      if (givenKey !== derivedCorrectKey) {
        errors.push(
          `Soal No. ${questionNo}: correct_key ("${givenKey}") tidak cocok dengan opsi bernilai 5 ("${derivedCorrectKey}").`
        );
        continue;
      }
    }

    normalizedQuestions.push({
      question_no: questionNo,
      subtest,
      subtopic: String(q.subtopic || 'Umum').trim() || 'Umum',
      stem,
      media_svg: typeof q.media_svg === 'string' && q.media_svg.trim() ? q.media_svg.trim() : null,
      options: normalizedOpts,
      correct_key: derivedCorrectKey,
      explanation: explanation || 'Belum ada pembahasan.',
      difficulty: ['mudah', 'sedang', 'sulit'].includes(String(q.difficulty || '').toLowerCase())
        ? String(q.difficulty).toLowerCase()
        : 'sedang',
    });

    stats.total += 1;
    stats[subtest] += 1;
  }

  if (!allowPartial) {
    for (let no = 1; no <= SKD_RULES.totalQuestions; no++) {
      if (!seenNos.has(no)) {
        errors.push(`Nomor soal wajib ${no} tidak ditemukan.`);
        if (errors.length >= 25) break;
      }
    }
    if (stats.TWK !== 30 || stats.TIU !== 35 || stats.TKP !== 45) {
      errors.push(`Komposisi harus 30 TWK, 35 TIU, 45 TKP (ditemukan TWK=${stats.TWK}, TIU=${stats.TIU}, TKP=${stats.TKP}).`);
    }
  }

  normalizedQuestions.sort((a, b) => a.question_no - b.question_no);

  return {
    valid: errors.length === 0,
    errors,
    normalizedQuestions,
    stats,
  };
}
