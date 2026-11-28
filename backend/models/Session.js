const mongoose = require('mongoose');

const questionDetailSchema = new mongoose.Schema({
  question: String,
  userAnswer: String,
  correctAnswer: String,
  isCorrect: Boolean,
  timeTakenMs: Number,
  // Telemetri diagnostik komprehensif
  op: { type: String, default: null }, // 'add' | 'sub' | 'mul' | 'div'
  numA: { type: Number, default: null },
  numB: { type: Number, default: null },
  placeValueLevel: { type: String, default: null }, // 'satuan' | 'puluhan' | 'ratusan'
  hasCarryOrBorrow: { type: Boolean, default: false },
  errorType: { type: String, default: null }, // 'timeout' | 'conceptual' | 'near_miss' | null
  sessionIndex: { type: Number, default: 0 },
});

const sessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  quizType: { type: String, required: true },
  totalScore: { type: Number, required: true },
  totalTime: { type: Number, required: true }, // in milliseconds
  questionsDetail: [questionDetailSchema],
  assessmentMode: { type: String, default: 'personal' },
  schemaVersion: { type: Number, default: 1 },
  verification: { type: String, default: 'legacy-unverified' },
  createdAt: { type: Date, default: Date.now }
});

sessionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Session', sessionSchema);
