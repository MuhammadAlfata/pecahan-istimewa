const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { createServer } = require('node:http');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const pathModule = require('node:path');
const run = promisify(execFile);
const mongoose = require('mongoose');
const User = require('../models/User');
const Session = require('../models/Session');
const { Challenge, Attempt } = require('../ranked/models');
const { bounds } = require('../ranked/rules');

const uri = process.env.MATH_MASTER_TEST_MONGODB_URI;

test('Ranked API records only eligible results and serializes competing requests', { skip: !uri }, async (t) => {
  // A fresh database on a loopback test instance, independent of backend/.env.
  const parsed = new URL(uri);
  assert.ok(['127.0.0.1', 'localhost'].includes(parsed.hostname));
  assert.equal(parsed.protocol, 'mongodb:');
  assert.equal(parsed.search, '');
  parsed.pathname = `/math_master_test_${randomUUID().replaceAll('-', '')}`;
  process.env.MONGODB_URI = parsed.toString();
  const { default: handler } = await import('../../api/server.js');
  const server = createServer((req, res) => {
    // Exercise the API with Vercel's function destination as the request URL.
    const incoming = new URL(req.url, 'http://localhost');
    const apiPath = incoming.pathname.slice('/api/'.length);
    if (incoming.pathname !== '/api/server') {
      incoming.pathname = '/api/server';
      incoming.searchParams.set('__api_path', apiPath);
    }
    req.url = incoming.pathname + incoming.search;
    handler(req, res);
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await mongoose.disconnect();
  });

  const base = `http://127.0.0.1:${server.address().port}/api`;
  async function call(path, { method = 'GET', body, cookie, csrf = true } = {}) {
    const response = await fetch(base + path, {
      method,
      headers: {
        ...(csrf ? { 'X-Math-Master': '1' } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, cookie: response.headers.get('set-cookie'), body: await response.json() };
  }

  async function register(username) {
    const result = await call('/auth/register', { method: 'POST', body: { username, nama: 'Nama Pribadi', password: 'fixture-password' } });
    assert.equal(result.status, 201);
    assert.match(result.cookie, /HttpOnly/);
    assert.match(result.cookie, /SameSite=Lax/);
    return { cookie: result.cookie.split(';')[0], id: result.body.user._id };
  }

  const [alice, bob, admin] = await Promise.all(['alice', 'bob', 'admin'].map(register));
  await User.updateOne({ _id: admin.id }, { $set: { role: 'admin' } });
  await User.create({ username: 'legacy', nama: 'Legacy' });
  assert.equal((await call('/auth/register', { method: 'POST', body: { username: 'legacy', nama: 'Legacy', password: 'fixture-password' } })).status, 409);
  await Session.collection.insertOne({ userId: new mongoose.Types.ObjectId(alice.id), quizType: 'Tes Kilat', totalScore: 999999, totalTime: 60000, createdAt: new Date() });
  assert.equal((await call(`/analytics/${alice.id}`, bob)).status, 403);
  assert.equal((await call(`/analytics/${alice.id}`, alice)).body.sessions[0].verification, 'legacy-unverified');
  const migration = pathModule.join(__dirname, '..', 'scripts', 'migrate-personal.cjs');
  assert.match((await run(process.execPath, [migration])).stdout, /^1 historical/);
  assert.match((await run(process.execPath, [migration, '--apply'])).stdout, /^1 historical/);
  assert.match((await run(process.execPath, [migration, '--apply'])).stdout, /^0 historical/);
  assert.equal((await call('/session', { method: 'POST', cookie: alice.cookie, csrf: false, body: {} })).status, 403);
  assert.equal((await call('/session', { method: 'POST', cookie: alice.cookie, body: {
    userId: bob.id, quizType: 'Hitung Cepat', totalScore: 1234, totalTime: 100, questionsDetail: [],
  } })).body.session.userId, alice.id);
  assert.equal((await call('/server')).status, 404);
  assert.equal((await call('/missing')).status, 404);
  const catalog = await call('/ranked/challenges');
  assert.equal(catalog.status, 200);
  assert.equal(catalog.body.challenges.length, 9);
  const challenge = catalog.body.challenges.find((item) => item.category === 'speed' && item.difficulty === 'easy');
  assert.equal((await call('/leaderboard')).body.participants, 0);
  const path = `/ranked/challenges/${challenge._id}/start`;
  assert.equal((await call(path, { method: 'POST', body: { key: randomUUID() } })).status, 401);

  const keys = Array.from({ length: 5 }, () => randomUUID());
  const starts = await Promise.all(keys.map((key) => call(path, { method: 'POST', cookie: alice.cookie, body: { key, score: 999999, userId: bob.id } })));
  starts.forEach((response) => assert.ok([200, 201].includes(response.status), JSON.stringify(response)));
  assert.equal(starts.filter((item) => item.status === 201).length, 1);
  const first = starts[0].body.attempt;
  assert.ok(starts.every((item) => item.body.attempt.id === first.id));
  assert.deepEqual(Object.keys(first.question).sort(), ['format', 'id', 'prompt']);
  assert.equal(first.remaining, 2);
  const activePath = `/ranked/attempts/${first.id}`;
  assert.equal((await call(activePath, bob)).status, 404);
  assert.equal((await call(activePath, alice)).body.attempt.expiresAt, first.expiresAt);
  const stored = await Attempt.findById(first.id).lean();
  const payload = { questionId: first.question.id, answer: String(stored.questions[0].answer[0]), correctness: false, score: 999999 };
  const answers = await Promise.all(Array.from({ length: 5 }, () => call(`${activePath}/answer`, { method: 'POST', cookie: alice.cookie, body: payload })));
  assert.ok(answers.every((item) => item.status === 200 && item.body.attempt.submitted === 1));
  assert.equal((await Attempt.findById(first.id)).answers.length, 1);

  const ended = new Date(Date.now() - 500);
  await Attempt.updateOne({ _id: first.id }, { $set: { expiresAt: ended } });
  const result = await call(`${activePath}/answer`, { method: 'POST', cookie: alice.cookie, body: payload });
  assert.equal(result.body.attempt.state, 'expired');
  assert.equal(result.body.attempt.result.score, 10);
  assert.equal(result.body.attempt.submitted, 1);
  for (const key of keys) {
    assert.equal((await call(path, { method: 'POST', cookie: alice.cookie, body: { key } })).body.attempt.id, first.id);
  }
  for (let index = 0; index < 2; index++) {
    const item = await call(path, { method: 'POST', cookie: alice.cookie, body: { key: randomUUID() } });
    assert.equal(item.status, 201);
    await Attempt.updateOne({ _id: item.body.attempt.id }, { $set: { expiresAt: ended } });
  }
  const limits = await Promise.all([1, 2, 3].map(() => call(path, { method: 'POST', cookie: alice.cookie, body: { key: randomUUID() } })));
  assert.ok(limits.every((item) => item.status === 409));

  const before = await call('/leaderboard', alice);
  assert.equal(before.status, 200, JSON.stringify(before));
  assert.equal(before.body.mine.score, 10);
  assert.equal(before.body.mine.rank, 1);
  assert.match(before.body.mine.name, /^Peserta /);
  assert.equal((await call('/leaderboard?category=fractions')).body.participants, 0);
  assert.equal((await call('/leaderboard?difficulty=hard')).body.participants, 0);
  const now = new Date();
  const prior = new Date(+bounds('monthly', now).start - 60000);
  const existingChallenge = await Challenge.findById(challenge._id).lean();
  await Challenge.create({ ...existingChallenge, _id: 'historic', status: 'closed', startsAt: new Date(+prior - 86400000), endsAt: prior });
  const fixture = (userId, score, accuracy, fields = {}) => ({
    userId: new mongoose.Types.ObjectId(userId), startKeys: [randomUUID()], challengeId: challenge._id,
    compatibility: challenge.compatibility, state: 'completed', integrity: 'verified', startedAt: now,
    result: { score, accuracy, count: 10 }, ...fields,
  });
  const extraUsers = await User.insertMany(Array.from({ length: 12 }, (_, index) => ({ username: `fixture-${index}`, nama: 'Private' })));
  await Attempt.collection.insertMany([
    fixture(bob.id, 100, 100), fixture(admin.id, 100, 100), fixture(extraUsers[0]._id, 100, 90),
    ...extraUsers.slice(1).map(({ _id }) => fixture(_id, 50, 80)),
    fixture(bob.id, 900, 100, { startedAt: prior, challengeId: 'historic' }),
    fixture(bob.id, 2000, 100, { compatibility: 'other', challengeId: 'other' }),
  ]);
  const ranked = (await call('/leaderboard', alice)).body;
  assert.deepEqual(ranked.entries.slice(0, 4).map(({ rank }) => rank), [1, 1, 3, 4]);
  assert.equal(ranked.entries.length, 10);
  assert.ok(ranked.mine.rank > 10);
  assert.ok((await call('/leaderboard?page=2', alice)).body.entries.some(({ isMe }) => isMe));
  assert.equal((await call('/leaderboard?period=monthly')).body.entries[0].score, 100);
  assert.equal((await call('/leaderboard?period=all')).body.entries[0].score, 900);

  assert.equal((await call('/auth/profile', { method: 'PATCH', cookie: alice.cookie, body: { publicName: 'Publik saja', leaderboardVisible: false } })).status, 200);
  const hidden = (await call('/leaderboard', alice)).body;
  assert.equal(hidden.mine, null);
  assert.equal(hidden.personalBest.score, 10);
  assert.ok(hidden.entries.every((entry) => entry.name !== 'Nama Pribadi' && !entry._id));

  const decision = `/admin/ranked/attempts/${first.id}/decision`;
  assert.equal((await call(decision, { method: 'POST', cookie: bob.cookie, body: { action: 'invalidate', reason: 'Uji jejak audit' } })).status, 403);
  for (const action of ['invalidate', 'restore']) {
    const response = await call(decision, { method: 'POST', cookie: admin.cookie, body: { action, reason: 'Verifikasi kendala ujian' } });
    assert.equal(response.status, 200, JSON.stringify(response));
    assert.equal(response.body.attempt.audit.at(-1).action, action);
    assert.equal(response.body.attempt.questions, undefined);
  }
  assert.equal((await call('/leaderboard', alice)).body.personalBest, null);
  assert.equal((await call(`/ranked/challenges/${challenge._id}`, alice)).body.attemptsLeft, 1);
  const voided = await call(`/admin/ranked/challenges/${challenge._id}/void`, {
    method: 'POST', cookie: admin.cookie, body: { reason: 'Soal cacat diverifikasi' },
  });
  assert.equal(voided.status, 200);
  assert.equal(voided.body.challenge.audit.at(-1).action, 'voided');
  assert.equal((await call('/leaderboard')).body.participants, 0);
  assert.equal((await call('/leaderboard?period=all')).body.entries[0].score, 900);
  assert.equal((await call('/auth/logout', { method: 'POST', cookie: alice.cookie })).status, 200);
  assert.equal((await call('/auth/me', alice)).status, 401);
  const custom = await call('/admin/ranked/challenges', { method: 'POST', cookie: admin.cookie, body: {
    title: 'Uji kompetisi khusus', category: 'fractions', difficulty: 'hard', durationSeconds: 30, maxAttempts: 2,
    startsAt: new Date(Date.now() - 1000).toISOString(), endsAt: new Date(Date.now() + 3600000).toISOString(),
    scoring: { version: 2, correct: 11, wrong: 6 }, reason: 'Uji aturan khusus',
  } });
  assert.equal(custom.status, 201, JSON.stringify(custom));
  assert.equal(custom.body.challenge.status, 'scheduled');
  const open = await call(`/admin/ranked/challenges/${custom.body.challenge._id}`, {
    method: 'PATCH', cookie: admin.cookie, body: { status: 'open', reason: 'Uji aktivasi resmi' },
  });
  assert.equal(open.status, 200);
  assert.equal(open.body.challenge.scoring.version, 2);
  assert.equal(await Challenge.countDocuments(), 11);
});
