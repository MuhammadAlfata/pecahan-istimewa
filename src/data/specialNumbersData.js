// Data materi & generator soal Bilangan Khusus untuk persiapan TIU CPNS

export const PRIMES_100 = [
  2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97,
];

export const PRIME_SET = new Set(PRIMES_100);

export const PRIME_TRAPS = [
  { num: 51, factor: '3 × 17', note: '5 + 1 = 6 (habis dibagi 3)' },
  { num: 57, factor: '3 × 19', note: '5 + 7 = 12 (habis dibagi 3)' },
  { num: 87, factor: '3 × 29', note: '8 + 7 = 15 (habis dibagi 3)' },
  { num: 91, factor: '7 × 13', note: 'Sering dikira prima, padahal kelipatan 7' },
  { num: 93, factor: '3 × 31', note: '9 + 3 = 12 (habis dibagi 3)' },
];

export const SQUARES_25 = Array.from({ length: 25 }, (_, i) => {
  const n = i + 1;
  return { n, val: n * n };
});

export const CUBES_12 = Array.from({ length: 12 }, (_, i) => {
  const n = i + 1;
  return { n, val: n * n * n };
});

export const POWERS_2 = Array.from({ length: 10 }, (_, i) => {
  const n = i + 1;
  return { n, val: Math.pow(2, n) };
});

export const SPECIAL_SEQUENCES = [
  {
    id: 'fibonacci',
    title: 'Deret Fibonacci',
    rule: 'Setiap suku adalah jumlah 2 suku sebelumnya.',
    seq: [1, 1, 2, 3, 5, 8, 13, 21, 34, 55],
    tip: 'Di TIU CPNS, deret ini sering dimulai dari angka lain seperti 2, 3, 5, 8, 13, 21.',
  },
  {
    id: 'segitiga',
    title: 'Bilangan Segitiga (Deret Bertingkat)',
    rule: 'Selisih antar suku selalu bertambah 1 (+2, +3, +4, +5, ...).',
    seq: [1, 3, 6, 10, 15, 21, 28, 36, 45, 55],
    tip: 'Pola loncatan bertingkat paling sering muncul di soal deret angka CPNS.',
  },
  {
    id: 'pangkat2',
    title: 'Pangkat 2 (2¹ sampai 2¹⁰)',
    rule: 'Setiap suku dikalikan 2 dari suku sebelumnya.',
    seq: [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024],
    tip: 'Hafal 2¹⁰ = 1024 sangat mempercepat soal eksponen dan perbandingan kuantitatif.',
  },
  {
    id: 'pythagoras',
    title: 'Tripel Pythagoras Dasar',
    rule: 'Pasangan sisi segitiga siku-siku yang sering keluar di soal jarak/arah TIU.',
    seq: ['3-4-5', '5-12-13', '7-24-25', '8-15-17', '9-40-41'],
    tip: 'Kelipatannya juga berlaku, misalnya 6-8-10 atau 9-12-15.',
  },
];

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function findSmallestFactor(n) {
  for (let d = 2; d * d <= n; d++) {
    if (n % d === 0) return d;
  }
  return n;
}

export function generateSpecialNumberQuestion(
  categories = ['prime', 'parity', 'squareCube', 'sequence', 'nthTerm']
) {
  const active = categories.length
    ? categories
    : ['prime', 'parity', 'squareCube', 'sequence', 'nthTerm'];
  const cat = active[Math.floor(Math.random() * active.length)];

  // 0. Suku ke-n (Barisan Aritmatika & Geometri)
  if (cat === 'nthTerm') {
    const isGeo = Math.random() < 0.35;
    if (isGeo) {
      const a = randInt(1, 5);
      const r = randInt(2, 3);
      const n = r === 2 ? randInt(5, 8) : randInt(4, 6);
      const ans = a * Math.pow(r, n - 1);
      const preview = [a, a * r, a * r * r, a * r * r * r];
      const opts = new Set([ans]);
      const candidates = [ans * r, Math.max(2, Math.round(ans / r)), ans + a * r, ans - a];
      candidates.forEach((c) => {
        if (opts.size < 4 && c > 0 && c !== ans) opts.add(c);
      });
      while (opts.size < 4) opts.add(ans + randInt(2, 20));
      return {
        category: 'nthTerm',
        prompt: `Tentukan suku ke-${n} (U${n}) dari barisan geometri:`,
        display: `${preview.join(', ')}, ...`,
        options: [...opts].sort(() => Math.random() - 0.5).map(String),
        answer: String(ans),
        proof: `a = ${a}, rasio r = ${r}. U${n} = ${a} × ${r}^(${n} − 1) = ${a} × ${Math.pow(r, n - 1)} = ${ans}.`,
        text: `U${n} dari ${preview.join(', ')}, ...`,
      };
    }

    const a = randInt(2, 15);
    const b = randInt(2, 9);
    const n = randInt(8, 20);
    const ans = a + (n - 1) * b;
    const preview = [a, a + b, a + 2 * b, a + 3 * b];
    const opts = new Set([ans]);
    [ans + b, ans - b, ans + 2 * b, a + n * b].forEach((c) => {
      if (opts.size < 4 && c > 0 && c !== ans) opts.add(c);
    });
    while (opts.size < 4) opts.add(ans + randInt(1, 12));
    return {
      category: 'nthTerm',
      prompt: `Tentukan suku ke-${n} (U${n}) dari barisan aritmatika:`,
      display: `${preview.join(', ')}, ...`,
      options: [...opts].sort(() => Math.random() - 0.5).map(String),
      answer: String(ans),
      proof: `a = ${a}, beda b = ${b}. U${n} = ${a} + (${n} − 1) × ${b} = ${a} + ${(n - 1) * b} = ${ans}.`,
      text: `U${n} dari ${preview.join(', ')}, ...`,
    };
  }

  // 1. Bilangan Prima vs Komposit
  if (cat === 'prime') {
    const pickPrime = Math.random() < 0.45;
    let num;
    if (pickPrime) {
      num = PRIMES_100[Math.floor(Math.random() * PRIMES_100.length)];
    } else {
      const traps = [1, 9, 15, 21, 27, 33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 91, 93, 99];
      num = traps[Math.floor(Math.random() * traps.length)];
    }
    const isPrime = PRIME_SET.has(num);
    const factor = num > 1 ? findSmallestFactor(num) : 1;
    const proof =
      num === 1
        ? '1 bukan bilangan prima karena hanya memiliki 1 faktor (syarat prima: tepat 2 faktor).'
        : isPrime
          ? `${num} hanya habis dibagi 1 dan ${num} sendiri, sehingga merupakan bilangan prima.`
          : `${num} bukan prima karena habis dibagi ${factor} (${factor} × ${num / factor} = ${num}).`;

    return {
      category: 'prime',
      prompt: 'Apakah bilangan ini prima?',
      display: String(num),
      options: ['Prima', 'Bukan Prima'],
      answer: isPrime ? 'Prima' : 'Bukan Prima',
      proof,
      text: `Apakah ${num} bilangan prima?`,
    };
  }

  // 2. Paritas Ganjil / Genap (Operasi Tanpa Menghitung Penuh)
  if (cat === 'parity') {
    const a = randInt(111, 989);
    const b = randInt(111, 989);
    const ops = ['+', '×'];
    const op = ops[Math.floor(Math.random() * ops.length)];
    const res = op === '+' ? a + b : a * b;
    const isEven = res % 2 === 0;
    const pA = a % 2 === 0 ? 'Genap' : 'Ganjil';
    const pB = b % 2 === 0 ? 'Genap' : 'Ganjil';

    return {
      category: 'parity',
      prompt: 'Tanpa menghitung penuh, hasilnya ganjil atau genap?',
      display: `${a} ${op} ${b}`,
      options: ['Ganjil', 'Genap'],
      answer: isEven ? 'Genap' : 'Ganjil',
      proof: `${a} (${pA}) ${op} ${b} (${pB}) selalu menghasilkan bilangan ${isEven ? 'Genap' : 'Ganjil'}.`,
      text: `Paritas dari ${a} ${op} ${b}`,
    };
  }

  // 3. Kuadrat & Kubik (Pilihan Ganda Cepat)
  if (cat === 'squareCube') {
    const isCube = Math.random() < 0.35;
    if (isCube) {
      const item = CUBES_12[randInt(2, 9)]; // 3^3 sampai 10^3
      const distractors = new Set([item.val]);
      while (distractors.size < 4) {
        const offset = randInt(-3, 3) * 10 + randInt(-5, 5);
        const cand = Math.max(8, item.val + offset);
        if (cand !== item.val) distractors.add(cand);
      }
      const options = [...distractors].sort(() => Math.random() - 0.5).map(String);
      return {
        category: 'squareCube',
        prompt: 'Berapa hasil pangkat tiga berikut?',
        display: `${item.n}³`,
        options,
        answer: String(item.val),
        proof: `${item.n}³ = ${item.n} × ${item.n} × ${item.n} = ${item.val}.`,
        text: `${item.n}³ =`,
      };
    }

    const item = SQUARES_25[randInt(10, 24)]; // 11^2 sampai 25^2
    const distractors = new Set([item.val]);
    while (distractors.size < 4) {
      const delta = [-20, -10, -4, 4, 10, 20][Math.floor(Math.random() * 6)];
      const cand = Math.max(100, item.val + delta);
      if (cand !== item.val) distractors.add(cand);
    }
    const options = [...distractors].sort(() => Math.random() - 0.5).map(String);
    return {
      category: 'squareCube',
      prompt: 'Berapa hasil kuadrat berikut?',
      display: `${item.n}²`,
      options,
      answer: String(item.val),
      proof: `${item.n}² = ${item.n} × ${item.n} = ${item.val}.`,
      text: `${item.n}² =`,
    };
  }

  // 4. Deret Bilangan Khusus (Fibonacci / Segitiga / Prima / Kuadrat)
  const seqTypes = [
    {
      name: 'Fibonacci',
      seq: [2, 3, 5, 8, 13, 21, 34, 55],
      proof: 'Pola Fibonacci: tiap angka adalah jumlah 2 angka sebelumnya.',
    },
    {
      name: 'Bilangan Segitiga',
      seq: [1, 3, 6, 10, 15, 21, 28, 36, 45],
      proof: 'Pola Bilangan Segitiga: selisih bertambah 1 tiap langkah (+2, +3, +4, ...).',
    },
    {
      name: 'Bilangan Prima',
      seq: [7, 11, 13, 17, 19, 23, 29, 31, 37],
      proof: 'Pola deret Bilangan Prima berurutan.',
    },
    {
      name: 'Bilangan Kuadrat',
      seq: [9, 16, 25, 36, 49, 64, 81, 100, 121],
      proof: 'Pola Bilangan Kuadrat berurutan (3², 4², 5², ...).',
    },
  ];
  const picked = seqTypes[Math.floor(Math.random() * seqTypes.length)];
  const startIdx = randInt(0, picked.seq.length - 5);
  const shown = picked.seq.slice(startIdx, startIdx + 4);
  const answerVal = picked.seq[startIdx + 4];
  const opts = new Set([answerVal]);
  while (opts.size < 4) {
    const cand = Math.max(2, answerVal + randInt(-6, 6));
    if (cand !== answerVal) opts.add(cand);
  }
  return {
    category: 'sequence',
    prompt: 'Angka berikutnya pada deret ini adalah...',
    display: `${shown.join(', ')}, ...`,
    options: [...opts].sort(() => Math.random() - 0.5).map(String),
    answer: String(answerVal),
    proof: `${picked.proof} Maka suku berikutnya adalah ${answerVal}.`,
    text: `Deret ${shown.join(', ')}, ...`,
  };
}
