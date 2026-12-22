import fs from 'node:fs';
import path from 'node:path';
import { closeDb, getDb, getPackageByCode, importPackageQuestions } from '../src/db.js';
import { validatePackagePayload } from '../src/rules.js';

function parseArgs(argv) {
  const args = { bank: 'skd-cpns', package: '', file: '', allowPartial: false };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--bank' && argv[i + 1]) {
      args.bank = argv[++i];
    } else if (token === '--package' && argv[i + 1]) {
      args.package = argv[++i];
    } else if (token === '--file' && argv[i + 1]) {
      args.file = argv[++i];
    } else if (token === '--partial') {
      args.allowPartial = true;
    }
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.package || !args.file) {
    console.error('Penggunaan: npm run import -- --bank skd-cpns --package paket-1 --file path/to/soal.json');
    process.exit(1);
  }

  const filePath = path.resolve(args.file);
  if (!fs.existsSync(filePath)) {
    console.error(`[ERROR] File tidak ditemukan: ${filePath}`);
    process.exit(1);
  }

  let parsed;
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    parsed = JSON.parse(raw);
  } catch (err) {
    console.error(`[ERROR] Gagal membaca/parse JSON: ${err.message}`);
    process.exit(1);
  }

  const validation = validatePackagePayload(parsed, { allowPartial: args.allowPartial });
  if (!validation.valid) {
    console.error(`[GAGAL] Validasi paket gagal (${validation.errors.length} error):`);
    for (const msg of validation.errors) {
      console.error(`  - ${msg}`);
    }
    process.exit(1);
  }

  const db = getDb();
  const pkg = getPackageByCode({ bankSlug: args.bank, packageCode: args.package }, db);
  if (!pkg) {
    console.error(`[ERROR] Paket "${args.package}" di bank "${args.bank}" tidak ditemukan.`);
    closeDb();
    process.exit(1);
  }

  const importOptions =
    parsed && !Array.isArray(parsed) && typeof parsed.description === 'string' && parsed.description.trim()
      ? { description: parsed.description.trim() }
      : {};

  const result = importPackageQuestions(pkg.id, validation.normalizedQuestions, db, importOptions);
  console.log(
    `[OK] Berhasil mengimpor ${result.imported_count} soal ke "${result.title}" (TWK=${validation.stats.TWK}, TIU=${validation.stats.TIU}, TKP=${validation.stats.TKP}).`
  );
  closeDb();
}

main();
