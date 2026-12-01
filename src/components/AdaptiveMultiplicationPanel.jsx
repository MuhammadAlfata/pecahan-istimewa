import { useEffect, useMemo, useState } from 'react';
import {
  computeMultiplicationAnalytics,
  getCanonicalFactId,
  updateFactProfile,
} from '../lib/adaptive/engine';
import {
  loadLocalMultiplicationProfiles,
  saveLocalMultiplicationProfiles,
} from '../lib/adaptive/storage';
import { fetchAdaptiveMultiplication } from '../lib/api';

function buildSeededProfiles(baseProfiles, historicalQuestions = []) {
  const merged = { ...baseProfiles };
  // Jika belum ada profil adaptif tersimpan, hitung dari riwayat soal perkalian yang sudah ada
  historicalQuestions.forEach((q) => {
    if (q.op !== 'mul') return;
    let a = q.numA;
    let b = q.numB;
    if (a === undefined || a === null || b === undefined || b === null) {
      const m = String(q.question || '').match(/(\d+)\s*[×*x]\s*(\d+)/i);
      if (m) {
        a = parseInt(m[1], 10);
        b = parseInt(m[2], 10);
      }
    }
    if (!a || !b || a < 1 || b < 1 || a > 12 || b > 12) return;
    const cid = getCanonicalFactId(a, b);
    // Hanya backfill fakta yang belum punya rekaman di profil adaptif baru
    if (baseProfiles[cid] && baseProfiles[cid].totalAttempts > 0) return;
    merged[cid] = updateFactProfile(merged[cid], {
      a,
      b,
      isCorrect: Boolean(q.isCorrect),
      responseTimeMs: Number(q.timeTakenMs) || 3000,
      assisted: false,
      sessionId: 'history',
      timestamp: q.sessionDate || new Date().toISOString(),
    });
  });
  return merged;
}

function getMasteryTileStyle(profile) {
  if (!profile || profile.totalAttempts === 0) {
    return { backgroundColor: '#c5ccd8', color: '#282e3e' }; // Belum dilatih (-)
  }
  const s = profile.masteryScore;
  if (s >= 90) return { backgroundColor: '#4ea677', color: '#14291e' }; // Hijau kuat
  if (s >= 80) return { backgroundColor: '#9fd392', color: '#1d3318' }; // Hijau muda
  if (s >= 60) return { backgroundColor: '#ebd377', color: '#3b3210' }; // Kuning
  if (s >= 40) return { backgroundColor: '#efb066', color: '#3f2408' }; // Oranye
  return { backgroundColor: '#e37c73', color: '#3b1210' }; // Merah koral
}

export default function AdaptiveMultiplicationPanel({ userId, historicalQuestions = [] }) {
  const [profiles, setProfiles] = useState(() => loadLocalMultiplicationProfiles(userId));
  const [maxRange, setMaxRange] = useState(12);
  const [selectedCell, setSelectedCell] = useState(null);

  useEffect(() => {
    setProfiles(loadLocalMultiplicationProfiles(userId));
    if (!userId) return;
    fetchAdaptiveMultiplication(userId)
      .then((res) => {
        if (res.facts && Object.keys(res.facts).length > 0) {
          setProfiles((prev) => {
            const merged = { ...prev, ...res.facts };
            saveLocalMultiplicationProfiles(userId, merged);
            return merged;
          });
        }
      })
      .catch(() => {});
  }, [userId]);

  const effectiveProfiles = useMemo(
    () => buildSeededProfiles(profiles, historicalQuestions),
    [profiles, historicalQuestions]
  );

  const analytics = useMemo(
    () => computeMultiplicationAnalytics(effectiveProfiles, { min: 1, max: maxRange }),
    [effectiveProfiles, maxRange]
  );

  const numbers = useMemo(
    () => Array.from({ length: maxRange }, (_, i) => i + 1),
    [maxRange]
  );

  const selectedProfile = selectedCell
    ? effectiveProfiles[getCanonicalFactId(selectedCell.r, selectedCell.c)] || null
    : null;

  return (
    <section className="qz-card p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--color-mist-border)] pb-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--color-ink-charcoal)]">
            Heatmap Penguasaan Perkalian Adaptif (1–{maxRange})
          </h2>
          <p className="text-xs text-[var(--color-slate-veil)]">
            Skor penguasaan 0–100 per fakta (Akurasi 60% + Kelancaran 20% + Konsistensi 20%). Ketuk kotak untuk detail.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <label htmlFor="adaptive-range-select" className="text-xs font-semibold text-[var(--color-slate-veil)]">
            Rentang:
          </label>
          <select
            id="adaptive-range-select"
            value={maxRange}
            onChange={(e) => {
              setMaxRange(Number(e.target.value));
              setSelectedCell(null);
            }}
            className="qz-input min-h-[34px] px-2.5 text-xs font-math font-semibold"
          >
            <option value={10}>1–10 (55 fakta)</option>
            <option value={12}>1–12 (78 fakta)</option>
          </select>
        </div>
      </div>

      {/* Ringkasan Mastery vs Coverage terpisah */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-math">
        <div className="p-3 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
          <span className="font-sans block text-[11px] text-[var(--color-slate-veil)]">
            Penguasaan (Mastery)
          </span>
          <p className="text-2xl font-bold text-[var(--color-iris-bolt)] mt-0.5">
            {analytics.overallMasteryPct}%
          </p>
          <span className="font-sans text-[10px] text-[var(--color-slate-veil)]">
            {analytics.masteredCount} dikuasai · {analytics.strugglingCount} perlu latihan
          </span>
        </div>

        <div className="p-3 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
          <span className="font-sans block text-[11px] text-[var(--color-slate-veil)]">
            Cakupan (Coverage)
          </span>
          <p className="text-2xl font-bold text-[var(--color-ink-charcoal)] mt-0.5">
            {analytics.coveragePct}%
          </p>
          <span className="font-sans text-[10px] text-[var(--color-slate-veil)]">
            {analytics.practisedCount} / {analytics.totalFacts} fakta dilatih
          </span>
        </div>

        <div className="p-3 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
          <span className="font-sans block text-[11px] text-[var(--color-slate-veil)]">
            Belum Dilatih
          </span>
          <p className="text-2xl font-bold text-[var(--color-ink-charcoal)] mt-0.5">
            {analytics.unpractisedCount}
          </p>
          <span className="font-sans text-[10px] text-[var(--color-slate-veil)]">
            ditandai &ldquo;–&rdquo;
          </span>
        </div>

        <div className="p-3 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
          <span className="font-sans block text-[11px] text-[var(--color-slate-veil)]">
            Jadwal Ulang (SRS)
          </span>
          <p className="text-2xl font-bold text-[var(--color-ink-charcoal)] mt-0.5">
            {analytics.dueReviewCount}
          </p>
          <span className="font-sans text-[10px] text-[var(--color-slate-veil)]">
            siap diuji ulang
          </span>
        </div>
      </div>

      {/* Heatmap Matriks 1-12 x 1-12 dengan Skala 5 Warna */}
      <div className="overflow-x-auto -mx-5 px-5">
        <div className="min-w-[540px] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--color-slate-veil)]">
            <span>Skala Skor Penguasaan (0–100)</span>
            <div className="flex flex-wrap items-center gap-2.5">
              {[
                { label: '90–100', color: '#4ea677' },
                { label: '80–89', color: '#9fd392' },
                { label: '60–79', color: '#ebd377' },
                { label: '40–59', color: '#efb066' },
                { label: '0–39', color: '#e37c73' },
                { label: 'Belum (–)', color: '#c5ccd8' },
              ].map((item) => (
                <span key={item.label} className="inline-flex items-center gap-1">
                  <span
                    className="w-2.5 h-2.5 rounded-[2px] inline-block"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.label}
                </span>
              ))}
            </div>
          </div>

          <div
            className="grid gap-1 font-math"
            style={{ gridTemplateColumns: `28px repeat(${maxRange}, minmax(34px, 1fr))` }}
          >
            {/* Baris Header Kolom */}
            <div className="h-7 flex items-center justify-center text-xs font-bold text-[var(--color-slate-veil)]">
              ×
            </div>
            {numbers.map((c) => (
              <div
                key={`h-${c}`}
                className="h-7 flex items-center justify-center text-xs font-bold text-[var(--color-slate-veil)]"
              >
                {c}
              </div>
            ))}

            {/* Baris 1..maxRange */}
            {numbers.map((r) => (
              <div key={`row-${r}`} className="contents">
                <div className="h-9 flex items-center justify-center text-xs font-bold text-[var(--color-slate-veil)]">
                  {r}
                </div>
                {numbers.map((c) => {
                  const cid = getCanonicalFactId(r, c);
                  const prof = effectiveProfiles[cid];
                  const isSelected = selectedCell?.r === r && selectedCell?.c === c;
                  const style = getMasteryTileStyle(prof);
                  const displayVal = prof && prof.totalAttempts > 0 ? prof.masteryScore : '–';

                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => setSelectedCell({ r, c })}
                      style={style}
                      title={`${r} × ${c} = ${r * c} | Skor penguasaan: ${displayVal}`}
                      className={`h-9 rounded-[5px] text-xs font-bold flex items-center justify-center transition-transform active:scale-95 ${
                        isSelected ? 'ring-2 ring-[var(--color-iris-bolt)] ring-offset-1 z-10' : ''
                      }`}
                    >
                      {displayVal}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Inspector Detail Sel Terpilih */}
      {selectedCell && (
        <div className="p-3.5 rounded-[8px] bg-[var(--color-lilac-wash)] border border-[var(--color-iris-bolt)] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-0.5">
            <p className="font-bold text-[var(--color-ink-charcoal)] font-math text-sm">
              Fakta {selectedCell.r} × {selectedCell.c} = {selectedCell.r * selectedCell.c}
            </p>
            {selectedProfile && selectedProfile.totalAttempts > 0 ? (
              <p className="text-[var(--color-deep-indigo)]">
                Mastery: <strong>{selectedProfile.masteryScore}/100</strong> · Akurasi terbaru:{' '}
                <strong>{selectedProfile.recentAccuracy}%</strong> · Median waktu:{' '}
                <strong>
                  {selectedProfile.medianCorrectTimeMs
                    ? `${(selectedProfile.medianCorrectTimeMs / 1000).toFixed(1)}s`
                    : '-'}
                </strong>{' '}
                · Benar beruntun: <strong>{selectedProfile.consecutiveCorrect}</strong> ({selectedProfile.totalAttempts} percobaan)
              </p>
            ) : (
              <p className="text-[var(--color-deep-indigo)]">
                Fakta ini belum pernah dilatih. Algoritma adaptif akan memunculkannya otomatis di ujian perkalian berikutnya.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSelectedCell(null)}
            className="qz-btn-utility min-h-[30px] px-3 text-[11px] self-start sm:self-center shrink-0"
          >
            Tutup
          </button>
        </div>
      )}
    </section>
  );
}
