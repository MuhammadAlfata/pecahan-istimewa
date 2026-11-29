import { useEffect, useRef, useState } from 'react';
import {
  generateTargetedQuestions,
  isAcceptedFractionAnswer,
} from '../data/mathData';
import { saveSession } from '../lib/api';
import { IconAlert, IconCheck } from './Icons';
import Modal from './Modal';

export default function TargetedDrillModal({ targetSpec, user, onClose, onCompleted }) {
  const [questionCount, setQuestionCount] = useState(10);
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [doneSummary, setDoneSummary] = useState(null);

  const inputRef = useRef(null);
  const detailsRef = useRef([]);
  const startTimeRef = useRef(Date.now());
  const qStartRef = useRef(Date.now());
  const timerRef = useRef(null);

  const startDrill = (count = questionCount) => {
    if (!targetSpec) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    const list = generateTargetedQuestions(targetSpec, count);
    setQuestions(list);
    setIndex(0);
    setAnswer('');
    setFeedback(null);
    setDoneSummary(null);
    detailsRef.current = [];
    startTimeRef.current = Date.now();
    qStartRef.current = Date.now();
    setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 40);
  };

  useEffect(() => {
    if (targetSpec) {
      startDrill(10);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetSpec]);

  if (!targetSpec) return null;

  const current = questions[index];
  const needsSlash =
    current?.kind === 'fraction' &&
    (current.mode === 'decimalToFraction' || current.mode === 'percentToFraction');

  const advance = () => {
    if (index + 1 >= questions.length) {
      const totalTime = Date.now() - startTimeRef.current;
      const totalCorrect = detailsRef.current.filter((d) => d.isCorrect).length;
      const totalScore = detailsRef.current.reduce((acc, d) => acc + (d.isCorrect ? 10 : -5), 0);
      const afterAcc = questions.length ? Math.round((totalCorrect / questions.length) * 100) : 0;

      if (user?._id) {
        saveSession({
          userId: user._id,
          quizType: current?.kind === 'fraction' ? 'Tes Kilat' : 'Hitung Cepat',
          totalScore: Math.max(0, totalScore),
          totalTime,
          questionsDetail: detailsRef.current,
        })
          .then(() => onCompleted?.())
          .catch(() => {});
      }

      setDoneSummary({
        totalCorrect,
        total: questions.length,
        afterAcc,
        beforeAcc: targetSpec.beforeAcc ?? null,
        avgSec: (totalTime / Math.max(1, questions.length) / 1000).toFixed(1),
      });
      return;
    }

    setIndex((i) => i + 1);
    setAnswer('');
    setFeedback(null);
    qStartRef.current = Date.now();
    inputRef.current?.focus({ preventScroll: true });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!current || feedback) return;
    const trimmed = answer.trim();
    if (!trimmed) return;

    const timeTakenMs = Date.now() - qStartRef.current;
    let isCorrect = false;
    let correctDisplay = '';

    if (current.kind === 'fraction') {
      isCorrect = isAcceptedFractionAnswer(trimmed, current.item, current.mode);
      correctDisplay = current.correctDisplay;
    } else {
      const parsed = parseInt(trimmed, 10);
      isCorrect = !Number.isNaN(parsed) && parsed === current.answer;
      correctDisplay = String(current.answer);
    }

    detailsRef.current.push({
      question: current.text,
      userAnswer: trimmed,
      correctAnswer: correctDisplay,
      isCorrect,
      timeTakenMs,
      op: current.op,
      numA: current.numA,
      numB: current.numB,
      placeValueLevel: current.placeValueLevel || null,
      hasCarryOrBorrow: Boolean(current.hasCarryOrBorrow),
      sessionIndex: detailsRef.current.length,
    });

    setFeedback({
      ok: isCorrect,
      message: isCorrect ? 'Benar!' : `Belum tepat. Kunci: ${correctDisplay}`,
    });

    timerRef.current = setTimeout(() => {
      advance();
    }, isCorrect ? 650 : 1200);

    inputRef.current?.focus({ preventScroll: true });
  };

  return (
    <Modal
      isOpen={Boolean(targetSpec)}
      onClose={onClose}
      title={`Targeted Drill: ${targetSpec.label}`}
      maxWidth="max-w-lg"
    >
      {doneSummary ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
              <p className="text-xs text-[var(--color-slate-veil)]">Akurasi Drill</p>
              <p className="font-math text-3xl font-bold text-[var(--color-iris-bolt)] mt-1">
                {doneSummary.afterAcc}%
              </p>
              <p className="text-[11px] text-[var(--color-slate-veil)]">
                {doneSummary.totalCorrect} / {doneSummary.total} benar
              </p>
            </div>
            <div className="p-4 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
              <p className="text-xs text-[var(--color-slate-veil)]">Kecepatan</p>
              <p className="font-math text-3xl font-bold text-[var(--color-ink-charcoal)] mt-1">
                {doneSummary.avgSec}s
              </p>
              <p className="text-[11px] text-[var(--color-slate-veil)]">rata-rata per soal</p>
            </div>
          </div>

          {doneSummary.beforeAcc !== null && (
            <div className="p-3.5 rounded-[8px] bg-[var(--color-lilac-wash)] border border-[var(--color-iris-bolt)] text-xs text-[var(--color-deep-indigo)]">
              Perbandingan akurasi pada pola ini: sebelumnya{' '}
              <strong className="font-math">{doneSummary.beforeAcc}%</strong> → sekarang{' '}
              <strong className="font-math text-[var(--color-iris-bolt)]">
                {doneSummary.afterAcc}%
              </strong>
              . Data otomatis tersimpan ke Rapor.
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => startDrill(questionCount)}
              className="qz-btn-pill flex-1 min-h-[44px] px-5 text-sm"
            >
              Ulangi Drill ({questionCount} Soal)
            </button>
            <button
              type="button"
              onClick={onClose}
              className="qz-btn-pill-outline flex-1 min-h-[44px] px-5 text-sm"
            >
              Kembali ke Rapor
            </button>
          </div>
        </div>
      ) : current ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[var(--color-slate-veil)]">
              Soal {index + 1} dari {questions.length}
            </span>
            <div className="flex items-center gap-1.5">
              {[10, 15].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => {
                    setQuestionCount(cnt);
                    startDrill(cnt);
                  }}
                  className={`min-h-[30px] px-2.5 text-xs ${
                    questionCount === cnt ? 'qz-btn-pill' : 'qz-btn-utility'
                  }`}
                >
                  {cnt} soal
                </button>
              ))}
            </div>
          </div>

          <div className="h-1.5 w-full rounded-[200px] bg-[var(--color-mist-border)] overflow-hidden">
            <div
              className="h-full bg-[var(--color-iris-bolt)] transition-all duration-200"
              style={{ width: `${Math.round(((index + 1) / Math.max(1, questions.length)) * 100)}%` }}
            />
          </div>

          <div className="py-6 px-4 rounded-[8px] bg-[var(--color-lilac-wash)] text-center space-y-1">
            {current.kind === 'fraction' && (
              <p className="text-xs font-semibold text-[var(--color-slate-veil)]">
                {current.prompt}
              </p>
            )}
            <p className="font-math text-3xl sm:text-4xl font-bold text-[var(--color-ink-charcoal)]">
              {current.kind === 'fraction' ? current.display : current.text}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex items-stretch gap-2">
              <input
                ref={inputRef}
                type="text"
                inputMode={current.kind === 'fraction' ? 'decimal' : 'numeric'}
                pattern={current.kind === 'fraction' ? undefined : '[0-9]*'}
                enterKeyHint="send"
                autoFocus
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Ketik jawaban..."
                autoComplete="off"
                className="qz-input flex-1 min-w-0 min-h-[52px] px-4 py-2 text-center font-math text-2xl font-bold placeholder:text-sm placeholder:font-normal"
              />
              {needsSlash && (
                <button
                  type="button"
                  aria-label="Masukkan tanda per (/)"
                  onPointerDown={(e) => e.preventDefault()}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    if (!answer.includes('/')) setAnswer((prev) => `${prev}/`);
                    inputRef.current?.focus({ preventScroll: true });
                  }}
                  className="qz-btn-utility min-w-[52px] min-h-[52px] px-3 font-math text-2xl font-bold text-[var(--color-iris-bolt)] shrink-0"
                >
                  /
                </button>
              )}
            </div>

            {feedback && (
              <div
                role="status"
                aria-live="polite"
                className={`p-3 rounded-[8px] border text-xs font-semibold flex items-center gap-2 ${
                  feedback.ok
                    ? 'bg-[var(--color-correct-bg)] border-[var(--color-correct)] text-[var(--color-correct)]'
                    : 'bg-[var(--color-wrong-bg)] border-[var(--color-wrong)] text-[var(--color-wrong)]'
                }`}
              >
                {feedback.ok ? (
                  <IconCheck className="w-4 h-4 shrink-0" />
                ) : (
                  <IconAlert className="w-4 h-4 shrink-0" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            <button
              type="submit"
              onPointerDown={(e) => e.preventDefault()}
              onMouseDown={(e) => e.preventDefault()}
              className="qz-btn-pill w-full min-h-[46px] text-sm"
            >
              Jawab
            </button>
          </form>
        </div>
      ) : null}
    </Modal>
  );
}
