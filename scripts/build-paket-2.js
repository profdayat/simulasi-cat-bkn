import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TWK_QUESTIONS } from '../data/banks/skd-cpns/paket-2/twk.js';
import { TIU_VERBAL_QUESTIONS } from '../data/banks/skd-cpns/paket-2/tiu-verbal.js';
import { TIU_NUMERIK_QUESTIONS } from '../data/banks/skd-cpns/paket-2/tiu-numerik.js';
import { TIU_FIGURAL_QUESTIONS } from '../data/banks/skd-cpns/paket-2/tiu-figural.js';
import { TKP_PART1_QUESTIONS } from '../data/banks/skd-cpns/paket-2/tkp-part1.js';
import { TKP_PART2_QUESTIONS } from '../data/banks/skd-cpns/paket-2/tkp-part2.js';
import { validatePackagePayload } from '../src/rules.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithSeed(items, seed) {
  const arr = items.slice();
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function maxConsecutive(items, field) {
  if (!items.length) return 0;
  let best = 1;
  let cur = 1;
  for (let i = 1; i < items.length; i++) {
    if (items[i][field] === items[i - 1][field]) {
      cur += 1;
      if (cur > best) best = cur;
    } else {
      cur = 1;
    }
  }
  return best;
}

function pickCleanShuffle(items, baseSeed, maxTopicRun = 1, maxKeyRun = 2) {
  for (let offset = 0; offset < 50000; offset++) {
    const candidate = shuffleWithSeed(items, baseSeed + offset);
    if (maxConsecutive(candidate, 'subtopic') <= maxTopicRun && maxConsecutive(candidate, 'correct_key') <= maxKeyRun) {
      return { items: candidate, seed: baseSeed + offset };
    }
  }
  for (let offset = 0; offset < 50000; offset++) {
    const candidate = shuffleWithSeed(items, baseSeed + offset);
    if (maxConsecutive(candidate, 'subtopic') <= 2 && maxConsecutive(candidate, 'correct_key') <= 3) {
      return { items: candidate, seed: baseSeed + offset };
    }
  }
  throw new Error(`Tidak ditemukan seed pengacakan bersih mulai seed=${baseSeed}`);
}

function main() {
  const twkPick = pickCleanShuffle(TWK_QUESTIONS, 302401, 1, 2);
  const tiuRaw = [...TIU_VERBAL_QUESTIONS, ...TIU_NUMERIK_QUESTIONS, ...TIU_FIGURAL_QUESTIONS];
  const tiuPick = pickCleanShuffle(tiuRaw, 302402, 1, 2);
  const tkpRaw = [...TKP_PART1_QUESTIONS, ...TKP_PART2_QUESTIONS];
  const tkpPick = pickCleanShuffle(tkpRaw, 302403, 1, 2);

  const combined = [
    ...twkPick.items.map((q, i) => ({ ...q, question_no: 1 + i })),
    ...tiuPick.items.map((q, i) => ({ ...q, question_no: 31 + i })),
    ...tkpPick.items.map((q, i) => ({ ...q, question_no: 66 + i })),
  ];

  const overallMaxKeyRun = maxConsecutive(combined, 'correct_key');
  if (overallMaxKeyRun > 3) {
    throw new Error(`Run kunci lintas batas terlalu panjang: ${overallMaxKeyRun}`);
  }

  const pkgPayload = {
    bank: 'skd-cpns',
    code: 'paket-2',
    title: 'Paket 2',
    description:
      'Paket Try Out SKD 2 — Prediksi HOTS SKD 2026 (30 TWK Penalaran Kasus, 35 TIU: Induktif/3-Data/Matriks AND-XOR-Rotasi, 45 TKP sesuai KepmenPANRB No. 674/2026).',
    version: '2.0.0',
    questions: combined,
  };

  const validation = validatePackagePayload(pkgPayload);
  if (!validation.valid) {
    console.error(`[GAGAL] Build Paket 2 gagal validasi (${validation.errors.length} error):`);
    for (const err of validation.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  pkgPayload.questions = validation.normalizedQuestions;

  const outPath = path.join(ROOT_DIR, 'data', 'banks', 'skd-cpns', 'paket-2', 'paket-2.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(pkgPayload, null, 2)}\n`, 'utf8');

  console.log(
    `[OK] Paket 2 berhasil dibangun (shuffled per subtes; seed TWK=${twkPick.seed}, TIU=${tiuPick.seed}, TKP=${tkpPick.seed}) -> ${path.relative(ROOT_DIR, outPath)}`
  );
  console.log(
    `     Total=${validation.stats.total} (TWK=${validation.stats.TWK}, TIU=${validation.stats.TIU}, TKP=${validation.stats.TKP}), maxKeyRun=${overallMaxKeyRun}`
  );
  console.log(`     Sampel 8 subtopik awal TWK (1–8)   : ${combined.slice(0, 8).map((q) => q.subtopic).join(' | ')}`);
  console.log(`     Sampel 8 subtopik awal TIU (31–38) : ${combined.slice(30, 38).map((q) => q.subtopic).join(' | ')}`);
  console.log(`     Sampel 8 subtopik awal TKP (66–73) : ${combined.slice(65, 73).map((q) => q.subtopic).join(' | ')}`);
}

main();
