const crypto = require('node:crypto');
const { promisify } = require('node:util');
const express = require('express');
const User = require('../models/User');
const Session = require('../models/Session');
const DuelRoom = require('../models/DuelRoom');
const { issueSession, loadSession, logout, requireUser, requireRole, rateLimit } = require('../auth');
const ranked = require('../ranked/routes');

const router = express.Router();
const scrypt = promisify(crypto.scrypt);
const dummyHash = `${'0'.repeat(32)}:${'0'.repeat(128)}`;
const usernameOf = (value) => typeof value === 'string' ? value.trim().toLowerCase().replace(/\s+/g, '') : '';
const userView = ({ _id, username, nama, createdAt, publicName, leaderboardVisible, role }) =>
  ({ _id, username, nama, createdAt, publicName, leaderboardVisible: leaderboardVisible !== false, role: role || 'student' });

router.use((req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('X-Math-Master') !== '1') {
    return res.status(403).json({ error: 'Permintaan lintas situs ditolak.' });
  }
  next();
});
router.use(loadSession);

const limitAuth = rateLimit('auth-ip', 24, (req) => req.ip);
const limitAccount = rateLimit('auth-account', 8, (req) => usernameOf(req.body?.username));
router.post('/auth/register', limitAuth, limitAccount, async (req, res) => {
  const { nama: rawName, password } = req.body ?? {};
  const nama = typeof rawName === 'string' ? rawName.trim() : '';
  const username = usernameOf(req.body?.username);
  if (nama.length < 3 || nama.length > 80 || username.length < 3 || username.length > 80 ||
      typeof password !== 'string' || password.length < 6 || password.length > 128) {
    return res.status(400).json({ error: 'Periksa nama, username, dan panjang password.' });
  }
  if (await User.exists({ username })) return res.status(409).json({ error: 'Username sudah digunakan.' });
  const salt = crypto.randomBytes(16).toString('hex');
  const key = await scrypt(password, salt, 64);
  const user = await User.create({ username, nama, passwordHash: `${salt}:${key.toString('hex')}` });
  await issueSession(req, res, user);
  res.status(201).json({ success: true, user: userView(user) });
});

router.post('/auth/login', limitAuth, limitAccount, async (req, res) => {
  const username = usernameOf(req.body?.username);
  const { password } = req.body ?? {};
  if (!username || username.length > 80 || typeof password !== 'string' || !password || password.length > 128) {
    return res.status(400).json({ error: 'Masukkan username dan password.' });
  }
  const user = await User.findOne({ username });
  const stored = user?.passwordHash;
  const validHash = typeof stored === 'string' && /^[a-f0-9]{32}:[a-f0-9]{128}$/.test(stored);
  const [salt, hex] = (validHash ? stored : dummyHash).split(':');
  const key = await scrypt(password, salt, 64);
  if (!validHash || !crypto.timingSafeEqual(key, Buffer.from(hex, 'hex'))) {
    return res.status(401).json({ error: 'Username atau password tidak sesuai.' });
  }
  await issueSession(req, res, user);
  res.json({ success: true, user: userView(user) });
});

router.post('/auth/logout', logout);
router.get('/auth/me', requireUser, (req, res) => res.json({ success: true, user: userView(req.user) }));
router.patch('/auth/profile', requireUser, async (req, res) => {
  const { publicName, leaderboardVisible } = req.body ?? {};
  if (typeof publicName !== 'string' || publicName.trim().length > 40 || typeof leaderboardVisible !== 'boolean') {
    return res.status(400).json({ error: 'Periksa nama publik dan pilihan visibilitas.' });
  }
  const user = await User.findByIdAndUpdate(req.user._id, { publicName: publicName.trim(), leaderboardVisible }, { returnDocument: 'after' });
  res.json({ success: true, user: userView(user) });
});

router.post('/session', requireUser, async (req, res) => {
  const { quizType, totalScore, totalTime, questionsDetail } = req.body ?? {};
  if (typeof quizType !== 'string' || !quizType.trim() || quizType.length > 100 ||
      !Number.isFinite(totalScore) || !Number.isFinite(totalTime) || totalTime < 0 ||
      !Array.isArray(questionsDetail) || questionsDetail.length > 2500 ||
      questionsDetail.some((entry) => !entry || typeof entry !== 'object' || Array.isArray(entry))) {
    return res.status(400).json({ error: 'Data sesi pribadi tidak valid.' });
  }
  const session = await Session.create({
    userId: req.user._id, quizType, totalScore, totalTime, questionsDetail,
    assessmentMode: 'personal', schemaVersion: 2, verification: 'personal-unverified',
  });
  res.status(201).json({ success: true, session });
});

router.get('/analytics/:userId', requireUser, async (req, res) => {
  if (String(req.user._id) !== req.params.userId) return res.status(403).json({ error: 'Rapor ini bersifat pribadi.' });
  const sessions = await Session.find({ userId: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, sessions });
});

router.get('/admin/all-data', requireRole('admin', 'teacher'), async (req, res) => {
  const [users, sessions] = await Promise.all([User.find({}, 'nama username createdAt'), Session.find({})]);
  res.json({ success: true, users, sessions });
});
router.use(ranked);
router.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.code === 11000) return res.status(409).json({ error: 'Data sudah tersedia.' });
  if (['ValidationError', 'CastError'].includes(error.name)) return res.status(400).json({ error: 'Data tidak valid.' });
  console.error('API failed', error.name);
  res.status(500).json({ error: 'Terjadi gangguan server.' });
});

// Online Duel Room (Share Code + Tug-of-War)
function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

router.post('/duel/create', async (req, res) => {
  try {
    const hostName = String(req.body.hostName || 'Pemain 1').trim().slice(0, 24) || 'Pemain 1';
    const topic = req.body.topic === 'fractions' ? 'fractions' : 'speedMath';
    const questions = Array.isArray(req.body.questions) ? req.body.questions.slice(0, 25) : [];
    if (!questions.length) {
      return res.status(400).json({ error: 'Daftar soal duel tidak boleh kosong.' });
    }

    let code = generateRoomCode();
    for (let i = 0; i < 5; i++) {
      const exists = await DuelRoom.findOne({ code }).lean();
      if (!exists) break;
      code = generateRoomCode();
    }

    const room = await DuelRoom.create({
      code,
      topic,
      questionCount: questions.length,
      status: 'waiting',
      questions,
      host: { name: hostName },
      guest: { name: '' },
      tugPosition: 0,
    });

    res.status(201).json({ success: true, room });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/duel/join', async (req, res) => {
  try {
    const code = String(req.body.code || '').trim().toUpperCase();
    const guestName = String(req.body.guestName || 'Pemain 2').trim().slice(0, 24) || 'Pemain 2';
    const room = await DuelRoom.findOne({ code });
    if (!room) {
      return res.status(404).json({ error: 'Kode room tidak ditemukan atau sudah kedaluwarsa.' });
    }
    if (room.status !== 'waiting') {
      return res.status(409).json({ error: 'Room ini sudah dimulai atau selesai.' });
    }

    room.guest = {
      name: guestName,
      score: 0,
      correct: 0,
      answered: 0,
      totalTimeMs: 0,
      finished: false,
    };
    room.status = 'playing';
    await room.save();

    res.json({ success: true, room });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/duel/:code', async (req, res) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const room = await DuelRoom.findOne({ code }).lean();
    if (!room) {
      return res.status(404).json({ error: 'Room duel tidak ditemukan.' });
    }
    res.json({ success: true, room });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/duel/:code/answer', async (req, res) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const role = req.body.role === 'guest' ? 'guest' : 'host';
    const isCorrect = Boolean(req.body.isCorrect);
    const timeMs = Math.max(200, Math.min(60000, Number(req.body.timeMs) || 3000));
    const finished = Boolean(req.body.finished);

    const room = await DuelRoom.findOne({ code });
    if (!room) {
      return res.status(404).json({ error: 'Room duel tidak ditemukan.' });
    }

    const player = room[role];
    player.answered += 1;
    player.totalTimeMs += timeMs;

    // Hitung tarikan tali berdasarkan ketepatan + kecepatan jawab
    let pull = 0;
    if (isCorrect) {
      player.correct += 1;
      const speedBonus = timeMs < 2500 ? 5 : timeMs < 5000 ? 2 : 0;
      player.score += 10 + speedBonus;
      pull = timeMs < 2500 ? 16 : timeMs < 5000 ? 12 : 9;
    } else {
      player.score = Math.max(0, player.score - 5);
      pull = -6;
    }

    // Host menarik ke kiri (-), Guest menarik ke kanan (+)
    const delta = role === 'host' ? -pull : pull;
    room.tugPosition = Math.max(-100, Math.min(100, (room.tugPosition || 0) + delta));

    if (finished || player.answered >= room.questionCount) {
      player.finished = true;
    }
    if (room.host.finished && room.guest.finished) {
      room.status = 'finished';
    }

    await room.save();
    res.json({ success: true, room });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
