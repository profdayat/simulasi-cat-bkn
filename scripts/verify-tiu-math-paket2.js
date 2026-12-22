import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  P2_AND_MATRIX,
  P2_AND_OPTS,
  P2_DOT_SERIAL_OPTS,
  P2_DOT_SERIAL_PANELS,
  P2_ROT_MATRIX,
  P2_ROT_OPTS,
  P2_SEG_SERIAL_OPTS,
  P2_SEG_SERIAL_PANELS,
  P2_XOR_MATRIX,
} from '../data/banks/skd-cpns/paket-2/tiu-figural.js';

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
  assert.equal(matches.length, 1, `Diharapkan tepat 1 soal memuat "${stemSnippet}", ditemukan ${matches.length}`);
  const q = matches[0];
  assert.equal(q.subtest, 'TIU');
  assert.ok(q.question_no >= 31 && q.question_no <= 65);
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
  assert.equal(
    assertByStem(questions, 'Kabupaten K dan L yang membuka dasbor realisasi anggaran', 'D').subtopic,
    'Penalaran Induktif'
  );
  assert.equal(
    assertByStem(questions, 'sentra perajin alas kaki rumahan setelah muncul keluhan iritasi', 'B').subtopic,
    'Penalaran Induktif'
  );
  assert.equal(
    assertByStem(questions, 'bendungan irigasi berkapasitas besar di wilayah hilir sungai', 'A').subtopic,
    'Penalaran Induktif'
  );
  assert.equal(
    assertByStem(questions, 'empat musim angin barat terakhir memperlihatkan pola berulang', 'E').subtopic,
    'Penalaran Induktif'
  );
  console.log('  [OK] TIU Penalaran Induktif Paket 2 (4 soal) terverifikasi.');
}

function verifySilogisme(questions) {
  assertByStem(questions, 'anggaran riset daerah disahkan tepat waktu', 'C');
  const rowsEquiv = [];
  for (const P of [false, true]) {
    for (const Q of [false, true]) {
      rowsEquiv.push({
        base: !P || Q,
        optA: P || !Q,
        optB: !Q || P,
        optC: !P || Q,
        optD: P && !Q,
        optE: !Q || P,
      });
    }
  }
  assert.ok(rowsEquiv.every((r) => r.base === r.optC));
  assert.ok(rowsEquiv.some((r) => r.base !== r.optA));
  assert.ok(rowsEquiv.some((r) => r.base !== r.optB));
  assert.ok(rowsEquiv.some((r) => r.base !== r.optD));
  assert.ok(rowsEquiv.some((r) => r.base !== r.optE));

  assertByStem(questions, 'diklat investigasi mampu menyusun berita acara pemeriksaan', 'A');
  const testWorlds = [
    [{ P: true, Q: true }, { P: true, Q: true }],
    [{ P: true, Q: true }, { P: true, Q: false }],
    [{ P: true, Q: false }, { P: false, Q: true }],
  ];
  for (const world of testWorlds) {
    const orig = world.every((x) => !x.P || x.Q);
    const optA = world.some((x) => x.P && !x.Q);
    assert.equal(!orig, optA);
  }

  assertByStem(questions, 'Sinta merupakan pendaftar beasiswa riset', 'D');
  let validModels = 0;
  for (const S of [false, true]) {
    for (const B of [false, true]) {
      const R = true;
      const W = false;
      const p1 = !R || S || B;
      const p2 = !B || W;
      if (p1 && p2) {
        validModels += 1;
        assert.equal(S, true);
      }
    }
  }
  assert.equal(validModels, 1);

  assertByStem(questions, 'bahasa isyarat dasar adalah relawan tanggap darurat kota', 'B');
  const mDisjoint = [
    { U: true, I: true, R: false },
    { U: false, I: true, R: true },
  ];
  const mSubset = [
    { U: true, I: true, R: true },
    { U: false, I: false, R: true },
  ];
  for (const model of [mDisjoint, mSubset]) {
    assert.ok(model.some((x) => x.U && x.I));
    assert.ok(model.some((x) => x.I && x.R));
  }
  assert.equal(mDisjoint.some((x) => x.U && x.R), false);
  assert.equal(mSubset.some((x) => x.U && x.R), true);

  console.log('  [OK] TIU Silogisme Paket 2 (4 soal) terverifikasi secara formal.');
}

function verifyAnalitis(questions) {
  assertByStem(questions, 'Arsip, Hukum, Keuangan, Pengawasan, dan SDM', 'E');
  const floors = ['Arsip', 'Hukum', 'Keuangan', 'Pengawasan', 'SDM'];
  const validFloors = permute(floors).filter((arr) => {
    const f = (name) => arr.indexOf(name) + 1;
    return (
      f('Keuangan') === f('Arsip') + 1 &&
      f('Keuangan') < f('Hukum') &&
      f('Hukum') < 5 &&
      f('Arsip') !== 1 &&
      Math.abs(f('SDM') - f('Arsip')) !== 1
    );
  });
  assert.equal(validFloors.length, 1);
  assert.equal(validFloors[0][4], 'SDM');

  assertByStem(questions, 'Dina, Eko, Fani, Galih, Hana, dan Irfan', 'C');
  const divHeads = ['Eko', 'Fani', 'Galih', 'Hana', 'Irfan'];
  for (const leftOffset of [1, -1]) {
    const validRings = permute(divHeads)
      .map((rest) => ['Dina', ...rest])
      .filter((ring) => {
        const idx = (n) => ring.indexOf(n);
        const mod6 = (n) => ((n % 6) + 6) % 6;
        return (
          idx('Eko') === mod6(idx('Dina') + 3) &&
          idx('Fani') === mod6(idx('Dina') + leftOffset) &&
          idx('Galih') === mod6(idx('Eko') + leftOffset) &&
          idx('Hana') !== mod6(idx('Dina') + 1) &&
          idx('Hana') !== mod6(idx('Dina') + 5)
        );
      });
    assert.equal(validRings.length, 1);
    const ring = validRings[0];
    assert.equal(ring[(ring.indexOf('Irfan') + 3) % 6], 'Hana');
  }

  assertByStem(questions, 'Alpha, Beta, Cakra, Delta, Elang, dan Fajar', 'A');
  const teams = ['Alpha', 'Beta', 'Cakra', 'Delta', 'Elang', 'Fajar'];
  const validOrder = permute(teams).filter((o) => {
    const p = (n) => o.indexOf(n);
    return (
      p('Beta') === p('Alpha') + 1 &&
      p('Elang') === p('Cakra') + 2 &&
      p('Delta') < p('Alpha') &&
      p('Delta') !== 0 &&
      p('Fajar') === 5
    );
  });
  assert.equal(validOrder.length, 1);
  assert.equal(validOrder[0][0], 'Cakra');

  assertByStem(questions, 'Kerta, Lembang, Marga, Nirmala, dan Ogan', 'D');
  const kecs = ['Kerta', 'Lembang', 'Marga', 'Nirmala', 'Ogan'];
  const validRoutes = permute(kecs).filter((r) => {
    const p = (n) => r.indexOf(n);
    return (
      p('Kerta') < p('Marga') &&
      p('Marga') < p('Nirmala') &&
      p('Lembang') + 1 === p('Kerta') &&
      p('Ogan') === p('Marga') + 1 &&
      p('Nirmala') === p('Ogan') + 1
    );
  });
  assert.equal(validRoutes.length, 1);
  assert.equal(validRoutes[0][3], 'Ogan');

  console.log('  [OK] TIU Penalaran Analitis Paket 2 (4 soal) terverifikasi unik penuh.');
}

function parseIndoNumber(str) {
  const cleaned = String(str).replace(/[^\d,-]/g, '').replace(',', '.');
  return Number(cleaned);
}

function comb(n, k) {
  let num = 1;
  let den = 1;
  for (let i = 0; i < k; i++) {
    num *= n - i;
    den *= i + 1;
  }
  return num / den;
}

function verifyNumerik(questions) {
  // 3 Berhitung
  const q43 = assertByStem(questions, '4 3/4 − 1 1/2 × 1,5 + 2/5 ÷ 0,2', 'B');
  assert.ok(Math.abs(parseIndoNumber(q43.options.find((o) => o.key === 'B').text) - (4.75 - 1.5 * 1.5 + 0.4 / 0.2)) < 1e-9);

  const q44 = assertByStem(questions, '(18 × 27 + 18 × 23) ÷ 25', 'E');
  assert.equal(parseIndoNumber(q44.options.find((o) => o.key === 'E').text), (18 * 27 + 18 * 23) / 25 + (35 ** 2 - 25 ** 2) / 60);

  const q45 = assertByStem(questions, '12,5% × 480 − (2/3) × 54', 'C');
  assert.equal(parseIndoNumber(q45.options.find((o) => o.key === 'C').text), 0.125 * 480 - (2 / 3) * 54 + 0.25 * 96);

  // 4 Deret Angka
  const q46 = assertByStem(questions, '1/2, 3/4, 5/8, 7/16, 9/32', 'D');
  assert.equal(q46.options.find((o) => o.key === 'D').text, `${9 + 2}/${32 * 2}`);

  const q47 = assertByStem(questions, '3, 4, 8, 17, 33, 58', 'A');
  const s47 = [3];
  for (let k = 1; k <= 6; k++) s47.push(s47[s47.length - 1] + k * k);
  assert.deepEqual(s47, [3, 4, 8, 17, 33, 58, 94]);
  assert.equal(q47.options.find((o) => o.key === 'A').text, '94');

  const q48 = assertByStem(questions, '2, 10, 40, 4, 15, 36, 8, 20, 32', 'E');
  assert.equal(q48.options.find((o) => o.key === 'E').text, `${8 * 2}, ${20 + 5}`);

  const q49 = assertByStem(questions, '320, 160, 164, 82, 86, 43', 'C');
  let val49 = 320;
  for (let i = 0; i < 6; i++) val49 = i % 2 === 0 ? val49 / 2 : val49 + 4;
  assert.equal(val49, 47);
  assert.equal(q49.options.find((o) => o.key === 'C').text, '47');

  // 4 Perbandingan Kuantitatif (2-Data, 3-Data Rasio, 3-Data Variabel, Kecukupan Data)
  assertByStem(questions, 'dinaikkan 25%, kemudian saat program promosi akhir pekan didiskon 20%', 'C');
  assert.equal(200000 * 1.25 * 0.8, 200000);

  assertByStem(questions, 'A : B = 2 : 3 dan B : C = 4 : 5', 'B');
  const part = 140 / (8 + 12 + 15);
  const A51 = 8 * part;
  const B51 = 12 * part;
  const C51 = 15 * part;
  const P51 = C51 - A51;
  const Q51 = 0.5 * B51 + 4;
  const R51 = A51;
  assert.equal(P51, 28);
  assert.equal(Q51, 28);
  assert.equal(R51, 32);
  assert.ok(R51 > P51 && P51 === Q51);

  assertByStem(questions, '3 ≤ m ≤ 5', 'D');
  let sawYltZ = false;
  let sawYgtZ = false;
  for (const m of [3, 4, 5]) {
    const X = 2 * m * m - 3 * m;
    const Y = m ** 3 - 4 * m;
    const Z = 10 * m - 8;
    assert.ok(X < Y && X < Z);
    if (Y < Z) sawYltZ = true;
    if (Y > Z) sawYgtZ = true;
  }
  assert.ok(sawYltZ && sawYgtZ);

  assertByStem(questions, 'x³ > 27', 'A');
  const s1Signs = new Set();
  const s2Signs = new Set();
  let jointWitness = false;
  for (let x = -20; x <= 20; x++) {
    if (x ** 3 > 27) s1Signs.add(x > 0);
    if (x ** 2 > 9) s2Signs.add(x > 0);
    if (x ** 3 > 27 && x ** 2 > 9) jointWitness = true;
  }
  assert.deepEqual(Array.from(s1Signs), [true], '(1) menjamin x > 0');
  assert.equal(s2Signs.size, 2, '(2) ambigu antara positif dan negatif');
  assert.ok(jointWitness, '(1) dan (2) konsisten');

  // 4 Soal Cerita (termasuk Analisis Tabel SVG)
  assertByStem(questions, 'lima gudang logistik bantuan', 'E');
  const gudangs = [
    { name: 'A', days: 1200 / (250 - 100) },
    { name: 'B', days: 1800 / (320 - 120) },
    { name: 'C', days: 1500 / (300 - 150) },
    { name: 'D', days: 2100 / (410 - 200) },
    { name: 'E', days: 1680 / (390 - 150) },
  ].sort((a, b) => a.days - b.days);
  assert.equal(gudangs[0].name, 'E');
  assert.ok(gudangs[0].days < gudangs[1].days);

  const q55 = assertByStem(questions, 'usia Rani tepat sepertiga dari usia ibunya', 'A');
  let raniFound = null;
  for (let r = 1; r < 100; r++) {
    if (r - 4 === (r + 28 - 4) / 3) raniFound = r;
  }
  assert.equal(raniFound, 18);
  assert.equal(parseIndoNumber(q55.options.find((o) => o.key === 'A').text), raniFound + 6);

  const q56 = assertByStem(questions, 'Pipa A sendirian mampu mengisi penuh tangki dalam 6 jam', 'D');
  assert.equal(1 / (1 / 6 + 1 / 4 - 1 / 12), 3);
  assert.equal(parseIndoNumber(q56.options.find((o) => o.key === 'D').text), 3);

  const q57 = assertByStem(questions, '4 orang analis pria dan 3 orang analis wanita', 'C');
  assert.equal(comb(4, 2) * comb(3, 1), 18);
  assert.equal(parseIndoNumber(q57.options.find((o) => o.key === 'C').text), 18);

  console.log('  [OK] TIU Numerik & Tabel Paket 2 (15 soal, termasuk 3-Data & Kecukupan Data) terverifikasi presisi.');
}

function verifyFigural(questions) {
  // 2 Analogi
  assertByStem(questions, 'menerapkan perubahan serupa pada pasangan kanan', 'E');
  assertByStem(questions, 'Berdasarkan pola hubungan gambar pada pasangan kiri', 'B');

  // 3 Serial
  assertByStem(questions, 'Perhatikan urutan perubahan sektor terarsir', 'B');
  let sec = 0;
  for (const delta of [1, 2, 3, 4]) sec = (sec + delta) % 8;
  assert.equal(sec, 2);

  assertByStem(questions, 'pergeseran garis tepi, rotasi garis sumbu tengah', 'D');
  assert.equal(P2_SEG_SERIAL_PANELS.length, 4);
  const optD61 = P2_SEG_SERIAL_OPTS.find((o) => o.key === 'D');
  assert.deepEqual(optD61.segments, ['top', 'horiz']);
  assert.equal(optD61.centerMark, 'ring');
  assert.equal(
    P2_SEG_SERIAL_OPTS.filter((o) => o.segments.join(',') === 'top,horiz' && o.centerMark === 'ring').length,
    1
  );

  assertByStem(questions, 'pola pertumbuhan jumlah titik, pergantian bangun bingkai', 'A');
  assert.deepEqual(P2_DOT_SERIAL_PANELS.map((p) => p.dotCount), [1, 3, 5, 7]);
  const compass = ['N', 'TR', 'E', 'BR', 'S', 'BL', 'W', 'TL'];
  for (let i = 0; i < 4; i++) {
    assert.equal(P2_DOT_SERIAL_PANELS[i].tickPos, compass[(i * 3) % 8]);
  }
  const optA62 = P2_DOT_SERIAL_OPTS.find((o) => o.key === 'A');
  assert.equal(optA62.dotCount, 9);
  assert.equal(optA62.outerShape, 'circle');
  assert.equal(optA62.tickPos, compass[(4 * 3) % 8]);
  assert.equal(
    P2_DOT_SERIAL_OPTS.filter((o) => o.dotCount === 9 && o.outerShape === 'circle' && o.tickPos === 'S').length,
    1
  );

  // 3 Penalaran Matriks
  assertByStem(questions, 'penggabungan serta eliminasi elemen garis dan titik pusat', 'C');
  const xorSets = (arrA, arrB) => {
    const sA = new Set(arrA);
    const sB = new Set(arrB);
    const all = new Set([...sA, ...sB]);
    return Array.from(all).filter((k) => sA.has(k) !== sB.has(k)).sort();
  };
  for (let r = 0; r < 3; r++) {
    assert.deepEqual(xorSets(P2_XOR_MATRIX[r][0], P2_XOR_MATRIX[r][1]), P2_XOR_MATRIX[r][2].slice().sort());
  }
  for (let c = 0; c < 3; c++) {
    assert.deepEqual(xorSets(P2_XOR_MATRIX[0][c], P2_XOR_MATRIX[1][c]), P2_XOR_MATRIX[2][c].slice().sort());
  }

  assertByStem(questions, 'irisan himpunan segmen garis serta tanda pusat', 'B');
  const andCell = (a, b) => {
    const sB = new Set(b.segments);
    return {
      segments: a.segments.filter((x) => sB.has(x)).sort(),
      centerMark: a.centerMark && a.centerMark === b.centerMark ? a.centerMark : null,
    };
  };
  for (let i = 0; i < 3; i++) {
    const rAnd = andCell(P2_AND_MATRIX[i][0], P2_AND_MATRIX[i][1]);
    assert.deepEqual(rAnd.segments, P2_AND_MATRIX[i][2].segments.slice().sort());
    assert.equal(rAnd.centerMark, P2_AND_MATRIX[i][2].centerMark);
    const cAnd = andCell(P2_AND_MATRIX[0][i], P2_AND_MATRIX[1][i]);
    assert.deepEqual(cAnd.segments, P2_AND_MATRIX[2][i].segments.slice().sort());
    assert.equal(cAnd.centerMark, P2_AND_MATRIX[2][i].centerMark);
  }
  assert.equal(
    P2_AND_OPTS.filter((o) => o.segments.join(',') === 'top,diag2' && o.centerMark === null).length,
    1
  );

  assertByStem(questions, 'Analisis matriks figural 3×3 berikut dari seluruh perspektif', 'E');
  const normDeg = (d) => ((d % 360) + 360) % 360;
  for (let r = 0; r < 3; r++) {
    assert.equal(new Set(P2_ROT_MATRIX[r].map((c) => c.shape)).size, 3);
    assert.equal(new Set(P2_ROT_MATRIX[r].map((c) => c.fillMode)).size, 3);
    assert.equal(new Set(P2_ROT_MATRIX[r].map((c) => c.markerPos)).size, 3);
    assert.equal(new Set([0, 1, 2].map((c) => P2_ROT_MATRIX[c][r].shape)).size, 3);
    assert.equal(new Set([0, 1, 2].map((c) => P2_ROT_MATRIX[c][r].fillMode)).size, 3);
    assert.equal(new Set([0, 1, 2].map((c) => P2_ROT_MATRIX[c][r].markerPos)).size, 3);
    for (let c = 0; c < 3; c++) {
      assert.equal(normDeg(P2_ROT_MATRIX[r][c].arrowDeg), normDeg(-90 + c * 90 + r * 180));
    }
  }
  assert.equal(
    P2_ROT_OPTS.filter((o) => o.shape === 'square' && o.fillMode === 'white' && o.arrowDeg === 90 && o.markerPos === 'MR').length,
    1
  );

  console.log('  [OK] TIU Figural Paket 2 (8 soal: 2 Analogi, 3 Serial, 3 Matriks XOR/AND/Rotasi) lulus.');
}

function main() {
  const pkgPath = process.argv[2]
    ? path.resolve(process.argv[2])
    : path.join(ROOT_DIR, 'data', 'banks', 'skd-cpns', 'paket-2', 'paket-2.json');

  const raw = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const questions = raw.questions;

  console.log(`Menjalankan verifikasi deterministik TIU Paket 2 pada ${path.relative(ROOT_DIR, pkgPath)}...`);
  verifyInduktif(questions);
  verifySilogisme(questions);
  verifyAnalitis(questions);
  verifyNumerik(questions);
  verifyFigural(questions);
  console.log('[OK] Seluruh solver & bukti logika/matematika/matriks TIU Paket 2 LULUS.');
}

main();
