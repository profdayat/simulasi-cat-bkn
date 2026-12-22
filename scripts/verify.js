import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cat-tryout-test-'));
const tempDbPath = path.join(tempDir, 'test.db');
process.env.CAT_DB_PATH = tempDbPath;

const { closeDb } = await import('../src/db.js');
const { evaluateAttempt, validatePackagePayload } = await import('../src/rules.js');
const { buildSandboxQuestions } = await import('../src/sandbox.js');
const { createServer } = await import('../src/server.js');

async function jsonFetch(baseUrl, pathname, options = {}) {
  const res = await fetch(`${baseUrl}${pathname}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  return { status: res.status, data };
}

async function main() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    console.log('[1/8] Menguji bootstrap, paket kosong (Paket 1-3), dan Sandbox...');
    const boot = await jsonFetch(baseUrl, '/api/bootstrap');
    assert.equal(boot.status, 200);
    assert.equal(boot.data.banks.length, 1);
    const pkgs = boot.data.banks[0].packages;

    const p1 = pkgs.find((p) => p.code === 'paket-1');
    const p2 = pkgs.find((p) => p.code === 'paket-2');
    const p3 = pkgs.find((p) => p.code === 'paket-3');
    const sb = pkgs.find((p) => p.code === 'sandbox-cangkang');

    assert.ok(p1 && p2 && p3 && sb);
    assert.equal(p1.question_count, 0);
    assert.equal(p2.question_count, 0);
    assert.equal(p3.question_count, 0);
    assert.equal(p1.ready_full, false);
    assert.equal(sb.is_sandbox, true);
    assert.equal(sb.question_count, 110);
    assert.equal(sb.counts.TWK, 30);
    assert.equal(sb.counts.TIU, 35);
    assert.equal(sb.counts.TKP, 45);
    assert.equal(sb.ready_full, true);

    console.log('[2/8] Menguji penolakan saat memulai paket kosong...');
    const emptyStart = await jsonFetch(baseUrl, '/api/attempts', {
      method: 'POST',
      body: JSON.stringify({ package_id: p1.id, mode: 'full' }),
    });
    assert.equal(emptyStart.status, 400);
    assert.equal(emptyStart.data.code, 'PACKAGE_EMPTY');

    console.log('[3/8] Menguji update pengaturan peserta lokal...');
    const upd = await jsonFetch(baseUrl, '/api/settings', {
      method: 'PATCH',
      body: JSON.stringify({
        participant_name: 'Dayat Uji',
        participant_number: '26-9999-0001',
        default_track: 'umum',
        strict_bkn: true,
        font_scale: 1.1,
      }),
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.settings.participant_name, 'Dayat Uji');
    assert.equal(upd.data.settings.font_scale, 1.1);

    console.log('[4/8] Menguji sesi ujian aktif, kerahasiaan kunci, dan Strict Mode CAT...');
    const started = await jsonFetch(baseUrl, '/api/attempts', {
      method: 'POST',
      body: JSON.stringify({ package_id: sb.id, mode: 'full', track: 'umum', strict_bkn: true }),
    });
    assert.equal(started.status, 201);
    const attemptId = started.data.attempt.id;
    assert.equal(started.data.attempt.status, 'in_progress');
    assert.equal(started.data.questions.length, 110);

    // Pastikan tidak ada bocoran kunci/skor/pembahasan selama in_progress
    for (const q of started.data.questions) {
      assert.equal(q.correct_key, undefined);
      assert.equal(q.explanation, undefined);
      for (const opt of q.options) {
        assert.equal(opt.score, undefined);
      }
    }

    // Pastikan contoh SVG figural hadir pada No. 60 & 61
    const q60 = started.data.questions.find((q) => q.question_no === 60);
    const q61 = started.data.questions.find((q) => q.question_no === 61);
    assert.ok(q60.media_svg && q60.media_svg.includes('<svg'));
    assert.ok(q61.options.every((o) => o.svg && o.svg.includes('<svg')));

    // Navigasi tanpa simpan (Lewatkan Soal) -> jawaban tetap kosong & waktu tercatat
    const nav1 = await jsonFetch(baseUrl, `/api/attempts/${attemptId}/navigate`, {
      method: 'POST',
      body: JSON.stringify({ from_question_no: 1, to_question_no: 2, delta_sec: 12 }),
    });
    assert.equal(nav1.status, 200);
    assert.equal(nav1.data.current_question_no, 2);

    const midGet = await jsonFetch(baseUrl, `/api/attempts/${attemptId}`);
    assert.equal(midGet.data.questions[0].saved, false);
    assert.equal(midGet.data.questions[0].time_spent_sec, 12);

    // Duplikasi sesi aktif harus ditolak 409
    const dupStart = await jsonFetch(baseUrl, '/api/attempts', {
      method: 'POST',
      body: JSON.stringify({ package_id: sb.id, mode: 'full' }),
    });
    assert.equal(dupStart.status, 409);
    assert.equal(dupStart.data.code, 'ACTIVE_ATTEMPT_EXISTS');

    // Simpan No.1 (kunci sandbox No.1 adalah A = 5 poin), No.31 (TIU kunci A = 5 poin), No.66 (TKP A = 5 poin)
    const save1 = await jsonFetch(baseUrl, `/api/attempts/${attemptId}/answer`, {
      method: 'POST',
      body: JSON.stringify({ question_no: 1, selected_key: 'A', next_question_no: 31, delta_sec: 8 }),
    });
    assert.equal(save1.status, 200);
    assert.equal(save1.data.answered_count, 1);

    const save31 = await jsonFetch(baseUrl, `/api/attempts/${attemptId}/answer`, {
      method: 'POST',
      body: JSON.stringify({ question_no: 31, selected_key: 'A', next_question_no: 66, delta_sec: 15 }),
    });
    assert.equal(save31.status, 200);

    const save66 = await jsonFetch(baseUrl, `/api/attempts/${attemptId}/answer`, {
      method: 'POST',
      body: JSON.stringify({ question_no: 66, selected_key: 'A', next_question_no: 67, delta_sec: 10 }),
    });
    assert.equal(save66.status, 200);
    assert.equal(save66.data.answered_count, 3);

    // Akhiri manual dan verifikasi skor
    const finished = await jsonFetch(baseUrl, `/api/attempts/${attemptId}/finish`, {
      method: 'POST',
      body: JSON.stringify({ reason: 'completed', active_question_no: 67, delta_sec: 5 }),
    });
    assert.equal(finished.status, 200);
    assert.equal(finished.data.attempt.status, 'completed');
    assert.equal(finished.data.attempt.score_twk, 5);
    assert.equal(finished.data.attempt.score_tiu, 5);
    assert.equal(finished.data.attempt.score_tkp, 5);
    assert.equal(finished.data.attempt.score_total, 15);
    assert.equal(finished.data.attempt.passed_overall, false);
    assert.equal(finished.data.questions[0].time_spent_sec, 20);
    assert.ok(finished.data.questions[0].explanation);
    assert.ok(finished.data.questions[0].correct_key);

    console.log('[5/8] Menguji auto-submit saat batas waktu habis (timeout)...');
    const shortSession = await jsonFetch(baseUrl, '/api/attempts', {
      method: 'POST',
      body: JSON.stringify({
        package_id: sb.id,
        mode: 'twk',
        track: 'umum',
        duration_seconds: 1,
      }),
    });
    assert.equal(shortSession.status, 201);
    const shortId = shortSession.data.attempt.id;

    await new Promise((r) => setTimeout(r, 1200));

    const expiredGet = await jsonFetch(baseUrl, `/api/attempts/${shortId}`);
    assert.equal(expiredGet.status, 200);
    assert.equal(expiredGet.data.attempt.status, 'timeout');

    const saveAfterTimeout = await jsonFetch(baseUrl, `/api/attempts/${shortId}/answer`, {
      method: 'POST',
      body: JSON.stringify({ question_no: 1, selected_key: 'A' }),
    });
    assert.equal(saveAfterTimeout.status, 409);
    assert.equal(saveAfterTimeout.data.code, 'ATTEMPT_CLOSED');

    console.log('[6/8] Menguji formula Passing Grade resmi (Umum / Cumlaude / Disabilitas)...');
    assert.equal(evaluateAttempt({ mode: 'full', track: 'umum', scoreTwk: 65, scoreTiu: 80, scoreTkp: 166 }).passed_overall, true);
    assert.equal(evaluateAttempt({ mode: 'full', track: 'umum', scoreTwk: 64, scoreTiu: 175, scoreTkp: 225 }).passed_overall, false);
    assert.equal(evaluateAttempt({ mode: 'full', track: 'cumlaude', scoreTwk: 100, scoreTiu: 85, scoreTkp: 126 }).passed_overall, true);
    assert.equal(evaluateAttempt({ mode: 'full', track: 'cumlaude', scoreTwk: 150, scoreTiu: 84, scoreTkp: 200 }).passed_overall, false);
    assert.equal(evaluateAttempt({ mode: 'full', track: 'disabilitas', scoreTwk: 100, scoreTiu: 60, scoreTkp: 126 }).passed_overall, true);
    assert.equal(evaluateAttempt({ mode: 'full', track: 'disabilitas', scoreTwk: 100, scoreTiu: 60, scoreTkp: 125 }).passed_overall, false);

    console.log('[7/8] Menguji validator, auto-finalize sesi kedaluwarsa saat re-import, & kosongkan Paket 1...');
    const badCount = validatePackagePayload([{ question_no: 1 }]);
    assert.equal(badCount.valid, false);

    const validBank = buildSandboxQuestions();
    const badTkp = structuredClone(validBank);
    badTkp[65].options[0].score = 5;
    badTkp[65].options[1].score = 5; // duplikat skor 5 pada TKP
    assert.equal(validatePackagePayload(badTkp).valid, false);

    const impOk = await jsonFetch(baseUrl, `/api/packages/${p1.id}/import`, {
      method: 'POST',
      body: JSON.stringify({ questions: validBank }),
    });
    assert.equal(impOk.status, 200);
    assert.equal(impOk.data.imported_count, 110);

    // Sesi yang telah melewati deadline (status SQLite masih in_progress) tidak boleh memblokir re-import
    const expiredPkgSession = await jsonFetch(baseUrl, '/api/attempts', {
      method: 'POST',
      body: JSON.stringify({
        package_id: p1.id,
        mode: 'twk',
        track: 'umum',
        duration_seconds: 1,
      }),
    });
    assert.equal(expiredPkgSession.status, 201);
    const expiredP1Id = expiredPkgSession.data.attempt.id;

    await new Promise((r) => setTimeout(r, 1200));

    const reImpOk = await jsonFetch(baseUrl, `/api/packages/${p1.id}/import`, {
      method: 'POST',
      body: JSON.stringify({ questions: validBank }),
    });
    assert.equal(reImpOk.status, 200);
    assert.equal(reImpOk.data.imported_count, 110);

    const cleared = await jsonFetch(baseUrl, `/api/packages/${p1.id}/questions`, {
      method: 'DELETE',
    });
    assert.equal(cleared.status, 200);
    assert.equal(cleared.data.deleted_questions, 110);

    console.log('[8/8] Menguji riwayat nilai, grafik tren, dan hapus riwayat...');
    const hist = await jsonFetch(baseUrl, '/api/history');
    assert.equal(hist.status, 200);
    assert.equal(hist.data.summary.total_sessions, 3);
    assert.equal(hist.data.summary.total_full_sessions, 1);
    assert.equal(hist.data.trend.length, 1);
    assert.ok(hist.data.subtopic_weaknesses.length > 0);

    const delRes = await jsonFetch(baseUrl, `/api/attempts/${attemptId}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);
    const delShort = await jsonFetch(baseUrl, `/api/attempts/${shortId}`, { method: 'DELETE' });
    assert.equal(delShort.status, 200);
    const delExpP1 = await jsonFetch(baseUrl, `/api/attempts/${expiredP1Id}`, { method: 'DELETE' });
    assert.equal(delExpP1.status, 200);

    console.log('SEMUA VERIFIKASI API, SKORING, TIMER, DAN VALIDATOR LULUS (8/8).');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    closeDb();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('VERIFIKASI GAGAL:', err);
  process.exit(1);
});
