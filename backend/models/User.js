const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  nama: { type: String, required: true },
  passwordHash: { type: String, default: null },
  role: { type: String, enum: ['student', 'teacher', 'admin'], default: 'student' },
  publicName: { type: String, default: '' },
  leaderboardVisible: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('User', userSchema);
