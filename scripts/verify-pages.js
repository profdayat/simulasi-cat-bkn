import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildPages } from './build-pages.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
};

function createDistFetcher(outDir) {
  return async function fetchJson(relUrl) {
    const clean = relUrl.replace(/^\.\//, '').replace(/^\/+/, '');
    const fullPath = path.resolve(outDir, clean);
    if (fullPath !== outDir && !fullPath.startsWith(outDir + path.sep)) {
      throw new Error(`Path statis di luar outDir: ${relUrl}`);
    }
    const raw = fs.readFileSync(fullPath, 'utf8');
    return JSON.parse(raw);
  };
}

function startSubpathServer(outDir, basePrefix = '/simulasi-cat-bkn') {
  const server = http.createServer((req, res) => {
    const parsedUrl = new URL(req.url || '/', 'http://127.0.0.1');
    let pathname = decodeURIComponent(parsedUrl.pathname);

    if (pathname === basePrefix) {
      pathname = `${basePrefix}/`;
    }
    if (!pathname.startsWith(`${basePrefix}/`)) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }

    let relPath = pathname.slice(basePrefix.length + 1);
    if (!relPath) relPath = 'index.html';

    const resolved = path.resolve(outDir, relPath);
    if (resolved !== outDir && !resolved.startsWith(outDir + path.sep)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(resolved).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}${basePrefix}` });
    });
  });
}

async function main() {
  console.log('[1/6] Membangun dist/ dan memverifikasi struktur artefak Pages...');
  const built = await buildPages({ rootDir: ROOT_DIR });
  const { outDir } = built;

  const requiredFiles = [
    'index.html',
    '.nojekyll',
    'css/cat-bkn.css',
    'img/logo.svg',
    'js/main.js',
    'js/api.js',
    'js/api-error.js',
    'js/browser-db.js',
    'js/shared/rules.js',
    'js/shared/sandbox.js',
    'static-banks/manifest.json',
    'static-banks/skd-cpns/paket-1.json',
    'static-banks/skd-cpns/paket-2.json',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(outDir, rel)), `Artefak wajib tidak ditemukan: ${rel}`);
  }

  const distHtml = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
  assert.ok(distHtml.includes('./css/cat-bkn.css'), 'dist/index.html harus memakai path relatif ./css/cat-bkn.css');
  assert.ok(distHtml.includes('./js/main.js'), 'dist/index.html harus memakai path relatif ./js/main.js');
  assert.ok(distHtml.includes("window.__CAT_MODE__ = 'static'"), 'dist/index.html harus menyuntikkan mode statis');

  const browserDbMod = await import(pathToFileURL(path.join(outDir, 'js/browser-db.js')).href);
  const rulesMod = await import(pathToFileURL(path.join(outDir, 'js/shared/rules.js')).href);
  const sandboxMod = await import(pathToFileURL(path.join(outDir, 'js/shared/sandbox.js')).href);

  const { createBrowserApi, createMemoryStore } = browserDbMod;
  const { validatePackagePayload } = rulesMod;
  const { buildSandboxQuestions } = sandboxMod;
  const fetchJson = createDistFetcher(outDir);

  console.log('[2/6] Menguji bootstrap manifest, Paket 1 & 2, dan update pengaturan browser...');
  const api = createBrowserApi({ storage: createMemoryStore(), fetchJson });
  const boot = await api.getBootstrap();
  assert.equal(boot.banks.length, 1);
  const pkgs = boot.banks[0].packages;

  const p1 = pkgs.find((p) => p.code === 'paket-1');
  const p2 = pkgs.find((p) => p.code === 'paket-2');
  const p3 = pkgs.find((p) => p.code === 'paket-3');
  const sb = pkgs.find((p) => p.code === 'sandbox-cangkang');

  assert.ok(p1 && p2 && p3 && sb);
  assert.equal(p1.question_count, 110);
  assert.equal(p1.ready_full, true);
  assert.equal(p2.question_count, 110);
  assert.equal(p2.ready_full, true);
  assert.equal(p3.question_count, 0);
  assert.equal(p3.ready_full, false);
  assert.equal(sb.question_count, 110);
  assert.equal(sb.ready_full, true);

  const upd = await api.updateSettings({
    participant_name: 'Peserta Online',
    participant_number: '26-0008-0001',
    default_track: 'umum',
    strict_bkn: true,
    font_scale: 1.15,
  });
  assert.equal(upd.settings.participant_name, 'Peserta Online');
  assert.equal(upd.settings.font_scale, 1.15);

  console.log('[3/6] Menguji sesi ujian Paket 1, kerahasiaan kunci, Strict Mode, Result & History...');
  const p1Raw = JSON.parse(fs.readFileSync(path.join(outDir, 'static-banks/skd-cpns/paket-1.json'), 'utf8'));
  const p1Map = new Map(p1Raw.questions.map((q) => [q.question_no, q]));

  const started = await api.startAttempt({
    package_id: p1.id,
    mode: 'full',
    track: 'umum',
    strict_bkn: true,
  });
  const attemptId = started.attempt.id;
  assert.equal(started.attempt.status, 'in_progress');
  assert.equal(started.questions.length, 110);

  for (const q of started.questions) {
    assert.equal(q.correct_key, undefined);
    assert.equal(q.explanation, undefined);
    assert.equal(q.subtopic, undefined);
    for (const opt of q.options) {
      assert.equal(opt.score, undefined);
    }
  }

  await assert.rejects(
    () => api.startAttempt({ package_id: p2.id, mode: 'full' }),
    (err) => err.status === 409 && err.code === 'ACTIVE_ATTEMPT_EXISTS'
  );

  const navRes = await api.navigateAttempt(attemptId, {
    from_question_no: 1,
    to_question_no: 2,
    delta_sec: 9,
  });
  assert.equal(navRes.current_question_no, 2);

  await api.saveAnswer(attemptId, {
    question_no: 1,
    selected_key: p1Map.get(1).correct_key,
    next_question_no: 31,
    delta_sec: 11,
  });
  await api.saveAnswer(attemptId, {
    question_no: 31,
    selected_key: p1Map.get(31).correct_key,
    next_question_no: 66,
    delta_sec: 14,
  });
  await api.saveAnswer(attemptId, {
    question_no: 66,
    selected_key: p1Map.get(66).correct_key,
    next_question_no: 67,
    delta_sec: 10,
  });

  const finished = await api.finishAttempt(attemptId, {
    reason: 'completed',
    active_question_no: 67,
    delta_sec: 4,
  });
  assert.equal(finished.attempt.status, 'completed');
  assert.equal(finished.attempt.score_twk, 5);
  assert.equal(finished.attempt.score_tiu, 5);
  assert.equal(finished.attempt.score_tkp, 5);
  assert.equal(finished.attempt.score_total, 15);
  assert.equal(finished.questions[0].time_spent_sec, 20);
  assert.ok(finished.questions[0].explanation);
  assert.ok(finished.questions[0].correct_key);

  const resultGet = await api.getAttemptResult(attemptId);
  assert.equal(resultGet.attempt.score_total, 15);

  console.log('[4/6] Menguji auto-timeout 1 detik dan penolakan ATTEMPT_CLOSED (409)...');
  const shortSession = await api.startAttempt({
    package_id: sb.id,
    mode: 'twk',
    track: 'umum',
    duration_seconds: 1,
  });
  const shortId = shortSession.attempt.id;

  await new Promise((r) => setTimeout(r, 1200));

  const expiredGet = await api.getAttempt(shortId);
  assert.equal(expiredGet.attempt.status, 'timeout');

  await assert.rejects(
    () => api.saveAnswer(shortId, { question_no: 1, selected_key: 'A' }),
    (err) => err.status === 409 && err.code === 'ATTEMPT_CLOSED'
  );

  console.log('[5/6] Menguji CRUD paket browser, sandbox restore, serta Export & Import Backup...');
  const created = await api.createPackage({
    title: 'Paket Uji Online',
    code: 'paket-uji-online',
    description: 'Paket uji sementara',
  });
  const newPkgId = created.package.id;

  await assert.rejects(
    () => api.importPackage(newPkgId, [{ question_no: 1 }]),
    (err) => err.status === 400 && err.code === 'VALIDATION_FAILED'
  );

  const validSandbox = buildSandboxQuestions();
  assert.equal(validatePackagePayload(validSandbox).valid, true);
  const imported = await api.importPackage(newPkgId, { questions: validSandbox });
  assert.equal(imported.imported_count, 110);

  const cleared = await api.clearPackageQuestions(newPkgId);
  assert.equal(cleared.deleted_questions, 110);

  const restored = await api.restoreSandbox();
  assert.equal(restored.imported_count, 110);

  const backup = await api.exportBackup();
  assert.equal(backup.format, 'cat-tryout-backup-v1');
  assert.equal(backup.attempts.length, 2);

  const api2 = createBrowserApi({ storage: createMemoryStore(), fetchJson });
  await api2.getBootstrap();
  const restoreRes1 = await api2.importBackup(backup);
  assert.equal(restoreRes1.imported_attempts, 2);
  assert.equal(restoreRes1.skipped_attempts, 0);

  const restoreRes2 = await api2.importBackup(backup);
  assert.equal(restoreRes2.imported_attempts, 0);
  assert.equal(restoreRes2.skipped_attempts, 2);

  const hist2 = await api2.getHistory();
  assert.equal(hist2.summary.total_sessions, 2);
  assert.equal(hist2.summary.total_full_sessions, 1);

  const delRes = await api.deleteAttempt(shortId);
  assert.equal(delRes.deleted_id, shortId);
  assert.equal((await api.getHistory()).summary.total_sessions, 1);

  console.log('[6/6] Menguji penyajian statis HTTP subpath /simulasi-cat-bkn/...');
  const { server, baseUrl } = await startSubpathServer(outDir, '/simulasi-cat-bkn');
  try {
    const endpoints = [
      '/',
      '/css/cat-bkn.css',
      '/js/main.js',
      '/js/api.js',
      '/js/api-error.js',
      '/js/browser-db.js',
      '/js/shared/rules.js',
      '/js/shared/sandbox.js',
      '/static-banks/manifest.json',
      '/static-banks/skd-cpns/paket-1.json',
      '/static-banks/skd-cpns/paket-2.json',
    ];

    for (const ep of endpoints) {
      const res = await fetch(`${baseUrl}${ep}`);
      assert.equal(res.status, 200, `Endpoint statis gagal (${ep}): HTTP ${res.status}`);
      if (ep === '/') {
        const html = await res.text();
        assert.ok(html.includes("window.__CAT_MODE__ = 'static'"));
      } else if (ep === '/static-banks/manifest.json') {
        const manifest = await res.json();
        assert.ok(manifest.packages.length >= 2);
      } else if (ep.endsWith('paket-1.json') || ep.endsWith('paket-2.json')) {
        const pkgData = await res.json();
        assert.equal(pkgData.questions.length, 110);
      }
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  console.log('SEMUA VERIFIKASI GITHUB PAGES & BROWSER DB LULUS (6/6).');
}

main().catch((err) => {
  console.error('VERIFIKASI PAGES GAGAL:', err);
  process.exit(1);
});
