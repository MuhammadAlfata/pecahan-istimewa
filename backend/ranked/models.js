const mongoose = require('mongoose');
const { Schema } = mongoose;
const audit = new Schema({
  at: { type: Date, required: true },
  actor: { type: Schema.Types.ObjectId, required: true },
  action: { type: String, required: true },
  reason: { type: String, required: true },
}, { _id: false });

const challengeSchema = new Schema({
  _id: String,
  title: String,
  category: String,
  difficulty: String,
  durationSeconds: Number,
  maxAttempts: Number,
  questionLimit: Number,
  specification: Schema.Types.Mixed,
  scoring: Schema.Types.Mixed,
  generatorVersion: Number,
  ruleVersion: Number,
  timezone: String,
  compatibility: String,
  voidedAt: Date,
  startsAt: Date,
  endsAt: Date,
  status: { type: String, enum: ['scheduled', 'open', 'closed'] },
  audit: [audit],
}, { versionKey: false });
challengeSchema.index({ startsAt: 1, endsAt: 1, category: 1, difficulty: 1 });

const question = new Schema({
  id: String, prompt: String, format: String, answer: [Number],
}, { _id: false });
const answer = new Schema({
  questionId: String, correct: Boolean, responseMs: Number, receivedAt: Date,
}, { _id: false });

const attemptSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, required: true },
  challengeId: { type: String, required: true },
  compatibility: { type: String, required: true },
  slot: Number,
  startKeys: [String],
  state: { type: String, enum: ['created', 'active', 'completed', 'expired', 'abandoned', 'under-review', 'invalidated'] },
  integrity: { type: String, enum: ['verified', 'pending-review', 'flagged', 'invalidated', 'legacy-unverified'] },
  startedAt: Date,
  expiresAt: Date,
  issuedAt: Date,
  finalizedAt: Date,
  questions: [question],
  answers: [answer],
  result: Schema.Types.Mixed,
  scoring: Schema.Types.Mixed,
  durationSeconds: Number,
  signals: [String],
  audit: [audit],
}, { versionKey: false });
attemptSchema.index({ userId: 1, challengeId: 1, startKeys: 1 }, { unique: true });
attemptSchema.index({ userId: 1, challengeId: 1, slot: 1 }, {
  unique: true, partialFilterExpression: { slot: { $exists: true } },
});
attemptSchema.index({ userId: 1, challengeId: 1, state: 1 }, {
  unique: true, partialFilterExpression: { state: 'active' },
});
attemptSchema.index({ state: 1, expiresAt: 1, compatibility: 1 });
attemptSchema.index({ compatibility: 1, integrity: 1, startedAt: 1, userId: 1 });
attemptSchema.index({ challengeId: 1, integrity: 1 });

const eventSchema = new Schema({
  attemptId: { type: Schema.Types.ObjectId, required: true },
  userId: { type: Schema.Types.ObjectId, required: true },
  code: String,
  createdAt: { type: Date, default: Date.now, expires: 30 * 86400 },
}, { versionKey: false });
eventSchema.index({ attemptId: 1, code: 1 }, { unique: true });

module.exports = {
  Challenge: mongoose.model('RankedChallenge', challengeSchema),
  Attempt: mongoose.model('RankedAttempt', attemptSchema),
  IntegrityEvent: mongoose.model('IntegrityEvent', eventSchema),
};
