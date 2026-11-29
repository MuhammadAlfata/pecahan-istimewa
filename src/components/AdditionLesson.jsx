import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion } from 'motion/react';
import {
  MENTAL_ADDITION_LESSON,
  buildMentalAdditionSteps,
  generateOralDrillQuestion,
  splitPlaceValues,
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

const MONEY_NOTES = [100, 50, 20, 60, 30, 10];

const DRILL_LEVELS = [
  { id: 'puluhan-satuan', label: 'Puluhan + Satuan' },
  { id: 'puluhan-puluhan', label: 'Puluhan + Puluhan' },
  { id: 'ratusan-puluhan', label: 'Ratusan + Puluhan' },
  { id: 'ratusan-ratusan', label: 'Ratusan + Ratusan' },
];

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

export default function AdditionLesson({ onPracticeOp }) {
  const { prefersReducedMotion } = useSmoothScroll();

  // Section 1: Interactive Principle Lab state
  const [activePrinciple, setActivePrinciple] = useState('kelipatan-10');
  const [moneyStack, setMoneyStack] = useState([100, 20, 60]);
  const [splitInput, setSplitInput] = useState('566');
  const [directionMode, setDirectionMode] = useState('mental'); // 'mental' | 'bersusun'

  // Section 2: Simulator + 8 Pattern Flashcards / Table state
  const [simA, setSimA] = useState(86);
  const [simB, setSimB] = useState(68);
  const [customA, setCustomA] = useState('86');
  const [customB, setCustomB] = useState('68');
  const [customError, setCustomError] = useState('');
  const [simStep, setSimStep] = useState(3); // 1 | 2 | 3 (3 = tampil semua langkah)

  const [patternView, setPatternView] = useState('flashcard'); // 'flashcard' | 'table'
  const [patternFilter, setPatternFilter] = useState('all'); // 'all' | 'tanpa-menyimpan' | 'menyimpan'
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Section 3: Oral Drill (Metode Drill Lisan) state
  const [drillLevel, setDrillLevel] = useState('puluhan-puluhan');
  const [drillQuestion, setDrillQuestion] = useState(() =>
    generateOralDrillQuestion('puluhan-puluhan')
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

  const simData = useMemo(() => buildMentalAdditionSteps(simA, simB), [simA, simB]);
  const splitPreview = useMemo(() => splitPlaceValues(splitInput || 0), [splitInput]);
  const moneyTotal = useMemo(() => moneyStack.reduce((sum, n) => sum + n, 0), [moneyStack]);

  const filteredPatterns = useMemo(() => {
    if (patternFilter === 'all') return MENTAL_ADDITION_LESSON.patterns;
    return MENTAL_ADDITION_LESSON.patterns.filter((item) => item.group === patternFilter);
  }, [patternFilter]);

  const safeCardIndex = filteredPatterns.length
    ? ((cardIndex % filteredPatterns.length) + filteredPatterns.length) % filteredPatterns.length
    : 0;
  const currentPattern = filteredPatterns[safeCardIndex] || MENTAL_ADDITION_LESSON.patterns[0];

  useEffect(() => {
    if (!flipperRef.current || patternView !== 'flashcard') return;
    gsap.to(flipperRef.current, {
      rotateY: isFlipped ? 180 : 0,
      duration: prefersReducedMotion ? 0.01 : 0.44,
      ease: 'expo.out',
    });
  }, [isFlipped, patternView, prefersReducedMotion]);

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

  const loadIntoSimulator = (a, b, scrollToSim = false) => {
    setSimA(a);
    setSimB(b);
    setCustomA(String(a));
    setCustomB(String(b));
    setCustomError('');
    setSimStep(1);
    pulseSimulator();
    if (scrollToSim && simulatorRef.current) {
      simulatorRef.current.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    const na = parseInt(customA.trim(), 10);
    const nb = parseInt(customB.trim(), 10);
    if (Number.isNaN(na) || Number.isNaN(nb) || na < 1 || nb < 1 || na > 9999 || nb > 9999) {
      setCustomError('Masukkan dua bilangan bulat positif antara 1 sampai 9999.');
      return;
    }
    setCustomError('');
    setSimA(na);
    setSimB(nb);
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
    setCardIndex((prev) => (prev - 1 + filteredPatterns.length) % filteredPatterns.length);
    animateCardSlide(-1);
  };

  const goNextCard = () => {
    setIsFlipped(false);
    setCardIndex((prev) => (prev + 1) % filteredPatterns.length);
    animateCardSlide(1);
  };

  const speakDrill = (q) => {
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);

    const questionText = `Berapa ${angkaKeKata(q.a)}, tambah ${angkaKeKata(q.b)}?`;

    speakIndonesian(questionText, {
      onStart: (voiceName) => {
        setSpeechStatus(`Suara natural (${voiceName}): "${q.a} + ${q.b}" sedang disembunyikan.`);
        setDrillFlashVisible(false);
      },
      onEnd: () => {
        setSpeechStatus('Dengarkan angka di kepala, lalu ketik hasil akhir.');
      },
      onError: () => {
        setSpeechStatus(
          'Audio tidak dapat diputar. Menampilkan soal kilas 2 detik lalu disembunyikan.'
        );
        setDrillFlashVisible(true);
        flashTimerRef.current = setTimeout(() => {
          setDrillFlashVisible(false);
        }, 2000);
      },
    });
  };

  const startNewOralDrill = (nextLevel = drillLevel) => {
    const nextQ = generateOralDrillQuestion(nextLevel);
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
    const steps = buildMentalAdditionSteps(drillQuestion.a, drillQuestion.b);
    setDrillFeedback({
      ok: correct,
      userAnswer: parsed,
      steps,
    });
  };

  const currentPrincipleObj =
    MENTAL_ADDITION_LESSON.principles.find((p) => p.id === activePrinciple) ||
    MENTAL_ADDITION_LESSON.principles[0];

  return (
    <div className="space-y-6">
      {/* Header & Sumber Materi */}
      <section className="qz-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--color-mist-border)]">
          <div className="flex items-start gap-3.5">
            <span className="w-11 h-11 rounded-[8px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)] font-math font-bold text-2xl flex items-center justify-center shrink-0">
              +
            </span>
            <div className="space-y-1">
              <h2 className="text-lg sm:text-xl font-semibold text-[var(--color-ink-charcoal)]">
                {MENTAL_ADDITION_LESSON.title}
              </h2>
              <p className="text-sm text-[var(--color-deep-indigo)] leading-relaxed">
                {MENTAL_ADDITION_LESSON.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onPracticeOp('add', 100)}
            className="qz-btn-pill min-h-[42px] px-5 text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <span>Latihan Penjumlahan</span>
            <IconNext className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-[var(--color-slate-veil)]">
          <span>Catatan Materi Belajar Interaktif</span>
          <a
            href={MENTAL_ADDITION_LESSON.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-iris-bolt)] hover:underline"
          >
            <span>Sumber Video: Gudang Belajar (Part 3)</span>
            <IconExternal className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>
      </section>

      {/* 1. Prinsip Dasar (Interaktif) */}
      <section className="qz-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
            1. Prinsip Dasar
          </h3>
          <span className="text-xs text-[var(--color-slate-veil)]">
            Pilih salah satu prinsip untuk mencoba langsung
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="tablist" aria-label="Tiga prinsip dasar penjumlahan mental">
          {MENTAL_ADDITION_LESSON.principles.map((p) => {
            const active = activePrinciple === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActivePrinciple(p.id)}
                className={`p-3.5 rounded-[8px] border text-left transition-colors min-h-[56px] flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-[var(--color-lilac-wash)] border-[var(--color-iris-bolt)] text-[var(--color-ink-charcoal)]'
                    : 'bg-[var(--color-paper-white)] border-[var(--color-mist-border)] text-[var(--color-deep-indigo)] hover:bg-[var(--color-chalk-canvas)]'
                }`}
              >
                <span className="text-sm font-semibold">{p.title}</span>
                <span
                  className={`font-math text-xs font-bold px-2 py-0.5 rounded-[200px] ${
                    active
                      ? 'bg-[var(--color-iris-bolt)] text-white'
                      : 'bg-[var(--color-chalk-canvas)] text-[var(--color-slate-veil)]'
                  }`}
                >
                  {p.number}
                </span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentPrincipleObj.id}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] p-4 sm:p-5 space-y-4"
          >
            <div className="space-y-1.5">
              <h4 className="text-base font-semibold text-[var(--color-ink-charcoal)]">
                {currentPrincipleObj.title}
              </h4>
              <p className="text-sm text-[var(--color-deep-indigo)] leading-relaxed">
                {currentPrincipleObj.description}
              </p>
            </div>

            {/* Interactive Demo 1: Kelipatan 10 (Analogi Menghitung Uang) */}
            {activePrinciple === 'kelipatan-10' && (
              <div className="rounded-[8px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h5 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                    Simulasi Menghitung Pecahan Uang (Kelipatan 10)
                  </h5>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setMoneyStack([20, 60])}
                      className="qz-btn-utility min-h-[36px] px-2.5 text-xs font-math"
                    >
                       Contoh 20 + 60
                    </button>
                    <button
                      type="button"
                      onClick={() => setMoneyStack([100, 20, 60])}
                      className="qz-btn-utility min-h-[36px] px-2.5 text-xs font-math"
                    >
                      Contoh 100 + 20 + 60
                    </button>
                    <button
                      type="button"
                      onClick={() => setMoneyStack([])}
                      className="qz-btn-utility min-h-[36px] px-2.5 text-xs"
                    >
                      Kosongkan
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2" role="group" aria-label="Tambah lembar kelipatan sepuluh">
                  {MONEY_NOTES.map((note) => (
                    <button
                      key={note}
                      type="button"
                      onClick={() => setMoneyStack((prev) => (prev.length < 8 ? [...prev, note] : prev))}
                      className="qz-btn-pill-outline min-h-[40px] px-3.5 text-xs sm:text-sm font-math"
                    >
                      + {note}
                    </button>
                  ))}
                </div>

                <div
                  className="rounded-[8px] bg-[var(--color-lilac-wash)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  aria-live="polite"
                >
                  <p className="font-math text-sm font-semibold text-[var(--color-deep-indigo)]">
                    {moneyStack.length > 0 ? moneyStack.join(' + ') : 'Ketuk tombol angka bulat di atas'}
                  </p>
                  <div className="flex items-center gap-1.5 font-math text-xl font-bold text-[var(--color-iris-bolt)]">
                    <span>=</span>
                    <AnimatedNumber value={moneyTotal} />
                  </div>
                </div>
              </div>
            )}

            {/* Interactive Demo 2: Dekomposisi Nilai Tempat */}
            {activePrinciple === 'dekomposisi' && (
              <div className="rounded-[8px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] p-4 space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div className="space-y-1 flex-1 max-w-xs">
                    <label
                      htmlFor="split-number-input"
                      className="block text-sm font-semibold text-[var(--color-ink-charcoal)]"
                    >
                      Ketik bilangan untuk dipecah (1 sampai 9999)
                    </label>
                    <input
                      id="split-number-input"
                      type="number"
                      min="1"
                      max="9999"
                      inputMode="numeric"
                      value={splitInput}
                      onChange={(e) => setSplitInput(e.target.value.slice(0, 4))}
                      className="qz-input w-full min-h-[42px] px-3.5 py-2 font-math text-base font-bold"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[86, 335, 566, 989].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setSplitInput(String(preset))}
                        className={`min-h-[38px] px-3 text-xs font-math ${
                          Number(splitInput) === preset ? 'qz-btn-pill' : 'qz-btn-utility'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-math" aria-live="polite">
                  {[
                    { label: 'Ribuan', val: splitPreview.thousands },
                    { label: 'Ratusan', val: splitPreview.hundreds },
                    { label: 'Puluhan', val: splitPreview.tens },
                    { label: 'Satuan', val: splitPreview.ones },
                  ].map((box) => (
                    <div
                      key={box.label}
                      className={`p-3 rounded-[8px] border text-center ${
                        box.val > 0
                          ? 'bg-[var(--color-lilac-wash)] border-[var(--color-iris-bolt)]'
                          : 'bg-[var(--color-chalk-canvas)] border-[var(--color-mist-border)]'
                      }`}
                    >
                      <p className="font-sans text-xs font-semibold text-[var(--color-slate-veil)]">
                        {box.label}
                      </p>
                      <p className="text-xl font-bold text-[var(--color-ink-charcoal)] mt-0.5">
                        {box.val}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Interactive Demo 3: Arah Pengerjaan Kiri ke Kanan vs Bersusun */}
            {activePrinciple === 'kiri-ke-kanan' && (
              <div className="rounded-[8px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h5 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                    Bandingkan pada soal 566 + 185
                  </h5>
                  <SegmentedControl
                    ariaLabel="Perbandingan arah hitung"
                    layoutId="addition-direction-compare"
                    value={directionMode}
                    onChange={setDirectionMode}
                    options={[
                      { id: 'mental', label: 'Mental (Kiri ke Kanan)' },
                      { id: 'bersusun', label: 'Bersusun (Kanan ke Kiri)' },
                    ]}
                  />
                </div>

                {directionMode === 'mental' ? (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-math text-sm">
                      <div className="p-3 rounded-[8px] bg-[var(--color-lilac-wash)] border border-[var(--color-iris-bolt)]">
                        <p className="font-sans text-xs font-semibold text-[var(--color-slate-veil)]">
                          1. Mulai Ratusan (Kiri)
                        </p>
                        <p className="font-bold text-[var(--color-ink-charcoal)] mt-1">
                          500 + 100 = 600
                        </p>
                      </div>
                      <div className="p-3 rounded-[8px] bg-[var(--color-lilac-wash)] border border-[var(--color-iris-bolt)]">
                        <p className="font-sans text-xs font-semibold text-[var(--color-slate-veil)]">
                          2. Tambah Puluhan
                        </p>
                        <p className="font-bold text-[var(--color-ink-charcoal)] mt-1">
                          600 + 140 = 740
                        </p>
                      </div>
                      <div className="p-3 rounded-[8px] bg-[var(--color-lilac-wash)] border border-[var(--color-iris-bolt)]">
                        <p className="font-sans text-xs font-semibold text-[var(--color-slate-veil)]">
                          3. Tambah Satuan (Kanan)
                        </p>
                        <p className="font-bold text-[var(--color-iris-bolt)] mt-1">
                          740 + 11 = 751
                        </p>
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
                      Kamu cukup memegang satu angka berjalan di kepala (600 lalu 740 lalu 751), searah cara kita membaca angka.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-math text-sm">
                      <div className="p-3 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
                        <p className="font-sans text-xs font-semibold text-[var(--color-slate-veil)]">
                          1. Satuan dulu (Kanan)
                        </p>
                        <p className="font-semibold text-[var(--color-deep-indigo)] mt-1">
                          6 + 5 = 11 (tulis 1, simpan 1)
                        </p>
                      </div>
                      <div className="p-3 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
                        <p className="font-sans text-xs font-semibold text-[var(--color-slate-veil)]">
                          2. Puluhan + Simpanan
                        </p>
                        <p className="font-semibold text-[var(--color-deep-indigo)] mt-1">
                          6 + 8 + 1 = 15 (tulis 5, simpan 1)
                        </p>
                      </div>
                      <div className="p-3 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
                        <p className="font-sans text-xs font-semibold text-[var(--color-slate-veil)]">
                          3. Balik urutan digit
                        </p>
                        <p className="font-semibold text-[var(--color-deep-indigo)] mt-1">
                          5 + 1 + 1 = 7 (baca balik: 751)
                        </p>
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
                      Cocok di kertas, tetapi berat di luar kepala karena harus mengingat digit terbalik dari belakang dan angka simpanan.
                    </p>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </section>

      {/* Simulator Interaktif Alur Pikir Kiri ke Kanan */}
      <section ref={simulatorRef} className="qz-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[var(--color-mist-border)]">
          <div>
            <h3 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
              Simulator Dekomposisi Mental
            </h3>
            <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
              Klik pola di bawah atau masukkan soal sendiri untuk melihat tahapan hitung kiri ke kanan.
            </p>
          </div>
          <span className="px-3 py-1 rounded-[200px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)] text-xs font-semibold self-start sm:self-center">
            {simData.category}
          </span>
        </div>

        {/* Form Coba Angka Sendiri */}
        <form onSubmit={handleCustomSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-4 space-y-1">
            <label
              htmlFor="sim-input-a"
              className="block text-xs font-semibold text-[var(--color-slate-veil)]"
            >
              Bilangan pertama
            </label>
            <input
              id="sim-input-a"
              type="number"
              min="1"
              max="9999"
              inputMode="numeric"
              value={customA}
              onChange={(e) => setCustomA(e.target.value)}
              className="qz-input w-full min-h-[42px] px-3.5 py-2 font-math text-base font-bold"
            />
          </div>

          <div className="sm:col-span-4 space-y-1">
            <label
              htmlFor="sim-input-b"
              className="block text-xs font-semibold text-[var(--color-slate-veil)]"
            >
              Bilangan kedua
            </label>
            <input
              id="sim-input-b"
              type="number"
              min="1"
              max="9999"
              inputMode="numeric"
              value={customB}
              onChange={(e) => setCustomB(e.target.value)}
              className="qz-input w-full min-h-[42px] px-3.5 py-2 font-math text-base font-bold"
            />
          </div>

          <div className="sm:col-span-4">
            <button
              type="submit"
              className="qz-btn-pill w-full min-h-[42px] px-4 text-xs sm:text-sm"
            >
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

        {/* Stage Simulasi Langkah demi Langkah */}
        <div
          ref={simStageRef}
          className="rounded-[12px] bg-[var(--color-lilac-wash)] p-4 sm:p-5 space-y-4"
          aria-live="polite"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="font-math text-2xl sm:text-3xl font-bold text-[var(--color-ink-charcoal)]">
              <span>{simData.a} + {simData.b}</span>
              {simStep >= 3 && (
                <span className="text-[var(--color-iris-bolt)]"> = {simData.result}</span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tahapan berpikir">
              {[
                { step: 1, label: '1. Pecah' },
                { step: 2, label: '2. Kiri ke Kanan' },
                { step: 3, label: '3. Hasil Akhir' },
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
            {/* Step 1: Pecah Nilai Tempat */}
            <div className="rounded-[8px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                  Langkah 1: Kelompokkan Nilai Tempat dari Terbesar
                </h4>
                <span className="text-xs font-semibold text-[var(--color-iris-bolt)]">Kiri dulu</span>
              </div>
              <p className="font-math text-base sm:text-lg font-bold text-[var(--color-deep-indigo)]">
                {simData.groupExpr}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {simData.places.map((p) => (
                  <span
                    key={p.key}
                    className="px-2.5 py-1 rounded-[4px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] text-xs font-math text-[var(--color-slate-veil)]"
                  >
                    {p.label}: {p.va > 0 && p.vb > 0 ? `${p.va} + ${p.vb}` : p.va || p.vb}
                  </span>
                ))}
              </div>
            </div>

            {/* Step 2: Jumlahkan Kiri ke Kanan (Akumulasi di Kepala) */}
            {simStep >= 2 && (
              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                className="rounded-[8px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] p-4 space-y-2.5"
              >
                <h4 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                  Langkah 2: Jumlahkan Berurutan di Kepala
                </h4>
                <p className="font-math text-base sm:text-lg font-bold text-[var(--color-deep-indigo)]">
                  = {simData.rawSumText}
                  {simData.carriedText ? ` = ${simData.carriedText}` : ''}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {simData.runningChain.map((stepItem, idx) => (
                    <div
                      key={stepItem.label}
                      className="px-3 py-1.5 rounded-[4px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] text-xs font-math"
                    >
                      <span className="text-[var(--color-slate-veil)]">
                        {idx === 0
                          ? `Mulai ${stepItem.label.toLowerCase()}: `
                          : `+ ${stepItem.added} (${stepItem.label.toLowerCase()}) = `}
                      </span>
                      <strong className="text-[var(--color-ink-charcoal)] font-bold">
                        {stepItem.next}
                      </strong>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Step 3: Hasil Akhir & Rumus Lengkap */}
            {simStep >= 3 && (
              <motion.div
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                className="rounded-[8px] bg-[var(--color-paper-white)] border-2 border-[var(--color-iris-bolt)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <h4 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                    Langkah 3: Ringkasan Proses Berpikir
                  </h4>
                  <p className="font-math text-sm sm:text-base font-semibold text-[var(--color-deep-indigo)]">
                    {simData.canonicalProcess
                      ? `${simData.canonicalProcess} = ${simData.result}`
                      : `${simData.groupExpr} = ${simData.rawSumText} = ${simData.result}`}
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

      {/* 2. Pola Penerapan dan Contoh Soal (8 Kategori Lengkap) */}
      <section className="qz-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--color-mist-border)]">
          <div>
            <h3 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
              2. Pola Penerapan dan Contoh Soal
            </h3>
            <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
              Uji ingatanmu lewat kartu flashcard atau pelajari seluruh 8 kategori pada tabel.
            </p>
          </div>

          <SegmentedControl
            ariaLabel="Tampilan pola penerapan"
            layoutId="addition-pattern-view"
            value={patternView}
            onChange={(val) => {
              setPatternView(val);
              setIsFlipped(false);
            }}
            options={[
              { id: 'flashcard', label: 'Kartu Flashcard' },
              { id: 'table', label: 'Tabel 8 Pola' },
            ]}
          />
        </div>

        {/* Filter Pola */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter kategori menyimpan">
            {[
              { id: 'all', label: 'Semua (8)' },
              { id: 'tanpa-menyimpan', label: 'Tanpa Menyimpan (3)' },
              { id: 'menyimpan', label: 'Menyimpan / Kompleks (5)' },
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
                aria-label={
                  isFlipped
                    ? `Proses berpikir ${currentPattern.problem}: ${currentPattern.process}, hasil ${currentPattern.result}. Ketuk untuk kembali ke soal.`
                    : `Kategori ${currentPattern.category}, soal ${currentPattern.problem}. Hitung di kepala lalu ketuk untuk membalik kartu.`
                }
                className="w-full h-full text-left block rounded-[16px] focus-visible:outline-offset-4"
              >
                <div ref={flipperRef} className="card-flipper">
                  {/* Depan Kartu: Kategori & Contoh Soal */}
                  <div className="card-face bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] rounded-[16px] shadow-[var(--shadow-md)] flex flex-col items-center justify-between p-6 sm:p-8">
                    <div className="w-full flex items-center justify-between gap-2 text-xs text-[var(--color-slate-veil)]">
                      <span className="font-semibold text-[var(--color-ink-charcoal)]">
                        {currentPattern.category}
                      </span>
                      <span className="tabular-nums shrink-0">
                        Pola {safeCardIndex + 1}/{filteredPatterns.length}
                      </span>
                    </div>

                    <div className="text-center space-y-2">
                      <p className="font-math text-4xl sm:text-6xl font-bold text-[var(--color-ink-charcoal)]">
                        {currentPattern.problem} = ?
                      </p>
                      <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
                        Hitung dari kiri ke kanan di kepala sebelum membalik kartu
                      </p>
                    </div>

                    <span className="text-xs font-semibold text-[var(--color-iris-bolt)]">
                      Ketuk kartu untuk lihat dekomposisi &amp; hasil
                    </span>
                  </div>

                  {/* Belakang Kartu: Proses Berpikir & Hasil */}
                  <div className="card-face card-face-back bg-[var(--color-paper-white)] border-2 border-[var(--color-iris-bolt)] rounded-[16px] shadow-[var(--shadow-md)] flex flex-col items-center justify-between p-6 sm:p-8">
                    <div className="w-full flex items-center justify-between gap-2 text-xs font-semibold text-[var(--color-iris-bolt)]">
                      <span>Proses Berpikir (Dekomposisi)</span>
                      <span className="font-math">{currentPattern.problem}</span>
                    </div>

                    <div className="text-center space-y-3 max-w-lg">
                      <p className="font-math text-base sm:text-xl font-semibold text-[var(--color-deep-indigo)] leading-relaxed">
                        {currentPattern.process}
                      </p>
                      <p className="font-math text-4xl sm:text-5xl font-bold text-[var(--color-iris-bolt)]">
                        = {currentPattern.result}
                      </p>
                    </div>

                    <span className="text-xs text-[var(--color-slate-veil)]">
                      Ketuk kartu lagi untuk kembali ke soal
                    </span>
                  </div>
                </div>
              </button>
            </div>

            {/* Kontrol Navigasi Kartu & Aksi Cepat */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-5">
                <button
                  type="button"
                  onClick={goPrevCard}
                  aria-label="Pola sebelumnya"
                  className="qz-circle-arrow"
                >
                  <IconBack className="w-5 h-5" />
                </button>
                <span className="tabular-nums text-sm font-semibold text-[var(--color-slate-veil)] min-w-[64px] text-center">
                  {safeCardIndex + 1} / {filteredPatterns.length}
                </span>
                <button
                  type="button"
                  onClick={goNextCard}
                  aria-label="Pola selanjutnya"
                  className="qz-circle-arrow"
                >
                  <IconNext className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => loadIntoSimulator(currentPattern.a, currentPattern.b, true)}
                  className="qz-btn-utility min-h-[40px] px-3.5 text-xs sm:text-sm"
                >
                  Bedah di Simulator
                </button>
                <button
                  type="button"
                  onClick={() => onPracticeOp('add', currentPattern.rangeHint)}
                  className="qz-btn-pill-outline min-h-[40px] px-4 text-xs sm:text-sm"
                >
                  Latih Rentang Ini
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-6 px-6">
            <table className="w-full text-left border-collapse text-sm min-w-[640px]">
              <thead>
                <tr className="bg-[var(--color-chalk-canvas)] border-y border-[var(--color-mist-border)] text-xs font-semibold text-[var(--color-slate-veil)]">
                  <th scope="col" className="py-3 px-4">Kategori</th>
                  <th scope="col" className="py-3 px-4">Contoh Soal</th>
                  <th scope="col" className="py-3 px-4">Proses Berpikir (Dekomposisi)</th>
                  <th scope="col" className="py-3 px-4 text-right">Hasil</th>
                  <th scope="col" className="py-3 px-4 text-right">Simulasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-mist-border)]">
                {filteredPatterns.map((row) => (
                  <tr key={row.id} className="hover:bg-[var(--color-chalk-canvas)] transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-[var(--color-ink-charcoal)]">
                      {row.category}
                    </td>
                    <td className="py-3.5 px-4 font-math font-bold text-[var(--color-ink-charcoal)] whitespace-nowrap">
                      {row.problem}
                    </td>
                    <td className="py-3.5 px-4 font-math text-[var(--color-deep-indigo)]">
                      {row.process}
                    </td>
                    <td className="py-3.5 px-4 font-math font-bold text-base text-[var(--color-iris-bolt)] text-right whitespace-nowrap">
                      {row.result}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => loadIntoSimulator(row.a, row.b, true)}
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

      {/* 3. Catatan Pedagogis & Mode Drill Lisan Tanpa Teks */}
      <section className="qz-card p-6 space-y-5">
        <div className="space-y-1">
          <h3 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
            3. Catatan Pedagogis untuk Latihan
          </h3>
          <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
            Kunci agar teknik dekomposisi berpindah dari tulisan menjadi refleks otomatis di kepala.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {MENTAL_ADDITION_LESSON.pedagogicalNotes.map((note) => (
            <div
              key={note.id}
              className="rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] p-4 space-y-2"
            >
              <h4 className="text-base font-semibold text-[var(--color-ink-charcoal)]">
                {note.title}
              </h4>
              <p className="text-sm text-[var(--color-deep-indigo)] leading-relaxed">
                {note.body}
              </p>
            </div>
          ))}
        </div>

        {/* Fitur Interaktif: Mode Drill Lisan (Tanpa Teks Tertulis) */}
        <div className="rounded-[12px] bg-[var(--color-lilac-wash)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-base font-semibold text-[var(--color-ink-charcoal)]">
                Praktik Langsung: Mode Drill Lisan (Tanpa Teks)
              </h4>
              <p className="text-xs sm:text-sm text-[var(--color-deep-indigo)]">
                Dengarkan soal secara lisan (atau gunakan bersama teman) tanpa melihat angka tertulis agar tidak kembali menghitung bersusun.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Pilih tingkat soal lisan">
            {DRILL_LEVELS.map((lvl) => {
              const active = drillLevel === lvl.id;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => {
                    setDrillLevel(lvl.id);
                    startNewOralDrill(lvl.id);
                  }}
                  aria-pressed={active}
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
                aria-pressed={!drillHidden}
                className="qz-btn-utility min-h-[38px] px-3 text-xs"
              >
                {drillHidden ? 'Mode Berpasangan: Intip Soal' : 'Sembunyikan Teks Soal'}
              </button>
            </div>

            <div className="py-5 px-4 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] text-center">
              {!drillHidden || drillFlashVisible || drillFeedback ? (
                <p className="font-math text-3xl sm:text-4xl font-bold text-[var(--color-ink-charcoal)]">
                  {drillQuestion.a} + {drillQuestion.b} = ?
                </p>
              ) : (
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                    Teks soal disembunyikan
                  </p>
                  <p className="text-xs text-[var(--color-slate-veil)]">
                    {speechStatus || 'Klik "Putar Suara Soal" untuk mendengar angka dan hitung langsung di kepala.'}
                  </p>
                </div>
              )}
            </div>

            <form onSubmit={handleDrillSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <div className="flex-1">
                <label htmlFor="oral-drill-input" className="sr-only">
                  Jawaban drill lisan
                </label>
                <input
                  ref={drillInputRef}
                  id="oral-drill-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  enterKeyHint="send"
                  value={drillAnswer}
                  onChange={(e) => setDrillAnswer(e.target.value)}
                  placeholder="Ketik hasil hitungan luar kepalamu..."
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
                      ? `Tepat! ${drillQuestion.a} + ${drillQuestion.b} = ${drillQuestion.answer}.`
                      : `Belum tepat (jawabanmu ${drillFeedback.userAnswer}). Hasil dari ${drillQuestion.a} + ${drillQuestion.b} adalah ${drillQuestion.answer}.`}
                  </span>
                </div>
                <p className="font-math text-xs sm:text-sm text-[var(--color-ink-charcoal)]">
                  Alur kiri ke kanan: {drillFeedback.steps.groupExpr} = {drillFeedback.steps.rawSumText} ={' '}
                  <strong>{drillQuestion.answer}</strong>
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
