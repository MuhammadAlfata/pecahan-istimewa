const crypto = require('node:crypto');
const mongoose = require('mongoose');
const User = require('./models/User');

const schema = new mongoose.Schema({
  _id: String,
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});
const AuthSession = mongoose.model('AuthSession', schema);
const counterSchema = new mongoose.Schema({
  _id: String,
  count: Number,
  expiresAt: { type: Date, expires: 0 },
});
const Counter = mongoose.model('RateCounter', counterSchema);
const COOKIE = 'math_master_session';
const LIFETIME = 7 * 86400000;
const options = { path: '/', httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' };
const digest = (token) => crypto.createHash('sha256').update(token).digest('hex');

async function issueSession(req, res, user) {
  if (req.authSessionId) await AuthSession.deleteOne({ _id: req.authSessionId });
  const token = crypto.randomBytes(32).toString('hex');
  await AuthSession.create({ _id: digest(token), userId: user._id, expiresAt: new Date(Date.now() + LIFETIME) });
  res.cookie(COOKIE, token, { ...options, maxAge: LIFETIME });
}

async function loadSession(req, res, next) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)math_master_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  if (token) {
    const session = await AuthSession.findOne({ _id: digest(token), expiresAt: { $gt: new Date() } }).lean();
    if (session) {
      req.authSessionId = session._id;
      req.user = await User.findById(session.userId).select('-passwordHash').lean();
    }
  }
  next();
}

async function logout(req, res) {
  if (req.authSessionId) await AuthSession.deleteOne({ _id: req.authSessionId });
  res.clearCookie(COOKIE, options).json({ success: true });
}

function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Masuk dulu untuk melanjutkan.' });
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Masuk dulu untuk melanjutkan.' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Akses tidak tersedia.' });
    next();
  };
}

function rateLimit(scope, limit, identity) {
  return async (req, res, next) => {
    const bucket = Math.floor(Date.now() / 60000);
    const key = digest(`${scope}:${identity(req)}:${bucket}`);
    let counter;
    try {
      counter = await Counter.findOneAndUpdate({ _id: key }, {
        $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((bucket + 2) * 60000) },
      }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: false });
    } catch (error) {
      if (error.code !== 11000) throw error;
      counter = await Counter.findOneAndUpdate({ _id: key }, { $inc: { count: 1 } }, { returnDocument: 'after' });
    }
    if (counter.count > limit) return res.status(429).json({ error: 'Terlalu banyak permintaan. Coba lagi sebentar.' });
    next();
  };
}

module.exports = { issueSession, loadSession, logout, requireUser, requireRole, rateLimit };
