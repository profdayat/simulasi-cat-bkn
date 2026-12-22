import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import {
  PRACTICE_DURATION_SECONDS,
  SKD_RULES,
  displayNumbers,
  evaluateAttempt,
  getModeQuestionRange,
  orderQuestions,
  resolveDurationSeconds,
  selectPracticeQuestions,
  summarizeSubtopics,
} from './rules.js';
import { buildSandboxQuestions } from './sandbox.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, '..');

let _db = null;
let _dbPath = null;

export class AppError extends Error {
  constructor(message, statusCode = 400, code = 'BAD_REQUEST', extra = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.extra = extra;
  }
}

export function resolveDbPath(customPath) {
  if (customPath) return path.resolve(customPath);
  if (process.env.CAT_DB_PATH) return path.resolve(process.env.CAT_DB_PATH);
  return path.join(ROOT_DIR, 'data', 'cat-tryout.db');
}

export function closeDb() {
  if (_db) {
    _db.close();
    _db = null;
    _dbPath = null;
  }
}

export function getDb(customPath) {
  const targetPath = resolveDbPath(customPath);
  if (_db && _dbPath === targetPath) {
    return _db;
  }
  if (_db) {
    _db.close();
    _db = null;
  }

  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  const db = new DatabaseSync(targetPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');

  migrateAndSeed(db);

  _db = db;
  _dbPath = targetPath;
  return _db;
}

function runInTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn();
    db.exec('COMMIT;');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch {
      // Abaikan error rollback sekunder
    }
    throw err;
  }
}

function ensureColumn(db, table, column, definition) {
  const exists = db
    .prepare(`PRAGMA table_info(${table})`)
    .all()
    .some((c) => c.name === column);
  if (!exists) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
}

function migrateAndSeed(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS banks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS packages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bank_id INTEGER NOT NULL REFERENCES banks(id) ON DELETE CASCADE,
      code TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      is_sandbox INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      UNIQUE(bank_id, code)
    );

    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      package_id INTEGER NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
      question_no INTEGER NOT NULL,
      subtest TEXT NOT NULL CHECK(subtest IN ('TWK','TIU','TKP')),
      subtopic TEXT NOT NULL,
      stem TEXT NOT NULL,
      media_svg TEXT,
      options_json TEXT NOT NULL,
      correct_key TEXT NOT NULL CHECK(correct_key IN ('A','B','C','D','E')),
      explanation TEXT NOT NULL,
      difficulty TEXT NOT NULL DEFAULT 'sedang',
      UNIQUE(package_id, question_no)
    );

    CREATE TABLE IF NOT EXISTS attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      package_id INTEGER NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
      participant_name TEXT NOT NULL,
      participant_number TEXT NOT NULL,
      mode TEXT NOT NULL CHECK(mode IN ('full','twk','tiu','tkp')),
      track TEXT NOT NULL CHECK(track IN ('umum','cumlaude','disabilitas')),
      strict_bkn INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL CHECK(status IN ('in_progress','completed','timeout','abandoned')),
      question_count INTEGER NOT NULL,
      duration_seconds INTEGER NOT NULL,
      current_question_no INTEGER NOT NULL,
      started_at INTEGER NOT NULL,
      deadline_at INTEGER NOT NULL,
      finished_at INTEGER,
      score_twk INTEGER NOT NULL DEFAULT 0,
      score_tiu INTEGER NOT NULL DEFAULT 0,
      score_tkp INTEGER NOT NULL DEFAULT 0,
      score_total INTEGER NOT NULL DEFAULT 0,
      passed_twk INTEGER,
      passed_tiu INTEGER,
      passed_tkp INTEGER,
      passed_overall INTEGER
    );

    CREATE TABLE IF NOT EXISTS attempt_answers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      attempt_id INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
      question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
      question_no INTEGER NOT NULL,
      selected_key TEXT CHECK(selected_key IN ('A','B','C','D','E')),
      score_earned INTEGER NOT NULL DEFAULT 0,
      is_correct INTEGER NOT NULL DEFAULT 0,
      time_spent_sec INTEGER NOT NULL DEFAULT 0,
      saved_at INTEGER,
      UNIQUE(attempt_id, question_no)
    );

    CREATE INDEX IF NOT EXISTS idx_questions_pkg_no ON questions(package_id, question_no);
    CREATE INDEX IF NOT EXISTS idx_attempts_status_started ON attempts(status, started_at);
    CREATE INDEX IF NOT EXISTS idx_answers_attempt_no ON attempt_answers(attempt_id, question_no);
  `);

  // Kolom tambahan untuk database yang dibuat sebelum ada mode latihan & acak soal
  ensureColumn(db, 'attempts', 'is_practice', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'attempts', 'focus_label', 'TEXT');
  ensureColumn(db, 'attempt_answers', 'position', 'INTEGER');
  ensureColumn(db, 'attempt_answers', 'flagged', 'INTEGER NOT NULL DEFAULT 0');

  const now = Date.now();
  const defaultSettings = {
    participant_name: 'Peserta Simulasi',
    participant_number: '26-0001-0110',
    default_track: 'umum',
    strict_bkn: '1',
    shuffle_questions: '1',
    show_sandbox: '1',
    font_scale: '1.0',
  };

  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?)'
  );
  for (const [key, value] of Object.entries(defaultSettings)) {
    insertSetting.run(key, String(value), now);
  }

  db.prepare(
    'INSERT OR IGNORE INTO banks (slug, name, description, created_at) VALUES (?, ?, ?, ?)'
  ).run(
    'skd-cpns',
    'SKD CPNS (Standar CAT BKN)',
    'Seleksi Kompetensi Dasar: 30 TWK, 35 TIU, 45 TKP — 110 soal dalam 100 menit (maks. 550 poin).',
    now
  );

  const bank = db.prepare('SELECT id FROM banks WHERE slug = ?').get('skd-cpns');
  const bankId = Number(bank.id);

  const insertPkg = db.prepare(`
    INSERT OR IGNORE INTO packages (bank_id, code, title, description, is_sandbox, sort_order, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  // Paket 1, 2, dan 3 sengaja dibiarkan KOSONG (0 soal) sesuai permintaan pengguna
  insertPkg.run(
    bankId,
    'paket-1',
    'Paket 1',
    'Paket Try Out SKD 1 (110 soal: 30 TWK, 35 TIU, 45 TKP). Menunggu diisi soal.',
    0,
    1,
    now
  );
  insertPkg.run(
    bankId,
    'paket-2',
    'Paket 2',
    'Paket Try Out SKD 2 (110 soal: 30 TWK, 35 TIU, 45 TKP). Menunggu diisi soal.',
    0,
    2,
    now
  );
  insertPkg.run(
    bankId,
    'paket-3',
    'Paket 3',
    'Paket Try Out SKD 3 (110 soal: 30 TWK, 35 TIU, 45 TKP). Menunggu diisi soal.',
    0,
    3,
    now
  );
  insertPkg.run(
    bankId,
    'sandbox-cangkang',
    'Sandbox Uji Cangkang (Placeholder)',
    '110 slot placeholder non-asli + contoh SVG figural untuk mengetes timer, klik Simpan & Lanjutkan, grid warna merah-hijau, Result, dan Riwayat.',
    1,
    99,
    now
  );

  // Seed sandbox hanya sekali pada inisialisasi pertama agar tidak menimpa pilihan hapus user
  const sandboxSeeded = db.prepare('SELECT value FROM settings WHERE key = ?').get('sandbox_seeded');
  if (!sandboxSeeded) {
    const sandboxPkg = db
      .prepare('SELECT id FROM packages WHERE bank_id = ? AND code = ?')
      .get(bankId, 'sandbox-cangkang');
    if (sandboxPkg) {
      const existingCount = db
        .prepare('SELECT COUNT(*) AS cnt FROM questions WHERE package_id = ?')
        .get(Number(sandboxPkg.id));
      if (Number(existingCount.cnt) === 0) {
        insertQuestionsInternal(db, Number(sandboxPkg.id), buildSandboxQuestions());
      }
      insertSetting.run('sandbox_seeded', '1', now);
    }
  }
}

function insertQuestionsInternal(db, packageId, questions) {
  const stmt = db.prepare(`
    INSERT INTO questions (
      package_id, question_no, subtest, subtopic, stem, media_svg,
      options_json, correct_key, explanation, difficulty
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const q of questions) {
    stmt.run(
      packageId,
      q.question_no,
      q.subtest,
      q.subtopic,
      q.stem,
      q.media_svg || null,
      JSON.stringify(q.options),
      q.correct_key,
      q.explanation,
      q.difficulty || 'sedang'
    );
  }
}

export function getSettings(db = getDb()) {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const map = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return {
    participant_name: map.participant_name || 'Peserta Simulasi',
    participant_number: map.participant_number || '26-0001-0110',
    default_track: SKD_RULES.tracks[map.default_track] ? map.default_track : 'umum',
    strict_bkn: map.strict_bkn !== '0',
    shuffle_questions: map.shuffle_questions !== '0',
    show_sandbox: map.show_sandbox !== '0',
    font_scale: Number(map.font_scale) || 1.0,
  };
}

export function updateSettings(patch, db = getDb()) {
  const now = Date.now();
  const upsert = db.prepare(`
    INSERT INTO settings (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `);

  runInTransaction(db, () => {
    if (patch.participant_name !== undefined) {
      const val = String(patch.participant_name).trim().slice(0, 80) || 'Peserta Simulasi';
      upsert.run('participant_name', val, now);
    }
    if (patch.participant_number !== undefined) {
      const val = String(patch.participant_number).trim().slice(0, 40) || '26-0001-0110';
      upsert.run('participant_number', val, now);
    }
    if (patch.default_track !== undefined) {
      if (!SKD_RULES.tracks[patch.default_track]) {
        throw new AppError(`Jalur Passing Grade tidak valid: ${patch.default_track}`, 400);
      }
      upsert.run('default_track', patch.default_track, now);
    }
    if (patch.strict_bkn !== undefined) {
      upsert.run('strict_bkn', patch.strict_bkn ? '1' : '0', now);
    }
    if (patch.shuffle_questions !== undefined) {
      upsert.run('shuffle_questions', patch.shuffle_questions ? '1' : '0', now);
    }
    if (patch.show_sandbox !== undefined) {
      upsert.run('show_sandbox', patch.show_sandbox ? '1' : '0', now);
    }
    if (patch.font_scale !== undefined) {
      const parsed = Number(patch.font_scale);
      if (!Number.isFinite(parsed) || parsed < 0.85 || parsed > 1.35) {
        throw new AppError('Ukuran font harus di antara 0.85 sampai 1.35.', 400);
      }
      upsert.run('font_scale', parsed.toFixed(2), now);
    }
  });

  return getSettings(db);
}

export function listBanksWithPackages(db = getDb()) {
  const banks = db.prepare('SELECT id, slug, name, description, created_at FROM banks ORDER BY id ASC').all();
  const packages = db
    .prepare(`
      SELECT
        p.id,
        p.bank_id,
        p.code,
        p.title,
        p.description,
        p.is_sandbox,
        p.sort_order,
        p.created_at,
        COUNT(q.id) AS question_count,
        SUM(CASE WHEN q.subtest = 'TWK' THEN 1 ELSE 0 END) AS twk_count,
        SUM(CASE WHEN q.subtest = 'TIU' THEN 1 ELSE 0 END) AS tiu_count,
        SUM(CASE WHEN q.subtest = 'TKP' THEN 1 ELSE 0 END) AS tkp_count,
        (
          SELECT COUNT(*)
          FROM attempts a
          WHERE a.package_id = p.id AND a.is_practice = 0 AND a.status IN ('completed', 'timeout')
        ) AS attempt_count,
        (
          SELECT MAX(a.score_total)
          FROM attempts a
          WHERE a.package_id = p.id AND a.is_practice = 0 AND a.mode = 'full' AND a.status IN ('completed', 'timeout')
        ) AS best_score
      FROM packages p
      LEFT JOIN questions q ON q.package_id = p.id
      GROUP BY p.id
      ORDER BY p.is_sandbox ASC, p.sort_order ASC, p.id ASC
    `)
    .all();

  const byBank = new Map();
  for (const pkg of packages) {
    const bankId = Number(pkg.bank_id);
    if (!byBank.has(bankId)) byBank.set(bankId, []);
    const qCount = Number(pkg.question_count || 0);
    const twkCount = Number(pkg.twk_count || 0);
    const tiuCount = Number(pkg.tiu_count || 0);
    const tkpCount = Number(pkg.tkp_count || 0);

    byBank.get(bankId).push({
      id: Number(pkg.id),
      bank_id: bankId,
      code: pkg.code,
      title: pkg.title,
      description: pkg.description,
      is_sandbox: Boolean(pkg.is_sandbox),
      sort_order: Number(pkg.sort_order),
      question_count: qCount,
      counts: {
        total: qCount,
        TWK: twkCount,
        TIU: tiuCount,
        TKP: tkpCount,
      },
      ready_full: twkCount === 30 && tiuCount === 35 && tkpCount === 45 && qCount === 110,
      ready_twk: twkCount === 30,
      ready_tiu: tiuCount === 35,
      ready_tkp: tkpCount === 45,
      attempt_count: Number(pkg.attempt_count || 0),
      best_score: pkg.best_score !== null ? Number(pkg.best_score) : null,
      created_at: Number(pkg.created_at),
    });
  }

  return banks.map((b) => ({
    id: Number(b.id),
    slug: b.slug,
    name: b.name,
    description: b.description,
    created_at: Number(b.created_at),
    packages: byBank.get(Number(b.id)) || [],
  }));
}

export function getPackageByCode({ bankSlug = 'skd-cpns', packageCode }, db = getDb()) {
  const row = db
    .prepare(`
      SELECT p.id, p.bank_id, p.code, p.title, p.description, p.is_sandbox
      FROM packages p
      JOIN banks b ON b.id = p.bank_id
      WHERE b.slug = ? AND p.code = ?
    `)
    .get(bankSlug, packageCode);
  if (!row) return null;
  return {
    id: Number(row.id),
    bank_id: Number(row.bank_id),
    code: row.code,
    title: row.title,
    description: row.description,
    is_sandbox: Boolean(row.is_sandbox),
  };
}

export function createPackage({ bankId, code, title, description = '' }, db = getDb()) {
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) {
    throw new AppError('Judul paket tidak boleh kosong.', 400);
  }
  const cleanCode = String(code || cleanTitle)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!cleanCode) {
    throw new AppError('Kode paket tidak valid.', 400);
  }

  const bank = bankId
    ? db.prepare('SELECT id FROM banks WHERE id = ?').get(Number(bankId))
    : db.prepare('SELECT id FROM banks WHERE slug = ?').get('skd-cpns');
  if (!bank) {
    throw new AppError('Bank soal tidak ditemukan.', 404);
  }

  const existing = db
    .prepare('SELECT id FROM packages WHERE bank_id = ? AND code = ?')
    .get(Number(bank.id), cleanCode);
  if (existing) {
    throw new AppError(`Paket dengan kode "${cleanCode}" sudah ada di bank ini.`, 409);
  }

  const maxOrderRow = db
    .prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM packages WHERE bank_id = ? AND is_sandbox = 0')
    .get(Number(bank.id));
  const nextOrder = Number(maxOrderRow.m) + 1;
  const now = Date.now();

  const res = db
    .prepare(`
      INSERT INTO packages (bank_id, code, title, description, is_sandbox, sort_order, created_at)
      VALUES (?, ?, ?, ?, 0, ?, ?)
    `)
    .run(Number(bank.id), cleanCode, cleanTitle, String(description || '').trim(), nextOrder, now);

  return {
    id: Number(res.lastInsertRowid),
    bank_id: Number(bank.id),
    code: cleanCode,
    title: cleanTitle,
    description: String(description || '').trim(),
    is_sandbox: false,
    sort_order: nextOrder,
    created_at: now,
  };
}

export function importPackageQuestions(packageId, normalizedQuestions, db = getDb(), options = {}) {
  const pkg = db.prepare('SELECT id, title FROM packages WHERE id = ?').get(Number(packageId));
  if (!pkg) {
    throw new AppError('Paket soal tidak ditemukan.', 404);
  }

  finalizeExpiredAttempts(db);

  const active = db
    .prepare("SELECT id FROM attempts WHERE package_id = ? AND status = 'in_progress'")
    .get(Number(packageId));
  if (active) {
    throw new AppError(
      'Paket ini sedang dipakai oleh sesi ujian yang masih aktif. Selesaikan atau batalkan sesi terlebih dahulu.',
      409
    );
  }

  const nextDesc =
    options && typeof options.description === 'string' && options.description.trim()
      ? options.description.trim()
      : null;

  runInTransaction(db, () => {
    db.prepare('DELETE FROM questions WHERE package_id = ?').run(Number(packageId));
    insertQuestionsInternal(db, Number(packageId), normalizedQuestions);
    if (nextDesc !== null) {
      db.prepare('UPDATE packages SET description = ? WHERE id = ?').run(nextDesc, Number(packageId));
    }
  });

  return {
    package_id: Number(pkg.id),
    title: pkg.title,
    imported_count: normalizedQuestions.length,
  };
}

export function clearPackageQuestions(packageId, db = getDb()) {
  const pkg = db.prepare('SELECT id, title FROM packages WHERE id = ?').get(Number(packageId));
  if (!pkg) {
    throw new AppError('Paket soal tidak ditemukan.', 404);
  }

  finalizeExpiredAttempts(db);

  const active = db
    .prepare("SELECT id FROM attempts WHERE package_id = ? AND status = 'in_progress'")
    .get(Number(packageId));
  if (active) {
    throw new AppError(
      'Paket ini sedang memiliki sesi aktif. Selesaikan atau batalkan sesi sebelum mengosongkan soal.',
      409
    );
  }

  const deleted = db.prepare('DELETE FROM questions WHERE package_id = ?').run(Number(packageId));
  return {
    package_id: Number(pkg.id),
    title: pkg.title,
    deleted_questions: Number(deleted.changes || 0),
  };
}

export function restoreSandboxQuestions(db = getDb()) {
  const pkg = db.prepare("SELECT id FROM packages WHERE code = 'sandbox-cangkang'").get();
  if (!pkg) {
    throw new AppError('Paket sandbox tidak ditemukan.', 404);
  }
  const questions = buildSandboxQuestions();
  return importPackageQuestions(Number(pkg.id), questions, db);
}

function formatAttemptRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    package_id: Number(row.package_id),
    package_code: row.package_code || undefined,
    package_title: row.package_title || undefined,
    is_sandbox: row.is_sandbox !== undefined ? Boolean(row.is_sandbox) : undefined,
    bank_name: row.bank_name || undefined,
    participant_name: row.participant_name,
    participant_number: row.participant_number,
    // CHECK pada kolom mode lama tidak mengenal 'practice', jadi latihan ditandai lewat is_practice
    mode: row.is_practice ? 'practice' : row.mode,
    is_practice: Boolean(row.is_practice),
    focus_label: row.focus_label || null,
    track: row.track,
    strict_bkn: Boolean(row.strict_bkn),
    status: row.status,
    question_count: Number(row.question_count),
    duration_seconds: Number(row.duration_seconds),
    current_question_no: Number(row.current_question_no),
    started_at: Number(row.started_at),
    deadline_at: Number(row.deadline_at),
    finished_at: row.finished_at !== null ? Number(row.finished_at) : null,
    score_twk: Number(row.score_twk),
    score_tiu: Number(row.score_tiu),
    score_tkp: Number(row.score_tkp),
    score_total: Number(row.score_total),
    passed_twk: row.passed_twk === null ? null : Boolean(row.passed_twk),
    passed_tiu: row.passed_tiu === null ? null : Boolean(row.passed_tiu),
    passed_tkp: row.passed_tkp === null ? null : Boolean(row.passed_tkp),
    passed_overall: row.passed_overall === null ? null : Boolean(row.passed_overall),
  };
}

export function finalizeExpiredAttempts(db = getDb()) {
  const now = Date.now();
  const expired = db
    .prepare("SELECT id FROM attempts WHERE status = 'in_progress' AND deadline_at <= ?")
    .all(now);
  const finalizedIds = [];
  for (const row of expired) {
    finishAttempt(Number(row.id), { reason: 'timeout' }, db);
    finalizedIds.push(Number(row.id));
  }
  return finalizedIds;
}

export function getActiveAttempt(db = getDb()) {
  finalizeExpiredAttempts(db);
  const row = db
    .prepare(`
      SELECT a.*, p.code AS package_code, p.title AS package_title, p.is_sandbox, b.name AS bank_name
      FROM attempts a
      JOIN packages p ON p.id = a.package_id
      JOIN banks b ON b.id = p.bank_id
      WHERE a.status = 'in_progress'
      ORDER BY a.started_at DESC
      LIMIT 1
    `)
    .get();
  if (!row) return null;

  const stats = db
    .prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN selected_key IS NOT NULL THEN 1 ELSE 0 END) AS answered
      FROM attempt_answers
      WHERE attempt_id = ?
    `)
    .get(Number(row.id));

  const formatted = formatAttemptRow(row);
  return {
    ...formatted,
    answered_count: Number(stats.answered || 0),
    unanswered_count: Number(stats.total || 0) - Number(stats.answered || 0),
    server_now: Date.now(),
  };
}

/** Nomor soal yang jawaban terakhirnya belum optimal (salah, atau TKP di bawah 5). */
function getWrongQuestionNos(packageId, db) {
  const rows = db
    .prepare(`
      SELECT aa.question_no, aa.score_earned
      FROM attempt_answers aa
      JOIN attempts a ON a.id = aa.attempt_id
      JOIN questions q ON q.id = aa.question_id
      WHERE q.package_id = ?
        AND a.status IN ('completed', 'timeout')
        AND aa.selected_key IS NOT NULL
      ORDER BY a.finished_at ASC, a.id ASC
    `)
    .all(Number(packageId));
  const latest = new Map(rows.map((r) => [Number(r.question_no), Number(r.score_earned)]));
  return new Set([...latest].filter(([, score]) => score < 5).map(([no]) => no));
}

export function getPracticeOptions(db = getDb()) {
  finalizeExpiredAttempts(db);
  const packages = listBanksWithPackages(db)
    .flatMap((b) => b.packages)
    .filter((p) => p.question_count > 0)
    .map((p) => ({
      id: p.id,
      title: p.title,
      is_sandbox: p.is_sandbox,
      counts: p.counts,
      wrong_count: getWrongQuestionNos(p.id, db).size,
      subtopics: summarizeSubtopics(
        db.prepare('SELECT question_no, subtest, subtopic FROM questions WHERE package_id = ?').all(p.id)
      ),
    }));
  return { packages, settings: getSettings(db) };
}

export function createAttempt(
  {
    packageId,
    mode = 'full',
    track,
    strictBkn,
    extendedTime = false,
    durationSeconds,
    shuffle = false,
    practice = null,
  },
  db = getDb()
) {
  const existingActive = getActiveAttempt(db);
  if (existingActive) {
    throw new AppError(
      `Masih ada sesi ujian aktif (${existingActive.package_title}). Lanjutkan atau batalkan sesi aktif terlebih dahulu.`,
      409,
      'ACTIVE_ATTEMPT_EXISTS',
      { active_attempt: existingActive }
    );
  }

  const pkg = db
    .prepare(`
      SELECT p.id, p.title, p.code, p.is_sandbox, b.name AS bank_name
      FROM packages p
      JOIN banks b ON b.id = p.bank_id
      WHERE p.id = ?
    `)
    .get(Number(packageId));
  if (!pkg) {
    throw new AppError('Paket soal tidak ditemukan.', 404);
  }

  const range = getModeQuestionRange(practice ? 'full' : mode);
  const settings = getSettings(db);
  const chosenTrack = track && SKD_RULES.tracks[track] ? track : settings.default_track;
  const chosenStrict = practice ? false : strictBkn !== undefined ? Boolean(strictBkn) : settings.strict_bkn;

  const resolvedDuration = practice
    ? PRACTICE_DURATION_SECONDS
    : durationSeconds !== undefined && Number.isFinite(Number(durationSeconds))
      ? Math.max(1, Math.round(Number(durationSeconds)))
      : resolveDurationSeconds({ mode, track: chosenTrack, extendedTime: Boolean(extendedTime) });

  const available = db
    .prepare(`
      SELECT id, question_no, subtest, subtopic
      FROM questions
      WHERE package_id = ? AND question_no BETWEEN ? AND ?
      ORDER BY question_no ASC
    `)
    .all(Number(pkg.id), range.startNo, range.endNo);

  if (available.length === 0) {
    throw new AppError(
      `Paket "${pkg.title}" masih kosong (0 soal). Silakan isi/import paket soal terlebih dahulu sebelum memulai ujian.`,
      400,
      'PACKAGE_EMPTY'
    );
  }

  if (!practice && available.length !== range.count) {
    throw new AppError(
      `Paket "${pkg.title}" belum lengkap untuk mode ${range.label} (${available.length}/${range.count} soal).`,
      400,
      'PACKAGE_INCOMPLETE'
    );
  }

  const picked = practice
    ? selectPracticeQuestions(available, practice, getWrongQuestionNos(pkg.id, db))
    : { questions: available, label: null };
  if (!picked) {
    throw new AppError('Fokus latihan tidak dikenal.', 400);
  }
  if (picked.questions.length === 0) {
    throw new AppError('Tidak ada soal yang cocok dengan fokus latihan ini.', 400, 'PRACTICE_EMPTY');
  }
  const questions = orderQuestions(picked.questions, Boolean(shuffle));

  const startedAt = Date.now();
  const deadlineAt = startedAt + resolvedDuration * 1000;
  const firstQuestionNo = Number(questions[0].question_no);

  const attemptId = runInTransaction(db, () => {
    const insertAttempt = db
      .prepare(`
        INSERT INTO attempts (
          package_id, participant_name, participant_number, mode, track, strict_bkn,
          status, question_count, duration_seconds, current_question_no,
          started_at, deadline_at, is_practice, focus_label
        ) VALUES (?, ?, ?, ?, ?, ?, 'in_progress', ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        Number(pkg.id),
        settings.participant_name,
        settings.participant_number,
        practice ? 'full' : mode,
        chosenTrack,
        chosenStrict ? 1 : 0,
        questions.length,
        resolvedDuration,
        firstQuestionNo,
        startedAt,
        deadlineAt,
        practice ? 1 : 0,
        picked.label
      );

    const id = Number(insertAttempt.lastInsertRowid);
    const insertAns = db.prepare(`
      INSERT INTO attempt_answers (attempt_id, question_id, question_no, position)
      VALUES (?, ?, ?, ?)
    `);

    questions.forEach((q, idx) => {
      insertAns.run(id, Number(q.id), Number(q.question_no), idx + 1);
    });

    return id;
  });

  return getAttemptPayload(attemptId, db);
}

/**
 * Mengambil payload sesi ujian untuk UI CAT.
 * KETAT: Ketika status === 'in_progress', kunci jawaban (correct_key),
 * skor opsi (score), pembahasan (explanation), dan label subtopik (subtopic)
 * TIDAK BOLEH dikirim ke klien.
 */
export function getAttemptPayload(attemptId, db = getDb()) {
  const id = Number(attemptId);
  const existing = db.prepare('SELECT id, status, deadline_at FROM attempts WHERE id = ?').get(id);
  if (!existing) {
    throw new AppError('Sesi ujian tidak ditemukan.', 404);
  }

  if (existing.status === 'in_progress' && Date.now() >= Number(existing.deadline_at)) {
    finishAttempt(id, { reason: 'timeout' }, db);
  }

  const row = db
    .prepare(`
      SELECT a.*, p.code AS package_code, p.title AS package_title, p.is_sandbox, b.name AS bank_name
      FROM attempts a
      JOIN packages p ON p.id = a.package_id
      JOIN banks b ON b.id = p.bank_id
      WHERE a.id = ?
    `)
    .get(id);

  const attempt = formatAttemptRow(row);
  const rows = db
    .prepare(`
      SELECT
        aa.question_no,
        aa.selected_key,
        aa.time_spent_sec,
        aa.saved_at,
        aa.flagged,
        q.subtest,
        q.stem,
        q.media_svg,
        q.options_json
      FROM attempt_answers aa
      JOIN questions q ON q.id = aa.question_id
      WHERE aa.attempt_id = ?
      ORDER BY COALESCE(aa.position, aa.question_no) ASC
    `)
    .all(id);

  const displayNos = displayNumbers(rows.map((r) => r.question_no), attempt.is_practice);

  const questions = rows.map((r, idx) => {
    const rawOptions = JSON.parse(r.options_json);
    const sanitizedOptions = rawOptions.map((o) => ({
      key: o.key,
      text: o.text,
      svg: o.svg || null,
    }));

    return {
      question_no: Number(r.question_no),
      display_no: displayNos[idx],
      subtest: r.subtest,
      stem: r.stem,
      media_svg: r.media_svg || null,
      options: sanitizedOptions,
      selected_key: r.selected_key || null,
      saved: r.selected_key !== null,
      saved_at: r.saved_at !== null ? Number(r.saved_at) : null,
      time_spent_sec: Number(r.time_spent_sec || 0),
      flagged: Boolean(r.flagged),
    };
  });

  const answeredCount = questions.filter((q) => q.saved).length;

  return {
    attempt: {
      ...attempt,
      answered_count: answeredCount,
      unanswered_count: questions.length - answeredCount,
      server_now: Date.now(),
    },
    questions,
    track_info: SKD_RULES.tracks[attempt.track] || SKD_RULES.tracks.umum,
  };
}

function clampDeltaSec(deltaSec, attempt) {
  const durationSeconds = attempt.is_practice ? 0 : Number(attempt.duration_seconds);
  const parsed = Number(deltaSec);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.min(Math.round(parsed), Math.max(durationSeconds, 7800));
}

function requireActiveAttemptForMutation(attemptId, db) {
  const id = Number(attemptId);
  const row = db.prepare('SELECT * FROM attempts WHERE id = ?').get(id);
  if (!row) {
    throw new AppError('Sesi ujian tidak ditemukan.', 404);
  }
  if (row.status === 'in_progress' && Date.now() >= Number(row.deadline_at)) {
    const finished = finishAttempt(id, { reason: 'timeout' }, db);
    throw new AppError(
      'Waktu ujian telah habis dan sesi otomatis diselesaikan.',
      409,
      'ATTEMPT_CLOSED',
      { reason: 'timeout', attempt: finished.attempt }
    );
  }
  if (row.status !== 'in_progress') {
    throw new AppError(
      `Sesi ujian sudah berakhir (${row.status}).`,
      409,
      'ATTEMPT_CLOSED',
      { reason: row.status }
    );
  }
  return row;
}

export function saveAttemptAnswer(
  attemptId,
  { questionNo, selectedKey, nextQuestionNo, deltaSec = 0 },
  db = getDb()
) {
  const attempt = requireActiveAttemptForMutation(attemptId, db);
  const id = Number(attempt.id);
  const qNo = Number(questionNo);
  const cleanKey = String(selectedKey || '').trim().toUpperCase();

  if (!['A', 'B', 'C', 'D', 'E'].includes(cleanKey)) {
    throw new AppError('Pilihan jawaban harus berupa A, B, C, D, atau E.', 400);
  }

  const targetRow = db
    .prepare('SELECT id FROM attempt_answers WHERE attempt_id = ? AND question_no = ?')
    .get(id, qNo);
  if (!targetRow) {
    throw new AppError(`Nomor soal ${qNo} tidak ditemukan dalam sesi ini.`, 404);
  }

  let nextNo = nextQuestionNo !== undefined ? Number(nextQuestionNo) : qNo;
  if (nextNo !== qNo) {
    const nextExists = db
      .prepare('SELECT 1 FROM attempt_answers WHERE attempt_id = ? AND question_no = ?')
      .get(id, nextNo);
    if (!nextExists) nextNo = qNo;
  }

  const addSec = clampDeltaSec(deltaSec, attempt);
  const now = Date.now();

  runInTransaction(db, () => {
    db.prepare(`
      UPDATE attempt_answers
      SET selected_key = ?, saved_at = ?, time_spent_sec = time_spent_sec + ?
      WHERE attempt_id = ? AND question_no = ?
    `).run(cleanKey, now, addSec, id, qNo);

    db.prepare('UPDATE attempts SET current_question_no = ? WHERE id = ?').run(nextNo, id);
  });

  const stats = db
    .prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN selected_key IS NOT NULL THEN 1 ELSE 0 END) AS answered
      FROM attempt_answers
      WHERE attempt_id = ?
    `)
    .get(id);

  return {
    attempt_id: id,
    question_no: qNo,
    selected_key: cleanKey,
    saved_at: now,
    current_question_no: nextNo,
    answered_count: Number(stats.answered || 0),
    unanswered_count: Number(stats.total || 0) - Number(stats.answered || 0),
    server_now: now,
  };
}

export function navigateAttempt(
  attemptId,
  { fromQuestionNo, toQuestionNo, deltaSec = 0 },
  db = getDb()
) {
  const attempt = requireActiveAttemptForMutation(attemptId, db);
  const id = Number(attempt.id);
  const toNo = Number(toQuestionNo);

  const toExists = db
    .prepare('SELECT 1 FROM attempt_answers WHERE attempt_id = ? AND question_no = ?')
    .get(id, toNo);
  if (!toExists) {
    throw new AppError(`Nomor soal tujuan ${toNo} tidak ada pada sesi ini.`, 404);
  }

  const addSec = clampDeltaSec(deltaSec, attempt);

  runInTransaction(db, () => {
    if (fromQuestionNo !== undefined && addSec > 0) {
      db.prepare(`
        UPDATE attempt_answers
        SET time_spent_sec = time_spent_sec + ?
        WHERE attempt_id = ? AND question_no = ?
      `).run(addSec, id, Number(fromQuestionNo));
    }
    db.prepare('UPDATE attempts SET current_question_no = ? WHERE id = ?').run(toNo, id);
  });

  return {
    attempt_id: id,
    current_question_no: toNo,
    server_now: Date.now(),
  };
}

/** Tanda ragu-ragu hanya ada di mode latihan karena CAT BKN asli tidak memilikinya. */
export function flagAttemptQuestion(attemptId, { questionNo, flagged }, db = getDb()) {
  const attempt = requireActiveAttemptForMutation(attemptId, db);
  if (!attempt.is_practice) {
    throw new AppError('Tanda ragu-ragu hanya tersedia di mode latihan.', 400);
  }
  const res = db
    .prepare('UPDATE attempt_answers SET flagged = ? WHERE attempt_id = ? AND question_no = ?')
    .run(flagged ? 1 : 0, Number(attempt.id), Number(questionNo));
  if (Number(res.changes) === 0) {
    throw new AppError(`Nomor soal ${questionNo} tidak ditemukan dalam sesi ini.`, 404);
  }
  return { question_no: Number(questionNo), flagged: Boolean(flagged), server_now: Date.now() };
}

export function finishAttempt(
  attemptId,
  { reason = 'completed', activeQuestionNo, deltaSec = 0 } = {},
  db = getDb()
) {
  const id = Number(attemptId);
  const row = db.prepare('SELECT * FROM attempts WHERE id = ?').get(id);
  if (!row) {
    throw new AppError('Sesi ujian tidak ditemukan.', 404);
  }

  // Idempotent jika sudah selesai sebelumnya
  if (row.status !== 'in_progress') {
    return getAttemptResult(id, db);
  }

  const validReason = ['completed', 'timeout', 'abandoned'].includes(reason) ? reason : 'completed';
  const now = Date.now();
  const effectiveStatus =
    validReason !== 'abandoned' && now >= Number(row.deadline_at) ? 'timeout' : validReason;
  const finishedAt = effectiveStatus === 'timeout' ? Math.min(now, Number(row.deadline_at)) : now;
  const addSec = clampDeltaSec(deltaSec, row);

  runInTransaction(db, () => {
    if (activeQuestionNo !== undefined && addSec > 0) {
      db.prepare(`
        UPDATE attempt_answers
        SET time_spent_sec = time_spent_sec + ?
        WHERE attempt_id = ? AND question_no = ?
      `).run(addSec, id, Number(activeQuestionNo));
    }

    const answerRows = db
      .prepare(`
        SELECT aa.id AS aa_id, aa.selected_key, q.subtest, q.correct_key, q.options_json
        FROM attempt_answers aa
        JOIN questions q ON q.id = aa.question_id
        WHERE aa.attempt_id = ?
      `)
      .all(id);

    let scoreTwk = 0;
    let scoreTiu = 0;
    let scoreTkp = 0;

    const updateAnswer = db.prepare(
      'UPDATE attempt_answers SET score_earned = ?, is_correct = ? WHERE id = ?'
    );

    for (const ans of answerRows) {
      let earned = 0;
      let isCorrect = 0;

      if (ans.selected_key) {
        const opts = JSON.parse(ans.options_json);
        const picked = opts.find((o) => o.key === ans.selected_key);
        earned = picked ? Number(picked.score || 0) : 0;
        isCorrect = ans.selected_key === ans.correct_key ? 1 : 0;
      }

      if (ans.subtest === 'TWK') scoreTwk += earned;
      else if (ans.subtest === 'TIU') scoreTiu += earned;
      else if (ans.subtest === 'TKP') scoreTkp += earned;

      updateAnswer.run(earned, isCorrect, Number(ans.aa_id));
    }

    const evalRes = evaluateAttempt({
      mode: row.is_practice ? 'practice' : row.mode,
      track: row.track,
      scoreTwk,
      scoreTiu,
      scoreTkp,
    });

    const boolToSql = (v) => (v === null || v === undefined ? null : v ? 1 : 0);

    db.prepare(`
      UPDATE attempts
      SET
        status = ?,
        finished_at = ?,
        score_twk = ?,
        score_tiu = ?,
        score_tkp = ?,
        score_total = ?,
        passed_twk = ?,
        passed_tiu = ?,
        passed_tkp = ?,
        passed_overall = ?
      WHERE id = ?
    `).run(
      effectiveStatus,
      finishedAt,
      scoreTwk,
      scoreTiu,
      scoreTkp,
      evalRes.score_total,
      boolToSql(evalRes.passed_twk),
      boolToSql(evalRes.passed_tiu),
      boolToSql(evalRes.passed_tkp),
      boolToSql(evalRes.passed_overall),
      id
    );
  });

  return getAttemptResult(id, db);
}

export function getAttemptResult(attemptId, db = getDb()) {
  const id = Number(attemptId);
  const existing = db.prepare('SELECT id, status, deadline_at FROM attempts WHERE id = ?').get(id);
  if (!existing) {
    throw new AppError('Hasil sesi tidak ditemukan.', 404);
  }

  if (existing.status === 'in_progress' && Date.now() >= Number(existing.deadline_at)) {
    return finishAttempt(id, { reason: 'timeout' }, db);
  }
  if (existing.status === 'in_progress') {
    throw new AppError('Sesi ujian ini masih berlangsung dan belum diselesaikan.', 400);
  }

  const row = db
    .prepare(`
      SELECT a.*, p.code AS package_code, p.title AS package_title, p.is_sandbox, b.name AS bank_name
      FROM attempts a
      JOIN packages p ON p.id = a.package_id
      JOIN banks b ON b.id = p.bank_id
      WHERE a.id = ?
    `)
    .get(id);
  const attempt = formatAttemptRow(row);

  const items = db
    .prepare(`
      SELECT
        aa.question_no,
        aa.selected_key,
        aa.score_earned,
        aa.is_correct,
        aa.time_spent_sec,
        aa.flagged,
        q.subtest,
        q.subtopic,
        q.stem,
        q.media_svg,
        q.options_json,
        q.correct_key,
        q.explanation,
        q.difficulty
      FROM attempt_answers aa
      JOIN questions q ON q.id = aa.question_id
      WHERE aa.attempt_id = ?
      ORDER BY COALESCE(aa.position, aa.question_no) ASC
    `)
    .all(id);

  const evalDetails = evaluateAttempt({
    mode: attempt.mode,
    track: attempt.track,
    scoreTwk: attempt.score_twk,
    scoreTiu: attempt.score_tiu,
    scoreTkp: attempt.score_tkp,
  });

  const subtestSummary = {
    TWK: { count: 0, answered: 0, correct: 0, wrong: 0, blank: 0, score: 0, maxScore: 150, timeSec: 0 },
    TIU: { count: 0, answered: 0, correct: 0, wrong: 0, blank: 0, score: 0, maxScore: 175, timeSec: 0 },
    TKP: {
      count: 0,
      answered: 0,
      score5: 0,
      score4: 0,
      score1to3: 0,
      blank: 0,
      score: 0,
      maxScore: 225,
      timeSec: 0,
    },
  };

  const subtopicMap = new Map();

  const displayNos = displayNumbers(items.map((i) => i.question_no), attempt.is_practice);

  const detailedQuestions = items.map((item, idx) => {
    const options = JSON.parse(item.options_json);
    const sub = item.subtest;
    const scoreEarned = Number(item.score_earned || 0);
    const timeSec = Number(item.time_spent_sec || 0);
    const isAnswered = item.selected_key !== null;
    const isCorrect = Boolean(item.is_correct);

    const summary = subtestSummary[sub];
    summary.count += 1;
    summary.score += scoreEarned;
    summary.timeSec += timeSec;
    if (isAnswered) summary.answered += 1;
    else summary.blank += 1;

    if (sub === 'TWK' || sub === 'TIU') {
      if (isAnswered) {
        if (isCorrect) summary.correct += 1;
        else summary.wrong += 1;
      }
    } else {
      if (isAnswered) {
        if (scoreEarned === 5) summary.score5 += 1;
        else if (scoreEarned === 4) summary.score4 += 1;
        else summary.score1to3 += 1;
      }
    }

    const stKey = `${sub}::${item.subtopic}`;
    if (!subtopicMap.has(stKey)) {
      subtopicMap.set(stKey, {
        subtest: sub,
        subtopic: item.subtopic,
        total: 0,
        answered: 0,
        optimal_count: 0,
        earned_score: 0,
        max_score: 0,
        total_time_sec: 0,
      });
    }
    const st = subtopicMap.get(stKey);
    st.total += 1;
    if (isAnswered) st.answered += 1;
    if (sub === 'TKP' ? scoreEarned === 5 : isCorrect) st.optimal_count += 1;
    st.earned_score += scoreEarned;
    st.max_score += 5;
    st.total_time_sec += timeSec;

    return {
      question_no: Number(item.question_no),
      display_no: displayNos[idx],
      flagged: Boolean(item.flagged),
      subtest: sub,
      subtopic: item.subtopic,
      difficulty: item.difficulty,
      stem: item.stem,
      media_svg: item.media_svg || null,
      options,
      selected_key: item.selected_key || null,
      correct_key: item.correct_key,
      score_earned: scoreEarned,
      is_correct: isCorrect,
      time_spent_sec: timeSec,
      explanation: item.explanation,
    };
  });

  if (attempt.is_practice) {
    for (const s of Object.values(subtestSummary)) s.maxScore = s.count * 5;
  }

  const subtopicBreakdown = Array.from(subtopicMap.values())
    .map((s) => ({
      ...s,
      accuracy_pct: s.max_score > 0 ? Math.round((s.earned_score / s.max_score) * 100) : 0,
      avg_time_sec: s.total > 0 ? Math.round((s.total_time_sec / s.total) * 10) / 10 : 0,
    }))
    .sort((a, b) => a.accuracy_pct - b.accuracy_pct || b.total_time_sec - a.total_time_sec);

  // Latihan bisa ditinggal lalu dilanjutkan, jadi yang dihitung hanya waktu mengerjakan
  const usedSeconds = attempt.is_practice
    ? detailedQuestions.reduce((sum, q) => sum + q.time_spent_sec, 0)
    : attempt.finished_at && attempt.started_at
      ? Math.min(
          attempt.duration_seconds,
          Math.max(0, Math.round((attempt.finished_at - attempt.started_at) / 1000))
        )
      : 0;

  return {
    attempt: {
      ...attempt,
      used_seconds: usedSeconds,
      thresholds: evalDetails.thresholds,
      passed_total: evalDetails.passed_total,
    },
    subtest_summary: subtestSummary,
    subtopic_breakdown: subtopicBreakdown,
    questions: detailedQuestions,
  };
}

export function getHistoryAndAnalytics(db = getDb()) {
  finalizeExpiredAttempts(db);

  const attemptsRaw = db
    .prepare(`
      SELECT a.*, p.code AS package_code, p.title AS package_title, p.is_sandbox, b.name AS bank_name,
        (SELECT SUM(aa.time_spent_sec) FROM attempt_answers aa WHERE aa.attempt_id = a.id) AS answer_seconds
      FROM attempts a
      JOIN packages p ON p.id = a.package_id
      JOIN banks b ON b.id = p.bank_id
      WHERE a.status IN ('completed', 'timeout')
      ORDER BY a.started_at DESC
    `)
    .all();

  const attempts = attemptsRaw.map((r) => {
    const f = formatAttemptRow(r);
    const usedSeconds = f.is_practice
      ? Number(r.answer_seconds || 0)
      : f.finished_at && f.started_at
        ? Math.min(f.duration_seconds, Math.max(0, Math.round((f.finished_at - f.started_at) / 1000)))
        : 0;
    return {
      ...f,
      used_seconds: usedSeconds,
    };
  });

  const fullAttempts = attempts.filter((a) => a.mode === 'full');
  const fullOrdered = fullAttempts.slice().reverse();

  const trend = fullOrdered.map((a, idx) => ({
    index: idx + 1,
    attempt_id: a.id,
    package_title: a.package_title,
    started_at: a.started_at,
    score_twk: a.score_twk,
    score_tiu: a.score_tiu,
    score_tkp: a.score_tkp,
    score_total: a.score_total,
    passed_overall: a.passed_overall,
  }));

  const aggSubtopicRows = db
    .prepare(`
      SELECT
        q.subtest,
        q.subtopic,
        COUNT(*) AS total_items,
        SUM(CASE WHEN q.subtest = 'TKP' THEN (CASE WHEN aa.score_earned = 5 THEN 1 ELSE 0 END) ELSE aa.is_correct END) AS optimal_items,
        SUM(aa.score_earned) AS earned_score,
        COUNT(*) * 5 AS max_score,
        SUM(aa.time_spent_sec) AS total_time_sec
      FROM attempt_answers aa
      JOIN attempts a ON a.id = aa.attempt_id
      JOIN questions q ON q.id = aa.question_id
      WHERE a.status IN ('completed', 'timeout')
      GROUP BY q.subtest, q.subtopic
    `)
    .all();

  const subtopicWeaknesses = aggSubtopicRows
    .map((r) => {
      const total = Number(r.total_items || 0);
      const earned = Number(r.earned_score || 0);
      const max = Number(r.max_score || 0);
      return {
        subtest: r.subtest,
        subtopic: r.subtopic,
        total_items: total,
        optimal_items: Number(r.optimal_items || 0),
        accuracy_pct: max > 0 ? Math.round((earned / max) * 100) : 0,
        avg_time_sec: total > 0 ? Math.round((Number(r.total_time_sec || 0) / total) * 10) / 10 : 0,
      };
    })
    .sort((a, b) => a.accuracy_pct - b.accuracy_pct || b.total_items - a.total_items);

  const highestFullScore =
    fullAttempts.length > 0 ? Math.max(...fullAttempts.map((a) => a.score_total)) : null;
  const avgFullScore =
    fullAttempts.length > 0
      ? Math.round(fullAttempts.reduce((sum, a) => sum + a.score_total, 0) / fullAttempts.length)
      : null;
  const fullPassCount = fullAttempts.filter((a) => a.passed_overall === true).length;

  return {
    summary: {
      total_sessions: attempts.length,
      total_full_sessions: fullAttempts.length,
      highest_score: highestFullScore,
      average_score: avgFullScore,
      pass_count: fullPassCount,
      pass_rate_pct:
        fullAttempts.length > 0 ? Math.round((fullPassCount / fullAttempts.length) * 100) : null,
    },
    trend,
    subtopic_weaknesses: subtopicWeaknesses,
    attempts,
  };
}

export function deleteAttempt(attemptId, db = getDb()) {
  const id = Number(attemptId);
  const existing = db.prepare('SELECT id FROM attempts WHERE id = ?').get(id);
  if (!existing) {
    throw new AppError('Sesi riwayat tidak ditemukan.', 404);
  }
  db.prepare('DELETE FROM attempts WHERE id = ?').run(id);
  return { deleted_id: id };
}
