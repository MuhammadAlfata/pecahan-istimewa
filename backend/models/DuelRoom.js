const mongoose = require('mongoose');

const playerStateSchema = new mongoose.Schema(
  {
    name: { type: String, default: '' },
    score: { type: Number, default: 0 },
    correct: { type: Number, default: 0 },
    answered: { type: Number, default: 0 },
    totalTimeMs: { type: Number, default: 0 },
    finished: { type: Boolean, default: false },
  },
  { _id: false }
);

const duelRoomSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, index: true },
  topic: { type: String, default: 'speedMath' },
  questionCount: { type: Number, default: 10 },
  status: { type: String, enum: ['waiting', 'playing', 'finished'], default: 'waiting' },
  questions: { type: Array, default: [] },
  host: { type: playerStateSchema, default: () => ({}) },
  guest: { type: playerStateSchema, default: () => ({}) },
  // -100 (Host menang penuh) sampai +100 (Guest menang penuh), 0 = tengah
  tugPosition: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now, expires: 7200 },
});

module.exports = mongoose.model('DuelRoom', duelRoomSchema);
