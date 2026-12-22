<img src="public/img/logo.svg" alt="Logo Simulasi CAT BKN" width="72" />

# Simulasi Try Out SKD CPNS — CAT BKN Lokal (Kisi-Kisi 2026)

Aplikasi simulasi Try Out SKD CPNS lokal yang meniru tata letak, warna, ritme kerja (*Strict Mode*), aturan waktu, sistem skor **CAT BKN**, serta kisi-kisi resmi **KepmenPANRB No. 674 Tahun 2026** berbasis **Node.js (`node:sqlite`)** dan frontend Vanilla ES Modules tanpa ketergantungan eksternal (`zero npm dependencies`).

## Menjalankan Aplikasi

Pastikan **Node.js v22.13+ / v24+** terpasang, lalu jalankan salah satu:

```bash
# Dari terminal
git clone https://github.com/profdayat/simulasi-cat-bkn.git
cd simulasi-cat-bkn
npm start
```

Atau klik dua kali [`start.bat`](start.bat). Aplikasi berjalan di **`http://127.0.0.1:3100`** (ubah via environment variable `PORT`).

Database SQLite tersimpan otomatis di `data/cat-tryout.db`.

## Kisi-Kisi Resmi SKD CPNS 2026 (KepmenPANRB No. 674/2026)

Total **110 soal** dalam **100 menit** (`130 menit` disabilitas sensorik netra), skor maksimal **550**:

- **TWK (No. 1–30, maks. 150, benar = 5 / salah = 0):**
  `Nasionalisme` (6), `Integritas` (6), `Bela Negara` (6), `Empat Konsensus Kebangsaan` (7), `Bahasa Indonesia` (5 — memahami, menggunakan, mengevaluasi, merefleksikan).
- **TIU (No. 31–65, maks. 175, benar = 5 / salah = 0):**
  - *Verbal (12):* `Silogisme` (4), `Penalaran Induktif` (4 — menggantikan analogi kata), `Penalaran Analitis` (4).
  - *Numerik (15):* `Berhitung` (3), `Deret Angka` (4), `Perbandingan Kuantitatif` (4 — 2 & 3 data serta Kecukupan Data), `Soal Cerita` (4).
  - *Figural (8):* `Figural: Analogi` (2), `Figural: Serial` (3), `Figural: Penalaran Matriks` (3 — menggantikan ketidaksamaan gambar).
- **TKP (No. 66–110, maks. 225, bobot 1–5):**
  `Pelayanan Publik` (8), `Jejaring Kerja` (7), `Sosial Budaya` (7), `Adaptasi terhadap Perkembangan TIK` (8), `Profesionalisme` (7), `Anti Radikalisme` (8 — termasuk penolakan pemaksaan agama/politik/aliran serta sikap bijak atas perbedaan ideologi yang tidak bertentangan dengan ideologi bangsa).

## Fitur Latihan

- **Acak urutan soal:** soal diacak di dalam TWK, TIU, dan TKP setiap kali ujian dimulai (bisa dimatikan di Lobby). Pilihan A–E tidak diacak karena pembahasan merujuk ke hurufnya.
- **Mode Latihan:** tanpa timer, jawaban langsung tersimpan, dan soal bisa ditandai ragu-ragu. Hasilnya tidak masuk ke statistik passing grade.
- **Latihan terarah:** pilih soal yang pernah salah atau satu subtopik, langsung dari Lobby, halaman hasil, atau tabel kelemahan di Riwayat. Soal keluar dari daftar "pernah salah" setelah jawaban terakhirnya benar (atau bernilai 5 untuk TKP).
- **Pintasan keyboard (khusus latihan):** `A`–`E` pilih jawaban, `←` `→` pindah soal, `R` ragu-ragu, `Enter` simpan dan lanjut.
- **Tema:** Sistem, Terang, atau Gelap lewat tombol di bilah atas.
- **Navigasi HP:** tombol mengambang *Nomor Soal* membuka panel nomor dari bawah layar.

## Paket Soal & Build / QA / Import

- **`Paket 1`**: Kalibrasi Standar Resmi SKD 2026 (`data/banks/skd-cpns/paket-1/`)
- **`Paket 2`**: Prediksi HOTS SKD 2026 (`data/banks/skd-cpns/paket-2/`)
- **`Paket 3`**: Kosong (`0/110` soal) siap diisi sesuai kebutuhan
- **`Sandbox Uji Cangkang (Placeholder)`**: `110` slot placeholder non-asli + contoh rendering SVG figural untuk uji cepat antarmuka CAT.

```bash
# Bangun ulang JSON Paket 1 & Paket 2
node --no-warnings scripts/build-paket-1.js
node --no-warnings scripts/build-paket-2.js

# Audit 10 Gate QA & keunikan lintas paket
node --no-warnings scripts/qa-package.js data/banks/skd-cpns/paket-1/paket-1.json
node --no-warnings scripts/qa-package.js data/banks/skd-cpns/paket-2/paket-2.json --compare data/banks/skd-cpns/paket-1/paket-1.json

# Verifikasi bukti logika, matematika, & figural TIU
node --no-warnings scripts/verify-tiu-math.js
node --no-warnings scripts/verify-tiu-math-paket2.js

# Import ke SQLite lokal
npm run import -- --bank skd-cpns --package paket-1 --file data/banks/skd-cpns/paket-1/paket-1.json
npm run import -- --bank skd-cpns --package paket-2 --file data/banks/skd-cpns/paket-2/paket-2.json
```

## Mode Online (GitHub Pages)

Aplikasi ini juga tersedia sebagai **Static Web App (IndexedDB)** di **`https://profdayat.github.io/simulasi-cat-bkn/`** untuk ujian mandiri dari browser HP maupun laptop tanpa perlu menyalakan server lokal:

- Seluruh soal (`Paket 1`, `Paket 2`, dan `Sandbox`) dimuat otomatis dari `./static-banks/manifest.json`.
- Timer ujian, jawaban, pembahasan, dan riwayat nilai tersimpan di **IndexedDB** masing-masing browser.
- Gunakan tombol **Export Backup** dan **Import Backup** di tab *Riwayat Nilai & Analisis* untuk memindahkan atau menggabungkan riwayat nilai JSON antar perangkat.

```bash
# Bangun bundel statis GitHub Pages ke dist/
npm run build:pages

# Verifikasi bundel statis, subpath /simulasi-cat-bkn/, dan engine IndexedDB
npm run test:pages
```

## Verifikasi Otomatis

```bash
npm test
npm run test:pages
```
