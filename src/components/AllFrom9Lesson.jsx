import { useMemo, useState } from 'react';
import { IconExternal, IconNext } from './Icons';

const PRESETS = [
  { id: 'p1', label: '10.000 − 3.845', lead: 1, zeros: 4, sub: '3845', tag: 'Basis 10ⁿ (Seimbang)' },
  { id: 'p2', label: '100.000 − 3.845', lead: 1, zeros: 5, sub: '3845', tag: 'Tambah Nol Penyeimbang' },
  { id: 'p3', label: '5.000 − 647', lead: 5, zeros: 3, sub: '647', tag: 'Digit Depan > 1' },
  { id: 'p4', label: '700.000 − 68.735', lead: 7, zeros: 5, sub: '68735', tag: 'Kelipatan 100.000' },
];

const fmtId = (n) => Number(n).toLocaleString('id-ID');

export default function AllFrom9Lesson({ onPracticeOp }) {
  const [leadDigit, setLeadDigit] = useState(1);
  const [zeroCount, setZeroCount] = useState(4);
  const [subInput, setSubInput] = useState('3845');

  const computed = useMemo(() => {
    const lead = Math.max(1, Math.min(9, Number(leadDigit) || 1));
    const zeros = Math.max(2, Math.min(6, Number(zeroCount) || 4));
    const minuend = lead * Math.pow(10, zeros);
    const maxSub = Math.pow(10, zeros) - 1;

    const rawSub = Math.max(1, Math.min(maxSub, parseInt(String(subInput).replace(/\D/g, ''), 10) || 1));
    const subStr = String(rawSub);
    const needsPad = subStr.length < zeros;
    const padded = subStr.padStart(zeros, '0');

    // Cari indeks digit non-nol terakhir agar aturan "terakhir dari 10" akurat bahkan jika berakhiran 0
    let lastNonZeroIdx = padded.length - 1;
    while (lastNonZeroIdx > 0 && padded[lastNonZeroIdx] === '0') {
      lastNonZeroIdx -= 1;
    }

    const digitSteps = padded.split('').map((ch, idx) => {
      const d = Number(ch);
      const isPaddedZero = idx < zeros - subStr.length;
      if (idx > lastNonZeroIdx) {
        return { digit: d, rule: 'Tetap 0', out: 0, isLast: false, isPaddedZero };
      }
      if (idx === lastNonZeroIdx) {
        return { digit: d, rule: 'Dari 10', out: 10 - d, isLast: true, isPaddedZero };
      }
      return { digit: d, rule: 'Dari 9', out: 9 - d, isLast: false, isPaddedZero };
    });

    const leadOut = lead > 1 ? lead - 1 : null;
    const result = minuend - rawSub;

    return {
      lead,
      zeros,
      minuend,
      rawSub,
      padded,
      needsPad,
      leadOut,
      digitSteps,
      result,
    };
  }, [leadDigit, zeroCount, subInput]);

  return (
    <div className="space-y-6">
      {/* Header & Sumber Video */}
      <section className="qz-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--color-mist-border)]">
          <div className="flex items-start gap-3.5">
            <span className="w-11 h-11 rounded-[8px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)] font-math font-bold text-2xl flex items-center justify-center shrink-0">
              9·10
            </span>
            <div className="space-y-1">
              <h2 className="text-lg sm:text-xl font-semibold text-[var(--color-ink-charcoal)]">
                Teknik Pengurangan Ajaib: Semua dari 9, Terakhir dari 10
              </h2>
              <p className="text-sm text-[var(--color-deep-indigo)] leading-relaxed">
                Kurangi bilangan kelipatan 10 (seperti 1.000, 10.000, 5.000, atau 700.000) langsung dari kiri ke kanan tanpa pinjam-meminjam.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onPracticeOp('sub', 1000)}
            className="qz-btn-pill min-h-[42px] px-5 text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <span>Latihan Pengurangan</span>
            <IconNext className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-[var(--color-slate-veil)]">
          <span>TEKNIK PENGURANGAN AJAIB PART 1.</span>
          <a
            href="https://www.youtube.com/watch?v=xUt1a4c9pFo"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-iris-bolt)] hover:underline"
          >
            <span>Sumber Video: Gudang Belajar (Part 1)</span>
            <IconExternal className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>
      </section>

      {/* Konsep Utama */}
      <section className="qz-card p-6 space-y-4">
        <h3 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
          1. Konsep Utama: Balik Pola Pikir Menjadi Penjumlahan (Komplemen)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <div className="p-4 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] space-y-1">
            <h4 className="font-semibold text-[var(--color-ink-charcoal)]">Digit Awal hingga Sebelum Terakhir</h4>
            <p className="text-xs sm:text-sm text-[var(--color-deep-indigo)] leading-relaxed">
              Cari pasangannya agar berjumlah <strong className="font-math text-[var(--color-iris-bolt)]">9</strong> (<em>tambah berapa supaya 9?</em>).
            </p>
          </div>
          <div className="p-4 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] space-y-1">
            <h4 className="font-semibold text-[var(--color-ink-charcoal)]">Digit Paling Akhir (Satuan)</h4>
            <p className="text-xs sm:text-sm text-[var(--color-deep-indigo)] leading-relaxed">
              Cari pasangannya agar berjumlah <strong className="font-math text-[var(--color-iris-bolt)]">10</strong> (<em>tambah berapa supaya 10?</em>).
            </p>
          </div>
          <div className="p-4 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] space-y-1">
            <h4 className="font-semibold text-[var(--color-ink-charcoal)]">Digit Depan Bukan 1 (Misal 5.000)</h4>
            <p className="text-xs sm:text-sm text-[var(--color-deep-indigo)] leading-relaxed">
              Kurangi digit paling depan dengan <strong className="font-math text-[var(--color-iris-bolt)]">1</strong> (5 → 4), lalu sisa digit belakang tetap pakai aturan 9 dan 10.
            </p>
          </div>
        </div>
      </section>

      {/* Simulator Interaktif Per Digit */}
      <section className="qz-card p-6 space-y-5">
        <div className="space-y-1 border-b border-[var(--color-mist-border)] pb-3">
          <h3 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
            2. Simulator Interaktif: Semua dari 9, Terakhir dari 10
          </h3>
          <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
            Pilih contoh dari video atau ubah sendiri angka depan, jumlah nol, dan pengurangnya.
          </p>
        </div>

        {/* Preset 4 Contoh Video */}
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => {
            const active =
              leadDigit === p.lead && zeroCount === p.zeros && subInput === p.sub;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setLeadDigit(p.lead);
                  setZeroCount(p.zeros);
                  setSubInput(p.sub);
                }}
                className={`min-h-[38px] px-3.5 text-xs font-math ${
                  active ? 'qz-btn-pill' : 'qz-btn-utility'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Kontrol Bebas */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="space-y-1">
            <label htmlFor="af9-lead" className="block font-semibold text-[var(--color-slate-veil)]">
              Digit depan (1–9)
            </label>
            <input
              id="af9-lead"
              type="number"
              min="1"
              max="9"
              value={leadDigit}
              onChange={(e) => setLeadDigit(Math.max(1, Math.min(9, Number(e.target.value) || 1)))}
              className="qz-input w-full min-h-[40px] px-3 font-math text-sm font-bold"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="af9-zeros" className="block font-semibold text-[var(--color-slate-veil)]">
              Jumlah angka nol (2–6)
            </label>
            <input
              id="af9-zeros"
              type="number"
              min="2"
              max="6"
              value={zeroCount}
              onChange={(e) => setZeroCount(Math.max(2, Math.min(6, Number(e.target.value) || 3)))}
              className="qz-input w-full min-h-[40px] px-3 font-math text-sm font-bold"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="af9-sub" className="block font-semibold text-[var(--color-slate-veil)]">
              Bilangan pengurang
            </label>
            <input
              id="af9-sub"
              type="text"
              inputMode="numeric"
              value={subInput}
              onChange={(e) => setSubInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="qz-input w-full min-h-[40px] px-3 font-math text-sm font-bold"
            />
          </div>
        </div>

        {/* Visualisasi Langkah Kiri ke Kanan */}
        <div className="rounded-[12px] bg-[var(--color-lilac-wash)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-math text-2xl sm:text-3xl font-bold text-[var(--color-ink-charcoal)]">
              {fmtId(computed.minuend)} − {fmtId(computed.rawSub)} ={' '}
              <span className="text-[var(--color-iris-bolt)]">{fmtId(computed.result)}</span>
            </p>
            {computed.needsPad && (
              <span className="px-2.5 py-1 rounded-[200px] bg-[var(--color-paper-white)] border border-[var(--color-iris-bolt)] text-[11px] font-semibold text-[var(--color-iris-bolt)]">
                Penyeimbang nol: {computed.padded}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2 font-math">
            {computed.leadOut !== null && (
              <div className="min-w-[82px] p-3 rounded-[8px] bg-[var(--color-paper-white)] border-2 border-[var(--color-iris-bolt)] text-center space-y-1">
                <span className="block font-sans text-[10px] font-semibold text-[var(--color-iris-bolt)]">
                  Depan − 1
                </span>
                <span className="block text-xs text-[var(--color-slate-veil)]">
                  {computed.lead} − 1
                </span>
                <strong className="block text-2xl font-bold text-[var(--color-iris-bolt)]">
                  {computed.leadOut}
                </strong>
              </div>
            )}

            {computed.digitSteps.map((st, idx) => (
              <div
                key={idx}
                className={`min-w-[74px] p-3 rounded-[8px] border text-center space-y-1 ${
                  st.isLast
                    ? 'bg-[var(--color-paper-white)] border-2 border-[var(--color-iris-bolt)]'
                    : 'bg-[var(--color-paper-white)] border-[var(--color-mist-border)]'
                }`}
              >
                <span className="block font-sans text-[10px] font-semibold text-[var(--color-slate-veil)]">
                  {st.rule}
                </span>
                <span className="block text-xs text-[var(--color-deep-indigo)]">
                  {st.digit} {st.isPaddedZero ? '(0)' : ''} →
                </span>
                <strong className="block text-2xl font-bold text-[var(--color-ink-charcoal)]">
                  {st.out}
                </strong>
              </div>
            ))}
          </div>

          <p className="text-xs text-[var(--color-deep-indigo)]">
            Baca hasil langsung dari kiri ke kanan:{' '}
            <strong className="font-math text-[var(--color-iris-bolt)]">
              {fmtId(computed.result)}
            </strong>
          </p>
        </div>
      </section>
    </div>
  );
}
