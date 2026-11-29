import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion } from 'motion/react';
import {
  MULTIPLICATION_LESSONS,
  buildMentalMultiplicationSteps,
  calculateJarimatika,
  calculateNineFinger,
  generateOralMultiplicationQuestion,
} from '../data/mathData';
import { AnimatedNumber, SegmentedControl, useSmoothScroll } from '../lib/motion';
import { speakIndonesian, stopSpeaking } from '../lib/speech';
import {
  IconAlert,
  IconBack,
  IconCheck,
  IconExternal,
  IconNext,
  IconRefresh,
  IconTable,
  IconVolume,
} from './Icons';

// Komponen Ilustrasi Jari Tangan Interaktif untuk Jarimatika (6-10)
function JarimatikaHandsIllustration({ a, b, bentLeft, bentRight, upLeft, upRight }) {
  // Jari tangan kiri (Kelingking=6, Jari Manis=7, Jari Tengah=8, Telunjuk=9, Ibu Jari=10)
  // Jari tangan kanan (Ibu Jari=10, Telunjuk=9, Jari Tengah=8, Jari Manis=7, Kelingking=6)
  const leftFingers = [
    { num: 6, label: 'Kelingking' },
    { num: 7, label: 'Manis' },
    { num: 8, label: 'Tengah' },
    { num: 9, label: 'Telunjuk' },
    { num: 10, label: 'Ibu Jari' },
  ];

  const rightFingers = [
    { num: 10, label: 'Ibu Jari' },
    { num: 9, label: 'Telunjuk' },
    { num: 8, label: 'Tengah' },
    { num: 7, label: 'Manis' },
    { num: 6, label: 'Kelingking' },
  ];

  return (
    <div className="rounded-[12px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--color-mist-border)] pb-3">
        <div>
          <span className="text-xs font-semibold text-[var(--color-slate-veil)]">
            Ilustrasi Posisi Jari
          </span>
          <p className="font-math text-base font-bold text-[var(--color-ink-charcoal)]">
            Tangan Kiri: {a} · Tangan Kanan: {b}
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-[4px] bg-[var(--color-iris-bolt)]" />
            <span className="font-semibold text-[var(--color-ink-charcoal)]">
              Ditekuk (Puluhan: 10)
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-[4px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]" />
            <span className="text-[var(--color-slate-veil)]">Tegak (Satuan: Kali)</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Tangan Kiri */}
        <div className="p-3.5 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-ink-charcoal)]">
              Tangan Kiri ({a})
            </span>
            <span className="text-xs font-math text-[var(--color-slate-veil)]">
              Ditekuk: {bentLeft} ({bentLeft * 10}) · Tegak: {upLeft}
            </span>
          </div>
          <div className="flex items-end justify-center gap-2 h-28 pt-2">
            {leftFingers.map((f) => {
              const isBent = f.num <= a;
              return (
                <div key={`left-${f.num}`} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`w-7 sm:w-8 rounded-t-[6px] transition-all duration-200 flex flex-col items-center justify-end pb-1 text-[10px] font-math font-bold ${
                      isBent
                        ? 'h-12 bg-[var(--color-iris-bolt)] text-white shadow-sm'
                        : 'h-24 bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] text-[var(--color-deep-indigo)]'
                    }`}
                  >
                    {isBent ? '10' : ''}
                  </div>
                  <span className="text-[10px] font-math font-semibold text-[var(--color-slate-veil)]">
                    {f.num}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tangan Kanan */}
        <div className="p-3.5 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--color-ink-charcoal)]">
              Tangan Kanan ({b})
            </span>
            <span className="text-xs font-math text-[var(--color-slate-veil)]">
              Ditekuk: {bentRight} ({bentRight * 10}) · Tegak: {upRight}
            </span>
          </div>
          <div className="flex items-end justify-center gap-2 h-28 pt-2">
            {rightFingers.map((f) => {
              const isBent = f.num <= b;
              return (
                <div key={`right-${f.num}`} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`w-7 sm:w-8 rounded-t-[6px] transition-all duration-200 flex flex-col items-center justify-end pb-1 text-[10px] font-math font-bold ${
                      isBent
                        ? 'h-12 bg-[var(--color-iris-bolt)] text-white shadow-sm'
                        : 'h-24 bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] text-[var(--color-deep-indigo)]'
                    }`}
                  >
                    {isBent ? '10' : ''}
                  </div>
                  <span className="text-[10px] font-math font-semibold text-[var(--color-slate-veil)]">
                    {f.num}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// Komponen Ilustrasi Jari Khusus Angka 9 (10 Jari Berurutan)
function NineFingerIllustration({ digit }) {
  const resultData = useMemo(() => calculateNineFinger(digit), [digit]);

  return (
    <div className="rounded-[12px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--color-mist-border)] pb-3">
        <div>
          <span className="text-xs font-semibold text-[var(--color-slate-veil)]">
            Trik Jari Khusus Perkalian 9
          </span>
          <p className="font-math text-base font-bold text-[var(--color-ink-charcoal)]">
            9 × {digit} = {resultData.result}
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-[4px] bg-[var(--color-iris-bolt)]" />
            <span className="font-semibold text-[var(--color-ink-charcoal)]">
              Jari ke-{digit} Ditekuk (Pemisah)
            </span>
          </div>
        </div>
      </div>

      {/* Visualisasi 10 Jari */}
      <div className="p-3.5 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] space-y-3">
        <div className="flex items-end justify-center gap-1.5 sm:gap-2 h-28 pt-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((idx) => {
            const isBent = idx === digit;
            const isLeft = idx < digit;
            return (
              <div key={idx} className="flex flex-col items-center gap-1.5">
                <div
                  className={`w-6 sm:w-7 rounded-t-[6px] transition-all duration-200 flex flex-col items-center justify-end pb-1 text-[10px] font-math font-bold ${
                    isBent
                      ? 'h-10 bg-[var(--color-iris-bolt)] text-white'
                      : isLeft
                        ? 'h-24 bg-[var(--color-lilac-wash)] border border-[var(--color-iris-bolt)] text-[var(--color-iris-bolt)]'
                        : 'h-24 bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] text-[var(--color-deep-indigo)]'
                  }`}
                >
                  {isBent ? 'X' : idx}
                </div>
                <span className="text-[10px] font-math font-semibold text-[var(--color-slate-veil)]">
                  {idx}
                </span>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 text-center text-xs font-math">
          <div className="p-2 rounded-[6px] bg-[var(--color-lilac-wash)] border border-[var(--color-iris-bolt)]">
            <span className="block text-[var(--color-slate-veil)] font-sans">Kiri Jari Ditekuk:</span>
            <strong className="text-base text-[var(--color-ink-charcoal)] font-bold">
              {resultData.leftFingers} Jari (= {resultData.leftFingers * 10})
            </strong>
          </div>
          <div className="p-2 rounded-[6px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)]">
            <span className="block text-[var(--color-slate-veil)] font-sans">Kanan Jari Ditekuk:</span>
            <strong className="text-base text-[var(--color-ink-charcoal)] font-bold">
              {resultData.rightFingers} Jari (= {resultData.rightFingers})
            </strong>
          </div>
        </div>

        <p className="text-xs text-center text-[var(--color-slate-veil)]">
          {resultData.explanation}
        </p>
      </div>
    </div>
  );
}

function angkaKeKata(n) {
  const satuan = [
    '',
    'satu',
    'dua',
    'tiga',
    'empat',
    'lima',
    'enam',
    'tujuh',
    'delapan',
    'sembilan',
    'sepuluh',
    'sebelas',
  ];
  if (n < 12) return satuan[n];
  if (n < 20) return `${angkaKeKata(n - 10)} belas`;
  if (n < 100) {
    const puluh = Math.floor(n / 10);
    const sisa = n % 10;
    return `${angkaKeKata(puluh)} puluh${sisa ? ` ${angkaKeKata(sisa)}` : ''}`;
  }
  if (n < 200) {
    const sisa = n - 100;
    return `seratus${sisa ? ` ${angkaKeKata(sisa)}` : ''}`;
  }
  if (n < 1000) {
    const ratus = Math.floor(n / 100);
    const sisa = n % 100;
    return `${angkaKeKata(ratus)} ratus${sisa ? ` ${angkaKeKata(sisa)}` : ''}`;
  }
  if (n < 2000) {
    const sisa = n - 1000;
    return `seribu${sisa ? ` ${angkaKeKata(sisa)}` : ''}`;
  }
  const ribu = Math.floor(n / 1000);
  const sisa = n % 1000;
  return `${angkaKeKata(ribu)} ribu${sisa ? ` ${angkaKeKata(sisa)}` : ''}`;
}

export default function MultiplicationLesson({ onPracticeOp }) {
  const { prefersReducedMotion } = useSmoothScroll();

  // Tab 3 Metode Perkalian
  const [activeMethod, setActiveMethod] = useState('mentalDecomposition'); // 'mentalDecomposition' | 'jarimatika' | 'tableFilter'

  // State Metode 1: Penyaringan Tabel 1-10
  const [filterStep, setFilterStep] = useState('filtered'); // 'all' | 'filtered'

  // State Metode 2: Jarimatika (6-10)
  const [jariA, setJariA] = useState(7);
  const [jariB, setJariB] = useState(8);
  const [nineDigit, setNineDigit] = useState(7);

  // State Metode 3: Perkalian Mental Bilangan Besar
  const [simA, setSimA] = useState(476);
  const [simMultiplier, setSimMultiplier] = useState(4);
  const [customA, setCustomA] = useState('476');
  const [customM, setCustomM] = useState('4');
  const [customError, setCustomError] = useState('');
  const [simStep, setSimStep] = useState(3);
  const [patternView, setPatternView] = useState('flashcard');
  const [patternFilter, setPatternFilter] = useState('all');
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // State Mode Drill Lisan
  const [drillLevel, setDrillLevel] = useState('puluhan-satuan');
  const [drillQuestion, setDrillQuestion] = useState(() =>
    generateOralMultiplicationQuestion('puluhan-satuan')
  );
  const [drillHidden, setDrillHidden] = useState(true);
  const [drillFlashVisible, setDrillFlashVisible] = useState(false);
  const [drillAnswer, setDrillAnswer] = useState('');
  const [drillFeedback, setDrillFeedback] = useState(null);
  const [speechStatus, setSpeechStatus] = useState('');

  const simulatorRef = useRef(null);
  const simStageRef = useRef(null);
  const flipperRef = useRef(null);
  const slideWrapRef = useRef(null);
  const touchStartX = useRef(null);
  const flashTimerRef = useRef(null);
  const drillInputRef = useRef(null);

  const simData = useMemo(
    () => buildMentalMultiplicationSteps(simA, simMultiplier),
    [simA, simMultiplier]
  );
  const jariData = useMemo(() => calculateJarimatika(jariA, jariB), [jariA, jariB]);

  const filteredDecompExamples = useMemo(() => {
    const list = MULTIPLICATION_LESSONS.mentalDecomposition.examples;
    if (patternFilter === 'all') return list;
    return list.filter((item) => item.group === patternFilter);
  }, [patternFilter]);

  const safeCardIndex = filteredDecompExamples.length
    ? ((cardIndex % filteredDecompExamples.length) + filteredDecompExamples.length) %
      filteredDecompExamples.length
    : 0;
  const currentDecompCard = filteredDecompExamples[safeCardIndex] || filteredDecompExamples[0];

  useEffect(() => {
    if (!flipperRef.current || patternView !== 'flashcard' || activeMethod !== 'mentalDecomposition')
      return;
    gsap.to(flipperRef.current, {
      rotateY: isFlipped ? 180 : 0,
      duration: prefersReducedMotion ? 0.01 : 0.44,
      ease: 'expo.out',
    });
  }, [isFlipped, patternView, activeMethod, prefersReducedMotion]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      stopSpeaking();
    };
  }, []);

  const pulseSimulator = () => {
    if (prefersReducedMotion || !simStageRef.current) return;
    gsap.fromTo(
      simStageRef.current,
      { y: 6, opacity: 0.72 },
      { y: 0, opacity: 1, duration: 0.26, ease: 'power3.out', clearProps: 'transform' }
    );
  };

  const loadIntoSimulator = (a, m, scrollToSim = false) => {
    setSimA(a);
    setSimMultiplier(m);
    setCustomA(String(a));
    setCustomM(String(m));
    setCustomError('');
    setSimStep(1);
    pulseSimulator();
    if (scrollToSim && simulatorRef.current) {
      simulatorRef.current.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    const na = parseInt(customA.trim(), 10);
    const nm = parseInt(customM.trim(), 10);
    if (Number.isNaN(na) || Number.isNaN(nm) || na < 1 || nm < 1 || na > 9999 || nm > 99) {
      setCustomError('Masukkan bilangan pertama (1-9999) dan pengali (1-99).');
      return;
    }
    setCustomError('');
    setSimA(na);
    setSimMultiplier(nm);
    setSimStep(3);
    pulseSimulator();
  };

  const animateCardSlide = (dir) => {
    if (prefersReducedMotion || !slideWrapRef.current) return;
    gsap.fromTo(
      slideWrapRef.current,
      { x: dir * 18, opacity: 0.78 },
      { x: 0, opacity: 1, duration: 0.25, ease: 'power3.out', clearProps: 'transform' }
    );
  };

  const goPrevCard = () => {
    setIsFlipped(false);
    setCardIndex((prev) => (prev - 1 + filteredDecompExamples.length) % filteredDecompExamples.length);
    animateCardSlide(-1);
  };

  const goNextCard = () => {
    setIsFlipped(false);
    setCardIndex((prev) => (prev + 1) % filteredDecompExamples.length);
    animateCardSlide(1);
  };

  const speakDrill = (q) => {
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);

    const questionText = `Berapa ${angkaKeKata(q.a)}, kali ${angkaKeKata(q.b)}?`;

    speakIndonesian(questionText, {
      onStart: (voiceName) => {
        setSpeechStatus(`Suara natural (${voiceName}): "${q.a} × ${q.b}" sedang disembunyikan.`);
        setDrillFlashVisible(false);
      },
      onEnd: () => {
        setSpeechStatus('Dengarkan angka di kepala, lalu ketik hasil akhir.');
      },
      onError: () => {
        setSpeechStatus('Audio tidak dapat diputar. Menampilkan soal kilas 2 detik lalu disembunyikan.');
        setDrillFlashVisible(true);
        flashTimerRef.current = setTimeout(() => {
          setDrillFlashVisible(false);
        }, 2000);
      },
    });
  };

  const startNewOralDrill = (nextLevel = drillLevel) => {
    const nextQ = generateOralMultiplicationQuestion(nextLevel);
    setDrillQuestion(nextQ);
    setDrillAnswer('');
    setDrillFeedback(null);
    setDrillHidden(true);
    speakDrill(nextQ);
    setTimeout(() => drillInputRef.current?.focus(), 30);
  };

  const handleDrillSubmit = (e) => {
    e.preventDefault();
    if (drillFeedback) {
      startNewOralDrill(drillLevel);
      return;
    }
    const parsed = parseInt(drillAnswer.trim(), 10);
    if (Number.isNaN(parsed)) {
      setSpeechStatus('Ketik hasil hitungan kepalamu terlebih dahulu.');
      return;
    }
    const correct = parsed === drillQuestion.answer;
    const steps = buildMentalMultiplicationSteps(drillQuestion.a, drillQuestion.b);
    setDrillFeedback({
      ok: correct,
      userAnswer: parsed,
      steps,
    });
  };

  return (
    <div className="space-y-6">
      {/* Segmented Control 3 Metode Utama */}
      <section className="qz-card p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
              Pilih Metode Belajar Perkalian
            </h2>
            <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
              Mulai dari menghafal dasar 1–10, trik jari kinestetik 6–10, hingga dekomposisi bilangan besar.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onPracticeOp('mul', 100)}
            className="qz-btn-pill min-h-[42px] px-5 text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <span>Latihan Perkalian</span>
            <IconNext className="w-4 h-4" />
          </button>
        </div>

        <SegmentedControl
          ariaLabel="Pilih metode perkalian"
          layoutId="multiplication-main-method-tabs"
          value={activeMethod}
          onChange={setActiveMethod}
          options={[
            { id: 'mentalDecomposition', label: '1. Bilangan Besar (Mental Penjumlahan)' },
            { id: 'jarimatika', label: '2. Jarimatika 6–10 & Jari 9' },
            { id: 'tableFilter', label: '3. Pangkas Tabel 1–10' },
          ]}
        />
      </section>

      {/* METODE 1: PERKALIAN MENTAL BILANGAN BESAR DENGAN PENJUMLAHAN */}
      {activeMethod === 'mentalDecomposition' && (
        <div className="space-y-6">
          {/* Header & Sumber */}
          <section className="qz-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--color-mist-border)]">
              <div className="flex items-start gap-3.5">
                <span className="w-11 h-11 rounded-[8px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)] font-math font-bold text-2xl flex items-center justify-center shrink-0">
                  ×
                </span>
                <div className="space-y-1">
                  <h3 className="text-lg sm:text-xl font-semibold text-[var(--color-ink-charcoal)]">
                    {MULTIPLICATION_LESSONS.mentalDecomposition.title}
                  </h3>
                  <p className="text-sm text-[var(--color-deep-indigo)] leading-relaxed">
                    {MULTIPLICATION_LESSONS.mentalDecomposition.subtitle}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-[var(--color-slate-veil)]">
              <span>Catatan Materi Belajar Interaktif</span>
              <a
                href={MULTIPLICATION_LESSONS.mentalDecomposition.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-iris-bolt)] hover:underline"
              >
                <span>Sumber Video: Gudang Belajar</span>
                <IconExternal className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </section>

          {/* 3 Prinsip Dasar */}
          <section className="qz-card p-6 space-y-4">
            <h4 className="text-base font-semibold text-[var(--color-ink-charcoal)]">
              1. Mengapa Metode Ini Memudahkan Hitungan di Kepala?
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {MULTIPLICATION_LESSONS.mentalDecomposition.principles.map((p) => (
                <div
                  key={p.id}
                  className="rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                      {p.title}
                    </span>
                    <span className="font-math text-xs font-bold px-2 py-0.5 rounded-[200px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)]">
                      {p.number}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--color-deep-indigo)] leading-relaxed">
                    {p.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Simulator Interaktif Perkalian Mental */}
          <section ref={simulatorRef} className="qz-card p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[var(--color-mist-border)]">
              <div>
                <h4 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
                  Simulator Perkalian Mental dengan Penjumlahan
                </h4>
                <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
                  Lihat dekomposisi ratusan, puluhan, dan satuan dikalikan dari kiri ke kanan lalu digabungkan.
                </p>
              </div>
            </div>

            <form onSubmit={handleCustomSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div className="sm:col-span-5 space-y-1">
                <label htmlFor="sim-mul-a" className="block text-xs font-semibold text-[var(--color-slate-veil)]">
                  Bilangan yang dikalikan (1-9999)
                </label>
                <input
                  id="sim-mul-a"
                  type="number"
                  min="1"
                  max="9999"
                  inputMode="numeric"
                  value={customA}
                  onChange={(e) => setCustomA(e.target.value)}
                  className="qz-input w-full min-h-[42px] px-3.5 py-2 font-math text-base font-bold"
                />
              </div>

              <div className="sm:col-span-3 space-y-1">
                <label htmlFor="sim-mul-m" className="block text-xs font-semibold text-[var(--color-slate-veil)]">
                  Pengali (1-99)
                </label>
                <input
                  id="sim-mul-m"
                  type="number"
                  min="1"
                  max="99"
                  inputMode="numeric"
                  value={customM}
                  onChange={(e) => setCustomM(e.target.value)}
                  className="qz-input w-full min-h-[42px] px-3.5 py-2 font-math text-base font-bold"
                />
              </div>

              <div className="sm:col-span-4">
                <button type="submit" className="qz-btn-pill w-full min-h-[42px] px-4 text-xs sm:text-sm">
                  Urai Proses Mental
                </button>
              </div>
            </form>

            {customError && (
              <p role="alert" className="text-xs font-semibold text-[var(--color-wrong)] flex items-center gap-1.5">
                <IconAlert className="w-4 h-4 shrink-0" />
                <span>{customError}</span>
              </p>
            )}

            {/* Stage Simulasi */}
            <div
              ref={simStageRef}
              className="rounded-[12px] bg-[var(--color-lilac-wash)] p-4 sm:p-5 space-y-4"
              aria-live="polite"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="font-math text-2xl sm:text-3xl font-bold text-[var(--color-ink-charcoal)]">
                  <span>
                    {simData.a} × {simData.multiplier}
                  </span>
                  {simStep >= 3 && <span className="text-[var(--color-iris-bolt)]"> = {simData.result}</span>}
                </div>

                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tahapan perkalian mental">
                  {[
                    { step: 1, label: '1. Pecah Nilai Tempat' },
                    { step: 2, label: '2. Kalikan Tiap Bagian' },
                    { step: 3, label: '3. Gabung Penjumlahan' },
                  ].map((item) => (
                    <button
                      key={item.step}
                      type="button"
                      onClick={() => setSimStep(item.step)}
                      aria-pressed={simStep === item.step}
                      className={`min-h-[38px] px-3 text-xs ${
                        simStep === item.step ? 'qz-btn-pill' : 'qz-btn-utility'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {/* Step 1 */}
                <div className="rounded-[8px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] p-4 space-y-2">
                  <h5 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                    Langkah 1: Pecah Bilangan Menjadi Nilai Tempat
                  </h5>
                  <p className="font-math text-base font-bold text-[var(--color-deep-indigo)]">
                    {simData.a} = {simData.splitText}
                  </p>
                </div>

                {/* Step 2 */}
                {simStep >= 2 && (
                  <motion.div
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18 }}
                    className="rounded-[8px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] p-4 space-y-2.5"
                  >
                    <h5 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                      Langkah 2: Kalikan Masing-Masing Bagian dari Kiri ke Kanan
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-math">
                      {simData.parts.map((p) => (
                        <div
                          key={p.label}
                          className="p-3 rounded-[6px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]"
                        >
                          <span className="block text-xs font-sans text-[var(--color-slate-veil)]">
                            {p.label}:
                          </span>
                          <strong className="text-sm sm:text-base text-[var(--color-ink-charcoal)]">
                            {p.expr} = {p.val}
                          </strong>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* Step 3 */}
                {simStep >= 3 && (
                  <motion.div
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18 }}
                    className="rounded-[8px] bg-[var(--color-paper-white)] border-2 border-[var(--color-iris-bolt)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <h5 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                        Langkah 3: Gabungkan dengan Penjumlahan Mental
                      </h5>
                      <p className="font-math text-sm sm:text-base font-semibold text-[var(--color-deep-indigo)]">
                        {simData.partsSumText} = {simData.result}
                      </p>
                    </div>
                    <div className="px-4 py-2 rounded-[8px] bg-[var(--color-lilac-wash)] text-center shrink-0">
                      <span className="block text-xs font-semibold text-[var(--color-slate-veil)]">
                        Hasil
                      </span>
                      <span className="font-math text-2xl font-bold text-[var(--color-iris-bolt)]">
                        {simData.result}
                      </span>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          </section>

          {/* Contoh Soal (10 Contoh Video: 5 Puluhan + 5 Ratusan) */}
          <section className="qz-card p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--color-mist-border)]">
              <div>
                <h4 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
                  2. Contoh Soal Berpikir Bertahap (10 Contoh Video)
                </h4>
                <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
                  Pelajari kartu flashcard atau tabel dari 5 contoh puluhan dan 5 contoh ratusan.
                </p>
              </div>

              <SegmentedControl
                ariaLabel="Tampilan contoh dekomposisi perkalian"
                layoutId="multiplication-pattern-view"
                value={patternView}
                onChange={(val) => {
                  setPatternView(val);
                  setIsFlipped(false);
                }}
                options={[
                  { id: 'flashcard', label: 'Kartu Flashcard' },
                  { id: 'table', label: 'Tabel 10 Contoh' },
                ]}
              />
            </div>

            {/* Filter Puluhan vs Ratusan */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter puluhan dan ratusan">
                {[
                  { id: 'all', label: 'Semua (10)' },
                  { id: 'puluhan', label: 'Puluhan × Satuan (5)' },
                  { id: 'ratusan', label: 'Ratusan × Satuan (5)' },
                ].map((f) => {
                  const active = patternFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setPatternFilter(f.id);
                        setCardIndex(0);
                        setIsFlipped(false);
                      }}
                      aria-pressed={active}
                      className={`min-h-[38px] px-3.5 text-xs sm:text-sm ${
                        active ? 'qz-btn-pill' : 'qz-btn-utility'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              {patternView === 'flashcard' && (
                <button
                  type="button"
                  onClick={() => setPatternView('table')}
                  className="qz-btn-utility min-h-[38px] px-3 text-xs inline-flex items-center gap-1.5"
                >
                  <IconTable className="w-3.5 h-3.5" />
                  <span>Lihat Semua Baris</span>
                </button>
              )}
            </div>

            {patternView === 'flashcard' ? (
              <div className="space-y-4">
                <div
                  ref={slideWrapRef}
                  className="card-scene h-72 sm:h-80 w-full"
                  onTouchStart={(e) => {
                    touchStartX.current = e.touches[0].clientX;
                  }}
                  onTouchEnd={(e) => {
                    if (touchStartX.current === null) return;
                    const diff = e.changedTouches[0].clientX - touchStartX.current;
                    touchStartX.current = null;
                    if (Math.abs(diff) < 45) return;
                    if (diff > 0) goPrevCard();
                    else goNextCard();
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setIsFlipped((f) => !f)}
                    aria-pressed={isFlipped}
                    className="w-full h-full text-left block rounded-[16px] focus-visible:outline-offset-4"
                  >
                    <div ref={flipperRef} className="card-flipper">
                      {/* Depan */}
                      <div className="card-face bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] rounded-[16px] shadow-[var(--shadow-md)] flex flex-col items-center justify-between p-6 sm:p-8">
                        <div className="w-full flex items-center justify-between gap-2 text-xs text-[var(--color-slate-veil)]">
                          <span className="font-semibold text-[var(--color-ink-charcoal)]">
                            {currentDecompCard.category}
                          </span>
                          <span className="tabular-nums shrink-0">
                            Pola {safeCardIndex + 1}/{filteredDecompExamples.length}
                          </span>
                        </div>

                        <div className="text-center space-y-2">
                          <p className="font-math text-4xl sm:text-6xl font-bold text-[var(--color-ink-charcoal)]">
                            {currentDecompCard.problem} = ?
                          </p>
                          <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
                            {currentDecompCard.splitText}
                          </p>
                        </div>

                        <span className="text-xs font-semibold text-[var(--color-iris-bolt)]">
                          Ketuk kartu untuk melihat hasil dekomposisi
                        </span>
                      </div>

                      {/* Belakang */}
                      <div className="card-face card-face-back bg-[var(--color-paper-white)] border-2 border-[var(--color-iris-bolt)] rounded-[16px] shadow-[var(--shadow-md)] flex flex-col items-center justify-between p-6 sm:p-8">
                        <div className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-[var(--color-iris-bolt)]">
                          <span>Hasil Penggabungan Penjumlahan</span>
                          <span className="font-math">{currentDecompCard.problem}</span>
                        </div>

                        <div className="text-center space-y-2 max-w-lg font-math">
                          <div className="flex flex-wrap justify-center gap-2">
                            {currentDecompCard.parts.map((p) => (
                              <span
                                key={p.label}
                                className="px-2.5 py-1 rounded-[4px] bg-[var(--color-lilac-wash)] text-xs font-bold text-[var(--color-deep-indigo)]"
                              >
                                {p.expr} = {p.val}
                              </span>
                            ))}
                          </div>
                          <p className="text-base sm:text-xl font-semibold text-[var(--color-deep-indigo)]">
                            {currentDecompCard.combineExpr}
                          </p>
                          <p className="text-4xl sm:text-5xl font-bold text-[var(--color-iris-bolt)]">
                            = {currentDecompCard.result}
                          </p>
                        </div>

                        <span className="text-xs text-[var(--color-slate-veil)]">
                          Ketuk lagi untuk kembali ke soal
                        </span>
                      </div>
                    </div>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-5">
                    <button
                      type="button"
                      onClick={goPrevCard}
                      aria-label="Contoh sebelumnya"
                      className="qz-circle-arrow"
                    >
                      <IconBack className="w-5 h-5" />
                    </button>
                    <span className="tabular-nums text-sm font-semibold text-[var(--color-slate-veil)] min-w-[64px] text-center">
                      {safeCardIndex + 1} / {filteredDecompExamples.length}
                    </span>
                    <button
                      type="button"
                      onClick={goNextCard}
                      aria-label="Contoh selanjutnya"
                      className="qz-circle-arrow"
                    >
                      <IconNext className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        loadIntoSimulator(currentDecompCard.a, currentDecompCard.multiplier, true)
                      }
                      className="qz-btn-utility min-h-[40px] px-3.5 text-xs sm:text-sm"
                    >
                      Bedah di Simulator
                    </button>
                    <button
                      type="button"
                      onClick={() => onPracticeOp('mul', 100)}
                      className="qz-btn-pill-outline min-h-[40px] px-4 text-xs sm:text-sm"
                    >
                      Latih Perkalian
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto -mx-6 px-6">
                <table className="w-full text-left border-collapse text-sm min-w-[640px]">
                  <thead>
                    <tr className="bg-[var(--color-chalk-canvas)] border-y border-[var(--color-mist-border)] text-xs font-semibold text-[var(--color-slate-veil)]">
                      <th scope="col" className="py-3 px-4">
                        Kategori
                      </th>
                      <th scope="col" className="py-3 px-4">
                        Soal
                      </th>
                      <th scope="col" className="py-3 px-4">
                        Pemecahan Nilai Tempat
                      </th>
                      <th scope="col" className="py-3 px-4">
                        Penggabungan Mental
                      </th>
                      <th scope="col" className="py-3 px-4 text-right">
                        Hasil
                      </th>
                      <th scope="col" className="py-3 px-4 text-right">
                        Simulasi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-mist-border)]">
                    {filteredDecompExamples.map((row) => (
                      <tr key={row.id} className="hover:bg-[var(--color-chalk-canvas)] transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-[var(--color-ink-charcoal)]">
                          {row.category}
                        </td>
                        <td className="py-3.5 px-4 font-math font-bold text-[var(--color-ink-charcoal)] whitespace-nowrap">
                          {row.problem}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[var(--color-slate-veil)]">
                          {row.splitText}
                        </td>
                        <td className="py-3.5 px-4 font-math text-[var(--color-deep-indigo)]">
                          {row.combineExpr}
                        </td>
                        <td className="py-3.5 px-4 font-math font-bold text-base text-[var(--color-iris-bolt)] text-right whitespace-nowrap">
                          {row.result}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => loadIntoSimulator(row.a, row.multiplier, true)}
                            className="qz-btn-utility min-h-[36px] px-3 text-xs"
                          >
                            Urai
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* METODE 2: JARIMATIKA (6-10 & TRIK JARI 9) */}
      {activeMethod === 'jarimatika' && (
        <div className="space-y-6">
          <section className="qz-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--color-mist-border)]">
              <div className="flex items-start gap-3.5">
                <span className="w-11 h-11 rounded-[8px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)] font-math font-bold text-2xl flex items-center justify-center shrink-0">
                  🖐️
                </span>
                <div className="space-y-1">
                  <h3 className="text-lg sm:text-xl font-semibold text-[var(--color-ink-charcoal)]">
                    {MULTIPLICATION_LESSONS.jarimatika.title}
                  </h3>
                  <p className="text-sm text-[var(--color-deep-indigo)] leading-relaxed">
                    {MULTIPLICATION_LESSONS.jarimatika.subtitle}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-[var(--color-slate-veil)]">
              <span>Catatan Materi Belajar Interaktif</span>
              <a
                href={MULTIPLICATION_LESSONS.jarimatika.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-iris-bolt)] hover:underline"
              >
                <span>Sumber Video: Vincdels</span>
                <IconExternal className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </section>

          {/* 3 Prinsip Jarimatika */}
          <section className="qz-card p-6 space-y-4">
            <h4 className="text-base font-semibold text-[var(--color-ink-charcoal)]">
              1. Prinsip Dasar Jarimatika (6–10)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {MULTIPLICATION_LESSONS.jarimatika.principles.map((p) => (
                <div
                  key={p.id}
                  className="rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                      {p.title}
                    </span>
                    {p.timeUrl && (
                      <a
                        href={p.timeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-math text-xs text-[var(--color-iris-bolt)] hover:underline inline-flex items-center gap-1"
                      >
                        <span>[{p.timestamp}]</span>
                        <IconExternal className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--color-deep-indigo)] leading-relaxed">
                    {p.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Simulator Interaktif Jarimatika 6-10 */}
          <section className="qz-card p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--color-mist-border)]">
              <div>
                <h4 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
                  Simulasi Jari Tangan Interaktif (6 × 6 sampai 10 × 10)
                </h4>
                <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
                  Pilih angka tangan kiri dan kanan untuk melihat jari yang ditekuk dan tegak.
                </p>
              </div>
            </div>

            {/* Selector Angka */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-[var(--color-slate-veil)]">
                  Angka Tangan Kiri:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[6, 7, 8, 9, 10].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setJariA(n)}
                      className={`min-h-[38px] px-3.5 font-math text-sm ${
                        jariA === n ? 'qz-btn-pill' : 'qz-btn-utility'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-[var(--color-slate-veil)]">
                  Angka Tangan Kanan:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[6, 7, 8, 9, 10].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setJariB(n)}
                      className={`min-h-[38px] px-3.5 font-math text-sm ${
                        jariB === n ? 'qz-btn-pill' : 'qz-btn-utility'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Ilustrasi Visual Jari */}
            <JarimatikaHandsIllustration
              a={jariData.a}
              b={jariData.b}
              bentLeft={jariData.bentLeft}
              bentRight={jariData.bentRight}
              upLeft={jariData.upLeft}
              upRight={jariData.upRight}
            />

            {/* Rincian Perhitungan */}
            <div className="rounded-[12px] bg-[var(--color-lilac-wash)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-math">
              <div className="space-y-1">
                <span className="text-xs font-sans font-semibold text-[var(--color-slate-veil)]">
                  Rincian Penjumlahan Jari:
                </span>
                <p className="text-base sm:text-lg font-bold text-[var(--color-ink-charcoal)]">
                  {jariData.calculationText}
                </p>
                <p className="text-xs font-sans text-[var(--color-deep-indigo)]">
                  {jariData.bentTotal} jari ditekuk ({jariData.tens}) + {jariData.upLeft} × {jariData.upRight} jari tegak ({jariData.ones}) = {jariData.result}
                </p>
              </div>

              <div className="px-5 py-3 rounded-[8px] bg-[var(--color-paper-white)] border-2 border-[var(--color-iris-bolt)] text-center shrink-0">
                <span className="block text-xs font-sans font-semibold text-[var(--color-slate-veil)]">
                  Hasil {jariData.a} × {jariData.b}
                </span>
                <span className="text-3xl font-bold text-[var(--color-iris-bolt)]">
                  {jariData.result}
                </span>
              </div>
            </div>
          </section>

          {/* Trik Jari Khusus Angka 9 */}
          <section className="qz-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--color-mist-border)]">
              <div>
                <h4 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
                  Trik Bonus: Jarimatika Ajaib Angka 9 (1–10)
                </h4>
                <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
                  Pilih angka pengali 9 (1 sampai 10) untuk melihat pemisahan puluhan di kiri dan satuan di kanan.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-[var(--color-slate-veil)] mr-1">
                Pengali 9:
              </span>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setNineDigit(d)}
                  className={`min-h-[38px] px-3 font-math text-sm ${
                    nineDigit === d ? 'qz-btn-pill' : 'qz-btn-utility'
                  }`}
                >
                  9 × {d}
                </button>
              ))}
            </div>

            <NineFingerIllustration digit={nineDigit} />
          </section>
        </div>
      )}

      {/* METODE 3: PANGKAS TABEL 1-10 (KELAS PAK SYAM) */}
      {activeMethod === 'tableFilter' && (
        <div className="space-y-6">
          <section className="qz-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--color-mist-border)]">
              <div className="flex items-start gap-3.5">
                <span className="w-11 h-11 rounded-[8px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)] font-math font-bold text-2xl flex items-center justify-center shrink-0">
                  ✂️
                </span>
                <div className="space-y-1">
                  <h3 className="text-lg sm:text-xl font-semibold text-[var(--color-ink-charcoal)]">
                    {MULTIPLICATION_LESSONS.tableFilter.title}
                  </h3>
                  <p className="text-sm text-[var(--color-deep-indigo)] leading-relaxed">
                    {MULTIPLICATION_LESSONS.tableFilter.subtitle}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-[var(--color-slate-veil)]">
              <span>Catatan Materi Belajar Interaktif</span>
              <a
                href={MULTIPLICATION_LESSONS.tableFilter.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-iris-bolt)] hover:underline"
              >
                <span>Sumber Video: Kelas Pak Syam</span>
                <IconExternal className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </section>

          {/* 3 Prinsip Dasar */}
          <section className="qz-card p-6 space-y-4">
            <h4 className="text-base font-semibold text-[var(--color-ink-charcoal)]">
              1. Prinsip Penyaringan Tabel
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {MULTIPLICATION_LESSONS.tableFilter.principles.map((p) => (
                <div
                  key={p.id}
                  className="rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                      {p.title}
                    </span>
                    {p.timeUrl && (
                      <a
                        href={p.timeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-math text-xs text-[var(--color-iris-bolt)] hover:underline inline-flex items-center gap-1"
                      >
                        <span>[{p.timestamp}]</span>
                        <IconExternal className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--color-deep-indigo)] leading-relaxed">
                    {p.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Tampilan 4 Kolom Inti yang Tersisa */}
          <section className="qz-card p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--color-mist-border)]">
              <div>
                <h4 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
                  Inti Hafalan yang Tersisa: Hanya 4 Kolom (36 Pasangan)
                </h4>
                <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
                  Setelah membuang duplikat komutatif serta perkalian 1 dan 10, kamu hanya perlu menghafal 36 rumus ini.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFilterStep('filtered')}
                  className={`min-h-[38px] px-3.5 text-xs sm:text-sm ${
                    filterStep === 'filtered' ? 'qz-btn-pill' : 'qz-btn-utility'
                  }`}
                >
                  Fokus 4 Kolom (36)
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStep('all')}
                  className={`min-h-[38px] px-3.5 text-xs sm:text-sm ${
                    filterStep === 'all' ? 'qz-btn-pill' : 'qz-btn-utility'
                  }`}
                >
                  Tabel Penuh (100)
                </button>
              </div>
            </div>

            {filterStep === 'filtered' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                {MULTIPLICATION_LESSONS.tableFilter.focusColumns.map((col) => (
                  <div
                    key={col.colTitle}
                    className="p-4 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] space-y-2.5"
                  >
                    <h5 className="text-xs font-semibold text-[var(--color-iris-bolt)] border-b border-[var(--color-mist-border)] pb-2">
                      {col.colTitle}
                    </h5>
                    <div className="space-y-1 font-math text-sm">
                      {col.items.map((item) => (
                        <div
                          key={item.expr}
                          className="flex items-center justify-between py-1 px-2 rounded-[4px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)]"
                        >
                          <span className="text-[var(--color-slate-veil)]">{item.expr} =</span>
                          <strong className="text-[var(--color-ink-charcoal)] font-bold">
                            {item.result}
                          </strong>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto -mx-6 px-6">
                <table className="w-full text-center border-collapse text-xs font-math min-w-[560px]">
                  <thead>
                    <tr className="bg-[var(--color-chalk-canvas)] border-y border-[var(--color-mist-border)] text-xs text-[var(--color-slate-veil)]">
                      <th className="py-2.5 px-3">×</th>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((c) => (
                        <th key={c} className="py-2.5 px-2 font-bold">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-mist-border)]">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((r) => (
                      <tr key={r} className="hover:bg-[var(--color-chalk-canvas)]">
                        <td className="py-2.5 px-3 font-bold bg-[var(--color-chalk-canvas)]">{r}</td>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((c) => {
                          const isIdentity = r === 1 || c === 1 || r === 10 || c === 10;
                          const isDuplicate = r > c && !isIdentity;
                          const isCore = r <= c && !isIdentity;
                          return (
                            <td
                              key={`${r}-${c}`}
                              className={`py-2 px-2 text-xs font-bold ${
                                isCore
                                  ? 'bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)]'
                                  : isDuplicate
                                    ? 'text-[var(--color-fog-mist)] opacity-40 line-through'
                                    : 'text-[var(--color-slate-veil)]'
                              }`}
                            >
                              {r * c}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* MODUL DRILL LISAN UMUM UNTUK PERKALIAN */}
      <section className="qz-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--color-mist-border)]">
          <div>
            <h4 className="text-base font-semibold text-[var(--color-ink-charcoal)]">
              Mode Latihan Lisan Perkalian (Suara Natural Indonesia)
            </h4>
            <p className="text-xs sm:text-sm text-[var(--color-deep-indigo)]">
              Dengarkan soal perkalian secara lisan untuk menguji refleks tanpa menggunakan media kertas.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Tingkat soal perkalian lisan">
          {[
            { id: 'dasar-1-10', label: 'Fakta Dasar 1–10' },
            { id: 'jarimatika-6-10', label: 'Jari 6–10' },
            { id: 'puluhan-satuan', label: 'Puluhan × Satuan' },
            { id: 'ratusan-satuan', label: 'Ratusan × Satuan' },
          ].map((lvl) => {
            const active = drillLevel === lvl.id;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => {
                  setDrillLevel(lvl.id);
                  startNewOralDrill(lvl.id);
                }}
                className={`min-h-[38px] px-3.5 text-xs sm:text-sm ${
                  active ? 'qz-btn-pill' : 'qz-btn-utility'
                }`}
              >
                {lvl.label}
              </button>
            );
          })}
        </div>

        <div className="rounded-[8px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => speakDrill(drillQuestion)}
                className="qz-btn-pill min-h-[42px] px-4 text-xs sm:text-sm inline-flex items-center gap-2"
              >
                <IconVolume className="w-4 h-4" />
                <span>Putar Suara Soal</span>
              </button>

              <button
                type="button"
                onClick={() => startNewOralDrill(drillLevel)}
                className="qz-btn-utility min-h-[42px] px-3.5 text-xs sm:text-sm inline-flex items-center gap-1.5"
              >
                <IconRefresh className="w-4 h-4" />
                <span>Lempar Soal Baru</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDrillHidden((h) => !h)}
              className="qz-btn-utility min-h-[38px] px-3 text-xs"
            >
              {drillHidden ? 'Mode Berpasangan: Intip Soal' : 'Sembunyikan Teks Soal'}
            </button>
          </div>

          <div className="py-5 px-4 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] text-center">
            {!drillHidden || drillFlashVisible || drillFeedback ? (
              <p className="font-math text-3xl sm:text-4xl font-bold text-[var(--color-ink-charcoal)]">
                {drillQuestion.a} × {drillQuestion.b} = ?
              </p>
            ) : (
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                  Teks soal disembunyikan
                </p>
                <p className="text-xs text-[var(--color-slate-veil)]">
                  {speechStatus || 'Klik "Putar Suara Soal" untuk mendengar angka dan hitung di kepala.'}
                </p>
              </div>
            )}
          </div>

          <form onSubmit={handleDrillSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <div className="flex-1">
              <label htmlFor="oral-mul-drill-input" className="sr-only">
                Jawaban drill perkalian lisan
              </label>
              <input
                ref={drillInputRef}
                id="oral-mul-drill-input"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                enterKeyHint="send"
                value={drillAnswer}
                onChange={(e) => setDrillAnswer(e.target.value)}
                placeholder="Ketik hasil perkalian kepalamu..."
                className="qz-input w-full min-h-[46px] px-4 py-2 font-math text-lg font-bold placeholder:font-sans placeholder:text-sm placeholder:font-normal"
              />
            </div>
            <button
              type="submit"
              onPointerDown={(e) => e.preventDefault()}
              onMouseDown={(e) => e.preventDefault()}
              className="qz-btn-pill min-h-[46px] px-6 text-sm shrink-0"
            >
              {drillFeedback ? 'Soal Lisan Berikutnya' : 'Cek Jawaban'}
            </button>
          </form>

          {drillFeedback && (
            <div
              role="status"
              aria-live="polite"
              className={`p-4 rounded-[8px] border text-sm space-y-1.5 ${
                drillFeedback.ok
                  ? 'bg-[var(--color-correct-bg)] border-[var(--color-correct)] text-[var(--color-correct)]'
                  : 'bg-[var(--color-wrong-bg)] border-[var(--color-wrong)] text-[var(--color-wrong)]'
              }`}
            >
              <div className="font-semibold flex items-center gap-1.5">
                {drillFeedback.ok ? (
                  <IconCheck className="w-4 h-4 shrink-0" />
                ) : (
                  <IconAlert className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {drillFeedback.ok
                    ? `Tepat! ${drillQuestion.a} × ${drillQuestion.b} = ${drillQuestion.answer}.`
                    : `Belum tepat (jawabanmu ${drillFeedback.userAnswer}). Hasil dari ${drillQuestion.a} × ${drillQuestion.b} adalah ${drillQuestion.answer}.`}
                </span>
              </div>
              <p className="font-math text-xs sm:text-sm text-[var(--color-ink-charcoal)]">
                Dekomposisi: {drillFeedback.steps.partsSumText} = <strong>{drillQuestion.answer}</strong>
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
