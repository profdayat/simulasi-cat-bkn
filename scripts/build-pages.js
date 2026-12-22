import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validatePackagePayload } from '../src/rules.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

function findBankPackageJsonFiles(bankDir) {
  if (!fs.existsSync(bankDir)) return [];
  const subdirs = fs
    .readdirSync(bankDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));

  const files = [];
  for (const dir of subdirs) {
    const dirPath = path.join(bankDir, dir.name);
    const jsonEntries = fs
      .readdirSync(dirPath, { withFileTypes: true })
      .filter((f) => f.isFile() && f.name.toLowerCase().endsWith('.json'))
      .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
    for (const entry of jsonEntries) {
      files.push({
        folderName: dir.name,
        filePath: path.join(dirPath, entry.name),
      });
    }
  }
  return files;
}

export async function buildPages({
  rootDir = DEFAULT_ROOT,
  outDir = path.join(DEFAULT_ROOT, 'dist'),
} = {}) {
  const publicDir = path.join(rootDir, 'public');
  const srcDir = path.join(rootDir, 'src');
  const skdBankDir = path.join(rootDir, 'data', 'banks', 'skd-cpns');

  if (!fs.existsSync(publicDir)) {
    throw new Error(`Direktori public tidak ditemukan: ${publicDir}`);
  }

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  fs.cpSync(publicDir, outDir, { recursive: true });

  // Inject __CAT_MODE__ = 'static' ke dist/index.html
  const indexPath = path.join(outDir, 'index.html');
  const originalHtml = fs.readFileSync(indexPath, 'utf8');
  const mainTag = '<script type="module" src="./js/main.js"></script>';
  if (!originalHtml.includes(mainTag)) {
    throw new Error(`Tag "${mainTag}" tidak ditemukan pada ${indexPath}`);
  }
  const patchedHtml = originalHtml.replace(
    mainTag,
    `<script>window.__CAT_MODE__ = 'static';</script>\n  ${mainTag}`
  );
  fs.writeFileSync(indexPath, patchedHtml, 'utf8');

  // Salin shared modules dari src/ ke dist/js/shared/
  const sharedDir = path.join(outDir, 'js', 'shared');
  fs.mkdirSync(sharedDir, { recursive: true });
  fs.copyFileSync(path.join(srcDir, 'rules.js'), path.join(sharedDir, 'rules.js'));
  fs.copyFileSync(path.join(srcDir, 'sandbox.js'), path.join(sharedDir, 'sandbox.js'));

  // Validasi dan salin paket bank soal SKD ke dist/static-banks/skd-cpns/
  const outBankDir = path.join(outDir, 'static-banks', 'skd-cpns');
  fs.mkdirSync(outBankDir, { recursive: true });

  const jsonFiles = findBankPackageJsonFiles(skdBankDir);
  const manifestPackages = [];

  for (const item of jsonFiles) {
    const rawText = fs.readFileSync(item.filePath, 'utf8');
    const parsed = JSON.parse(rawText);
    const validation = validatePackagePayload(parsed);
    if (!validation.valid) {
      throw new Error(
        `Validasi paket statis gagal (${item.filePath}): ${validation.errors.slice(0, 5).join('; ')}`
      );
    }

    const code = String(parsed.code || item.folderName)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const title = String(parsed.title || code).trim();
    const description = String(parsed.description || '').trim();
    const hash = crypto.createHash('sha256').update(rawText).digest('hex').slice(0, 16);

    const outJsonPath = path.join(outBankDir, `${code}.json`);
    fs.writeFileSync(outJsonPath, rawText, 'utf8');

    manifestPackages.push({
      bank: 'skd-cpns',
      code,
      title,
      description,
      file: `./static-banks/skd-cpns/${code}.json`,
      hash,
      question_count: validation.normalizedQuestions.length,
      counts: validation.stats,
    });
  }

  manifestPackages.sort((a, b) => a.code.localeCompare(b.code, 'en', { numeric: true }));

  const manifest = {
    generated_at: Date.now(),
    bank: {
      slug: 'skd-cpns',
      name: 'SKD CPNS (Standar CAT BKN)',
    },
    packages: manifestPackages,
  };

  const manifestPath = path.join(outDir, 'static-banks', 'manifest.json');
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  fs.writeFileSync(path.join(outDir, '.nojekyll'), '', 'utf8');

  return {
    outDir,
    manifestPath,
    packages: manifestPackages,
  };
}

const isDirectExecution =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectExecution) {
  const result = await buildPages();
  console.log(
    `[build-pages] Selesai membangun dist/ (${result.packages.length} paket: ${result.packages
      .map((p) => `${p.code}=${p.question_count}`)
      .join(', ')})`
  );
}
