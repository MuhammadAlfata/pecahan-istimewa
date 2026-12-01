// Konfigurasi terpusat untuk Adaptive Multiplication Learning Engine
// Semua parameter pembelajaran dapat disesuaikan tanpa mengubah logika inti.

export const ADAPTIVE_CONFIG = {
  // Rentang default perkalian 1..12 (78 fakta kanonik, 144 orientasi)
  defaultRange: { min: 1, max: 12 },

  // Bobot Mastery Score (skala 0-100): Recent Accuracy 60%, Fluency 20%, Consistency 20%
  masteryWeights: {
    recentAccuracy: 0.6,
    fluency: 0.2,
    consistency: 0.2,
  },

  // Jendela percobaan terbaru untuk menghitung Recent Accuracy & EWMA
  recentWindowSize: 6,
  ewmaAlpha: 0.35,

  // Target kelancaran waktu respons (hanya jawaban benar tanpa bantuan)
  fluencyMs: {
    fast: 2000, // <= 2.0 detik -> skor kelancaran 100
    slow: 8000, // >= 8.0 detik -> skor kelancaran 10
  },

  // Jumlah jawaban benar beruntun untuk skor konsistensi 100
  consistencyStreakTarget: 5,

  // Ambang batas status penguasaan
  statusThresholds: {
    mastered: 85,
    learning: 50,
  },

  // Interval Spaced Repetition dalam jam (1 menit -> 5 menit -> 1 jam -> 1 hari -> 3 hari -> 7 hari -> 14 hari)
  spacedIntervalsHours: [1 / 60, 5 / 60, 1, 24, 72, 168, 336],

  // Aturan keberagaman (Diversity Engine)
  diversity: {
    minCooldownQuestions: 3, // Jangan ulang fakta kanonik yang sama dalam 3 soal terakhir
    maxSameOperandInRow: 2, // Hindari angka pengali yang sama muncul >2 kali berturut-turut
  },

  // Parameter sistem skor adil (Scoring Engine)
  scoring: {
    baseCorrect: 10,
    speedBonusFast: 4,
    adaptiveDifficultyBonus: 3, // Bonus adil saat menjawab benar fakta yang belum dikuasai
    wrongPenalty: -5,
  },
};
