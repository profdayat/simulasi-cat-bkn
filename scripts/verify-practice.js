/**
 * Menguji acak soal, mode latihan, tanda ragu-ragu, dan latihan dari kesalahan
 * dengan skenario yang sama pada SQLite dan mesin browser (dist/).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import * as sqlite from '../src/db.js';
import { orderQuestions } from '../src/rules.js';
import { buildPages } from './build-pages.js';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cat-tryout-practice-'));

function sqliteApi() {
  return {
    getBootstrap: async () => ({ banks: sqlite.listBanksWithPackages() }),
    startAttempt: async (p) =>
      sqlite.createAttempt({ packageId: p.package_id, mode: p.mode, shuffle: p.shuffle, practice: p.practice }),
    getAttempt: async (id) => sqlite.getAttemptPayload(id),
    saveAnswer: async (id, p) =>
      sqlite.saveAttemptAnswer(id, { questionNo: p.question_no, selectedKey: p.selected_key, deltaSec: p.delta_sec }),
    flagQuestion: async (id, p) =>
      sqlite.flagAttemptQuestion(id, { questionNo: p.question_no, flagged: p.flagged }),
    finishAttempt: async (id) => sqlite.finishAttempt(id),
    getPracticeOptions: async () => sqlite.getPracticeOptions(),
    getHistory: async () => sqlite.getHistoryAndAnalytics(),
  };
}

async function scenario(name, api) {
  const findSandbox = async () =>
    (await api.getBootstrap()).banks[0].packages.find((p) => p.code === 'sandbox-cangkang');
  const sb = await findSandbox();

  // Ujian penuh teracak: tetap per subtes, nomor tampilan urut, semua soal ada
  const exam = await api.startAttempt({ package_id: sb.id, mode: 'full', shuffle: true });
  const nos = exam.questions.map((q) => q.question_no);
  assert.notDeepEqual(nos, [...nos].sort((a, b) => a - b), 'urutan harus teracak');
  assert.deepEqual(exam.questions.map((q) => q.display_no), Array.from({ length: 110 }, (_, i) => i + 1));
  assert.equal(new Set(nos).size, 110);
  exam.questions.forEach((q, i) => assert.equal(q.subtest, i < 30 ? 'TWK' : i < 65 ? 'TIU' : 'TKP'));
  assert.equal(exam.attempt.current_question_no, nos[0]);
  const again = await api.getAttempt(exam.attempt.id);
  assert.deepEqual(again.questions.map((q) => q.question_no), nos, 'urutan harus tetap saat sesi dibuka lagi');
  await assert.rejects(() => api.flagQuestion(exam.attempt.id, { question_no: 1, flagged: true }));

  // Pada sandbox kunci No. 1 dan 2 adalah A: satu benar, satu salah
  await api.saveAnswer(exam.attempt.id, { question_no: 1, selected_key: 'A' });
  await api.saveAnswer(exam.attempt.id, { question_no: 2, selected_key: 'E' });
  const examResult = await api.finishAttempt(exam.attempt.id);
  const q2 = examResult.questions.find((q) => q.question_no === 2);
  const wrongKey = q2.is_correct ? 'A' : 'E';
  assert.notEqual(wrongKey, q2.correct_key);
  const examBest = (await findSandbox()).best_score;

  const wrongCount = async () =>
    (await api.getPracticeOptions()).packages.find((p) => p.id === sb.id).wrong_count;
  const wrongBefore = await wrongCount();
  assert.ok(wrongBefore >= 1);

  // Latihan soal salah: tanpa timer, bisa ragu-ragu, tanpa bocoran kunci
  const drill = await api.startAttempt({ package_id: sb.id, practice: { focus: 'wrong' } });
  assert.equal(drill.attempt.mode, 'practice');
  assert.equal(drill.attempt.strict_bkn, false);
  assert.equal(drill.questions.length, wrongBefore);
  assert.equal(drill.questions[0].display_no, 1);
  assert.equal(drill.questions[0].correct_key, undefined);
  assert.equal(drill.questions[0].subtopic, undefined);
  assert.ok(drill.attempt.deadline_at - Date.now() > 365 * 86400 * 1000);

  const target = drill.questions[0];
  await api.flagQuestion(drill.attempt.id, { question_no: target.question_no, flagged: true });
  assert.equal((await api.getAttempt(drill.attempt.id)).questions[0].flagged, true);
  const key = examResult.questions.find((q) => q.question_no === target.question_no).correct_key;
  await api.saveAnswer(drill.attempt.id, { question_no: target.question_no, selected_key: key, delta_sec: 7 });
  const drillResult = await api.finishAttempt(drill.attempt.id);
  assert.equal(drillResult.attempt.passed_overall, null);
  assert.equal(drillResult.attempt.used_seconds, 7);
  assert.equal(drillResult.questions[0].flagged, true);
  assert.equal(drillResult.subtest_summary[target.subtest].maxScore, wrongBefore * 5);
  assert.equal(await wrongCount(), wrongBefore - 1, 'soal yang sudah benar keluar dari daftar salah');

  // Latihan tidak boleh memengaruhi statistik ujian penuh
  const history = await api.getHistory();
  assert.equal(history.summary.total_sessions, 2);
  assert.equal(history.summary.total_full_sessions, 1);
  assert.equal(history.trend.length, 1);
  assert.equal((await findSandbox()).best_score, examBest);
  assert.equal((await findSandbox()).attempt_count, 1);

  // Fokus subtopik dan fokus tidak valid
  const topic = (await api.getPracticeOptions()).packages.find((p) => p.id === sb.id).subtopics[0];
  const byTopic = await api.startAttempt({ package_id: sb.id, practice: { focus: 'subtopic', ...topic } });
  assert.equal(byTopic.questions.length, topic.count);
  await api.finishAttempt(byTopic.attempt.id);
  await assert.rejects(() => api.startAttempt({ package_id: sb.id, practice: { focus: 'ngawur' } }));
  await assert.rejects(() =>
    api.startAttempt({ package_id: sb.id, practice: { focus: 'subtopic', subtest: 'TWK', subtopic: 'x' } })
  );
  console.log(`  ${name}: lulus`);
}

/** Database versi lama harus naik versi tanpa kehilangan riwayat. */
function verifyMigration() {
  const file = path.join(tempDir, 'lama.db');
  process.env.CAT_DB_PATH = file;
  const sandboxId = sqlite.getPackageByCode({ packageCode: 'sandbox-cangkang' }).id;
  const old = sqlite.createAttempt({ packageId: sandboxId, mode: 'twk' });
  sqlite.finishAttempt(old.attempt.id);
  sqlite.closeDb();

  const raw = new DatabaseSync(file);
  raw.exec(`
    ALTER TABLE attempts DROP COLUMN is_practice;
    ALTER TABLE attempts DROP COLUMN focus_label;
    ALTER TABLE attempt_answers DROP COLUMN position;
    ALTER TABLE attempt_answers DROP COLUMN flagged;
    DELETE FROM settings WHERE key = 'shuffle_questions';
  `);
  raw.close();

  const result = sqlite.getAttemptResult(old.attempt.id);
  assert.deepEqual(result.questions.map((q) => q.question_no), Array.from({ length: 30 }, (_, i) => i + 1));
  assert.equal(result.attempt.is_practice, false);
  sqlite.closeDb();
}

try {
  const sample = [3, 1, 2].map((question_no) => ({ question_no, subtest: 'TWK' }));
  assert.deepEqual(orderQuestions(sample).map((q) => q.question_no), [1, 2, 3]);

  console.log('[1/3] Migrasi database lama...');
  verifyMigration();

  console.log('[2/3] Acak soal & latihan (SQLite)...');
  process.env.CAT_DB_PATH = path.join(tempDir, 'baru.db');
  await scenario('SQLite', sqliteApi());

  console.log('[3/3] Acak soal & latihan (browser)...');
  const outDir = path.join(tempDir, 'dist');
  await buildPages({ outDir });
  fs.writeFileSync(path.join(outDir, 'package.json'), '{"type":"module"}');
  const { createBrowserApi, createMemoryStore } = await import(
    pathToFileURL(path.join(outDir, 'js/browser-db.js')).href
  );
  const fetchJson = async (url) => JSON.parse(fs.readFileSync(path.join(outDir, url), 'utf8'));
  await scenario('Browser', createBrowserApi({ storage: createMemoryStore(), fetchJson }));

  console.log('SEMUA VERIFIKASI MODE LATIHAN LULUS (3/3).');
} finally {
  sqlite.closeDb();
  fs.rmSync(tempDir, { recursive: true, force: true });
}
