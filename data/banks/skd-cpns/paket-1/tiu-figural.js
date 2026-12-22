/**
 * Paket 1 — TIU Bagian 3: Kemampuan Figural (8 Soal, No. 58–65)
 * Standar KepmenPANRB No. 674 Tahun 2026:
 * - Figural: Analogi (No. 58–59, 2 soal)
 * - Figural: Serial (No. 60–62, 3 soal)
 * - Figural: Penalaran Matriks (No. 63–65, 3 soal)
 * Semua SVG dihasilkan deterministik & aman XSS melalui scripts/lib/svg-builders.js.
 */

import {
  buildAnalogyFrame,
  buildArithDotCellSvg,
  buildCompositeCompassCellSvg,
  buildMatrix3x3Frame,
  buildOptionBox,
  buildSequenceFrame,
  drawArrow,
  drawStyledShape,
  pointsToAttr,
  regularPolygonPoints,
  round2,
} from '../../../../scripts/lib/svg-builders.js';

// ==================== SOAL 58: ANALOGI GAMBAR 1 (KUNCI: D) ====================
function renderPanel58({ outerShape, outerFill, innerShape, innerPos }) {
  const fillOuter = outerFill === 'dark' ? '#1E293B' : '#FFFFFF';
  const fillInner = outerFill === 'dark' ? '#FFFFFF' : '#1E293B';
  const strokeInner = outerFill === 'dark' ? '#FFFFFF' : '#1E293B';

  const offsets = {
    TL: [-11, -11],
    TR: [11, -11],
    BR: [11, 11],
    BL: [-11, 11],
  };

  return (cx, cy) => {
    const [dx, dy] = offsets[innerPos];
    const outerSvg =
      outerShape === 'square'
        ? `<rect x="${cx - 28}" y="${cy - 28}" width="56" height="56" rx="3" fill="${fillOuter}" stroke="#1A3D64" stroke-width="2.4"/>`
        : `<circle cx="${cx}" cy="${cy}" r="30" fill="${fillOuter}" stroke="#1A3D64" stroke-width="2.4"/>`;

    let innerSvg = '';
    if (innerShape === 'triangle') {
      const pts = regularPolygonPoints(cx + dx, cy + dy + 1, 7.5, 3, -90);
      innerSvg = `<polygon points="${pointsToAttr(pts)}" fill="${fillInner}" stroke="${strokeInner}" stroke-width="1.5"/>`;
    } else {
      innerSvg = `<rect x="${cx + dx - 5.5}" y="${cy + dy - 5.5}" width="11" height="11" fill="${fillInner}" stroke="${strokeInner}" stroke-width="1.5"/>`;
    }
    return outerSvg + innerSvg;
  };
}

const Q58_STEM_SVG = buildAnalogyFrame({
  renderA: renderPanel58({ outerShape: 'square', outerFill: 'white', innerShape: 'triangle', innerPos: 'TL' }),
  renderB: renderPanel58({ outerShape: 'square', outerFill: 'dark', innerShape: 'triangle', innerPos: 'TR' }),
  renderC: renderPanel58({ outerShape: 'circle', outerFill: 'white', innerShape: 'square', innerPos: 'TR' }),
  label: 'Analogi Figural 1: rotasi posisi dalam 90 derajat searah jarum jam dan pembalikan warna',
});

const Q58_OPT_CONFIGS = [
  { key: 'A', outerShape: 'circle', outerFill: 'white', innerShape: 'square', innerPos: 'BR' },
  { key: 'B', outerShape: 'circle', outerFill: 'dark', innerShape: 'square', innerPos: 'TL' },
  { key: 'C', outerShape: 'circle', outerFill: 'dark', innerShape: 'square', innerPos: 'BL' },
  { key: 'D', outerShape: 'circle', outerFill: 'dark', innerShape: 'square', innerPos: 'BR' }, // KUNCI
  { key: 'E', outerShape: 'circle', outerFill: 'dark', innerShape: 'triangle', innerPos: 'BR' },
];

// ==================== SOAL 59: ANALOGI GAMBAR 2 (KUNCI: B) ====================
function renderPanel59({ sides, arrowDir, dots }) {
  return (cx, cy) => {
    const pts = regularPolygonPoints(cx, cy + 2, 23, sides, -90);
    const poly = `<polygon points="${pointsToAttr(pts)}" fill="#FFFFFF" stroke="#1A3D64" stroke-width="2.3" stroke-linejoin="round"/>`;
    const arrow =
      arrowDir === 'right'
        ? drawArrow({ x1: cx - 14, y1: cy - 30, x2: cx + 14, y2: cy - 30, color: '#1D4ED8', strokeWidth: 2.3, headSize: 6 })
        : drawArrow({ x1: cx + 14, y1: cy - 30, x2: cx - 14, y2: cy - 30, color: '#1D4ED8', strokeWidth: 2.3, headSize: 6 });

    const dotPositions = {
      1: [[0, 2]],
      2: [[-6, 2], [6, 2]],
      3: [[-8, 5], [8, 5], [0, -5]],
      4: [[-6, -4], [6, -4], [-6, 8], [6, 8]],
    };
    const dotSvg = (dotPositions[dots] || [])
      .map(([dx, dy]) => `<circle cx="${cx + dx}" cy="${cy + dy}" r="3.4" fill="#1E293B"/>`)
      .join('');
    return poly + arrow + dotSvg;
  };
}

const Q59_STEM_SVG = buildAnalogyFrame({
  renderA: renderPanel59({ sides: 3, arrowDir: 'right', dots: 1 }),
  renderB: renderPanel59({ sides: 4, arrowDir: 'left', dots: 2 }),
  renderC: renderPanel59({ sides: 5, arrowDir: 'left', dots: 2 }),
  label: 'Analogi Figural 2: penambahan sisi poligon, pembalikan arah panah, dan penambahan titik',
});

const Q59_OPT_CONFIGS = [
  { key: 'A', sides: 6, arrowDir: 'left', dots: 3 },
  { key: 'B', sides: 6, arrowDir: 'right', dots: 3 }, // KUNCI
  { key: 'C', sides: 6, arrowDir: 'right', dots: 2 },
  { key: 'D', sides: 5, arrowDir: 'right', dots: 3 },
  { key: 'E', sides: 6, arrowDir: 'right', dots: 4 },
];

// ==================== SOAL 60: SERIAL GAMBAR 1 (KISI 3x3 DUA ELEMEN, KUNCI: D) ====================
const RING_CELL_COORDS = [
  [-1, -1], // 0 TL
  [0, -1],  // 1 TC
  [1, -1],  // 2 TR
  [1, 0],   // 3 MR
  [1, 1],   // 4 BR
  [0, 1],   // 5 BC
  [-1, 1],  // 6 BL
  [-1, 0],  // 7 ML
];

function renderGridPanel60({ sqIdx, cirIdx, cirFill }) {
  return (cx, cy) => {
    const cell = 22;
    const total = cell * 3;
    const x0 = cx - total / 2;
    const y0 = cy - total / 2;
    const parts = [];

    parts.push(`<rect x="${x0}" y="${y0}" width="${total}" height="${total}" fill="#FFFFFF" stroke="#64748B" stroke-width="1.5"/>`);
    for (let i = 1; i <= 2; i++) {
      parts.push(`<line x1="${x0 + i * cell}" y1="${y0}" x2="${x0 + i * cell}" y2="${y0 + total}" stroke="#CBD5E1" stroke-width="1.2"/>`);
      parts.push(`<line x1="${x0}" y1="${y0 + i * cell}" x2="${x0 + total}" y2="${y0 + i * cell}" stroke="#CBD5E1" stroke-width="1.2"/>`);
    }

    const [sx, sy] = RING_CELL_COORDS[sqIdx];
    const sqCx = cx + sx * cell;
    const sqCy = cy + sy * cell;
    parts.push(`<rect x="${sqCx - 6.5}" y="${sqCy - 6.5}" width="13" height="13" fill="#1A3D64"/>`);

    const [kx, ky] = RING_CELL_COORDS[cirIdx];
    const cCx = cx + kx * cell;
    const cCy = cy + ky * cell;
    parts.push(
      `<circle cx="${cCx}" cy="${cCy}" r="6.8" fill="${cirFill === 'dark' ? '#1E293B' : '#FFFFFF'}" stroke="#1A3D64" stroke-width="2"/>`
    );

    return parts.join('');
  };
}

const Q60_STEM_SVG = buildSequenceFrame({
  renderPanels: [
    renderGridPanel60({ sqIdx: 0, cirIdx: 5, cirFill: 'white' }),
    renderGridPanel60({ sqIdx: 2, cirIdx: 6, cirFill: 'dark' }),
    renderGridPanel60({ sqIdx: 4, cirIdx: 7, cirFill: 'white' }),
    renderGridPanel60({ sqIdx: 6, cirIdx: 0, cirFill: 'dark' }),
  ],
  label: 'Serial Figural 1: pergeseran dua elemen pada kisi 3 kali 3',
});

const Q60_OPT_CONFIGS = [
  { key: 'A', sqIdx: 2, cirIdx: 1, cirFill: 'white' },
  { key: 'B', sqIdx: 0, cirIdx: 1, cirFill: 'dark' },
  { key: 'C', sqIdx: 0, cirIdx: 7, cirFill: 'white' },
  { key: 'D', sqIdx: 0, cirIdx: 1, cirFill: 'white' }, // KUNCI
  { key: 'E', sqIdx: 6, cirIdx: 1, cirFill: 'white' },
];

// ==================== SOAL 61: SERIAL GAMBAR 2 (PANAH +45 & TITIK, KUNCI: C) ====================
function renderSeqPanel61({ angleDeg, dots }) {
  return (cx, cy) => {
    const circleY = cy - 7;
    const r = 23;
    const rad = (angleDeg * Math.PI) / 180;
    const tx = cx + (r - 5) * Math.cos(rad);
    const ty = circleY + (r - 5) * Math.sin(rad);

    const parts = [];
    parts.push(`<circle cx="${cx}" cy="${circleY}" r="${r}" fill="#FFFFFF" stroke="#1A3D64" stroke-width="2.1"/>`);
    parts.push(`<circle cx="${cx}" cy="${circleY}" r="3" fill="#1A3D64"/>`);
    parts.push(drawArrow({ x1: cx, y1: circleY, x2: tx, y2: ty, color: '#1D4ED8', strokeWidth: 2.5, headSize: 6.5 }));

    const spacing = 11;
    const startX = cx - ((dots - 1) * spacing) / 2;
    const dotY = cy + 28;
    for (let i = 0; i < dots; i++) {
      parts.push(`<circle cx="${round2(startX + i * spacing)}" cy="${dotY}" r="3.4" fill="#1E293B"/>`);
    }
    return parts.join('');
  };
}

const Q61_STEM_SVG = buildSequenceFrame({
  renderPanels: [
    renderSeqPanel61({ angleDeg: -90, dots: 1 }),
    renderSeqPanel61({ angleDeg: -45, dots: 2 }),
    renderSeqPanel61({ angleDeg: 0, dots: 3 }),
    renderSeqPanel61({ angleDeg: 45, dots: 4 }),
  ],
  label: 'Serial Figural 2: rotasi panah 45 derajat searah jarum jam dan penambahan titik',
});

const Q61_OPT_CONFIGS = [
  { key: 'A', angleDeg: 90, dots: 4 },
  { key: 'B', angleDeg: 135, dots: 5 },
  { key: 'C', angleDeg: 90, dots: 5 }, // KUNCI
  { key: 'D', angleDeg: 45, dots: 5 },
  { key: 'E', angleDeg: -90, dots: 5 },
];

// ==================== SOAL 62: SERIAL GAMBAR 3 (KOMPOSIT 3 ATURAN, KUNCI: A) ====================
// Aturan serial:
// (1) Bentuk pusat bergantian: circle -> diamond -> circle -> diamond -> circle
// (2) Panah berputar 90 derajat BERLAWANAN arah jarum jam: -90 (atas) -> 180 (kiri) -> 90 (bawah) -> 0 (kanan) -> -90 (atas)
// (3) Kotak biru penanda tepi bergeser +1 langkah searah jarum jam: TL -> TC -> TR -> MR -> BR
export const Q62_SERIAL_PANELS = [
  { shape: 'circle', fillMode: 'white', arrowDeg: -90, markerPos: 'TL' },
  { shape: 'diamond', fillMode: 'white', arrowDeg: 180, markerPos: 'TC' },
  { shape: 'circle', fillMode: 'white', arrowDeg: 90, markerPos: 'TR' },
  { shape: 'diamond', fillMode: 'white', arrowDeg: 0, markerPos: 'MR' },
];

export const Q62_SERIAL_OPTS = [
  { key: 'A', shape: 'circle', fillMode: 'white', arrowDeg: -90, markerPos: 'BR' }, // KUNCI
  { key: 'B', shape: 'circle', fillMode: 'white', arrowDeg: 90, markerPos: 'BR' },
  { key: 'C', shape: 'diamond', fillMode: 'white', arrowDeg: -90, markerPos: 'BR' },
  { key: 'D', shape: 'circle', fillMode: 'white', arrowDeg: -90, markerPos: 'TR' },
  { key: 'E', shape: 'circle', fillMode: 'white', arrowDeg: 0, markerPos: 'BC' },
];

const Q62_STEM_SVG = buildSequenceFrame({
  renderPanels: Q62_SERIAL_PANELS.map((cfg) => (cx, cy) => buildCompositeCompassCellSvg({ ...cfg, cx, cy, r: 20 })),
  label: 'Serial Figural 3: rotasi panah berlawanan jarum jam, pergantian bangun, dan pergeseran penanda tepi',
});

// ==================== SOAL 63: PENALARAN MATRIKS 1 (LATIN SQUARE 3 ATRIBUT, KUNCI: B) ====================
export const Q63_MATRIX_SPEC = [
  [
    { shape: 'circle', fill: 'white', dotCorner: 'TL' },
    { shape: 'square', fill: 'hatched', dotCorner: 'TR' },
    { shape: 'triangle', fill: 'dark', dotCorner: 'BR' },
  ],
  [
    { shape: 'square', fill: 'dark', dotCorner: 'BR' },
    { shape: 'triangle', fill: 'white', dotCorner: 'TL' },
    { shape: 'circle', fill: 'hatched', dotCorner: 'TR' },
  ],
  [
    { shape: 'triangle', fill: 'hatched', dotCorner: 'TR' },
    { shape: 'circle', fill: 'dark', dotCorner: 'BR' },
    { shape: 'square', fill: 'white', dotCorner: 'TL' }, // TARGET SEL (2,2)
  ],
];

function renderMatrixCell63(cellSpec, cx, cy) {
  const shapeSvg = drawStyledShape({
    shape: cellSpec.shape,
    cx,
    cy: cy + 2,
    r: 20,
    fillMode: cellSpec.fill,
    stroke: '#1A3D64',
    strokeWidth: 2.3,
  });
  const cornerMap = {
    TL: [-32, -32],
    TR: [32, -32],
    BR: [32, 32],
  };
  const [dx, dy] = cornerMap[cellSpec.dotCorner];
  const cornerDot = `<circle cx="${cx + dx}" cy="${cy + dy}" r="4.8" fill="#1D4ED8"/>`;
  return shapeSvg + cornerDot;
}

const Q63_STEM_SVG = buildMatrix3x3Frame({
  renderCell: (r, c, cx, cy) => renderMatrixCell63(Q63_MATRIX_SPEC[r][c], cx, cy),
  label: 'Penalaran Matriks 1: distribusi persegi Latin 3 atribut pada kisi 3 kali 3',
});

const Q63_OPT_CONFIGS = [
  { key: 'A', shape: 'square', fill: 'hatched', dotCorner: 'TL' },
  { key: 'B', shape: 'square', fill: 'white', dotCorner: 'TL' }, // KUNCI
  { key: 'C', shape: 'square', fill: 'white', dotCorner: 'BR' },
  { key: 'D', shape: 'circle', fill: 'white', dotCorner: 'TL' },
  { key: 'E', shape: 'triangle', fill: 'dark', dotCorner: 'TR' },
];

// ==================== SOAL 64: PENALARAN MATRIKS 2 (ARITMETIKA VISUAL & BINGKAI, KUNCI: A) ====================
// Aturan matriks 3x3:
// (1) Jumlah titik hitam: Kolom 3 = Kolom 1 + Kolom 2 DAN Baris 3 = Baris 1 + Baris 2 (3 + 5 = 8)
// (2) Bingkai luar mengikuti distribusi unik tiap baris dan kolom: {circle, square, hexagon} -> target (2,2) = square
export const Q64_ARITH_MATRIX = [
  [
    { dotCount: 1, outerShape: 'circle' },
    { dotCount: 2, outerShape: 'square' },
    { dotCount: 3, outerShape: 'hexagon' },
  ],
  [
    { dotCount: 2, outerShape: 'square' },
    { dotCount: 3, outerShape: 'hexagon' },
    { dotCount: 5, outerShape: 'circle' },
  ],
  [
    { dotCount: 3, outerShape: 'hexagon' },
    { dotCount: 5, outerShape: 'circle' },
    { dotCount: 8, outerShape: 'square' }, // TARGET SEL (2,2)
  ],
];

export const Q64_ARITH_OPTS = [
  { key: 'A', dotCount: 8, outerShape: 'square' }, // KUNCI
  { key: 'B', dotCount: 7, outerShape: 'square' },
  { key: 'C', dotCount: 8, outerShape: 'hexagon' },
  { key: 'D', dotCount: 8, outerShape: 'circle' },
  { key: 'E', dotCount: 9, outerShape: 'square' },
];

const Q64_STEM_SVG = buildMatrix3x3Frame({
  renderCell: (r, c, cx, cy) => buildArithDotCellSvg({ ...Q64_ARITH_MATRIX[r][c], cx, cy, r: 28 }),
  label: 'Penalaran Matriks 2: penjumlahan jumlah titik baris-kolom dan variasi bingkai bangun',
});

// ==================== SOAL 65: PENALARAN MATRIKS 3 (ROTASI & PERSPEKTIF 2-ELEMEN, KUNCI: E) ====================
// Aturan matriks 3x3:
// (1) Bangun pusat: distribusi unik baris & kolom {triangle, diamond, pentagon} -> target (2,2) = diamond
// (2) Panah berputar +90 derajat searah jarum jam tiap geser ke kanan maupun ke bawah -> target (2,2) = -90 (atas)
// (3) Penanda sudut biru: distribusi unik baris & kolom {TL, TR, BR} -> target (2,2) = TL
export const Q65_COMPASS_MATRIX = [
  [
    { shape: 'triangle', fillMode: 'white', arrowDeg: -90, markerPos: 'TL' },
    { shape: 'diamond', fillMode: 'white', arrowDeg: 0, markerPos: 'TR' },
    { shape: 'pentagon', fillMode: 'white', arrowDeg: 90, markerPos: 'BR' },
  ],
  [
    { shape: 'diamond', fillMode: 'white', arrowDeg: 0, markerPos: 'BR' },
    { shape: 'pentagon', fillMode: 'white', arrowDeg: 90, markerPos: 'TL' },
    { shape: 'triangle', fillMode: 'white', arrowDeg: 180, markerPos: 'TR' },
  ],
  [
    { shape: 'pentagon', fillMode: 'white', arrowDeg: 90, markerPos: 'TR' },
    { shape: 'triangle', fillMode: 'white', arrowDeg: 180, markerPos: 'BR' },
    { shape: 'diamond', fillMode: 'white', arrowDeg: -90, markerPos: 'TL' }, // TARGET SEL (2,2)
  ],
];

export const Q65_COMPASS_OPTS = [
  { key: 'A', shape: 'diamond', fillMode: 'white', arrowDeg: 90, markerPos: 'TL' },
  { key: 'B', shape: 'diamond', fillMode: 'white', arrowDeg: -90, markerPos: 'TR' },
  { key: 'C', shape: 'pentagon', fillMode: 'white', arrowDeg: -90, markerPos: 'TL' },
  { key: 'D', shape: 'triangle', fillMode: 'white', arrowDeg: 180, markerPos: 'TL' },
  { key: 'E', shape: 'diamond', fillMode: 'white', arrowDeg: -90, markerPos: 'TL' }, // KUNCI
];

const Q65_STEM_SVG = buildMatrix3x3Frame({
  renderCell: (r, c, cx, cy) => buildCompositeCompassCellSvg({ ...Q65_COMPASS_MATRIX[r][c], cx, cy, r: 20 }),
  label: 'Penalaran Matriks 3: rotasi arah panah, variasi bentuk bangun, dan penanda sudut',
});

export const TIU_FIGURAL_QUESTIONS = [
  {
    question_no: 58,
    subtest: 'TIU',
    subtopic: 'Figural: Analogi',
    difficulty: 'mudah',
    stem: 'Perhatikan pasangan gambar pada bagian kiri, lalu pilihlah gambar yang paling tepat menggantikan tanda tanya (?) agar membentuk analogi hubungan yang setara!',
    media_svg: Q58_STEM_SVG,
    options: Q58_OPT_CONFIGS.map((cfg) => ({
      key: cfg.key,
      text: '',
      svg: buildOptionBox({
        innerSvg: renderPanel58(cfg)(50, 50),
        label: `Opsi ${cfg.key} Figural Analogi 1`,
      }),
      score: cfg.key === 'D' ? 5 : 0,
    })),
    correct_key: 'D',
    explanation:
      'Transformasi dari panel pertama ke kedua melibatkan dua aturan: (1) bangun luar dan bangun dalam bertukar warna (putih menjadi gelap dan sebaliknya), serta (2) posisi bangun kecil di dalam berputar 90 derajat searah jarum jam (dari kiri-atas ke kanan-atas). Diterapkan pada lingkaran putih dengan persegi hitam di kanan-atas, hasilnya adalah lingkaran gelap dengan persegi putih di kanan-bawah (opsi D).',
  },
  {
    question_no: 59,
    subtest: 'TIU',
    subtopic: 'Figural: Analogi',
    difficulty: 'sedang',
    stem: 'Amati pola perubahan pada pasangan gambar pertama, kemudian tentukan gambar yang tepat untuk melengkapi analogi pasangan kedua!',
    media_svg: Q59_STEM_SVG,
    options: Q59_OPT_CONFIGS.map((cfg) => ({
      key: cfg.key,
      text: '',
      svg: buildOptionBox({
        innerSvg: renderPanel59(cfg)(50, 50),
        label: `Opsi ${cfg.key} Figural Analogi 2`,
      }),
      score: cfg.key === 'B' ? 5 : 0,
    })),
    correct_key: 'B',
    explanation:
      'Dari gambar pertama ke kedua berlaku tiga perubahan sekaligus: (1) jumlah sisi poligon bertambah 1 (3 sisi menjadi 4 sisi), (2) arah panah di bagian atas berbalik (dari menghadap kanan ke kiri), dan (3) jumlah titik hitam di dalam bertambah 1 (1 titik menjadi 2 titik). Pada pasangan kedua (segilima, panah ke kiri, 2 titik), hasilnya adalah segienam, panah ke kanan, dan 3 titik (opsi B).',
  },
  {
    question_no: 60,
    subtest: 'TIU',
    subtopic: 'Figural: Serial',
    difficulty: 'sedang',
    stem: 'Cermati perubahan posisi dan warna elemen dari panel pertama hingga keempat pada deret kisi 3×3 berikut. Gambar manakah yang tepat untuk mengisi kotak bertanda tanya (?)?',
    media_svg: Q60_STEM_SVG,
    options: Q60_OPT_CONFIGS.map((cfg) => ({
      key: cfg.key,
      text: '',
      svg: buildOptionBox({
        innerSvg: renderGridPanel60(cfg)(50, 50),
        label: `Opsi ${cfg.key} Figural Serial 1`,
      }),
      score: cfg.key === 'D' ? 5 : 0,
    })),
    correct_key: 'D',
    explanation:
      'Amati kedua elemen secara terpisah sepanjang petak tepi kisi 3×3: (1) Kotak biru tua melompat 2 petak searah jarum jam setiap langkah (kiri-atas -> kanan-atas -> kanan-bawah -> kiri-bawah -> kembali ke kiri-atas); (2) Lingkaran bergeser 1 petak searah jarum jam (bawah-tengah -> kiri-bawah -> kiri-tengah -> kiri-atas -> atas-tengah) sambil berganti isian putih-gelap-putih-gelap-putih. Posisi tepat pada panel ke-5 ditunjukkan oleh opsi D.',
  },
  {
    question_no: 61,
    subtest: 'TIU',
    subtopic: 'Figural: Serial',
    difficulty: 'sedang',
    stem: 'Tentukan gambar berikutnya yang paling tepat untuk melanjutkan serial pola panah dan deretan titik di bawah ini!',
    media_svg: Q61_STEM_SVG,
    options: Q61_OPT_CONFIGS.map((cfg) => ({
      key: cfg.key,
      text: '',
      svg: buildOptionBox({
        innerSvg: renderSeqPanel61(cfg)(50, 50),
        label: `Opsi ${cfg.key} Figural Serial 2`,
      }),
      score: cfg.key === 'C' ? 5 : 0,
    })),
    correct_key: 'C',
    explanation:
      'Dari panel pertama ke panel keempat berlaku dua aturan konsisten: (1) arah panah di dalam lingkaran berputar 45 derajat searah jarum jam setiap langkah (arah jam 12 -> 01.30 -> 03.00 -> 04.30 -> 06.00 atau tepat ke bawah), dan (2) jumlah titik di baris bawah bertambah 1 setiap langkah (1 -> 2 -> 3 -> 4 -> 5). Jadi jawaban yang tepat adalah opsi C.',
  },
  {
    question_no: 62,
    subtest: 'TIU',
    subtopic: 'Figural: Serial',
    difficulty: 'mudah',
    stem: 'Perhatikan urutan perubahan bangun, arah panah di dalam bangun, dan posisi kotak biru kecil pada kelima panel deret berikut. Gambar manakah yang tepat menggantikan tanda tanya (?)?',
    media_svg: Q62_STEM_SVG,
    options: Q62_SERIAL_OPTS.map((cfg) => ({
      key: cfg.key,
      text: '',
      svg: buildOptionBox({
        innerSvg: buildCompositeCompassCellSvg({ ...cfg, cx: 50, cy: 50, r: 20 }),
        label: `Opsi ${cfg.key} Figural Serial 3`,
      }),
      score: cfg.key === 'A' ? 5 : 0,
    })),
    correct_key: 'A',
    explanation:
      'Tiga aturan berjalan serentak dari panel ke-1 hingga ke-5: (1) bangun pusat bergantian antara lingkaran dan belah ketupat (panel ke-5 wajib lingkaran); (2) arah panah berputar 90 derajat berlawanan arah jarum jam (atas -> kiri -> bawah -> kanan -> kembali ke atas); (3) kotak biru kecil bergeser satu posisi searah jarum jam sepanjang tepi kotak (pojok kiri-atas -> tengah-atas -> pojok kanan-atas -> tengah-kanan -> pojok kanan-bawah). Jawaban tepat adalah opsi A.',
  },
  {
    question_no: 63,
    subtest: 'TIU',
    subtopic: 'Figural: Penalaran Matriks',
    difficulty: 'sulit',
    stem: 'Perhatikan matriks figural 3×3 berikut dengan saksama. Setiap baris dan kolom mengikuti distribusi pola konsisten. Gambar manakah yang paling tepat menggantikan tanda tanya (?) di pojok kanan bawah?',
    media_svg: Q63_STEM_SVG,
    options: Q63_OPT_CONFIGS.map((cfg) => ({
      key: cfg.key,
      text: '',
      svg: buildOptionBox({
        innerSvg: renderMatrixCell63(cfg, 50, 50),
        label: `Opsi ${cfg.key} Figural Matriks 1`,
      }),
      score: cfg.key === 'B' ? 5 : 0,
    })),
    correct_key: 'B',
    explanation:
      'Matriks memenuhi pola Persegi Latin (setiap baris dan kolom memuat tepat satu kali masing-masing varian): (1) Bentuk dasar {lingkaran, persegi, segitiga} — pada baris ke-3 baru ada segitiga dan lingkaran, sehingga sel (?) wajib persegi; (2) Jenis isian {putih, arsir garis, gelap} — baris ke-3 baru memuat arsir garis dan gelap, sehingga sel (?) wajib putih; (3) Posisi titik biru di sudut {kiri-atas, kanan-atas, kanan-bawah} — baris ke-3 baru memuat kanan-atas dan kanan-bawah, sehingga sel (?) wajib kiri-atas. Kombinasi tunggal tersebut ada pada opsi B.',
  },
  {
    question_no: 64,
    subtest: 'TIU',
    subtopic: 'Figural: Penalaran Matriks',
    difficulty: 'sedang',
    stem: 'Cermati matriks gambar 3×3 berikut dari perspektif baris dan kolom secara bersamaan. Gambar manakah yang tepat untuk mengisi kotak bertanda tanya (?) di kanan bawah?',
    media_svg: Q64_STEM_SVG,
    options: Q64_ARITH_OPTS.map((cfg) => ({
      key: cfg.key,
      text: '',
      svg: buildOptionBox({
        innerSvg: buildArithDotCellSvg({ ...cfg, cx: 50, cy: 50, r: 28 }),
        label: `Opsi ${cfg.key} Figural Matriks 2`,
      }),
      score: cfg.key === 'A' ? 5 : 0,
    })),
    correct_key: 'A',
    explanation:
      'Matriks memadukan dua perspektif sekaligus: (1) Aritmetika jumlah titik: kolom ke-3 merupakan penjumlahan titik kolom ke-1 dan kolom ke-2, demikian pula baris ke-3 merupakan penjumlahan baris ke-1 dan baris ke-2 (sehingga pada baris ke-3 maupun kolom ke-3 diperoleh 3 + 5 = 8 titik); (2) Bingkai bangun tiap baris dan kolom memuat lingkaran, persegi, dan segienam tepat sekali, sehingga baris ke-3 yang telah memuat segienam dan lingkaran mewajibkan bingkai persegi. Hasilnya adalah opsi A.',
  },
  {
    question_no: 65,
    subtest: 'TIU',
    subtopic: 'Figural: Penalaran Matriks',
    difficulty: 'sulit',
    stem: 'Amati matriks figural 3×3 di bawah ini dari sudut pandang arah panah, jenis bangun, dan letak kotak penanda biru. Gambar manakah yang paling sesuai melengkapi sel tanda tanya (?)?',
    media_svg: Q65_STEM_SVG,
    options: Q65_COMPASS_OPTS.map((cfg) => ({
      key: cfg.key,
      text: '',
      svg: buildOptionBox({
        innerSvg: buildCompositeCompassCellSvg({ ...cfg, cx: 50, cy: 50, r: 20 }),
        label: `Opsi ${cfg.key} Figural Matriks 3`,
      }),
      score: cfg.key === 'E' ? 5 : 0,
    })),
    correct_key: 'E',
    explanation:
      'Terdapat tiga aturan konsisten di seluruh baris dan kolom: (1) Bangun pusat tiap baris dan kolom memuat segitiga, belah ketupat, dan segilima masing-masing satu kali, sehingga sel pojok kanan bawah wajib belah ketupat; (2) Arah panah di dalam bangun berputar 90 derajat searah jarum jam setiap bergeser satu kolom ke kanan maupun satu baris ke bawah (bawah -> kiri -> atas), sehingga menunjuk lurus ke atas; (3) Penanda biru di sudut tiap baris dan kolom muncul sekali pada {kiri-atas, kanan-atas, kanan-bawah}, sehingga tersisa kiri-atas. Pilihan tepat adalah opsi E.',
  },
];
