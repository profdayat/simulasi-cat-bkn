import { OPTION_KEYS, SKD_RULES } from './rules.js';

const TWK_SUBTOPICS = [
  'Nasionalisme',
  'Integritas',
  'Bela Negara',
  'Empat Konsensus Kebangsaan',
  'Bahasa Indonesia',
];

const TIU_SUBTOPICS = [
  'Silogisme',
  'Penalaran Induktif',
  'Penalaran Analitis',
  'Deret Angka',
  'Berhitung',
  'Perbandingan Kuantitatif',
  'Soal Cerita',
  'Figural: Serial',
  'Figural: Analogi',
  'Figural: Penalaran Matriks',
];

const TKP_SUBTOPICS = [
  'Pelayanan Publik',
  'Jejaring Kerja',
  'Sosial Budaya',
  'Adaptasi terhadap Perkembangan TIK',
  'Profesionalisme',
  'Anti Radikalisme',
];

function buildFiguralStemSvg(questionNo) {
  if (questionNo === 60) {
    return [
      '<svg viewBox="0 0 380 96" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Placeholder Deret Gambar Figural">',
      '  <rect x="6" y="8" width="80" height="80" rx="6" fill="#F8FAFC" stroke="#1A3D64" stroke-width="2"/>',
      '  <circle cx="46" cy="48" r="18" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>',
      '  <line x1="46" y1="30" x2="46" y2="48" stroke="#1A3D64" stroke-width="2.5"/>',
      '  <rect x="102" y="8" width="80" height="80" rx="6" fill="#F8FAFC" stroke="#1A3D64" stroke-width="2"/>',
      '  <circle cx="142" cy="48" r="18" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>',
      '  <line x1="142" y1="48" x2="160" y2="48" stroke="#1A3D64" stroke-width="2.5"/>',
      '  <rect x="198" y="8" width="80" height="80" rx="6" fill="#F8FAFC" stroke="#1A3D64" stroke-width="2"/>',
      '  <circle cx="238" cy="48" r="18" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>',
      '  <line x1="238" y1="48" x2="238" y2="66" stroke="#1A3D64" stroke-width="2.5"/>',
      '  <rect x="294" y="8" width="80" height="80" rx="6" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="2" stroke-dasharray="5 4"/>',
      '  <text x="334" y="56" text-anchor="middle" font-size="24" font-weight="700" fill="#1D4ED8">?</text>',
      '</svg>',
    ].join('\n');
  }

  // No. 61: pola poligon untuk menemani opsi SVG A-E
  return [
    '<svg viewBox="0 0 380 96" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Placeholder Pola Figural Sisi Bangun">',
    '  <rect x="6" y="8" width="80" height="80" rx="6" fill="#F8FAFC" stroke="#1A3D64" stroke-width="2"/>',
    '  <polygon points="46,24 68,68 24,68" fill="#E0F2FE" stroke="#0369A1" stroke-width="2"/>',
    '  <rect x="102" y="8" width="80" height="80" rx="6" fill="#F8FAFC" stroke="#1A3D64" stroke-width="2"/>',
    '  <rect x="122" y="28" width="40" height="40" fill="#E0F2FE" stroke="#0369A1" stroke-width="2"/>',
    '  <rect x="198" y="8" width="80" height="80" rx="6" fill="#F8FAFC" stroke="#1A3D64" stroke-width="2"/>',
    '  <polygon points="238,24 259,40 251,66 225,66 217,40" fill="#E0F2FE" stroke="#0369A1" stroke-width="2"/>',
    '  <rect x="294" y="8" width="80" height="80" rx="6" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="2" stroke-dasharray="5 4"/>',
    '  <text x="334" y="56" text-anchor="middle" font-size="24" font-weight="700" fill="#1D4ED8">?</text>',
    '</svg>',
  ].join('\n');
}

function buildFiguralOptionSvg(key) {
  const shapes = {
    A: '<circle cx="40" cy="30" r="18" fill="#F1F5F9" stroke="#1A3D64" stroke-width="2"/>',
    B: '<polygon points="40,12 56,21 56,39 40,48 24,39 24,21" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2"/>',
    C: '<polygon points="40,12 58,46 22,46" fill="#F1F5F9" stroke="#1A3D64" stroke-width="2"/>',
    D: '<rect x="22" y="14" width="36" height="32" fill="#F1F5F9" stroke="#1A3D64" stroke-width="2"/>',
    E: '<polygon points="40,10 58,30 40,50 22,30" fill="#F1F5F9" stroke="#1A3D64" stroke-width="2"/>',
  };
  return [
    `<svg viewBox="0 0 80 60" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Placeholder Opsi ${key}">`,
    `  ${shapes[key] || shapes.A}`,
    '</svg>',
  ].join('\n');
}

/**
 * Menghasilkan 110 slot placeholder struktural khusus Sandbox Uji Cangkang.
 * Paket 1, Paket 2, dan Paket 3 tetap 100% kosong sampai diisi oleh pengguna.
 */
export function buildSandboxQuestions() {
  const questions = [];

  for (let no = 1; no <= SKD_RULES.totalQuestions; no++) {
    let subtest = 'TWK';
    let subtopic = '';
    if (no <= 30) {
      subtest = 'TWK';
      subtopic = TWK_SUBTOPICS[(no - 1) % TWK_SUBTOPICS.length];
    } else if (no <= 65) {
      subtest = 'TIU';
      subtopic = no === 60
        ? 'Figural: Serial'
        : no === 61
          ? 'Figural: Penalaran Matriks'
          : TIU_SUBTOPICS[(no - 31) % TIU_SUBTOPICS.length];
    } else {
      subtest = 'TKP';
      subtopic = TKP_SUBTOPICS[(no - 66) % TKP_SUBTOPICS.length];
    }

    const correctIdx = no === 61 ? 1 : (no - 1) % 5; // No.61 menguji opsi B (segi enam)
    const correctKey = OPTION_KEYS[correctIdx];
    const isFiguralStem = no === 60 || no === 61;
    const isFiguralOptions = no === 61;

    let options;
    let explanation;

    if (subtest === 'TWK' || subtest === 'TIU') {
      options = OPTION_KEYS.map((key, idx) => {
        const isAnswer = idx === correctIdx;
        return {
          key,
          text: isFiguralOptions
            ? `Bentuk placeholder ${key}${isAnswer ? ' (simulasi kunci uji cangkang)' : ''}`
            : `Opsi ${key} — Slot uji cangkang ${subtest} No. ${no} (${isAnswer ? 'simulasi kunci bernilai +5' : 'simulasi distraktor 0'})`,
          svg: isFiguralOptions ? buildFiguralOptionSvg(key) : null,
          score: isAnswer ? 5 : 0,
        };
      });

      explanation = [
        `Slot Sandbox No. ${no} (${subtest} — ${subtopic}) dirancang hanya untuk menguji antarmuka CAT BKN lokal.`,
        `Kunci placeholder untuk nomor ini adalah ${correctKey} (+5 poin), sedangkan opsi lain bernilai 0 sesuai aturan ${subtest}.`,
        isFiguralStem ? 'Nomor ini juga menguji rendering inline SVG figural pada layar ujian dan halaman pembahasan.' : '',
      ]
        .filter(Boolean)
        .join(' ');
    } else {
      // TKP: semua 5 opsi merupakan permutasi skor 1..5, dengan skor 5 berputar rata di A..E
      options = OPTION_KEYS.map((key, idx) => {
        const dist = (idx - correctIdx + 5) % 5;
        const score = 5 - dist; // dist 0 -> 5, 1 -> 4, 2 -> 3, 3 -> 2, 4 -> 1
        return {
          key,
          text: `Opsi ${key} — Slot simulasi skenario ${subtopic} No. ${no} (bobot uji ${score} poin)`,
          svg: null,
          score,
        };
      });

      explanation = `Slot Sandbox No. ${no} (TKP — ${subtopic}) memverifikasi pembobotan TKP rentang 1 s.d. 5 pada tabel Result & filter "TKP < 5". Opsi optimal pada placeholder ini adalah ${correctKey} (bobot 5).`;
    }

    const stemLines = [
      `[PLACEHOLDER UJI CANGKANG — BUKAN SOAL ASLI]`,
      `Slot ${subtest} Nomor ${no} (Subtopik: ${subtopic}).`,
      isFiguralStem
        ? 'Blok gambar vektor di bawah ini adalah contoh visual untuk memastikan fitur soal Figural tampil rapi dan presisi di antarmuka CAT.'
        : 'Gunakan soal placeholder ini untuk menguji alur klik opsi A–E, tombol "Simpan dan Lanjutkan" vs "Lewatkan Soal ini", perubahan warna kotak merah-hijau, timer mundur, serta halaman Result & Riwayat Nilai.',
    ];

    questions.push({
      question_no: no,
      subtest,
      subtopic,
      stem: stemLines.join('\n'),
      media_svg: isFiguralStem ? buildFiguralStemSvg(no) : null,
      options,
      correct_key: correctKey,
      explanation,
      difficulty: no % 3 === 0 ? 'sulit' : no % 2 === 0 ? 'sedang' : 'mudah',
    });
  }

  return questions;
}
