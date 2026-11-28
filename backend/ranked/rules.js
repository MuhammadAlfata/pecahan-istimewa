const { createHash, randomInt, randomUUID } = require('node:crypto');

const DAY = 86400000;
const TIMEZONE = process.env.RANKED_TIMEZONE || 'Asia/Jakarta';
const RULE_VERSION = 1;
const GENERATOR_VERSION = 1;
const DEFAULT_SCORING = Object.freeze({ version: 1, correct: 10, wrong: 5 });
const CATEGORIES = { fractions: 'Pecahan Istimewa', speed: 'Hitung Cepat', divisibility: 'Aturan Pembagian' };
const TIERS = ['easy', 'medium', 'hard'];
const SPECS = {
  speed: [
    { max: 9, types: ['add', 'sub', 'mul'], negative: false },
    { max: 49, types: ['add', 'sub', 'mul', 'div'], negative: false },
    { max: 199, types: ['add', 'sub', 'mul', 'div'], negative: true },
  ],
  fractions: [
    { max: 100, types: ['fraction-percent', 'percent-fraction'], denominators: [2, 4, 5, 10, 20, 25, 50, 100] },
    { max: 25, types: ['fraction-decimal', 'decimal-fraction'], denominators: [8, 16, 20, 25] },
    { max: 125, types: ['fraction-percent', 'decimal-fraction'], denominators: [32, 40, 80, 125] },
  ],
  divisibility: [
    { digits: 3, types: [2, 5, 10] },
    { digits: 4, types: [3, 4, 6, 9] },
    { digits: 5, types: [7, 8, 11] },
  ],
};
const QUESTIONS_PER_ATTEMPT = 90;
const dateFormat = new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' });

function localDay(date) {
  const parts = Object.fromEntries(dateFormat.formatToParts(date).map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(parts.year, parts.month - 1, parts.day);
}

function midnight(day) {
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  let instant = day;
  for (let iteration = 0; iteration < 3; iteration++) {
    const parts = Object.fromEntries(clock.formatToParts(instant).map(({ type, value }) => [type, Number(value)]));
    const localClock = (parts.hour * 3600 + parts.minute * 60 + parts.second) * 1000;
    instant += day - localDay(instant) - localClock;
  }
  return new Date(instant);
}

function bounds(period, now = new Date()) {
  if (period === 'all') return {};
  const day = localDay(now);
  const local = new Date(day);
  if (period === 'weekly') {
    const monday = day - ((local.getUTCDay() + 6) % 7) * DAY;
    return { start: midnight(monday), end: midnight(monday + 7 * DAY) };
  }
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth();
  return { start: midnight(Date.UTC(year, month, 1)), end: midnight(Date.UTC(year, month + 1, 1)) };
}

function config(category, difficulty, durationSeconds = 60, maxAttempts = 3, scoring = DEFAULT_SCORING) {
  const tier = TIERS.indexOf(difficulty);
  const specification = SPECS[category]?.[tier];
  if (!specification) throw new RangeError('Invalid category or difficulty');
  const rules = {
    category, difficulty, specification, durationSeconds, scoring, maxAttempts, timezone: TIMEZONE,
    questionLimit: QUESTIONS_PER_ATTEMPT, generatorVersion: GENERATOR_VERSION, ruleVersion: RULE_VERSION,
  };
  return {
    ...rules,
    compatibility: createHash('sha256').update(JSON.stringify(rules)).digest('hex'),
  };
}

const number = (min, max) => randomInt(min, max + 1);
const signed = (n, enabled) => enabled && randomInt(2) === 0 ? -n : n;
const show = (n) => n < 0 ? `(${n})` : String(n);

function makeQuestion(challenge, index) {
  const spec = challenge.specification;
  const type = spec.types[index % spec.types.length];
  const tier = TIERS.indexOf(challenge.difficulty);
  if (challenge.category === 'speed') {
    let a = signed(number(1, spec.max), spec.negative);
    let b = signed(number(1, spec.max), spec.negative);
    if (type === 'sub' && !spec.negative && b > a) [a, b] = [b, a];
    if (type === 'mul' || type === 'div') {
      a = signed(number([2, 6, 11][tier], [9, 12, 26][tier]), spec.negative);
      b = signed(number([2, 3, 6][tier], [9, 10, 15][tier]), spec.negative);
    }
    const answer = { add: a + b, sub: a - b, mul: a * b, div: a }[type];
    if (type === 'div') a *= b;
    const symbol = { add: '+', sub: '−', mul: '×', div: '÷' }[type];
    return { prompt: `${a} ${symbol} ${show(b)} =`, format: 'integer', answer: [answer, 1] };
  }

  if (challenge.category === 'fractions') {
    const d = spec.denominators[number(0, spec.denominators.length - 1)];
    const n = number(1, tier === 0 ? d - 1 : 2 * d - 1);
    const decimal = String(n / d).replace('.', ',');
    const percent = String(n * 100 / d).replace('.', ',');
    if (type === 'fraction-percent') return { prompt: `Ubah ${n}/${d} ke persen.`, format: 'percent', answer: [n * 100, d] };
    if (type === 'fraction-decimal') return { prompt: `Ubah ${n}/${d} ke desimal.`, format: 'decimal', answer: [n, d] };
    if (type === 'decimal-fraction') return { prompt: `Ubah ${decimal} ke pecahan.`, format: 'fraction', answer: [n, d] };
    return { prompt: `Ubah ${percent}% ke pecahan.`, format: 'fraction', answer: [n, d] };
  }

  const min = 10 ** (spec.digits - 1);
  const max = 10 ** spec.digits - 1;
  const quotient = number(Math.ceil(min / type), Math.floor((max - type + 1) / type));
  const remainder = number(0, type - 1);
  return { prompt: `Berapa sisa dari ${quotient * type + remainder} ÷ ${type}?`, format: 'integer', answer: [remainder, 1] };
}

function generateQuestions(challenge) {
  const seen = new Set();
  const questions = [];
  for (let index = 0; index < challenge.questionLimit; index++) {
    let item;
    for (let retry = 0; retry < 180; retry++) {
      item = makeQuestion(challenge, index);
      if (!seen.has(item.prompt)) break;
    }
    if (seen.has(item.prompt)) break;
    seen.add(item.prompt);
    questions.push({ ...item, id: randomUUID() });
  }
  return questions;
}

function validateAnswer(raw, item) {
  if (typeof raw !== 'string' || raw.length > 40) return null;
  const input = raw.trim().replace('−', '-').replace(',', '.');
  let parsed;
  if (item.format === 'fraction') {
    const match = input.match(/^([+-]?\d{1,12})\s*\/\s*([+-]?\d{1,12})$/);
    if (!match || BigInt(match[2]) === 0n) return null;
    parsed = [BigInt(match[1]), BigInt(match[2])];
  } else {
    const normalized = item.format === 'percent' ? input.replace(/\s*%$/, '') : input;
    const re = item.format === 'integer' ? /^([+-]?)(\d{1,12})$/ : /^([+-]?)(\d{0,12})(?:\.(\d{1,12}))?$/;
    const match = normalized.match(re);
    if (!match || (!match[2] && !match[3])) return null;
    const [, sign, whole, decimals = ''] = match;
    parsed = [BigInt(`${whole}${decimals}`) * (sign === '-' ? -1n : 1n), 10n ** BigInt(decimals.length)];
  }
  return parsed[0] * BigInt(item.answer[1]) === parsed[1] * BigInt(item.answer[0]);
}

function metrics(answers, scoring, durationSeconds) {
  const count = answers.length;
  const correct = answers.filter((entry) => entry.correct).length;
  const wrong = count - correct;
  const timings = answers.map((entry) => entry.responseMs).sort((a, b) => a - b);
  return {
    score: Math.max(0, scoring.correct * correct - scoring.wrong * wrong),
    correct, wrong, count, accuracy: count ? 100 * correct / count : 0,
    averageMs: count ? timings.reduce((sum, value) => sum + value, 0) / count : null,
    medianMs: count ? (timings[Math.floor((count - 1) / 2)] + timings[Math.floor(count / 2)]) / 2 : null,
    correctPerMinute: 60 * correct / durationSeconds,
  };
}

module.exports = { TIMEZONE, CATEGORIES, TIERS, DEFAULT_SCORING, bounds, config, generateQuestions, validateAnswer, metrics };
