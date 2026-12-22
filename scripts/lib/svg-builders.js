/**
 * Helper pembuat SVG deterministik & aman XSS untuk soal TIU Analisis Tabel dan Figural.
 * Hanya menggunakan tag SVG yang diizinkan oleh sanitizeSvg() di public/js/utils.js:
 * svg, g, rect, circle, ellipse, line, polyline, polygon, path, text, tspan, defs, marker, title, desc.
 * Tidak menggunakan <style>, <pattern>, <clipPath>, <use>, <image>, atau referensi url(#id).
 */

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function round2(n) {
  return Math.round(n * 100) / 100;
}

export function wrapSvg({ width, height, label, content }) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeXml(label)}">`,
    `<title>${escapeXml(label)}</title>`,
    content,
    '</svg>',
  ].join('');
}

/**
 * Menghasilkan SVG tabel data bergaya CAT BKN untuk soal TIU Analisis Tabel / Kuantitatif.
 */
export function buildTableSvg({
  title = '',
  headers = [],
  rows = [],
  colWidths = null,
  alignments = null,
  width = 560,
}) {
  const padX = 10;
  const padTop = 8;
  const titleH = title ? 32 : 0;
  const headerH = 34;
  const rowH = 30;
  const innerW = width - padX * 2;
  const totalH = padTop + titleH + headerH + rows.length * rowH + 10;

  let widths = colWidths;
  if (!Array.isArray(widths) || widths.length !== headers.length) {
    const equal = innerW / Math.max(1, headers.length);
    widths = headers.map(() => equal);
  } else {
    const sumW = widths.reduce((acc, w) => acc + w, 0);
    widths = widths.map((w) => (w / sumW) * innerW);
  }

  const parts = [];
  parts.push(`<rect x="0" y="0" width="${width}" height="${totalH}" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>`);

  let y = padTop;
  if (title) {
    parts.push(
      `<text x="${round2(width / 2)}" y="${y + 20}" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#1A3D64">${escapeXml(title)}</text>`
    );
    y += titleH;
  }

  // Header row
  parts.push(`<rect x="${padX}" y="${y}" width="${innerW}" height="${headerH}" fill="#1A3D64"/>`);
  let x = padX;
  for (let c = 0; c < headers.length; c++) {
    const cw = widths[c];
    const align = (alignments && alignments[c]) || (c === 0 ? 'left' : 'center');
    const textX = align === 'left' ? x + 10 : align === 'right' ? x + cw - 10 : x + cw / 2;
    const anchor = align === 'left' ? 'start' : align === 'right' ? 'end' : 'middle';
    if (c > 0) {
      parts.push(`<line x1="${round2(x)}" y1="${y}" x2="${round2(x)}" y2="${y + headerH}" stroke="#335B88" stroke-width="1"/>`);
    }
    parts.push(
      `<text x="${round2(textX)}" y="${y + 21}" text-anchor="${anchor}" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">${escapeXml(headers[c])}</text>`
    );
    x += cw;
  }
  y += headerH;

  // Data rows
  for (let r = 0; r < rows.length; r++) {
    const bg = r % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
    parts.push(`<rect x="${padX}" y="${y}" width="${innerW}" height="${rowH}" fill="${bg}" stroke="#E2E8F0" stroke-width="1"/>`);
    x = padX;
    for (let c = 0; c < headers.length; c++) {
      const cw = widths[c];
      const align = (alignments && alignments[c]) || (c === 0 ? 'left' : 'center');
      const textX = align === 'left' ? x + 10 : align === 'right' ? x + cw - 10 : x + cw / 2;
      const anchor = align === 'left' ? 'start' : align === 'right' ? 'end' : 'middle';
      if (c > 0) {
        parts.push(`<line x1="${round2(x)}" y1="${y}" x2="${round2(x)}" y2="${y + rowH}" stroke="#E2E8F0" stroke-width="1"/>`);
      }
      parts.push(
        `<text x="${round2(textX)}" y="${y + 19}" text-anchor="${anchor}" font-family="Arial, sans-serif" font-size="12" font-weight="${c === 0 ? '600' : '500'}" fill="#1E293B">${escapeXml(rows[r][c])}</text>`
      );
      x += cw;
    }
    y += rowH;
  }

  parts.push(
    `<rect x="${padX}" y="${padTop + titleH}" width="${innerW}" height="${headerH + rows.length * rowH}" fill="none" stroke="#94A3B8" stroke-width="1.2"/>`
  );

  return wrapSvg({
    width,
    height: totalH,
    label: title || 'Tabel Data Soal TIU',
    content: parts.join(''),
  });
}

/**
 * Menghitung titik poligon beraturan berpusat di (cx, cy).
 */
export function regularPolygonPoints(cx, cy, r, sides, rotationDeg = -90) {
  const pts = [];
  for (let i = 0; i < sides; i++) {
    const rad = ((rotationDeg + (360 / sides) * i) * Math.PI) / 180;
    pts.push([round2(cx + r * Math.cos(rad)), round2(cy + r * Math.sin(rad))]);
  }
  return pts;
}

export function pointsToAttr(pts) {
  return pts.map(([x, y]) => `${x},${y}`).join(' ');
}

/**
 * Menggambar panah vektor dari (x1, y1) ke (x2, y2) tanpa marker-end ID agar bebas bentrok DOM.
 */
export function drawArrow({ x1, y1, x2, y2, color = '#1A3D64', strokeWidth = 2.6, headSize = 8 }) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const bx = x2 - headSize * Math.cos(angle);
  const by = y2 - headSize * Math.sin(angle);
  const lx = bx - (headSize * 0.6) * Math.sin(angle);
  const ly = by + (headSize * 0.6) * Math.cos(angle);
  const rx = bx + (headSize * 0.6) * Math.sin(angle);
  const ry = by - (headSize * 0.6) * Math.cos(angle);
  return [
    `<line x1="${round2(x1)}" y1="${round2(y1)}" x2="${round2(bx)}" y2="${round2(by)}" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round"/>`,
    `<polygon points="${round2(x2)},${round2(y2)} ${round2(lx)},${round2(ly)} ${round2(rx)},${round2(ry)}" fill="${color}"/>`,
  ].join('');
}

/**
 * Menggambar bentuk dasar ('circle' | 'square' | 'triangle' | 'pentagon' | 'hexagon' | 'diamond')
 * dengan 3 tipe isian jelas ('white' | 'hatched' | 'dark').
 */
export function drawStyledShape({
  shape,
  cx,
  cy,
  r = 24,
  fillMode = 'white',
  stroke = '#1A3D64',
  strokeWidth = 2.4,
}) {
  const fillColor = fillMode === 'dark' ? '#1E293B' : fillMode === 'hatched' ? '#E2E8F0' : '#FFFFFF';
  const parts = [];

  if (shape === 'circle') {
    parts.push(`<circle cx="${round2(cx)}" cy="${round2(cy)}" r="${round2(r)}" fill="${fillColor}" stroke="${stroke}" stroke-width="${strokeWidth}"/>`);
    if (fillMode === 'hatched') {
      for (const offset of [-0.45, 0, 0.45]) {
        const dy = r * offset;
        const halfChord = Math.sqrt(Math.max(0, r * r - dy * dy)) - 2;
        parts.push(
          `<line x1="${round2(cx - halfChord)}" y1="${round2(cy + dy)}" x2="${round2(cx + halfChord)}" y2="${round2(cy + dy)}" stroke="#475569" stroke-width="1.6"/>`
        );
      }
    }
    return parts.join('');
  }

  if (shape === 'square') {
    const s = r * 1.62;
    const x0 = cx - s / 2;
    const y0 = cy - s / 2;
    parts.push(`<rect x="${round2(x0)}" y="${round2(y0)}" width="${round2(s)}" height="${round2(s)}" fill="${fillColor}" stroke="${stroke}" stroke-width="${strokeWidth}"/>`);
    if (fillMode === 'hatched') {
      for (const k of [0.28, 0.5, 0.72]) {
        const py = y0 + s * k;
        parts.push(
          `<line x1="${round2(x0 + 2)}" y1="${round2(py)}" x2="${round2(x0 + s - 2)}" y2="${round2(py)}" stroke="#475569" stroke-width="1.6"/>`
        );
      }
    }
    return parts.join('');
  }

  if (shape === 'triangle') {
    const pts = regularPolygonPoints(cx, cy + 3, r * 1.15, 3, -90);
    parts.push(`<polygon points="${pointsToAttr(pts)}" fill="${fillColor}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round"/>`);
    if (fillMode === 'hatched') {
      // Garis horizontal tepat di dalam segitiga sama sisi
      const topY = pts[0][1];
      const botY = pts[1][1];
      const halfBase = (pts[1][0] - pts[2][0]) / 2;
      for (const t of [0.42, 0.64, 0.84]) {
        const ly = topY + (botY - topY) * t;
        const hw = Math.max(2, halfBase * t - 2.5);
        parts.push(
          `<line x1="${round2(cx - hw)}" y1="${round2(ly)}" x2="${round2(cx + hw)}" y2="${round2(ly)}" stroke="#475569" stroke-width="1.6"/>`
        );
      }
    }
    return parts.join('');
  }

  if (shape === 'diamond') {
    const pts = regularPolygonPoints(cx, cy, r * 1.05, 4, -90);
    parts.push(`<polygon points="${pointsToAttr(pts)}" fill="${fillColor}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round"/>`);
    return parts.join('');
  }

  if (shape === 'pentagon') {
    const pts = regularPolygonPoints(cx, cy + 2, r * 1.05, 5, -90);
    parts.push(`<polygon points="${pointsToAttr(pts)}" fill="${fillColor}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round"/>`);
    return parts.join('');
  }

  if (shape === 'hexagon') {
    const pts = regularPolygonPoints(cx, cy, r * 1.05, 6, -90);
    parts.push(`<polygon points="${pointsToAttr(pts)}" fill="${fillColor}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round"/>`);
    return parts.join('');
  }

  return '';
}

/**
 * Mengubah titik 2D [x, y] di ruang lokal [-50..50] dengan refleksi (jika mirror=true) lalu rotasi searah jarum jam (angleDeg),
 * kemudian ditranslasikan ke pusat (cx, cy).
 */
export function transformPoint2D([x, y], { angleDeg = 0, mirror = false, cx = 50, cy = 50 } = {}) {
  const mx = mirror ? -x : x;
  const my = y;
  const rad = (angleDeg * Math.PI) / 180;
  const rx = mx * Math.cos(rad) - my * Math.sin(rad);
  const ry = mx * Math.sin(rad) + my * Math.cos(rad);
  return [round2(cx + rx), round2(cy + ry)];
}

export function buildOptionBox({ innerSvg, label, size = 100 }) {
  return wrapSvg({
    width: size,
    height: size,
    label,
    content: [
      `<rect x="4" y="4" width="${size - 8}" height="${size - 8}" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.6"/>`,
      innerSvg,
    ].join(''),
  });
}

/**
 * Bingkai Analogi Figural: [A] -> [B]  ::  [C] -> [?]
 * Setiap renderPanelFn(cx, cy, halfSize) menggambar ke koordinat pusat panel.
 */
export function buildAnalogyFrame({ renderA, renderB, renderC, label, width = 520, height = 114 }) {
  const box = 92;
  const y0 = 11;
  const cy = y0 + box / 2;
  const xs = [10, 134, 286, 410];

  const parts = [];
  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" rx="8" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.4"/>`);

  // Panel A & B
  parts.push(`<rect x="${xs[0]}" y="${y0}" width="${box}" height="${box}" rx="6" fill="#FFFFFF" stroke="#1A3D64" stroke-width="2"/>`);
  parts.push(renderA(xs[0] + box / 2, cy, box / 2));

  parts.push(drawArrow({ x1: xs[0] + box + 6, y1: cy, x2: xs[1] - 6, y2: cy, color: '#1A3D64', strokeWidth: 2.2, headSize: 7 }));

  parts.push(`<rect x="${xs[1]}" y="${y0}" width="${box}" height="${box}" rx="6" fill="#FFFFFF" stroke="#1A3D64" stroke-width="2"/>`);
  parts.push(renderB(xs[1] + box / 2, cy, box / 2));

  // Pemisah "::"
  parts.push(`<circle cx="256" cy="${cy - 8}" r="3.2" fill="#1A3D64"/>`);
  parts.push(`<circle cx="256" cy="${cy + 8}" r="3.2" fill="#1A3D64"/>`);
  parts.push(`<circle cx="268" cy="${cy - 8}" r="3.2" fill="#1A3D64"/>`);
  parts.push(`<circle cx="268" cy="${cy + 8}" r="3.2" fill="#1A3D64"/>`);

  // Panel C & ?
  parts.push(`<rect x="${xs[2]}" y="${y0}" width="${box}" height="${box}" rx="6" fill="#FFFFFF" stroke="#1A3D64" stroke-width="2"/>`);
  parts.push(renderC(xs[2] + box / 2, cy, box / 2));

  parts.push(drawArrow({ x1: xs[2] + box + 6, y1: cy, x2: xs[3] - 6, y2: cy, color: '#1A3D64', strokeWidth: 2.2, headSize: 7 }));

  parts.push(`<rect x="${xs[3]}" y="${y0}" width="${box}" height="${box}" rx="6" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="2" stroke-dasharray="5 4"/>`);
  parts.push(`<text x="${xs[3] + box / 2}" y="${cy + 10}" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="#1D4ED8">?</text>`);

  return wrapSvg({ width, height, label, content: parts.join('') });
}

/**
 * Bingkai Serial / Deret Gambar: 4 panel berurutan + panel ke-5 bertanda '?'
 */
export function buildSequenceFrame({ renderPanels, label, width = 540, height = 112 }) {
  const box = 88;
  const y0 = 12;
  const cy = y0 + box / 2;
  const gap = 18;
  const startX = 14;
  const parts = [];

  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" rx="8" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.4"/>`);

  for (let i = 0; i < 5; i++) {
    const px = startX + i * (box + gap);
    if (i < 4) {
      parts.push(`<rect x="${px}" y="${y0}" width="${box}" height="${box}" rx="6" fill="#FFFFFF" stroke="#1A3D64" stroke-width="2"/>`);
      parts.push(renderPanels[i](px + box / 2, cy, box / 2));
    } else {
      parts.push(`<rect x="${px}" y="${y0}" width="${box}" height="${box}" rx="6" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="2" stroke-dasharray="5 4"/>`);
      parts.push(`<text x="${px + box / 2}" y="${cy + 10}" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="#1D4ED8">?</text>`);
    }
    if (i < 4) {
      parts.push(drawArrow({ x1: px + box + 3, y1: cy, x2: px + box + gap - 3, y2: cy, color: '#64748B', strokeWidth: 2, headSize: 5.5 }));
    }
  }

  return wrapSvg({ width, height, label, content: parts.join('') });
}

/**
 * Bingkai Matriks Figural 3x3 dengan sel (2,2) bertanda '?'.
 */
export function buildMatrix3x3Frame({ renderCell, label, size = 324 }) {
  const pad = 12;
  const cell = 94;
  const gap = 9;
  const parts = [];

  parts.push(`<rect x="0" y="0" width="${size}" height="${size}" rx="8" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>`);

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const x = pad + c * (cell + gap);
      const y = pad + r * (cell + gap);
      if (r === 2 && c === 2) {
        parts.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="6" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="2" stroke-dasharray="5 4"/>`);
        parts.push(`<text x="${x + cell / 2}" y="${y + cell / 2 + 11}" text-anchor="middle" font-family="Arial, sans-serif" font-size="32" font-weight="700" fill="#1D4ED8">?</text>`);
      } else {
        parts.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="6" fill="#FFFFFF" stroke="#1A3D64" stroke-width="2"/>`);
        parts.push(renderCell(r, c, x + cell / 2, y + cell / 2, cell / 2));
      }
    }
  }

  return wrapSvg({ width: size, height: size, label, content: parts.join('') });
}

/**
 * Menggambar satu dari 6 simbol simetris-C4 pada pusat (cx, cy) untuk jaring & kubus 3D.
 * Simbol simetris 90 derajat menjamin tidak ada ambiguitas arah putaran sisi kubus.
 */
export function drawFaceSymbol(symbol, cx, cy, scale = 1, extraTransform = '') {
  const tx = [`translate(${round2(cx)}, ${round2(cy)})`];
  if (extraTransform) tx.push(extraTransform);
  if (scale !== 1) tx.push(`scale(${scale})`);

  let shape = '';
  if (symbol === 'dot') {
    shape = '<circle cx="0" cy="0" r="10.2" fill="#1A3D64"/>';
  } else if (symbol === 'ring') {
    shape = '<circle cx="0" cy="0" r="10.5" fill="none" stroke="#1D4ED8" stroke-width="3.8"/>';
  } else if (symbol === 'plus') {
    shape =
      '<rect x="-11" y="-3.3" width="22" height="6.6" rx="1.2" fill="#1E293B"/>' +
      '<rect x="-3.3" y="-11" width="6.6" height="22" rx="1.2" fill="#1E293B"/>';
  } else if (symbol === 'cross') {
    shape =
      '<line x1="-9" y1="-9" x2="9" y2="9" stroke="#1A3D64" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="9" y1="-9" x2="-9" y2="9" stroke="#1A3D64" stroke-width="4" stroke-linecap="round"/>';
  } else if (symbol === 'square') {
    shape = '<rect x="-9" y="-9" width="18" height="18" rx="1.5" fill="#1E293B"/>';
  } else if (symbol === 'diamond') {
    shape = '<polygon points="0,-12 12,0 0,12 -12,0" fill="#DBEAFE" stroke="#1A3D64" stroke-width="2.6"/>';
  }

  return `<g transform="${tx.join(' ')}">${shape}</g>`;
}

/**
 * Menggambar jaring-jaring kubus salib (6 sisi) dengan orientasi tangan-kanan baku:
 * - '+Y' (atas)      : (col=1, row=0)
 * - '-X' (kiri)      : (col=0, row=1)
 * - '+Z' (depan)     : (col=1, row=1)
 * - '+X' (kanan)     : (col=2, row=1)
 * - '-Y' (bawah)     : (col=1, row=2)
 * - '-Z' (belakang)  : (col=1, row=3)
 */
export function buildCubeNetSvg({ faces, label = 'Jaring-Jaring Kubus' }) {
  const width = 240;
  const height = 270;
  const cell = 54;
  const ox = 39;
  const oy = 27;

  const layout = [
    { key: '+Y', col: 1, row: 0 },
    { key: '-X', col: 0, row: 1 },
    { key: '+Z', col: 1, row: 1 },
    { key: '+X', col: 2, row: 1 },
    { key: '-Y', col: 1, row: 2 },
    { key: '-Z', col: 1, row: 3 },
  ];

  const parts = [];
  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" rx="8" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.4"/>`);

  for (const item of layout) {
    const x = ox + item.col * cell;
    const y = oy + item.row * cell;
    parts.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="#FFFFFF" stroke="#1A3D64" stroke-width="2"/>`);
    parts.push(drawFaceSymbol(faces[item.key], x + cell / 2, y + cell / 2, 1));
  }

  return wrapSvg({ width, height, label, content: parts.join('') });
}

/**
 * Menggambar kubus isometrik 3D untuk opsi pilihan jaring-jaring kubus (viewBox 100x100).
 */
export function buildIsometricCubeSvg({ top, frontLeft, frontRight, label = 'Kubus 3D', size = 100 }) {
  const parts = [];
  // Top rhombus: center (50, 33)
  parts.push('<polygon points="50,16 79.44,33 50,50 20.56,33" fill="#FFFFFF" stroke="#1A3D64" stroke-width="2.1" stroke-linejoin="round"/>');
  // Front-Left rhombus: center (35.28, 58.5)
  parts.push('<polygon points="20.56,33 50,50 50,84 20.56,67" fill="#F1F5F9" stroke="#1A3D64" stroke-width="2.1" stroke-linejoin="round"/>');
  // Front-Right rhombus: center (64.72, 58.5)
  parts.push('<polygon points="50,50 79.44,33 79.44,67 50,84" fill="#E2E8F0" stroke="#1A3D64" stroke-width="2.1" stroke-linejoin="round"/>');

  parts.push(drawFaceSymbol(top, 50, 33, 1, 'matrix(0.66 0.38 -0.66 0.38 0 0)'));
  parts.push(drawFaceSymbol(frontLeft, 35.28, 58.5, 1, 'matrix(0.66 0.38 0 0.76 0 0)'));
  parts.push(drawFaceSymbol(frontRight, 64.72, 58.5, 1, 'matrix(0.66 -0.38 0 0.76 0 0)'));

  return buildOptionBox({ innerSvg: parts.join(''), label, size });
}

/**
 * Menggambar sel garis geometris untuk soal Matriks 3x3 pola XOR (Eliminasi & Gabung).
 * Elemen valid: 'top', 'right', 'bottom', 'left', 'diag1', 'diag2', 'center'.
 */
export function buildXorCellSvg(segments, cx, cy, r = 24) {
  const segSet = new Set(segments || []);
  const parts = [];
  // 4 titik sudut acuan kecil agar orientasi frame selalu jelas meski garis tepi hilang
  for (const [dx, dy] of [[-r, -r], [r, -r], [r, r], [-r, r]]) {
    parts.push(`<circle cx="${round2(cx + dx)}" cy="${round2(cy + dy)}" r="2" fill="#94A3B8"/>`);
  }
  const stroke = 'stroke="#1A3D64" stroke-width="3" stroke-linecap="round"';
  if (segSet.has('top')) {
    parts.push(`<line x1="${round2(cx - r)}" y1="${round2(cy - r)}" x2="${round2(cx + r)}" y2="${round2(cy - r)}" ${stroke}/>`);
  }
  if (segSet.has('right')) {
    parts.push(`<line x1="${round2(cx + r)}" y1="${round2(cy - r)}" x2="${round2(cx + r)}" y2="${round2(cy + r)}" ${stroke}/>`);
  }
  if (segSet.has('bottom')) {
    parts.push(`<line x1="${round2(cx - r)}" y1="${round2(cy + r)}" x2="${round2(cx + r)}" y2="${round2(cy + r)}" ${stroke}/>`);
  }
  if (segSet.has('left')) {
    parts.push(`<line x1="${round2(cx - r)}" y1="${round2(cy - r)}" x2="${round2(cx - r)}" y2="${round2(cy + r)}" ${stroke}/>`);
  }
  if (segSet.has('diag1')) {
    parts.push(`<line x1="${round2(cx - r)}" y1="${round2(cy - r)}" x2="${round2(cx + r)}" y2="${round2(cy + r)}" ${stroke}/>`);
  }
  if (segSet.has('diag2')) {
    parts.push(`<line x1="${round2(cx + r)}" y1="${round2(cy - r)}" x2="${round2(cx - r)}" y2="${round2(cy + r)}" ${stroke}/>`);
  }
  if (segSet.has('center')) {
    parts.push(`<circle cx="${round2(cx)}" cy="${round2(cy)}" r="5.5" fill="#1D4ED8"/>`);
  }
  return parts.join('');
}

/**
 * Menggambar sel matriks kisi 3x3 berisi jumlah titik teratur (0..9) beserta variasi bingkai
 * dan penanda sudut/tepi untuk soal Penalaran Matriks Aritmetika Visual atau Progresi.
 */
export function buildArithDotCellSvg({
  dotCount = 0,
  dotColor = '#1E293B',
  outerShape = 'none',
  tickPos = null,
  cx,
  cy,
  r = 29,
}) {
  const parts = [];
  if (outerShape === 'circle') {
    parts.push(`<circle cx="${round2(cx)}" cy="${round2(cy)}" r="${round2(r)}" fill="#FFFFFF" stroke="#1A3D64" stroke-width="2"/>`);
  } else if (outerShape === 'square') {
    const s = r * 1.72;
    parts.push(
      `<rect x="${round2(cx - s / 2)}" y="${round2(cy - s / 2)}" width="${round2(s)}" height="${round2(s)}" rx="4" fill="#FFFFFF" stroke="#1A3D64" stroke-width="2"/>`
    );
  } else if (outerShape === 'diamond') {
    const pts = regularPolygonPoints(cx, cy, r * 1.12, 4, -90);
    parts.push(`<polygon points="${pointsToAttr(pts)}" fill="#FFFFFF" stroke="#1A3D64" stroke-width="2" stroke-linejoin="round"/>`);
  } else if (outerShape === 'hexagon') {
    const pts = regularPolygonPoints(cx, cy, r * 1.04, 6, -90);
    parts.push(`<polygon points="${pointsToAttr(pts)}" fill="#FFFFFF" stroke="#1A3D64" stroke-width="2" stroke-linejoin="round"/>`);
  }

  const layouts = {
    0: [],
    1: [[0, 0]],
    2: [[-8, 0], [8, 0]],
    3: [[-9, 6], [9, 6], [0, -7]],
    4: [[-8, -8], [8, -8], [-8, 8], [8, 8]],
    5: [[-10, -10], [10, -10], [0, 0], [-10, 10], [10, 10]],
    6: [[-10, -11], [10, -11], [-10, 0], [10, 0], [-10, 11], [10, 11]],
    7: [[-11, -12], [0, -12], [11, -12], [-11, 0], [11, 0], [-11, 12], [11, 12]],
    8: [[-12, -12], [0, -12], [12, -12], [-12, 0], [12, 0], [-12, 12], [0, 12], [12, 12]],
    9: [[-12, -12], [0, -12], [12, -12], [-12, 0], [0, 0], [12, 0], [-12, 12], [0, 12], [12, 12]],
  };

  const coords = layouts[Math.max(0, Math.min(9, dotCount))] || [];
  for (const [dx, dy] of coords) {
    parts.push(`<circle cx="${round2(cx + dx)}" cy="${round2(cy + dy)}" r="4.1" fill="${dotColor}"/>`);
  }

  if (tickPos) {
    const tickMap = {
      N: [0, -r - 6],
      E: [r + 6, 0],
      S: [0, r + 6],
      W: [-r - 6, 0],
      TL: [-32, -32],
      TR: [32, -32],
      BR: [32, 32],
      BL: [-32, 32],
    };
    const pos = tickMap[tickPos];
    if (pos) {
      parts.push(`<circle cx="${round2(cx + pos[0])}" cy="${round2(cy + pos[1])}" r="4.2" fill="#1D4ED8"/>`);
    }
  }

  return parts.join('');
}

/**
 * Menggambar sel komposit dengan bentuk pusat, garis sumbu/panah berarah, dan indikator posisi
 * untuk soal Penalaran Matriks Rotasi-Refleksi / Multi-Perspektif atau Serial Figural.
 */
export function buildCompositeCompassCellSvg({
  shape = 'circle',
  fillMode = 'white',
  arrowDeg = 0,
  markerPos = null,
  cx,
  cy,
  r = 20,
}) {
  const parts = [];
  if (shape === 'circle' || shape === 'square' || shape === 'triangle' || shape === 'diamond' || shape === 'pentagon' || shape === 'hexagon') {
    parts.push(drawStyledShape({ shape, cx, cy, r, fillMode, stroke: '#1A3D64', strokeWidth: 2.2 }));
  }

  const rad = (arrowDeg * Math.PI) / 180;
  const x1 = cx - (r * 0.58) * Math.cos(rad);
  const y1 = cy - (r * 0.58) * Math.sin(rad);
  const x2 = cx + (r * 0.72) * Math.cos(rad);
  const y2 = cy + (r * 0.72) * Math.sin(rad);
  const arrowColor = fillMode === 'dark' ? '#FFFFFF' : '#1D4ED8';
  parts.push(drawArrow({ x1, y1, x2, y2, color: arrowColor, strokeWidth: 2.3, headSize: 6.2 }));

  if (markerPos) {
    const posMap = {
      TL: [-31, -31],
      TC: [0, -33],
      TR: [31, -31],
      MR: [33, 0],
      BR: [31, 31],
      BC: [0, 33],
      BL: [-31, 31],
      ML: [-33, 0],
    };
    const coords = posMap[markerPos];
    if (coords) {
      parts.push(`<rect x="${round2(cx + coords[0] - 4.5)}" y="${round2(cy + coords[1] - 4.5)}" width="9" height="9" rx="1.5" fill="#1D4ED8"/>`);
    }
  }

  return parts.join('');
}

/**
 * Menggambar sel kisi segmen garis lengkap (tepi, sumbu tengah, diagonal, & simbol pusat)
 * untuk soal Matriks 3x3 Superposisi / Irisan (AND / OR / XOR).
 */
export function buildLatticeSegmentCellSvg({ segments = [], centerMark = null, cx, cy, r = 24 }) {
  const segSet = new Set(segments || []);
  const parts = [];
  for (const [dx, dy] of [[-r, -r], [0, -r], [r, -r], [-r, 0], [r, 0], [-r, r], [0, r], [r, r]]) {
    parts.push(`<circle cx="${round2(cx + dx)}" cy="${round2(cy + dy)}" r="1.9" fill="#94A3B8"/>`);
  }
  const stroke = 'stroke="#1A3D64" stroke-width="2.9" stroke-linecap="round"';
  if (segSet.has('top')) {
    parts.push(`<line x1="${round2(cx - r)}" y1="${round2(cy - r)}" x2="${round2(cx + r)}" y2="${round2(cy - r)}" ${stroke}/>`);
  }
  if (segSet.has('right')) {
    parts.push(`<line x1="${round2(cx + r)}" y1="${round2(cy - r)}" x2="${round2(cx + r)}" y2="${round2(cy + r)}" ${stroke}/>`);
  }
  if (segSet.has('bottom')) {
    parts.push(`<line x1="${round2(cx - r)}" y1="${round2(cy + r)}" x2="${round2(cx + r)}" y2="${round2(cy + r)}" ${stroke}/>`);
  }
  if (segSet.has('left')) {
    parts.push(`<line x1="${round2(cx - r)}" y1="${round2(cy - r)}" x2="${round2(cx - r)}" y2="${round2(cy + r)}" ${stroke}/>`);
  }
  if (segSet.has('horiz')) {
    parts.push(`<line x1="${round2(cx - r)}" y1="${round2(cy)}" x2="${round2(cx + r)}" y2="${round2(cy)}" ${stroke}/>`);
  }
  if (segSet.has('vert')) {
    parts.push(`<line x1="${round2(cx)}" y1="${round2(cy - r)}" x2="${round2(cx)}" y2="${round2(cy + r)}" ${stroke}/>`);
  }
  if (segSet.has('diag1')) {
    parts.push(`<line x1="${round2(cx - r)}" y1="${round2(cy - r)}" x2="${round2(cx + r)}" y2="${round2(cy + r)}" ${stroke}/>`);
  }
  if (segSet.has('diag2')) {
    parts.push(`<line x1="${round2(cx + r)}" y1="${round2(cy - r)}" x2="${round2(cx - r)}" y2="${round2(cy + r)}" ${stroke}/>`);
  }
  if (centerMark === 'dot') {
    parts.push(`<circle cx="${round2(cx)}" cy="${round2(cy)}" r="5.4" fill="#1D4ED8"/>`);
  } else if (centerMark === 'ring') {
    parts.push(`<circle cx="${round2(cx)}" cy="${round2(cy)}" r="6.4" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="2.5"/>`);
  } else if (centerMark === 'diamond') {
    parts.push(
      `<polygon points="${round2(cx)},${round2(cy - 7)} ${round2(cx + 7)},${round2(cy)} ${round2(cx)},${round2(cy + 7)} ${round2(cx - 7)},${round2(cy)}" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2.2"/>`
    );
  }
  return parts.join('');
}
