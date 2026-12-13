import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { observeDomTranslation } from './autoTranslate';

const STORAGE_KEY = 'math_master_lang_v1';

const DICT = {
  id: {
    // Nav & Shell
    skipToMain: 'Lewati ke konten utama',
    navPractice: 'Latihan',
    navRank: 'Peringkat',
    navReport: 'Rapor',
    navTeacher: 'Guru',
    hello: 'Halo,',
    signOut: 'Keluar',
    signIn: 'Masuk',
    register: 'Daftar Akun',

    // Home / PracticeMenu
    welcome: 'Selamat datang,',
    welcomeSub: 'Pilih topik di bawah. Di setiap topik tersedia mode Belajar dan Ujian.',
    chooseTopicTitle: 'Pilih Topik Belajar & Latihan',
    chooseTopicSub: 'Kamu bisa langsung belajar sekarang, atau masuk dengan akun supaya skor ujianmu tercatat di Rapor.',
    viewReport: 'Lihat Rapor Statistik',
    streakDays: 'Hari Streak',
    dailyTargetDone: 'Target latihan hari ini tercapai!',
    dailyTargetPrefix: 'Target harian:',
    questionsWord: 'soal',
    orWord: 'atau',
    minutesWord: 'menit',

    // Topics
    topicFractionsTitle: 'Pecahan Istimewa',
    topicFractionsSub: 'Hafalkan kartu pecahan, desimal, dan persen, lalu uji kecepatanmu.',
    topicFractionsCta: 'Buka Pecahan Istimewa',
    topicSpeedTitle: 'Hitung Cepat',
    topicSpeedSub: 'Pelajari trik tambah, kurang, kali, bagi, lalu ukur kemampuan di ujian diagnostik.',
    topicSpeedCta: 'Buka Hitung Cepat',
    topicDivTitle: 'Aturan Pembagian',
    topicDivSub: 'Pahami ciri bilangan habis dibagi 2 sampai 8 beserta pembuktian tiap soal.',
    topicDivCta: 'Buka Aturan Pembagian',
    topicSpecialTitle: 'Bilangan Khusus',
    topicSpecialSub: 'Pelajari prima 1–100, paritas ganjil/genap, kuadrat, kubik, deret & suku ke-n TIU CPNS.',
    topicSpecialCta: 'Buka Bilangan Khusus',
    topicDuelTitle: 'Mode Duel Online',
    topicDuelSub: 'Bagikan kode room ke teman dan tanding tarik tambang secara langsung.',
    topicDuelCta: 'Mulai Duel Online',

    // Report
    reportTitle: 'Rapor & Diagnostik Kelemahan',
    reportSub: 'Peta diagnostik pembelajaran matematika untuk',
    reportGuestTitle: 'Rapor Diagnostik Siswa',
    reportGuestSub: 'Masuk ke akunmu untuk melihat peta diagnostik nilai tempat, heatmap kelemahan, dan jejak soal bermasalah.',
    filterAll: 'Semua',
    filterWeek: '1 Minggu',
    filterMonth: '1 Bulan',
    filterYear: '1 Tahun',
    chooseOp: 'Pilih Operasi:',
    opAll: 'Semua Operasi',
    opAdd: '+ Tambah',
    opSub: '− Kurang',
    opMul: '× Kali',
    opDiv: '÷ Bagi',
    opFractions: 'Pecahan Istimewa',
    opSpecial: 'Bilangan Khusus',
    priorityTitle: 'Prioritas Perbaikan Hari Ini',
    priorityAuto: 'Dihitung otomatis dari riwayat ujian',
    statSessions: 'Total sesi ujian',
    statAvgScore: 'Rata-rata skor',
    statAccuracy: 'Akurasi jawaban',
    statAvgSpeed: 'Waktu respon rata-rata',
    statStudyTime: 'Durasi belajar di app',
  },
  en: {
    // Nav & Shell
    skipToMain: 'Skip to main content',
    navPractice: 'Practice',
    navRank: 'Leaderboard',
    navReport: 'Report',
    navTeacher: 'Teacher',
    hello: 'Hi,',
    signOut: 'Sign Out',
    signIn: 'Sign In',
    register: 'Sign Up',

    // Home / PracticeMenu
    welcome: 'Welcome back,',
    welcomeSub: 'Choose a topic below. Each topic includes interactive Learn and Exam modes.',
    chooseTopicTitle: 'Choose a Study & Practice Topic',
    chooseTopicSub: 'Start learning right away, or sign in to save your exam scores and analytics to your Report.',
    viewReport: 'View Analytics Report',
    streakDays: 'Day Streak',
    dailyTargetDone: 'Daily practice goal completed!',
    dailyTargetPrefix: 'Daily goal:',
    questionsWord: 'questions',
    orWord: 'or',
    minutesWord: 'min',

    // Topics
    topicFractionsTitle: 'Special Fractions',
    topicFractionsSub: 'Memorize fraction, decimal, and percentage flashcards, then test your speed.',
    topicFractionsCta: 'Open Fractions',
    topicSpeedTitle: 'Speed Math',
    topicSpeedSub: 'Master mental addition, subtraction, multiplication, and division tricks with diagnostics.',
    topicSpeedCta: 'Open Speed Math',
    topicDivTitle: 'Divisibility Rules',
    topicDivSub: 'Learn divisibility rules for 2 through 8 with step-by-step proofs for every question.',
    topicDivCta: 'Open Divisibility',
    topicSpecialTitle: 'Special Numbers',
    topicSpecialSub: 'Learn primes 1–100, parity, squares, cubes, sequences, and nth-term formulas.',
    topicSpecialCta: 'Open Special Numbers',
    topicDuelTitle: 'Online Duel Mode',
    topicDuelSub: 'Share a room code with a friend and compete in a live tug-of-war math battle.',
    topicDuelCta: 'Start Online Duel',

    // Report
    reportTitle: 'Report & Weakness Diagnostics',
    reportSub: 'Personalized math learning diagnostics for',
    reportGuestTitle: 'Student Diagnostic Report',
    reportGuestSub: 'Sign in to view your place-value map, mastery heatmaps, accuracy trends, and mistake log.',
    filterAll: 'All Time',
    filterWeek: '1 Week',
    filterMonth: '1 Month',
    filterYear: '1 Year',
    chooseOp: 'Operation:',
    opAll: 'All Operations',
    opAdd: '+ Add',
    opSub: '− Subtract',
    opMul: '× Multiply',
    opDiv: '÷ Divide',
    opFractions: 'Special Fractions',
    opSpecial: 'Special Numbers',
    priorityTitle: 'Today’s Focus Priorities',
    priorityAuto: 'Calculated automatically from exam history',
    statSessions: 'Total exam sessions',
    statAvgScore: 'Average score',
    statAccuracy: 'Answer accuracy',
    statAvgSpeed: 'Avg response time',
    statStudyTime: 'App study duration',
  },
};

const LanguageContext = createContext({
  lang: 'id',
  setLang: () => {},
  toggleLang: () => {},
  t: (key) => DICT.id[key] || key,
});

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    if (typeof window === 'undefined') return 'id';
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'en' ? 'en' : 'id';
    } catch {
      return 'id';
    }
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    const root = typeof document !== 'undefined' ? document.getElementById('root') : null;
    return observeDomTranslation(root, lang);
  }, [lang]);

  const value = useMemo(() => {
    const table = DICT[lang] || DICT.id;
    return {
      lang,
      setLang,
      toggleLang: () => setLang((prev) => (prev === 'id' ? 'en' : 'id')),
      t: (key, fallback) => table[key] ?? DICT.id[key] ?? fallback ?? key,
    };
  }, [lang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
