export const FRACTIONS = [
  { fraction: '1/2', num: '1', den: '2', decimalValue: 0.5, decimalDisplay: '0.5', percentDisplay: '50%', accepted: ['0.5', '0,5'] },
  { fraction: '3/2', num: '3', den: '2', decimalValue: 1.5, decimalDisplay: '1.5', percentDisplay: '150%', accepted: ['1.5', '1,5'] },
  { fraction: '5/2', num: '5', den: '2', decimalValue: 2.5, decimalDisplay: '2.5', percentDisplay: '250%', accepted: ['2.5', '2,5'] },
  { fraction: '7/2', num: '7', den: '2', decimalValue: 3.5, decimalDisplay: '3.5', percentDisplay: '350%', accepted: ['3.5', '3,5'] },

  { fraction: '1/3', num: '1', den: '3', decimalValue: 1 / 3, decimalDisplay: '0.333...', percentDisplay: '33.3%', accepted: ['0.33', '0.333', '0.3333', '0.33333', '0,33', '0,333', '0,3333', '0,33333'] },
  { fraction: '2/3', num: '2', den: '3', decimalValue: 2 / 3, decimalDisplay: '0.666...', percentDisplay: '66.7%', accepted: ['0.66', '0.667', '0.666', '0.6667', '0,66', '0,667', '0,666', '0,6667'] },
  { fraction: '4/3', num: '4', den: '3', decimalValue: 4 / 3, decimalDisplay: '1.333...', percentDisplay: '133.3%', accepted: ['1.33', '1.333', '1.3333', '1,33', '1,333', '1,3333'] },

  { fraction: '1/4', num: '1', den: '4', decimalValue: 0.25, decimalDisplay: '0.25', percentDisplay: '25%', accepted: ['0.25', '0,25'] },
  { fraction: '3/4', num: '3', den: '4', decimalValue: 0.75, decimalDisplay: '0.75', percentDisplay: '75%', accepted: ['0.75', '0.750', '0,75', '0,750'] },

  { fraction: '1/5', num: '1', den: '5', decimalValue: 0.2, decimalDisplay: '0.2', percentDisplay: '20%', accepted: ['0.2', '0.20', '0,2', '0,20'] },
  { fraction: '3/5', num: '3', den: '5', decimalValue: 0.6, decimalDisplay: '0.6', percentDisplay: '60%', accepted: ['0.6', '0.60', '0,6', '0,60'] },
  { fraction: '4/5', num: '4', den: '5', decimalValue: 0.8, decimalDisplay: '0.8', percentDisplay: '80%', accepted: ['0.8', '0.80', '0,8', '0,80'] },

  { fraction: '1/8', num: '1', den: '8', decimalValue: 0.125, decimalDisplay: '0.125', percentDisplay: '12.5%', accepted: ['0.125', '0.12', '0.13', '0,125', '0,12', '0,13'] },
  { fraction: '2/8', num: '2', den: '8', decimalValue: 0.25, decimalDisplay: '0.25', percentDisplay: '25%', accepted: ['0.25', '0,25'] },
  { fraction: '3/8', num: '3', den: '8', decimalValue: 0.375, decimalDisplay: '0.375', percentDisplay: '37.5%', accepted: ['0.375', '0.38', '0,375', '0,38'] },
  { fraction: '5/8', num: '5', den: '8', decimalValue: 0.625, decimalDisplay: '0.625', percentDisplay: '62.5%', accepted: ['0.625', '0.63', '0,625', '0,63'] },
  { fraction: '7/8', num: '7', den: '8', decimalValue: 0.875, decimalDisplay: '0.875', percentDisplay: '87.5%', accepted: ['0.875', '0.88', '0,875', '0,88'] },

  { fraction: '1/9', num: '1', den: '9', decimalValue: 1 / 9, decimalDisplay: '0.111...', percentDisplay: '11.1%', accepted: ['0.11', '0.111', '0.1111', '0.11111', '0,11', '0,111', '0,1111', '0,11111'] },
  { fraction: '2/9', num: '2', den: '9', decimalValue: 2 / 9, decimalDisplay: '0.222...', percentDisplay: '22.2%', accepted: ['0.22', '0.222', '0.2222', '0.22222', '0,22', '0,222', '0,2222', '0,22222'] },
  { fraction: '3/9', num: '3', den: '9', decimalValue: 3 / 9, decimalDisplay: '0.333...', percentDisplay: '33.3%', accepted: ['0.33', '0.333', '0.3333', '0.33333', '0,33', '0,333', '0,3333', '0,33333'] },
  { fraction: '4/9', num: '4', den: '9', decimalValue: 4 / 9, decimalDisplay: '0.444...', percentDisplay: '44.4%', accepted: ['0.44', '0.444', '0.4444', '0.44444', '0,44', '0,444', '0,4444', '0,44444'] },
];

export const DENOMINATORS = ['2', '3', '4', '5', '8', '9'];

export const QUIZ_TYPES = [
  { id: 'random', label: 'Acak semua' },
  { id: 'fractionToDecimal', label: 'Pecahan ke desimal' },
  { id: 'fractionToPercent', label: 'Pecahan ke persen' },
  { id: 'decimalToFraction', label: 'Desimal ke pecahan' },
  { id: 'percentToFraction', label: 'Persen ke pecahan' },
];

// Materi lengkap Teknik Penjumlahan Mental (Luar Kepala)
export const MENTAL_ADDITION_LESSON = {
  title: 'Teknik Penjumlahan Mental (Luar Kepala)',
  subtitle:
    'Jumlahkan angka dari kiri ke kanan dengan memecah ratusan, puluhan, dan satuan seperti menghitung lembar uang.',
  sourceTitle: 'TEKNIK PENJUMLAHAN AJAIB LUAR KEPALA TERCEPAT DI DUNIA PART 3!!! - Gudang Belajar',
  sourceUrl: 'https://www.youtube.com/watch?v=tRTtKpptrrY',
  principles: [
    {
      id: 'kelipatan-10',
      number: '01',
      title: 'Kelipatan 10',
      description:
        'Otak memproses penjumlahan lebih cepat pada angka bulat kelipatan 10 (puluhan/ratusan), serupa dengan mekanisme menghitung uang seperti 20 + 60 = 80 atau 100 + 20 + 60 = 180.',
    },
    {
      id: 'dekomposisi',
      number: '02',
      title: 'Dekomposisi Nilai Tempat',
      description:
        'Pecah setiap bilangan menjadi ratusan, puluhan, dan satuan sebelum dijumlahkan.',
    },
    {
      id: 'kiri-ke-kanan',
      number: '03',
      title: 'Arah Pengerjaan (Kiri ke Kanan)',
      description:
        'Berbeda dengan metode bersusun konvensional (kanan ke kiri), penjumlahan mental dikerjakan dari nilai tempat terbesar ke terkecil, seperti arah membaca.',
    },
  ],
  patterns: [
    {
      id: 'puluhan-satuan-tanpa',
      category: 'Puluhan + Satuan (Tanpa Menyimpan)',
      group: 'tanpa-menyimpan',
      a: 52,
      b: 7,
      problem: '52 + 7',
      process: '50 + (2 + 7) = 50 + 9',
      result: 59,
      rangeHint: 50,
    },
    {
      id: 'puluhan-satuan-simpan',
      category: 'Puluhan + Satuan (Menyimpan)',
      group: 'menyimpan',
      a: 38,
      b: 9,
      problem: '38 + 9',
      process: '30 + (8 + 9) = 30 + 17 = 30 + 10 + 7',
      result: 47,
      rangeHint: 50,
    },
    {
      id: 'puluhan-puluhan-tanpa',
      category: 'Puluhan + Puluhan (Tanpa Menyimpan)',
      group: 'tanpa-menyimpan',
      a: 53,
      b: 31,
      problem: '53 + 31',
      process: '(50 + 30) + (3 + 1) = 80 + 4',
      result: 84,
      rangeHint: 100,
    },
    {
      id: 'puluhan-puluhan-simpan',
      category: 'Puluhan + Puluhan (Menyimpan)',
      group: 'menyimpan',
      a: 86,
      b: 68,
      problem: '86 + 68',
      process: '(80 + 60) + (6 + 8) = 140 + 14 = 140 + 10 + 4',
      result: 154,
      rangeHint: 100,
    },
    {
      id: 'ratusan-puluhan-sederhana',
      category: 'Ratusan + Puluhan (Sederhana)',
      group: 'tanpa-menyimpan',
      a: 750,
      b: 43,
      problem: '750 + 43',
      process: '700 + (50 + 40) + 3 = 700 + 90 + 3',
      result: 793,
      rangeHint: 1000,
    },
    {
      id: 'ratusan-puluhan-simpan',
      category: 'Ratusan + Puluhan (Menyimpan)',
      group: 'menyimpan',
      a: 335,
      b: 89,
      problem: '335 + 89',
      process: '300 + (30 + 80) + (5 + 9) = 300 + 110 + 14 = 400 + 20 + 4',
      result: 424,
      rangeHint: 500,
    },
    {
      id: 'ratusan-ratusan',
      category: 'Ratusan + Ratusan',
      group: 'menyimpan',
      a: 566,
      b: 185,
      problem: '566 + 185',
      process: '(500 + 100) + (60 + 80) + (6 + 5) = 600 + 140 + 11 = 700 + 50 + 1',
      result: 751,
      rangeHint: 1000,
    },
    {
      id: 'ratusan-ratusan-kompleks',
      category: 'Ratusan + Ratusan (Kompleks)',
      group: 'menyimpan',
      a: 339,
      b: 989,
      problem: '339 + 989',
      process: '(300 + 900) + (30 + 80) + (9 + 9) = 1200 + 110 + 18',
      result: 1328,
      rangeHint: 1000,
    },
  ],
  pedagogicalNotes: [
    {
      id: 'penjabaran-vs-praktik',
      title: 'Penjabaran vs. Praktik',
      body: 'Pemecahan angka secara tertulis hanya digunakan pada tahap pengenalan pola berpikir. Pada praktiknya, proses ini dilakukan secara otomatis di kepala.',
    },
    {
      id: 'metode-drill-lisan',
      title: 'Metode Drill Lisan',
      body: 'Berhitung cepat merupakan keterampilan prosedural yang membutuhkan repetisi. Latihan paling efektif dilakukan berpasangan dengan saling melempar soal secara lisan tanpa teks tertulis agar tidak kembali ke kebiasaan bersusun.',
    },
  ],
};

export function splitPlaceValues(num) {
  const safe = Math.max(0, Math.min(9999, Math.floor(Math.abs(Number(num) || 0))));
  const thousands = Math.floor(safe / 1000) * 1000;
  const hundreds = Math.floor((safe % 1000) / 100) * 100;
  const tens = Math.floor((safe % 100) / 10) * 10;
  const ones = safe % 10;
  return { thousands, hundreds, tens, ones, total: safe };
}

export function buildMentalAdditionSteps(rawA, rawB) {
  const a = Math.max(1, Math.min(9999, Math.floor(Math.abs(Number(rawA) || 0))));
  const b = Math.max(1, Math.min(9999, Math.floor(Math.abs(Number(rawB) || 0))));
  const pa = splitPlaceValues(a);
  const pb = splitPlaceValues(b);

  const places = [
    { key: 'thousands', label: 'Ribuan', va: pa.thousands, vb: pb.thousands },
    { key: 'hundreds', label: 'Ratusan', va: pa.hundreds, vb: pb.hundreds },
    { key: 'tens', label: 'Puluhan', va: pa.tens, vb: pb.tens },
    { key: 'ones', label: 'Satuan', va: pa.ones, vb: pb.ones },
  ].filter((p) => p.va > 0 || p.vb > 0);

  const groupExprParts = places.map((p) => {
    if (p.va > 0 && p.vb > 0) return `(${p.va} + ${p.vb})`;
    return `${p.va || p.vb}`;
  });

  const partialSums = places.map((p) => ({
    label: p.label,
    va: p.va,
    vb: p.vb,
    sum: p.va + p.vb,
  }));

  let running = 0;
  const runningChain = partialSums.map((item) => {
    const prev = running;
    running += item.sum;
    return {
      label: item.label,
      added: item.sum,
      prev,
      next: running,
    };
  });

  const matchedPattern = MENTAL_ADDITION_LESSON.patterns.find(
    (item) => item.a === a && item.b === b
  );

  const rawSumText = partialSums.map((item) => item.sum).join(' + ');
  const finalDecomp = splitPlaceValues(a + b);
  const carriedParts = [
    finalDecomp.thousands,
    finalDecomp.hundreds,
    finalDecomp.tens,
    finalDecomp.ones,
  ].filter((v) => v > 0);
  const carriedText = carriedParts.join(' + ');

  const hasCarry = partialSums.some(
    (item, idx) =>
      (item.label === 'Satuan' && item.sum >= 10) ||
      (item.label === 'Puluhan' && item.sum >= 100 && idx > 0)
  );

  return {
    a,
    b,
    result: a + b,
    pa,
    pb,
    places,
    partialSums,
    runningChain,
    groupExpr: groupExprParts.join(' + '),
    rawSumText,
    carriedText: hasCarry && carriedText !== rawSumText ? carriedText : null,
    canonicalProcess: matchedPattern ? matchedPattern.process : null,
    category: matchedPattern ? matchedPattern.category : 'Simulasi Angka Pilihanmu',
  };
}

export function generateOralDrillQuestion(levelId) {
  if (levelId === 'puluhan-satuan') {
    const a = randomInt(12, 95);
    const b = randomInt(3, 9);
    return { a, b, answer: a + b, label: 'Puluhan + Satuan' };
  }
  if (levelId === 'puluhan-puluhan') {
    const a = randomInt(21, 98);
    const b = randomInt(14, 89);
    return { a, b, answer: a + b, label: 'Puluhan + Puluhan' };
  }
  if (levelId === 'ratusan-puluhan') {
    const a = randomInt(120, 890);
    const b = randomInt(23, 97);
    return { a, b, answer: a + b, label: 'Ratusan + Puluhan' };
  }
  const a = randomInt(125, 899);
  const b = randomInt(115, 899);
  return { a, b, answer: a + b, label: 'Ratusan + Ratusan' };
}

// Materi lengkap Teknik Pengurangan Mental (Luar Kepala)
export const MENTAL_SUBTRACTION_LESSON = {
  title: 'Teknik Pengurangan Mental (Luar Kepala)',
  subtitle:
    'Kurangkan secara bertahap dari kiri ke kanan dengan memecah bilangan pengurang (subtrahend) berdasarkan nilai tempatnya.',
  sourceTitle: 'PENGURANGAN SECARA MENTAL. - Gudang Belajar',
  sourceUrl: 'https://www.youtube.com/watch?v=foitSyJf3n8',
  principles: [
    {
      id: 'kelipatan-10-100',
      number: '01',
      title: 'Kelipatan 10 dan 100',
      description:
        'Mengurangi bilangan dengan angka bulat seperti kelipatan 10 (10, 20, 30, 40) atau kelipatan 100 (100, 200, 300) lebih cepat dan ringan di kepala dibanding langsung mengurangi angka satuan/campuran.',
      timestamp: '01:42',
      timeUrl: 'https://www.youtube.com/watch?v=foitSyJf3n8&t=102',
    },
    {
      id: 'memecah-pengurang',
      number: '02',
      title: 'Memecah Pengurang (Subtrahend)',
      description:
        'Bilangan pengurang dipecah berdasarkan nilai tempatnya (ratusan, puluhan, satuan) untuk dikurangkan secara bertahap dari bilangan utama.',
      timestamp: '02:55',
      timeUrl: 'https://www.youtube.com/watch?v=foitSyJf3n8&t=175',
    },
    {
      id: 'arah-kiri-ke-kanan',
      number: '03',
      title: 'Arah Pengerjaan (Kiri ke Kanan)',
      description:
        'Pengurangan dilakukan berurutan mulai dari nilai tempat terbesar ke terkecil, tanpa teknik pinjam-meminjam bersusun ke bawah.',
      timestamp: '03:47',
      timeUrl: 'https://www.youtube.com/watch?v=foitSyJf3n8&t=227',
    },
  ],
  patterns: [
    {
      id: 'sub-puluhan-1',
      category: 'Puluhan - Puluhan',
      group: 'puluhan',
      a: 98,
      b: 24,
      problem: '98 - 24',
      process: '98 - 20 - 4 = 78 - 4',
      result: 74,
      rangeHint: 100,
      timestamp: '02:33',
      timeUrl: 'https://www.youtube.com/watch?v=foitSyJf3n8&t=153',
    },
    {
      id: 'sub-puluhan-pinjam',
      category: 'Puluhan - Puluhan (Satuan Meminjam di Cara Biasa)',
      group: 'puluhan',
      a: 76,
      b: 15,
      problem: '76 - 15',
      process: '76 - 10 - 5 = 66 - 5',
      result: 61,
      rangeHint: 100,
      timestamp: '03:47',
      timeUrl: 'https://www.youtube.com/watch?v=foitSyJf3n8&t=227',
    },
    {
      id: 'sub-puluhan-2',
      category: 'Puluhan - Puluhan',
      group: 'puluhan',
      a: 89,
      b: 55,
      problem: '89 - 55',
      process: '89 - 50 - 5 = 39 - 5',
      result: 34,
      rangeHint: 100,
      timestamp: '04:11',
      timeUrl: 'https://www.youtube.com/watch?v=foitSyJf3n8&t=251',
    },
    {
      id: 'sub-puluhan-3',
      category: 'Puluhan - Puluhan',
      group: 'puluhan',
      a: 79,
      b: 46,
      problem: '79 - 46',
      process: '79 - 40 - 6 = 39 - 6',
      result: 33,
      rangeHint: 100,
      timestamp: '05:42',
      timeUrl: 'https://www.youtube.com/watch?v=foitSyJf3n8&t=342',
    },
    {
      id: 'sub-ratusan-1',
      category: 'Ratusan - Ratusan',
      group: 'ratusan',
      a: 716,
      b: 505,
      problem: '716 - 505',
      process: '716 - 500 - 5 = 216 - 5',
      result: 211,
      rangeHint: 1000,
      timestamp: '06:08',
      timeUrl: 'https://www.youtube.com/watch?v=foitSyJf3n8&t=368',
    },
    {
      id: 'sub-ratusan-2',
      category: 'Ratusan - Ratusan',
      group: 'ratusan',
      a: 987,
      b: 654,
      problem: '987 - 654',
      process: '987 - 600 - 50 - 4 = 387 - 50 - 4 = 337 - 4',
      result: 333,
      rangeHint: 1000,
      timestamp: '06:43',
      timeUrl: 'https://www.youtube.com/watch?v=foitSyJf3n8&t=403',
    },
    {
      id: 'sub-ratusan-3',
      category: 'Ratusan - Ratusan',
      group: 'ratusan',
      a: 781,
      b: 416,
      problem: '781 - 416',
      process: '781 - 400 - 10 - 6 = 381 - 10 - 6 = 371 - 6',
      result: 365,
      rangeHint: 1000,
      timestamp: '07:24',
      timeUrl: 'https://www.youtube.com/watch?v=foitSyJf3n8&t=444',
    },
  ],
  pedagogicalNotes: [
    {
      id: 'alur-bertahap',
      title: 'Alur Bertahap',
      body: 'Pada tahap awal, penjabaran langkah perlu dituliskan atau diucapkan pelan agar pola dekomposisi pengurang terbentuk; setelah terbiasa, langkah dilakukan langsung secara otomatis di luar kepala.',
      timestamp: '03:29',
      timeUrl: 'https://www.youtube.com/watch?v=foitSyJf3n8&t=209',
    },
    {
      id: 'latihan-lisan-berpasangan',
      title: 'Latihan Lisan Berpasangan',
      body: 'Soal diucapkan langsung tanpa media tulis atau kalkulator bersama teman untuk melatih kecepatan dan ketahanan memori kerja.',
      timestamp: '04:11',
      timeUrl: 'https://www.youtube.com/watch?v=foitSyJf3n8&t=251',
    },
  ],
};

export function buildMentalSubtractionSteps(rawA, rawB) {
  let a = Math.max(1, Math.min(9999, Math.floor(Math.abs(Number(rawA) || 0))));
  let b = Math.max(1, Math.min(9999, Math.floor(Math.abs(Number(rawB) || 0))));

  // Pastikan a >= b agar sesuai prinsip matematika sekolah dasar
  if (a < b) {
    const temp = a;
    a = b;
    b = temp;
  }

  const pb = splitPlaceValues(b);
  const subtrahendParts = [
    { label: 'Ribuan', value: pb.thousands },
    { label: 'Ratusan', value: pb.hundreds },
    { label: 'Puluhan', value: pb.tens },
    { label: 'Satuan', value: pb.ones },
  ].filter((p) => p.value > 0);

  let currentVal = a;
  const runningChain = subtrahendParts.map((part) => {
    const prev = currentVal;
    currentVal -= part.value;
    return {
      label: part.label,
      subtracted: part.value,
      prev,
      next: currentVal,
    };
  });

  const matchedPattern = MENTAL_SUBTRACTION_LESSON.patterns.find(
    (item) => item.a === a && item.b === b
  );

  const decompPartsText = subtrahendParts.map((p) => p.value).join(' - ');
  const fullEquationParts = [a, ...subtrahendParts.map((p) => p.value)].join(' - ');

  // Perjalanan bertahap: misal 987 - 600 - 50 - 4 = 387 - 50 - 4 = 337 - 4 = 333
  const chainStages = [];
  if (runningChain.length > 1) {
    for (let i = 0; i < runningChain.length - 1; i++) {
      const remainingSubtractions = subtrahendParts
        .slice(i + 1)
        .map((p) => p.value)
        .join(' - ');
      chainStages.push(`${runningChain[i].next} - ${remainingSubtractions}`);
    }
  }

  return {
    a,
    b,
    result: a - b,
    pb,
    subtrahendParts,
    runningChain,
    decompPartsText,
    fullEquation: `${fullEquationParts} = ${a - b}`,
    chainStages,
    canonicalProcess: matchedPattern ? matchedPattern.process : null,
    category: matchedPattern ? matchedPattern.category : 'Simulasi Angka Pilihanmu',
    timestamp: matchedPattern ? matchedPattern.timestamp : null,
    timeUrl: matchedPattern ? matchedPattern.timeUrl : null,
  };
}

export function generateOralSubtractionQuestion(levelId) {
  if (levelId === 'puluhan-puluhan') {
    const a = randomInt(35, 99);
    const b = randomInt(11, a - 5);
    return { a, b, answer: a - b, label: 'Puluhan - Puluhan' };
  }
  if (levelId === 'ratusan-puluhan') {
    const a = randomInt(150, 950);
    const b = randomInt(15, 89);
    return { a, b, answer: a - b, label: 'Ratusan - Puluhan' };
  }
  // ratusan-ratusan
  const a = randomInt(350, 999);
  const b = randomInt(110, a - 25);
  return { a, b, answer: a - b, label: 'Ratusan - Ratusan' };
}

// Materi lengkap Perkalian Mental (3 Metode Terstruktur)
export const MULTIPLICATION_LESSONS = {
  // Metode 1: Penyaringan Tabel 1-10 (Kelas Pak Syam)
  tableFilter: {
    id: 'table-filter',
    title: 'Cara Cepat Menghafal Perkalian 1–10 (Penyaringan Komutatif)',
    subtitle:
      'Pangkas 100 pasangan tabel perkalian menjadi hanya 36 inti hafalan dengan memanfaatkan sifat komutatif, identitas 1, dan pola kelipatan 10.',
    sourceTitle: 'cara cepat belajar dan menghafal perkalian 1 - 10 - Kelas Pak Syam',
    sourceUrl: 'https://www.youtube.com/watch?v=9A6xVHww6qg',
    principles: [
      {
        id: 'pangkas-beban',
        number: '01',
        title: 'Mengurangi Beban Hafalan',
        description:
          'Menghafal seluruh 100 perkalian dari 1x1 sampai 10x10 terasa berat. Strategi utamanya adalah menyaring bagian yang polanya sudah jelas atau sudah muncul sebagai pasangan komutatif sebelumnya.',
        timestamp: '00:36',
        timeUrl: 'https://www.youtube.com/watch?v=9A6xVHww6qg&t=36',
      },
      {
        id: 'sifat-komutatif',
        number: '02',
        title: 'Sifat Komutatif (Pertukaran)',
        description:
          'Urutan perkalian tidak mengubah hasil: 2 x 1 sama dengan 1 x 2, atau 3 x 2 sama dengan 2 x 3. Pasangan yang sudah ada di baris sebelumnya dihapus agar tidak dihafal dua kali.',
        timestamp: '02:11',
        timeUrl: 'https://www.youtube.com/watch?v=9A6xVHww6qg&t=131',
      },
      {
        id: 'identitas-kelipatan-10',
        number: '03',
        title: 'Aturan Identitas 1 & Kelipatan 10',
        description:
          'Perkalian 1 hasilnya selalu bilangan itu sendiri. Perkalian 10 cukup menambahkan nol di belakang angka (10x7 = 70). Keduanya tidak perlu menghabiskan ruang memori hafalan.',
        timestamp: '07:35',
        timeUrl: 'https://www.youtube.com/watch?v=9A6xVHww6qg&t=455',
      },
    ],
    // 4 Kolom Inti yang Tersisa untuk Difokuskan (Perkalian 2-9 tanpa duplikat komutatif, 1, dan 10)
    focusColumns: [
      {
        colTitle: 'Kolom 1 (Perkalian 2 & 3)',
        items: [
          { expr: '2 × 2', result: 4 },
          { expr: '2 × 3', result: 6 },
          { expr: '2 × 4', result: 8 },
          { expr: '2 × 5', result: 10 },
          { expr: '2 × 6', result: 12 },
          { expr: '2 × 7', result: 14 },
          { expr: '2 × 8', result: 16 },
          { expr: '2 × 9', result: 18 },
          { expr: '3 × 3', result: 9 },
          { expr: '3 × 4', result: 12 },
          { expr: '3 × 5', result: 15 },
          { expr: '3 × 6', result: 18 },
          { expr: '3 × 7', result: 21 },
          { expr: '3 × 8', result: 24 },
          { expr: '3 × 9', result: 27 },
        ],
      },
      {
        colTitle: 'Kolom 2 (Perkalian 4 & 5)',
        items: [
          { expr: '4 × 4', result: 16 },
          { expr: '4 × 5', result: 20 },
          { expr: '4 × 6', result: 24 },
          { expr: '4 × 7', result: 28 },
          { expr: '4 × 8', result: 32 },
          { expr: '4 × 9', result: 36 },
          { expr: '5 × 5', result: 25 },
          { expr: '5 × 6', result: 30 },
          { expr: '5 × 7', result: 35 },
          { expr: '5 × 8', result: 40 },
          { expr: '5 × 9', result: 45 },
        ],
      },
      {
        colTitle: 'Kolom 3 (Perkalian 6 & 7)',
        items: [
          { expr: '6 × 6', result: 36 },
          { expr: '6 × 7', result: 42 },
          { expr: '6 × 8', result: 48 },
          { expr: '6 × 9', result: 54 },
          { expr: '7 × 7', result: 49 },
          { expr: '7 × 8', result: 56 },
          { expr: '7 × 9', result: 63 },
        ],
      },
      {
        colTitle: 'Kolom 4 (Perkalian 8 & 9)',
        items: [
          { expr: '8 × 8', result: 64 },
          { expr: '8 × 9', result: 72 },
          { expr: '9 × 9', result: 81 },
        ],
      },
    ],
  },

  // Metode 2: Jarimatika 6-10 dan Trik Jari 9 (Vincdels)
  jarimatika: {
    id: 'jarimatika',
    title: 'Jarimatika Perkalian (6–10) & Trik Ajaib Angka 9',
    subtitle:
      'Gunakan jari tanganmu: jari ditekuk bernilai puluhan (tambah), jari tegak dikalikan untuk satuan. Untuk angka 9, cukup tekuk jari pengali.',
    sourceTitle: 'JARIMATIKA: Belajar Perkalian Pakai Jari. - Vincdels',
    sourceUrl: 'https://www.youtube.com/watch?v=P88N7DmPiX8',
    principles: [
      {
        id: 'fokus-6-10',
        number: '01',
        title: 'Fokus Perkalian 6–10',
        description:
          'Perkalian 1 sampai 5 mudah dihafal secara langsung. Jari tangan difokuskan untuk perkalian 6 sampai 10 yang sering menjadi titik rawan lupa.',
        timestamp: '00:12',
        timeUrl: 'https://www.youtube.com/watch?v=P88N7DmPiX8&t=12',
      },
      {
        id: 'aturan-tekuk-tegak',
        number: '02',
        title: 'Aturan Tekuk Puluhan & Tegak Satuan',
        description:
          'Jari yang ditekuk bernilai 10 per jari (dijumlahkan). Jari yang tetap tegak di kiri dan kanan dikalikan satu sama lain untuk nilai satuan. Hasil akhir = puluhan + satuan.',
        timestamp: '00:55',
        timeUrl: 'https://www.youtube.com/watch?v=P88N7DmPiX8&t=55',
      },
      {
        id: 'trik-angka-9',
        number: '03',
        title: 'Trik Jari Khusus Angka 9',
        description:
          'Nomori 10 jari dari 1 sampai 10 (kiri ke kanan). Tekuk jari pengali: jumlah jari di sebelah kiri menjadi puluhan, dan jari di sebelah kanan menjadi satuan.',
        timestamp: '04:10',
        timeUrl: 'https://www.youtube.com/watch?v=P88N7DmPiX8&t=250',
      },
    ],
    examples: [
      {
        problem: '6 × 6',
        a: 6,
        b: 6,
        bentLeft: 1, // jari 6
        bentRight: 1, // jari 6
        bentTotal: 2,
        tens: 20,
        upLeft: 4,
        upRight: 4,
        onesCalc: '4 × 4 = 16',
        ones: 16,
        process: '20 + 16',
        result: 36,
        timestamp: '00:42',
        timeUrl: 'https://www.youtube.com/watch?v=P88N7DmPiX8&t=42',
      },
      {
        problem: '6 × 7',
        a: 6,
        b: 7,
        bentLeft: 1,
        bentRight: 2,
        bentTotal: 3,
        tens: 30,
        upLeft: 4,
        upRight: 3,
        onesCalc: '4 × 3 = 12',
        ones: 12,
        process: '30 + 12',
        result: 42,
        timestamp: '01:17',
        timeUrl: 'https://www.youtube.com/watch?v=P88N7DmPiX8&t=77',
      },
      {
        problem: '6 × 8',
        a: 6,
        b: 8,
        bentLeft: 1,
        bentRight: 3,
        bentTotal: 4,
        tens: 40,
        upLeft: 4,
        upRight: 2,
        onesCalc: '4 × 2 = 8',
        ones: 8,
        process: '40 + 8',
        result: 48,
        timestamp: '01:35',
        timeUrl: 'https://www.youtube.com/watch?v=P88N7DmPiX8&t=95',
      },
      {
        problem: '6 × 9',
        a: 6,
        b: 9,
        bentLeft: 1,
        bentRight: 4,
        bentTotal: 5,
        tens: 50,
        upLeft: 4,
        upRight: 1,
        onesCalc: '4 × 1 = 4',
        ones: 4,
        process: '50 + 4',
        result: 54,
        timestamp: '01:46',
        timeUrl: 'https://www.youtube.com/watch?v=P88N7DmPiX8&t=106',
      },
      {
        problem: '7 × 7',
        a: 7,
        b: 7,
        bentLeft: 2,
        bentRight: 2,
        bentTotal: 4,
        tens: 40,
        upLeft: 3,
        upRight: 3,
        onesCalc: '3 × 3 = 9',
        ones: 9,
        process: '40 + 9',
        result: 49,
        timestamp: '02:17',
        timeUrl: 'https://www.youtube.com/watch?v=P88N7DmPiX8&t=137',
      },
      {
        problem: '7 × 8',
        a: 7,
        b: 8,
        bentLeft: 2,
        bentRight: 3,
        bentTotal: 5,
        tens: 50,
        upLeft: 3,
        upRight: 2,
        onesCalc: '3 × 2 = 6',
        ones: 6,
        process: '50 + 6',
        result: 56,
        timestamp: '02:36',
        timeUrl: 'https://www.youtube.com/watch?v=P88N7DmPiX8&t=156',
      },
      {
        problem: '8 × 8',
        a: 8,
        b: 8,
        bentLeft: 3,
        bentRight: 3,
        bentTotal: 6,
        tens: 60,
        upLeft: 2,
        upRight: 2,
        onesCalc: '2 × 2 = 4',
        ones: 4,
        process: '60 + 4',
        result: 64,
        timestamp: '03:27',
        timeUrl: 'https://www.youtube.com/watch?v=P88N7DmPiX8&t=207',
      },
      {
        problem: '8 × 9',
        a: 8,
        b: 9,
        bentLeft: 3,
        bentRight: 4,
        bentTotal: 7,
        tens: 70,
        upLeft: 2,
        upRight: 1,
        onesCalc: '2 × 1 = 2',
        ones: 2,
        process: '70 + 2',
        result: 72,
        timestamp: '03:43',
        timeUrl: 'https://www.youtube.com/watch?v=P88N7DmPiX8&t=223',
      },
    ],
  },

  // Metode 3: Perkalian Mental Bilangan Besar dengan Penjumlahan (Gudang Belajar)
  mentalDecomposition: {
    id: 'mental-decomposition',
    title: 'Teknik Perkalian Mental dengan Penjumlahan (Bilangan Besar)',
    subtitle:
      'Pecah bilangan puluhan atau ratusan berdasarkan nilai tempat, kalikan dari kiri ke kanan, lalu gabungkan dengan penjumlahan mental.',
    sourceTitle: 'TEKNIK RAHASIA!!!"TEKNIK PERKIAN SECARA MENTAL 1" - Gudang Belajar',
    sourceUrl: 'https://www.youtube.com/watch?v=JM9U_TKF1JE',
    principles: [
      {
        id: 'bebas-simpanan',
        number: '01',
        title: 'Bebas Simpanan Memori Berat',
        description:
          'Pada perkalian bersusun konvensional, otak harus mengingat angka simpanan kecil secara terbalik. Metode mental menghitung bagian terbesar terlebih dahulu dari kiri ke kanan.',
      },
      {
        id: 'dekomposisi-distributif',
        number: '02',
        title: 'Dekomposisi Nilai Tempat & Sifat Distributif',
        description:
          'Pecah angka menjadi ratusan, puluhan, dan satuan. Kalikan masing-masing dengan pengali: (a + b + c) × n = (a × n) + (b × n) + (c × n).',
      },
      {
        id: 'gabung-mental',
        number: '03',
        title: 'Penggabungan Penjumlahan Mental',
        description:
          'Hasil-hasil parsial digabungkan bertahap di kepala memanfaatkan kelipatan 10 dan 100 yang telah dipelajari di modul penjumlahan sebelumnya.',
      },
    ],
    examples: [
      // Puluhan × Satuan
      {
        id: 'p-1',
        category: 'Puluhan × Satuan',
        group: 'puluhan',
        problem: '28 × 4',
        a: 28,
        multiplier: 4,
        splitText: '28 dipecah menjadi 20 dan 8',
        parts: [
          { label: 'Puluhan', expr: '20 × 4', val: 80 },
          { label: 'Satuan', expr: '8 × 4', val: 32 },
        ],
        combineExpr: '80 + 32 = 80 + 30 + 2',
        result: 112,
      },
      {
        id: 'p-2',
        category: 'Puluhan × Satuan',
        group: 'puluhan',
        problem: '47 × 5',
        a: 47,
        multiplier: 5,
        splitText: '47 dipecah menjadi 40 dan 7',
        parts: [
          { label: 'Puluhan', expr: '40 × 5', val: 200 },
          { label: 'Satuan', expr: '7 × 5', val: 35 },
        ],
        combineExpr: '200 + 35',
        result: 235,
      },
      {
        id: 'p-3',
        category: 'Puluhan × Satuan',
        group: 'puluhan',
        problem: '45 × 8',
        a: 45,
        multiplier: 8,
        splitText: '45 dipecah menjadi 40 dan 5',
        parts: [
          { label: 'Puluhan', expr: '40 × 8', val: 320 },
          { label: 'Satuan', expr: '5 × 8', val: 40 },
        ],
        combineExpr: '320 + 40',
        result: 360,
      },
      {
        id: 'p-4',
        category: 'Puluhan × Satuan',
        group: 'puluhan',
        problem: '67 × 6',
        a: 67,
        multiplier: 6,
        splitText: '67 dipecah menjadi 60 dan 7',
        parts: [
          { label: 'Puluhan', expr: '60 × 6', val: 360 },
          { label: 'Satuan', expr: '7 × 6', val: 42 },
        ],
        combineExpr: '360 + 42',
        result: 402,
      },
      {
        id: 'p-5',
        category: 'Puluhan × Satuan',
        group: 'puluhan',
        problem: '83 × 7',
        a: 83,
        multiplier: 7,
        splitText: '83 dipecah menjadi 80 dan 3',
        parts: [
          { label: 'Puluhan', expr: '80 × 7', val: 560 },
          { label: 'Satuan', expr: '3 × 7', val: 21 },
        ],
        combineExpr: '560 + 21',
        result: 581,
      },
      // Ratusan × Satuan
      {
        id: 'r-1',
        category: 'Ratusan × Satuan',
        group: 'ratusan',
        problem: '711 × 8',
        a: 711,
        multiplier: 8,
        splitText: '711 dipecah menjadi 700, 10, dan 1',
        parts: [
          { label: 'Ratusan', expr: '700 × 8', val: 5600 },
          { label: 'Puluhan', expr: '10 × 8', val: 80 },
          { label: 'Satuan', expr: '1 × 8', val: 8 },
        ],
        combineExpr: '5600 + 80 + 8',
        result: 5688,
      },
      {
        id: 'r-2',
        category: 'Ratusan × Satuan',
        group: 'ratusan',
        problem: '143 × 5',
        a: 143,
        multiplier: 5,
        splitText: '143 dipecah menjadi 100, 40, dan 3',
        parts: [
          { label: 'Ratusan', expr: '100 × 5', val: 500 },
          { label: 'Puluhan', expr: '40 × 5', val: 200 },
          { label: 'Satuan', expr: '3 × 5', val: 15 },
        ],
        combineExpr: '500 + 200 + 15 = 700 + 15',
        result: 715,
      },
      {
        id: 'r-3',
        category: 'Ratusan × Satuan',
        group: 'ratusan',
        problem: '624 × 6',
        a: 624,
        multiplier: 6,
        splitText: '624 dipecah menjadi 600, 20, dan 4',
        parts: [
          { label: 'Ratusan', expr: '600 × 6', val: 3600 },
          { label: 'Puluhan', expr: '20 × 6', val: 120 },
          { label: 'Satuan', expr: '4 × 6', val: 24 },
        ],
        combineExpr: '3600 + 120 + 24 = 3720 + 24',
        result: 3744,
      },
      {
        id: 'r-4',
        category: 'Ratusan × Satuan',
        group: 'ratusan',
        problem: '476 × 4',
        a: 476,
        multiplier: 4,
        splitText: '476 dipecah menjadi 400, 70, dan 6',
        parts: [
          { label: 'Ratusan', expr: '400 × 4', val: 1600 },
          { label: 'Puluhan', expr: '70 × 4', val: 280 },
          { label: 'Satuan', expr: '6 × 4', val: 24 },
        ],
        combineExpr: '1600 + 280 + 24 = 1880 + 24',
        result: 2004,
      },
      {
        id: 'r-5',
        category: 'Ratusan × Satuan',
        group: 'ratusan',
        problem: '633 × 3',
        a: 633,
        multiplier: 3,
        splitText: '633 dipecah menjadi 600, 30, dan 3',
        parts: [
          { label: 'Ratusan', expr: '600 × 3', val: 1800 },
          { label: 'Puluhan', expr: '30 × 3', val: 90 },
          { label: 'Satuan', expr: '3 × 3', val: 9 },
        ],
        combineExpr: '1800 + 90 + 9',
        result: 1899,
      },
    ],
  },
};

export function buildMentalMultiplicationSteps(rawA, rawMultiplier) {
  const a = Math.max(1, Math.min(9999, Math.floor(Math.abs(Number(rawA) || 0))));
  const m = Math.max(1, Math.min(99, Math.floor(Math.abs(Number(rawMultiplier) || 0))));
  const pa = splitPlaceValues(a);

  const places = [
    { label: 'Ribuan', value: pa.thousands },
    { label: 'Ratusan', value: pa.hundreds },
    { label: 'Puluhan', value: pa.tens },
    { label: 'Satuan', value: pa.ones },
  ].filter((p) => p.value > 0);

  const parts = places.map((p) => ({
    label: p.label,
    splitVal: p.value,
    expr: `${p.value} × ${m}`,
    val: p.value * m,
  }));

  let running = 0;
  const runningChain = parts.map((p, idx) => {
    const prev = running;
    running += p.val;
    return {
      label: p.label,
      added: p.val,
      prev,
      next: running,
      isFirst: idx === 0,
    };
  });

  const matchedExample = MULTIPLICATION_LESSONS.mentalDecomposition.examples.find(
    (ex) => ex.a === a && ex.multiplier === m
  );

  return {
    a,
    multiplier: m,
    result: a * m,
    parts,
    runningChain,
    splitText: places.map((p) => p.value).join(' + '),
    partsSumText: parts.map((p) => p.val).join(' + '),
    matchedExample,
  };
}

export function calculateJarimatika(rawA, rawB) {
  const a = Math.max(6, Math.min(10, Math.floor(Number(rawA) || 6)));
  const b = Math.max(6, Math.min(10, Math.floor(Number(rawB) || 6)));

  const bentLeft = a - 5;
  const bentRight = b - 5;
  const bentTotal = bentLeft + bentRight;
  const tens = bentTotal * 10;

  const upLeft = 10 - a;
  const upRight = 10 - b;
  const ones = upLeft * upRight;
  const result = tens + ones;

  return {
    a,
    b,
    bentLeft,
    bentRight,
    bentTotal,
    tens,
    upLeft,
    upRight,
    ones,
    result,
    calculationText: `${tens} + (${upLeft} × ${upRight}) = ${tens} + ${ones} = ${result}`,
  };
}

export function calculateNineFinger(digit) {
  const d = Math.max(1, Math.min(10, Math.floor(Number(digit) || 1)));
  const leftFingers = d - 1;
  const rightFingers = 10 - d;
  const result = leftFingers * 10 + rightFingers;
  return {
    multiplier: d,
    leftFingers,
    rightFingers,
    result,
    explanation: `${leftFingers} jari di kiri (${leftFingers * 10}) dan ${rightFingers} jari di kanan (${rightFingers}) -> ${result}`,
  };
}

export function generateOralMultiplicationQuestion(levelId) {
  if (levelId === 'dasar-1-10') {
    const a = randomInt(2, 9);
    const b = randomInt(2, 9);
    return { a, b, answer: a * b, label: 'Fakta Dasar 1–10' };
  }
  if (levelId === 'jarimatika-6-10') {
    const a = randomInt(6, 9);
    const b = randomInt(6, 9);
    return { a, b, answer: a * b, label: 'Jari 6–10' };
  }
  if (levelId === 'puluhan-satuan') {
    const a = randomInt(18, 89);
    const b = randomInt(3, 8);
    return { a, b, answer: a * b, label: 'Puluhan × Satuan' };
  }
  // ratusan-satuan
  const a = randomInt(120, 750);
  const b = randomInt(3, 7);
  return { a, b, answer: a * b, label: 'Ratusan × Satuan' };
}

// Materi belajar Hitung Cepat (siap ditambah/diedit kapan saja untuk +, -, ×, ÷)
export const SPEED_MATH_MATERI = {
  add: {
    symbol: '+',
    title: 'Penjumlahan Mental (Luar Kepala)',
    summary:
      'Jumlahkan dari kiri ke kanan dengan memecah ratusan, puluhan, dan satuan seperti menghitung uang.',
    tips: [],
  },
  sub: {
    symbol: '−',
    title: 'Pengurangan Mental (Luar Kepala)',
    summary:
      'Kurangkan berurutan dari kiri ke kanan dengan memecah bilangan pengurang (subtrahend).',
    tips: [],
  },
  mul: {
    symbol: '×',
    title: 'Perkalian Mental & Jarimatika',
    summary:
      'Pangkas hafalan 1-10 dengan sifat komutatif, gunakan jarimatika 6-10, dan urai bilangan besar dari kiri ke kanan.',
    tips: [],
  },
  div: {
    symbol: '÷',
    title: 'Pembagian Cepat',
    summary: 'Ubah pembagian menjadi perkalian terbalik atau pecah angka yang dibagi menjadi bagian mudah.',
    tips: [
      {
        heading: 'Pecah Bilangan yang Dibagi',
        body: 'Pisahkan bilangan menjadi dua kelipatan pembagi yang mudah dihitung di kepala.',
        examples: ['96 ÷ 8 -> (80 ÷ 8) + (16 ÷ 8) = 10 + 2 = 12', '78 ÷ 6 -> (60 ÷ 6) + (18 ÷ 6) = 10 + 3 = 13'],
      },
      {
        heading: 'Bagi Bertahap untuk Pembagi Genap',
        body: 'Membagi 4 sama dengan bagi 2 dua kali; membagi 8 sama dengan bagi 2 tiga kali.',
        examples: ['112 ÷ 4 -> 112 ÷ 2 = 56 -> 56 ÷ 2 = 28'],
      },
    ],
  },
};

export const DIVISIBILITY_RULES = [
  {
    divisor: 2,
    title: 'Bilangan genap',
    summary: 'Digit terakhir adalah 0, 2, 4, 6, atau 8.',
    examples: [
      { number: '428', valid: true, note: 'Berakhir 8 (genap), habis dibagi 2.' },
      { number: '315', valid: false, note: 'Berakhir 5 (ganjil), tidak habis dibagi 2.' },
    ],
  },
  {
    divisor: 3,
    title: 'Jumlah digit kelipatan 3',
    summary: 'Jumlahkan semua digit. Jika hasilnya kelipatan 3, bilangan tersebut habis dibagi 3.',
    examples: [
      { number: '861', valid: true, note: '8 + 6 + 1 = 15 (kelipatan 3), habis dibagi 3.' },
      { number: '72', valid: true, note: '7 + 2 = 9 (kelipatan 3), habis dibagi 3.' },
      { number: '56', valid: false, note: '5 + 6 = 11 (bukan kelipatan 3), tidak habis dibagi 3.' },
    ],
  },
  {
    divisor: 4,
    title: 'Dua digit terakhir',
    summary: 'Jika dua digit terakhir habis dibagi 4, seluruh bilangan habis dibagi 4.',
    examples: [
      { number: '3456', valid: true, note: '56 habis dibagi 4, maka 3456 habis dibagi 4.' },
      { number: '729', valid: false, note: '29 tidak habis dibagi 4, maka 729 tidak habis dibagi 4.' },
    ],
  },
  {
    divisor: 5,
    title: 'Berakhir 0 atau 5',
    summary: 'Digit terakhir harus 0 atau 5.',
    examples: [
      { number: '12345', valid: true, note: 'Berakhir 5, habis dibagi 5.' },
      { number: '842', valid: false, note: 'Berakhir 2, tidak habis dibagi 5.' },
    ],
  },
  {
    divisor: 6,
    title: 'Syarat dibagi 2 dan 3',
    summary: 'Harus bilangan genap sekaligus jumlah digitnya kelipatan 3.',
    examples: [
      { number: '2238', valid: true, note: 'Genap dan jumlah digit 15 (kelipatan 3), habis dibagi 6.' },
      { number: '2937', valid: false, note: 'Bukan bilangan genap, tidak habis dibagi 6.' },
      { number: '2828', valid: false, note: 'Genap, tetapi jumlah digit 20 bukan kelipatan 3.' },
    ],
  },
  {
    divisor: 7,
    title: 'Aturan angka 7',
    summary:
      'Ambil digit terakhir lalu kalikan 2. Kurangkan hasilnya dari sisa bilangan di depannya. Jika hasilnya kelipatan 7, bilangan tersebut habis dibagi 7.',
    examples: [
      { number: '581', valid: true, note: '1 x 2 = 2, lalu 58 - 2 = 56 (kelipatan 7), habis dibagi 7.' },
      { number: '527', valid: false, note: '7 x 2 = 14, lalu 52 - 14 = 38 (bukan kelipatan 7).' },
      { number: '880', valid: false, note: '0 x 2 = 0, lalu 88 - 0 = 88 -> 8 - 16 = -8 (bukan kelipatan 7).' },
    ],
  },
  {
    divisor: 8,
    title: 'Tiga digit terakhir',
    summary: 'Jika tiga digit terakhir habis dibagi 8, seluruh bilangan habis dibagi 8.',
    examples: [
      { number: '23120', valid: true, note: '120 habis dibagi 8, maka 23120 habis dibagi 8.' },
      { number: '23724', valid: false, note: '724 tidak habis dibagi 8, maka 23724 tidak habis dibagi 8.' },
    ],
  },
];

export function normalizeDecimalInput(value) {
  return String(value || '').trim().replace(',', '.');
}

export function isAcceptedFractionAnswer(input, item, mode) {
  const normalized = normalizeDecimalInput(input);
  if (!normalized) return false;

  if (mode === 'fractionToDecimal') {
    if (item.accepted.some((acc) => normalized === normalizeDecimalInput(acc))) {
      return true;
    }
    const numeric = Number(normalized);
    if (!Number.isNaN(numeric)) {
      return Math.abs(numeric - item.decimalValue) < 0.002;
    }
    return false;
  }

  if (mode === 'fractionToPercent') {
    const inputNum = String(input).trim().replace('%', '').replace(',', '.');
    const num = Number(inputNum);
    if (!Number.isNaN(num)) {
      const expected = item.decimalValue * 100;
      return Math.abs(num - expected) < 0.2;
    }
    return false;
  }

  if (mode === 'decimalToFraction' || mode === 'percentToFraction') {
    const cleaned = String(input).trim().replace(/\s/g, '');
    if (cleaned === item.fraction) return true;
    if (cleaned.includes('/')) {
      const parts = cleaned.split('/');
      if (parts.length === 2) {
        const num = parseInt(parts[0], 10);
        const den = parseInt(parts[1], 10);
        if (!Number.isNaN(num) && !Number.isNaN(den) && den !== 0) {
          return Math.abs(num / den - item.decimalValue) < 0.0001;
        }
      }
    }
    return false;
  }

  return false;
}

export function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomSignedNumber(max, allowNegative) {
  let num = randomInt(1, max);
  if (allowNegative && Math.random() > 0.5) {
    num = -num;
  }
  return num;
}

function randomSignedRange(min, max, allowNegative) {
  const lo = Math.max(1, Math.min(min, max));
  const hi = Math.max(lo, max);
  let num = randomInt(lo, hi);
  if (allowNegative && Math.random() > 0.5) {
    num = -num;
  }
  return num;
}

export function generateSpeedMathQuestion(ops, range, allowNegative, minRange = 1) {
  const op = ops[Math.floor(Math.random() * ops.length)];
  const lo = Math.max(1, Math.min(Number(minRange) || 1, Number(range) || 10));
  const hi = Math.max(lo, Number(range) || 10);
  let a;
  let b;
  let answer;
  let symbol;
  let hasCarryOrBorrow = false;

  if (op === 'add') {
    a = randomSignedRange(lo, hi, allowNegative);
    b = randomSignedRange(lo, hi, allowNegative);
    answer = a + b;
    symbol = '+';
    const onesA = Math.abs(a) % 10;
    const onesB = Math.abs(b) % 10;
    const tensA = Math.floor((Math.abs(a) % 100) / 10);
    const tensB = Math.floor((Math.abs(b) % 100) / 10);
    hasCarryOrBorrow = onesA + onesB >= 10 || tensA + tensB >= 10;
  } else if (op === 'sub') {
    a = randomSignedRange(lo, hi, allowNegative);
    b = allowNegative
      ? randomSignedRange(lo, hi, allowNegative)
      : randomInt(Math.min(lo, Math.max(1, a)), Math.max(1, a));
    answer = a - b;
    symbol = '-';
    const onesA = Math.abs(a) % 10;
    const onesB = Math.abs(b) % 10;
    hasCarryOrBorrow = onesA < onesB;
  } else if (op === 'mul') {
    a = randomSignedRange(lo, hi, allowNegative);
    b = randomSignedRange(lo, hi, allowNegative);
    answer = a * b;
    symbol = '×';
    hasCarryOrBorrow = Math.abs(a) > 10 || Math.abs(b) > 10;
  } else {
    const divLo = Math.max(2, lo);
    const divHi = Math.max(divLo, Math.min(hi, 50));
    b = randomSignedRange(divLo, divHi, allowNegative) || 2;
    answer = randomSignedRange(lo, Math.max(lo, Math.min(hi, 50)), allowNegative);
    a = b * answer;
    symbol = '÷';
    hasCarryOrBorrow = false;
  }

  const maxMagnitude = Math.max(Math.abs(a), Math.abs(b));
  const placeValueLevel =
    maxMagnitude >= 100 ? 'ratusan' : maxMagnitude >= 10 ? 'puluhan' : 'satuan';

  const formatNum = (n, isFirst) => (n < 0 && !isFirst ? `(${n})` : `${n}`);
  return {
    text: `${formatNum(a, true)} ${symbol} ${formatNum(b, false)} =`,
    answer,
    op,
    numA: a,
    numB: b,
    placeValueLevel,
    hasCarryOrBorrow,
  };
}

export function generateDivisibilityQuestion(divisors) {
  const d = divisors[Math.floor(Math.random() * divisors.length)];
  const isDivisible = Math.random() > 0.5;
  let num;
  if (isDivisible) {
    num = randomInt(11, 999) * d;
  } else {
    num = randomInt(11, 999) * d + randomInt(1, d - 1);
  }
  if (d === 8 && num < 1000) num += 1000;
  return {
    number: num,
    divisor: d,
    answer: isDivisible,
    text: `Apakah ${num} habis dibagi ${d}?`,
  };
}

export function generateDivisibilityProof(num, d) {
  const numStr = String(num);
  const lastDigit = parseInt(numStr.slice(-1), 10);
  const lastTwo = parseInt(numStr.slice(-2), 10) || num;
  const lastThree = parseInt(numStr.slice(-3), 10) || num;
  const sumDigits = numStr.split('').reduce((acc, ch) => acc + parseInt(ch, 10), 0);

  if (d === 2) {
    return `Digit terakhir adalah ${lastDigit}, yang merupakan bilangan ${lastDigit % 2 === 0 ? 'genap' : 'ganjil'}.`;
  }
  if (d === 3) {
    return `Jumlah digit: ${numStr.split('').join(' + ')} = ${sumDigits}. ${sumDigits} ${sumDigits % 3 === 0 ? 'habis' : 'tidak habis'} dibagi 3.`;
  }
  if (d === 4) {
    return `Dua digit terakhir adalah ${numStr.length >= 2 ? numStr.slice(-2) : numStr}. ${lastTwo} ${lastTwo % 4 === 0 ? 'habis' : 'tidak habis'} dibagi 4.`;
  }
  if (d === 5) {
    return `Digit terakhir adalah ${lastDigit}, ${lastDigit === 0 || lastDigit === 5 ? 'yaitu 0 atau 5' : 'bukan 0 atau 5'}.`;
  }
  if (d === 6) {
    const isM2 = num % 2 === 0;
    const isM3 = sumDigits % 3 === 0;
    if (isM2 && isM3) return `Bilangan genap dan jumlah digitnya ${sumDigits} (kelipatan 3).`;
    if (!isM2) return `Bukan bilangan genap, sehingga tidak habis dibagi 6.`;
    return `Bilangan genap, tetapi jumlah digitnya ${sumDigits} bukan kelipatan 3.`;
  }
  if (d === 7) {
    const trunk = parseInt(numStr.slice(0, -1), 10);
    const res = trunk - lastDigit * 2;
    return `Tanpa digit terakhir: ${trunk}. Digit terakhir x 2 = ${lastDigit * 2}. ${trunk} - ${lastDigit * 2} = ${res}. ${res} ${res % 7 === 0 ? 'kelipatan 7' : 'bukan kelipatan 7'}.`;
  }
  if (d === 8) {
    return `Tiga digit terakhir: ${numStr.length >= 3 ? numStr.slice(-3) : numStr}. ${lastThree} ${lastThree % 8 === 0 ? 'habis' : 'tidak habis'} dibagi 8.`;
  }
  return '';
}

export function formatTime(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export const SPEED_MATH_CORRECT_POINTS = 10;
export const SPEED_MATH_WRONG_PENALTY = 5;

export function scoreSpeedMathAnswer(score, correct) {
  return correct ? score + SPEED_MATH_CORRECT_POINTS : Math.max(0, score - SPEED_MATH_WRONG_PENALTY);
}

export function getQuestionStrategyExplanation(q) {
  let { numA: a, numB: b, op } = q;
  if (!Number.isFinite(a) || !Number.isFinite(b) || !op) {
    const match = String(q.question ?? '').match(/^\s*([+−-]?\d+)\s*([+−×*x÷/-])\s*\(?([+−-]?\d+)\)?\s*=?\s*$/i);
    if (!match) return 'Coba hitung ulang dengan memecah bilangan berdasarkan nilai tempat.';
    const [, left, symbol, right] = match;
    a = Number(left.replace('−', '-'));
    b = Number(right.replace('−', '-'));
    op = { '+': 'add', '-': 'sub', '−': 'sub', '×': 'mul', '*': 'mul', x: 'mul', '÷': 'div', '/': 'div' }[symbol.toLowerCase()];
  }

  const format = (n) => n < 0 ? `(${n})` : String(n);
  const placeParts = (n) => {
    const { thousands, hundreds, tens, ones } = splitPlaceValues(n);
    return [thousands, hundreds, tens, ones].filter(Boolean);
  };

  if (op === 'mul') {
    const big = Math.max(Math.abs(a), Math.abs(b));
    const small = Math.min(Math.abs(a), Math.abs(b));
    if (small === 0) return 'Perkalian dengan 0 selalu menghasilkan 0.';
    const product = big * small;
    const sign = a < 0 || b < 0
      ? ` Tanda kedua faktor ${a < 0 && b < 0 ? 'sama' : 'berbeda'}, jadi hasilnya ${a * b}.`
      : '';
    if (small === 1) return `${big} × 1 = ${big}.${sign}`;
    if (small <= 4) {
      const sum = Array(small).fill(big).join(' + ');
      return `Hitung ${small} kelompok berisi ${big} dengan penjumlahan ${sum} = ${product}.${sign}`;
    }

    const parts = big > 10 ? placeParts(big) : [5, big - 5].filter(Boolean);
    if (parts.length === 1) return `Hitung ${big} kelompok berisi ${small}. Hasil kalinya ${product}.${sign}`;
    const products = parts.map((part) => part * small);
    return `Pecah ${big} menjadi ${parts.join(' + ')}. Kalikan tiap bagian dengan ${small}, lalu jumlahkan ${products.join(' + ')} = ${product}.${sign}`;
  }

  if (op === 'add' || op === 'sub') {
    const change = op === 'add' ? b : -b;
    if (change === 0) return `Bilangan tetap ${a} saat ditambah atau dikurangi 0.`;
    const operator = change < 0 ? '−' : '+';
    const steps = placeParts(change).map((part) => ` ${operator} ${part}`).join('');
    const action = change < 0 ? 'kurangi' : 'tambahkan';
    return `Mulai dari ${a}, lalu ${action} dari nilai tempat terbesar. ${a}${steps} = ${a + change}.`;
  }

  if (op === 'div' && b !== 0) {
    return `Cari bilangan yang jika dikali ${b} menghasilkan ${a}. Karena ${format(b)} × ${format(a / b)} = ${a}, hasil baginya ${a / b}.`;
  }

  return 'Coba hitung ulang menggunakan operasi kebalikannya.';
}

export function generateTargetedQuestions(targetSpec, count = 10) {
  const questions = [];
  const type = targetSpec?.type || 'op';

  for (let i = 0; i < count; i++) {
    if (type === 'fraction') {
      const targetFrac = FRACTIONS.find((f) => f.fraction === targetSpec.fraction) || FRACTIONS[0];
      const sameDenom = FRACTIONS.filter((f) => f.den === targetFrac.den);
      // 65% fokus ke pecahan utama, 35% variasi penyebut yang sama
      const chosen =
        Math.random() < 0.65 || sameDenom.length <= 1
          ? targetFrac
          : sameDenom[Math.floor(Math.random() * sameDenom.length)];
      const modes = ['fractionToDecimal', 'fractionToPercent', 'decimalToFraction', 'percentToFraction'];
      const mode = modes[i % modes.length];
      let prompt = '';
      let display = '';
      let correctDisplay = '';
      if (mode === 'fractionToDecimal') {
        prompt = 'Ubah pecahan ke desimal';
        display = chosen.fraction;
        correctDisplay = chosen.decimalDisplay;
      } else if (mode === 'fractionToPercent') {
        prompt = 'Ubah pecahan ke persen';
        display = chosen.fraction;
        correctDisplay = chosen.percentDisplay;
      } else if (mode === 'decimalToFraction') {
        prompt = 'Ubah desimal ke pecahan';
        display = chosen.decimalDisplay;
        correctDisplay = chosen.fraction;
      } else {
        prompt = 'Ubah persen ke pecahan';
        display = chosen.percentDisplay;
        correctDisplay = chosen.fraction;
      }
      questions.push({
        id: `td-${i}-${Date.now()}`,
        kind: 'fraction',
        mode,
        item: chosen,
        prompt,
        display,
        text: `${prompt} ${display}`,
        correctDisplay,
        op: 'fractions',
      });
      continue;
    }

    if (type === 'mul-pair' && targetSpec.a && targetSpec.b) {
      const swap = i % 2 === 1;
      const a = swap ? targetSpec.b : targetSpec.a;
      const b = swap ? targetSpec.a : targetSpec.b;
      questions.push({
        id: `td-${i}-${Date.now()}`,
        kind: 'math',
        text: `${a} × ${b} =`,
        answer: a * b,
        op: 'mul',
        numA: a,
        numB: b,
        placeValueLevel: Math.max(a, b) >= 10 ? 'puluhan' : 'satuan',
        hasCarryOrBorrow: Math.max(a, b) > 10,
      });
      continue;
    }

    if (type === 'divisor' && targetSpec.divisor) {
      const d = Math.max(2, Number(targetSpec.divisor));
      const ans = randomInt(2, 15);
      const a = d * ans;
      questions.push({
        id: `td-${i}-${Date.now()}`,
        kind: 'math',
        text: `${a} ÷ ${d} =`,
        answer: ans,
        op: 'div',
        numA: a,
        numB: d,
        placeValueLevel: a >= 100 ? 'ratusan' : 'puluhan',
        hasCarryOrBorrow: false,
      });
      continue;
    }

    // Pola Penjumlahan / Pengurangan berdasarkan nilai tempat & carry/borrow
    const op = targetSpec?.op === 'sub' ? 'sub' : targetSpec?.op === 'mul' ? 'mul' : 'add';
    const wantCarry = Boolean(targetSpec?.carry);
    const level = targetSpec?.level || 'puluhan';
    let a = 24;
    let b = 15;

    for (let tries = 0; tries < 25; tries++) {
      if (level === 'ratusan') {
        a = randomInt(120, 890);
        b = op === 'sub' ? randomInt(110, Math.max(115, a - 10)) : randomInt(110, 850);
      } else if (level === 'satuan') {
        a = randomInt(2, 9);
        b = op === 'sub' ? randomInt(1, a) : randomInt(2, 9);
      } else {
        a = randomInt(21, 96);
        b = op === 'sub' ? randomInt(11, Math.max(12, a - 2)) : randomInt(12, 89);
      }
      const hasCarry =
        op === 'add'
          ? (a % 10) + (b % 10) >= 10 || Math.floor((a % 100) / 10) + Math.floor((b % 100) / 10) >= 10
          : (a % 10) < (b % 10);
      if (hasCarry === wantCarry) break;
    }

    const answer = op === 'sub' ? a - b : op === 'mul' ? a * b : a + b;
    const sym = op === 'sub' ? '-' : op === 'mul' ? '×' : '+';
    questions.push({
      id: `td-${i}-${Date.now()}`,
      kind: 'math',
      text: `${a} ${sym} ${b} =`,
      answer,
      op,
      numA: a,
      numB: b,
      placeValueLevel: level,
      hasCarryOrBorrow: wantCarry,
    });
  }

  return questions;
}

export function formatMinutes(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '-';
  const minutes = ms / 60000;
  return `${minutes.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 1 })} menit`;
}
