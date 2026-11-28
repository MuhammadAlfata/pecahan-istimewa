import { useEffect, useRef, useState } from 'react';
import { fetchRankedAttempt, finishRanked, submitRankedAnswer } from '../lib/api';

const formats = {
  integer: 'Bilangan bulat, misalnya −12',
  fraction: 'Pecahan, misalnya 3/4',
  decimal: 'Desimal, misalnya 0,75',
  percent: 'Persen, misalnya 75% atau 75',
};
const formatValue = (value) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(value);
export const rankedPercent = (value) => `${formatValue(value)}%`;

export default function RankedExam({ initial, challenge, onClose, onComplete, ranking }) {
  const [attempt, setAttempt] = useState(initial);
  const [offset, setOffset] = useState(() => +new Date(initial.serverTime) - Date.now());
  const [now, setNow] = useState(Date.now);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const requestPending = useRef(false);
  const notified = useRef(false);
  const deadline = +new Date(attempt.expiresAt);
  const remaining = Math.max(0, Math.ceil((deadline - now - offset) / 1000));
  const active = attempt.state === 'active';

  useEffect(() => {
    if (!active) {
      if (!notified.current) {
        notified.current = true;
        onComplete();
      }
      return undefined;
    }
    const timer = setInterval(() => setNow(Date.now()), 150);
    return () => clearInterval(timer);
  }, [active, onComplete]);

  const synchronize = (next) => {
    setOffset(+new Date(next.serverTime) - Date.now());
    setNow(Date.now());
    setAttempt(next);
    if (next.question?.id !== attempt.question?.id) setAnswer('');
  };

  const action = async (operation) => {
    if (requestPending.current) return;
    requestPending.current = true;
    setBusy(true);
    setError('');
    try {
      const { attempt: next } = await operation();
      synchronize(next);
    } catch (failure) {
      setError(failure.message);
    } finally {
      requestPending.current = false;
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!active || remaining || busy || error) return undefined;
    const timer = setTimeout(() => action(() => finishRanked(attempt.id)), 0);
    return () => clearTimeout(timer);
  });

  if (!active) {
    const { result } = attempt;
    return (
      <section className="qz-card space-y-5 p-5 sm:p-7">
        <h2 className="text-xl font-bold">Hasil Ranked Challenge</h2>
        {result ? (
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Skor', result.score],
              ['Akurasi', rankedPercent(result.accuracy)],
              ['Benar', `${result.correct} / ${result.count}`],
              ['Salah', result.wrong],
              ['Respons rata-rata', result.averageMs === null ? '—' : `${formatValue(result.averageMs / 1000)} detik`],
              ['Respons median', result.medianMs === null ? '—' : `${formatValue(result.medianMs / 1000)} detik`],
              ['Benar per menit', formatValue(result.correctPerMinute)],
              ['Sisa percobaan', attempt.remaining],
            ].map(([label, value]) => <div key={label} className="rounded-lg bg-[var(--color-chalk-canvas)] p-3"><dt className="text-xs">{label}</dt><dd className="font-math text-lg font-bold">{value}</dd></div>)}
          </dl>
        ) : <p>Percobaan berakhir.</p>}
        {attempt.integrity === 'pending-review' && <p>Hasil menunggu peninjauan sebelum masuk peringkat.</p>}
        {attempt.integrity === 'verified' && <p>Hasil terverifikasi dalam platform.</p>}
        {ranking?.mine && <p>Peringkat saat ini #{ranking.mine.rank} · Skor terbaik {ranking.mine.score}</p>}
        {!ranking?.mine && ranking?.personalBest && <p>Skor terbaik {ranking.personalBest.score}</p>}
        <button type="button" className="qz-btn-pill px-5 py-2.5" onClick={onClose}>Kembali ke peringkat</button>
      </section>
    );
  }

  return (
    <section className="qz-card mx-auto max-w-xl space-y-5 p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{challenge.title}</h2>
        <span role="timer" className="rounded-full bg-[var(--color-lilac-wash)] px-3 py-1 font-math font-bold tabular-nums">{remaining} detik</span>
      </div>
      {attempt.question && remaining > 0 && (
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          if (answer.trim()) action(() => submitRankedAnswer(attempt.id, attempt.question.id, answer));
        }}>
          <p className="rounded-lg bg-[var(--color-lilac-wash)] p-5 text-center font-math text-xl font-bold sm:text-3xl">{attempt.question.prompt}</p>
          <div>
            <label htmlFor="ranked-answer" className="block text-sm font-semibold">Jawaban</label>
            <p id="ranked-format" className="mb-2 text-xs text-[var(--color-slate-veil)]">{formats[attempt.question.format]}</p>
            <input id="ranked-answer" aria-describedby="ranked-format" className="qz-input w-full p-3" maxLength={40} autoComplete="off" value={answer} onChange={(event) => setAnswer(event.target.value)} />
          </div>
          <button type="submit" className="qz-btn-pill w-full px-5 py-3 disabled:opacity-60" disabled={busy || !answer.trim()}>{busy ? 'Mengirim…' : 'Kirim jawaban'}</button>
        </form>
      )}
      {remaining === 0 && <p role="status">Waktu habis. Memuat hasil resmi…</p>}
      {error && (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-[var(--color-wrong)]">{error}</p>
          <button type="button" className="qz-btn-utility px-4 py-2" disabled={busy} onClick={() => action(() => fetchRankedAttempt(attempt.id))}>Sambungkan kembali</button>
        </div>
      )}
      <p className="text-xs text-[var(--color-slate-veil)]">{attempt.submitted} jawaban tercatat. Timer tetap berjalan saat halaman ditutup.</p>
      <button type="button" className="qz-btn-utility px-4 py-2" onClick={onClose}>Kembali ke peringkat</button>
    </section>
  );
}
