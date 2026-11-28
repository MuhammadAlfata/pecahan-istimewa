import { useCallback, useMemo, useState } from 'react';
import { fetchAdminAllData, resetAdminDatabase } from '../lib/api';
import { AnimatedNumber, SegmentedControl } from '../lib/motion';
import { IconAlert } from './Icons';
import Modal from './Modal';

const TIME_FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'week', label: '1 Minggu' },
  { id: 'month', label: '1 Bulan' },
  { id: 'year', label: '1 Tahun' },
];

export default function TeacherView() {
  const [pinInput, setPinInput] = useState('');
  const [verifiedPin, setVerifiedPin] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [users, setUsers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [timeFilter, setTimeFilter] = useState('all');
  const [showModeBreakdown, setShowModeBreakdown] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [resetStatus, setResetStatus] = useState({ loading: false, error: '' });

  const loadData = useCallback(async (pinToUse) => {
    setRefreshing(true);
    try {
      const data = await fetchAdminAllData(pinToUse);
      setUsers(data.users || []);
      setSessions(data.sessions || []);
      return true;
    } catch (err) {
      setAuthError(err.message || 'Gagal memuat data kelas.');
      return false;
    } finally {
      setRefreshing(false);
    }
  }, []);

  const handlePinSubmit = async (e) => {
    e.preventDefault();
    if (!pinInput.trim()) {
      setAuthError('Masukkan PIN keamanan guru terlebih dahulu.');
      return;
    }
    setAuthError('');
    setAuthLoading(true);
    const ok = await loadData(pinInput.trim());
    setAuthLoading(false);
    if (ok) {
      setVerifiedPin(pinInput.trim());
    }
  };

  const filteredSessions = useMemo(() => {
    if (timeFilter === 'all') return sessions;
    const now = Date.now();
    return sessions.filter((s) => {
      const ts = s.createdAt ? new Date(s.createdAt).getTime() : now;
      const diffDays = Math.ceil(Math.abs(now - ts) / (1000 * 60 * 60 * 24));
      if (timeFilter === 'week') return diffDays <= 7;
      if (timeFilter === 'month') return diffDays <= 30;
      if (timeFilter === 'year') return diffDays <= 365;
      return true;
    });
  }, [sessions, timeFilter]);

  const { globalAvg, byMode, studentRows } = useMemo(() => {
    let scoreSum = 0;
    const modeStats = {
      'Tes Kilat': { count: 0, scores: 0 },
      'Hitung Cepat': { count: 0, scores: 0 },
      'Aturan Pembagian': { count: 0, scores: 0 },
    };

    const userMap = {};
    users.forEach((u) => {
      userMap[u._id] = { ...u, sessions: [] };
    });

    filteredSessions.forEach((s) => {
      scoreSum += s.totalScore || 0;
      if (!modeStats[s.quizType]) modeStats[s.quizType] = { count: 0, scores: 0 };
      modeStats[s.quizType].count += 1;
      modeStats[s.quizType].scores += s.totalScore || 0;
      if (userMap[s.userId]) {
        userMap[s.userId].sessions.push(s);
      }
    });

    const rows = Object.values(userMap).map((u) => {
      let totalS = 0;
      let totalQ = 0;
      let totalCor = 0;
      const modeCount = {};
      const errCount = {};

      u.sessions.forEach((s) => {
        totalS += s.totalScore || 0;
        modeCount[s.quizType] = (modeCount[s.quizType] || 0) + 1;
        if (s.questionsDetail) {
          s.questionsDetail.forEach((q) => {
            totalQ += 1;
            if (q.isCorrect) totalCor += 1;
            else errCount[q.question] = (errCount[q.question] || 0) + 1;
          });
        }
      });

      const favMode =
        Object.keys(modeCount).length > 0
          ? Object.keys(modeCount).reduce((a, b) => (modeCount[a] > modeCount[b] ? a : b))
          : '-';

      let topWeakness = '-';
      let maxErr = 0;
      Object.entries(errCount).forEach(([q, c]) => {
        if (c > maxErr) {
          maxErr = c;
          topWeakness = q;
        }
      });

      return {
        id: u._id,
        nama: u.nama,
        username: u.username,
        totalExams: u.sessions.length,
        averageScore: u.sessions.length > 0 ? Math.round(totalS / u.sessions.length) : 0,
        accuracy: totalQ > 0 ? Math.round((totalCor / totalQ) * 100) : null,
        favoriteMode: favMode,
        topWeakness,
      };
    });

    rows.sort((a, b) => b.averageScore - a.averageScore);

    return {
      globalAvg: filteredSessions.length > 0 ? Math.round(scoreSum / filteredSessions.length) : 0,
      byMode: modeStats,
      studentRows: rows,
    };
  }, [users, filteredSessions]);

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    if (resetConfirmText.trim() !== 'HAPUS') {
      setResetStatus({
        loading: false,
        error: 'Ketik HAPUS dengan huruf kapital untuk mengonfirmasi.',
      });
      return;
    }
    setResetStatus({ loading: true, error: '' });
    try {
      await resetAdminDatabase(verifiedPin);
      setUsers([]);
      setSessions([]);
      setResetModalOpen(false);
      setResetConfirmText('');
      setResetStatus({ loading: false, error: '' });
    } catch (err) {
      setResetStatus({ loading: false, error: err.message || 'Gagal menghapus database.' });
    }
  };

  if (!verifiedPin) {
    return (
      <div className="max-w-md mx-auto space-y-5">
        <header className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--color-ink-charcoal)]">
            Dashboard Guru
          </h1>
          <p className="text-sm text-[var(--color-slate-veil)]">
            Akses rekapitulasi rapor seluruh siswa dan pemantauan kelemahan kelas.
          </p>
        </header>

        <form onSubmit={handlePinSubmit} className="qz-card p-6 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="teacher-pin-input"
              className="block text-sm font-semibold text-[var(--color-ink-charcoal)]"
            >
              PIN keamanan guru
            </label>
            <input
              id="teacher-pin-input"
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Masukkan PIN kelas..."
              className="qz-input w-full min-h-[46px] px-3.5 py-2 text-base"
            />
          </div>

          {authError && (
            <p
              role="alert"
              className="text-xs font-semibold text-[var(--color-wrong)] flex items-center gap-1.5"
            >
              <IconAlert className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className="qz-btn-pill w-full min-h-[46px] text-sm disabled:opacity-60"
          >
            {authLoading ? 'Memverifikasi...' : 'Verifikasi PIN'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--color-ink-charcoal)]">
            Dashboard Guru
          </h1>
          <p className="text-sm text-[var(--color-slate-veil)]">
            Rekapitulasi nilai dan kelemahan utama seluruh siswa.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => loadData(verifiedPin)}
            disabled={refreshing}
            className="qz-btn-utility min-h-[40px] px-4 text-xs sm:text-sm disabled:opacity-60"
          >
            {refreshing ? 'Memuat...' : 'Segarkan Data'}
          </button>
          <button
            type="button"
            onClick={() => {
              setResetConfirmText('');
              setResetStatus({ loading: false, error: '' });
              setResetModalOpen(true);
            }}
            className="min-h-[40px] px-4 rounded-[4px] border border-[var(--color-wrong)] bg-[var(--color-wrong-bg)] hover:opacity-90 text-xs sm:text-sm font-semibold text-[var(--color-wrong)] transition-opacity"
          >
            Reset Database
          </button>
        </div>
      </header>

      <section aria-label="Ringkasan kelas" className="space-y-3">
        <div className="qz-card grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-mist-border)] overflow-hidden">
          <div className="p-5">
            <p className="text-xs text-[var(--color-slate-veil)]">Total murid terdaftar</p>
            <AnimatedNumber
              value={users.length}
              className="font-math text-3xl font-bold text-[var(--color-ink-charcoal)] block mt-1"
            />
          </div>
          <div className="p-5">
            <p className="text-xs text-[var(--color-slate-veil)]">Total latihan kelas</p>
            <AnimatedNumber
              value={filteredSessions.length}
              className="font-math text-3xl font-bold text-[var(--color-ink-charcoal)] block mt-1"
            />
          </div>
          <div className="p-5">
            <p className="text-xs text-[var(--color-slate-veil)]">Nilai rata-rata kelas</p>
            <AnimatedNumber
              value={globalAvg}
              className="font-math text-3xl font-bold text-[var(--color-iris-bolt)] block mt-1"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowModeBreakdown((v) => !v)}
          aria-expanded={showModeBreakdown}
          className="qz-btn-utility min-h-[40px] px-4 text-xs sm:text-sm"
        >
          {showModeBreakdown ? 'Sembunyikan Rincian per Mode' : 'Lihat Rincian per Mode'}
        </button>

        {showModeBreakdown && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {Object.entries(byMode).map(([name, d]) => (
              <div key={name} className="qz-card p-4 text-xs space-y-1">
                <p className="font-semibold text-base text-[var(--color-ink-charcoal)]">{name}</p>
                <p className="text-[var(--color-slate-veil)]">
                  Sesi:{' '}
                  <span className="font-math font-semibold text-[var(--color-ink-charcoal)]">
                    {d.count}x
                  </span>
                </p>
                <p className="text-[var(--color-slate-veil)]">
                  Rata-rata:{' '}
                  <span className="font-math font-semibold text-[var(--color-iris-bolt)]">
                    {d.count > 0 ? Math.round(d.scores / d.count) : '-'}
                  </span>
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="recap-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2
            id="recap-heading"
            className="text-lg font-semibold text-[var(--color-ink-charcoal)]"
          >
            Rekapitulasi Rapor Siswa ({studentRows.length})
          </h2>

          <SegmentedControl
            ariaLabel="Filter waktu kelas"
            layoutId="teacher-time-filter"
            value={timeFilter}
            onChange={setTimeFilter}
            options={TIME_FILTERS}
          />
        </div>

        {studentRows.length === 0 ? (
          <div className="qz-card p-6 text-sm text-[var(--color-slate-veil)]">
            Belum ada siswa terdaftar di database.
          </div>
        ) : (
          <>
            <div className="space-y-3 lg:hidden">
              {studentRows.map((st, idx) => (
                <article key={st.id} className="qz-card p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-base font-semibold text-[var(--color-ink-charcoal)] truncate">
                        {idx + 1}. {st.nama}
                      </p>
                      <p className="text-xs text-[var(--color-slate-veil)]">@{st.username}</p>
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-[200px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)] shrink-0">
                      {st.favoriteMode}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                    <div>
                      <p className="text-[var(--color-slate-veil)]">Ujian</p>
                      <p className="font-math text-base font-bold text-[var(--color-ink-charcoal)]">
                        {st.totalExams}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--color-slate-veil)]">Rata-rata</p>
                      <p className="font-math text-base font-bold text-[var(--color-iris-bolt)]">
                        {st.averageScore}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--color-slate-veil)]">Akurasi</p>
                      <p className="font-math text-base font-bold text-[var(--color-ink-charcoal)]">
                        {st.accuracy !== null ? `${st.accuracy}%` : '-'}
                      </p>
                    </div>
                  </div>
                  {st.topWeakness !== '-' && (
                    <p className="text-xs font-semibold text-[var(--color-wrong)] bg-[var(--color-wrong-bg)] px-3 py-2 rounded-[8px] break-words">
                      Kelemahan utama: {st.topWeakness}
                    </p>
                  )}
                </article>
              ))}
            </div>

            <div className="hidden lg:block qz-card overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-[var(--color-chalk-canvas)] border-b border-[var(--color-mist-border)] text-xs font-semibold text-[var(--color-slate-veil)]">
                    <th scope="col" className="py-3.5 px-5">Siswa</th>
                    <th scope="col" className="py-3.5 px-4 text-center">Ujian</th>
                    <th scope="col" className="py-3.5 px-4 text-center">Rata-rata</th>
                    <th scope="col" className="py-3.5 px-4 text-center">Akurasi</th>
                    <th scope="col" className="py-3.5 px-4">Mode favorit</th>
                    <th scope="col" className="py-3.5 px-5">Kelemahan utama</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-mist-border)]">
                  {studentRows.map((st, idx) => (
                    <tr key={st.id} className="hover:bg-[var(--color-chalk-canvas)]">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-[var(--color-ink-charcoal)]">
                          {idx + 1}. {st.nama}
                        </p>
                        <p className="text-xs text-[var(--color-slate-veil)]">@{st.username}</p>
                      </td>
                      <td className="py-3.5 px-4 text-center font-math text-base font-bold text-[var(--color-ink-charcoal)]">
                        {st.totalExams}
                      </td>
                      <td className="py-3.5 px-4 text-center font-math text-base font-bold text-[var(--color-iris-bolt)]">
                        {st.averageScore}
                      </td>
                      <td className="py-3.5 px-4 text-center font-math text-base font-semibold text-[var(--color-ink-charcoal)]">
                        {st.accuracy !== null ? `${st.accuracy}%` : '-'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-[200px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)]">
                          {st.favoriteMode}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-xs font-semibold text-[var(--color-wrong)] max-w-xs break-words">
                        {st.topWeakness}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <Modal
        isOpen={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Konfirmasi Reset Database"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleConfirmReset} className="space-y-4">
          <p className="text-sm text-[var(--color-ink-charcoal)] leading-relaxed">
            Tindakan ini akan menghapus seluruh data siswa dan riwayat skor secara permanen dan tidak bisa dibatalkan.
          </p>
          <div className="space-y-1.5">
            <label
              htmlFor="reset-confirm-input"
              className="block text-xs font-semibold text-[var(--color-ink-charcoal)]"
            >
              Ketik HAPUS untuk melanjutkan
            </label>
            <input
              id="reset-confirm-input"
              type="text"
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              placeholder="HAPUS"
              autoComplete="off"
              className="qz-input w-full min-h-[44px] px-3.5 py-2 text-sm font-semibold"
            />
          </div>
          {resetStatus.error && (
            <p role="alert" className="text-xs font-semibold text-[var(--color-wrong)]">
              {resetStatus.error}
            </p>
          )}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setResetModalOpen(false)}
              className="qz-btn-utility flex-1 min-h-[44px] px-4 text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={resetStatus.loading}
              className="flex-1 min-h-[44px] px-4 rounded-[200px] bg-[var(--color-wrong)] hover:opacity-90 disabled:opacity-60 text-white text-sm font-semibold transition-opacity"
            >
              {resetStatus.loading ? 'Menghapus...' : 'Hapus Permanen'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
