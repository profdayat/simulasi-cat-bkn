import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OPTION_KEYS, validatePackagePayload } from '../src/rules.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const EXPECTED_SUBTOPICS = {
  TWK: {
    'Bahasa Indonesia': 5,
    Nasionalisme: 6,
    Integritas: 6,
    'Bela Negara': 6,
    'Empat Konsensus Kebangsaan': 7,
  },
  TIU: {
    Silogisme: 4,
    'Penalaran Induktif': 4,
    'Penalaran Analitis': 4,
    Berhitung: 3,
    'Deret Angka': 4,
    'Perbandingan Kuantitatif': 4,
    'Soal Cerita': 4,
    'Figural: Analogi': 2,
    'Figural: Serial': 3,
    'Figural: Penalaran Matriks': 3,
  },
  TKP: {
    'Pelayanan Publik': 8,
    'Jejaring Kerja': 7,
    'Sosial Budaya': 7,
    'Adaptasi terhadap Perkembangan TIK': 8,
    Profesionalisme: 7,
    'Anti Radikalisme': 8,
  },
};

const OBSOLETE_2024_SUBTOPICS = new Set([
  'Analogi Verbal',
  'Pilar Negara',
  'Bahasa Negara',
  'Teknologi Informasi & Komunikasi',
  'Figural',
  'Berhitung Cepat',
]);

const OBSOLETE_2024_PATTERNS = [
  { label: 'Referensi FR 2024', re: /FR\s+(TWK\s+|TIU\s+|TKP\s+)?2024/i },
  { label: 'Referensi KepmenPANRB 321/2024', re: /321\s*\/\s*2024|321\s+Tahun\s+2024/i },
  { label: 'Analogi kata A:B=C:D', re: /=\s*\.{3,}\s*:\s*\.{3,}/ },
  { label: 'Ketidaksamaan gambar', re: /Gambar manakah yang BERBEDA/i },
  { label: 'Ketidaksamaan gambar pola', re: /TIDAK mengikuti pola tersebut/i },
  { label: 'Ketidaksamaan gambar kaidah', re: /TIDAK memenuhi kaidah tersebut/i },
  { label: 'Jaring-jaring kubus', re: /jaring-jaring kubus/i },
  { label: 'Barisan huruf di Deret Angka', re: /barisan huruf/i },
];

const FIGURAL_SUBTOPICS_2026 = new Set([
  'Figural: Analogi',
  'Figural: Serial',
  'Figural: Penalaran Matriks',
]);

const BANNED_TKP_PHRASES = [
  'masa bodoh',
  'tidak peduli sama sekali',
  'pulang saja',
  'memaki',
  'marah-marah',
  'cuek saja',
  'bodo amat',
];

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

function checkSvgString(svg, contextLabel, failures) {
  const s = String(svg || '').trim();
  if (!s.startsWith('<svg')) {
    failures.push(`${contextLabel}: SVG harus diawali <svg.`);
    return;
  }
  if (!/viewBox\s*=\s*"/i.test(s) || !/\bwidth\s*=\s*"/i.test(s) || !/\bheight\s*=\s*"/i.test(s)) {
    failures.push(`${contextLabel}: SVG wajib memiliki atribut viewBox, width, dan height.`);
  }
  if (/on[a-z]+\s*=|javascript:|xlink:href|\bhref\s*=/i.test(s)) {
    failures.push(`${contextLabel}: SVG mengandung atribut terlarang (on*/href/javascript).`);
  }
  // Cek tag yang diizinkan oleh sanitizeSvg() dan validasi kesetimbangan tag XML dasar
  const stack = [];
  const tagRe = /<(\/?)([a-zA-Z0-9:-]+)([^>]*)>/g;
  let match;
  while ((match = tagRe.exec(s)) !== null) {
    const isClose = match[1] === '/';
    const tag = match[2].toLowerCase();
    const attrs = match[3] || '';
    const selfClose = /\/\s*$/.test(attrs);
    if (!ALLOWED_SVG_TAGS.has(tag)) {
      failures.push(`${contextLabel}: tag SVG tidak diizinkan "<${tag}>" (akan dibuang oleh sanitizeSvg).`);
    }
    if (!isClose && !selfClose) {
      stack.push(tag);
    } else if (isClose) {
      const top = stack.pop();
      if (top !== tag) {
        failures.push(`${contextLabel}: tag SVG tidak seimbang (menutup </${tag}> saat terbuka <${top}>).`);
        break;
      }
    }
  }
  if (stack.length > 0) {
    failures.push(`${contextLabel}: masih ada tag SVG belum ditutup: ${stack.join(', ')}.`);
  }
  // Cek karakter '&' telanjang yang belum di-escape sebagai entity XML
  const bareAmp = s.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, '');
  if (bareAmp.includes('&')) {
    failures.push(`${contextLabel}: terdapat karakter '&' belum di-escape (&amp;) yang memicu XML parsererror.`);
  }
}

function tokenizeWords(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );
}

function jaccardSimilarity(setA, setB) {
  if (setA.size === 0 || setB.size === 0) return 0;
  let inter = 0;
  for (const w of setA) {
    if (setB.has(w)) inter += 1;
  }
  return inter / (setA.size + setB.size - inter);
}

function countMap(items) {
  const m = Object.fromEntries(OPTION_KEYS.map((k) => [k, 0]));
  for (const q of items) m[q.correct_key] = (m[q.correct_key] || 0) + 1;
  return m;
}

function parseCliArgs(argv) {
  let pkgPath = null;
  let comparePath = null;
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--compare' && argv[i + 1]) {
      comparePath = path.resolve(argv[++i]);
    } else if (!token.startsWith('--') && !pkgPath) {
      pkgPath = path.resolve(token);
    }
  }
  return {
    pkgPath: pkgPath || path.join(ROOT_DIR, 'data', 'banks', 'skd-cpns', 'paket-1', 'paket-1.json'),
    comparePath,
  };
}

function main() {
  const { pkgPath, comparePath } = parseCliArgs(process.argv.slice(2));

  const raw = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const failures = [];
  const warnings = [];

  // Gate 1: Core validator rules.js
  const val = validatePackagePayload(raw);
  if (!val.valid) {
    failures.push(...val.errors.map((e) => `[rules.js] ${e}`));
  }

  const questions = val.normalizedQuestions;
  if (questions.length !== 110) {
    failures.push(`Total soal ${questions.length} != 110.`);
  }

  // Gate 2: Distribusi subtopik
  for (const [subtest, expectedMap] of Object.entries(EXPECTED_SUBTOPICS)) {
    const subItems = questions.filter((q) => q.subtest === subtest);
    const actual = {};
    for (const q of subItems) {
      actual[q.subtopic] = (actual[q.subtopic] || 0) + 1;
    }
    for (const [topic, expCount] of Object.entries(expectedMap)) {
      if ((actual[topic] || 0) !== expCount) {
        failures.push(`[Subtopik ${subtest}] "${topic}" diharapkan ${expCount}, ditemukan ${actual[topic] || 0}.`);
      }
    }
    for (const topic of Object.keys(actual)) {
      if (!(topic in expectedMap)) {
        failures.push(`[Subtopik ${subtest}] Subtopik di luar blueprint: "${topic}" (${actual[topic]} soal).`);
      }
    }
  }

  // Gate 3: Keseimbangan kunci A–E dan maks berurutan
  const twk = questions.filter((q) => q.subtest === 'TWK');
  const tiu = questions.filter((q) => q.subtest === 'TIU');
  const tkp = questions.filter((q) => q.subtest === 'TKP');

  const twkKeys = countMap(twk);
  const tiuKeys = countMap(tiu);
  const tkpKeys = countMap(tkp);

  for (const k of OPTION_KEYS) {
    if (twkKeys[k] < 4 || twkKeys[k] > 8) failures.push(`[Key TWK] Huruf ${k}=${twkKeys[k]} di luar rentang 4..8.`);
    if (tiuKeys[k] < 5 || tiuKeys[k] > 9) failures.push(`[Key TIU] Huruf ${k}=${tiuKeys[k]} di luar rentang 5..9.`);
    if (tkpKeys[k] < 7 || tkpKeys[k] > 11) failures.push(`[Key TKP] Huruf ${k}=${tkpKeys[k]} di luar rentang 7..11.`);
  }

  let maxRun = 1;
  let curRun = 1;
  for (let i = 1; i < questions.length; i++) {
    if (questions[i].correct_key === questions[i - 1].correct_key) {
      curRun += 1;
      if (curRun > maxRun) maxRun = curRun;
    } else {
      curRun = 1;
    }
  }
  if (maxRun > 3) {
    failures.push(`[Run Kunci] Ditemukan ${maxRun} kunci berturut-turut sama (maks 3).`);
  }

  // Gate 4: TKP anti-length bias & anti-karikatur
  let tkpFiveLongestCount = 0;
  let sumLen5 = 0;
  let sumLen4 = 0;
  for (const q of tkp) {
    const lens = q.options.map((o) => o.text.length);
    const maxLen = Math.max(...lens);
    const opt5 = q.options.find((o) => o.score === 5);
    const opt4 = q.options.find((o) => o.score === 4);
    sumLen5 += opt5.text.length;
    sumLen4 += opt4.text.length;
    if (opt5.text.length === maxLen) {
      tkpFiveLongestCount += 1;
    }
    for (const o of q.options) {
      const low = o.text.toLowerCase();
      for (const bad of BANNED_TKP_PHRASES) {
        if (low.includes(bad)) {
          failures.push(`[TKP Karikatur No. ${q.question_no}] Opsi ${o.key} memuat frasa terlarang "${bad}".`);
        }
      }
    }
  }
  const ratio5Longest = tkp.length ? tkpFiveLongestCount / tkp.length : 0;
  const lenRatio54 = sumLen4 ? sumLen5 / sumLen4 : 1;
  if (ratio5Longest > 0.42) {
    failures.push(
      `[TKP Bias Panjang] Skor 5 menjadi opsi terpanjang pada ${(ratio5Longest * 100).toFixed(1)}% soal (maks 42%).`
    );
  }
  if (lenRatio54 < 0.85 || lenRatio54 > 1.2) {
    failures.push(`[TKP Rasio Panjang] avgLen(5)/avgLen(4) = ${lenRatio54.toFixed(3)} di luar [0.85, 1.20].`);
  }

  // Gate 5: Uniqueness antar-stem & antar-opsi
  const tokenSets = questions.map((q) => ({ no: q.question_no, set: tokenizeWords(q.stem) }));
  let maxJaccard = 0;
  let maxPair = '';
  for (let i = 0; i < tokenSets.length; i++) {
    for (let j = i + 1; j < tokenSets.length; j++) {
      const sim = jaccardSimilarity(tokenSets[i].set, tokenSets[j].set);
      if (sim > maxJaccard) {
        maxJaccard = sim;
        maxPair = `${tokenSets[i].no} vs ${tokenSets[j].no}`;
      }
      if (sim >= 0.55) {
        failures.push(`[Duplikasi Stem] Soal ${tokenSets[i].no} & ${tokenSets[j].no} terlalu mirip (Jaccard=${sim.toFixed(2)}).`);
      }
    }
  }

  for (const q of questions) {
    const optSignatures = new Set(q.options.map((o) => `${o.text.trim()}||${(o.svg || '').trim()}`));
    if (optSignatures.size !== 5) {
      failures.push(`[Opsi Duplikat] Soal No. ${q.question_no} memiliki opsi identik.`);
    }
  }

  // Gate 6: Validasi SVG ketat
  let svgCount = 0;
  for (const q of questions) {
    if (q.media_svg) {
      svgCount += 1;
      checkSvgString(q.media_svg, `Soal No. ${q.question_no} media_svg`, failures);
    }
    for (const o of q.options) {
      if (o.svg) {
        svgCount += 1;
        checkSvgString(o.svg, `Soal No. ${q.question_no} opsi ${o.key}`, failures);
      }
    }
  }

  // Gate 7: Sebaran kesulitan
  const diffCounts = { mudah: 0, sedang: 0, sulit: 0 };
  for (const q of questions) {
    diffCounts[q.difficulty] = (diffCounts[q.difficulty] || 0) + 1;
  }
  if (diffCounts.mudah < 20 || diffCounts.mudah > 38) {
    failures.push(`[Kesulitan] mudah=${diffCounts.mudah} di luar 20..38.`);
  }
  if (diffCounts.sedang < 45 || diffCounts.sedang > 66) {
    failures.push(`[Kesulitan] sedang=${diffCounts.sedang} di luar 45..66.`);
  }
  if (diffCounts.sulit < 18 || diffCounts.sulit > 34) {
    failures.push(`[Kesulitan] sulit=${diffCounts.sulit} di luar 18..34.`);
  }

  // Gate 8: Mutu pembahasan
  for (const q of questions) {
    if (!q.explanation || q.explanation.length < 80) {
      failures.push(`[Pembahasan] Soal No. ${q.question_no} pembahasan terlalu singkat (<80 karakter).`);
    }
    if (q.subtest === 'TKP' && !/Urutan bobot:/i.test(q.explanation)) {
      failures.push(`[Pembahasan TKP] Soal No. ${q.question_no} tidak mencantumkan "Urutan bobot:".`);
    }
  }

  // Gate 9: Pemeriksaan keunikan lintas paket (--compare)
  let maxCrossJaccard = null;
  let maxCrossPair = '';
  if (comparePath) {
    const compRaw = JSON.parse(fs.readFileSync(comparePath, 'utf8'));
    const compQuestions = Array.isArray(compRaw) ? compRaw : compRaw.questions || [];
    const compSets = compQuestions.map((cq) => ({
      no: cq.question_no,
      set: tokenizeWords(cq.stem),
    }));
    maxCrossJaccard = 0;
    for (const cur of tokenSets) {
      for (const cmp of compSets) {
        const sim = jaccardSimilarity(cur.set, cmp.set);
        if (sim > maxCrossJaccard) {
          maxCrossJaccard = sim;
          maxCrossPair = `${cur.no} vs pembanding-${cmp.no}`;
        }
        if (sim >= 0.45) {
          failures.push(
            `[Lintas Paket] Soal No. ${cur.no} terlalu mirip dengan pembanding No. ${cmp.no} (Jaccard=${sim.toFixed(2)} >= 0.45).`
          );
        }
      }
    }
  }

  // Gate 10: Kepatuhan Kisi-Kisi 2026 (Anti-Regresi 2024)
  for (const q of questions) {
    if (OBSOLETE_2024_SUBTOPICS.has(q.subtopic)) {
      failures.push(`[Gate 10 / Kisi-Kisi 2026] Soal No. ${q.question_no} masih memakai subtopik lama "${q.subtopic}".`);
    }
    const textToScan = `${q.stem}\n${q.explanation}`;
    for (const pat of OBSOLETE_2024_PATTERNS) {
      if (pat.re.test(textToScan)) {
        failures.push(`[Gate 10 / Anti-Regresi 2024] Soal No. ${q.question_no} memuat pola usang (${pat.label}).`);
      }
    }
    if (FIGURAL_SUBTOPICS_2026.has(q.subtopic)) {
      if (!q.media_svg) {
        failures.push(`[Gate 10 / Figural SVG] Soal No. ${q.question_no} (${q.subtopic}) wajib memiliki media_svg.`);
      }
      if (!q.options.every((o) => Boolean(o.svg))) {
        failures.push(`[Gate 10 / Figural SVG] Soal No. ${q.question_no} (${q.subtopic}) wajib memiliki SVG pada semua opsi A–E.`);
      }
    }
  }

  console.log('=== LAPORAN QA PAKET SKD ===');
  console.log(`Berkas       : ${path.relative(ROOT_DIR, pkgPath)}`);
  if (comparePath) {
    console.log(`Pembanding   : ${path.relative(ROOT_DIR, comparePath)}`);
  }
  console.log(`Total Soal   : ${questions.length} (TWK=${twk.length}, TIU=${tiu.length}, TKP=${tkp.length})`);
  console.log(`Kunci TWK    : ${JSON.stringify(twkKeys)}`);
  console.log(`Kunci TIU    : ${JSON.stringify(tiuKeys)}`);
  console.log(`Kunci TKP(5) : ${JSON.stringify(tkpKeys)}`);
  console.log(`Run Terpanjang: ${maxRun}`);
  console.log(`TKP Skor-5 Terpanjang: ${tkpFiveLongestCount}/${tkp.length} (${(ratio5Longest * 100).toFixed(1)}%), rasio 5/4=${lenRatio54.toFixed(3)}`);
  console.log(`Kesamaan Stem Tertinggi: ${maxJaccard.toFixed(3)} (${maxPair})`);
  if (maxCrossJaccard !== null) {
    console.log(`Kemiripan Lintas Paket : ${maxCrossJaccard.toFixed(3)} (${maxCrossPair})`);
  }
  console.log(`Total SVG    : ${svgCount}`);
  console.log(`Kesulitan    : ${JSON.stringify(diffCounts)}`);

  if (warnings.length) {
    console.warn(`Peringatan (${warnings.length}):`);
    for (const w of warnings) console.warn(`  - ${w}`);
  }

  if (failures.length > 0) {
    console.error(`\n[GAGAL] Ditemukan ${failures.length} kegagalan QA:`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }

  console.log(`\n[OK] SELURUH ${comparePath ? 10 : 9} GATE QA PAKET LULUS.`);
}

main();
