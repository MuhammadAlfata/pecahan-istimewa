const mongoose = require('mongoose');

const playerStateSchema = new mongoose.Schema(
  {
    name: { type: String, default: '' },
    score: { type: Number, default: 0 },
    correct: { type: Number, default: 0 },
    answered: { type: Number, default: 0 },
    totalTimeMs: { type: Number, default: 0 },
    finished: { type: Boolean, default: false },
    finishedAt: { type: Date, default: null },
  },
  { _id: false }
);

const duelRoomSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, index: true },
  topic: { type: String, default: 'speedMath' },
  ops: { type: [String], default: ['add', 'sub', 'mul', 'div'] },
  durationSec: { type: Number, default: 120 }, // 0 = tanpa batas waktu
  questionCount: { type: Number, default: 10 },
  status: {
    type: String,
    enum: ['waiting', 'playing', 'finished', 'closed'],
    default: 'waiting',
  },
  questions: { type: Array, default: [] },
  host: { type: playerStateSchema, default: () => ({}) },
  guest: { type: playerStateSchema, default: () => ({}) },
  // -100 (Host/Biru menang penuh) sampai +100 (Guest/Merah menang penuh)
  tugPosition: { type: Number, default: 0 },
  winnerRole: { type: String, default: null }, // 'host' | 'guest' | 'draw'
  winnerName: { type: String, default: '' },
  winReason: { type: String, default: '' },
  startedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('DuelRoom', duelRoomSchema);
