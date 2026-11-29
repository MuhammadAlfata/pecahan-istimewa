import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion } from 'motion/react';
import {
  DENOMINATORS,
  FRACTIONS,
  QUIZ_TYPES,
  formatTime,
  isAcceptedFractionAnswer,
} from '../data/mathData';
import { saveSession } from '../lib/api';
import { AnimatedNumber, useSmoothScroll } from '../lib/motion';
import { IconAlert, IconBack, IconCheck, IconClock, IconSliders } from './Icons';
import Modal from './Modal';

function pickQuestion(candidates, quizTypeSelection) {
  const item = candidates[Math.floor(Math.random() * candidates.length)] || FRACTIONS[0];
  const modes = ['fractionToDecimal', 'fractionToPercent', 'decimalToFraction', 'percentToFraction'];
  const mode =
    quizTypeSelection === 'random'
      ? modes[Math.floor(Math.random() * modes.length)]
      : quizTypeSelection;

  if (mode === 'fractionToDecimal') {
    return {
      id: `${Date.now()}-${Math.random()}`,
      item,
      mode,
      prompt: 'Ubah pecahan ini ke desimal',
      display: item.fraction,
      placeholder: 'Contoh: 0.5 atau 0,5',
      inputMode: 'decimal',
      correctDisplay: item.decimalDisplay,
    };
  }
  if (mode === 'fractionToPercent') {
    return {
      id: `${Date.now()}-${Math.random()}`,
      item,
      mode,
      prompt: 'Ubah pecahan ini ke persen (%)',
      display: item.fraction,
      placeholder: 'Contoh: 50 atau 50%',
      inputMode: 'decimal',
      correctDisplay: item.percentDisplay,
    };
  }
  if (mode === 'decimalToFraction') {
    return {
      id: `${Date.now()}-${Math.random()}`,
      item,
      mode,
      prompt: 'Ubah desimal ini ke pecahan',
      display: item.decimalDisplay,
      placeholder: 'Contoh: 1/2',
      inputMode: 'text',
      correctDisplay: item.fraction,
    };
  }
  return {
    id: `${Date.now()}-${Math.random()}`,
    item,
    mode,
    prompt: 'Ubah persen ini ke pecahan',
    display: item.percentDisplay,
    placeholder: 'Contoh: 1/2',
    inputMode: 'text',
    correctDisplay: item.fraction,
  };
}

export default function QuizFractions({ user, embedded = false, examMode = false, onBack }) {
  const { prefersReducedMotion } = useSmoothScroll();
  const [selectedDenoms, setSelectedDenoms] = useState(['all']);
  const [quizTypeSelection, setQuizTypeSelection] = useState('random');
  const [activePanel, setActivePanel] = useState(null);
  const [durationMs, setDurationMs] = useState(examMode ? 60000 : null);
  const [targetScoreInput, setTargetScoreInput] = useState('');
  const [targetScore, setTargetScore] = useState(0);
  const [timerKey, setTimerKey] = useState(0);
  const [displayTime, setDisplayTime] = useState(examMode ? '01:00' : '00:00');

  const [score, setScore] = useState(0);
  const [answer, setAnswer] = useState('');
  const [reviewState, setReviewState] = useState(null);
  const [validationMsg, setValidationMsg] = useState('');
  const [summaryModal, setSummaryModal] = useState(null);

  const candidates = useMemo(() => {
    if (selectedDenoms.includes('all')) return FRACTIONS;
    return FRACTIONS.filter((item) => selectedDenoms.includes(item.den));
  }, [selectedDenoms]);

  const [question, setQuestion] = useState(() => pickQuestion(FRACTIONS, 'random'));

  const questionStartRef = useRef(Date.now());
  const detailsRef = useRef([]);
  const scoreRef = useRef(0);
  const delayRef = useRef(null);
  const inputRef = useRef(null);
  const cardRef = useRef(null);

  scoreRef.current = score;

  const loadNextQuestion = useCallback(
    (nextCandidates = candidates, nextType = quizTypeSelection) => {
      if (delayRef.current) {
        clearTimeout(delayRef.current);
        delayRef.current = null;
      }
      setQuestion(pickQuestion(nextCandidates, nextType));
      setAnswer('');
      setReviewState(null);
      setValidationMsg('');
      questionStartRef.current = Date.now();
      setTimeout(() => inputRef.current?.focus(), 20);
    },
    [candidates, quizTypeSelection]
  );

  useEffect(() => {
    setDurationMs(examMode ? 60000 : null);
    setScore(0);
    detailsRef.current = [];
    setTimerKey((k) => k + 1);
    setActivePanel(null);
  }, [examMode]);

  useEffect(() => {
    return () => {
      if (delayRef.current) clearTimeout(delayRef.current);
    };
  }, []);

  useEffect(() => {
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

          if (examMode && user?._id) {
            saveSession({
              quizType: 'Tes Kilat',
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
          });
        }
      } else {
        setDisplayTime(formatTime(Date.now() - start));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [durationMs, timerKey, targetScore, user, examMode]);

  const pulseCard = (ok) => {
    if (prefersReducedMotion || !cardRef.current) return;
    if (ok) {
      gsap.fromTo(
        cardRef.current,
        { y: 0 },
        { y: -4, duration: 0.14, yoyo: true, repeat: 1, ease: 'power2.out', clearProps: 'transform' }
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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (reviewState) {
      loadNextQuestion();
      return;
    }

    if (!answer.trim()) {
      setValidationMsg('Masukkan jawaban terlebih dahulu.');
      return;
    }

    setValidationMsg('');
    const correct = isAcceptedFractionAnswer(answer, question.item, question.mode);
    detailsRef.current.push({
      question: `${question.prompt} ${question.display}`,
      userAnswer: answer.trim(),
      correctAnswer: question.correctDisplay,
      isCorrect: correct,
      timeTakenMs: Date.now() - questionStartRef.current,
    });

    pulseCard(correct);

    if (correct) {
      setScore((s) => s + 10);
      setReviewState({
        ok: true,
        message: `Benar (+10). ${question.item.fraction} = ${question.item.decimalDisplay} (${question.item.percentDisplay})`,
      });
      delayRef.current = setTimeout(() => {
        loadNextQuestion();
      }, 1200);
    } else {
      setScore((s) => s - 5);
      setReviewState({
        ok: false,
        message: `Belum tepat (-5). Jawaban yang benar: ${question.correctDisplay}`,
      });
    }

    inputRef.current?.focus({ preventScroll: true });
  };

  const applyTimer = (minutes) => {
    const parsedTarget = targetScoreInput ? parseInt(targetScoreInput, 10) : 0;
    setTargetScore(Number.isNaN(parsedTarget) ? 0 : Math.max(0, parsedTarget));
    setDurationMs(minutes > 0 ? minutes * 60000 : null);
    setScore(0);
    detailsRef.current = [];
    setTimerKey((k) => k + 1);
    setActivePanel(null);
    loadNextQuestion();
  };

  const toggleDenom = (val) => {
    if (val === 'all') {
      setSelectedDenoms(['all']);
      return;
    }
    setSelectedDenoms((prev) => {
      const cleaned = prev.filter((item) => item !== 'all');
      const next = cleaned.includes(val)
        ? cleaned.filter((item) => item !== val)
        : [...cleaned, val];
      return next.length === 0 ? ['all'] : next;
    });
  };

  const applyFilter = () => {
    setActivePanel(null);
    loadNextQuestion(candidates, quizTypeSelection);
  };

  const filterLabel = selectedDenoms.includes('all')
    ? 'Semua'
    : selectedDenoms.length <= 2
      ? `Penyebut ${[...selectedDenoms].sort((a, b) => Number(a) - Number(b)).join(', ')}`
      : `${selectedDenoms.length} penyebut`;

  const durationOptions = examMode ? [1, 5, 10, 15, 30] : [0, 1, 5, 10];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!embedded ? (
          <button
            type="button"
            onClick={onBack}
            className="qz-btn-utility min-h-[40px] px-3.5 py-2 text-sm inline-flex items-center gap-1.5"
          >
            <IconBack className="w-4 h-4" />
            <span>Semua Topik</span>
          </button>
        ) : (
          <span className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
            {examMode
              ? user
                ? 'Skor ujian disimpan otomatis ke Rapor saat waktu habis'
                : 'Masuk akun agar skor ujian tercatat ke Rapor'
              : 'Latihan bebas tanpa batas waktu'}
          </span>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActivePanel((p) => (p === 'timer' ? null : 'timer'))}
            aria-expanded={activePanel === 'timer'}
            className={`min-h-[40px] px-3.5 rounded-[4px] border text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 tabular-nums transition-colors ${
              activePanel === 'timer'
                ? 'border-[var(--color-iris-bolt)] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)]'
                : 'qz-btn-utility'
            }`}
          >
            <IconClock className="w-4 h-4" />
            <span>{displayTime}</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePanel((p) => (p === 'filter' ? null : 'filter'))}
            aria-expanded={activePanel === 'filter'}
            className={`min-h-[40px] px-3.5 rounded-[4px] border text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
              activePanel === 'filter'
                ? 'border-[var(--color-iris-bolt)] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)]'
                : 'qz-btn-utility'
            }`}
          >
            <IconSliders className="w-4 h-4" />
            <span>{filterLabel}</span>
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

      <AnimatePresence mode="wait">
        {activePanel === 'timer' && (
          <motion.div
            key="quiz-timer"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="qz-card p-5 space-y-4"
          >
            {examMode && (
              <div className="space-y-1.5">
                <label
                  htmlFor="quiz-target-score"
                  className="block text-sm font-semibold text-[var(--color-ink-charcoal)]"
                >
                  Target skor (opsional)
                </label>
                <input
                  id="quiz-target-score"
                  type="number"
                  min="0"
                  value={targetScoreInput}
                  onChange={(e) => setTargetScoreInput(e.target.value)}
                  placeholder="Contoh: 100"
                  className="qz-input w-full min-h-[42px] px-3.5 py-2 text-sm"
                />
              </div>
            )}
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                Pilih durasi {examMode ? 'ujian' : 'latihan'}
              </p>
              <div className="flex flex-wrap gap-2">
                {durationOptions.map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => applyTimer(min)}
                    className={`min-h-[40px] px-4 text-xs sm:text-sm ${
                      (min === 0 && durationMs === null) || durationMs === min * 60000
                        ? 'qz-btn-pill'
                        : 'qz-btn-utility'
                    }`}
                  >
                    {min === 0 ? 'Tanpa batas' : `${min} menit`}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {activePanel === 'filter' && (
          <motion.div
            key="quiz-filter"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="qz-card p-5 space-y-4"
          >
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[var(--color-ink-charcoal)]">Tipe soal</p>
              <div className="flex flex-wrap gap-2">
                {QUIZ_TYPES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setQuizTypeSelection(t.id)}
                    aria-pressed={quizTypeSelection === t.id}
                    className={`min-h-[40px] px-4 text-xs sm:text-sm ${
                      quizTypeSelection === t.id ? 'qz-btn-pill' : 'qz-btn-utility'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold text-[var(--color-ink-charcoal)]">Penyebut soal</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => toggleDenom('all')}
                  aria-pressed={selectedDenoms.includes('all')}
                  className={`min-h-[40px] px-4 text-xs sm:text-sm ${
                    selectedDenoms.includes('all') ? 'qz-btn-pill' : 'qz-btn-utility'
                  }`}
                >
                  Semua
                </button>
                {DENOMINATORS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDenom(d)}
                    aria-pressed={selectedDenoms.includes(d)}
                    className={`min-h-[40px] px-4 text-xs sm:text-sm ${
                      selectedDenoms.includes(d) ? 'qz-btn-pill' : 'qz-btn-utility'
                    }`}
                  >
                    Penyebut {d}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={applyFilter}
              className="qz-btn-pill w-full min-h-[44px] text-sm"
            >
              Terapkan Filter
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Question Card */}
      <form ref={cardRef} onSubmit={handleSubmit} className="qz-card p-6 sm:p-8 space-y-6">
        <div className="rounded-[8px] bg-[var(--color-lilac-wash)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
            {question.prompt}
          </h2>
          <AnimatePresence mode="wait">
            <motion.div
              key={question.id}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.15 }}
              className="bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] rounded-[8px] px-5 py-2.5 font-math text-3xl sm:text-4xl font-bold text-[var(--color-ink-charcoal)] self-start sm:self-auto"
            >
              {question.display}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="fraction-answer-input"
            className="block text-sm font-semibold text-[var(--color-ink-charcoal)]"
          >
            Ketik jawabanmu
          </label>
          <div className="flex items-stretch gap-2">
            <input
              ref={inputRef}
              id="fraction-answer-input"
              type="text"
              inputMode="decimal"
              enterKeyHint="send"
              autoFocus
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder={question.placeholder}
              autoComplete="off"
              className="qz-input flex-1 min-w-0 min-h-[56px] px-4 py-3 text-center font-math text-2xl sm:text-3xl font-bold placeholder:text-base placeholder:font-normal"
            />
            {(question.mode === 'decimalToFraction' || question.mode === 'percentToFraction') && (
              <button
                type="button"
                aria-label="Masukkan tanda per (/)"
                onPointerDown={(e) => e.preventDefault()}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (!answer.includes('/')) {
                    setAnswer((prev) => `${prev}/`);
                  }
                  inputRef.current?.focus({ preventScroll: true });
                }}
                className="qz-btn-utility min-w-[56px] min-h-[56px] px-4 font-math text-2xl font-bold text-[var(--color-iris-bolt)] shrink-0"
              >
                /
              </button>
            )}
          </div>
          <p className="text-xs text-[var(--color-slate-veil)]">
            {question.mode === 'decimalToFraction' || question.mode === 'percentToFraction'
              ? 'Ketuk tombol / di samping kotak jawaban untuk menulis pecahan.'
              : 'Titik atau koma keduanya diterima untuk desimal.'}
          </p>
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
          onPointerDown={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
          className="qz-btn-pill w-full min-h-[48px] px-6 py-3 text-base"
        >
          {reviewState ? 'Soal Berikutnya' : 'Jawab'}
        </motion.button>
      </form>

      <Modal
        isOpen={Boolean(summaryModal)}
        onClose={() => {
          setSummaryModal(null);
          onBack();
        }}
        title={examMode ? 'Hasil Ujian Pecahan' : 'Sesi Latihan Selesai'}
        maxWidth="max-w-md"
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
                  ? `Target skor ${summaryModal.targetScore} berhasil tercapai!`
                  : `Belum mencapai target skor ${summaryModal.targetScore}.`}
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSummaryModal(null);
                  setScore(0);
                  detailsRef.current = [];
                  setTimerKey((k) => k + 1);
                  loadNextQuestion();
                }}
                className="qz-btn-pill flex-1 min-h-[44px] px-5 text-sm"
              >
                Mulai Lagi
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
