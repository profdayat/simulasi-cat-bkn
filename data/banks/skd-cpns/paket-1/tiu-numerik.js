/**
 * Paket 1 — TIU Bagian 2: Kemampuan Numerik (15 Soal, No. 43–57)
 * Standar KepmenPANRB No. 674 Tahun 2026:
 * Subtopik: Berhitung (3), Deret Angka (4), Perbandingan Kuantitatif (4: 2-Data, 3-Data, & Kecukupan Data),
 *           Soal Cerita (4: termasuk Analisis Tabel SVG).
 */

import { buildTableSvg } from '../../../../scripts/lib/svg-builders.js';

const SVG_TABEL_54 = buildTableSvg({
  title: 'Catatan Kinerja Harian Tim Loket Pelayanan',
  headers: ['Tim', 'Berkas Selesai', 'Petugas', 'Jam Kerja', 'Salah Input'],
  rows: [
    ['Tim P', '150', '5', '6', '6'],
    ['Tim Q', '220', '5', '8', '20'],
    ['Tim R', '192', '5', '7', '10'],
    ['Tim S', '182', '4', '7', '14'],
    ['Tim T', '204', '6', '6', '6'],
  ],
  colWidths: [100, 125, 95, 105, 115],
  alignments: ['left', 'center', 'center', 'center', 'center'],
  width: 560,
});

export const TIU_NUMERIK_QUESTIONS = [
  {
    question_no: 43,
    subtest: 'TIU',
    subtopic: 'Berhitung',
    difficulty: 'mudah',
    stem: 'Hasil dari 3 1/2 × 0,8 + 7/10 ÷ 0,175 adalah ....',
    media_svg: null,
    options: [
      { key: 'A', text: '5,6', svg: null, score: 0 },
      { key: 'B', text: '6,2', svg: null, score: 0 },
      { key: 'C', text: '6,8', svg: null, score: 5 },
      { key: 'D', text: '7,4', svg: null, score: 0 },
      { key: 'E', text: '8,2', svg: null, score: 0 },
    ],
    correct_key: 'C',
    explanation:
      'Ubah ke bentuk pecahan/desimal: 3 1/2 × 0,8 = (7/2) × (4/5) = 28/10 = 2,8. Selanjutnya 7/10 ÷ 0,175 = 0,7 ÷ 0,175 = 700 ÷ 175 = 4. Jadi hasil totalnya adalah 2,8 + 4 = 6,8.',
  },
  {
    question_no: 44,
    subtest: 'TIU',
    subtopic: 'Berhitung',
    difficulty: 'sedang',
    stem: 'Nilai dari (475² − 325²) ÷ 160 + 15% × 400 adalah ....',
    media_svg: null,
    options: [
      { key: 'A', text: '690', svg: null, score: 0 },
      { key: 'B', text: '750', svg: null, score: 0 },
      { key: 'C', text: '790', svg: null, score: 0 },
      { key: 'D', text: '810', svg: null, score: 5 },
      { key: 'E', text: '860', svg: null, score: 0 },
    ],
    correct_key: 'D',
    explanation:
      'Gunakan identitas aljabar a² − b² = (a + b)(a − b): (475 + 325)(475 − 325) = 800 × 150. Dibagi 160 menjadi (800 ÷ 160) × 150 = 5 × 150 = 750. Kemudian 15% × 400 = 60. Jumlah totalnya adalah 750 + 60 = 810.',
  },
  {
    question_no: 45,
    subtest: 'TIU',
    subtopic: 'Berhitung',
    difficulty: 'sedang',
    stem: 'Diketahui p = √196 + √225 dan q = 3³ ÷ 9 + 2⁴. Nilai dari 2p − q adalah ....',
    media_svg: null,
    options: [
      { key: 'A', text: '39', svg: null, score: 5 },
      { key: 'B', text: '29', svg: null, score: 0 },
      { key: 'C', text: '41', svg: null, score: 0 },
      { key: 'D', text: '49', svg: null, score: 0 },
      { key: 'E', text: '58', svg: null, score: 0 },
    ],
    correct_key: 'A',
    explanation:
      'Hitung masing-masing: p = √196 + √225 = 14 + 15 = 29. Lalu q = 27 ÷ 9 + 16 = 3 + 16 = 19. Maka 2p − q = 2(29) − 19 = 58 − 19 = 39.',
  },
  {
    question_no: 46,
    subtest: 'TIU',
    subtopic: 'Deret Angka',
    difficulty: 'mudah',
    stem: 'Tentukan bilangan berikutnya yang tepat untuk melengkapi deret angka:\n\n4, 7, 13, 22, 34, 49, ....',
    media_svg: null,
    options: [
      { key: 'A', text: '61', svg: null, score: 0 },
      { key: 'B', text: '63', svg: null, score: 0 },
      { key: 'C', text: '64', svg: null, score: 0 },
      { key: 'D', text: '65', svg: null, score: 0 },
      { key: 'E', text: '67', svg: null, score: 5 },
    ],
    correct_key: 'E',
    explanation:
      'Selisih antarsuku berurutan adalah +3, +6, +9, +12, +15 (deret bertingkat dengan pertambahan beda tetap +3). Selisih berikutnya adalah +18, sehingga suku setelah 49 adalah 49 + 18 = 67.',
  },
  {
    question_no: 47,
    subtest: 'TIU',
    subtopic: 'Deret Angka',
    difficulty: 'sedang',
    stem: 'Tentukan dua bilangan berikutnya secara berurutan pada deret angka berikut:\n\n5, 48, 10, 42, 20, 36, ...., ....',
    media_svg: null,
    options: [
      { key: 'A', text: '30, 30', svg: null, score: 0 },
      { key: 'B', text: '35, 30', svg: null, score: 0 },
      { key: 'C', text: '40, 30', svg: null, score: 5 },
      { key: 'D', text: '40, 32', svg: null, score: 0 },
      { key: 'E', text: '45, 28', svg: null, score: 0 },
    ],
    correct_key: 'C',
    explanation:
      'Deret menggunakan pola dua larik selang-seling. Larik posisi ganjil (5, 10, 20, ...) dikali 2 tiap langkah, sehingga suku ke-7 adalah 20 × 2 = 40. Larik posisi genap (48, 42, 36, ...) dikurangi 6 tiap langkah, sehingga suku ke-8 adalah 36 − 6 = 30.',
  },
  {
    question_no: 48,
    subtest: 'TIU',
    subtopic: 'Deret Angka',
    difficulty: 'sedang',
    stem: 'Bilangan yang paling tepat untuk melanjutkan deret berikut adalah ....\n\n4, 9, 17, 35, 69, ....',
    media_svg: null,
    options: [
      { key: 'A', text: '135', svg: null, score: 0 },
      { key: 'B', text: '137', svg: null, score: 0 },
      { key: 'C', text: '138', svg: null, score: 0 },
      { key: 'D', text: '139', svg: null, score: 5 },
      { key: 'E', text: '141', svg: null, score: 0 },
    ],
    correct_key: 'D',
    explanation:
      'Pola operasi bergantian adalah (×2 + 1), lalu (×2 − 1): 4×2+1 = 9; 9×2−1 = 17; 17×2+1 = 35; 35×2−1 = 69. Langkah berikutnya mengikuti (×2 + 1), yakni 69 × 2 + 1 = 139.',
  },
  {
    question_no: 49,
    subtest: 'TIU',
    subtopic: 'Deret Angka',
    difficulty: 'sulit',
    stem: 'Perhatikan barisan bilangan berikut dan tentukan suku keenam yang sesuai polanya:\n\n8, 8, 12, 24, 60, ....',
    media_svg: null,
    options: [
      { key: 'A', text: '150', svg: null, score: 0 },
      { key: 'B', text: '180', svg: null, score: 5 },
      { key: 'C', text: '120', svg: null, score: 0 },
      { key: 'D', text: '210', svg: null, score: 0 },
      { key: 'E', text: '240', svg: null, score: 0 },
    ],
    correct_key: 'B',
    explanation:
      'Pengali antarsuku bertambah 0,5 secara bertingkat: 8 × 1 = 8; 8 × 1,5 = 12; 12 × 2 = 24; 24 × 2,5 = 60. Maka suku selanjutnya adalah 60 × 3 = 180.',
  },
  {
    question_no: 50,
    subtest: 'TIU',
    subtopic: 'Perbandingan Kuantitatif',
    difficulty: 'mudah',
    stem: 'Diketahui nilai X = 5/8 + 0,25 dan Y = 4/5 − 0,15.\nManakah pernyataan yang benar mengenai hubungan antara kuantitas X dan Y?',
    media_svg: null,
    options: [
      { key: 'A', text: 'X > Y', svg: null, score: 5 },
      { key: 'B', text: 'X < Y', svg: null, score: 0 },
      { key: 'C', text: 'X = Y', svg: null, score: 0 },
      { key: 'D', text: '2X = 3Y', svg: null, score: 0 },
      { key: 'E', text: 'Hubungan X dan Y tidak dapat ditentukan', svg: null, score: 0 },
    ],
    correct_key: 'A',
    explanation:
      'Hitung kedua kuantitas: X = 0,625 + 0,25 = 0,875, sedangkan Y = 0,80 − 0,15 = 0,65. Karena 0,875 > 0,65 (dan 2 × 0,875 = 1,75 ≠ 3 × 0,65 = 1,95), hubungan yang tepat adalah X > Y.',
  },
  {
    question_no: 51,
    subtest: 'TIU',
    subtopic: 'Perbandingan Kuantitatif',
    difficulty: 'sedang',
    stem: 'Diberikan tiga besaran kuantitatif berikut:\n- P = 37,5% × 192\n- Q = (4/7) × 119\n- R = √196 × 5 + 5\n\nManakah pernyataan perbandingan yang benar mengenai hubungan P, Q, dan R?',
    media_svg: null,
    options: [
      { key: 'A', text: 'P > Q > R', svg: null, score: 0 },
      { key: 'B', text: 'R > Q > P', svg: null, score: 0 },
      { key: 'C', text: 'P = R > Q', svg: null, score: 0 },
      { key: 'D', text: 'Q > R > P', svg: null, score: 0 },
      { key: 'E', text: 'R > P > Q', svg: null, score: 5 },
    ],
    correct_key: 'E',
    explanation:
      'Hitung nilai masing-masing data: P = (3/8) × 192 = 3 × 24 = 72; Q = (4/7) × 119 = 4 × 17 = 68; dan R = 14 × 5 + 5 = 70 + 5 = 75. Jadi urutan besarannya dari terbesar ke terkecil adalah R (75) > P (72) > Q (68).',
  },
  {
    question_no: 52,
    subtest: 'TIU',
    subtopic: 'Perbandingan Kuantitatif',
    difficulty: 'sulit',
    stem: 'Diketahui tiga bilangan positif X, Y, dan Z memenuhi perbandingan X : Y = 3 : 4 dan Y : Z = 2 : 5, serta jumlah ketiganya X + Y + Z = 102.\nManakah hubungan kuantitatif yang tepat di antara ketiga bilangan tersebut?',
    media_svg: null,
    options: [
      { key: 'A', text: 'X + Y > Z', svg: null, score: 0 },
      { key: 'B', text: 'Z − Y = 2X', svg: null, score: 5 },
      { key: 'C', text: '3X = Z', svg: null, score: 0 },
      { key: 'D', text: 'Y − X > Z − Y', svg: null, score: 0 },
      { key: 'E', text: 'Hubungan X, Y, dan Z tidak dapat ditentukan', svg: null, score: 0 },
    ],
    correct_key: 'B',
    explanation:
      'Samakan perbandingan Y pada kedua rasio: Y : Z = 2 : 5 = 4 : 10, sehingga X : Y : Z = 3 : 4 : 10 (total 17 bagian). Tiap 1 bagian bernilai 102 ÷ 17 = 6, sehingga X = 18, Y = 24, dan Z = 60. Diperoleh Z − Y = 60 − 24 = 36 = 2 × 18 = 2X (opsi B). Opsi lain salah karena X+Y=42 < 60, 3X=54 ≠ 60, dan Y−X=6 < 36.',
  },
  {
    question_no: 53,
    subtest: 'TIU',
    subtopic: 'Perbandingan Kuantitatif',
    difficulty: 'sulit',
    stem: 'Diketahui p dan q merupakan bilangan bulat. Berapakah nilai tunggal p?\nPutuskan apakah pernyataan (1) dan (2) berikut cukup untuk menjawab pertanyaan tersebut.\n(1) p² = 25\n(2) p + q = 12 dan q > 10',
    media_svg: null,
    options: [
      {
        key: 'A',
        text: 'Pernyataan (1) SAJA cukup untuk menjawab pertanyaan, tetapi pernyataan (2) SAJA tidak cukup.',
        svg: null,
        score: 0,
      },
      {
        key: 'B',
        text: 'Pernyataan (2) SAJA cukup untuk menjawab pertanyaan, tetapi pernyataan (1) SAJA tidak cukup.',
        svg: null,
        score: 0,
      },
      {
        key: 'C',
        text: 'DUA pernyataan BERSAMA-SAMA cukup untuk menjawab pertanyaan, tetapi SATU pernyataan saja tidak cukup.',
        svg: null,
        score: 5,
      },
      {
        key: 'D',
        text: 'Pernyataan (1) SAJA cukup untuk menjawab pertanyaan dan pernyataan (2) SAJA cukup.',
        svg: null,
        score: 0,
      },
      {
        key: 'E',
        text: 'Pernyataan (1) dan pernyataan (2) tidak cukup untuk menjawab pertanyaan.',
        svg: null,
        score: 0,
      },
    ],
    correct_key: 'C',
    explanation:
      'Dari pernyataan (1) saja diperoleh p = 5 atau p = −5 sehingga belum tunggal (tidak cukup). Dari pernyataan (2) saja diperoleh p = 12 − q < 2, sehingga masih banyak nilai bulat yang memenuhi seperti p = 1, 0, −5 (tidak cukup). Jika keduanya digabungkan, dari p ∈ {−5, 5} dan syarat p < 2 hanya tersisa nilai tunggal p = −5 (dengan q = 17 > 10). Jadi kedua pernyataan bersama-sama cukup.',
  },
  {
    question_no: 54,
    subtest: 'TIU',
    subtopic: 'Soal Cerita',
    difficulty: 'sedang',
    stem: 'Tabel berikut menyajikan kinerja lima tim loket pelayanan publik selama satu hari kerja. Produktivitas bersih per jam-orang dihitung dengan rumus: (Berkas Selesai − Salah Input) ÷ (Jumlah Petugas × Jam Kerja).\n\nBerdasarkan tabel tersebut, tim manakah yang mencatat produktivitas bersih per jam-orang paling tinggi?',
    media_svg: SVG_TABEL_54,
    options: [
      { key: 'A', text: 'Tim P', svg: null, score: 0 },
      { key: 'B', text: 'Tim Q', svg: null, score: 0 },
      { key: 'C', text: 'Tim R', svg: null, score: 0 },
      { key: 'D', text: 'Tim S', svg: null, score: 5 },
      { key: 'E', text: 'Tim T', svg: null, score: 0 },
    ],
    correct_key: 'D',
    explanation:
      'Hitung produktivitas bersih tiap tim: Tim P = (150−6)/(5×6) = 144/30 = 4,8 berkas/jam-orang; Tim Q = (220−20)/(5×8) = 200/40 = 5,0; Tim R = (192−10)/(5×7) = 182/35 = 5,2; Tim S = (182−14)/(4×7) = 168/28 = 6,0; Tim T = (204−6)/(6×6) = 198/36 = 5,5. Meskipun Tim Q paling banyak menyelesaikan berkas secara total, Tim S paling produktif per jam-orang (6,0).',
  },
  {
    question_no: 55,
    subtest: 'TIU',
    subtopic: 'Soal Cerita',
    difficulty: 'sedang',
    stem: 'Pekerjaan renovasi gedung arsip daerah ditargetkan selesai dalam 40 hari dengan 18 orang pekerja. Setelah pekerjaan berjalan selama 12 hari, proyek terpaksa dihentikan sementara selama 4 hari akibat cuaca ekstrem. Agar proyek tetap rampung tepat pada batas jadwal semula, berapa orang pekerja tambahan yang harus dikerahkan pada sisa waktu kerja?',
    media_svg: null,
    options: [
      { key: 'A', text: '2 orang', svg: null, score: 0 },
      { key: 'B', text: '3 orang', svg: null, score: 5 },
      { key: 'C', text: '4 orang', svg: null, score: 0 },
      { key: 'D', text: '15 orang', svg: null, score: 0 },
      { key: 'E', text: '21 orang', svg: null, score: 0 },
    ],
    correct_key: 'B',
    explanation:
      'Total beban kerja = 40 × 18 = 720 orang-hari. Setelah bekerja 12 hari, sisa beban kerja = (40 − 12) × 18 = 28 × 18 = 504 orang-hari. Karena terhenti 4 hari, sisa waktu kerja tinggal 40 − 12 − 4 = 24 hari. Jumlah pekerja total yang diperlukan = 504 ÷ 24 = 21 orang. Jadi pekerja tambahan yang dibutuhkan = 21 − 18 = 3 orang.',
  },
  {
    question_no: 56,
    subtest: 'TIU',
    subtopic: 'Soal Cerita',
    difficulty: 'sedang',
    stem: 'Jarak kota X ke kota Y melalui jalan raya lintas provinsi adalah 292 km. Pada pukul 07.00 WIB, Rendi berangkat dari kota X menuju kota Y dengan kecepatan rata-rata 64 km/jam. Pukul 07.30 WIB di hari yang sama, Sinta berangkat dari kota Y menuju kota X melalui rute yang sama dengan kecepatan rata-rata 66 km/jam. Pada pukul berapakah keduanya berpapasan?',
    media_svg: null,
    options: [
      { key: 'A', text: '08.45 WIB', svg: null, score: 0 },
      { key: 'B', text: '09.00 WIB', svg: null, score: 0 },
      { key: 'C', text: '09.15 WIB', svg: null, score: 0 },
      { key: 'D', text: '09.20 WIB', svg: null, score: 0 },
      { key: 'E', text: '09.30 WIB', svg: null, score: 5 },
    ],
    correct_key: 'E',
    explanation:
      'Selama 30 menit awal (07.00–07.30), Rendi menempuh jarak 0,5 × 64 = 32 km. Pada pukul 07.30, sisa jarak di antara keduanya adalah 292 − 32 = 260 km. Kecepatan gabungan keduanya = 64 + 66 = 130 km/jam. Waktu tempuh hingga berpapasan setelah pukul 07.30 = 260 ÷ 130 = 2 jam, yaitu pada pukul 07.30 + 2 jam = 09.30 WIB.',
  },
  {
    question_no: 57,
    subtest: 'TIU',
    subtopic: 'Soal Cerita',
    difficulty: 'sulit',
    stem: 'Nilai rata-rata uji kompetensi 28 peserta kelas A adalah 76,5. Setelah nilai 2 orang peserta yang mengikuti ujian susulan digabungkan, nilai rata-rata kelas meningkat menjadi 77,0. Jika selisih nilai kedua peserta susulan tersebut adalah 6 poin, berapakah nilai peserta susulan yang memperoleh skor lebih tinggi?',
    media_svg: null,
    options: [
      { key: 'A', text: '81', svg: null, score: 0 },
      { key: 'B', text: '84', svg: null, score: 0 },
      { key: 'C', text: '87', svg: null, score: 5 },
      { key: 'D', text: '89', svg: null, score: 0 },
      { key: 'E', text: '90', svg: null, score: 0 },
    ],
    correct_key: 'C',
    explanation:
      'Jumlah nilai awal 28 peserta = 28 × 76,5 = 2.142. Jumlah nilai 30 peserta setelah susulan masuk = 30 × 77,0 = 2.310. Jumlah nilai kedua peserta susulan (x + y) = 2.310 − 2.142 = 168. Diketahui x − y = 6, sehingga 2x = 168 + 6 = 174, maka nilai tertinggi x = 87 (dan nilai lainnya y = 81).',
  },
];
