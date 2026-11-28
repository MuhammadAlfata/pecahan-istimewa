const crypto = require('node:crypto');
const { promisify } = require('node:util');
const express = require('express');
const User = require('../models/User');
const Session = require('../models/Session');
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

module.exports = router;
