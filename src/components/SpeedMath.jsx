import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion } from 'motion/react';
import {
  SPEED_MATH_CORRECT_POINTS,
  SPEED_MATH_MATERI,
  SPEED_MATH_WRONG_PENALTY,
  formatTime,
  generateSpeedMathQuestion,
  scoreSpeedMathAnswer,
} from '../data/mathData';
import {
  calculateAdaptiveScore,
  selectNextAdaptiveQuestion,
} from '../lib/adaptive/engine';
import {
  loadLocalMultiplicationProfiles,
  recordLocalAdaptiveAttempt,
  saveLocalMultiplicationProfiles,
} from '../lib/adaptive/storage';
import {
  fetchAdaptiveMultiplication,
  recordAdaptiveMultiplicationAttempt,
  saveSession,
} from '../lib/api';
import { AnimatedNumber, SegmentedControl, useSmoothScroll } from '../lib/motion';
import AdditionLesson from './AdditionLesson';
import SubtractionLesson from './SubtractionLesson';
import MultiplicationLesson from './MultiplicationLesson';
import { IconAlert, IconBack, IconCheck, IconClock, IconNext, IconSliders } from './Icons';
import Modal from './Modal';
import SpeedMathResults from './SpeedMathResults';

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
  const [subMode, setSubMode] = useState('belajar'); // 'belajar' | 'ujian'
  const [ops, setOps] = useState(['add', 'sub', 'mul', 'div']);
  const [minRange, setMinRange] = useState(1);
  const [range, setRange] = useState(12);
  const [allowNegative, setAllowNegative] = useState(false);
  const [examTimeMin, setExamTimeMin] = useState(1);
  const [examTimeInput, setExamTimeInput] = useState(1);
  const [examStyle, setExamStyle] = useState('normal'); // 'normal' | 'reverse' (Tebak Pasangan dari Hasil)
  const [targetScoreInput, setTargetScoreInput] = useState('');
  const [targetScore, setTargetScore] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [timerKey, setTimerKey] = useState(0);
  const [displayTime, setDisplayTime] = useState('00:00');
  const [score, setScore] = useState(0);
  const [answer, setAnswer] = useState('');
  const [answerB, setAnswerB] = useState('');
  const [reviewState, setReviewState] = useState(null);
  const [validationMsg, setValidationMsg] = useState('');
  const [summaryModal, setSummaryModal] = useState(null);
  const [question, setQuestion] = useState(() => ({
    id: 'init',
    ...generateSpeedMathQuestion(['add', 'sub', 'mul', 'div'], 20, false),
  }));

  const isExam = subMode === 'ujian';
  const durationMs = isExam && examTimeMin > 0 ? examTimeMin * 60000 : null;
  const userId = user?._id;

  const detailsRef = useRef([]);
  const questionStartRef = useRef(Date.now());
  const deadlineRef = useRef(null);
  const delayRef = useRef(null);
  const inputRef = useRef(null);
  const inputBRef = useRef(null);
  const cardRef = useRef(null);
  const adaptiveProfilesRef = useRef(loadLocalMultiplicationProfiles(userId));
  const adaptiveQueueRef = useRef([]);
  const sessionIdRef = useRef(`sm-${Date.now()}`);

  useEffect(() => {
    adaptiveProfilesRef.current = loadLocalMultiplicationProfiles(userId);
    if (!userId) return;
    fetchAdaptiveMultiplication(userId)
      .then((res) => {
        if (res.facts && Object.keys(res.facts).length > 0) {
          adaptiveProfilesRef.current = { ...adaptiveProfilesRef.current, ...res.facts };
          saveLocalMultiplicationProfiles(userId, adaptiveProfilesRef.current);
        }
      })
      .catch(() => {});
  }, [userId]);

  const loadNext = useCallback(
    (
      nextOps = ops,
      nextRange = range,
      nextNeg = allowNegative,
      nextStyle = examStyle,
      nextMin = minRange
    ) => {
      if (delayRef.current) {
        clearTimeout(delayRef.current);
        delayRef.current = null;
      }
      const lo = Math.max(1, Math.min(Number(nextMin) || 1, Number(nextRange) || 10));
      const hi = Math.max(lo, Number(nextRange) || 10);
      const pickedOp = nextOps[Math.floor(Math.random() * nextOps.length)];
      let nextQ;
      // Gunakan Adaptive Engine hanya jika perkalian dalam rentang 1..12
      if (pickedOp === 'mul' && !nextNeg && hi <= 12) {
        nextQ = selectNextAdaptiveQuestion(adaptiveProfilesRef.current, adaptiveQueueRef.current, {
          min: nextStyle === 'reverse' ? Math.max(2, lo) : lo,
          max: hi,
        });
        adaptiveQueueRef.current = [
          ...adaptiveQueueRef.current.slice(-5),
          { canonicalId: nextQ.canonicalId, a: nextQ.numA, b: nextQ.numB },
        ];
      } else {
        nextQ = generateSpeedMathQuestion([pickedOp], hi, nextNeg, lo);
      }

      setQuestion({
        id: `${Date.now()}-${Math.random()}`,
        ...nextQ,
      });
      setAnswer('');
      setAnswerB('');
      setReviewState(null);
      setValidationMsg('');
      questionStartRef.current = Date.now();
      setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 20);
    },
    [ops, range, allowNegative, examStyle, minRange]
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
    deadlineRef.current = end;
    setDisplayTime(end ? formatTime(durationMs) : '00:00');

    const interval = setInterval(() => {
      if (end) {
        const remaining = Math.max(0, end - Date.now());
        setDisplayTime(formatTime(remaining));
        if (remaining === 0) {
          clearInterval(interval);
          clearTimeout(delayRef.current);
          delayRef.current = null;
          const details = [...detailsRef.current];
          const finalScore = details.reduce((total, item) => scoreSpeedMathAnswer(total, item.isCorrect), 0);
          const totalTime = durationMs;

          if (userId) {
            saveSession({
              userId,
              quizType: 'Hitung Cepat',
              totalScore: finalScore,
              totalTime,
              questionsDetail: details,
            }).catch(() => {});
          }

          setSummaryModal({ score: finalScore, totalTime, targetScore, details });
        }
      } else {
        setDisplayTime(formatTime(Date.now() - start));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [subMode, durationMs, timerKey, targetScore, userId]);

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
    setExamTimeMin(examTimeInput);
    setTargetScore(Number.isNaN(parsedTarget) ? 0 : Math.max(0, parsedTarget));
    setScore(0);
    detailsRef.current = [];
    setTimerKey((k) => k + 1);
    setSettingsOpen(false);
    loadNext(ops, range, allowNegative);
  };

  const opSymbol =
    question.op === 'sub' ? '−' : question.op === 'mul' ? '×' : question.op === 'div' ? '÷' : '+';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (deadlineRef.current !== null && Date.now() >= deadlineRef.current) return;
    if (reviewState) {
      loadNext();
      return;
    }

    let correct = false;
    let userAnswerText = '';
    let correctAnswerText = String(question.answer);
    let parsed = NaN;

    if (examStyle === 'reverse') {
      const aVal = parseInt(answer.trim(), 10);
      const bVal = parseInt(answerB.trim(), 10);
      if (Number.isNaN(aVal) || Number.isNaN(bVal)) {
        setValidationMsg('Masukkan kedua angka terlebih dahulu.');
        return;
      }
      if (question.op === 'mul' && (aVal <= 1 || bVal <= 1)) {
        setValidationMsg('Gunakan dua angka lebih dari 1 untuk perkalian.');
        return;
      }
      if (question.op === 'add' && (aVal <= 0 || bVal <= 0)) {
        setValidationMsg('Gunakan dua angka positif lebih dari 0.');
        return;
      }
      const computed =
        question.op === 'add'
          ? aVal + bVal
          : question.op === 'sub'
            ? aVal - bVal
            : question.op === 'mul'
              ? aVal * bVal
              : bVal !== 0 && aVal % bVal === 0
                ? aVal / bVal
                : NaN;
      correct = computed === question.answer;
      parsed = computed;
      userAnswerText = `${aVal} ${opSymbol} ${bVal}`;
      correctAnswerText = `${question.numA} ${opSymbol} ${question.numB}`;
    } else {
      parsed = parseInt(answer.trim(), 10);
      if (Number.isNaN(parsed)) {
        setValidationMsg('Masukkan angka terlebih dahulu.');
        return;
      }
      correct = parsed === question.answer;
      userAnswerText = String(parsed);
    }

    setValidationMsg('');
    const timeTakenMs = Date.now() - questionStartRef.current;

    // Diagnostik tipe error
    let errorType = null;
    if (!correct) {
      if (Math.abs(parsed - question.answer) <= 2) {
        errorType = 'near_miss'; // Terpeleset 1 atau 2 angka
      } else if (timeTakenMs < 1200) {
        errorType = 'rushed'; // Respons di bawah 1,2 detik
      } else {
        errorType = 'conceptual';
      }
    }

    detailsRef.current.push({
      question:
        examStyle === 'reverse'
          ? `? ${opSymbol} ? = ${question.answer}`
          : question.text,
      userAnswer: userAnswerText,
      correctAnswer: correctAnswerText,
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

    // Catat ke Adaptive Multiplication Engine jika soal perkalian positif
    if (question.op === 'mul' && question.numA > 0 && question.numB > 0) {
      const attemptPayload = {
        a: question.numA,
        b: question.numB,
        question: question.text,
        submittedAnswer: String(parsed),
        correctAnswer: String(question.answer),
        isCorrect: correct,
        responseTimeMs: timeTakenMs,
        assisted: false,
        sessionId: sessionIdRef.current,
        mode: 'adaptive',
        timestamp: new Date().toISOString(),
      };
      const { profilesMap, updatedFact } = recordLocalAdaptiveAttempt(userId, attemptPayload);
      adaptiveProfilesRef.current = profilesMap;
      if (userId) {
        recordAdaptiveMultiplicationAttempt({
          userId,
          factProfile: updatedFact,
          attempt: attemptPayload,
        }).catch(() => {});
      }
    }

    pulseCard(correct);

    if (correct) {
      const pts =
        question.op === 'mul'
          ? calculateAdaptiveScore(true, timeTakenMs, question.priorMastery ?? 50)
          : SPEED_MATH_CORRECT_POINTS;
      setScore((s) => s + pts);
      setReviewState({ ok: true, message: `Benar (+${pts}).` });
      delayRef.current = setTimeout(() => loadNext(), 700);
    } else {
      setScore((s) => scoreSpeedMathAnswer(s, false));
      setReviewState({
        ok: false,
        message:
          examStyle === 'reverse'
            ? `Salah (-${SPEED_MATH_WRONG_PENALTY}). Contoh benar: ${correctAnswerText} = ${question.answer}`
            : `Salah (-${SPEED_MATH_WRONG_PENALTY}). Kunci jawaban: ${question.answer}`,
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
              {examTimeMin === 0
                ? 'Mode Tanpa Batas Waktu · Rentang ' + minRange + '–' + range
                : user
                  ? `Ujian ${examTimeMin} menit · Rentang ${minRange}–${range} · Skor disimpan ke Rapor`
                  : `Ujian ${examTimeMin} menit · Rentang ${minRange}–${range}`}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              {examTimeMin === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (delayRef.current) clearTimeout(delayRef.current);
                    const details = [...detailsRef.current];
                    const totalCorrect = details.filter((d) => d.isCorrect).length;
                    const totalTime = details.reduce((s, d) => s + (d.timeTakenMs || 0), 0);
                    if (userId && details.length > 0) {
                      saveSession({
                        quizType: 'Hitung Cepat',
                        totalScore: score,
                        totalTime,
                        questionsDetail: details,
                      }).catch(() => {});
                    }
                    setSummaryModal({
                      score,
                      totalAnswered: details.length,
                      totalCorrect,
                      totalTime,
                      targetScore,
                      details,
                    });
                  }}
                  className="qz-btn-pill min-h-[40px] px-4 text-xs"
                >
                  Akhiri Ujian
                </button>
              )}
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

                <div className="space-y-2.5">
                  <p className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                    Rentang angka (Min – Max)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { min: 1, max: 10, label: '1–10' },
                      { min: 1, max: 12, label: '1–12' },
                      { min: 10, max: 20, label: '10–20' },
                      { min: 10, max: 50, label: '10–50' },
                      { min: 10, max: 100, label: '10–100' },
                      { min: 100, max: 500, label: '100–500' },
                    ].map((p) => {
                      const active = minRange === p.min && range === p.max;
                      return (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            setMinRange(p.min);
                            setRange(p.max);
                          }}
                          aria-pressed={active}
                          className={`min-h-[38px] px-3 font-math text-xs sm:text-sm ${
                            active ? 'qz-btn-pill' : 'qz-btn-utility'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 max-w-xs">
                    <div className="space-y-1">
                      <label htmlFor="sm-min-range" className="block text-xs text-[var(--color-slate-veil)]">
                        Angka minimal
                      </label>
                      <input
                        id="sm-min-range"
                        type="number"
                        min="1"
                        max="999"
                        value={minRange}
                        onChange={(e) => setMinRange(Math.max(1, Number(e.target.value) || 1))}
                        className="qz-input w-full min-h-[38px] px-3 font-math text-sm font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="sm-max-range" className="block text-xs text-[var(--color-slate-veil)]">
                        Angka maksimal
                      </label>
                      <input
                        id="sm-max-range"
                        type="number"
                        min="1"
                        max="1000"
                        value={range}
                        onChange={(e) => setRange(Math.max(1, Number(e.target.value) || 10))}
                        className="qz-input w-full min-h-[38px] px-3 font-math text-sm font-bold"
                      />
                    </div>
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
                        {[1, 3, 5, 0].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setExamTimeInput(m)}
                            aria-pressed={examTimeInput === m}
                            className={`min-h-[40px] px-4 text-xs sm:text-sm ${
                              examTimeInput === m ? 'qz-btn-pill' : 'qz-btn-utility'
                            }`}
                          >
                            {m === 0 ? 'Tanpa batas' : `${m} menit`}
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

          {/* Format Soal Quick Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--color-slate-veil)]">
              Format Soal:
            </span>
            <SegmentedControl
              ariaLabel="Pilih format soal ujian"
              layoutId="speedmath-exam-style"
              value={examStyle}
              onChange={(nextStyle) => {
                setExamStyle(nextStyle);
                setScore(0);
                detailsRef.current = [];
                setTimerKey((k) => k + 1);
                loadNext(ops, range, allowNegative, nextStyle);
              }}
              options={[
                { id: 'normal', label: 'Cari Hasil (7 × 8 = ?)' },
                { id: 'reverse', label: 'Tebak Pasangan (? × ? = 56)' },
              ]}
            />
          </div>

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
                  {examStyle === 'reverse' ? `? ${opSymbol} ? = ${question.answer}` : question.text}
                </motion.p>
              </AnimatePresence>
            </div>

            {examStyle === 'reverse' ? (
              <div className="space-y-2">
                <p className="block text-sm font-semibold text-[var(--color-ink-charcoal)]">
                  Isi dua angka yang menghasilkan{' '}
                  <span className="font-math text-[var(--color-iris-bolt)]">{question.answer}</span>
                </p>
                <div className="flex items-center gap-2.5">
                  <input
                    ref={inputRef}
                    aria-label="Angka pertama"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    enterKeyHint="next"
                    autoFocus
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !answerB.trim()) {
                        e.preventDefault();
                        inputBRef.current?.focus({ preventScroll: true });
                      }
                    }}
                    placeholder="Angka 1"
                    autoComplete="off"
                    className="qz-input flex-1 min-w-0 min-h-[56px] px-3 py-3 text-center font-math text-2xl sm:text-3xl font-bold placeholder:text-sm placeholder:font-normal"
                  />
                  <span className="font-math text-3xl font-bold text-[var(--color-iris-bolt)] shrink-0">
                    {opSymbol}
                  </span>
                  <input
                    ref={inputBRef}
                    aria-label="Angka kedua"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    enterKeyHint="send"
                    value={answerB}
                    onChange={(e) => setAnswerB(e.target.value)}
                    placeholder="Angka 2"
                    autoComplete="off"
                    className="qz-input flex-1 min-w-0 min-h-[56px] px-3 py-3 text-center font-math text-2xl sm:text-3xl font-bold placeholder:text-sm placeholder:font-normal"
                  />
                </div>
              </div>
            ) : (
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
                  inputMode={allowNegative ? 'decimal' : 'numeric'}
                  pattern={allowNegative ? undefined : '[0-9]*'}
                  enterKeyHint="send"
                  autoFocus
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Ketik angka hasil..."
                  autoComplete="off"
                  className="qz-input w-full min-h-[56px] px-4 py-3 text-center font-math text-2xl sm:text-3xl font-bold placeholder:text-base placeholder:font-normal"
                />
              </div>
            )}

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

            <div className="flex flex-col sm:flex-row gap-2.5">
              <motion.button
                type="submit"
                onPointerDown={(e) => e.preventDefault()}
                onMouseDown={(e) => e.preventDefault()}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                className="qz-btn-pill flex-1 min-h-[48px] px-6 py-3 text-base"
              >
                {reviewState ? 'Soal Berikutnya' : 'Jawab'}
              </motion.button>
              {examTimeMin === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (delayRef.current) clearTimeout(delayRef.current);
                    const details = [...detailsRef.current];
                    const totalCorrect = details.filter((d) => d.isCorrect).length;
                    const totalTime = details.reduce((s, d) => s + (d.timeTakenMs || 0), 0);
                    if (userId && details.length > 0) {
                      saveSession({
                        quizType: 'Hitung Cepat',
                        totalScore: score,
                        totalTime,
                        questionsDetail: details,
                      }).catch(() => {});
                    }
                    setSummaryModal({
                      score,
                      totalAnswered: details.length,
                      totalCorrect,
                      totalTime,
                      targetScore,
                      details,
                    });
                  }}
                  className="qz-btn-pill-outline min-h-[48px] px-5 py-3 text-sm shrink-0"
                >
                  Akhiri Ujian
                </button>
              )}
            </div>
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
        maxWidth="max-w-3xl"
      >
        {summaryModal && (
          <div className="space-y-4">
            <SpeedMathResults summary={summaryModal} />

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
