import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion } from 'motion/react';
import {
  DIVISIBILITY_RULES,
  formatTime,
  generateDivisibilityProof,
  generateDivisibilityQuestion,
} from '../data/mathData';
import { saveSession } from '../lib/api';
import { AnimatedNumber, SegmentedControl, useSmoothScroll } from '../lib/motion';
import { IconAlert, IconBack, IconCheck, IconClock, IconSliders } from './Icons';
import Modal from './Modal';

export default function DivisibilityMode({ user, onBack }) {
  const { prefersReducedMotion } = useSmoothScroll();
  const [subTab, setSubTab] = useState('belajar'); // 'belajar' | 'latihan' | 'ujian'
  const [divisors, setDivisors] = useState([2, 3, 4, 5, 6, 7, 8]);
  const [examTimeMin, setExamTimeMin] = useState(1);
  const [targetScoreInput, setTargetScoreInput] = useState('');
  const [targetScore, setTargetScore] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [timerKey, setTimerKey] = useState(0);
  const [displayTime, setDisplayTime] = useState('00:00');
  const [score, setScore] = useState(0);
  const [question, setQuestion] = useState(() =>
    generateDivisibilityQuestion([2, 3, 4, 5, 6, 7, 8])
  );
  const [answerFeedback, setAnswerFeedback] = useState(null);
  const [summaryModal, setSummaryModal] = useState(null);

  const isExam = subTab === 'ujian';
  const durationMs = isExam ? examTimeMin * 60000 : null;

  const detailsRef = useRef([]);
  const questionStartRef = useRef(Date.now());
  const scoreRef = useRef(0);
  const cardRef = useRef(null);

  scoreRef.current = score;

  useEffect(() => {
    if (subTab === 'belajar') return undefined;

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
              quizType: 'Aturan Pembagian',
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
  }, [subTab, durationMs, timerKey, targetScore, user, isExam]);

  const loadNext = (nextDivs = divisors) => {
    setQuestion(generateDivisibilityQuestion(nextDivs));
    setAnswerFeedback(null);
    questionStartRef.current = Date.now();
  };

  const handleTabChange = (nextTab) => {
    setSubTab(nextTab);
    setSettingsOpen(false);
    setScore(0);
    detailsRef.current = [];
    setTimerKey((k) => k + 1);
    if (nextTab !== 'belajar') {
      loadNext();
    }
  };

  const handleAnswer = (userSaysYes) => {
    if (answerFeedback) return;
    const isCorrect = userSaysYes === question.answer;
    detailsRef.current.push({
      question: question.text,
      userAnswer: userSaysYes ? 'Ya' : 'Tidak',
      correctAnswer: question.answer ? 'Ya' : 'Tidak',
      isCorrect,
      timeTakenMs: Date.now() - questionStartRef.current,
    });

    if (!prefersReducedMotion && cardRef.current) {
      if (isCorrect) {
        gsap.fromTo(
          cardRef.current,
          { y: 0 },
          { y: -4, duration: 0.13, yoyo: true, repeat: 1, ease: 'power2.out', clearProps: 'transform' }
        );
      } else {
        gsap.fromTo(
          cardRef.current,
          { x: 0 },
          {
            keyframes: [{ x: -6 }, { x: 6 }, { x: -4 }, { x: 4 }, { x: 0 }],
            duration: 0.34,
            ease: 'power2.out',
            clearProps: 'transform',
          }
        );
      }
    }

    if (isCorrect) {
      setScore((s) => s + 10);
    } else {
      setScore((s) => Math.max(0, s - 5));
    }

    setAnswerFeedback({
      ok: isCorrect,
      proof: generateDivisibilityProof(question.number, question.divisor),
    });
  };

  const toggleDivisor = (d) => {
    setDivisors((prev) => {
      if (prev.includes(d)) {
        return prev.length > 1 ? prev.filter((item) => item !== d) : prev;
      }
      return [...prev, d].sort((a, b) => a - b);
    });
  };

  const applySettings = () => {
    const parsedTarget = targetScoreInput ? parseInt(targetScoreInput, 10) : 0;
    setTargetScore(Number.isNaN(parsedTarget) ? 0 : Math.max(0, parsedTarget));
    setScore(0);
    detailsRef.current = [];
    setTimerKey((k) => k + 1);
    setSettingsOpen(false);
    loadNext(divisors);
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
            Aturan Pembagian
          </h1>
        </div>

        <SegmentedControl
          ariaLabel="Mode aturan pembagian"
          layoutId="divisibility-topic-tabs"
          value={subTab}
          onChange={handleTabChange}
          options={[
            { id: 'belajar', label: 'Belajar' },
            { id: 'ujian', label: 'Ujian' },
          ]}
        />
      </div>

      <AnimatePresence mode="wait">
        {subTab === 'belajar' ? (
          <motion.div
            key="div-materi"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            {DIVISIBILITY_RULES.map((rule) => (
              <article key={rule.divisor} className="qz-card p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <span className="font-math w-10 h-10 rounded-[8px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)] font-bold text-base flex items-center justify-center shrink-0">
                    ÷{rule.divisor}
                  </span>
                  <h2 className="text-lg font-semibold text-[var(--color-ink-charcoal)]">
                    {rule.title}
                  </h2>
                </div>

                <p className="text-sm text-[var(--color-deep-indigo)] leading-relaxed">
                  {rule.summary}
                </p>

                <ul className="space-y-2 pt-1">
                  {rule.examples.map((ex) => (
                    <li
                      key={ex.number}
                      className="p-3 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]/70 text-xs flex flex-wrap items-baseline gap-x-2.5 gap-y-1"
                    >
                      <span className="font-math text-sm font-bold text-[var(--color-ink-charcoal)]">
                        {ex.number}
                      </span>
                      <span
                        className={`font-semibold px-2 py-0.5 rounded-[200px] ${
                          ex.valid
                            ? 'bg-[var(--color-correct-bg)] text-[var(--color-correct)]'
                            : 'bg-[var(--color-wrong-bg)] text-[var(--color-wrong)]'
                        }`}
                      >
                        {ex.valid ? 'Habis dibagi' : 'Tidak habis'}
                      </span>
                      <span className="text-[var(--color-slate-veil)]">{ex.note}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </motion.div>
        ) : (
          <motion.div
            key={subTab}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs sm:text-sm text-[var(--color-slate-veil)]">
                {isExam
                  ? user
                    ? `Ujian ${examTimeMin} menit · Skor disimpan ke Rapor`
                    : `Ujian ${examTimeMin} menit · Masuk akun untuk simpan skor`
                  : 'Latihan bebas beserta pembuktian tiap soal'}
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

            {settingsOpen && (
              <div className="qz-card p-5 space-y-4">
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                    Pilih angka pembagi (minimal 1)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[2, 3, 4, 5, 6, 7, 8].map((d) => {
                      const active = divisors.includes(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => toggleDivisor(d)}
                          aria-pressed={active}
                          className={`min-w-[44px] min-h-[40px] px-3.5 font-math text-sm ${
                            active ? 'qz-btn-pill' : 'qz-btn-utility'
                          }`}
                        >
                          {d}
                        </button>
                      );
                    })}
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
                        htmlFor="div-target-score"
                        className="block text-sm font-semibold text-[var(--color-ink-charcoal)]"
                      >
                        Target skor (opsional)
                      </label>
                      <input
                        id="div-target-score"
                        type="number"
                        min="0"
                        value={targetScoreInput}
                        onChange={(e) => setTargetScoreInput(e.target.value)}
                        placeholder="Contoh: 100"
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
              </div>
            )}

            <div ref={cardRef} className="qz-card p-6 sm:p-8 space-y-6">
              <div className="py-8 px-4 text-center rounded-[8px] bg-[var(--color-lilac-wash)]">
                <p className="text-xl sm:text-2xl font-semibold text-[var(--color-ink-charcoal)]">
                  Apakah <span className="font-math text-3xl font-bold">{question.number}</span>{' '}
                  habis dibagi{' '}
                  <span className="font-math text-3xl font-bold text-[var(--color-iris-bolt)]">
                    {question.divisor}
                  </span>
                  ?
                </p>
              </div>

              {!answerFeedback ? (
                <div className="grid grid-cols-2 gap-3">
                  <motion.button
                    type="button"
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                    onClick={() => handleAnswer(true)}
                    className="qz-btn-pill min-h-[48px] px-5 text-base"
                  >
                    Ya, Habis
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                    onClick={() => handleAnswer(false)}
                    className="qz-btn-pill-outline min-h-[48px] px-5 text-base"
                  >
                    Tidak
                  </motion.button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div
                    role="status"
                    aria-live="polite"
                    className={`p-4 rounded-[8px] border space-y-1.5 ${
                      answerFeedback.ok
                        ? 'bg-[var(--color-correct-bg)] border-[var(--color-correct)] text-[var(--color-correct)]'
                        : 'bg-[var(--color-wrong-bg)] border-[var(--color-wrong)] text-[var(--color-wrong)]'
                    }`}
                  >
                    <p className="text-base font-bold flex items-center gap-2">
                      {answerFeedback.ok ? (
                        <IconCheck className="w-5 h-5 shrink-0" />
                      ) : (
                        <IconAlert className="w-5 h-5 shrink-0" />
                      )}
                      <span>{answerFeedback.ok ? 'Benar (+10)' : 'Belum tepat (-5)'}</span>
                    </p>
                    <p className="text-sm font-normal text-[var(--color-ink-charcoal)] leading-relaxed">
                      {answerFeedback.proof}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => loadNext()}
                    className="qz-btn-pill w-full min-h-[48px] px-6 text-base"
                  >
                    Soal Berikutnya
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Modal
        isOpen={Boolean(summaryModal)}
        onClose={() => {
          setSummaryModal(null);
          onBack();
        }}
        title="Hasil Ujian Pembagian"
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
