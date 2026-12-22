/**
 * Paket 2 — TIU Bagian 2: Kemampuan Numerik (15 Soal, Pra-Acak No. 43–57)
 * Prediksi HOTS SKD 2026 (KepmenPANRB No. 674 Tahun 2026):
 * Subtopik: Berhitung (3), Deret Angka (4), Perbandingan Kuantitatif (4: Jebakan Persen, 3-Data Rasio, 3-Data Variabel, & Kecukupan Data),
 *           Soal Cerita (4: termasuk Analisis Tabel SVG).
 */

import { buildTableSvg } from '../../../../scripts/lib/svg-builders.js';

const SVG_TABEL_GUDANG = buildTableSvg({
  title: 'Kondisi Harian Lima Gudang Logistik Bantuan',
  headers: ['Gudang', 'Stok Awal (kg)', 'Konsumsi / Hari (kg)', 'Pasokan Masuk / Hari (kg)'],
  rows: [
    ['Gudang A', '1.200', '250', '100'],
    ['Gudang B', '1.800', '320', '120'],
    ['Gudang C', '1.500', '300', '150'],
    ['Gudang D', '2.100', '410', '200'],
    ['Gudang E', '1.680', '390', '150'],
  ],
  colWidths: [105, 130, 155, 170],
  alignments: ['left', 'center', 'center', 'center'],
  width: 560,
});

export const TIU_NUMERIK_QUESTIONS = [
  {
    question_no: 43,
    subtest: 'TIU',
    subtopic: 'Berhitung',
    difficulty: 'mudah',
    stem: 'Hasil dari operasi bilangan campuran 4 3/4 − 1 1/2 × 1,5 + 2/5 ÷ 0,2 adalah ....',
    media_svg: null,
    options: [
      { key: 'A', text: '3,75', svg: null, score: 0 },
      { key: 'B', text: '4,5', svg: null, score: 5 },
      { key: 'C', text: '5,25', svg: null, score: 0 },
      { key: 'D', text: '5,5', svg: null, score: 0 },
      { key: 'E', text: '6,25', svg: null, score: 0 },
    ],
    correct_key: 'B',
    explanation:
      'Dahulukan perkalian dan pembagian: 1 1/2 × 1,5 = 1,5 × 1,5 = 2,25; dan 2/5 ÷ 0,2 = 0,4 ÷ 0,2 = 2. Jadi nilainya 4,75 − 2,25 + 2 = 4,5.',
  },
  {
    question_no: 44,
    subtest: 'TIU',
    subtopic: 'Berhitung',
    difficulty: 'sedang',
    stem: 'Nilai dari (18 × 27 + 18 × 23) ÷ 25 + (35² − 25²) ÷ 60 adalah ....',
    media_svg: null,
    options: [
      { key: 'A', text: '38', svg: null, score: 0 },
      { key: 'B', text: '42', svg: null, score: 0 },
      { key: 'C', text: '44', svg: null, score: 0 },
      { key: 'D', text: '45', svg: null, score: 0 },
      { key: 'E', text: '46', svg: null, score: 5 },
    ],
    correct_key: 'E',
    explanation:
      'Gunakan sifat distributif dan selisih kuadrat: (18 × (27 + 23)) ÷ 25 = (18 × 50) ÷ 25 = 18 × 2 = 36. Lalu ((35 + 25)(35 − 25)) ÷ 60 = (60 × 10) ÷ 60 = 10. Hasilnya adalah 36 + 10 = 46.',
  },
  {
    question_no: 45,
    subtest: 'TIU',
    subtopic: 'Berhitung',
    difficulty: 'sedang',
    stem: 'Berapakah hasil dari 12,5% × 480 − (2/3) × 54 + 0,25 × 96?',
    media_svg: null,
    options: [
      { key: 'A', text: '36', svg: null, score: 0 },
      { key: 'B', text: '42', svg: null, score: 0 },
      { key: 'C', text: '48', svg: null, score: 5 },
      { key: 'D', text: '54', svg: null, score: 0 },
      { key: 'E', text: '60', svg: null, score: 0 },
    ],
    correct_key: 'C',
    explanation:
      'Ubah ke pecahan sederhana: 12,5% = 1/8, sehingga (1/8) × 480 = 60. Berikutnya (2/3) × 54 = 36, dan 0,25 × 96 = (1/4) × 96 = 24. Nilai akhirnya = 60 − 36 + 24 = 48.',
  },
  {
    question_no: 46,
    subtest: 'TIU',
    subtopic: 'Deret Angka',
    difficulty: 'sedang',
    stem: 'Tentukan pecahan berikutnya yang tepat pada deret pecahan berikut:\n\n1/2, 3/4, 5/8, 7/16, 9/32, ....',
    media_svg: null,
    options: [
      { key: 'A', text: '10/64', svg: null, score: 0 },
      { key: 'B', text: '11/48', svg: null, score: 0 },
      { key: 'C', text: '11/56', svg: null, score: 0 },
      { key: 'D', text: '11/64', svg: null, score: 5 },
      { key: 'E', text: '13/64', svg: null, score: 0 },
    ],
    correct_key: 'D',
    explanation:
      'Pembilang dan penyebut mengikuti pola terpisah: pembilang membentuk barisan ganjil bertambah +2 (1, 3, 5, 7, 9 -> 11), sedangkan penyebut dikali 2 tiap suku (2, 4, 8, 16, 32 -> 64). Jadi suku berikutnya adalah 11/64.',
  },
  {
    question_no: 47,
    subtest: 'TIU',
    subtopic: 'Deret Angka',
    difficulty: 'mudah',
    stem: 'Analisis pertambahan selisih antarsuku pada barisan bilangan 3, 4, 8, 17, 33, 58, .... Nilai berapakah yang tepat muncul sesudah angka 58?',
    media_svg: null,
    options: [
      { key: 'A', text: '94', svg: null, score: 5 },
      { key: 'B', text: '89', svg: null, score: 0 },
      { key: 'C', text: '92', svg: null, score: 0 },
      { key: 'D', text: '95', svg: null, score: 0 },
      { key: 'E', text: '98', svg: null, score: 0 },
    ],
    correct_key: 'A',
    explanation:
      'Selisih antarsuku berurutan membentuk barisan bilangan kuadrat: +1 (1²), +4 (2²), +9 (3²), +16 (4²), +25 (5²). Langkah berikutnya bertambah +6² = +36, sehingga suku ketujuh adalah 58 + 36 = 94.',
  },
  {
    question_no: 48,
    subtest: 'TIU',
    subtopic: 'Deret Angka',
    difficulty: 'sulit',
    stem: 'Cermati barisan tiga larik berikut: 2, 10, 40, 4, 15, 36, 8, 20, 32, ...., .... Pasangan angka berikutnya adalah ....',
    media_svg: null,
    options: [
      { key: 'A', text: '12, 25', svg: null, score: 0 },
      { key: 'B', text: '16, 24', svg: null, score: 0 },
      { key: 'C', text: '16, 28', svg: null, score: 0 },
      { key: 'D', text: '14, 25', svg: null, score: 0 },
      { key: 'E', text: '16, 25', svg: null, score: 5 },
    ],
    correct_key: 'E',
    explanation:
      'Pola terbagi ke tiga larik melompat dua suku: larik ke-1 (2, 4, 8, ...) dikali 2 -> suku ke-10 = 16; larik ke-2 (10, 15, 20, ...) ditambah 5 -> suku ke-11 = 25; larik ke-3 (40, 36, 32, ...) dikurangi 4. Jadi dua bilangan berikutnya adalah 16, 25.',
  },
  {
    question_no: 49,
    subtest: 'TIU',
    subtopic: 'Deret Angka',
    difficulty: 'sedang',
    stem: 'Bilangan yang paling tepat mengisi titik-titik pada barisan operasi campuran berikut adalah ....\n\n320, 160, 164, 82, 86, 43, ....',
    media_svg: null,
    options: [
      { key: 'A', text: '21,5', svg: null, score: 0 },
      { key: 'B', text: '45', svg: null, score: 0 },
      { key: 'C', text: '47', svg: null, score: 5 },
      { key: 'D', text: '49', svg: null, score: 0 },
      { key: 'E', text: '51', svg: null, score: 0 },
    ],
    correct_key: 'C',
    explanation:
      'Aturan operasi bergantian adalah dibagi 2 (÷2) kemudian ditambah 4 (+4): 320 ÷ 2 = 160; 160 + 4 = 164; 164 ÷ 2 = 82; 82 + 4 = 86; 86 ÷ 2 = 43. Maka suku selanjutnya adalah 43 + 4 = 47.',
  },
  {
    question_no: 50,
    subtest: 'TIU',
    subtopic: 'Perbandingan Kuantitatif',
    difficulty: 'mudah',
    stem: 'Harga awal sebuah perlengkapan kerja adalah Y = Rp200.000. Karena lonjakan ongkos angkut, harga barang tersebut sempat dinaikkan 25%, kemudian saat program promosi akhir pekan didiskon 20% dari harga baru hingga menjadi harga jual akhir X.\nManakah hubungan yang benar antara kuantitas X dan Y?',
    media_svg: null,
    options: [
      { key: 'A', text: 'X > Y', svg: null, score: 0 },
      { key: 'B', text: 'X < Y', svg: null, score: 0 },
      { key: 'C', text: 'X = Y', svg: null, score: 5 },
      { key: 'D', text: 'X − Y = Rp10.000', svg: null, score: 0 },
      { key: 'E', text: 'Hubungan X dan Y tidak dapat ditentukan', svg: null, score: 0 },
    ],
    correct_key: 'C',
    explanation:
      'Setelah naik 25%, harga menjadi Rp200.000 × 125% = Rp250.000. Setelah didiskon 20% dari Rp250.000, harga akhir X = Rp250.000 × 80% = Rp200.000. Jadi X = Y.',
  },
  {
    question_no: 51,
    subtest: 'TIU',
    subtopic: 'Perbandingan Kuantitatif',
    difficulty: 'sedang',
    stem: 'Tiga besaran positif memenuhi rasio A : B = 2 : 3 dan B : C = 4 : 5 dengan total A + B + C = 140. Apabila didefinisikan tiga data kuantitatif P = C − A, Q = 0,5B + 4, dan R = A, manakah pernyataan perbandingan yang tepat mengenai P, Q, dan R?',
    media_svg: null,
    options: [
      { key: 'A', text: 'P > Q > R', svg: null, score: 0 },
      { key: 'B', text: 'R > P = Q', svg: null, score: 5 },
      { key: 'C', text: 'P = Q = R', svg: null, score: 0 },
      { key: 'D', text: 'Q > R > P', svg: null, score: 0 },
      { key: 'E', text: 'R < P = Q', svg: null, score: 0 },
    ],
    correct_key: 'B',
    explanation:
      'Samakan perbandingan B pada kedua rasio: A : B : C = 8 : 12 : 15 (total 35 bagian). Tiap 1 bagian bernilai 140 ÷ 35 = 4, sehingga A = 32, B = 48, dan C = 60. Hitung ketiga data: P = 60 − 32 = 28; Q = 0,5(48) + 4 = 24 + 4 = 28; R = 32. Jadi hubungan tepatnya adalah R > P = Q (opsi B).',
  },
  {
    question_no: 52,
    subtest: 'TIU',
    subtopic: 'Perbandingan Kuantitatif',
    difficulty: 'sulit',
    stem: 'Diketahui m merupakan bilangan bulat yang memenuhi 3 ≤ m ≤ 5. Didefinisikan tiga kuantitas:\n- X = 2m² − 3m\n- Y = m³ − 4m\n- Z = 10m − 8\n\nManakah pernyataan perbandingan yang PASTI benar untuk semua nilai m yang memenuhi syarat?',
    media_svg: null,
    options: [
      { key: 'A', text: 'Z > Y > X', svg: null, score: 0 },
      { key: 'B', text: 'Y > Z > X', svg: null, score: 0 },
      { key: 'C', text: 'Y = Z > X', svg: null, score: 0 },
      {
        key: 'D',
        text: 'X < Y dan X < Z, sedangkan hubungan Y dan Z tidak dapat ditentukan',
        svg: null,
        score: 5,
      },
      {
        key: 'E',
        text: 'Ketiga kuantitas tidak memiliki hubungan perbandingan pasti sama sekali',
        svg: null,
        score: 0,
      },
    ],
    correct_key: 'D',
    explanation:
      'Uji ketiga bilangan bulat m ∈ {3, 4, 5}: untuk m = 3 didapat X = 9, Y = 15, Z = 22 (Y < Z); untuk m = 4 didapat X = 20, Y = 48, Z = 32 (Y > Z); untuk m = 5 didapat X = 35, Y = 105, Z = 42 (Y > Z). Pada seluruh nilai m, X selalu lebih kecil daripada Y maupun Z, sedangkan urutan antara Y dan Z berubah-ubah sehingga tidak dapat ditentukan.',
  },
  {
    question_no: 53,
    subtest: 'TIU',
    subtopic: 'Perbandingan Kuantitatif',
    difficulty: 'sedang',
    stem: 'Untuk sembarang bilangan bulat x, ujilah kecukupan informasi dua syarat di bawah ini guna memastikan apakah nilai x > 0:\n(1) x³ > 27\n(2) x² > 9',
    media_svg: null,
    options: [
      {
        key: 'A',
        text: 'Pernyataan (1) SAJA cukup untuk menjawab pertanyaan, tetapi pernyataan (2) SAJA tidak cukup.',
        svg: null,
        score: 5,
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
        score: 0,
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
    correct_key: 'A',
    explanation:
      'Pernyataan (1) x³ > 27 hanya dipenuhi oleh bilangan bulat x ≥ 4 karena pangkat ganjil mempertahankan tanda, sehingga pasti x > 0 (CUKUP). Sebaliknya, pernyataan (2) x² > 9 dipenuhi oleh x = 4 (positif) maupun x = −4 (negatif), sehingga tidak dapat menentukan apakah x > 0 (TIDAK CUKUP). Jadi hanya pernyataan (1) saja yang cukup.',
  },
  {
    question_no: 54,
    subtest: 'TIU',
    subtopic: 'Soal Cerita',
    difficulty: 'sulit',
    stem: 'Tabel di bawah memperlihatkan posisi stok awal serta laju konsumsi dan pasokan masuk harian pada lima gudang logistik bantuan. Dengan asumsi laju konsumsi dan pasokan masuk harian berjalan tetap mulai hari ke-1, gudang manakah yang stoknya akan HABIS PALING CEPAT?',
    media_svg: SVG_TABEL_GUDANG,
    options: [
      { key: 'A', text: 'Gudang A', svg: null, score: 0 },
      { key: 'B', text: 'Gudang B', svg: null, score: 0 },
      { key: 'C', text: 'Gudang C', svg: null, score: 0 },
      { key: 'D', text: 'Gudang D', svg: null, score: 0 },
      { key: 'E', text: 'Gudang E', svg: null, score: 5 },
    ],
    correct_key: 'E',
    explanation:
      'Hitung penyusutan bersih harian (Konsumsi − Pasokan) lalu bagi ke Stok Awal: Gudang A = 1.200 ÷ (250−100) = 1.200 ÷ 150 = 8 hari; Gudang B = 1.800 ÷ (320−120) = 9 hari; Gudang C = 1.500 ÷ (300−150) = 10 hari; Gudang D = 2.100 ÷ (410−200) = 10 hari; Gudang E = 1.680 ÷ (390−150) = 1.680 ÷ 240 = 7 hari. Meskipun stok awal Gudang A lebih sedikit, Gudang E habis paling cepat dalam 7 hari.',
  },
  {
    question_no: 55,
    subtest: 'TIU',
    subtopic: 'Soal Cerita',
    difficulty: 'mudah',
    stem: 'Empat tahun yang lalu, usia Rani tepat sepertiga dari usia ibunya pada waktu itu. Jika selisih usia Rani dan ibunya saat ini adalah 28 tahun, berapakah usia Rani enam tahun yang akan datang?',
    media_svg: null,
    options: [
      { key: 'A', text: '24 tahun', svg: null, score: 5 },
      { key: 'B', text: '14 tahun', svg: null, score: 0 },
      { key: 'C', text: '18 tahun', svg: null, score: 0 },
      { key: 'D', text: '22 tahun', svg: null, score: 0 },
      { key: 'E', text: '26 tahun', svg: null, score: 0 },
    ],
    correct_key: 'A',
    explanation:
      'Selisih usia tidak pernah berubah, sehingga I − R = 28 atau I = R + 28. Empat tahun lalu berlaku R − 4 = 1/3 × (I − 4) -> 3(R − 4) = R + 28 − 4 -> 3R − 12 = R + 24 -> 2R = 36 -> usia Rani sekarang R = 18 tahun. Jadi 6 tahun lagi usia Rani adalah 18 + 6 = 24 tahun.',
  },
  {
    question_no: 56,
    subtest: 'TIU',
    subtopic: 'Soal Cerita',
    difficulty: 'sedang',
    stem: 'Sebuah tangki air bersih posko mempunyai dua pipa pengisi (A dan B) serta satu pipa kuras (C). Pipa A sendirian mampu mengisi penuh tangki dalam 6 jam, sedangkan Pipa B sendirian mampu mengisi penuh dalam 4 jam. Sementara itu, pipa pembuangan C jika dibuka sendirian menguras habis tangki penuh dalam 12 jam. Jika ketiga pipa dibuka bersamaan sejak tangki kosong, berapa lama waktu yang dibutuhkan hingga tangki penuh?',
    media_svg: null,
    options: [
      { key: 'A', text: '2 jam', svg: null, score: 0 },
      { key: 'B', text: '2 jam 24 menit', svg: null, score: 0 },
      { key: 'C', text: '2 jam 40 menit', svg: null, score: 0 },
      { key: 'D', text: '3 jam', svg: null, score: 5 },
      { key: 'E', text: '4 jam', svg: null, score: 0 },
    ],
    correct_key: 'D',
    explanation:
      'Laju pengisian gabungan per jam = 1/6 + 1/4 − 1/12 = 2/12 + 3/12 − 1/12 = 4/12 = 1/3 kapasitas tangki per jam. Maka waktu hingga penuh adalah 1 ÷ (1/3) = 3 jam.',
  },
  {
    question_no: 57,
    subtest: 'TIU',
    subtopic: 'Soal Cerita',
    difficulty: 'sedang',
    stem: 'Dari 4 orang analis pria dan 3 orang analis wanita di sebuah dinas, akan dipilih tim delegasi beranggotakan tepat 3 orang untuk menghadiri forum kebijakan nasional. Jika komposisi tim diwajibkan terdiri atas tepat 2 pria dan 1 wanita, berapa banyak susunan tim delegasi berbeda yang dapat dibentuk?',
    media_svg: null,
    options: [
      { key: 'A', text: '9 susunan', svg: null, score: 0 },
      { key: 'B', text: '12 susunan', svg: null, score: 0 },
      { key: 'C', text: '18 susunan', svg: null, score: 5 },
      { key: 'D', text: '24 susunan', svg: null, score: 0 },
      { key: 'E', text: '35 susunan', svg: null, score: 0 },
    ],
    correct_key: 'C',
    explanation:
      'Gunakan kaidah kombinasi dan perkalian kejadian saling bebas: banyak cara memilih 2 pria dari 4 pria adalah C(4,2) = (4×3)/2 = 6 cara, dan memilih 1 wanita dari 3 wanita adalah C(3,1) = 3 cara. Total susunan berbeda = 6 × 3 = 18 susunan.',
  },
];
