import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  AppError,
  clearPackageQuestions,
  createAttempt,
  createPackage,
  deleteAttempt,
  finishAttempt,
  flagAttemptQuestion,
  getActiveAttempt,
  getAttemptPayload,
  getAttemptResult,
  getDb,
  getHistoryAndAnalytics,
  getPracticeOptions,
  getSettings,
  importPackageQuestions,
  listBanksWithPackages,
  navigateAttempt,
  restoreSandboxQuestions,
  saveAttemptAnswer,
  updateSettings,
} from './db.js';
import { SKD_RULES, validatePackagePayload } from './rules.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const MAX_BODY_BYTES = 10 * 1024 * 1024; // 10 MB untuk 110 soal + inline SVG

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function sendJson(res, statusCode, data) {
  const payload = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(payload);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new AppError('Ukuran payload terlalu besar (maksimum 10 MB).', 413, 'PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new AppError('Body request harus berupa JSON yang valid.', 400, 'INVALID_JSON'));
      }
    });

    req.on('error', (err) => {
      reject(err);
    });
  });
}

function serveStatic(reqPath, res) {
  let cleanPath;
  try {
    cleanPath = decodeURIComponent(reqPath);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  if (cleanPath === '/') {
    cleanPath = '/index.html';
  }

  const relative = cleanPath.replace(/^\/+/, '');
  const resolved = path.resolve(PUBLIC_DIR, relative);

  if (resolved !== PUBLIC_DIR && !resolved.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(resolved, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
    });
    fs.createReadStream(resolved).pipe(res);
  });
}

async function handleApi(req, res, pathname) {
  const method = req.method || 'GET';

  if (method === 'GET' && pathname === '/api/bootstrap') {
    const db = getDb();
    return sendJson(res, 200, {
      rules: SKD_RULES,
      settings: getSettings(db),
      banks: listBanksWithPackages(db),
      active_attempt: getActiveAttempt(db),
      server_now: Date.now(),
    });
  }

  if (method === 'PATCH' && pathname === '/api/settings') {
    const body = await readJsonBody(req);
    const updated = updateSettings(body || {});
    return sendJson(res, 200, { settings: updated });
  }

  if (method === 'POST' && pathname === '/api/packages') {
    const body = await readJsonBody(req);
    const created = createPackage({
      bankId: body.bank_id,
      code: body.code,
      title: body.title,
      description: body.description,
    });
    return sendJson(res, 201, { package: created });
  }

  if (method === 'POST' && pathname === '/api/packages/sandbox/restore') {
    const restored = restoreSandboxQuestions();
    return sendJson(res, 200, restored);
  }

  let match = pathname.match(/^\/api\/packages\/(\d+)\/import$/);
  if (method === 'POST' && match) {
    const packageId = Number(match[1]);
    const body = await readJsonBody(req);
    const validation = validatePackagePayload(body, {
      allowPartial: Boolean(body && body.allowPartial),
    });
    if (!validation.valid) {
      return sendJson(res, 400, {
        error: `Validasi paket gagal (${validation.errors.length} masalah).`,
        code: 'VALIDATION_FAILED',
        errors: validation.errors,
        stats: validation.stats,
      });
    }
    const result = importPackageQuestions(packageId, validation.normalizedQuestions);
    return sendJson(res, 200, {
      ...result,
      stats: validation.stats,
    });
  }

  match = pathname.match(/^\/api\/packages\/(\d+)\/questions$/);
  if (method === 'DELETE' && match) {
    const packageId = Number(match[1]);
    const result = clearPackageQuestions(packageId);
    return sendJson(res, 200, result);
  }

  if (method === 'POST' && pathname === '/api/attempts') {
    const body = await readJsonBody(req);
    const payload = createAttempt({
      packageId: body.package_id,
      mode: body.mode || 'full',
      track: body.track,
      strictBkn: body.strict_bkn,
      extendedTime: Boolean(body.extended_time),
      durationSeconds: body.duration_seconds,
      shuffle: Boolean(body.shuffle),
      practice: body.practice && typeof body.practice === 'object' ? body.practice : null,
    });
    return sendJson(res, 201, payload);
  }

  match = pathname.match(/^\/api\/attempts\/(\d+)$/);
  if (method === 'GET' && match) {
    const payload = getAttemptPayload(Number(match[1]));
    return sendJson(res, 200, payload);
  }

  if (method === 'DELETE' && match) {
    const deleted = deleteAttempt(Number(match[1]));
    return sendJson(res, 200, deleted);
  }

  match = pathname.match(/^\/api\/attempts\/(\d+)\/answer$/);
  if (method === 'POST' && match) {
    const body = await readJsonBody(req);
    const saved = saveAttemptAnswer(Number(match[1]), {
      questionNo: body.question_no,
      selectedKey: body.selected_key,
      nextQuestionNo: body.next_question_no,
      deltaSec: body.delta_sec,
    });
    return sendJson(res, 200, saved);
  }

  match = pathname.match(/^\/api\/attempts\/(\d+)\/navigate$/);
  if (method === 'POST' && match) {
    const body = await readJsonBody(req);
    const nav = navigateAttempt(Number(match[1]), {
      fromQuestionNo: body.from_question_no,
      toQuestionNo: body.to_question_no,
      deltaSec: body.delta_sec,
    });
    return sendJson(res, 200, nav);
  }

  match = pathname.match(/^\/api\/attempts\/(\d+)\/flag$/);
  if (method === 'POST' && match) {
    const body = await readJsonBody(req);
    const flagged = flagAttemptQuestion(Number(match[1]), {
      questionNo: body.question_no,
      flagged: Boolean(body.flagged),
    });
    return sendJson(res, 200, flagged);
  }

  match = pathname.match(/^\/api\/attempts\/(\d+)\/finish$/);
  if (method === 'POST' && match) {
    const body = await readJsonBody(req);
    const result = finishAttempt(Number(match[1]), {
      reason: body.reason || 'completed',
      activeQuestionNo: body.active_question_no,
      deltaSec: body.delta_sec,
    });
    return sendJson(res, 200, result);
  }

  match = pathname.match(/^\/api\/attempts\/(\d+)\/result$/);
  if (method === 'GET' && match) {
    const result = getAttemptResult(Number(match[1]));
    return sendJson(res, 200, result);
  }

  if (method === 'GET' && pathname === '/api/practice-options') {
    return sendJson(res, 200, getPracticeOptions());
  }

  if (method === 'GET' && pathname === '/api/history') {
    const history = getHistoryAndAnalytics();
    return sendJson(res, 200, history);
  }

  return sendJson(res, 404, { error: 'Endpoint API tidak ditemukan.' });
}

export function createServer() {
  // Pastikan schema & seed siap sebelum menerima koneksi pertama
  getDb();

  return http.createServer(async (req, res) => {
    try {
      const parsedUrl = new URL(req.url || '/', 'http://127.0.0.1');
      const pathname = parsedUrl.pathname;

      if (pathname.startsWith('/api/')) {
        await handleApi(req, res, pathname);
        return;
      }

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Method Not Allowed');
        return;
      }

      serveStatic(pathname, res);
    } catch (err) {
      if (err instanceof AppError) {
        const body = {
          error: err.message,
          code: err.code,
          ...(err.extra || {}),
        };
        sendJson(res, err.statusCode, body);
        return;
      }
      console.error('[simulasi-cat-bkn] Unhandled error:', err);
      sendJson(res, 500, { error: 'Terjadi kesalahan internal server.', detail: err.message });
    }
  });
}

const isDirectExecution =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectExecution) {
  const port = Number(process.env.PORT || 3100);
  const host = process.env.HOST || '127.0.0.1';
  const server = createServer();
  server.listen(port, host, () => {
    console.log(`[simulasi-cat-bkn] Server CAT BKN lokal berjalan di http://${host}:${port}/`);
  });
}
