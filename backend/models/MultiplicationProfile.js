const mongoose = require('mongoose');

const orientationStatSchema = new mongoose.Schema(
  {
    attempts: { type: Number, default: 0 },
    correct: { type: Number, default: 0 },
  },
  { _id: false }
);

const factProfileSchema = new mongoose.Schema(
  {
    canonicalId: { type: String, required: true },
    a: { type: Number, required: true },
    b: { type: Number, required: true },
    totalAttempts: { type: Number, default: 0 },
    correctAttempts: { type: Number, default: 0 },
    incorrectAttempts: { type: Number, default: 0 },
    recentHistory: { type: [Boolean], default: [] },
    correctTimesMs: { type: [Number], default: [] },
    recentAccuracy: { type: Number, default: 0 },
    avgCorrectTimeMs: { type: Number, default: 0 },
    medianCorrectTimeMs: { type: Number, default: 0 },
    consecutiveCorrect: { type: Number, default: 0 },
    consecutiveIncorrect: { type: Number, default: 0 },
    masteryScore: { type: Number, default: 0 },
    masteryStatus: {
      type: String,
      enum: ['unpractised', 'struggling', 'learning', 'mastered'],
      default: 'unpractised',
    },
    firstPractisedAt: { type: Date, default: null },
    lastPractisedAt: { type: Date, default: null },
    nextReviewAt: { type: Date, default: null },
    reviewIntervalHours: { type: Number, default: 0.5 },
    successfulReviews: { type: Number, default: 0 },
    sessionIds: { type: [String], default: [] },
    orientations: {
      forward: { type: orientationStatSchema, default: () => ({}) },
      reverse: { type: orientationStatSchema, default: () => ({}) },
    },
  },
  { _id: false }
);

const attemptRecordSchema = new mongoose.Schema(
  {
    canonicalId: { type: String, required: true },
    a: { type: Number, required: true },
    b: { type: Number, required: true },
    question: { type: String, required: true },
    submittedAnswer: { type: String, default: '' },
    correctAnswer: { type: String, required: true },
    isCorrect: { type: Boolean, required: true },
    responseTimeMs: { type: Number, default: 0 },
    assisted: { type: Boolean, default: false },
    sessionId: { type: String, default: '' },
    mode: { type: String, default: 'adaptive' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const multiplicationProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  facts: { type: Map, of: factProfileSchema, default: () => new Map() },
  attempts: { type: [attemptRecordSchema], default: [] },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('MultiplicationProfile', multiplicationProfileSchema);
