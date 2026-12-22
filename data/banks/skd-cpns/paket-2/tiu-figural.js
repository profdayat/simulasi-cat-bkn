/**
 * Paket 2 — TIU Bagian 3: Kemampuan Figural (8 Soal, Pra-Acak No. 58–65)
 * Prediksi HOTS SKD 2026 (KepmenPANRB No. 674 Tahun 2026):
 * - Figural: Analogi (No. 58–59, 2 soal)
 * - Figural: Serial (No. 60–62, 3 soal)
 * - Figural: Penalaran Matriks (No. 63–65, 3 soal: Double-XOR, Double-AND Irisan, & Rotasi-Perspektif 4-Atribut)
 * Semua label SVG bebas nomor soal agar aman diacak di dalam TIU (31–65).
 */

import {
  buildAnalogyFrame,
  buildArithDotCellSvg,
  buildCompositeCompassCellSvg,
  buildLatticeSegmentCellSvg,
  buildMatrix3x3Frame,
  buildOptionBox,
  buildSequenceFrame,
  buildXorCellSvg,
  pointsToAttr,
  regularPolygonPoints,
  round2,
} from '../../../../scripts/lib/svg-builders.js';

// ==================== FIGURAL 1: ANALOGI TUKAR UKURAN + ROTASI 180 + WARNA (KUNCI: E) ====================
function renderRotatedPoly(shape, cx, cy, r, rotDeg, fill) {
  if (shape === 'circle') {
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="#1A3D64" stroke-width="2.2"/>`;
  }
  const sides = shape === 'triangle' ? 3 : shape === 'square' ? 4 : shape === 'pentagon' ? 5 : 6;
  const baseAngle = shape === 'square' ? -45 : -90;
  const pts = regularPolygonPoints(cx, cy, r, sides, baseAngle + rotDeg);
  return `<polygon points="${pointsToAttr(pts)}" fill="${fill}" stroke="#1A3D64" stroke-width="2.2" stroke-linejoin="round"/>`;
}

function renderPanelAnalogi1({ outerShape, outerRot, outerFill, innerShape, innerRot, innerFill }) {
  return (cx, cy) =>
    renderRotatedPoly(outerShape, cx, cy, 30, outerRot, outerFill) +
    renderRotatedPoly(innerShape, cx, cy, 12, innerRot, innerFill);
}

const P2_ANALOGI1_STEM_SVG = buildAnalogyFrame({
  renderA: renderPanelAnalogi1({
    outerShape: 'square',
    outerRot: 0,
    outerFill: '#FFFFFF',
    innerShape: 'triangle',
    innerRot: 0,
    innerFill: '#1E293B',
  }),
  renderB: renderPanelAnalogi1({
    outerShape: 'triangle',
    outerRot: 180,
    outerFill: '#FFFFFF',
    innerShape: 'square',
    innerRot: 180,
    innerFill: '#1E293B',
  }),
  renderC: renderPanelAnalogi1({
    outerShape: 'circle',
    outerRot: 0,
    outerFill: '#FFFFFF',
    innerShape: 'pentagon',
    innerRot: 0,
    innerFill: '#1E293B',
  }),
  label: 'Analogi Figural Pertukaran Ukuran Bangun dan Rotasi 180 Derajat',
});

const P2_ANALOGI1_OPTS = [
  { key: 'A', outerShape: 'pentagon', outerRot: 0, outerFill: '#FFFFFF', innerShape: 'circle', innerRot: 0, innerFill: '#1E293B' },
  { key: 'B', outerShape: 'pentagon', outerRot: 180, outerFill: '#1E293B', innerShape: 'circle', innerRot: 0, innerFill: '#FFFFFF' },
  { key: 'C', outerShape: 'pentagon', outerRot: 180, outerFill: '#FFFFFF', innerShape: 'square', innerRot: 0, innerFill: '#1E293B' },
  { key: 'D', outerShape: 'hexagon', outerRot: 180, outerFill: '#FFFFFF', innerShape: 'circle', innerRot: 0, innerFill: '#1E293B' },
  { key: 'E', outerShape: 'pentagon', outerRot: 180, outerFill: '#FFFFFF', innerShape: 'circle', innerRot: 0, innerFill: '#1E293B' }, // KUNCI
];

// ==================== FIGURAL 2: ANALOGI CERMIN VERTIKAL + SEKTOR 90 CW (KUNCI: B) ====================
function drawQuadSlice(cx, cy, r, quadIdx) {
  const startAngles = [-180, -90, 0, 90];
  const a1 = (startAngles[quadIdx] * Math.PI) / 180;
  const a2 = ((startAngles[quadIdx] + 90) * Math.PI) / 180;
  const x1 = round2(cx + r * Math.cos(a1));
  const y1 = round2(cy + r * Math.sin(a1));
  const x2 = round2(cx + r * Math.cos(a2));
  const y2 = round2(cy + r * Math.sin(a2));
  return `<path d="M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z" fill="#1A3D64"/>`;
}

function renderPanelAnalogi2({ quadIdx, capPos }) {
  return (cx, cy) => {
    const r = 24;
    const parts = [];
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" stroke="#1A3D64" stroke-width="2"/>`);
    parts.push(drawQuadSlice(cx, cy, r, quadIdx));
    parts.push(`<line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="#1A3D64" stroke-width="1.8"/>`);
    parts.push(`<line x1="${cx}" y1="${cy - r}" x2="${cx}" y2="${cy + r}" stroke="#1A3D64" stroke-width="1.8"/>`);
    if (capPos === 'top') {
      parts.push(`<polygon points="${cx},${cy - r - 13} ${cx - 8},${cy - r - 2} ${cx + 8},${cy - r - 2}" fill="#1D4ED8"/>`);
    } else {
      parts.push(`<polygon points="${cx},${cy + r + 13} ${cx - 8},${cy + r + 2} ${cx + 8},${cy + r + 2}" fill="#1D4ED8"/>`);
    }
    return parts.join('');
  };
}

const P2_ANALOGI2_STEM_SVG = buildAnalogyFrame({
  renderA: renderPanelAnalogi2({ quadIdx: 0, capPos: 'top' }),
  renderB: renderPanelAnalogi2({ quadIdx: 1, capPos: 'bottom' }),
  renderC: renderPanelAnalogi2({ quadIdx: 2, capPos: 'bottom' }),
  label: 'Analogi Figural Rotasi Kuadran Lingkaran dan Pembalikan Indikator Segitiga',
});

const P2_ANALOGI2_OPTS = [
  { key: 'A', quadIdx: 3, capPos: 'bottom' },
  { key: 'B', quadIdx: 3, capPos: 'top' }, // KUNCI
  { key: 'C', quadIdx: 1, capPos: 'top' },
  { key: 'D', quadIdx: 0, capPos: 'top' },
  { key: 'E', quadIdx: 2, capPos: 'top' },
];

// ==================== FIGURAL 3: SERIAL AKSELERASI SUDUT 8-SEKTOR + SIMBOL PUSAT (KUNCI: B) ====================
function renderWheelPanel({ sectorIdx, centerShape }) {
  return (cx, cy) => {
    const r = 34;
    const hubR = 13;
    const a1 = ((-90 + sectorIdx * 45) * Math.PI) / 180;
    const a2 = ((-90 + (sectorIdx + 1) * 45) * Math.PI) / 180;
    const x1 = round2(cx + r * Math.cos(a1));
    const y1 = round2(cy + r * Math.sin(a1));
    const x2 = round2(cx + r * Math.cos(a2));
    const y2 = round2(cy + r * Math.sin(a2));

    const parts = [];
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" stroke="#1A3D64" stroke-width="2"/>`);
    parts.push(`<path d="M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z" fill="#1D4ED8"/>`);
    for (let k = 0; k < 8; k++) {
      const ak = ((-90 + k * 45) * Math.PI) / 180;
      parts.push(
        `<line x1="${cx}" y1="${cy}" x2="${round2(cx + r * Math.cos(ak))}" y2="${round2(cy + r * Math.sin(ak))}" stroke="#64748B" stroke-width="1.2"/>`
      );
    }
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${hubR}" fill="#FFFFFF" stroke="#1A3D64" stroke-width="2"/>`);
    if (centerShape === 'circle') {
      parts.push(`<circle cx="${cx}" cy="${cy}" r="5.5" fill="#1E293B"/>`);
    } else if (centerShape === 'square') {
      parts.push(`<rect x="${cx - 5}" y="${cy - 5}" width="10" height="10" fill="#1E293B"/>`);
    } else {
      const tri = regularPolygonPoints(cx, cy + 1, 6.2, 3, -90);
      parts.push(`<polygon points="${pointsToAttr(tri)}" fill="#1E293B"/>`);
    }
    return parts.join('');
  };
}

const P2_SERIAL_STEM_SVG = buildSequenceFrame({
  renderPanels: [
    renderWheelPanel({ sectorIdx: 0, centerShape: 'circle' }),
    renderWheelPanel({ sectorIdx: 1, centerShape: 'square' }),
    renderWheelPanel({ sectorIdx: 3, centerShape: 'triangle' }),
    renderWheelPanel({ sectorIdx: 6, centerShape: 'circle' }),
  ],
  label: 'Serial Figural Roda Delapan Sektor dan Siklus Simbol Pusat',
});

const P2_SERIAL_OPTS = [
  { key: 'A', sectorIdx: 1, centerShape: 'square' },
  { key: 'B', sectorIdx: 2, centerShape: 'square' }, // KUNCI
  { key: 'C', sectorIdx: 2, centerShape: 'triangle' },
  { key: 'D', sectorIdx: 2, centerShape: 'circle' },
  { key: 'E', sectorIdx: 3, centerShape: 'square' },
];

// ==================== FIGURAL 4: SERIAL KISI SEGMEN 3-ATURAN (KUNCI: D) ====================
// (1) Sisi tepi berputar +90 CW: top -> right -> bottom -> left -> top
// (2) Sumbu tengah berputar +45 CW: horiz -> diag1 -> vert -> diag2 -> horiz
// (3) Simbol pusat siklus periode 3: dot -> ring -> diamond -> dot -> ring
export const P2_SEG_SERIAL_PANELS = [
  { segments: ['top', 'horiz'], centerMark: 'dot' },
  { segments: ['right', 'diag1'], centerMark: 'ring' },
  { segments: ['bottom', 'vert'], centerMark: 'diamond' },
  { segments: ['left', 'diag2'], centerMark: 'dot' },
];

export const P2_SEG_SERIAL_OPTS = [
  { key: 'A', segments: ['top', 'horiz'], centerMark: 'dot' },
  { key: 'B', segments: ['top', 'vert'], centerMark: 'ring' },
  { key: 'C', segments: ['bottom', 'horiz'], centerMark: 'ring' },
  { key: 'D', segments: ['top', 'horiz'], centerMark: 'ring' }, // KUNCI
  { key: 'E', segments: ['top', 'diag1'], centerMark: 'ring' },
];

const P2_SEG_SERIAL_STEM_SVG = buildSequenceFrame({
  renderPanels: P2_SEG_SERIAL_PANELS.map((cfg) => (cx, cy) => buildLatticeSegmentCellSvg({ ...cfg, cx, cy, r: 22 })),
  label: 'Serial Figural Kisi Segmen Garis Rotasi dan Siklus Simbol Pusat',
});

// ==================== FIGURAL 5: SERIAL ARITMETIKA TITIK + KOMPAS 135 CW (KUNCI: A) ====================
// (1) Jumlah titik bertambah +2: 1 -> 3 -> 5 -> 7 -> 9
// (2) Bingkai luar siklus 4: circle -> square -> diamond -> hexagon -> circle
// (3) Titik biru kompas bergeser +135 derajat CW (+3 langkah pada 8 arah): N -> BR -> W -> TR -> S
export const P2_DOT_SERIAL_PANELS = [
  { dotCount: 1, outerShape: 'circle', tickPos: 'N' },
  { dotCount: 3, outerShape: 'square', tickPos: 'BR' },
  { dotCount: 5, outerShape: 'diamond', tickPos: 'W' },
  { dotCount: 7, outerShape: 'hexagon', tickPos: 'TR' },
];

export const P2_DOT_SERIAL_OPTS = [
  { key: 'A', dotCount: 9, outerShape: 'circle', tickPos: 'S' }, // KUNCI
  { key: 'B', dotCount: 8, outerShape: 'circle', tickPos: 'S' },
  { key: 'C', dotCount: 9, outerShape: 'square', tickPos: 'S' },
  { key: 'D', dotCount: 9, outerShape: 'circle', tickPos: 'BR' },
  { key: 'E', dotCount: 9, outerShape: 'circle', tickPos: 'N' },
];

const P2_DOT_SERIAL_STEM_SVG = buildSequenceFrame({
  renderPanels: P2_DOT_SERIAL_PANELS.map((cfg) => (cx, cy) => buildArithDotCellSvg({ ...cfg, cx, cy, r: 25 })),
  label: 'Serial Figural Penambahan Titik, Siklus Bingkai, dan Kompas 135 Derajat',
});

// ==================== FIGURAL 6: MATRIKS 3x3 POLA XOR GANDA (KUNCI: C) ====================
export const P2_XOR_MATRIX = [
  [
    ['top', 'left'],
    ['top', 'right', 'diag1'],
    ['left', 'right', 'diag1'],
  ],
  [
    ['left', 'diag2'],
    ['bottom', 'diag1', 'center'],
    ['left', 'bottom', 'diag1', 'diag2', 'center'],
  ],
  [
    ['top', 'diag2'],
    ['top', 'right', 'bottom', 'center'],
    ['right', 'bottom', 'diag2', 'center'], // TARGET SEL (2,2)
  ],
];

const P2_XOR_OPT_CONFIGS = [
  { key: 'A', segs: ['right', 'bottom', 'diag1', 'center'] },
  { key: 'B', segs: ['right', 'bottom', 'diag2'] },
  { key: 'C', segs: ['right', 'bottom', 'diag2', 'center'] }, // KUNCI
  { key: 'D', segs: ['top', 'right', 'bottom', 'diag2', 'center'] },
  { key: 'E', segs: ['left', 'right', 'bottom', 'diag2', 'center'] },
];

const P2_XOR_STEM_SVG = buildMatrix3x3Frame({
  renderCell: (r, c, cx, cy) => buildXorCellSvg(P2_XOR_MATRIX[r][c], cx, cy, 24),
  label: 'Penalaran Matriks 3 kali 3 Pola Eliminasi Gabung XOR',
});

// ==================== FIGURAL 7: MATRIKS 3x3 IRISAN / AND GANDA (KUNCI: B) ====================
// Berlaku irisan himpunan (AND) pada setiap baris DAN setiap kolom:
// Col[2] = Col[0] ∩ Col[1]  DAN  Row[2] = Row[0] ∩ Row[1]
export const P2_AND_MATRIX = [
  [
    { segments: ['top', 'left', 'horiz', 'vert', 'diag2'], centerMark: 'dot' },
    { segments: ['top', 'right', 'horiz', 'diag1', 'diag2'], centerMark: 'dot' },
    { segments: ['top', 'horiz', 'diag2'], centerMark: 'dot' },
  ],
  [
    { segments: ['top', 'left', 'bottom', 'vert', 'diag2'], centerMark: 'ring' },
    { segments: ['top', 'right', 'bottom', 'diag1', 'diag2'], centerMark: 'ring' },
    { segments: ['top', 'bottom', 'diag2'], centerMark: 'ring' },
  ],
  [
    { segments: ['top', 'left', 'vert', 'diag2'], centerMark: null },
    { segments: ['top', 'right', 'diag1', 'diag2'], centerMark: null },
    { segments: ['top', 'diag2'], centerMark: null }, // TARGET SEL (2,2)
  ],
];

export const P2_AND_OPTS = [
  { key: 'A', segments: ['top', 'diag1'], centerMark: null },
  { key: 'B', segments: ['top', 'diag2'], centerMark: null }, // KUNCI
  { key: 'C', segments: ['top', 'horiz', 'diag2'], centerMark: null },
  { key: 'D', segments: ['top', 'diag2'], centerMark: 'dot' },
  { key: 'E', segments: ['left', 'right', 'diag1', 'vert'], centerMark: null },
];

const P2_AND_STEM_SVG = buildMatrix3x3Frame({
  renderCell: (r, c, cx, cy) => buildLatticeSegmentCellSvg({ ...P2_AND_MATRIX[r][c], cx, cy, r: 24 }),
  label: 'Penalaran Matriks 3 kali 3 Pola Irisan Elemen',
});

// ==================== FIGURAL 8: MATRIKS 3x3 ROTASI-PERSPEKTIF 4-ATRIBUT (KUNCI: E) ====================
// (1) Bangun pusat: Latin Square {circle, square, triangle} -> target (2,2) = square
// (2) Isian bangun: Latin Square {white, hatched, dark} -> target (2,2) = white
// (3) Arah panah: +90 deg CW per geser kanan, +180 deg per geser bawah -> target (2,2) = 90 deg (bawah)
// (4) Penanda tepi biru: Latin Square {TC, MR, BC} -> target (2,2) = MR
export const P2_ROT_MATRIX = [
  [
    { shape: 'circle', fillMode: 'white', arrowDeg: -90, markerPos: 'TC' },
    { shape: 'square', fillMode: 'hatched', arrowDeg: 0, markerPos: 'MR' },
    { shape: 'triangle', fillMode: 'dark', arrowDeg: 90, markerPos: 'BC' },
  ],
  [
    { shape: 'square', fillMode: 'dark', arrowDeg: 90, markerPos: 'MR' },
    { shape: 'triangle', fillMode: 'white', arrowDeg: 180, markerPos: 'BC' },
    { shape: 'circle', fillMode: 'hatched', arrowDeg: -90, markerPos: 'TC' },
  ],
  [
    { shape: 'triangle', fillMode: 'hatched', arrowDeg: -90, markerPos: 'BC' },
    { shape: 'circle', fillMode: 'dark', arrowDeg: 0, markerPos: 'TC' },
    { shape: 'square', fillMode: 'white', arrowDeg: 90, markerPos: 'MR' }, // TARGET SEL (2,2)
  ],
];

export const P2_ROT_OPTS = [
  { key: 'A', shape: 'square', fillMode: 'hatched', arrowDeg: 90, markerPos: 'MR' },
  { key: 'B', shape: 'square', fillMode: 'white', arrowDeg: -90, markerPos: 'MR' },
  { key: 'C', shape: 'square', fillMode: 'white', arrowDeg: 90, markerPos: 'TC' },
  { key: 'D', shape: 'triangle', fillMode: 'white', arrowDeg: 90, markerPos: 'MR' },
  { key: 'E', shape: 'square', fillMode: 'white', arrowDeg: 90, markerPos: 'MR' }, // KUNCI
];

const P2_ROT_STEM_SVG = buildMatrix3x3Frame({
  renderCell: (r, c, cx, cy) => buildCompositeCompassCellSvg({ ...P2_ROT_MATRIX[r][c], cx, cy, r: 20 }),
  label: 'Penalaran Matriks 3 kali 3 Multi-Perspektif 4 Atribut',
});

export const TIU_FIGURAL_QUESTIONS = [
  {
    question_no: 58,
    subtest: 'TIU',
    subtopic: 'Figural: Analogi',
    difficulty: 'mudah',
    stem: 'Amati transformasi gambar pasangan sebelah kiri, kemudian pilih gambar pengganti tanda tanya (?) yang menerapkan perubahan serupa pada pasangan kanan!',
    media_svg: P2_ANALOGI1_STEM_SVG,
    options: P2_ANALOGI1_OPTS.map((cfg) => ({
      key: cfg.key,
      text: '',
      svg: buildOptionBox({
        innerSvg: renderPanelAnalogi1(cfg)(50, 50),
        label: `Opsi ${cfg.key} Figural Analogi Tukar Ukuran`,
      }),
      score: cfg.key === 'E' ? 5 : 0,
    })),
    correct_key: 'E',
    explanation:
      'Aturan transformasi dari panel pertama ke kedua: bangun kecil di dalam membesar menjadi bangun luar berwarna putih sembari berputar 180 derajat, sedangkan bangun luar mengecil menjadi bangun gelap di tengah. Diterapkan pada lingkaran putih berisi segilima gelap menghadap ke atas, hasilnya adalah segilima putih menghadap ke bawah (berputar 180 derajat) dengan lingkaran gelap di tengah (opsi E).',
  },
  {
    question_no: 59,
    subtest: 'TIU',
    subtopic: 'Figural: Analogi',
    difficulty: 'sedang',
    stem: 'Berdasarkan pola hubungan gambar pada pasangan kiri, pilihlah gambar yang tepat untuk melengkapi pasangan sebelah kanan!',
    media_svg: P2_ANALOGI2_STEM_SVG,
    options: P2_ANALOGI2_OPTS.map((cfg) => ({
      key: cfg.key,
      text: '',
      svg: buildOptionBox({
        innerSvg: renderPanelAnalogi2(cfg)(50, 50),
        label: `Opsi ${cfg.key} Figural Analogi Kuadran`,
      }),
      score: cfg.key === 'B' ? 5 : 0,
    })),
    correct_key: 'B',
    explanation:
      'Terdapat dua perubahan berpasangan: (1) sektor kuadran gelap di dalam lingkaran bergeser 90 derajat searah jarum jam (dari kiri-atas ke kanan-atas), dan (2) segitiga penunjuk biru di luar lingkaran berpindah sisi secara vertikal sekaligus berbalik arah (dari atas ke bawah). Pada gambar ketiga (kuadran kanan-bawah, segitiga di bawah), hasilnya adalah kuadran kiri-bawah dengan segitiga di atas (opsi B).',
  },
  {
    question_no: 60,
    subtest: 'TIU',
    subtopic: 'Figural: Serial',
    difficulty: 'sulit',
    stem: 'Perhatikan urutan perubahan sektor terarsir dan simbol pada pusat lingkaran dari panel pertama sampai keempat. Gambar manakah yang melanjutkan pola serial pada tanda tanya (?)?',
    media_svg: P2_SERIAL_STEM_SVG,
    options: P2_SERIAL_OPTS.map((cfg) => ({
      key: cfg.key,
      text: '',
      svg: buildOptionBox({
        innerSvg: renderWheelPanel(cfg)(50, 50),
        label: `Opsi ${cfg.key} Figural Serial Roda 8 Sektor`,
      }),
      score: cfg.key === 'B' ? 5 : 0,
    })),
    correct_key: 'B',
    explanation:
      'Amati dua pola berurutan: (1) Sektor biru bergeser searah jarum jam dengan loncatan bertambah +1 tiap langkah: dari sektor ke-1 (+1 -> ke-2), lalu (+2 -> ke-4), lalu (+3 -> ke-7). Langkah berikutnya bertambah +4 sektor searah jarum jam sehingga jatuh tepat di sektor ke-3 (arah pukul 03.00–04.30); (2) Simbol pusat berulang siklus 3 bentuk: lingkaran -> persegi -> segitiga -> lingkaran -> persegi. Jadi jawaban tepat adalah opsi B.',
  },
  {
    question_no: 61,
    subtest: 'TIU',
    subtopic: 'Figural: Serial',
    difficulty: 'sedang',
    stem: 'Cermati pergeseran garis tepi, rotasi garis sumbu tengah, dan perubahan simbol pusat pada deret kotak berikut. Gambar manakah yang melengkapi panel bertanda tanya (?)?',
    media_svg: P2_SEG_SERIAL_STEM_SVG,
    options: P2_SEG_SERIAL_OPTS.map((cfg) => ({
      key: cfg.key,
      text: '',
      svg: buildOptionBox({
        innerSvg: buildLatticeSegmentCellSvg({ ...cfg, cx: 50, cy: 50, r: 25 }),
        label: `Opsi ${cfg.key} Figural Serial Kisi Segmen`,
      }),
      score: cfg.key === 'D' ? 5 : 0,
    })),
    correct_key: 'D',
    explanation:
      'Ada tiga aturan konsisten: (1) Garis tepi berputar 90 derajat searah jarum jam (atas -> kanan -> bawah -> kiri -> kembali ke atas); (2) Garis sumbu tengah berputar 45 derajat searah jarum jam (mendatar -> diagonal kiri-atas ke kanan-bawah -> tegak -> diagonal kanan-atas ke kiri-bawah -> mendatar); (3) Simbol pusat berulang siklus 3 bentuk: titik penuh -> cincin kosong -> belah ketupat -> titik penuh -> cincin kosong. Hasil yang sesuai adalah opsi D.',
  },
  {
    question_no: 62,
    subtest: 'TIU',
    subtopic: 'Figural: Serial',
    difficulty: 'sedang',
    stem: 'Amati pola pertumbuhan jumlah titik, pergantian bangun bingkai, dan pergerakan titik biru luar pada kelima panel berikut. Gambar manakah yang tepat menggantikan tanda tanya (?)?',
    media_svg: P2_DOT_SERIAL_STEM_SVG,
    options: P2_DOT_SERIAL_OPTS.map((cfg) => ({
      key: cfg.key,
      text: '',
      svg: buildOptionBox({
        innerSvg: buildArithDotCellSvg({ ...cfg, cx: 50, cy: 50, r: 27 }),
        label: `Opsi ${cfg.key} Figural Serial Titik Kompas`,
      }),
      score: cfg.key === 'A' ? 5 : 0,
    })),
    correct_key: 'A',
    explanation:
      'Setiap langkah maju memicu tiga perubahan sekaligus: (1) Jumlah titik hitam di dalam bangun bertambah +2 (1 -> 3 -> 5 -> 7 -> 9 titik); (2) Bentuk bingkai bergilir dalam siklus 4 bangun (lingkaran -> persegi -> belah ketupat -> segienam -> kembali ke lingkaran); (3) Titik biru kompas luar bergeser 135 derajat searah jarum jam pada 8 arah mata angin (utara -> tenggara -> barat -> timur laut -> selatan). Pilihan tepat adalah opsi A.',
  },
  {
    question_no: 63,
    subtest: 'TIU',
    subtopic: 'Figural: Penalaran Matriks',
    difficulty: 'sulit',
    stem: 'Cermati matriks figural 3×3 berikut. Setiap baris dan kolom menerapkan aturan penggabungan serta eliminasi elemen garis dan titik pusat secara konsisten. Gambar manakah yang tepat menggantikan tanda tanya (?)?',
    media_svg: P2_XOR_STEM_SVG,
    options: P2_XOR_OPT_CONFIGS.map((cfg) => ({
      key: cfg.key,
      text: '',
      svg: buildOptionBox({
        innerSvg: buildXorCellSvg(cfg.segs, 50, 50, 26),
        label: `Opsi ${cfg.key} Matriks Eliminasi Gabung`,
      }),
      score: cfg.key === 'C' ? 5 : 0,
    })),
    correct_key: 'C',
    explanation:
      'Matriks mengikuti aturan logika XOR (eliminasi bagian yang sama, gabung bagian yang berbeda) baik secara mendatar (Kolom 1 XOR Kolom 2 = Kolom 3) maupun menurun (Baris 1 XOR Baris 2 = Baris 3). Pada baris ke-3, garis atas muncul di keduanya sehingga saling menghapus, sedangkan garis kanan, garis bawah, diagonal kanan-atas ke kiri-bawah, dan titik biru tengah hanya muncul sekali masing-masing sehingga tetap dipertahankan. Hasil yang tepat adalah opsi C.',
  },
  {
    question_no: 64,
    subtest: 'TIU',
    subtopic: 'Figural: Penalaran Matriks',
    difficulty: 'sedang',
    stem: 'Selidiki kaidah irisan himpunan segmen garis serta tanda pusat antarelemen kisi sembilan petak berikut baik mendatar maupun menurun. Diagram opsi manakah yang semestinya menempati posisi bertanda tanya (?) tersebut?',
    media_svg: P2_AND_STEM_SVG,
    options: P2_AND_OPTS.map((cfg) => ({
      key: cfg.key,
      text: '',
      svg: buildOptionBox({
        innerSvg: buildLatticeSegmentCellSvg({ ...cfg, cx: 50, cy: 50, r: 25 }),
        label: `Opsi ${cfg.key} Matriks Irisan Himpunan`,
      }),
      score: cfg.key === 'B' ? 5 : 0,
    })),
    correct_key: 'B',
    explanation:
      'Matriks menerapkan operasi irisan himpunan (AND) secara mendatar maupun menurun: elemen garis atau simbol pusat hanya dipertahankan di kotak ke-3 apabila muncul di kedua kotak sebelumnya sekaligus. Pada baris ke-3, segmen yang hadir di kolom 1 maupun kolom 2 hanyalah garis tepi atas dan garis diagonal kanan-atas ke kiri-bawah tanpa simbol pusat. Hasil yang sama juga diperoleh dari irisan kolom ke-3 (opsi B).',
  },
  {
    question_no: 65,
    subtest: 'TIU',
    subtopic: 'Figural: Penalaran Matriks',
    difficulty: 'sulit',
    stem: 'Analisis matriks figural 3×3 berikut dari seluruh perspektif: jenis bangun, pola isian, arah panah, serta posisi kotak biru di tepi. Gambar manakah yang tepat menggantikan tanda tanya (?)?',
    media_svg: P2_ROT_STEM_SVG,
    options: P2_ROT_OPTS.map((cfg) => ({
      key: cfg.key,
      text: '',
      svg: buildOptionBox({
        innerSvg: buildCompositeCompassCellSvg({ ...cfg, cx: 50, cy: 50, r: 20 }),
        label: `Opsi ${cfg.key} Matriks Multi-Perspektif`,
      }),
      score: cfg.key === 'E' ? 5 : 0,
    })),
    correct_key: 'E',
    explanation:
      'Keempat atribut mengikuti aturan ketat baris dan kolom: (1) Bangun {lingkaran, persegi, segitiga} muncul tepat sekali per baris dan kolom -> tersisa persegi; (2) Pola isian {putih, arsir garis, gelap} muncul tepat sekali per baris dan kolom -> tersisa putih; (3) Arah panah berputar +90 derajat searah jarum jam tiap bergeser ke kanan dan berbalik 180 derajat tiap turun satu baris -> pada baris ke-3 menjadi atas -> kanan -> bawah (90 derajat); (4) Penanda tepi biru {atas, kanan, bawah} muncul tepat sekali per baris dan kolom -> tersisa kanan. Kombinasi lengkapnya ada pada opsi E.',
  },
];
