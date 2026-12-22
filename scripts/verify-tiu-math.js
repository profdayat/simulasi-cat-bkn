import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Q62_SERIAL_OPTS,
  Q62_SERIAL_PANELS,
  Q63_MATRIX_SPEC,
  Q64_ARITH_MATRIX,
  Q64_ARITH_OPTS,
  Q65_COMPASS_MATRIX,
  Q65_COMPASS_OPTS,
} from '../data/banks/skd-cpns/paket-1/tiu-figural.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function permute(arr) {
  if (arr.length <= 1) return [arr];
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    const rest = arr.slice(0, i).concat(arr.slice(i + 1));
    for (const tail of permute(rest)) {
      out.push([arr[i], ...tail]);
    }
  }
  return out;
}

function findByStem(questions, stemSnippet) {
  const matches = questions.filter((q) => q.stem.includes(stemSnippet));
  assert.equal(
    matches.length,
    1,
    `Diharapkan tepat 1 soal memuat "${stemSnippet}", ditemukan ${matches.length}`
  );
  const q = matches[0];
  assert.equal(q.subtest, 'TIU', `Soal "${stemSnippet}" harus berada di TIU`);
  assert.ok(
    q.question_no >= 31 && q.question_no <= 65,
    `Nomor soal TIU "${stemSnippet}" (${q.question_no}) di luar 31..65`
  );
  return q;
}

function assertByStem(questions, stemSnippet, expectedKey) {
  const q = findByStem(questions, stemSnippet);
  assert.equal(
    q.correct_key,
    expectedKey,
    `Kunci soal No. ${q.question_no} ("${stemSnippet}") diharapkan ${expectedKey}, ditemukan ${q.correct_key}`
  );
  return q;
}

function verifyInduktif(questions) {
  const q31 = assertByStem(questions, 'Setelah Kabupaten A mengintegrasikan loket perizinan satu pintu', 'C');
  assert.equal(q31.subtopic, 'Penalaran Induktif');

  const q32 = assertByStem(questions, 'Setiap musim kemarau panjang disertai penurunan tutupan vegetasi', 'A');
  assert.equal(q32.subtopic, 'Penalaran Induktif');

  const q33 = assertByStem(questions, 'kelompok pemusik virtuoso yang memainkan instrumen masing-masing', 'E');
  assert.equal(q33.subtopic, 'Penalaran Induktif');

  const q34 = assertByStem(questions, 'Audit internal terhadap jadwal pelaksanaan proyek fisik pemerintah daerah', 'D');
  assert.equal(q34.subtopic, 'Penalaran Induktif');

  console.log('  [OK] TIU Penalaran Induktif (4 soal) terverifikasi.');
}

function verifySilogisme(questions) {
  assertByStem(questions, 'Damar hadir mengikuti ujian SKD sesuai jadwal', 'B');
  let q35Witness = 0;
  for (const A of [false, true]) {
    for (const B of [false, true]) {
      for (const C of [false, true]) {
        const p1 = !(A && B) || C;
        const p2 = B && !C;
        if (p1 && p2) {
          q35Witness += 1;
          assert.equal(A, false, 'Silogisme Damar: A wajib false');
        }
      }
    }
  }
  assert.equal(q35Witness, 1, 'Silogisme Damar harus memiliki tepat satu valuasi konsisten');

  assertByStem(questions, 'Sebagian pegawai Direktorat Perencanaan adalah analis data', 'E');
  const domainB = [
    { P: true, S: true, V: true },
    { P: true, S: false, V: false },
    { P: false, S: true, V: true },
  ];
  assert.ok(domainB.every((x) => !x.S || x.V));
  assert.ok(domainB.some((x) => x.P && x.S));
  assert.ok(domainB.some((x) => x.P && x.V));
  assert.ok(!domainB.every((x) => !x.P || x.V));

  assertByStem(questions, 'Bima yang berstatus peserta diklat tidak mengenakan jaket almamater', 'A');
  let q37Witness = 0;
  for (const P of [false, true]) {
    for (const A of [false, true]) {
      const D = true;
      const J = false;
      const p1 = !D || P || J;
      const p2 = !(D && P) || A;
      if (p1 && p2) {
        q37Witness += 1;
        assert.equal(A, true, 'Silogisme Bima: A wajib true');
      }
    }
  }
  assert.equal(q37Witness, 1);

  assertByStem(questions, 'renovasi ruang pelayanan dimulai sebelum akhir triwulan', 'C');
  const models38 = [];
  for (const A of [false, true]) {
    for (const L of [false, true]) {
      for (const K of [false, true]) {
        const R = false;
        const p1 = !(A && L) || K;
        const p2 = !K || R;
        if (p1 && p2) {
          models38.push({ A, L, K, R });
          assert.equal(!A || !L, true);
        }
      }
    }
  }
  assert.equal(models38.length, 3);

  console.log('  [OK] TIU Silogisme (4 soal) terverifikasi secara formal.');
}

function verifyAnalitis(questions) {
  assertByStem(questions, 'Andi, Bima, Citra, Dira, dan Eka', 'D');
  const names39 = ['Andi', 'Bima', 'Citra', 'Dira', 'Eka'];
  const valid39 = permute(names39).filter((order) => {
    const pA = order.indexOf('Andi');
    const pB = order.indexOf('Bima');
    const pC = order.indexOf('Citra');
    const pD = order.indexOf('Dira');
    const pE = order.indexOf('Eka');
    return pA < pB && pB < pC && pD === pE + 1 && pC !== 4;
  });
  assert.equal(valid39.length, 1);
  assert.equal(valid39[0][3], 'Eka');

  assertByStem(questions, 'Fajar, Gita, Hadi, Intan, Jaka, dan Kiki', 'B');
  const others40 = ['Gita', 'Hadi', 'Intan', 'Jaka', 'Kiki'];
  for (const rightOffset of [-1, 1]) {
    const leftOffset = -rightOffset;
    const valid40 = permute(others40)
      .map((rest) => ['Fajar', ...rest])
      .filter((ring) => {
        const idx = (name) => ring.indexOf(name);
        const mod6 = (n) => ((n % 6) + 6) % 6;
        return (
          idx('Gita') === mod6(idx('Fajar') + 3) &&
          idx('Hadi') === mod6(idx('Fajar') + rightOffset) &&
          idx('Intan') === mod6(idx('Gita') + leftOffset) &&
          idx('Jaka') !== mod6(idx('Gita') + 1) &&
          idx('Jaka') !== mod6(idx('Gita') + 5)
        );
      });
    assert.equal(valid40.length, 1);
    const ring = valid40[0];
    assert.equal(ring[(ring.indexOf('Jaka') + 3) % 6], 'Intan');
  }

  assertByStem(questions, 'Audit, Bimtek, Evaluasi, Konsolidasi, dan Sosialisasi', 'A');
  const tasks41 = ['Audit', 'Bimtek', 'Evaluasi', 'Konsolidasi', 'Sosialisasi'];
  const valid41 = permute(tasks41).filter((sched) => {
    const day = (t) => sched.indexOf(t);
    return (
      day('Evaluasi') + 1 === day('Konsolidasi') &&
      day('Bimtek') < day('Audit') &&
      day('Bimtek') !== 0 &&
      day('Sosialisasi') === 2
    );
  });
  assert.equal(valid41.length, 1);
  assert.equal(valid41[0][3], 'Bimtek');

  assertByStem(questions, 'Laras, Mita, Nanda, Oki, Putra, dan Qori', 'E');
  const cand42 = ['Laras', 'Mita', 'Nanda', 'Oki', 'Putra', 'Qori'];
  const validTeams42 = [];
  for (let mask = 0; mask < (1 << cand42.length); mask++) {
    const picked = new Set(cand42.filter((_, idx) => (mask & (1 << idx)) !== 0));
    if (picked.size !== 4) continue;
    const has = (name) => picked.has(name);
    if ((!has('Laras') || has('Mita')) && !(has('Nanda') && has('Oki')) && (has('Putra') || has('Qori')) && has('Oki')) {
      validTeams42.push(picked);
    }
  }
  assert.equal(validTeams42.length, 3);
  assert.ok(validTeams42.every((t) => t.has('Mita')));

  console.log('  [OK] TIU Penalaran Analitis (4 soal) terverifikasi secara lengkap.');
}

function parseIndoNumber(str) {
  const cleaned = String(str).replace(/[^\d,-]/g, '').replace(',', '.');
  return Number(cleaned);
}

function verifyNumerik(questions) {
  const q43 = assertByStem(questions, '3 1/2 × 0,8 + 7/10 ÷ 0,175', 'C');
  assert.ok(Math.abs(parseIndoNumber(q43.options.find((o) => o.key === 'C').text) - (3.5 * 0.8 + 0.7 / 0.175)) < 1e-9);

  const q44 = assertByStem(questions, '(475² − 325²) ÷ 160', 'D');
  assert.equal(parseIndoNumber(q44.options.find((o) => o.key === 'D').text), (475 ** 2 - 325 ** 2) / 160 + 0.15 * 400);

  const q45 = assertByStem(questions, 'p = √196 + √225', 'A');
  assert.equal(parseIndoNumber(q45.options.find((o) => o.key === 'A').text), 2 * (14 + 15) - (27 / 9 + 16));

  const q46 = assertByStem(questions, '4, 7, 13, 22, 34, 49', 'E');
  const s46 = [4];
  for (let k = 1; k <= 6; k++) s46.push(s46[s46.length - 1] + 3 * k);
  assert.deepEqual(s46, [4, 7, 13, 22, 34, 49, 67]);
  assert.equal(q46.options.find((o) => o.key === 'E').text, '67');

  const q47 = assertByStem(questions, '5, 48, 10, 42, 20, 36', 'C');
  assert.equal(q47.options.find((o) => o.key === 'C').text, `${20 * 2}, ${36 - 6}`);

  const q48 = assertByStem(questions, '4, 9, 17, 35, 69', 'D');
  const s48 = [4];
  for (let i = 0; i < 5; i++) {
    s48.push(i % 2 === 0 ? s48[s48.length - 1] * 2 + 1 : s48[s48.length - 1] * 2 - 1);
  }
  assert.deepEqual(s48, [4, 9, 17, 35, 69, 139]);
  assert.equal(q48.options.find((o) => o.key === 'D').text, '139');

  const q49 = assertByStem(questions, '8, 8, 12, 24, 60', 'B');
  let t49 = 8;
  const s49 = [t49];
  for (const mult of [1, 1.5, 2, 2.5, 3]) {
    t49 *= mult;
    s49.push(t49);
  }
  assert.deepEqual(s49, [8, 8, 12, 24, 60, 180]);
  assert.equal(q49.options.find((o) => o.key === 'B').text, '180');

  assertByStem(questions, 'X = 5/8 + 0,25 dan Y = 4/5 − 0,15', 'A');
  assert.ok(5 / 8 + 0.25 > 4 / 5 - 0.15);

  assertByStem(questions, 'P = 37,5% × 192', 'E');
  const P51 = 0.375 * 192;
  const Q51 = (4 / 7) * 119;
  const R51 = Math.sqrt(196) * 5 + 5;
  assert.equal(P51, 72);
  assert.equal(Q51, 68);
  assert.equal(R51, 75);
  assert.ok(R51 > P51 && P51 > Q51);

  assertByStem(questions, 'X : Y = 3 : 4 dan Y : Z = 2 : 5', 'B');
  const part52 = 102 / (3 + 4 + 10);
  const X52 = 3 * part52;
  const Y52 = 4 * part52;
  const Z52 = 10 * part52;
  assert.equal(X52, 18);
  assert.equal(Y52, 24);
  assert.equal(Z52, 60);
  assert.equal(Z52 - Y52, 2 * X52);
  assert.ok(!(X52 + Y52 > Z52) && 3 * X52 !== Z52 && !(Y52 - X52 > Z52 - Y52));

  assertByStem(questions, 'p² = 25', 'C');
  const only1 = [];
  const only2 = new Set();
  const both12 = [];
  for (let p = -10; p <= 10; p++) {
    if (p * p === 25) only1.push(p);
    for (let q = -20; q <= 30; q++) {
      if (p + q === 12 && q > 10) {
        only2.add(p);
        if (p * p === 25) both12.push({ p, q });
      }
    }
  }
  assert.deepEqual(only1, [-5, 5]);
  assert.ok(only2.size > 1);
  assert.deepEqual(both12, [{ p: -5, q: 17 }]);

  assertByStem(questions, 'kinerja lima tim loket pelayanan publik', 'D');
  const rows54 = [
    { name: 'Tim P', done: 150, staff: 5, hrs: 6, err: 6 },
    { name: 'Tim Q', done: 220, staff: 5, hrs: 8, err: 20 },
    { name: 'Tim R', done: 192, staff: 5, hrs: 7, err: 10 },
    { name: 'Tim S', done: 182, staff: 4, hrs: 7, err: 14 },
    { name: 'Tim T', done: 204, staff: 6, hrs: 6, err: 6 },
  ].map((r) => ({ ...r, rate: (r.done - r.err) / (r.staff * r.hrs) }));
  const sorted54 = rows54.slice().sort((a, b) => b.rate - a.rate);
  assert.equal(sorted54[0].name, 'Tim S');
  assert.ok(sorted54[0].rate > sorted54[1].rate);

  const q55 = assertByStem(questions, 'renovasi gedung arsip daerah ditargetkan selesai dalam 40 hari', 'B');
  assert.equal((40 * 18 - 12 * 18) / (40 - 12 - 4) - 18, 3);
  assert.equal(parseIndoNumber(q55.options.find((o) => o.key === 'B').text), 3);

  const q56 = assertByStem(questions, 'Jarak kota X ke kota Y melalui jalan raya lintas provinsi adalah 292 km', 'E');
  assert.equal((292 - 0.5 * 64) / (64 + 66), 2);
  assert.ok(q56.options.find((o) => o.key === 'E').text.includes('09.30'));

  const q57 = assertByStem(questions, 'rata-rata uji kompetensi 28 peserta kelas A adalah 76,5', 'C');
  const sum57 = 30 * 77.0 - 28 * 76.5;
  assert.equal((sum57 + 6) / 2, 87);
  assert.equal(parseIndoNumber(q57.options.find((o) => o.key === 'C').text), 87);

  console.log('  [OK] TIU Numerik & Tabel (15 soal, termasuk 3-Data & Kecukupan Data) terverifikasi presisi.');
}

function verifyFigural(questions) {
  assertByStem(questions, 'Perhatikan pasangan gambar pada bagian kiri', 'D');
  assertByStem(questions, 'Amati pola perubahan pada pasangan gambar pertama', 'B');

  assertByStem(questions, 'deret kisi 3×3 berikut', 'D');
  assertByStem(questions, 'melanjutkan serial pola panah dan deretan titik', 'C');

  assertByStem(questions, 'urutan perubahan bangun, arah panah di dalam bangun', 'A');
  assert.deepEqual(Q62_SERIAL_PANELS.map((p) => p.shape), ['circle', 'diamond', 'circle', 'diamond']);
  const optA62 = Q62_SERIAL_OPTS.find((o) => o.key === 'A');
  assert.equal(optA62.shape, 'circle');
  assert.equal(optA62.arrowDeg, -90);
  assert.equal(optA62.markerPos, 'BR');
  assert.equal(
    Q62_SERIAL_OPTS.filter((o) => o.shape === 'circle' && o.arrowDeg === -90 && o.markerPos === 'BR').length,
    1
  );

  assertByStem(questions, 'matriks figural 3×3 berikut dengan saksama', 'B');
  for (let r = 0; r < 3; r++) {
    assert.equal(new Set(Q63_MATRIX_SPEC[r].map((c) => c.shape)).size, 3);
    assert.equal(new Set(Q63_MATRIX_SPEC[r].map((c) => c.fill)).size, 3);
    assert.equal(new Set(Q63_MATRIX_SPEC[r].map((c) => c.dotCorner)).size, 3);
  }
  for (let c = 0; c < 3; c++) {
    assert.equal(new Set([0, 1, 2].map((r) => Q63_MATRIX_SPEC[r][c].shape)).size, 3);
    assert.equal(new Set([0, 1, 2].map((r) => Q63_MATRIX_SPEC[r][c].fill)).size, 3);
    assert.equal(new Set([0, 1, 2].map((r) => Q63_MATRIX_SPEC[r][c].dotCorner)).size, 3);
  }

  assertByStem(questions, 'matriks gambar 3×3 berikut dari perspektif baris dan kolom', 'A');
  for (let i = 0; i < 3; i++) {
    assert.equal(Q64_ARITH_MATRIX[i][0].dotCount + Q64_ARITH_MATRIX[i][1].dotCount, Q64_ARITH_MATRIX[i][2].dotCount);
    assert.equal(Q64_ARITH_MATRIX[0][i].dotCount + Q64_ARITH_MATRIX[1][i].dotCount, Q64_ARITH_MATRIX[2][i].dotCount);
    assert.equal(new Set(Q64_ARITH_MATRIX[i].map((c) => c.outerShape)).size, 3);
    assert.equal(new Set([0, 1, 2].map((r) => Q64_ARITH_MATRIX[r][i].outerShape)).size, 3);
  }
  assert.equal(
    Q64_ARITH_OPTS.filter((o) => o.dotCount === 8 && o.outerShape === 'square').length,
    1
  );

  assertByStem(questions, 'sudut pandang arah panah, jenis bangun, dan letak kotak penanda biru', 'E');
  const normDeg = (d) => ((d % 360) + 360) % 360;
  for (let r = 0; r < 3; r++) {
    assert.equal(new Set(Q65_COMPASS_MATRIX[r].map((c) => c.shape)).size, 3);
    assert.equal(new Set(Q65_COMPASS_MATRIX[r].map((c) => c.markerPos)).size, 3);
    assert.equal(new Set([0, 1, 2].map((c) => Q65_COMPASS_MATRIX[c][r].shape)).size, 3);
    assert.equal(new Set([0, 1, 2].map((c) => Q65_COMPASS_MATRIX[c][r].markerPos)).size, 3);
    for (let c = 0; c < 3; c++) {
      assert.equal(normDeg(Q65_COMPASS_MATRIX[r][c].arrowDeg), normDeg(-90 + (r + c) * 90));
    }
  }
  assert.equal(
    Q65_COMPASS_OPTS.filter((o) => o.shape === 'diamond' && o.arrowDeg === -90 && o.markerPos === 'TL').length,
    1
  );

  console.log('  [OK] TIU Figural (8 soal: 2 Analogi, 3 Serial, 3 Matriks 3×3) lulus.');
}

function main() {
  const pkgPath = process.argv[2]
    ? path.resolve(process.argv[2])
    : path.join(ROOT_DIR, 'data', 'banks', 'skd-cpns', 'paket-1', 'paket-1.json');

  const raw = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const questions = raw.questions;

  console.log(`Menjalankan verifikasi deterministik TIU Paket 1 pada ${path.relative(ROOT_DIR, pkgPath)}...`);
  verifyInduktif(questions);
  verifySilogisme(questions);
  verifyAnalitis(questions);
  verifyNumerik(questions);
  verifyFigural(questions);
  console.log('[OK] Seluruh solver & bukti logika/matematika/matriks TIU Paket 1 LULUS.');
}

main();
