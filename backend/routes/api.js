const crypto = require('crypto');
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Session = require('../models/Session');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

function sanitizeUser(user) {
  return {
    _id: user._id,
    username: user.username,
    nama: user.nama,
    createdAt: user.createdAt,
  };
}

function normalizeUsername(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
}

// Register User with Password
router.post('/auth/register', async (req, res) => {
  try {
    const nama = String(req.body.nama || '').trim();
    const username = normalizeUsername(req.body.username || nama);
    const password = String(req.body.password || '');

    if (nama.length < 3) {
      return res.status(400).json({ error: 'Nama minimal 3 huruf.' });
    }
    if (username.length < 3) {
      return res.status(400).json({ error: 'Username minimal 3 karakter tanpa spasi.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password minimal 6 karakter.' });
    }

    let user = await User.findOne({ username });
    if (user) {
      if (user.passwordHash) {
        return res.status(409).json({
          error: 'Username sudah terdaftar. Silakan masuk menggunakan password akunmu.',
        });
      }
      // Upgrade legacy passwordless account without losing past exam history
      user.nama = nama;
      user.passwordHash = hashPassword(password);
      await user.save();
      return res.status(200).json({ success: true, user: sanitizeUser(user), upgraded: true });
    }

    user = new User({
      username,
      nama,
      passwordHash: hashPassword(password),
    });
    await user.save();
    res.status(201).json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login User with Password
router.post('/auth/login', async (req, res) => {
  try {
    const username = normalizeUsername(req.body.username);
    const password = String(req.body.password || '');

    if (!username || !password) {
      return res.status(400).json({ error: 'Masukkan username dan password.' });
    }

    const user = await User.findOne({ username });
    if (!user) {
      return res.status(401).json({ error: 'Username atau password tidak sesuai.' });
    }

    if (!user.passwordHash) {
      return res.status(403).json({
        error:
          'Akun lama ini belum memiliki password. Buka tab Daftar dan masukkan username yang sama untuk mengatur password tanpa menghapus riwayat skormu.',
      });
    }

    if (!verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Username atau password tidak sesuai.' });
    }

    res.status(200).json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Save Quiz Session
router.post('/session', async (req, res) => {
  try {
    const { userId, quizType, totalScore, totalTime, questionsDetail } = req.body;
    const newSession = new Session({
      userId,
      quizType,
      totalScore,
      totalTime,
      questionsDetail,
    });
    await newSession.save();
    res.status(201).json({ success: true, session: newSession });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get Analytics for a User
router.get('/analytics/:userId', async (req, res) => {
  try {
    const sessions = await Session.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, sessions });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get All Data for Admin Dashboard
router.get('/admin/all-data', async (req, res) => {
  const { pin } = req.query;
  if (pin !== 'guru123') {
    return res.status(401).json({ error: 'PIN Admin salah atau tidak valid.' });
  }
  try {
    const users = await User.find({}, { passwordHash: 0 });
    const sessions = await Session.find({});
    res.status(200).json({ success: true, users, sessions });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Public Leaderboard API
router.get('/leaderboard', async (req, res) => {
  try {
    const users = await User.find({}, { passwordHash: 0 });
    const sessions = await Session.find({});

    const userMap = {};
    users.forEach((u) => {
      userMap[u._id] = { nama: u.nama, totalScore: 0, totalExams: 0 };
    });

    sessions.forEach((s) => {
      if (userMap[s.userId]) {
        userMap[s.userId].totalScore += s.totalScore;
        userMap[s.userId].totalExams += 1;
      }
    });

    const leaderboard = Object.values(userMap)
      .map((u) => ({
        nama: u.nama,
        totalExams: u.totalExams,
        averageScore: u.totalExams > 0 ? Math.round(u.totalScore / u.totalExams) : 0,
      }))
      .filter((u) => u.totalExams > 0);

    leaderboard.sort((a, b) => b.averageScore - a.averageScore);

    res.status(200).json({ success: true, leaderboard: leaderboard.slice(0, 10) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Reset Database API
router.delete('/admin/reset', async (req, res) => {
  const { pin } = req.query;
  if (pin !== 'guru123') {
    return res.status(401).json({ error: 'PIN Admin salah atau tidak valid.' });
  }
  try {
    await User.deleteMany({});
    await Session.deleteMany({});
    res.status(200).json({ success: true, message: 'Database reset successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
