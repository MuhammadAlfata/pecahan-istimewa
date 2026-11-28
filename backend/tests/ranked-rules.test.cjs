const test = require('node:test');
const assert = require('node:assert/strict');
const { CATEGORIES, TIERS, bounds, config, generateQuestions, validateAnswer, metrics } = require('../ranked/rules');

test('Jakarta weeks and months bracket local midnight', () => {
  assert.equal(bounds('weekly', new Date('2026-11-22T16:59:59Z')).end.toISOString(), '2026-11-22T17:00:00.000Z');
  assert.equal(bounds('weekly', new Date('2026-11-22T17:00:00Z')).start.toISOString(), '2026-11-22T17:00:00.000Z');
  assert.equal(bounds('monthly', new Date('2026-11-30T17:00:00Z')).start.toISOString(), '2026-11-30T17:00:00.000Z');
  assert.notEqual(config('speed', 'easy').compatibility, config('speed', 'easy', 61).compatibility);
  assert.notEqual(config('speed', 'easy').compatibility, config('speed', 'easy', 60, 4).compatibility);
  assert.notEqual(config('speed', 'easy').compatibility, config('speed', 'easy', 60, 3, { version: 2, correct: 10, wrong: 5 }).compatibility);
  assert.notEqual(config('speed', 'easy').compatibility, config('speed', 'medium').compatibility);
});

test('exact answers accept equivalent fractions, decimal comma, percentages and signed integers', () => {
  const expected = [
    ['2/4', 'fraction', [1, 2], true], ['-2/-4', 'fraction', [1, 2], true], ['2/0', 'fraction', [1, 2], null],
    ['0,1250', 'decimal', [1, 8], true], ['.125', 'decimal', [1, 8], true], ['0.13', 'decimal', [1, 8], false],
    ['12,5 %', 'percent', [100, 8], true], ['−12', 'integer', [-12, 1], true], ['12.0', 'integer', [12, 1], null],
    ['15 kg', 'integer', [15, 1], null], ['Infinity', 'decimal', [1, 1], null],
  ];
  expected.forEach(([raw, format, answer, valid]) => assert.equal(validateAnswer(raw, { format, answer }), valid, raw));
});

test('scoring uses one final floor and separate performance measures', () => {
  const scoreRules = { correct: 10, wrong: 5 };
  const correct = { correct: true, responseMs: 1030 };
  const wrong = { correct: false, responseMs: 970 };
  assert.equal(metrics([], scoreRules, 60).accuracy, 0);
  assert.equal(metrics([], scoreRules, 60).medianMs, null);
  assert.equal(metrics([wrong, wrong], scoreRules, 60).score, 0);
  assert.equal(metrics([correct, correct], scoreRules, 60).score, 20);
  assert.deepEqual(metrics([correct, wrong], scoreRules, 60), metrics([wrong, correct], scoreRules, 60));
  assert.deepEqual(metrics([correct, wrong], scoreRules, 60), {
    score: 5, correct: 1, wrong: 1, count: 2, accuracy: 50, averageMs: 1000, medianMs: 1000, correctPerMinute: 1,
  });
});

test('450 sequences have unique prompts, balanced prefixes and independently checked answers', () => {
  for (const category of Object.keys(CATEGORIES)) {
    for (const difficulty of TIERS) {
      const challenge = config(category, difficulty);
      for (let trial = 0; trial < 50; trial++) {
        const items = generateQuestions(challenge);
        assert.equal(items.length, 90, `${category} ${difficulty}`);
        assert.equal(new Set(items.map(({ prompt }) => prompt)).size, items.length);
        assert.equal(new Set(items.map(({ id }) => id)).size, items.length);
        for (const [index, item] of items.entries()) {
          const type = challenge.specification.types[index % challenge.specification.types.length];
          const [n, d] = item.answer;
          if (category === 'speed') {
            const [, left, symbol, right] = item.prompt.match(/^(-?\d+) (.) \(?(-?\d+)\)? =$/u);
            const a = +left;
            const b = +right;
            assert.equal(symbol, { add: '+', sub: '−', mul: '×', div: '÷' }[type]);
            assert.equal(n, { '+': a + b, '−': a - b, '×': a * b, '÷': a / b }[symbol]);
            if (difficulty !== 'hard') assert.ok(a > 0 && b > 0);
          } else if (category === 'divisibility') {
            const [, value, divisor] = item.prompt.match(/(\d+) ÷ (\d+)/u);
            assert.equal(+divisor, type);
            assert.equal(value.length, challenge.specification.digits);
            assert.equal(n, +value % +divisor);
          } else {
            const [, source] = item.prompt.match(/^Ubah (\S+) ke /u);
            if (type.startsWith('fraction-')) {
              const [a, b] = source.split('/').map(Number);
              assert.equal(n / d, type.endsWith('percent') ? a * 100 / b : a / b);
            } else {
              const value = Number(source.replace(',', '.').replace('%', ''));
              assert.equal(Math.abs(n / d - value / (type === 'percent-fraction' ? 100 : 1)) < 1e-12, true);
            }
          }
        }
      }
    }
  }
});

test('binary guessing remains advantageous with +10/−5; balanced remainder cycles reduce that advantage', () => {
  const expected = (options) => 10 / options - 5 * (1 - 1 / options);
  assert.equal(expected(2), 2.5);
  assert.ok(config('divisibility', 'easy').specification.types.map(expected).reduce((a, b) => a + b, 0) < 0);
});

test('guessing simulation compares binary and remainder submissions with the actual score function', (t) => {
  let binaryTotal = 0;
  let remainderTotal = 0;
  const trials = 300;
  let state = 1289;
  const pick = (n) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor(state / 2 ** 32 * n);
  };
  for (let trial = 0; trial < trials; trial++) {
    const challenge = config('divisibility', 'easy');
    const items = generateQuestions(challenge);
    const rows = items.map((item, index) => ({
      correct: pick(challenge.specification.types[index % 3]) === item.answer[0], responseMs: 1000,
    }));
    const binary = items.map((item) => ({ correct: pick(2) === Number(item.answer[0] === 0), responseMs: 1000 }));
    remainderTotal += metrics(rows, challenge.scoring, 60).score;
    binaryTotal += metrics(binary, challenge.scoring, 60).score;
  }
  t.diagnostic(`Mean floored score for 90 guesses over ${trials} trials: binary ${(binaryTotal / trials).toFixed(1)}, remainder ${(remainderTotal / trials).toFixed(1)}.`);
  assert.ok(binaryTotal / trials > 180);
  assert.ok(remainderTotal / trials < 20);
});
