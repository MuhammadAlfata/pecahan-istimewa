import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchLeaderboard, fetchRankedAttempt, fetchRankedChallenge, fetchRankedChallenges, startRanked, updateRankedProfile } from '../lib/api';
import { SegmentedControl } from '../lib/motion';
import RankedExam, { rankedPercent } from './RankedExam';

export const RANKED_CATEGORIES = {
  fractions: 'Pecahan Istimewa', speed: 'Hitung Cepat', divisibility: 'Aturan Pembagian',
};
export const RANKED_DIFFICULTIES = { easy: 'Mudah', medium: 'Sedang', hard: 'Sulit' };
const periods = [{ id: 'weekly', label: 'Mingguan' }, { id: 'monthly', label: 'Bulanan' }, { id: 'all', label: 'Sepanjang waktu' }];
const statuses = { open: 'Terbuka', scheduled: 'Terjadwal', closed: 'Ditutup' };
const storageKey = (id) => `mathMasterRanked:${id}`;

function countdown(deadline, now) {
  const seconds = Math.max(0, Math.ceil((+new Date(deadline) - now) / 1000));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor(seconds / 60) % 60;
  return days ? `${days} hari ${hours} jam` : hours ? `${hours} jam ${minutes} menit` : `${minutes} menit ${seconds % 60} detik`;
}

export default function LeaderboardView({ user, onLogin, onProfile }) {
  const [category, setCategory] = useState(() => {
    const value = new URLSearchParams(window.location.search).get('kategori');
    return Object.hasOwn(RANKED_CATEGORIES, value) ? value : 'speed';
  });
  const [difficulty, setDifficulty] = useState('easy');
  const [period, setPeriod] = useState('weekly');
  const [selectedChallenge, setSelectedChallenge] = useState('');
  const [challenges, setChallenges] = useState([]);
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [ranking, setRanking] = useState(null);
  const [active, setActive] = useState();
  const [exam, setExam] = useState(null);
  const [starting, setStarting] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(Date.now);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  const startRequest = useRef(null);
  const userId = user?._id;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let current = true;
    fetchRankedChallenges().then(({ challenges: catalog }) => {
      if (current && Array.isArray(catalog)) setChallenges(catalog);
    }).catch(() => {});
    return () => { current = false; };
  }, [revision]);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setLoadError('');
    setActive(undefined);
    const filters = { category, difficulty, period, page };
    if (selectedChallenge) filters.challengeId = selectedChallenge;
    fetchLeaderboard(filters).then((data) => {
      if (!current) return;
      if (!data.challenge || !Array.isArray(data.entries) || !Array.isArray(data.podium)) {
        throw new Error('Versi API peringkat belum sesuai dengan aplikasi.');
      }
      setRanking(data);
      setLoading(false);
      if (userId) {
        fetchRankedChallenge(data.challenge._id).then(({ active: attempt }) => {
          if (current) setActive(attempt);
        }).catch(() => {});
      }
    }).catch((error) => {
      if (current) setLoadError(error.message);
    }).finally(() => {
      if (current) setLoading(false);
    });
    return () => { current = false; };
  }, [category, difficulty, period, page, revision, selectedChallenge, userId, user?.publicName, user?.leaderboardVisible]);

  useEffect(() => {
    if (!userId) return undefined;
    let current = true;
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey(userId)));
      if (saved?.id && saved.challenge) {
        fetchRankedAttempt(saved.id).then(({ attempt }) => {
          if (current) {
            setCategory(saved.challenge.category);
            setDifficulty(saved.challenge.difficulty);
            setPeriod('weekly');
            setPage(1);
            if (!saved.challenge._id.startsWith('weekly-')) setSelectedChallenge(saved.challenge._id);
            setExam({ attempt, challenge: saved.challenge });
          }
        }).catch((error) => {
          if (!current) return;
          if (error.status === 404) sessionStorage.removeItem(storageKey(userId));
          else setActionError(error.message);
        });
      }
    } catch {
      // Storage can be unavailable; the competition still supports server-side resume.
    }
    return () => { current = false; };
  }, [userId]);

  const openExam = (attempt, challenge) => {
    setPeriod('weekly');
    setPage(1);
    try {
      sessionStorage.setItem(storageKey(userId), JSON.stringify({ id: attempt.id, challenge }));
    } catch {
      // The active attempt is still persisted on the server.
    }
    setExam({ attempt, challenge });
  };

  const start = async () => {
    if (!userId) return onLogin();
    if (starting || !ranking) return;
    const { challenge } = ranking;
    if (startRequest.current?.challenge !== challenge._id) {
      startRequest.current = { challenge: challenge._id, key: crypto.randomUUID() };
    }
    setStarting(true);
    setActionError('');
    try {
      const { attempt } = active
        ? await fetchRankedAttempt(active.id)
        : await startRanked(challenge._id, startRequest.current.key);
      startRequest.current = null;
      openExam(attempt, challenge);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setStarting(false);
    }
  };

  const closeExam = () => {
    try { sessionStorage.removeItem(storageKey(userId)); } catch { /* optional browser state */ }
    setExam(null);
    refresh();
  };

  if (exam && userId) {
    const examRanking = period === 'weekly' && ranking?.challenge._id === exam.challenge._id ? ranking : null;
    return <RankedExam key={exam.attempt.id} initial={exam.attempt} challenge={exam.challenge} onClose={closeExam} onComplete={refresh} ranking={examRanking} />;
  }

  const matchingChallenges = challenges.filter((item) => item.category === category && item.difficulty === difficulty && !item._id.startsWith('weekly-'));
  const changeFilter = (setter, value) => {
    setter(value);
    setSelectedChallenge('');
    setPage(1);
    setActionError('');
  };
  const hasData = ranking && !loading && !loadError;
  const challenge = hasData ? ranking.challenge : null;
  const startClosed = challenge && (challenge.status !== 'open' || +new Date(challenge.endsAt) - now < challenge.durationSeconds * 1000);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold sm:text-3xl">Peringkat Math Master</h1>
        <p className="text-sm text-[var(--color-slate-veil)]">Bandingkan hasil Ranked Challenge dengan aturan ujian yang sama.</p>
      </header>

      <section className="qz-card space-y-4 p-4 sm:p-6" aria-label="Filter peringkat">
        <SegmentedControl ariaLabel="Periode peringkat" layoutId="ranked-period" value={period} options={periods} onChange={(value) => { setPeriod(value); setPage(1); }} />
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-sm"><span className="block font-semibold">Topik</span>
            <select className="qz-input w-full p-2.5" disabled={starting} value={category} onChange={(event) => changeFilter(setCategory, event.target.value)}>
              {Object.entries(RANKED_CATEGORIES).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm"><span className="block font-semibold">Kesulitan</span>
            <select className="qz-input w-full p-2.5" disabled={starting} value={difficulty} onChange={(event) => changeFilter(setDifficulty, event.target.value)}>
              {Object.entries(RANKED_DIFFICULTIES).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm"><span className="block font-semibold">Kompetisi</span>
            <select className="qz-input w-full p-2.5" disabled={starting} value={selectedChallenge} onChange={(event) => { setSelectedChallenge(event.target.value); setPage(1); }}>
              <option value="">Kompetisi mingguan resmi</option>
              {matchingChallenges.map((item) => <option key={item._id} value={item._id}>{item.title}</option>)}
            </select>
          </label>
        </div>
      </section>

      {loading && <p role="status">Memuat peringkat…</p>}
      {loadError && <p role="alert" className="text-[var(--color-wrong)]">{loadError} <button type="button" onClick={refresh} className="underline">Coba lagi</button></p>}
      {actionError && <p role="alert" className="text-[var(--color-wrong)]">{actionError}</p>}

      {hasData && (
        <>
          <section className="qz-card space-y-3 bg-[var(--color-lilac-wash)] p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">{challenge.title} · {RANKED_DIFFICULTIES[difficulty]}</h2>
                <p className="text-sm">{statuses[challenge.status]} · {challenge.durationSeconds} detik · {challenge.maxAttempts} kesempatan</p>
              </div>
              {ranking.resetAt && <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold">Periode berakhir dalam {countdown(ranking.resetAt, now)}</span>}
            </div>
            <p className="text-sm">Benar +{challenge.scoring.correct} poin, salah −{challenge.scoring.wrong} poin. Skor akhir minimal 0. Akurasi memecahkan seri skor.</p>
            {user && <p className="text-sm font-semibold">Sisa percobaan resmi {ranking.attemptsLeft} / {challenge.maxAttempts}</p>}
            <p className="text-xs">Saat mulai, satu kesempatan langsung terpakai dan timer tetap berjalan jika kamu meninggalkan halaman.</p>
            <button type="button" onClick={start} disabled={starting || (!active && (startClosed || (active === null && ranking.attemptsLeft === 0)))}
              className="qz-btn-pill min-h-11 px-5 py-2 text-sm disabled:opacity-50">
              {starting ? 'Membuka ujian…' : active ? 'Lanjutkan Ranked Challenge' : user ? 'Mulai Ranked Challenge' : 'Masuk untuk ikut Ranked Challenge'}
            </button>
          </section>

          {user && (
            <section className="qz-card flex flex-wrap justify-between gap-3 p-4" aria-label="Hasil pribadimu">
              <div><p className="text-xs">Peringkatmu</p><strong>{ranking.mine ? `#${ranking.mine.rank}` : '—'}</strong></div>
              <div><p className="text-xs">Skor terbaik</p><strong>{ranking.personalBest?.score ?? '—'}</strong></div>
              <div><p className="text-xs">Akurasi terbaik</p><strong>{ranking.personalBest ? rankedPercent(ranking.personalBest.accuracy) : '—'}</strong></div>
              <ProfileSettings key={user._id} user={user} onProfile={onProfile} />
            </section>
          )}

          {ranking.podium.length > 0 && (
            <section aria-label="Podium" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {ranking.podium.map((entry, index) => (
                <article key={index} className="qz-card min-w-0 bg-[var(--color-lilac-wash)] p-4">
                  <p className="text-xs font-bold text-[var(--color-iris-bolt)]">Peringkat {entry.rank}</p>
                  <h2 className="break-words font-bold">{entry.name}</h2>
                  <p className="font-math text-sm">{entry.score} poin · {rankedPercent(entry.accuracy)}</p>
                </article>
              ))}
            </section>
          )}

          <section className="qz-card space-y-3 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Peringkat resmi</h2>
              <p className="text-xs text-[var(--color-slate-veil)]">{ranking.participants} peserta · Diperbarui {new Date(ranking.lastUpdated).toLocaleTimeString('id-ID', { timeZone: ranking.timezone, timeStyle: 'short' })} ({ranking.timezone})</p>
            </div>
            {ranking.participants === 0 ? <p className="text-sm">Belum ada hasil Ranked yang memenuhi syarat di periode ini.</p> : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[var(--color-chalk-canvas)]"><tr>{['Posisi', 'Peserta', 'Skor', 'Akurasi'].map((title) => <th key={title} scope="col" className="p-2">{title}</th>)}</tr></thead>
                    <tbody>
                      {ranking.entries.map((entry, index) => (
                        <tr key={index} className={entry.isMe ? 'bg-[var(--color-lilac-wash)] font-semibold' : 'border-b border-[var(--color-mist-border)]'}>
                          <td className="p-2">#{entry.rank}</td><td className="break-words p-2">{entry.name}{entry.isMe ? ' (kamu)' : ''}</td><td className="p-2">{entry.score}</td><td className="p-2">{rankedPercent(entry.accuracy)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="qz-btn-utility px-3 py-2 disabled:opacity-50">Sebelumnya</button>
                  <span>Halaman {page} / {Math.ceil(ranking.participants / ranking.pageSize)}</span>
                  <button type="button" disabled={page * ranking.pageSize >= ranking.participants} onClick={() => setPage(page + 1)} className="qz-btn-utility px-3 py-2 disabled:opacity-50">Berikutnya</button>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function ProfileSettings({ user, onProfile }) {
  const [name, setName] = useState(user.publicName || '');
  const [visible, setVisible] = useState(user.leaderboardVisible);
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  return (
    <details className="w-full text-sm">
      <summary className="cursor-pointer font-semibold">Pengaturan profil publik</summary>
      <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={async (event) => {
        event.preventDefault();
        setSaving(true);
        try {
          const { user: updated } = await updateRankedProfile({ publicName: name, leaderboardVisible: visible });
          onProfile(updated);
          setStatus('Profil publik disimpan.');
        } catch (error) {
          setStatus(error.message);
        } finally {
          setSaving(false);
        }
      }}>
        <label>Nama publik<input className="qz-input mt-1 block w-full p-2" maxLength={40} value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label className="flex gap-2 py-2"><input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} /> Tampilkan di peringkat publik</label>
        <button type="submit" disabled={saving} className="qz-btn-pill px-4 py-2">Simpan</button>
        {status && <p role="status" className="w-full">{status}</p>}
      </form>
    </details>
  );
}
