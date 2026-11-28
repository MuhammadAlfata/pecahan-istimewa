import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion } from 'motion/react';
import { SPEED_MATH_MATERI, formatTime, generateSpeedMathQuestion } from '../data/mathData';
import { saveSession } from '../lib/api';
import { AnimatedNumber, SegmentedControl, useSmoothScroll } from '../lib/motion';
import AdditionLesson from './AdditionLesson';
import SubtractionLesson from './SubtractionLesson';
import MultiplicationLesson from './MultiplicationLesson';
import { IconAlert, IconBack, IconCheck, IconClock, IconNext, IconSliders } from './Icons';
import Modal from './Modal';

const OP_LIST = [
  { id: 'add', label: '+', fullLabel: '+ Tambah' },
  { id: 'sub', label: '−', fullLabel: '− Kurang' },
  { id: 'mul', label: '×', fullLabel: '× Perkalian' },
  { id: 'div', label: '÷', fullLabel: '÷ Pembagian' },
];

function SpeedMathStudy({ onPracticeOp }) {
  const [studyOp, setStudyOp] = useState('add');
  const [mulTable, setMulTable] = useState(6);
  const current = SPEED_MATH_MATERI[studyOp];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pilih operasi hitung">
        {OP_LIST.map((op) => {
          const active = studyOp === op.id;
          return (
            <button
              key={op.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStudyOp(op.id)}
              className={`min-h-[42px] px-4 text-sm ${active ? 'qz-btn-pill' : 'qz-btn-utility'}`}
            >
              {op.fullLabel}
            </button>
          );
        })}
      </div>

      {studyOp === 'add' ? (
        <AdditionLesson onPracticeOp={onPracticeOp} />
      ) : studyOp === 'sub' ? (
        <SubtractionLesson onPracticeOp={onPracticeOp} />
      ) : studyOp === 'mul' ? (
        <MultiplicationLesson onPracticeOp={onPracticeOp} />
      ) : (
        <article className="qz-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--color-mist-border)]">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-[8px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)] font-math font-bold text-2xl flex items-center justify-center shrink-0">
                {current.symbol}
              </span>
              <div>
                <h2 className="text-lg sm:text-xl font-semibold text-[var(--color-ink-charcoal)]">
                  {current.title}
                </h2>
                <p className="text-xs sm:text-sm text-[var(--color-slate-veil)]">{current.summary}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onPracticeOp(studyOp)}
              className="qz-btn-pill min-h-[42px] px-5 text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <span>Latihan {current.title.split(' ')[0]}</span>
              <IconNext className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            {current.tips.map((tip) => (
              <div
                key={tip.heading}
                className="rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] p-4 space-y-2.5"
              >
                <h3 className="text-base font-semibold text-[var(--color-ink-charcoal)]">
                  {tip.heading}
                </h3>
                <p className="text-sm text-[var(--color-deep-indigo)] leading-relaxed">{tip.body}</p>
                <ul className="space-y-1.5 pt-1">
                  {tip.examples.map((ex) => (
                    <li
                      key={ex}
                      className="px-3.5 py-2 rounded-[4px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] font-math text-sm font-semibold text-[var(--color-iris-bolt)]"
                    >
                      {ex}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {studyOp === 'mul' && (
            <div className="rounded-[12px] bg-[var(--color-lilac-wash)] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                  Tabel Hafalan Perkalian
                </h3>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pilih angka perkalian">
                  {[2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setMulTable(n)}
                      aria-pressed={mulTable === n}
                      className={`min-w-[36px] min-h-[36px] px-2.5 text-xs font-math ${
                        mulTable === n ? 'qz-btn-pill' : 'qz-btn-utility'
                      }`}
                    >
                      ×{n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) => (
                  <div
                    key={k}
                    className="bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] rounded-[8px] px-3 py-2 text-center font-math text-sm"
                  >
                    <span className="text-[var(--color-slate-veil)]">
                      {mulTable} × {k} ={' '}
                    </span>
                    <strong className="font-bold text-[var(--color-ink-charcoal)]">
                      {mulTable * k}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>
      )}
    </div>
  );
}

export default function SpeedMath({ user, onBack }) {
  const { prefersReducedMotion } = useSmoothScroll();
  const [subMode, setSubMode] = useState('belajar'); // 'belajar' | 'latihan' | 'ujian'
  const [ops, setOps] = useState(['add', 'sub', 'mul', 'div']);
  const [range, setRange] = useState(20);
  const [allowNegative, setAllowNegative] = useState(false);
  const [examTimeMin, setExamTimeMin] = useState(1);
  const [targetScoreInput, setTargetScoreInput] = useState('');
  const [targetScore, setTargetScore] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [timerKey, setTimerKey] = useState(0);
  const [displayTime, setDisplayTime] = useState('00:00');
  const [score, setScore] = useState(0);
  const [answer, setAnswer] = useState('');
  const [reviewState, setReviewState] = useState(null);
  const [validationMsg, setValidationMsg] = useState('');
  const [summaryModal, setSummaryModal] = useState(null);
  const [question, setQuestion] = useState(() => ({
    id: 'init',
    ...generateSpeedMathQuestion(['add', 'sub', 'mul', 'div'], 20, false),
  }));

  const isExam = subMode === 'ujian';
  const durationMs = isExam ? examTimeMin * 60000 : null;

  const detailsRef = useRef([]);
  const questionStartRef = useRef(Date.now());
  const scoreRef = useRef(0);
  const delayRef = useRef(null);
  const inputRef = useRef(null);
  const cardRef = useRef(null);

  scoreRef.current = score;

  const loadNext = useCallback(
    (nextOps = ops, nextRange = range, nextNeg = allowNegative) => {
      if (delayRef.current) {
        clearTimeout(delayRef.current);
        delayRef.current = null;
      }
      setQuestion({
        id: `${Date.now()}-${Math.random()}`,
        ...generateSpeedMathQuestion(nextOps, nextRange, nextNeg),
      });
      setAnswer('');
      setReviewState(null);
      setValidationMsg('');
      questionStartRef.current = Date.now();
      setTimeout(() => inputRef.current?.focus(), 20);
    },
    [ops, range, allowNegative]
  );

  useEffect(() => {
    return () => {
      if (delayRef.current) clearTimeout(delayRef.current);
    };
  }, []);

  useEffect(() => {
    if (subMode === 'belajar') return undefined;

    const start = Date.now();
    const end = durationMs ? start + durationMs : null;
    setDisplayTime(end ? formatTime(durationMs) : '00:00');

    const interval = setInterval(() => {
      if (end) {
        const remaining = Math.max(0, end - Date.now());
        setDisplayTime(formatTime(remaining));
        if (remaining === 0) {
          clearInterval(interval);
          const finalScore = scoreRef.current;
          const totalTime = durationMs || Date.now() - start;
          const totalAnswered = detailsRef.current.length;
          const totalCorrect = detailsRef.current.filter((d) => d.isCorrect).length;

          if (isExam && user?._id) {
            saveSession({
              userId: user._id,
              quizType: 'Hitung Cepat',
              totalScore: finalScore,
              totalTime,
              questionsDetail: detailsRef.current,
            }).catch(() => {});
          }

          setSummaryModal({
            score: finalScore,
            totalAnswered,
            totalCorrect,
            targetScore,
            details: [...detailsRef.current],
          });
        }
      } else {
        setDisplayTime(formatTime(Date.now() - start));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [subMode, durationMs, timerKey, targetScore, user, isExam]);

  const handleModeChange = (nextMode) => {
    setSubMode(nextMode);
    setSettingsOpen(false);
    setScore(0);
    detailsRef.current = [];
    setTimerKey((k) => k + 1);
    if (nextMode !== 'belajar') {
      loadNext();
    }
  };

  const pulseCard = (ok) => {
    if (prefersReducedMotion || !cardRef.current) return;
    if (ok) {
      gsap.fromTo(
        cardRef.current,
        { y: 0 },
        { y: -4, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out', clearProps: 'transform' }
      );
    } else {
      gsap.fromTo(
        cardRef.current,
        { x: 0 },
        {
          keyframes: [{ x: -7 }, { x: 7 }, { x: -4 }, { x: 4 }, { x: 0 }],
          duration: 0.34,
          ease: 'power2.out',
          clearProps: 'transform',
        }
      );
    }
  };

  const toggleOp = (opId) => {
    setOps((prev) => {
      if (prev.includes(opId)) {
        return prev.length > 1 ? prev.filter((item) => item !== opId) : prev;
      }
      return [...prev, opId];
    });
  };

  const applySettings = () => {
    const parsedTarget = targetScoreInput ? parseInt(targetScoreInput, 10) : 0;
    setTargetScore(Number.isNaN(parsedTarget) ? 0 : Math.max(0, parsedTarget));
    setScore(0);
    detailsRef.current = [];
    setTimerKey((k) => k + 1);
    setSettingsOpen(false);
    loadNext(ops, range, allowNegative);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (reviewState) {
      loadNext();
      return;
    }

    const parsed = parseInt(answer.trim(), 10);
    if (Number.isNaN(parsed)) {
      setValidationMsg('Masukkan angka terlebih dahulu.');
      return;
    }

    setValidationMsg('');
    const correct = parsed === question.answer;
    const timeTakenMs = Date.now() - questionStartRef.current;

    // Diagnostik tipe error
    let errorType = null;
    if (!correct) {
      if (Math.abs(parsed - question.answer) <= 2) {
        errorType = 'near_miss'; // Terpeleset 1 atau 2 angka
      } else if (timeTakenMs < 1200) {
        errorType = 'rushed'; // Menebak tergesa-gesa
      } else {
        errorType = 'conceptual'; // Kesalahan prosedur/dekomposisi
      }
    }

    detailsRef.current.push({
      question: question.text,
      userAnswer: String(parsed),
      correctAnswer: String(question.answer),
      isCorrect: correct,
      timeTakenMs,
      op: question.op || 'add',
      numA: question.numA,
      numB: question.numB,
      placeValueLevel: question.placeValueLevel || 'puluhan',
      hasCarryOrBorrow: Boolean(question.hasCarryOrBorrow),
      errorType,
      sessionIndex: detailsRef.current.length,
    });

    pulseCard(correct);

    if (correct) {
      setScore((s) => s + 10);
      setReviewState({ ok: true, message: 'Benar (+10).' });
      delayRef.current = setTimeout(() => loadNext(), 700);
    } else {
      setScore((s) => Math.max(0, s - 5));
      setReviewState({
        ok: false,
        message: `Salah (-5). Kunci jawaban: ${question.answer}`,
      });
      // Flash kunci jawaban sebentar (1.4 detik) lalu otomatis lanjut ke soal berikutnya
      delayRef.current = setTimeout(() => loadNext(), 1400);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Unified Topic Header */}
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
            Hitung Cepat
          </h1>
        </div>

        <SegmentedControl
          ariaLabel="Mode hitung cepat"
          layoutId="speedmath-topic-tabs"
          value={subMode}
          onChange={handleModeChange}
          options={[
            { id: 'belajar', label: 'Belajar' },
            { id: 'ujian', label: 'Ujian' },
          ]}
        />
      </div>

      {subMode === 'belajar' ? (
        <SpeedMathStudy
          onPracticeOp={(selectedOp, suggestedRange) => {
            const nextRange = suggestedRange || range;
            setOps([selectedOp]);
            if (suggestedRange) setRange(suggestedRange);
            setSubMode('ujian');
            setScore(0);
            detailsRef.current = [];
            setTimerKey((k) => k + 1);
            loadNext([selectedOp], nextRange, allowNegative);
          }}
        />
      ) : (
        <div className="space-y-5">
          {/* Practice / Exam Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
              {isExam
                ? user
                  ? `Ujian ${examTimeMin} menit · Skor disimpan ke Rapor`
                  : `Ujian ${examTimeMin} menit · Masuk akun untuk simpan skor`
                : 'Latihan bebas tanpa batas waktu'}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <div className="qz-btn-utility min-h-[40px] px-3.5 inline-flex items-center gap-1.5 tabular-nums text-xs sm:text-sm">
                <IconClock className="w-4 h-4 text-[var(--color-slate-veil)]" />
                <span>{displayTime}</span>
              </div>

              <button
                type="button"
                onClick={() => setSettingsOpen((o) => !o)}
                aria-expanded={settingsOpen}
                className={`min-h-[40px] px-3.5 rounded-[4px] border text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  settingsOpen
                    ? 'border-[var(--color-iris-bolt)] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)]'
                    : 'qz-btn-utility'
                }`}
              >
                <IconSliders className="w-4 h-4" />
                <span>Atur Soal</span>
              </button>

              <div
                className="min-h-[40px] px-3.5 rounded-[200px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)] inline-flex items-center gap-1 text-xs sm:text-sm font-semibold"
                aria-live="polite"
              >
                <span>Skor:</span>
                <AnimatedNumber value={score} className="font-math font-bold" />
              </div>
            </div>
          </div>

          <AnimatePresence>
            {settingsOpen && (
              <motion.div
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="qz-card p-5 space-y-4"
              >
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                    Operasi (minimal 1)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {OP_LIST.map((op) => {
                      const active = ops.includes(op.id);
                      return (
                        <button
                          key={op.id}
                          type="button"
                          onClick={() => toggleOp(op.id)}
                          aria-pressed={active}
                          className={`min-w-[48px] min-h-[40px] px-4 font-math text-base ${
                            active ? 'qz-btn-pill' : 'qz-btn-utility'
                          }`}
                        >
                          {op.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                    Angka maksimal
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[10, 20, 50, 100, 500, 1000].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setRange(val)}
                        aria-pressed={range === val}
                        className={`min-h-[40px] px-4 font-math text-xs sm:text-sm ${
                          range === val ? 'qz-btn-pill' : 'qz-btn-utility'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                    Tipe bilangan
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { val: false, label: 'Positif saja' },
                      { val: true, label: 'Positif & negatif' },
                    ].map((opt) => (
                      <button
                        key={String(opt.val)}
                        type="button"
                        onClick={() => setAllowNegative(opt.val)}
                        aria-pressed={allowNegative === opt.val}
                        className={`min-h-[40px] px-4 text-xs sm:text-sm ${
                          allowNegative === opt.val ? 'qz-btn-pill' : 'qz-btn-utility'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {isExam && (
                  <>
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                        Durasi ujian
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {[1, 3, 5].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setExamTimeMin(m)}
                            aria-pressed={examTimeMin === m}
                            className={`min-h-[40px] px-4 text-xs sm:text-sm ${
                              examTimeMin === m ? 'qz-btn-pill' : 'qz-btn-utility'
                            }`}
                          >
                            {m} menit
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="sm-target-score"
                        className="block text-sm font-semibold text-[var(--color-ink-charcoal)]"
                      >
                        Target skor (opsional)
                      </label>
                      <input
                        id="sm-target-score"
                        type="number"
                        min="0"
                        value={targetScoreInput}
                        onChange={(e) => setTargetScoreInput(e.target.value)}
                        placeholder="Contoh: 150"
                        className="qz-input w-full min-h-[42px] px-3.5 py-2 text-sm"
                      />
                    </div>
                  </>
                )}

                <button
                  type="button"
                  onClick={applySettings}
                  className="qz-btn-pill w-full min-h-[44px] text-sm"
                >
                  Terapkan &amp; Mulai
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <form ref={cardRef} onSubmit={handleSubmit} className="qz-card p-6 sm:p-8 space-y-6">
            <div className="py-8 px-4 text-center rounded-[8px] bg-[var(--color-lilac-wash)]">
              <AnimatePresence mode="wait">
                <motion.p
                  key={question.id}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.14 }}
                  className="font-math text-4xl sm:text-5xl font-bold text-[var(--color-ink-charcoal)]"
                >
                  {question.text}
                </motion.p>
              </AnimatePresence>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="sm-answer-input"
                className="block text-sm font-semibold text-[var(--color-ink-charcoal)]"
              >
                Ketik jawabanmu
              </label>
              <input
                ref={inputRef}
                id="sm-answer-input"
                type="text"
                inputMode={allowNegative ? 'text' : 'numeric'}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Ketik angka hasil..."
                autoComplete="off"
                className="qz-input w-full min-h-[56px] px-4 py-3 text-center font-math text-2xl sm:text-3xl font-bold placeholder:text-base placeholder:font-normal"
              />
            </div>

            {validationMsg && (
              <p
                role="alert"
                className="text-xs font-semibold text-[var(--color-wrong)] flex items-center gap-1.5"
              >
                <IconAlert className="w-4 h-4 shrink-0" />
                <span>{validationMsg}</span>
              </p>
            )}

            <AnimatePresence>
              {reviewState && (
                <motion.div
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  role="status"
                  aria-live="polite"
                  className={`p-4 rounded-[8px] border text-sm font-semibold flex items-start gap-2 ${
                    reviewState.ok
                      ? 'bg-[var(--color-correct-bg)] border-[var(--color-correct)] text-[var(--color-correct)]'
                      : 'bg-[var(--color-wrong-bg)] border-[var(--color-wrong)] text-[var(--color-wrong)]'
                  }`}
                >
                  {reviewState.ok ? (
                    <IconCheck className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <IconAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{reviewState.message}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="submit"
              whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
              className="qz-btn-pill w-full min-h-[48px] px-6 py-3 text-base"
            >
              {reviewState ? 'Soal Berikutnya' : 'Jawab'}
            </motion.button>
          </form>
        </div>
      )}

      <Modal
        isOpen={Boolean(summaryModal)}
        onClose={() => {
          setSummaryModal(null);
          onBack();
        }}
        title="Hasil Ujian Hitung Cepat"
        maxWidth="max-w-xl"
      >
        {summaryModal && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
                <p className="text-xs text-[var(--color-slate-veil)]">Skor akhir</p>
                <p className="font-math text-3xl font-bold text-[var(--color-iris-bolt)] mt-1">
                  {summaryModal.score}
                </p>
              </div>
              <div className="p-4 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
                <p className="text-xs text-[var(--color-slate-veil)]">Jawaban benar</p>
                <p className="font-math text-3xl font-bold text-[var(--color-ink-charcoal)] mt-1">
                  {summaryModal.totalCorrect} / {summaryModal.totalAnswered}
                </p>
              </div>
            </div>

            {summaryModal.targetScore > 0 && (
              <p
                className={`text-sm font-semibold p-3.5 rounded-[8px] border ${
                  summaryModal.score >= summaryModal.targetScore
                    ? 'bg-[var(--color-correct-bg)] border-[var(--color-correct)] text-[var(--color-correct)]'
                    : 'bg-[var(--color-lilac-wash)] border-[var(--color-iris-bolt)] text-[var(--color-ink-charcoal)]'
                }`}
              >
                {summaryModal.score >= summaryModal.targetScore
                  ? `Target skor ${summaryModal.targetScore} tercapai!`
                  : `Belum mencapai target skor ${summaryModal.targetScore}.`}
              </p>
            )}

            {/* Heatmap & Diagnostik Selesai Ujian */}
            {summaryModal.details && summaryModal.details.length > 0 && (
              <div className="rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[var(--color-ink-charcoal)]">
                    Diagnostik Butir Soal Sesi Ini ({summaryModal.details.length} soal)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[var(--color-correct)]">
                      <span className="w-2 h-2 rounded-[2px] bg-[var(--color-correct)]" />
                      Benar ({summaryModal.totalCorrect})
                    </span>
                    <span className="inline-flex items-center gap-1 text-[var(--color-wrong)]">
                      <span className="w-2 h-2 rounded-[2px] bg-[var(--color-wrong)]" />
                      Salah ({summaryModal.totalAnswered - summaryModal.totalCorrect})
                    </span>
                  </div>
                </div>

                {/* Heatmap Grid Butir Soal */}
                <div className="flex flex-wrap gap-1.5 font-math">
                  {summaryModal.details.map((item, idx) => {
                    const sec = item.timeTakenMs ? (item.timeTakenMs / 1000).toFixed(1) : '-';
                    return (
                      <div
                        key={idx}
                        title={`Soal #${idx + 1}: ${item.question} | Jawabanmu: ${item.userAnswer} (Kunci: ${item.correctAnswer}) | Waktu: ${sec}s`}
                        className={`min-w-[32px] h-8 px-1.5 rounded-[4px] border text-xs font-bold flex items-center justify-center cursor-default ${
                          item.isCorrect
                            ? Number(sec) > 4.5
                              ? 'bg-[var(--color-lilac-wash)] border-[var(--color-iris-bolt)] text-[var(--color-iris-bolt)]'
                              : 'bg-[var(--color-correct-bg)] border-[var(--color-correct)] text-[var(--color-correct)]'
                            : 'bg-[var(--color-wrong-bg)] border-[var(--color-wrong)] text-[var(--color-wrong)]'
                        }`}
                      >
                        #{idx + 1}
                      </div>
                    );
                  })}
                </div>

                {/* Catatan Soal yang Salah */}
                {summaryModal.details.some((d) => !d.isCorrect) && (
                  <div className="pt-2 border-t border-[var(--color-mist-border)] space-y-1.5">
                    <span className="block text-xs font-semibold text-[var(--color-wrong)]">
                      Catatan Evaluasi Soal yang Salah:
                    </span>
                    <div className="max-h-36 overflow-y-auto space-y-1 text-xs font-math">
                      {summaryModal.details
                        .filter((d) => !d.isCorrect)
                        .map((err, i) => (
                          <div
                            key={i}
                            className="p-2 rounded-[4px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] flex items-center justify-between gap-2"
                          >
                            <span className="font-bold text-[var(--color-ink-charcoal)]">
                              {err.question}
                            </span>
                            <span className="text-[var(--color-slate-veil)]">
                              Jawabanmu:{' '}
                              <strong className="text-[var(--color-wrong)]">{err.userAnswer}</strong>{' '}
                              · Kunci:{' '}
                              <strong className="text-[var(--color-correct)]">
                                {err.correctAnswer}
                              </strong>
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSummaryModal(null);
                  setScore(0);
                  detailsRef.current = [];
                  setTimerKey((k) => k + 1);
                  loadNext();
                }}
                className="qz-btn-pill flex-1 min-h-[44px] px-5 text-sm"
              >
                Ulangi Ujian
              </button>
              <button
                type="button"
                onClick={() => {
                  setSummaryModal(null);
                  onBack();
                }}
                className="qz-btn-pill-outline flex-1 min-h-[44px] px-5 text-sm"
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
