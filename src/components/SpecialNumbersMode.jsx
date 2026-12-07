import { useEffect, useRef, useState } from 'react';
import { formatTime } from '../data/mathData';
import {
  CUBES_12,
  PRIME_SET,
  PRIME_TRAPS,
  SPECIAL_SEQUENCES,
  SQUARES_25,
  generateSpecialNumberQuestion,
} from '../data/specialNumbersData';
import { saveSession } from '../lib/api';
import { AnimatedNumber, SegmentedControl } from '../lib/motion';
import { IconAlert, IconBack, IconCheck, IconClock, IconNext } from './Icons';
import Modal from './Modal';

const STUDY_TABS = [
  { id: 'prime', label: 'Prima 1–100' },
  { id: 'parity', label: 'Ganjil & Genap' },
  { id: 'squareCube', label: 'Kuadrat & Kubik' },
  { id: 'sequence', label: 'Deret TIU' },
  { id: 'nthTerm', label: 'Suku ke-n (Un)' },
];

const EXAM_CATS = [
  { id: 'prime', label: 'Prima' },
  { id: 'parity', label: 'Ganjil/Genap' },
  { id: 'squareCube', label: 'Kuadrat/Kubik' },
  { id: 'sequence', label: 'Deret Khusus' },
  { id: 'nthTerm', label: 'Suku ke-n' },
];

function SpecialNumbersStudy({ onStartExam }) {
  const [tab, setTab] = useState('prime');
  const [sieveFilters, setSieveFilters] = useState([2, 3, 5, 7]);
  const [parA, setParA] = useState('ganjil');
  const [parOp, setParOp] = useState('×');
  const [parB, setParB] = useState('ganjil');
  const [sqA, setSqA] = useState(47);
  const [sqB, setSqB] = useState(43);
  const [arithA, setArithA] = useState(3);
  const [arithB, setArithB] = useState(4);
  const [arithN, setArithN] = useState(15);
  const [geoA, setGeoA] = useState(2);
  const [geoR, setGeoR] = useState(2);
  const [geoN, setGeoN] = useState(8);

  const toggleSieve = (d) => {
    setSieveFilters((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  };

  const isEliminated = (n) => {
    if (n === 1) return true;
    return sieveFilters.some((d) => n > d && n % d === 0);
  };

  const parityResult = (() => {
    const aEven = parA === 'genap';
    const bEven = parB === 'genap';
    if (parOp === '×') return aEven || bEven ? 'Genap' : 'Ganjil';
    return aEven === bEven ? 'Genap' : 'Ganjil';
  })();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pilih materi bilangan khusus">
        {STUDY_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`min-h-[40px] px-4 text-xs sm:text-sm ${
              tab === t.id ? 'qz-btn-pill' : 'qz-btn-utility'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. Saringan Prima 1-100 */}
      {tab === 'prime' && (
        <section className="qz-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--color-mist-border)] pb-3">
            <div>
              <h2 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
                Saringan Bilangan Prima (1–100)
              </h2>
              <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
                Aktifkan kelipatan 2, 3, 5, dan 7 untuk mencoret bilangan komposit hingga tersisa 25 bilangan prima.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartExam(['prime'])}
              className="qz-btn-pill min-h-[40px] px-4 text-xs inline-flex items-center gap-1.5 shrink-0 self-start"
            >
              <span>Uji Prima</span>
              <IconNext className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[var(--color-slate-veil)]">Coret kelipatan:</span>
            {[2, 3, 5, 7].map((d) => {
              const active = sieveFilters.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleSieve(d)}
                  aria-pressed={active}
                  className={`min-h-[36px] px-3 font-math text-xs ${
                    active ? 'qz-btn-pill' : 'qz-btn-utility'
                  }`}
                >
                  ×{d}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSieveFilters([])}
              className="qz-btn-utility min-h-[36px] px-3 text-xs"
            >
              Reset
            </button>
          </div>

          <div className="grid grid-cols-10 gap-1 font-math text-xs">
            {Array.from({ length: 100 }, (_, i) => i + 1).map((n) => {
              const crossed = isEliminated(n);
              const isPrime = PRIME_SET.has(n);
              return (
                <div
                  key={n}
                  className={`h-8 rounded-[4px] flex items-center justify-center font-bold border ${
                    crossed
                      ? 'bg-[var(--color-chalk-canvas)] border-[var(--color-mist-border)] text-[var(--color-fog-mist)] line-through opacity-50'
                      : isPrime && sieveFilters.length === 4
                        ? 'bg-[var(--color-lilac-wash)] border-[var(--color-iris-bolt)] text-[var(--color-iris-bolt)]'
                        : 'bg-[var(--color-paper-white)] border-[var(--color-mist-border)] text-[var(--color-ink-charcoal)]'
                  }`}
                >
                  {n}
                </div>
              );
            })}
          </div>

          <div className="rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] p-4 space-y-2">
            <h3 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
              Jebakan TIU CPNS: Angka Mirip Prima (Bukan Prima!)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {PRIME_TRAPS.map((t) => (
                <div
                  key={t.num}
                  className="p-2.5 rounded-[6px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] flex items-center justify-between gap-2"
                >
                  <span className="font-math font-bold text-[var(--color-wrong)]">
                    {t.num} = {t.factor}
                  </span>
                  <span className="text-[var(--color-slate-veil)]">{t.note}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 2. Ganjil & Genap (Paritas) */}
      {tab === 'parity' && (
        <section className="qz-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--color-mist-border)] pb-3">
            <div>
              <h2 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
                Paritas Ganjil &amp; Genap (Trik Eliminasi Cepat)
              </h2>
              <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
                Cek apakah hasil operasi ribuan bernilai ganjil atau genap tanpa menghitung penuh.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartExam(['parity'])}
              className="qz-btn-pill min-h-[40px] px-4 text-xs inline-flex items-center gap-1.5 shrink-0 self-start"
            >
              <span>Uji Paritas</span>
              <IconNext className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="rounded-[12px] bg-[var(--color-lilac-wash)] p-4 space-y-3">
            <p className="text-xs font-semibold text-[var(--color-deep-indigo)]">
              Simulasi Aturan Operasi Paritas:
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {['ganjil', 'genap'].map((v) => (
                <button
                  key={`a-${v}`}
                  type="button"
                  onClick={() => setParA(v)}
                  className={`min-h-[36px] px-3 text-xs capitalize ${
                    parA === v ? 'qz-btn-pill' : 'qz-btn-utility'
                  }`}
                >
                  {v}
                </button>
              ))}
              <div className="flex gap-1 mx-1">
                {['+', '−', '×'].map((op) => (
                  <button
                    key={op}
                    type="button"
                    onClick={() => setParOp(op)}
                    className={`min-w-[36px] min-h-[36px] font-math text-sm ${
                      parOp === op ? 'qz-btn-pill' : 'qz-btn-utility'
                    }`}
                  >
                    {op}
                  </button>
                ))}
              </div>
              {['ganjil', 'genap'].map((v) => (
                <button
                  key={`b-${v}`}
                  type="button"
                  onClick={() => setParB(v)}
                  className={`min-h-[36px] px-3 text-xs capitalize ${
                    parB === v ? 'qz-btn-pill' : 'qz-btn-utility'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>

            <div className="p-3.5 rounded-[8px] bg-[var(--color-paper-white)] border border-[var(--color-iris-bolt)] flex items-center justify-between">
              <span className="text-sm font-semibold capitalize text-[var(--color-ink-charcoal)]">
                {parA} {parOp} {parB} =
              </span>
              <span className="text-lg font-bold text-[var(--color-iris-bolt)]">{parityResult}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] space-y-1">
              <p className="font-semibold text-[var(--color-ink-charcoal)]">Aturan Tambah / Kurang</p>
              <p className="text-[var(--color-deep-indigo)]">Sama jenis (Ganjil±Ganjil atau Genap±Genap) selalu <strong>Genap</strong>. Beda jenis selalu <strong>Ganjil</strong>.</p>
            </div>
            <div className="p-3.5 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] space-y-1">
              <p className="font-semibold text-[var(--color-ink-charcoal)]">Aturan Perkalian</p>
              <p className="text-[var(--color-deep-indigo)]">Asal ada satu saja angka <strong>Genap</strong>, hasilnya pasti <strong>Genap</strong>. Hasil Ganjil hanya dari Ganjil × Ganjil.</p>
            </div>
          </div>
        </section>
      )}

      {/* 3. Kuadrat & Kubik */}
      {tab === 'squareCube' && (
        <section className="qz-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--color-mist-border)] pb-3">
            <div>
              <h2 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
                Hafalan Kuadrat (1²–25²) &amp; Kubik (1³–12³)
              </h2>
              <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
                Sangat sering dipakai di Deret Angka dan Berhitung Cepat TIU CPNS.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartExam(['squareCube'])}
              className="qz-btn-pill min-h-[40px] px-4 text-xs inline-flex items-center gap-1.5 shrink-0 self-start"
            >
              <span>Uji Kuadrat/Kubik</span>
              <IconNext className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Trik Selisih Kuadrat */}
          <div className="rounded-[12px] bg-[var(--color-lilac-wash)] p-4 space-y-3">
            <p className="text-xs font-semibold text-[var(--color-ink-charcoal)]">
              Trik Wajib CPNS: Selisih Kuadrat (a² − b² = (a + b)(a − b))
            </p>
            <div className="flex flex-wrap items-center gap-2 font-math text-sm">
              <input
                aria-label="Nilai a"
                type="number"
                value={sqA}
                onChange={(e) => setSqA(Number(e.target.value) || 0)}
                className="qz-input w-20 min-h-[38px] px-2 text-center font-bold"
              />
              <span>² −</span>
              <input
                aria-label="Nilai b"
                type="number"
                value={sqB}
                onChange={(e) => setSqB(Number(e.target.value) || 0)}
                className="qz-input w-20 min-h-[38px] px-2 text-center font-bold"
              />
              <span>² = ({sqA} + {sqB}) × ({sqA} − {sqB}) =</span>
              <strong className="text-base text-[var(--color-iris-bolt)]">
                {sqA + sqB} × {sqA - sqB} = {(sqA + sqB) * (sqA - sqB)}
              </strong>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">Tabel Kuadrat (1²–25²)</h3>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 font-math text-xs">
              {SQUARES_25.map((s) => (
                <div
                  key={s.n}
                  className="p-2 rounded-[6px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] text-center"
                >
                  <span className="text-[var(--color-slate-veil)]">{s.n}² = </span>
                  <strong className="text-[var(--color-ink-charcoal)]">{s.val}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">Tabel Kubik (1³–12³)</h3>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 font-math text-xs">
              {CUBES_12.map((c) => (
                <div
                  key={c.n}
                  className="p-2 rounded-[6px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] text-center"
                >
                  <span className="text-[var(--color-slate-veil)]">{c.n}³ = </span>
                  <strong className="text-[var(--color-iris-bolt)]">{c.val}</strong>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Deret Khusus TIU */}
      {tab === 'sequence' && (
        <section className="space-y-3.5">
          {SPECIAL_SEQUENCES.map((s) => (
            <article key={s.id} className="qz-card p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[var(--color-ink-charcoal)]">{s.title}</h2>
                <button
                  type="button"
                  onClick={() => onStartExam(['sequence'])}
                  className="qz-btn-utility min-h-[32px] px-3 text-xs"
                >
                  Uji Deret
                </button>
              </div>
              <p className="text-xs sm:text-sm text-[var(--color-deep-indigo)]">{s.rule}</p>
              <div className="flex flex-wrap gap-1.5 font-math text-xs">
                {s.seq.map((val, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-[4px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)] font-bold"
                  >
                    {val}
                  </span>
                ))}
              </div>
              <p className="text-xs text-[var(--color-slate-veil)]">{s.tip}</p>
            </article>
          ))}
        </section>
      )}
      {/* 5. Suku ke-n (Barisan Aritmatika & Geometri) */}
      {tab === 'nthTerm' && (
        <section className="space-y-4">
          {/* Barisan Aritmatika */}
          <article className="qz-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--color-mist-border)] pb-3">
              <div>
                <h2 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
                  Suku ke-n Barisan Aritmatika
                </h2>
                <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
                  Rumus: <strong className="font-math text-[var(--color-iris-bolt)]">Un = a + (n − 1) × b</strong> (selisih antar suku selalu tetap).
                </p>
              </div>
              <button
                type="button"
                onClick={() => onStartExam(['nthTerm'])}
                className="qz-btn-pill min-h-[40px] px-4 text-xs inline-flex items-center gap-1.5 shrink-0 self-start"
              >
                <span>Uji Suku ke-n</span>
                <IconNext className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="space-y-1">
                <label htmlFor="arith-a" className="block font-semibold text-[var(--color-slate-veil)]">
                  Suku awal (a)
                </label>
                <input
                  id="arith-a"
                  type="number"
                  value={arithA}
                  onChange={(e) => setArithA(Number(e.target.value) || 0)}
                  className="qz-input w-full min-h-[40px] px-3 font-math font-bold"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="arith-b" className="block font-semibold text-[var(--color-slate-veil)]">
                  Beda (b)
                </label>
                <input
                  id="arith-b"
                  type="number"
                  value={arithB}
                  onChange={(e) => setArithB(Number(e.target.value) || 0)}
                  className="qz-input w-full min-h-[40px] px-3 font-math font-bold"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="arith-n" className="block font-semibold text-[var(--color-slate-veil)]">
                  Suku ke- (n)
                </label>
                <input
                  id="arith-n"
                  type="number"
                  min="1"
                  max="100"
                  value={arithN}
                  onChange={(e) => setArithN(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
                  className="qz-input w-full min-h-[40px] px-3 font-math font-bold"
                />
              </div>
            </div>

            <div className="rounded-[8px] bg-[var(--color-lilac-wash)] p-4 space-y-2 font-math text-sm">
              <p className="text-xs font-sans text-[var(--color-slate-veil)]">
                Barisan:{' '}
                <strong className="font-math text-[var(--color-ink-charcoal)]">
                  {[0, 1, 2, 3, 4].map((k) => arithA + k * arithB).join(', ')}, ...
                </strong>
              </p>
              <p className="font-bold text-[var(--color-deep-indigo)]">
                U{arithN} = {arithA} + ({arithN} − 1) × {arithB} = {arithA} + {(arithN - 1) * arithB} ={' '}
                <span className="text-lg text-[var(--color-iris-bolt)]">
                  {arithA + (arithN - 1) * arithB}
                </span>
              </p>
              <p className="text-xs font-sans text-[var(--color-slate-veil)]">
                Jumlah {arithN} suku pertama (Sn):{' '}
                <strong className="font-math text-[var(--color-ink-charcoal)]">
                  {(arithN * (arithA + (arithA + (arithN - 1) * arithB))) / 2}
                </strong>
              </p>
            </div>
          </article>

          {/* Barisan Geometri */}
          <article className="qz-card p-5 sm:p-6 space-y-4">
            <div className="space-y-1 border-b border-[var(--color-mist-border)] pb-3">
              <h2 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
                Suku ke-n Barisan Geometri
              </h2>
              <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
                Rumus: <strong className="font-math text-[var(--color-iris-bolt)]">Un = a × r^(n − 1)</strong> (pengali/rasio antar suku selalu tetap).
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="space-y-1">
                <label htmlFor="geo-a" className="block font-semibold text-[var(--color-slate-veil)]">
                  Suku awal (a)
                </label>
                <input
                  id="geo-a"
                  type="number"
                  value={geoA}
                  onChange={(e) => setGeoA(Number(e.target.value) || 1)}
                  className="qz-input w-full min-h-[40px] px-3 font-math font-bold"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="geo-r" className="block font-semibold text-[var(--color-slate-veil)]">
                  Rasio (r)
                </label>
                <input
                  id="geo-r"
                  type="number"
                  min="1"
                  max="5"
                  value={geoR}
                  onChange={(e) => setGeoR(Math.max(1, Math.min(5, Number(e.target.value) || 2)))}
                  className="qz-input w-full min-h-[40px] px-3 font-math font-bold"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="geo-n" className="block font-semibold text-[var(--color-slate-veil)]">
                  Suku ke- (n)
                </label>
                <input
                  id="geo-n"
                  type="number"
                  min="1"
                  max="10"
                  value={geoN}
                  onChange={(e) => setGeoN(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
                  className="qz-input w-full min-h-[40px] px-3 font-math font-bold"
                />
              </div>
            </div>

            <div className="rounded-[8px] bg-[var(--color-lilac-wash)] p-4 space-y-2 font-math text-sm">
              <p className="text-xs font-sans text-[var(--color-slate-veil)]">
                Barisan:{' '}
                <strong className="font-math text-[var(--color-ink-charcoal)]">
                  {[0, 1, 2, 3, 4].map((k) => geoA * Math.pow(geoR, k)).join(', ')}, ...
                </strong>
              </p>
              <p className="font-bold text-[var(--color-deep-indigo)]">
                U{geoN} = {geoA} × {geoR}^({geoN} − 1) = {geoA} × {Math.pow(geoR, geoN - 1)} ={' '}
                <span className="text-lg text-[var(--color-iris-bolt)]">
                  {geoA * Math.pow(geoR, geoN - 1)}
                </span>
              </p>
            </div>
          </article>

          {/* Trik Cepat CPNS */}
          <article className="qz-card p-5 space-y-2">
            <h3 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
              Trik Cepat TIU CPNS: Cari Suku ke-n Tanpa Cari Suku Pertama (a)
            </h3>
            <p className="text-xs sm:text-sm text-[var(--color-deep-indigo)] leading-relaxed">
              Jika diketahui <strong className="font-math">U3 = 11</strong> dan <strong className="font-math">U7 = 23</strong>, ditanya <strong className="font-math">U10</strong>:
            </p>
            <p className="p-3 rounded-[6px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] font-math text-xs sm:text-sm text-[var(--color-iris-bolt)] font-semibold">
              b = (23 − 11) ÷ (7 − 3) = 12 ÷ 4 = 3 → U10 = U7 + (10 − 7) × 3 = 23 + 9 = 32
            </p>
          </article>
        </section>
      )}
    </div>
  );
}

export default function SpecialNumbersMode({ user, onBack }) {
  const [subMode, setSubMode] = useState('belajar');
  const [categories, setCategories] = useState(['prime', 'parity', 'squareCube', 'sequence']);
  const [examTimeMin, setExamTimeMin] = useState(2);
  const [timerKey, setTimerKey] = useState(0);
  const [displayTime, setDisplayTime] = useState('02:00');
  const [score, setScore] = useState(0);
  const [question, setQuestion] = useState(() =>
    generateSpecialNumberQuestion(['prime', 'parity', 'squareCube', 'sequence'])
  );
  const [feedback, setFeedback] = useState(null);
  const [summaryModal, setSummaryModal] = useState(null);

  const detailsRef = useRef([]);
  const qStartRef = useRef(Date.now());
  const scoreRef = useRef(0);
  const delayRef = useRef(null);

  scoreRef.current = score;

  const loadNext = (nextCats = categories) => {
    if (delayRef.current) clearTimeout(delayRef.current);
    setQuestion(generateSpecialNumberQuestion(nextCats));
    setFeedback(null);
    qStartRef.current = Date.now();
  };

  useEffect(() => {
    if (subMode !== 'ujian') return undefined;
    const durationMs = examTimeMin * 60000;
    const end = Date.now() + durationMs;
    setDisplayTime(formatTime(durationMs));

    const id = setInterval(() => {
      const remaining = Math.max(0, end - Date.now());
      setDisplayTime(formatTime(remaining));
      if (remaining === 0) {
        clearInterval(id);
        const totalAnswered = detailsRef.current.length;
        const totalCorrect = detailsRef.current.filter((d) => d.isCorrect).length;
        if (user?._id) {
          saveSession({
            userId: user._id,
            quizType: 'Bilangan Khusus',
            totalScore: scoreRef.current,
            totalTime: durationMs,
            questionsDetail: detailsRef.current,
          }).catch(() => {});
        }
        setSummaryModal({ score: scoreRef.current, totalAnswered, totalCorrect });
      }
    }, 1000);

    return () => clearInterval(id);
  }, [subMode, examTimeMin, timerKey, user]);

  useEffect(() => {
    return () => {
      if (delayRef.current) clearTimeout(delayRef.current);
    };
  }, []);

  const toggleCat = (id) => {
    setCategories((prev) => {
      const next = prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id];
      loadNext(next);
      return next;
    });
  };

  const handleSelectOption = (opt) => {
    if (feedback) return;
    const isCorrect = opt === question.answer;
    detailsRef.current.push({
      question: question.text,
      userAnswer: opt,
      correctAnswer: question.answer,
      isCorrect,
      timeTakenMs: Date.now() - qStartRef.current,
      op: 'specialNumbers',
      placeValueLevel: question.category,
    });

    if (isCorrect) setScore((s) => s + 10);
    else setScore((s) => Math.max(0, s - 5));

    setFeedback({ ok: isCorrect, proof: question.proof, answer: question.answer });
    delayRef.current = setTimeout(() => loadNext(), isCorrect ? 850 : 1800);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--color-mist-border)]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="qz-btn-utility min-h-[40px] px-3 py-1.5 text-sm inline-flex items-center gap-1.5"
          >
            <IconBack className="w-4 h-4" />
            <span>Topik</span>
          </button>
          <h1 className="text-xl sm:text-2xl font-semibold text-[var(--color-ink-charcoal)]">
            Bilangan Khusus (TIU CPNS)
          </h1>
        </div>

        <SegmentedControl
          ariaLabel="Mode bilangan khusus"
          layoutId="special-numbers-tabs"
          value={subMode}
          onChange={(m) => {
            setSubMode(m);
            if (m === 'ujian') {
              setScore(0);
              detailsRef.current = [];
              setTimerKey((k) => k + 1);
              loadNext();
            }
          }}
          options={[
            { id: 'belajar', label: 'Belajar' },
            { id: 'ujian', label: 'Ujian' },
          ]}
        />
      </div>

      {subMode === 'belajar' ? (
        <SpecialNumbersStudy
          onStartExam={(cats) => {
            setCategories(cats);
            setSubMode('ujian');
            setScore(0);
            detailsRef.current = [];
            setTimerKey((k) => k + 1);
            loadNext(cats);
          }}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {EXAM_CATS.map((c) => {
                const active = categories.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleCat(c.id)}
                    aria-pressed={active}
                    className={`min-h-[36px] px-3 text-xs ${active ? 'qz-btn-pill' : 'qz-btn-utility'}`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <div className="qz-btn-utility min-h-[38px] px-3 inline-flex items-center gap-1.5 tabular-nums text-xs">
                <IconClock className="w-3.5 h-3.5 text-[var(--color-slate-veil)]" />
                <span>{displayTime}</span>
              </div>
              <div className="min-h-[38px] px-3 rounded-[200px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)] inline-flex items-center gap-1 text-xs font-semibold">
                <span>Skor:</span>
                <AnimatedNumber value={score} className="font-math font-bold" />
              </div>
            </div>
          </div>

          <section className="qz-card p-6 sm:p-8 space-y-6">
            <div className="py-7 px-4 rounded-[8px] bg-[var(--color-lilac-wash)] text-center space-y-2">
              <p className="text-xs sm:text-sm font-semibold text-[var(--color-slate-veil)]">
                {question.prompt}
              </p>
              <p className="font-math text-3xl sm:text-5xl font-bold text-[var(--color-ink-charcoal)]">
                {question.display}
              </p>
            </div>

            <div className={`grid gap-3 ${question.options.length === 2 ? 'grid-cols-2' : 'grid-cols-2'}`}>
              {question.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => handleSelectOption(opt)}
                  className="qz-btn-utility min-h-[54px] px-4 font-math text-lg font-bold hover:border-[var(--color-iris-bolt)] hover:bg-[var(--color-lilac-wash)]"
                >
                  {opt}
                </button>
              ))}
            </div>

            {feedback && (
              <div
                role="status"
                aria-live="polite"
                className={`p-4 rounded-[8px] border text-xs sm:text-sm space-y-1 ${
                  feedback.ok
                    ? 'bg-[var(--color-correct-bg)] border-[var(--color-correct)] text-[var(--color-correct)]'
                    : 'bg-[var(--color-wrong-bg)] border-[var(--color-wrong)] text-[var(--color-wrong)]'
                }`}
              >
                <p className="font-semibold flex items-center gap-1.5">
                  {feedback.ok ? (
                    <IconCheck className="w-4 h-4 shrink-0" />
                  ) : (
                    <IconAlert className="w-4 h-4 shrink-0" />
                  )}
                  <span>{feedback.ok ? 'Tepat (+10)!' : `Belum tepat (-5). Jawaban: ${feedback.answer}`}</span>
                </p>
                <p className="text-[var(--color-ink-charcoal)]">{feedback.proof}</p>
              </div>
            )}
          </section>
        </div>
      )}

      <Modal
        isOpen={Boolean(summaryModal)}
        onClose={() => {
          setSummaryModal(null);
          onBack();
        }}
        title="Hasil Ujian Bilangan Khusus"
        maxWidth="max-w-md"
      >
        {summaryModal && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 font-math">
              <div className="p-4 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
                <p className="font-sans text-xs text-[var(--color-slate-veil)]">Skor akhir</p>
                <p className="text-3xl font-bold text-[var(--color-iris-bolt)] mt-1">{summaryModal.score}</p>
              </div>
              <div className="p-4 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
                <p className="font-sans text-xs text-[var(--color-slate-veil)]">Jawaban benar</p>
                <p className="text-3xl font-bold text-[var(--color-ink-charcoal)] mt-1">
                  {summaryModal.totalCorrect} / {summaryModal.totalAnswered}
                </p>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSummaryModal(null);
                  setScore(0);
                  detailsRef.current = [];
                  setTimerKey((k) => k + 1);
                  loadNext();
                }}
                className="qz-btn-pill flex-1 min-h-[44px] text-sm"
              >
                Ulangi Ujian
              </button>
              <button
                type="button"
                onClick={() => {
                  setSummaryModal(null);
                  onBack();
                }}
                className="qz-btn-pill-outline flex-1 min-h-[44px] text-sm"
              >
                Semua Topik
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
