import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { fetchLeaderboard } from '../lib/api';
import { AnimatedNumber, useSmoothScroll } from '../lib/motion';
import { IconAlert } from './Icons';

export default function LeaderboardView({ onStartPractice }) {
  const { prefersReducedMotion } = useSmoothScroll();
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('loading');
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = useCallback(async () => {
    setStatus('loading');
    setErrorMsg('');
    try {
      const data = await fetchLeaderboard();
      setRows(data.leaderboard || []);
      setStatus('ready');
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memuat papan peringkat dari server.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const topScore = rows.length > 0 ? Math.max(1, ...rows.map((r) => r.averageScore || 0)) : 1;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--color-ink-charcoal)]">
            Papan Peringkat
          </h1>
          <p className="text-sm text-[var(--color-slate-veil)]">
            Sepuluh besar siswa berdasarkan rata-rata skor dari seluruh sesi ujian.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={status === 'loading'}
          className="qz-btn-utility min-h-[40px] px-4 text-xs sm:text-sm disabled:opacity-60"
        >
          {status === 'loading' ? 'Memuat...' : 'Muat Ulang'}
        </button>
      </header>

      {status === 'loading' && (
        <div
          role="status"
          aria-live="polite"
          className="qz-card p-6 text-sm text-[var(--color-slate-veil)]"
        >
          Memuat data papan peringkat...
        </div>
      )}

      {status === 'error' && (
        <div
          role="alert"
          className="p-5 rounded-[8px] bg-[var(--color-wrong-bg)] border border-[var(--color-wrong)] space-y-3"
        >
          <p className="text-sm font-semibold text-[var(--color-wrong)] flex items-center gap-2">
            <IconAlert className="w-4 h-4 shrink-0" />
            <span>Tidak dapat memuat papan peringkat</span>
          </p>
          <p className="text-sm text-[var(--color-ink-charcoal)]">{errorMsg}</p>
          <button
            type="button"
            onClick={loadData}
            className="qz-btn-pill min-h-[40px] px-5 text-xs sm:text-sm"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {status === 'ready' && rows.length === 0 && (
        <div className="qz-card p-6 space-y-3">
          <h2 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
            Belum ada skor yang tercatat
          </h2>
          <p className="text-sm text-[var(--color-slate-veil)]">
            Selesaikan satu sesi ujian berbatas waktu untuk masuk ke papan peringkat.
          </p>
          <button
            type="button"
            onClick={onStartPractice}
            className="qz-btn-pill min-h-[44px] px-6 text-sm"
          >
            Mulai Latihan Sekarang
          </button>
        </div>
      )}

      {status === 'ready' && rows.length > 0 && (
        <ol className="space-y-3">
          {rows.map((item, idx) => {
            const rank = idx + 1;
            const isTop = rank === 1;
            const widthPct = Math.max(8, Math.round(((item.averageScore || 0) / topScore) * 100));

            return (
              <motion.li
                key={`${item.nama}-${idx}`}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.25,
                  delay: prefersReducedMotion ? 0 : Math.min(idx * 0.03, 0.24),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`qz-card p-4 sm:p-5 space-y-3 ${
                  isTop ? 'border-[var(--color-iris-bolt)]' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`font-math w-9 h-9 rounded-[200px] flex items-center justify-center text-sm font-bold shrink-0 ${
                        isTop
                          ? 'bg-[var(--color-iris-bolt)] text-white'
                          : 'bg-[var(--color-chalk-canvas)] text-[var(--color-ink-charcoal)]'
                      }`}
                    >
                      {rank}
                    </span>
                    <div className="min-w-0">
                      <p className="text-base font-semibold text-[var(--color-ink-charcoal)] truncate">
                        {item.nama}
                      </p>
                      <p className="text-xs text-[var(--color-slate-veil)]">
                        {item.totalExams} ujian selesai
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-xs text-[var(--color-slate-veil)]">Rata-rata</p>
                    <AnimatedNumber
                      value={item.averageScore}
                      className="font-math text-xl font-bold text-[var(--color-iris-bolt)]"
                    />
                  </div>
                </div>

                <div className="h-1.5 w-full rounded-[200px] bg-[var(--color-chalk-canvas)] overflow-hidden">
                  <motion.div
                    initial={{ width: prefersReducedMotion ? `${widthPct}%` : '0%' }}
                    animate={{ width: `${widthPct}%` }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full rounded-[200px] bg-[var(--color-iris-bolt)]"
                  />
                </div>
              </motion.li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
