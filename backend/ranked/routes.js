const { randomUUID } = require('node:crypto');
const express = require('express');
const mongoose = require('mongoose');
const { requireUser, requireRole, rateLimit } = require('../auth');
const { Challenge, Attempt, IntegrityEvent } = require('./models');
const { CATEGORIES, TIERS, TIMEZONE, DEFAULT_SCORING, bounds, config, generateQuestions, validateAnswer, metrics } = require('./rules');

const router = express.Router();
const perUser = (req) => String(req.user._id);
const configuredRate = Number(process.env.RANKED_ANSWERS_PER_MINUTE);
const limitAnswers = rateLimit('ranked-answer', Number.isSafeInteger(configuredRate) && configuredRate > 0 ? configuredRate : 150, perUser);
const limitStarts = rateLimit('ranked-start', 20, perUser);
const admin = requireRole('admin');
const fail = (res, status, error) => res.status(status).json({ error });
const challengeFields = '-audit';
const attemptFilter = (req) => ({ _id: req.params.attemptId, userId: req.user._id });
const isObjectId = (id) => typeof id === 'string' && mongoose.isObjectIdOrHexString(id);
const eligibleChallenge = { $lookup: { from: Challenge.collection.name, localField: 'challengeId', foreignField: '_id', as: 'source', pipeline: [
  { $match: { voidedAt: { $exists: false } } }, { $project: { _id: 1 } },
] } };
const publicQuestion = ({ id, prompt, format }) => ({ id, prompt, format });
const nowDate = () => new Date();
let indexPromise;

function ensureIndexes() {
  if (!indexPromise) {
    indexPromise = Promise.all([Attempt.createIndexes(), IntegrityEvent.createIndexes()]).catch((error) => {
      indexPromise = null;
      throw error;
    });
  }
  return indexPromise;
}

function defaults(now) {
  const { start, end } = bounds('weekly', now);
  return Object.keys(CATEGORIES).flatMap((category) => TIERS.map((difficulty) => {
    const rules = config(category, difficulty);
    const id = `weekly-${start.toISOString().slice(0, 10)}-${category}-${difficulty}-${rules.compatibility.slice(0, 12)}`;
    return {
      _id: id, ...rules, title: CATEGORIES[category],
      startsAt: start, endsAt: end, status: 'open',
    };
  }));
}

async function seedChallenges(now) {
  const rows = defaults(now);
  await Challenge.bulkWrite(rows.map(({ _id, ...fields }) => ({
    updateOne: { filter: { _id }, update: { $setOnInsert: fields }, upsert: true },
  })), { ordered: false }).catch((error) => {
    if (error.code !== 11000 || error.writeErrors?.some((item) => item.code !== 11000)) throw error;
  });
  return rows;
}

function statusOf(challenge, now) {
  if (challenge.status === 'closed' || challenge.endsAt <= now) return 'closed';
  if (challenge.status === 'scheduled' || challenge.startsAt > now) return 'scheduled';
  return 'open';
}

function viewChallenge(challenge, now) {
  return { ...challenge, status: statusOf(challenge, now) };
}

async function finalize(attempt, now) {
  if (attempt.state !== 'active' || attempt.expiresAt > now) return attempt;
  const integrity = attempt.signals.length ? 'pending-review' : 'verified';
  const result = metrics(attempt.answers, attempt.scoring, attempt.durationSeconds);
  const settled = await Attempt.findOneAndUpdate(
    { _id: attempt._id, state: 'active', expiresAt: { $lte: now }, [`answers.${attempt.answers.length}`]: { $exists: false } },
    { $set: { state: 'expired', integrity, result, finalizedAt: now } },
    { returnDocument: 'after' },
  ).lean();
  if (settled) return settled;
  return finalize(await Attempt.findById(attempt._id).lean(), now);
}

async function settleExpired(filter, now) {
  const cursor = Attempt.find({ ...filter, state: 'active', expiresAt: { $lte: now } })
    .select('-questions -audit').lean().cursor();
  await cursor.eachAsync((attempt) => finalize(attempt, now), { parallel: 8 });
}

async function remaining(userId, challenge) {
  const used = await Attempt.countDocuments({ userId, challengeId: challenge._id, slot: { $exists: true } });
  return Math.max(0, challenge.maxAttempts - used);
}

async function viewAttempt(attempt, challenge, now) {
  if (challenge.voidedAt) {
    return { id: attempt._id, challengeId: attempt.challengeId, state: 'invalidated', integrity: 'invalidated',
      expiresAt: attempt.expiresAt, serverTime: now, question: null, result: null, submitted: attempt.answers.length, remaining: 0 };
  }
  const current = attempt.state === 'active' && attempt.expiresAt > now && attempt.questions[attempt.answers.length];
  return {
    id: attempt._id, challengeId: attempt.challengeId, state: attempt.state, integrity: attempt.integrity,
    startedAt: attempt.startedAt, expiresAt: attempt.expiresAt, serverTime: now,
    question: current ? publicQuestion(current) : null, submitted: attempt.answers.length,
    result: attempt.result ?? null, remaining: await remaining(attempt.userId, challenge),
  };
}

router.get('/ranked/challenges', async (req, res) => {
  const now = nowDate();
  const weekly = await seedChallenges(now);
  const [current, custom] = await Promise.all([
    Challenge.find({ _id: { $in: weekly.map(({ _id }) => _id) } }, challengeFields).sort({ _id: 1 }).lean(),
    Challenge.find({ _id: { $not: /^weekly-/ } }, challengeFields).sort({ startsAt: -1, _id: 1 }).limit(100).lean(),
  ]);
  res.json({ challenges: [...current, ...custom].map((challenge) => viewChallenge(challenge, now)), serverTime: now, timezone: TIMEZONE });
});

router.get('/ranked/challenges/:challengeId', async (req, res) => {
  const now = nowDate();
  const challenge = await Challenge.findById(req.params.challengeId, challengeFields).lean();
  if (!challenge) return fail(res, 404, 'Kompetisi tidak ditemukan.');
  let active = null;
  let attemptsLeft = null;
  if (req.user) {
    const filter = { userId: req.user._id, challengeId: challenge._id };
    await settleExpired(filter, now);
    const attempt = await Attempt.findOne({ ...filter, state: 'active', expiresAt: { $gt: now } }).lean();
    if (attempt) active = await viewAttempt(attempt, challenge, now);
    attemptsLeft = active?.remaining ?? await remaining(req.user._id, challenge);
  }
  res.json({ challenge: viewChallenge(challenge, now), attemptsLeft, active, serverTime: now });
});

router.post('/ranked/challenges/:challengeId/start', requireUser, limitStarts, async (req, res) => {
  await ensureIndexes();
  const challenge = await Challenge.findById(req.params.challengeId).lean();
  if (!challenge) return fail(res, 404, 'Kompetisi tidak ditemukan.');
  const filter = { userId: req.user._id, challengeId: challenge._id };
  await settleExpired(filter, nowDate());
  const idempotencyKey = req.body?.key;
  if (typeof idempotencyKey !== 'string' || !/^[a-f0-9-]{36}$/i.test(idempotencyKey)) {
    return fail(res, 400, 'Identitas permintaan mulai tidak valid.');
  }
  let questions;
  for (let retry = 0; retry <= challenge.maxAttempts; retry++) {
    let existing = await Attempt.findOne({ ...filter, startKeys: idempotencyKey }).lean();
    if (!existing) {
      try {
        existing = await Attempt.findOneAndUpdate(
          { ...filter, state: 'active' },
          { $addToSet: { startKeys: idempotencyKey } },
          { returnDocument: 'after' },
        ).lean();
      } catch (error) {
        if (error.code !== 11000) throw error;
        continue;
      }
    }
    if (existing) {
      const now = nowDate();
      const settled = await finalize(existing, now);
      return res.json({ attempt: await viewAttempt(settled, challenge, now) });
    }
    const used = new Set(await Attempt.distinct('slot', filter));
    const slot = Array.from({ length: challenge.maxAttempts }, (_, index) => index + 1).find((value) => !used.has(value));
    if (!slot) return fail(res, 409, 'Kesempatan resmi sudah habis.');
    questions ??= generateQuestions(challenge);
    const currentChallenge = await Challenge.findById(challenge._id, 'status startsAt endsAt').lean();
    const now = nowDate();
    const expiresAt = new Date(+now + challenge.durationSeconds * 1000);
    if (!currentChallenge || statusOf(currentChallenge, now) !== 'open' || expiresAt > currentChallenge.endsAt) {
      return fail(res, 409, 'Waktu tersisa tidak cukup untuk memulai ujian.');
    }
    try {
      const attempt = await Attempt.create({
        ...filter, slot, startKeys: [idempotencyKey], compatibility: challenge.compatibility,
        state: 'active', integrity: 'pending-review', startedAt: now, expiresAt, issuedAt: now,
        questions, scoring: challenge.scoring, durationSeconds: challenge.durationSeconds,
      });
      return res.status(201).json({ attempt: await viewAttempt(attempt, challenge, now) });
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }
  return fail(res, 409, 'Percobaan berubah. Muat ulang kompetisi.');
});

router.param('attemptId', (req, res, next, id) => {
  if (!isObjectId(id)) return fail(res, 404, 'Percobaan tidak ditemukan.');
  next();
});

async function getAttempt(req, res) {
  const attempt = await Attempt.findOne(attemptFilter(req)).lean();
  if (!attempt) return fail(res, 404, 'Percobaan tidak ditemukan.');
  const now = nowDate();
  const challenge = await Challenge.findById(attempt.challengeId).lean();
  res.json({ attempt: await viewAttempt(await finalize(attempt, now), challenge, now) });
}

router.get('/ranked/attempts/:attemptId', requireUser, getAttempt);
router.get('/ranked/attempts/:attemptId/result', requireUser, getAttempt);
router.post('/ranked/attempts/:attemptId/finish', requireUser, getAttempt);

async function recordSignal(attempt, code) {
  await IntegrityEvent.updateOne(
    { attemptId: attempt._id, code }, { $setOnInsert: { userId: attempt.userId, createdAt: nowDate() } },
    { upsert: true },
  ).catch((error) => { if (error.code !== 11000) throw error; });
}

router.post('/ranked/attempts/:attemptId/answer', requireUser, limitAnswers, async (req, res) => {
  const filter = attemptFilter(req);
  const attempt = await Attempt.findOne(filter).lean();
  if (!attempt) return fail(res, 404, 'Percobaan tidak ditemukan.');
  const now = nowDate();
  const challenge = await Challenge.findById(attempt.challengeId).lean();
  const respond = async (document) => res.json({ attempt: await viewAttempt(document, challenge, now) });
  if (challenge.voidedAt || attempt.state !== 'active' || attempt.expiresAt <= now) return respond(await finalize(attempt, now));
  const { questionId, answer } = req.body ?? {};
  if (attempt.answers.some((entry) => entry.questionId === questionId)) return respond(attempt);

  const index = attempt.answers.length;
  const item = attempt.questions[index];
  if (!item || typeof questionId !== 'string' || item.id !== questionId) {
    await recordSignal(attempt, 'question-mismatch');
    return fail(res, 409, 'Soal sudah berubah. Sambungkan kembali ke ujian.');
  }
  const correct = validateAnswer(answer, item);
  if (correct === null) {
    await recordSignal(attempt, 'invalid-answer-format');
    return fail(res, 400, 'Format jawaban tidak sesuai petunjuk soal.');
  }

  const responseMs = Math.max(0, +now - +attempt.issuedAt);
  const entry = { questionId, correct, responseMs, receivedAt: now };
  const nextCount = index + 1;
  const unusuallyFast = nextCount >= 8 && [...attempt.answers.slice(-7), entry].every((previous) => previous.responseMs < 160);
  const signals = [...new Set([...attempt.signals, ...(unusuallyFast ? ['rapid-streak'] : [])])];
  const final = nextCount === attempt.questions.length;
  const state = final ? {
    state: 'completed', integrity: signals.length ? 'pending-review' : 'verified',
    result: metrics([...attempt.answers, entry], attempt.scoring, attempt.durationSeconds), finalizedAt: now,
  } : {};
  const updated = await Attempt.findOneAndUpdate({
    ...filter, state: 'active',
    [`questions.${index}.id`]: questionId, [`answers.${index}`]: { $exists: false },
    $expr: { $gt: ['$expiresAt', '$$NOW'] },
  }, { $push: { answers: entry }, $set: { issuedAt: now, signals, ...state } }, { returnDocument: 'after' }).lean();
  if (updated && unusuallyFast) await recordSignal(updated, 'rapid-streak');
  return respond(updated || await finalize(await Attempt.findOne(filter).lean(), nowDate()));
});

router.post('/ranked/attempts/:attemptId/abandon', requireUser, async (req, res) => {
  const attempt = await Attempt.findOneAndUpdate({
    ...attemptFilter(req), state: 'active', expiresAt: { $gt: nowDate() },
  }, { $set: { state: 'abandoned', integrity: 'invalidated', finalizedAt: nowDate() } });
  if (!attempt) return fail(res, 409, 'Percobaan sudah berakhir.');
  res.json({ success: true });
});

function rankPipeline(filter, viewer, page, pageSize) {
  return [
    { $match: { ...filter, integrity: 'verified', state: { $in: ['completed', 'expired'] }, 'result.count': { $gt: 0 } } },
    eligibleChallenge,
    { $match: { 'source.0': { $exists: true } } },
    { $sort: { 'result.score': -1, 'result.accuracy': -1, _id: 1 } },
    { $group: { _id: '$userId', best: { $first: '$result' } } },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'profile',
      pipeline: [{ $project: { publicName: 1, leaderboardVisible: 1 } }] } },
    { $unwind: '$profile' },
    { $match: { 'profile.leaderboardVisible': { $ne: false } } },
    // A single numeric sort key lets MongoDB's rank window preserve ties across both fields.
    { $set: { rankingKey: { $add: [{ $multiply: ['$best.score', 101] }, '$best.accuracy'] } } },
    { $setWindowFields: { sortBy: { rankingKey: -1 }, output: { rank: { $rank: {} } } } },
    { $sort: { rank: 1, _id: 1 } },
    { $project: { _id: 1, rank: 1, score: '$best.score', accuracy: '$best.accuracy',
      name: { $cond: [{ $gt: [{ $strLenCP: { $ifNull: ['$profile.publicName', ''] } }, 0] }, '$profile.publicName',
        { $concat: ['Peserta ', { $substrBytes: [{ $toString: '$_id' }, 16, 8] }] }] },
      isMe: { $eq: ['$_id', viewer || null] } } },
    { $facet: {
      entries: [{ $skip: (page - 1) * pageSize }, { $limit: pageSize }, { $unset: '_id' }],
      podium: [{ $match: { rank: { $lte: 3 } } }, { $limit: 3 }, { $unset: '_id' }],
      mine: [{ $match: { isMe: true } }, { $unset: '_id' }],
      count: [{ $count: 'total' }],
    } },
  ];
}

async function leaderboard(req, res) {
  const category = req.query.category ?? 'speed';
  const difficulty = req.query.difficulty ?? 'easy';
  const period = req.query.period ?? 'weekly';
  const page = Number(req.query.page ?? 1);
  if (!Object.hasOwn(CATEGORIES, category) || !TIERS.includes(difficulty) ||
      (req.query.challengeId !== undefined && typeof req.query.challengeId !== 'string') ||
      !['weekly', 'monthly', 'all'].includes(period) || !Number.isSafeInteger(page) || page < 1 || page > 10000) {
    return fail(res, 400, 'Filter peringkat tidak valid.');
  }
  const now = nowDate();
  const normal = (await seedChallenges(now)).find((row) => row.category === category && row.difficulty === difficulty);
  const challenge = await Challenge.findOne({
    _id: req.query.challengeId ?? normal._id, category, difficulty,
  }, challengeFields).lean();
  if (!challenge) return fail(res, 404, 'Kompetisi tidak ditemukan.');
  const window = bounds(period, now);
  const filter = { compatibility: challenge.compatibility };
  if (period === 'weekly') filter.challengeId = challenge._id;
  if (period === 'monthly') filter.startedAt = { $gte: window.start, $lt: window.end };
  await settleExpired(filter, now);
  const pageSize = 10;
  const [data] = await Attempt.aggregate(rankPipeline(filter, req.user?._id, page, pageSize)).allowDiskUse(true);
  const [personalBest] = req.user ? await Attempt.aggregate([
    { $match: { ...filter, userId: req.user._id, integrity: 'verified', 'result.count': { $gt: 0 } } },
    eligibleChallenge,
    { $match: { 'source.0': { $exists: true } } },
    { $sort: { 'result.score': -1, 'result.accuracy': -1 } },
    { $limit: 1 },
    { $project: { result: 1, _id: 0 } },
  ]) : [];
  res.json({
    entries: data.entries, podium: data.podium, mine: data.mine[0] ?? null, personalBest: personalBest?.result ?? null,
    participants: data.count[0]?.total ?? 0, page, pageSize, challenge: viewChallenge(challenge, now),
    period, timezone: TIMEZONE, lastUpdated: now, resetAt: period === 'weekly' ? challenge.endsAt : window.end ?? null,
    attemptsLeft: req.user ? await remaining(req.user._id, challenge) : null,
  });
}
router.get('/leaderboard', leaderboard);
router.get('/leaderboard/me', requireUser, leaderboard);

const event = (req, action, reason) => ({ actor: req.user._id, at: nowDate(), action, reason });
const readReason = (req) => typeof req.body?.reason === 'string' && req.body.reason.trim().length >= 5 &&
  req.body.reason.trim().length <= 500 ? req.body.reason.trim() : null;

router.get('/admin/ranked', admin, async (req, res) => {
  const now = nowDate();
  await seedChallenges(now);
  await settleExpired({}, now);
  if (req.query.attemptId && !isObjectId(req.query.attemptId)) return fail(res, 400, 'ID percobaan tidak valid.');
  const [challenges, attempts, participation] = await Promise.all([
    Challenge.find({}).sort({ startsAt: -1 }).limit(50).lean(),
    Attempt.find({
      ...(isObjectId(req.query.attemptId) ? { _id: req.query.attemptId } : { state: { $nin: ['created', 'active'] } }),
    }).select('-questions -answers -startKeys').sort({ integrity: 1, finalizedAt: -1 }).limit(50).lean(),
    Attempt.aggregate([{ $group: { _id: { challenge: '$challengeId', state: '$state' }, count: { $sum: 1 } } }]),
  ]);
  res.json({ challenges: challenges.map((challenge) => viewChallenge(challenge, now)), attempts, participation });
});

router.post('/admin/ranked/challenges', admin, async (req, res) => {
  const reason = readReason(req);
  const { title, category, difficulty, durationSeconds, maxAttempts, startsAt, endsAt, scoring = DEFAULT_SCORING } = req.body ?? {};
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  if (!reason || typeof title !== 'string' || !title.trim() || title.length > 100 ||
      !Object.hasOwn(CATEGORIES, category) || !TIERS.includes(difficulty) ||
      !Number.isInteger(durationSeconds) || durationSeconds < 15 || durationSeconds > 300 ||
      !Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 10 ||
      !scoring || !Number.isSafeInteger(scoring.version) || scoring.version < 1 ||
      !Number.isInteger(scoring.correct) || scoring.correct < 1 || scoring.correct > 100 ||
      !Number.isInteger(scoring.wrong) || scoring.wrong < 0 || scoring.wrong > 100 ||
      (scoring.version === DEFAULT_SCORING.version && (scoring.correct !== DEFAULT_SCORING.correct || scoring.wrong !== DEFAULT_SCORING.wrong)) ||
      !Number.isFinite(+start) || !Number.isFinite(+end) || +end - +start < durationSeconds * 1000 || end <= nowDate()) {
    return fail(res, 400, 'Konfigurasi kompetisi tidak valid.');
  }
  const challenge = await Challenge.create({
    _id: randomUUID(), ...config(category, difficulty, durationSeconds, maxAttempts, { version: scoring.version, correct: scoring.correct, wrong: scoring.wrong }),
    title: title.trim(), startsAt: start, endsAt: end, status: 'scheduled',
    audit: [event(req, 'created', reason)],
  });
  res.status(201).json({ challenge });
});

router.patch('/admin/ranked/challenges/:challengeId', admin, async (req, res) => {
  const reason = readReason(req);
  const { status } = req.body ?? {};
  if (!reason || !['open', 'closed'].includes(status)) return fail(res, 400, 'Status atau alasan tidak valid.');
  const challenge = await Challenge.findOneAndUpdate({
    _id: req.params.challengeId, status: status === 'open' ? 'scheduled' : { $in: ['scheduled', 'open'] },
  }, { $set: { status }, $push: { audit: event(req, status, reason) } }, { returnDocument: 'after' }).lean();
  if (!challenge) return fail(res, 409, 'Kompetisi tidak dapat diubah.');
  res.json({ challenge: viewChallenge(challenge, nowDate()) });
});

router.post('/admin/ranked/challenges/:challengeId/void', admin, async (req, res) => {
  const reason = readReason(req);
  if (!reason) return fail(res, 400, 'Alasan pembatalan diperlukan.');
  const challenge = await Challenge.findOneAndUpdate({
    _id: req.params.challengeId, voidedAt: { $exists: false },
  }, {
    $set: { status: 'closed', voidedAt: nowDate() },
    $push: { audit: event(req, 'voided', reason) },
  }, { returnDocument: 'after' }).lean();
  if (!challenge) return fail(res, 409, 'Kompetisi sudah dibatalkan atau tidak ditemukan.');
  res.json({ challenge });
});

router.post('/admin/ranked/attempts/:attemptId/decision', admin, async (req, res) => {
  const reason = readReason(req);
  const { action } = req.body ?? {};
  if (!reason || !['verify', 'invalidate', 'restore', 'review'].includes(action)) {
    return fail(res, 400, 'Keputusan atau alasan tidak valid.');
  }
  const id = { _id: req.params.attemptId };
  const filters = {
    verify: { integrity: { $in: ['pending-review', 'flagged'] }, state: { $in: ['expired', 'completed', 'under-review'] } },
    invalidate: { state: { $in: ['expired', 'completed', 'under-review'] } },
    restore: { integrity: 'invalidated', slot: { $exists: true } },
    review: { state: { $in: ['expired', 'completed'] } },
  };
  const changes = {
    verify: { state: 'completed', integrity: 'verified' },
    invalidate: { state: 'invalidated', integrity: 'invalidated' },
    review: { state: 'under-review', integrity: 'flagged' },
  };
  const update = { $push: { audit: event(req, action, reason) } };
  if (action === 'restore') update.$unset = { slot: 1 };
  else update.$set = changes[action];
  const attempt = await Attempt.findOneAndUpdate({ ...id, ...filters[action] }, update, { returnDocument: 'after' })
    .select('-questions -answers -startKeys').lean();
  if (!attempt) return fail(res, 409, 'Keputusan tidak dapat diterapkan pada status saat ini.');
  res.json({ attempt });
});

module.exports = router;
