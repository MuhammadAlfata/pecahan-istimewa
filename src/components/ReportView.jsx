import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { formatMinutes } from '../data/mathData';
import { fetchUserAnalytics } from '../lib/api';
import { AnimatedNumber, SegmentedControl, useSmoothScroll } from '../lib/motion';
import { computeStreakStats } from '../lib/streak';
import { formatStudyDuration, getAppStudyDurationMs } from '../lib/studyTime';
import { useLanguage } from '../lib/i18n';
import { IconAlert, IconCheck, IconClock, IconNext } from './Icons';
import {
  OperationHeatmapPanel,
  OperationTrendChart,
  OperationWeaknessPanel,
} from './OperationAnalytics';
import AdaptiveMultiplicationPanel from './AdaptiveMultiplicationPanel';
import TargetedDrillModal from './TargetedDrillModal';

const TIME_FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'week', label: '1 Minggu' },
  { id: 'month', label: '1 Bulan' },
  { id: 'year', label: '1 Tahun' },
];

const OPERATION_FILTERS = [
  { id: 'all', label: 'Semua Operasi' },
  { id: 'add', label: '+ Tambah' },
  { id: 'sub', label: '− Kurang' },
  { id: 'mul', label: '× Kali' },
  { id: 'div', label: '÷ Bagi' },
  { id: 'fractions', label: 'Pecahan Istimewa' },
  { id: 'specialNumbers', label: 'Bilangan Khusus' },
];

function getSessionTimestamp(session) {
  if (!session?.createdAt) return 0;
  const ts = new Date(session.createdAt).getTime();
  return Number.isNaN(ts) ? 0 : ts;
}

function getSessionAccuracy(session) {
  const total = session.questionsDetail ? session.questionsDetail.length : 0;
  if (!total) return null;
  const correct = session.questionsDetail.filter((q) => q.isCorrect).length;
  return Math.round((correct / total) * 100);
}

// 1. Heatmap Fakta Dasar 1-10 (Perkalian & Penjumlahan Dasar)
function MultiplicationHeatmap({ questions, onSelectCell }) {
  // Matriks perkalian 2 sampai 9
  const grid = useMemo(() => {
    const table = {};
    for (let r = 2; r <= 9; r++) {
      table[r] = {};
      for (let c = 2; c <= 9; c++) {
        table[r][c] = { total: 0, correct: 0, totalTime: 0, wrongQuestions: [] };
      }
    }

    questions.forEach((q) => {
      // Deteksi jika soal merupakan perkalian fakta dasar
      let a = q.numA;
      let b = q.numB;
      let isMul = q.op === 'mul' || q.question?.includes('×') || q.question?.includes('*');

      if (!a || !b) {
        // Parse dari teks string bila belum ada metadata (misal "7 × 8 =")
        const match = q.question?.match(/(\d+)\s*[×*x]\s*(\d+)/i);
        if (match) {
          a = parseInt(match[1], 10);
          b = parseInt(match[2], 10);
          isMul = true;
        }
      }

      if (isMul && a >= 2 && a <= 9 && b >= 2 && b <= 9) {
        const row = Math.min(a, b); // Sifat komutatif diselaraskan
        const col = Math.max(a, b);
        if (table[row] && table[row][col]) {
          table[row][col].total += 1;
          if (q.isCorrect) table[row][col].correct += 1;
          else table[row][col].wrongQuestions.push(q);
          table[row][col].totalTime += Number(q.timeTakenMs) || 3000;
        }
      }
    });

    return table;
  }, [questions]);

  return (
    <div className="overflow-x-auto -mx-5 px-5">
      <div className="min-w-[420px] space-y-2">
        <div className="flex items-center justify-between text-xs text-[var(--color-slate-veil)] pb-1">
          <span>Heatmap Fakta Dasar 2–9 (Klik sel untuk lihat detail)</span>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[var(--color-correct-bg)] border border-[var(--color-correct)]" />
              Lancar
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[var(--color-lilac-wash)] border border-[var(--color-iris-bolt)]" />
              Lambat
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[var(--color-wrong-bg)] border border-[var(--color-wrong)]" />
              Sering Salah
            </span>
          </div>
        </div>

        <table className="w-full text-center border-collapse text-xs font-math">
          <thead>
            <tr className="text-[var(--color-slate-veil)]">
              <th className="p-1">×</th>
              {[2, 3, 4, 5, 6, 7, 8, 9].map((c) => (
                <th key={c} className="p-1 font-bold">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[2, 3, 4, 5, 6, 7, 8, 9].map((r) => (
              <tr key={r}>
                <td className="p-1 font-bold text-[var(--color-slate-veil)]">{r}</td>
                {[2, 3, 4, 5, 6, 7, 8, 9].map((c) => {
                  const min = Math.min(r, c);
                  const max = Math.max(r, c);
                  const cell = grid[min]?.[max];

                  if (r > c) {
                    // Komutatif simetris
                    return (
                      <td key={c} className="p-1 text-[var(--color-fog-mist)] opacity-30 text-[10px]">
                        {r * c}
                      </td>
                    );
                  }

                  const hasData = cell && cell.total > 0;
                  const acc = hasData ? Math.round((cell.correct / cell.total) * 100) : null;
                  const avgSec = hasData ? (cell.totalTime / cell.total / 1000).toFixed(1) : null;

                  let bgClass = 'bg-[var(--color-chalk-canvas)] text-[var(--color-slate-veil)]';
                  if (hasData) {
                    if (acc < 70) {
                      bgClass =
                        'bg-[var(--color-wrong-bg)] border border-[var(--color-wrong)] text-[var(--color-wrong)] font-bold';
                    } else if (Number(avgSec) > 4.0) {
                      bgClass =
                        'bg-[var(--color-lilac-wash)] border border-[var(--color-iris-bolt)] text-[var(--color-iris-bolt)] font-bold';
                    } else {
                      bgClass =
                        'bg-[var(--color-correct-bg)] border border-[var(--color-correct)] text-[var(--color-correct)] font-bold';
                    }
                  }

                  return (
                    <td key={c} className="p-1">
                      <button
                        type="button"
                        onClick={() => hasData && onSelectCell?.({ r, c, cell })}
                        disabled={!hasData}
                        title={
                          hasData
                            ? `${r} × ${c}: Akurasi ${acc}%, rata-rata ${avgSec} detik`
                            : `${r} × ${c}: Belum ada data ujian`
                        }
                        className={`w-full py-1.5 px-1 rounded-[4px] transition-transform active:scale-95 text-xs ${bgClass}`}
                      >
                        {r * c}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 2. Grafik Kelelahan Sesi (Akurasi & Waktu Respons dari Soal Awal ke Akhir)
function SessionFatigueCurve({ sessionQuestions }) {
  const points = useMemo(() => {
    if (!sessionQuestions || sessionQuestions.length < 3) return [];

    // Kelompokkan menjadi kuartil/interval perjalanan sesi
    const bucketCount = Math.min(6, sessionQuestions.length);
    const bucketSize = sessionQuestions.length / bucketCount;
    const res = [];

    for (let i = 0; i < bucketCount; i++) {
      const slice = sessionQuestions.slice(
        Math.floor(i * bucketSize),
        Math.floor((i + 1) * bucketSize)
      );
      if (slice.length > 0) {
        const correct = slice.filter((q) => q.isCorrect).length;
        const acc = Math.round((correct / slice.length) * 100);
        const avgTimeMs = slice.reduce((sum, q) => sum + (Number(q.timeTakenMs) || 3000), 0) / slice.length;
        res.push({
          interval: `Soal ${Math.floor(i * bucketSize) + 1}–${Math.floor((i + 1) * bucketSize)}`,
          acc,
          avgSec: Number((avgTimeMs / 1000).toFixed(1)),
        });
      }
    }
    return res;
  }, [sessionQuestions]);

  if (points.length < 2) {
    return (
      <p className="text-xs text-[var(--color-slate-veil)] py-4 text-center">
        Data butir soal belum mencukupi untuk memetakan kurva kelelahan sesi.
      </p>
    );
  }

  const firstAcc = points[0].acc;
  const lastAcc = points[points.length - 1].acc;
  const isFatigued = firstAcc - lastAcc >= 20;

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[var(--color-ink-charcoal)]">
          Kurva Performa Perjalanan Sesi (Awal hingga Akhir)
        </span>
        <span
          className={`font-semibold px-2 py-0.5 rounded-[200px] ${
            isFatigued
              ? 'bg-[var(--color-wrong-bg)] text-[var(--color-wrong)]'
              : 'bg-[var(--color-correct-bg)] text-[var(--color-correct)]'
          }`}
        >
          {isFatigued
            ? 'Terdeteksi Penurunan Fokus di Akhir Sesi (-' + (firstAcc - lastAcc) + '%)'
            : 'Fokus Stabil Sepanjang Sesi'}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 font-math text-xs">
        {points.map((pt, idx) => (
          <div
            key={pt.interval}
            className="p-2.5 rounded-[6px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] text-center space-y-1"
          >
            <span className="block font-sans text-[10px] text-[var(--color-slate-veil)]">
              {pt.interval}
            </span>
            <p
              className={`text-sm font-bold ${
                pt.acc >= 75
                  ? 'text-[var(--color-correct)]'
                  : pt.acc >= 50
                    ? 'text-[var(--color-iris-bolt)]'
                    : 'text-[var(--color-wrong)]'
              }`}
            >
              {pt.acc}%
            </p>
            <span className="block text-[10px] text-[var(--color-slate-veil)]">
              {pt.avgSec} detik
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ReportView({ user, onOpenLogin, onStartPractice }) {
  const { t } = useLanguage();
  const timeFilters = useMemo(
    () => [
      { id: 'all', label: t('filterAll') },
      { id: 'week', label: t('filterWeek') },
      { id: 'month', label: t('filterMonth') },
      { id: 'year', label: t('filterYear') },
    ],
    [t]
  );
  const operationFilters = useMemo(
    () => [
      { id: 'all', label: t('opAll') },
      { id: 'add', label: t('opAdd') },
      { id: 'sub', label: t('opSub') },
      { id: 'mul', label: t('opMul') },
      { id: 'div', label: t('opDiv') },
      { id: 'fractions', label: t('opFractions') },
      { id: 'specialNumbers', label: t('opSpecial') },
    ],
    [t]
  );
  const [sessions, setSessions] = useState([]);
  const [status, setStatus] = useState('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [timeFilter, setTimeFilter] = useState('all');
  const [opFilter, setOpFilter] = useState('all');
  const [selectedCellInfo, setSelectedCellInfo] = useState(null);
  const [activeDrillTarget, setActiveDrillTarget] = useState(null);

  const streak = useMemo(
    () => computeStreakStats(sessions, user?._id),
    [sessions, user?._id]
  );

  const loadAnalytics = useCallback(async () => {
    if (!user?._id) return;
    setStatus('loading');
    setErrorMsg('');
    try {
      const data = await fetchUserAnalytics(user._id);
      setSessions(data.sessions || []);
      setStatus('ready');
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mengambil data rapor dari server.');
      setStatus('error');
    }
  }, [user]);

  useEffect(() => {
    if (user?._id) {
      loadAnalytics();
    } else {
      setStatus('idle');
      setSessions([]);
    }
  }, [user, loadAnalytics]);

  const filteredSessions = useMemo(() => {
    if (timeFilter === 'all') return sessions;
    const now = Date.now();
    return sessions.filter((s) => {
      const ts = getSessionTimestamp(s) || now;
      const diffDays = Math.ceil(Math.abs(now - ts) / (1000 * 60 * 60 * 24));
      if (timeFilter === 'week') return diffDays <= 7;
      if (timeFilter === 'month') return diffDays <= 30;
      if (timeFilter === 'year') return diffDays <= 365;
      return true;
    });
  }, [sessions, timeFilter]);

  // Seluruh butir soal tanpa filter operasi (untuk ringkasan heatmap semua operasi)
  const unfilteredQuestions = useMemo(() => {
    const list = [];
    filteredSessions.forEach((s) => {
      if (Array.isArray(s.questionsDetail)) {
        s.questionsDetail.forEach((q) => {
          let qOp = q.op;
          if (!qOp) {
            if (s.quizType === 'Bilangan Khusus') {
              qOp = 'specialNumbers';
            } else if (s.quizType === 'Tes Kilat' || s.quizType?.toLowerCase().includes('pecahan')) {
              qOp = 'fractions';
            } else if (s.quizType === 'Aturan Pembagian') {
              qOp = 'div';
            } else if (q.question?.includes('+')) {
              qOp = 'add';
            } else if (q.question?.includes('-') || q.question?.includes('−')) {
              qOp = 'sub';
            } else if (q.question?.includes('×') || q.question?.includes('*')) {
              qOp = 'mul';
            } else if (q.question?.includes('÷') || q.question?.includes('/')) {
              qOp = 'div';
            }
          }
          list.push({ ...q, op: qOp, quizType: s.quizType, sessionDate: s.createdAt });
        });
      }
    });
    return list;
  }, [filteredSessions]);

  // Kumpulan seluruh butir soal telemetri dengan filter operasi
  const allQuestions = useMemo(() => {
    if (opFilter === 'all') return unfilteredQuestions;
    return unfilteredQuestions.filter((q) => q.op === opFilter);
  }, [unfilteredQuestions, opFilter]);

  // 1. Diagnostik Nilai Tempat & Kondisi Menyimpan/Meminjam (Carry/Borrow)
  const placeValueAnalysis = useMemo(() => {
    const groups = {
      satuan: { total: 0, correct: 0, time: 0 },
      puluhan_tanpa: { total: 0, correct: 0, time: 0 },
      puluhan_simpan: { total: 0, correct: 0, time: 0 },
      ratusan_tanpa: { total: 0, correct: 0, time: 0 },
      ratusan_simpan: { total: 0, correct: 0, time: 0 },
    };

    allQuestions.forEach((q) => {
      const hasSimpan = Boolean(q.hasCarryOrBorrow);
      const level = q.placeValueLevel || 'puluhan';

      if (level === 'satuan') {
        groups.satuan.total += 1;
        if (q.isCorrect) groups.satuan.correct += 1;
        groups.satuan.time += Number(q.timeTakenMs) || 3000;
      } else if (level === 'puluhan') {
        const key = hasSimpan ? 'puluhan_simpan' : 'puluhan_tanpa';
        groups[key].total += 1;
        if (q.isCorrect) groups[key].correct += 1;
        groups[key].time += Number(q.timeTakenMs) || 3000;
      } else if (level === 'ratusan') {
        const key = hasSimpan ? 'ratusan_simpan' : 'ratusan_tanpa';
        groups[key].total += 1;
        if (q.isCorrect) groups[key].correct += 1;
        groups[key].time += Number(q.timeTakenMs) || 3000;
      }
    });

    const formatGroup = (g) => {
      const acc = g.total ? Math.round((g.correct / g.total) * 100) : null;
      const avgSec = g.total ? (g.time / g.total / 1000).toFixed(1) : '-';
      return { ...g, acc, avgSec };
    };

    return {
      satuan: formatGroup(groups.satuan),
      puluhan_tanpa: formatGroup(groups.puluhan_tanpa),
      puluhan_simpan: formatGroup(groups.puluhan_simpan),
      ratusan_tanpa: formatGroup(groups.ratusan_tanpa),
      ratusan_simpan: formatGroup(groups.ratusan_simpan),
    };
  }, [allQuestions]);

  // 2. Ringkasan Fokus Utama (2–3 Kelemahan Prioritas Paling Kritis)
  const priorityWeaknesses = useMemo(() => {
    const list = [];

    // Evaluasi carry/borrow puluhan & ratusan
    if (
      placeValueAnalysis.puluhan_simpan.total >= 3 &&
      placeValueAnalysis.puluhan_simpan.acc !== null &&
      placeValueAnalysis.puluhan_simpan.acc < 70
    ) {
      list.push({
        id: 'carry-puluhan',
        title: 'Penjumlahan / Pengurangan dengan Menyimpan/Meminjam (Puluhan)',
        severity: 'kritis',
        desc: `Akurasi pada soal menyimpan puluhan baru mencapai ${placeValueAnalysis.puluhan_simpan.acc}% (rata-rata ${placeValueAnalysis.puluhan_simpan.avgSec} detik per soal).`,
        recommendation: 'Pelajari kembali teknik dekomposisi nilai tempat (kiri ke kanan) pada modul Belajar.',
        ctaOp: 'add',
      });
    }

    if (
      placeValueAnalysis.ratusan_simpan.total >= 3 &&
      placeValueAnalysis.ratusan_simpan.acc !== null &&
      placeValueAnalysis.ratusan_simpan.acc < 65
    ) {
      list.push({
        id: 'carry-ratusan',
        title: 'Operasi Bilangan Ratusan Kompleks',
        severity: 'kritis',
        desc: `Akurasi pada bilangan ratusan menyimpan ${placeValueAnalysis.ratusan_simpan.acc}% dengan beban eksekusi ${placeValueAnalysis.ratusan_simpan.avgSec} detik.`,
        recommendation: 'Gunakan simulator penjumlahan & perkalian mental ratusan di kepala.',
        ctaOp: 'mul',
      });
    }

    // Evaluasi soal dengan kecepatan lambat (prosedur belum otomatis)
    const slowQuestions = allQuestions.filter((q) => q.isCorrect && (Number(q.timeTakenMs) || 0) > 5500);
    if (slowQuestions.length >= 4) {
      list.push({
        id: 'slow-procedural',
        title: 'Kelambatan Eksekusi (Prosedur Belum Refleks)',
        severity: 'waspada',
        desc: `Terdapat ${slowQuestions.length} soal yang dijawab benar tetapi membutuhkan lebih dari 5.5 detik.`,
        recommendation: 'Gunakan mode Drill Lisan atau Jarimatika untuk memangkas kebiasaan mencoret di kertas.',
        ctaOp: 'mul',
      });
    }

    // Default jika siswa sangat lancar
    if (list.length === 0 && allQuestions.length > 0) {
      list.push({
        id: 'maintain-mastery',
        title: 'Performa Sangat Baik & Seimbang',
        severity: 'stabil',
        desc: 'Tidak terdeteksi kelemahan konsep sistematis pada rentang waktu ini.',
        recommendation: 'Pertahankan ketajaman mental dengan rutin mengerjakan 1 sesi ujian per hari.',
        ctaOp: 'add',
      });
    }

    return list.slice(0, 3);
  }, [placeValueAnalysis, allQuestions]);

  // 3. Jejak Soal Bermasalah (Mistake Log)
  const mistakeLog = useMemo(() => {
    return allQuestions
      .filter((q) => !q.isCorrect || Number(q.timeTakenMs) > 6000)
      .slice(-15)
      .reverse();
  }, [allQuestions]);

  // Statistik Utama
  const stats = useMemo(() => {
    const appStudyMs = getAppStudyDurationMs(user?._id, timeFilter);
    const examDurationMs = filteredSessions.reduce((acc, s) => acc + (Number(s.totalTime) || 0), 0);
    // Gunakan nilai terbesar antara total waktu aktif app atau total durasi ujian tersimpan
    const totalLearningMs = Math.max(appStudyMs, examDurationMs);

    if (!filteredSessions.length) {
      return {
        totalSessions: 0,
        avgScore: 0,
        accuracy: 0,
        avgSpeedSec: '0.0',
        totalLearningLabel: formatStudyDuration(totalLearningMs),
        examDurationLabel: formatStudyDuration(examDurationMs),
      };
    }
    const totalSessions = filteredSessions.length;
    const avgScore = Math.round(
      filteredSessions.reduce((acc, s) => acc + (Number(s.totalScore) || 0), 0) / totalSessions
    );
    const totalQuestions = allQuestions.length;
    const correctCount = allQuestions.filter((q) => q.isCorrect).length;
    const accuracy = totalQuestions ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const totalMs = allQuestions.reduce((acc, q) => acc + (Number(q.timeTakenMs) || 0), 0);
    const avgSpeedSec = totalQuestions ? (totalMs / totalQuestions / 1000).toFixed(1) : '0.0';

    return {
      totalSessions,
      avgScore,
      accuracy,
      avgSpeedSec,
      totalLearningLabel: formatStudyDuration(totalLearningMs),
      examDurationLabel: formatStudyDuration(examDurationMs),
    };
  }, [filteredSessions, allQuestions, user?._id, timeFilter]);

  if (!user) {
    return (
      <div className="qz-card p-6 sm:p-8 space-y-4 max-w-xl mx-auto text-center">
        <h1 className="text-xl sm:text-2xl font-semibold text-[var(--color-ink-charcoal)]">
          {t('reportGuestTitle')}
        </h1>
        <p className="text-sm text-[var(--color-slate-veil)] leading-relaxed">
          {t('reportGuestSub')}
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={onOpenLogin}
            className="qz-btn-pill min-h-[44px] px-6 text-sm"
          >
            {t('signIn')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--color-mist-border)] pb-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--color-ink-charcoal)]">
            {t('reportTitle')}
          </h1>
          <p className="text-sm text-[var(--color-slate-veil)]">
            {t('reportSub')}{' '}
            <span className="font-semibold text-[var(--color-ink-charcoal)]">{user.nama}</span>.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
          <SegmentedControl
            ariaLabel="Filter rentang waktu rapor"
            layoutId="report-time-filter"
            value={timeFilter}
            onChange={setTimeFilter}
            options={timeFilters}
          />
        </div>
      </header>

      {/* Filter Kategori Operasi Hitung */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter jenis operasi">
        <span className="text-xs font-semibold text-[var(--color-slate-veil)] mr-1">
          {t('chooseOp')}
        </span>
        {operationFilters.map((item) => {
          const active = opFilter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setOpFilter(item.id)}
              aria-pressed={active}
              className={`min-h-[38px] px-3 text-xs sm:text-sm ${
                active ? 'qz-btn-pill' : 'qz-btn-utility'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* 1. Ringkasan Fokus Utama (Dipadatkan & Hemat Ruang) */}
      <section aria-label="Kelemahan paling prioritas" className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <h2 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
            {t('priorityTitle')}
          </h2>
          <span className="text-[var(--color-slate-veil)]">
            {t('priorityAuto')}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {priorityWeaknesses.map((item) => (
            <div
              key={item.id}
              className={`p-3 rounded-[6px] border flex flex-col justify-between gap-2 ${
                item.severity === 'kritis'
                  ? 'bg-[var(--color-wrong-bg)] border-[var(--color-wrong)]'
                  : item.severity === 'waspada'
                    ? 'bg-[var(--color-lilac-wash)] border-[var(--color-iris-bolt)]'
                    : 'bg-[var(--color-correct-bg)] border-[var(--color-correct)]'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-1.5">
                  <h3 className="text-xs font-bold text-[var(--color-ink-charcoal)] leading-snug">
                    {item.title}
                  </h3>
                  <span
                    className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-[200px] shrink-0 ${
                      item.severity === 'kritis'
                        ? 'bg-[var(--color-wrong)] text-white'
                        : item.severity === 'waspada'
                          ? 'bg-[var(--color-iris-bolt)] text-white'
                          : 'bg-[var(--color-correct)] text-white'
                    }`}
                  >
                    {item.severity}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--color-deep-indigo)] leading-relaxed">
                  {item.desc}
                </p>
              </div>

              <button
                type="button"
                onClick={onStartPractice}
                className="qz-btn-pill min-h-[30px] py-1 px-2.5 text-[11px] inline-flex items-center justify-center gap-1 self-start sm:self-stretch"
              >
                <span>Ujian Target</span>
                <IconNext className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Metrik Agregat Ringkas (Dipadatkan) */}
      <section aria-label="Statistik utama" className="qz-card grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 divide-x divide-[var(--color-mist-border)] overflow-hidden">
        <div className="p-3 sm:p-3.5">
          <p className="text-[11px] text-[var(--color-slate-veil)]">{t('statSessions')}</p>
          <AnimatedNumber
            value={stats.totalSessions}
            className="font-math text-2xl font-bold text-[var(--color-ink-charcoal)] block mt-0.5"
          />
        </div>
        <div className="p-3 sm:p-3.5">
          <p className="text-[11px] text-[var(--color-slate-veil)]">{t('statAvgScore')}</p>
          <AnimatedNumber
            value={stats.avgScore}
            className="font-math text-2xl font-bold text-[var(--color-iris-bolt)] block mt-0.5"
          />
        </div>
        <div className="p-3 sm:p-3.5">
          <p className="text-[11px] text-[var(--color-slate-veil)]">{t('statAccuracy')}</p>
          <AnimatedNumber
            value={stats.accuracy}
            suffix="%"
            className="font-math text-2xl font-bold text-[var(--color-ink-charcoal)] block mt-0.5"
          />
        </div>
        <div className="p-3 sm:p-3.5">
          <p className="text-[11px] text-[var(--color-slate-veil)]">{t('statAvgSpeed')}</p>
          <p className="font-math text-2xl font-bold text-[var(--color-ink-charcoal)] mt-0.5">
            {stats.avgSpeedSec}s
          </p>
        </div>
        <div className="p-3 sm:p-3.5 col-span-2 lg:col-span-1">
          <p className="text-[11px] text-[var(--color-slate-veil)]">{t('statStudyTime')}</p>
          <p className="font-math text-2xl font-bold text-[var(--color-ink-charcoal)] mt-0.5">
            {stats.totalLearningLabel}
          </p>
          <p className="text-[10px] text-[var(--color-slate-veil)] mt-0.5">
            Ujian: {stats.examDurationLabel}
          </p>
        </div>
      </section>

      {/* 2. Peta Diagnostik Nilai Tempat & Kondisi Menyimpan/Meminjam (Dipadatkan) */}
      <section className="qz-card p-4 space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-[var(--color-mist-border)] pb-2">
          <h2 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
            Peta Nilai Tempat &amp; Kondisi Simpan/Pinjam
          </h2>
          <span className="text-[11px] text-[var(--color-slate-veil)]">
            Akurasi &amp; rata-rata waktu respons per kelompok angka
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-math text-xs">
          <div className="p-2.5 rounded-[6px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
            <span className="font-sans block text-[10px] text-[var(--color-slate-veil)] truncate">
              Satuan Dasar
            </span>
            <p className="text-base font-bold text-[var(--color-ink-charcoal)]">
              {placeValueAnalysis.satuan.acc !== null ? `${placeValueAnalysis.satuan.acc}%` : '-'}
            </p>
            <span className="font-sans text-[10px] text-[var(--color-slate-veil)] block">
              {placeValueAnalysis.satuan.total} soal · {placeValueAnalysis.satuan.avgSec}s
            </span>
          </div>

          <div className="p-2.5 rounded-[6px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
            <span className="font-sans block text-[10px] text-[var(--color-slate-veil)] truncate">
              Puluhan (Tanpa Simpan)
            </span>
            <p className="text-base font-bold text-[var(--color-ink-charcoal)]">
              {placeValueAnalysis.puluhan_tanpa.acc !== null
                ? `${placeValueAnalysis.puluhan_tanpa.acc}%`
                : '-'}
            </p>
            <span className="font-sans text-[10px] text-[var(--color-slate-veil)] block">
              {placeValueAnalysis.puluhan_tanpa.total} soal · {placeValueAnalysis.puluhan_tanpa.avgSec}s
            </span>
          </div>

          <div
            className={`p-2.5 rounded-[6px] border ${
              placeValueAnalysis.puluhan_simpan.acc !== null &&
              placeValueAnalysis.puluhan_simpan.acc < 70
                ? 'bg-[var(--color-wrong-bg)] border-[var(--color-wrong)]'
                : 'bg-[var(--color-chalk-canvas)] border-[var(--color-mist-border)]'
            }`}
          >
            <span className="font-sans block text-[10px] text-[var(--color-slate-veil)] truncate">
              Puluhan (Menyimpan)
            </span>
            <p className="text-base font-bold text-[var(--color-ink-charcoal)]">
              {placeValueAnalysis.puluhan_simpan.acc !== null
                ? `${placeValueAnalysis.puluhan_simpan.acc}%`
                : '-'}
            </p>
            <span className="font-sans text-[10px] text-[var(--color-slate-veil)] block">
              {placeValueAnalysis.puluhan_simpan.total} soal · {placeValueAnalysis.puluhan_simpan.avgSec}s
            </span>
          </div>

          <div className="p-2.5 rounded-[6px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
            <span className="font-sans block text-[10px] text-[var(--color-slate-veil)] truncate">
              Ratusan (Sederhana)
            </span>
            <p className="text-base font-bold text-[var(--color-ink-charcoal)]">
              {placeValueAnalysis.ratusan_tanpa.acc !== null
                ? `${placeValueAnalysis.ratusan_tanpa.acc}%`
                : '-'}
            </p>
            <span className="font-sans text-[10px] text-[var(--color-slate-veil)] block">
              {placeValueAnalysis.ratusan_tanpa.total} soal · {placeValueAnalysis.ratusan_tanpa.avgSec}s
            </span>
          </div>

          <div
            className={`p-2.5 rounded-[6px] border col-span-2 sm:col-span-1 ${
              placeValueAnalysis.ratusan_simpan.acc !== null &&
              placeValueAnalysis.ratusan_simpan.acc < 70
                ? 'bg-[var(--color-wrong-bg)] border-[var(--color-wrong)]'
                : 'bg-[var(--color-chalk-canvas)] border-[var(--color-mist-border)]'
            }`}
          >
            <span className="font-sans block text-[10px] text-[var(--color-slate-veil)] truncate">
              Ratusan (Kompleks)
            </span>
            <p className="text-base font-bold text-[var(--color-ink-charcoal)]">
              {placeValueAnalysis.ratusan_simpan.acc !== null
                ? `${placeValueAnalysis.ratusan_simpan.acc}%`
                : '-'}
            </p>
            <span className="font-sans text-[10px] text-[var(--color-slate-veil)] block">
              {placeValueAnalysis.ratusan_simpan.total} soal · {placeValueAnalysis.ratusan_simpan.avgSec}s
            </span>
          </div>
        </div>
      </section>

      {/* 3. Heatmap Khusus Tiap Operasi (untuk × Kali gunakan satu heatmap adaptif 1-12) */}
      {opFilter !== 'mul' && (
        <OperationHeatmapPanel
          opFilter={opFilter}
          allQuestions={allQuestions}
          unfilteredQuestions={unfilteredQuestions}
          onSelectOpFilter={setOpFilter}
        />
      )}

      {/* 3b. Profil Penguasaan Perkalian Adaptif (1-12) */}
      {(opFilter === 'all' || opFilter === 'mul') && (
        <AdaptiveMultiplicationPanel userId={user?._id} historicalQuestions={unfilteredQuestions} />
      )}

      {/* 4. Tren Akurasi & Titik Lemah Per Operasi */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <OperationTrendChart filteredSessions={filteredSessions} opFilter={opFilter} />
        <OperationWeaknessPanel
          allQuestions={allQuestions}
          opFilter={opFilter}
          onStartTargetedDrill={setActiveDrillTarget}
        />
      </div>

      {/* Ringkasan Streak 7 Hari */}
      <section className="qz-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
            Konsistensi 7 Hari Terakhir
          </h2>
          <p className="text-xs text-[var(--color-slate-veil)]">
            Streak saat ini: <strong className="text-[var(--color-iris-bolt)]">{streak.currentStreak} hari</strong> · Rekor terpanjang:{' '}
            <strong className="text-[var(--color-ink-charcoal)]">{streak.longestStreak} hari</strong>
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {streak.last7Days.map((day) => (
            <div
              key={day.key}
              className={`w-8 h-8 rounded-[6px] border flex items-center justify-center text-[10px] font-semibold ${
                day.active
                  ? 'bg-[var(--color-iris-bolt)] border-[var(--color-iris-bolt)] text-white'
                  : 'bg-[var(--color-chalk-canvas)] border-[var(--color-mist-border)] text-[var(--color-slate-veil)]'
              }`}
            >
              {day.active ? <IconCheck className="w-3.5 h-3.5" /> : day.label}
            </div>
          ))}
        </div>
      </section>

      <TargetedDrillModal
        targetSpec={activeDrillTarget}
        user={user}
        onClose={() => setActiveDrillTarget(null)}
        onCompleted={loadAnalytics}
      />

      {/* 5. Kurva Kelelahan Sesi */}
      <section className="qz-card p-5 space-y-3">
        <h2 className="text-base font-semibold text-[var(--color-ink-charcoal)]">
          Kurva Kelelahan &amp; Ketahanan Mental Sesi
        </h2>
        <SessionFatigueCurve sessionQuestions={allQuestions} />
      </section>

      {/* 4. Jejak Soal Bermasalah (Mistake Log) */}
      <section className="qz-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--color-mist-border)] pb-3">
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
              Jejak Soal Bermasalah (Mistake Log)
            </h2>
            <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
              Daftar soal yang salah atau memakan waktu di atas rata-rata untuk refleksi mandiri.
            </p>
          </div>
          <span className="text-xs text-[var(--color-slate-veil)]">
            Menampilkan {mistakeLog.length} soal terkini
          </span>
        </div>

        {mistakeLog.length === 0 ? (
          <p className="text-sm text-[var(--color-slate-veil)] py-4 text-center">
            Bagus sekali! Belum ada rekaman soal yang salah atau lambat.
          </p>
        ) : (
          <div className="overflow-x-auto -mx-5 px-5">
            <table className="w-full text-left text-xs border-collapse min-w-[580px]">
              <thead>
                <tr className="bg-[var(--color-chalk-canvas)] border-y border-[var(--color-mist-border)] font-semibold text-[var(--color-slate-veil)]">
                  <th className="py-2.5 px-3">Soal</th>
                  <th className="py-2.5 px-3">Jawabanmu</th>
                  <th className="py-2.5 px-3">Kunci Benar</th>
                  <th className="py-2.5 px-3">Durasi</th>
                  <th className="py-2.5 px-3">Diagnostik Kesalahan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-mist-border)] font-math">
                {mistakeLog.map((q, idx) => {
                  const sec = q.timeTakenMs ? (q.timeTakenMs / 1000).toFixed(1) : '-';
                  return (
                    <tr key={idx} className="hover:bg-[var(--color-chalk-canvas)]">
                      <td className="py-3 px-3 font-bold text-sm text-[var(--color-ink-charcoal)]">
                        {q.question}
                      </td>
                      <td
                        className={`py-3 px-3 font-bold ${
                          q.isCorrect
                            ? 'text-[var(--color-correct)]'
                            : 'text-[var(--color-wrong)]'
                        }`}
                      >
                        {q.userAnswer || '-'}
                      </td>
                      <td className="py-3 px-3 text-[var(--color-iris-bolt)] font-bold">
                        {q.correctAnswer}
                      </td>
                      <td className="py-3 px-3 text-[var(--color-slate-veil)]">{sec}s</td>
                      <td className="py-3 px-3 font-sans">
                        {!q.isCorrect ? (
                          q.errorType === 'near_miss' ? (
                            <span className="px-2 py-0.5 rounded-[4px] bg-[var(--color-wrong-bg)] text-[var(--color-wrong)] font-semibold">
                              Selisih Tipis (Terpeleset)
                            </span>
                          ) : q.errorType === 'rushed' ? (
                            <span className="px-2 py-0.5 rounded-[4px] bg-[var(--color-wrong-bg)] text-[var(--color-wrong)] font-semibold">
                              Tergesa-gesa / Menebak
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-[4px] bg-[var(--color-wrong-bg)] text-[var(--color-wrong)] font-semibold">
                              Kesalahan Prosedur/Dekomposisi
                            </span>
                          )
                        ) : Number(sec) > 5.5 ? (
                          <span className="px-2 py-0.5 rounded-[4px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)] font-semibold">
                            Benar tapi Lambat (Beban Memori)
                          </span>
                        ) : (
                          <span className="text-[var(--color-correct)] font-semibold">Tepat</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
