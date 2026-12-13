// Lightweight, reversible ID -> EN DOM translator for Math Master.
// Stores original Indonesian text in a WeakMap so switching back to ID restores exact originals.

const originalTextMap = new WeakMap();
const originalPlaceholderMap = new WeakMap();
const trackedTextNodes = new Set();
const trackedInputs = new Set();

// Exact full-string matches (checked first for highest accuracy)
const EXACT_MAP = new Map([
  // Common navigation & buttons
  ['Topik', 'Topics'],
  ['Semua Topik', 'All Topics'],
  ['Belajar', 'Learn'],
  ['Latihan', 'Practice'],
  ['Ujian', 'Exam'],
  ['Ujian TIU', 'TIU Exam'],
  ['Belajar · Ujian', 'Learn · Exam'],
  ['Belajar · Ujian TIU', 'Learn · TIU Exam'],
  ['Kode Room · Tarik Tambang', 'Room Code · Tug of War'],
  ['Kembali', 'Back'],
  ['Tutup', 'Close'],
  ['Batal', 'Cancel'],
  ['Mulai', 'Start'],
  ['Mulai Ujian', 'Start Exam'],
  ['Ulangi Ujian', 'Retry Exam'],
  ['Akhiri Ujian', 'End Exam'],
  ['Atur Soal', 'Settings'],
  ['Terapkan & Mulai', 'Apply & Start'],
  ['Kirim', 'Submit'],
  ['Cek', 'Check'],
  ['Cek Jawaban', 'Check Answer'],
  ['Lanjut', 'Next'],
  ['Sebelumnya', 'Previous'],
  ['Berikutnya', 'Next'],
  ['Soal Berikutnya', 'Next Question'],
  ['Mulai Latihan', 'Start Practice'],
  ['Ujian Target', 'Target Exam'],
  ['Masuk Akun', 'Sign In'],

  // Operations & Topics
  ['Hitung Cepat', 'Speed Math'],
  ['Pecahan Istimewa', 'Special Fractions'],
  ['Aturan Pembagian', 'Divisibility Rules'],
  ['Bilangan Khusus', 'Special Numbers'],
  ['Mode Duel Online', 'Online Duel Mode'],
  ['+ Tambah', '+ Add'],
  ['− Kurang', '− Subtract'],
  ['× Perkalian', '× Multiply'],
  ['÷ Pembagian', '÷ Divide'],
  ['× Kali', '× Multiply'],
  ['÷ Bagi', '÷ Divide'],
  ['Operasi + − × ÷', 'Operations + − × ÷'],
  ['Kartu Pecahan', 'Fraction Cards'],
  ['Pembagi 2 sampai 8', 'Divisors 2 to 8'],
  ['Tantang Online', 'Online Challenge'],
  ['Jawab cepat untuk tarik tali', 'Answer fast to pull the rope'],
  ['Saringan 1–100 & Deret Khusus', 'Sieve 1–100 & Special Sequences'],

  // Speed Math settings & exam UI
  ['Mode Soal', 'Question Mode'],
  ['Normal', 'Normal'],
  ['Tebak Pasangan', 'Find the Pair'],
  ['Operasi (minimal 1)', 'Operations (at least 1)'],
  ['Rentang angka (Min – Maks)', 'Number range (Min – Max)'],
  ['Angka minimal', 'Min number'],
  ['Angka maksimal', 'Max number'],
  ['Tipe bilangan', 'Number type'],
  ['Positif saja', 'Positive only'],
  ['Positif & negatif', 'Positive & negative'],
  ['Durasi ujian', 'Exam duration'],
  ['1 menit', '1 min'],
  ['3 menit', '3 min'],
  ['5 menit', '5 min'],
  ['10 menit', '10 min'],
  ['Tanpa batas', 'Unlimited'],
  ['Target skor (opsional)', 'Target score (optional)'],
  ['Skor akhir', 'Final score'],
  ['Jawaban benar', 'Correct answers'],
  ['Total waktu', 'Total time'],
  ['Rata-rata/soal', 'Avg/question'],
  ['Rincian skor', 'Score breakdown'],
  ['Periksa jawaban', 'Review answers'],
  ['Jawabanmu', 'Your answer'],
  ['Kunci', 'Answer key'],
  ['Waktu respons', 'Response time'],
  ['Cara cepat', 'Quick trick'],
  ['Hasil Ujian Hitung Cepat', 'Speed Math Exam Results'],

  // Addition / Subtraction / Multiplication Lessons
  ['Latihan Penjumlahan', 'Practice Addition'],
  ['Latihan Pengurangan', 'Practice Subtraction'],
  ['Latihan Perkalian', 'Practice Multiplication'],
  ['Latihan Pembagian', 'Practice Division'],
  ['Catatan Materi Belajar Interaktif', 'Interactive Study Notes'],
  ['Teknik Penjumlahan Mental (Luar Kepala)', 'Mental Addition Technique (In Your Head)'],
  ['Teknik Pengurangan Mental (Luar Kepala)', 'Mental Subtraction Technique (In Your Head)'],
  ['Teknik Perkalian Mental', 'Mental Multiplication Technique'],
  ['1. Prinsip Dasar', '1. Core Principles'],
  ['2. Pola Penerapan dan Contoh Soal', '2. Patterns & Worked Examples'],
  ['3. Catatan Pedagogis untuk Latihan', '3. Practice Tips'],
  ['Pilih salah satu prinsip untuk mencoba langsung', 'Select a principle to try it live'],
  ['Kelipatan 10', 'Multiples of 10'],
  ['Kelipatan 10 dan 100', 'Multiples of 10 and 100'],
  ['Dekomposisi Nilai Tempat', 'Place-Value Decomposition'],
  ['Memecah Pengurang (Subtrahend)', 'Splitting the Subtrahend'],
  ['Arah Pengerjaan (Kiri ke Kanan)', 'Left-to-Right Direction'],
  ['Semua dari 9, Terakhir dari 10', 'All from 9, Last from 10'],
  ['Dekomposisi Kiri ke Kanan', 'Left-to-Right Decomposition'],
  ['Dekomposisi Mental', 'Mental Decomposition'],
  ['Jarimatika (6–10 & Trik 9)', 'Finger Math (6–10 & Trick of 9)'],
  ['Saringan Tabel 1–10', '1–10 Table Filter'],
  ['Drill Lisan Interaktif', 'Interactive Oral Drill'],
  ['Dengarkan Soal', 'Listen to Question'],
  ['Tampilkan Langkah', 'Show Steps'],
  ['Sembunyikan Langkah', 'Hide Steps'],
  ['Soal Baru', 'New Question'],

  // Report & Analytics
  ['Lancar', 'Fluent'],
  ['Lambat', 'Slow'],
  ['Sering Salah', 'Frequent Errors'],
  ['Belum Dilatih', 'Unpracticed'],
  ['Penguasaan (Mastery)', 'Mastery'],
  ['Cakupan (Coverage)', 'Coverage'],
  ['Jadwal Ulang (SRS)', 'Due for Review (SRS)'],
  ['Heatmap Penguasaan Perkalian Adaptif (1–12)', 'Adaptive Multiplication Mastery Heatmap (1–12)'],
  ['Peta Nilai Tempat & Kondisi Simpan/Pinjam', 'Place-Value & Carry/Borrow Map'],
  ['Kurva Kelelahan & Ketahanan Mental Sesi', 'Session Fatigue & Mental Stamina Curve'],
  ['Jejak Soal Bermasalah (Mistake Log)', 'Mistake Log'],
  ['Fokus Stabil Sepanjang Sesi', 'Steady Focus Throughout Session'],

  // Special Numbers
  ['Prima 1–100', 'Primes 1–100'],
  ['Ganjil & Genap', 'Odd & Even'],
  ['Kuadrat & Kubik', 'Squares & Cubes'],
  ['Deret Khusus', 'Special Sequences'],
  ['Suku ke-n (Un)', 'nth Term (Un)'],
  ['Aritmatika', 'Arithmetic'],
  ['Geometri', 'Geometric'],

  // Special Fractions (Flashcards & Quiz)
  ['Semua penyebut', 'All denominators'],
  ['Istilah (Pecahan)', 'Term (Fraction)'],
  ['Definisi (Desimal & Persen)', 'Definition (Decimal & Percent)'],
  ['Klik atau ketuk kartu untuk membalik', 'Click or tap card to flip'],
  ['Klik lagi untuk kembali', 'Click again to flip back'],
  ['Acak Kartu', 'Shuffle Cards'],
  ['Urutkan', 'Sort'],
  ['Selesai Belajar', 'Finish Study'],
  ['Filter Penyebut', 'Filter Denominators'],
  ['Pilih Semua', 'Select All'],
  ['Desimal', 'Decimal'],
  ['Persen', 'Percent'],
  ['Pecahan', 'Fraction'],
  ['Ketik jawaban...', 'Type your answer...'],

  // Divisibility
  ['Habis dibagi', 'Divisible'],
  ['Tidak habis dibagi', 'Not divisible'],
  ['Ya, habis dibagi', 'Yes, divisible'],
  ['Tidak habis', 'Not divisible'],
  ['Pembuktian', 'Proof'],
  ['Aturan', 'Rule'],

  // Leaderboard & Pomodoro & Auth
  ['Papan Peringkat', 'Leaderboard'],
  ['Belum ada data peringkat.', 'No leaderboard data yet.'],
  ['Pomodoro & Timer Latihan', 'Pomodoro & Practice Timer'],
  ['Atur target jumlah soal, durasi per soal, dan pengingat suara sebelum waktu habis.', 'Set your target question count, duration per question, and sound alert before time runs out.'],
  ['Suara Aktif', 'Sound On'],
  ['Suara Mati', 'Sound Off'],
  ['Tes Suara', 'Test Sound'],
  ['Latihan Soal (Pacer)', 'Question Pacer'],
  ['Pomodoro Klasik', 'Classic Pomodoro'],
  ['Pengaturan Latihan Soal', 'Question Pacer Settings'],
  ['Pengaturan Pomodoro', 'Pomodoro Settings'],
  ['Jumlah Soal', 'Number of Questions'],
  ['Waktu per Soal', 'Time per Question'],
  ['Menit', 'Minutes'],
  ['Detik', 'Seconds'],
  ['Estimasi total:', 'Estimated total:'],
  ['Otomatis lanjut ke soal berikutnya saat waktu habis', 'Auto-advance to next question when time runs out'],
  ['Pengingat Suara Sebelum Habis (detik)', 'Sound Alert Before Time Up (sec)'],
  ['Mati', 'Off'],
  ['Fokus', 'Focus'],
  ['Istirahat Pendek', 'Short Break'],
  ['Istirahat Panjang', 'Long Break'],
  ['Jeda', 'Pause'],
  ['Reset', 'Reset'],
  ['Lanjutkan', 'Resume'],
  ['Nama lengkap', 'Full name'],
  ['Kata sandi', 'Password'],
  ['Masuk ke Akun', 'Sign In to Account'],
  ['Buat Akun Baru', 'Create New Account'],

  // Duel Mode
  ['Buat Room', 'Create Room'],
  ['Gabung Room', 'Join Room'],
  ['Tutup Room', 'Close Room'],
  ['Riwayat Duel', 'Duel History'],
  ['Salin Kode', 'Copy Code'],
  ['Kode Disalin', 'Code Copied'],
  ['Menunggu Lawan', 'Waiting for Opponent'],
]);

// Phrase / pattern replacements applied in order when not an exact match
const PHRASE_RULES = [
  [/Jumlahkan angka dari kiri ke kanan dengan memecah ratusan, puluhan, dan satuan seperti menghitung lembar uang\./g, 'Add numbers from left to right by splitting hundreds, tens, and ones just like counting banknotes.'],
  [/Kurangi angka dari kiri ke kanan dengan memecah bilangan pengurang menjadi ratusan, puluhan, dan satuan tanpa pinjam-meminjam\./g, 'Subtract from left to right by splitting the subtrahend into hundreds, tens, and ones without borrowing.'],
  [/Bunyi peringatan akan berbunyi (.+?) sebelum waktu habis, diikuti hitungan mundur\./g, 'Alert sound will play $1 before time is up, followed by a countdown.'],
  [/Soal (\d+) dari (\d+)/g, 'Question $1 of $2'],
  [/\/ soal/g, '/ question'],
  [/ dtk/g, ' sec'],
  [/Estimasi total:/g, 'Estimated total:'],
  [/kartu pecahan aktif/g, 'active fraction cards'],
  [/Penyebut /g, 'Denominator '],
  [/Pembilang /g, 'Numerator '],
  [/Sumber Video:/g, 'Video Source:'],
  [/Setara dengan /g, 'Equals '],
  [/habis dibagi /g, 'divisible by '],
  [/Ujian tanpa batas/g, 'Unlimited exam'],
  [/Skor disimpan ke Rapor/g, 'Score saved to Report'],
  [/detik\/soal/g, 'sec/question'],
  [/ detik/g, ' sec'],
  [/ menit/g, ' min'],
  [/ soal/g, ' questions'],
  [/ benar/g, ' correct'],
  [/ salah/g, ' wrong'],
  [/ lambat/g, ' slow'],
  [/Skor:/g, 'Score:'],
  [/Ujian:/g, 'Exam:'],
  [/Soal /g, 'Question '],
  [/Contoh:/g, 'Example:'],
  [/Contoh /g, 'Example '],
  [/Kategori/g, 'Category'],
  [/Proses Berpikir/g, 'Thinking Process'],
  [/Hasil/g, 'Result'],
  [/Puluhan/g, 'Tens'],
  [/Ratusan/g, 'Hundreds'],
  [/Satuan/g, 'Ones'],
  [/Tanpa Menyimpan/g, 'No Carry'],
  [/Menyimpan/g, 'With Carry'],
  [/Sederhana/g, 'Simple'],
  [/Kompleks/g, 'Complex'],
  [/Prinsip Dasar/g, 'Core Principles'],
  [/Latihan /g, 'Practice '],
  [/Ujian /g, 'Exam '],
  [/Belajar /g, 'Learn '],
  [/Peringkat/g, 'Leaderboard'],
  [/Lihat Semua/g, 'View All'],
  [/Lihat Rapor/g, 'View Report'],
  [/Masuk/g, 'Sign In'],
  [/Keluar/g, 'Sign Out'],
  [/Daftar/g, 'Sign Up'],
];

function translateString(text) {
  if (!text || !text.trim()) return text;
  const leading = text.match(/^\s*/)[0];
  const trailing = text.match(/\s*$/)[0];
  const trimmed = text.trim();

  if (EXACT_MAP.has(trimmed)) {
    return leading + EXACT_MAP.get(trimmed) + trailing;
  }

  let out = trimmed;
  for (const [pattern, replacement] of PHRASE_RULES) {
    out = out.replace(pattern, replacement);
  }
  return leading + out + trailing;
}

function processTextNode(node, lang) {
  if (!node || node.nodeType !== Node.TEXT_NODE) return;
  const parent = node.parentElement;
  if (!parent) return;
  const tag = parent.tagName;
  if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'CODE') return;
  if (parent.closest('[data-no-auto-translate="true"]')) return;

  if (lang === 'en') {
    const current = node.nodeValue;
    if (!originalTextMap.has(node)) {
      originalTextMap.set(node, current);
      trackedTextNodes.add(node);
    }
    const orig = originalTextMap.get(node);
    const translated = translateString(orig);
    if (translated !== current) {
      node.nodeValue = translated;
    }
  } else if (originalTextMap.has(node)) {
    const orig = originalTextMap.get(node);
    if (node.nodeValue !== orig) {
      node.nodeValue = orig;
    }
  }
}

function processInput(el, lang) {
  if (!el || !el.getAttribute) return;
  const ph = el.getAttribute('placeholder');
  if (!ph) return;
  if (lang === 'en') {
    if (!originalPlaceholderMap.has(el)) {
      originalPlaceholderMap.set(el, ph);
      trackedInputs.add(el);
    }
    const orig = originalPlaceholderMap.get(el);
    const translated = translateString(orig);
    if (translated !== ph) {
      el.setAttribute('placeholder', translated);
    }
  } else if (originalPlaceholderMap.has(el)) {
    const orig = originalPlaceholderMap.get(el);
    if (ph !== orig) {
      el.setAttribute('placeholder', orig);
    }
  }
}

export function applyDomTranslation(root, lang) {
  if (!root || typeof document === 'undefined') return;
  if (lang === 'id') {
    trackedTextNodes.forEach((node) => {
      if (node.isConnected && originalTextMap.has(node)) {
        const orig = originalTextMap.get(node);
        if (node.nodeValue !== orig) node.nodeValue = orig;
      }
    });
    trackedInputs.forEach((el) => {
      if (el.isConnected && originalPlaceholderMap.has(el)) {
        const orig = originalPlaceholderMap.get(el);
        if (el.getAttribute('placeholder') !== orig) el.setAttribute('placeholder', orig);
      }
    });
    return;
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  while (current) {
    processTextNode(current, lang);
    current = walker.nextNode();
  }
  root.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((el) => {
    processInput(el, lang);
  });
}

export function observeDomTranslation(root, lang) {
  if (!root || typeof MutationObserver === 'undefined') return () => {};
  applyDomTranslation(root, lang);
  if (lang !== 'en') return () => {};

  let scheduled = false;
  const run = () => {
    scheduled = false;
    applyDomTranslation(root, 'en');
  };

  const observer = new MutationObserver(() => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(run);
    }
  });

  observer.observe(root, {
    childList: true,
    subtree: true,
    characterData: false,
  });

  return () => observer.disconnect();
}
