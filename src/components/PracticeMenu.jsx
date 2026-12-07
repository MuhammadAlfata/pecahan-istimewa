import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { motion } from 'motion/react';
import { fetchLeaderboard, fetchUserAnalytics } from '../lib/api';
import { useSmoothScroll } from '../lib/motion';
import { computeStreakStats } from '../lib/streak';
import { IconCheck, IconNext } from './Icons';

const TOPIC_CARDS = [
  {
    id: 'fractions',
    title: 'Pecahan Istimewa',
    subtitle: 'Hafalkan kartu pecahan, desimal, dan persen, lalu uji kecepatanmu.',
    cta: 'Buka Pecahan Istimewa',
    pastel: 'var(--pastel-violet)',
    modes: 'Belajar · Ujian',
    frontLabel: 'Kartu Pecahan',
    frontMain: '3/8 = 0.375',
    frontSub: 'Setara dengan 37.5%',
  },
  {
    id: 'speedMath',
    title: 'Hitung Cepat',
    subtitle: 'Pelajari trik tambah, kurang, kali, bagi, lalu ukur kemampuan di ujian diagnostik.',
    cta: 'Buka Hitung Cepat',
    pastel: 'var(--pastel-peach)',
    modes: 'Belajar · Ujian',
    frontLabel: 'Operasi + − × ÷',
    frontMain: '14 × 6 = 84',
    frontSub: '(10 × 6) + (4 × 6)',
  },
  {
    id: 'divisibility',
    title: 'Aturan Pembagian',
    subtitle: 'Pahami ciri bilangan habis dibagi 2 sampai 8 beserta pembuktian tiap soal.',
    cta: 'Buka Aturan Pembagian',
    pastel: 'var(--pastel-cyan)',
    modes: 'Belajar · Ujian',
    frontLabel: 'Pembagi 2 sampai 8',
    frontMain: '861 ÷ 3',
    frontSub: '8 + 6 + 1 = 15 (habis dibagi 3)',
  },
  {
    id: 'specialNumbers',
    title: 'Bilangan Khusus',
    subtitle: 'Pelajari prima 1–100, paritas ganjil/genap, kuadrat, kubik, dan deret khusus TIU CPNS.',
    cta: 'Buka Bilangan Khusus',
    pastel: 'var(--pastel-violet)',
    modes: 'Belajar · Ujian TIU',
    frontLabel: 'TIU CPNS',
    frontMain: 'Prima · n² · n³',
    frontSub: 'Saringan 1–100 & Deret Khusus',
  },
  {
    id: 'duel',
    title: 'Mode Duel Online',
    subtitle: 'Bagikan kode room ke teman dan tanding tarik tambang secara langsung.',
    cta: 'Mulai Duel Online',
    pastel: 'var(--pastel-magenta)',
    modes: 'Kode Room · Tarik Tambang',
    frontLabel: 'Tantang Online',
    frontMain: 'P1 ⇄ P2',
    frontSub: 'Jawab cepat untuk tarik tali',
  },
];

export default function PracticeMenu({
  user,
  onOpenAuth,
  onLogout,
  onSelectTopic,
  onOpenReport,
  onOpenLeaderboard,
}) {
  const { prefersReducedMotion } = useSmoothScroll();
  const [topLeaders, setTopLeaders] = useState([]);
  const [userSessions, setUserSessions] = useState([]);
  const containerRef = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion || !containerRef.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.qz-topic-card',
        { y: 16, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.45,
          stagger: 0.07,
          ease: 'power3.out',
          clearProps: 'transform',
        }
      );
    }, containerRef);
    return () => ctx.revert();
  }, [prefersReducedMotion]);

  useEffect(() => {
    fetchLeaderboard()
      .then((res) => setTopLeaders((res.leaderboard || []).slice(0, 3)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user?._id) {
      setUserSessions([]);
      return;
    }
    fetchUserAnalytics(user._id)
      .then((data) => setUserSessions(data.sessions || []))
      .catch(() => {});
  }, [user?._id]);

  const streak = useMemo(
    () => computeStreakStats(userSessions, user?._id),
    [userSessions, user?._id]
  );

  return (
    <div ref={containerRef} className="space-y-8">
      {/* Compact Welcome / Sign-In Banner */}
      {user ? (
        <section className="qz-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h1 className="text-xl sm:text-2xl font-semibold text-[var(--color-ink-charcoal)]">
              Selamat datang,{' '}
              <span className="text-[var(--color-iris-bolt)] font-bold">{user.nama}</span>!
            </h1>
            <p className="text-sm text-[var(--color-slate-veil)]">
              Pilih topik di bawah. Di setiap topik tersedia mode Belajar, Latihan, dan Ujian.{' '}
              <button
                type="button"
                onClick={onLogout}
                className="text-[var(--color-iris-bolt)] hover:underline ml-1"
              >
                Keluar
              </button>
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenReport}
            className="qz-btn-pill-outline min-h-[42px] px-5 py-2 text-sm inline-flex items-center justify-center gap-2 shrink-0"
          >
            <span>Lihat Rapor Statistik</span>
            <IconNext className="w-4 h-4" />
          </button>
        </section>
      ) : (
        <section className="qz-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-semibold text-[var(--color-ink-charcoal)]">
              Pilih Topik Belajar &amp; Latihan
            </h1>
            <p className="text-sm text-[var(--color-slate-veil)]">
              Kamu bisa langsung belajar sekarang, atau masuk dengan akun supaya skor ujianmu tercatat di Rapor.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="qz-btn-pill min-h-[42px] px-5 py-2 text-sm"
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="qz-btn-pill-outline min-h-[42px] px-5 py-2 text-sm"
            >
              Daftar Akun
            </button>
          </div>
        </section>
      )}

      {/* Strip Streak Harian & Target Harian */}
      <section
        aria-label="Streak dan target harian"
        className="qz-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5">
          <div className="px-3.5 py-2 rounded-[8px] bg-[var(--color-lilac-wash)] border border-[var(--color-iris-bolt)]/30 text-center shrink-0">
            <span className="font-math text-xl font-bold text-[var(--color-iris-bolt)] block leading-none">
              {streak.currentStreak}
            </span>
            <span className="text-[10px] font-semibold text-[var(--color-deep-indigo)]">
              Hari Streak
            </span>
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
              {streak.todayDone
                ? 'Target latihan hari ini tercapai!'
                : `Target harian: ${streak.todayQuestions}/${streak.dailyQuestionTarget} soal atau ${streak.todayStudyMin}/${streak.dailyMinTarget} menit`}
            </p>
            <div className="w-48 sm:w-64 h-1.5 rounded-[200px] bg-[var(--color-mist-border)] overflow-hidden">
              <div
                className="h-full bg-[var(--color-iris-bolt)] transition-all duration-300"
                style={{ width: `${streak.todayProgressPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {streak.last7Days.map((day) => (
            <div
              key={day.key}
              title={`${day.label}: ${day.active ? 'Aktif' : 'Belum latihan'}`}
              className={`w-8 h-8 rounded-[6px] border flex flex-col items-center justify-center text-[10px] font-semibold ${
                day.active
                  ? 'bg-[var(--color-iris-bolt)] border-[var(--color-iris-bolt)] text-white'
                  : day.isToday
                    ? 'bg-[var(--color-lilac-wash)] border-[var(--color-iris-bolt)] text-[var(--color-iris-bolt)]'
                    : 'bg-[var(--color-chalk-canvas)] border-[var(--color-mist-border)] text-[var(--color-slate-veil)]'
              }`}
            >
              {day.active ? <IconCheck className="w-3.5 h-3.5" /> : day.label}
            </div>
          ))}
        </div>
      </section>

      {/* 4 Clean Topic Flashcards */}
      <section aria-label="Daftar topik utama">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {TOPIC_CARDS.map((card) => (
            <motion.button
              key={card.id}
              type="button"
              whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
              onClick={() => onSelectTopic(card.id)}
              className="qz-topic-card group text-left w-full block rounded-[24px] focus-visible:outline-offset-4"
            >
              <div
                style={{ backgroundColor: card.pastel }}
                className="qz-feature-card qz-feature-lift h-full p-6 flex flex-col justify-between gap-5"
              >
                {/* Inner White Flashcard Mockup (8px radius inset) */}
                <div className="bg-[var(--color-paper-white)] rounded-[8px] border border-[var(--color-mist-border)]/80 p-4 shadow-[var(--shadow-sm)] space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--color-slate-veil)]">
                    <span>{card.frontLabel}</span>
                    <span className="font-semibold text-[var(--color-ink-charcoal)]">
                      {card.modes}
                    </span>
                  </div>
                  <p className="font-math text-2xl sm:text-3xl font-bold text-[var(--color-ink-charcoal)] py-1">
                    {card.frontMain}
                  </p>
                  <p className="text-xs font-semibold text-[var(--color-iris-bolt)]">
                    {card.frontSub}
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <h2 className="text-2xl font-bold leading-snug text-[var(--color-ink-charcoal)]">
                      {card.title}
                    </h2>
                    <p className="text-sm font-normal leading-relaxed text-[var(--color-deep-indigo)]">
                      {card.subtitle}
                    </p>
                  </div>

                  <span className="qz-btn-pill w-full min-h-[46px] px-5 py-2.5 text-sm inline-flex items-center justify-center gap-2">
                    <span>{card.cta}</span>
                    <IconNext className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Lilac Wash Top 3 Leaderboard Preview */}
      {topLeaders.length > 0 && (
        <section
          aria-labelledby="mini-leaderboard-heading"
          className="rounded-[16px] bg-[var(--color-lilac-wash)] p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="mini-leaderboard-heading"
              className="text-lg font-semibold text-[var(--color-ink-charcoal)]"
            >
              Peringkat Teratas Saat Ini
            </h2>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="text-sm font-normal text-[var(--color-iris-bolt)] hover:underline"
            >
              Lihat papan peringkat lengkap
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {topLeaders.map((item, idx) => (
              <div
                key={`${item.nama}-${idx}`}
                className="bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] rounded-[8px] p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-[200px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)] text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--color-ink-charcoal)] truncate">
                      {item.nama}
                    </p>
                    <p className="text-xs text-[var(--color-slate-veil)]">
                      {item.totalExams} ujian
                    </p>
                  </div>
                </div>
                <span className="font-math text-lg font-bold text-[var(--color-iris-bolt)] shrink-0">
                  {item.averageScore}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
