import { useEffect, useMemo, useRef, useState } from 'react';
import { IconCheck, IconClock, IconNext, IconRefresh, IconSliders, IconVolume } from './Icons';
import {
  playCountdownTick,
  playPhaseEndChime,
  playSessionCompleteSound,
  playWarningAlert,
  unlockAudio,
} from '../lib/timerSound';

function formatMMSS(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatDurationLabel(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const parts = [];
  if (hours > 0) parts.push(`${hours} jam`);
  if (mins > 0) parts.push(`${mins} menit`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs} detik`);
  return parts.join(' ');
}

const QUESTION_PRESETS = [10, 20, 30, 50];
const WARNING_PRESETS = [0, 3, 5, 10];

export default function PomodoroTool() {
  // 'drill' (Latihan Soal) | 'classic' (Pomodoro Klasik)
  const [mode, setMode] = useState('drill');

  // Shared audio setting
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [warningSeconds, setWarningSeconds] = useState(5);

  // --- Mode 1: Latihan Soal (Question Pacer) ---
  const [totalQuestions, setTotalQuestions] = useState(30);
  const [minutesPerQuestion, setMinutesPerQuestion] = useState(1);
  const [secondsPerQuestion, setSecondsPerQuestion] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(true);

  const perQuestionDuration = useMemo(() => {
    const total = Math.max(5, minutesPerQuestion * 60 + secondsPerQuestion);
    return total;
  }, [minutesPerQuestion, secondsPerQuestion]);

  const [currentQuestion, setCurrentQuestion] = useState(1);
  const [drillTimeLeft, setDrillTimeLeft] = useState(60);
  const [drillRunning, setDrillRunning] = useState(false);
  const [drillFinished, setDrillFinished] = useState(false);
  const [drillElapsed, setDrillElapsed] = useState(0);

  // --- Mode 2: Pomodoro Klasik ---
  const [focusMins, setFocusMins] = useState(25);
  const [shortBreakMins, setShortBreakMins] = useState(5);
  const [longBreakMins, setLongBreakMins] = useState(15);
  const [classicPhase, setClassicPhase] = useState('focus'); // 'focus' | 'shortBreak' | 'longBreak'
  const [classicTimeLeft, setClassicTimeLeft] = useState(25 * 60);
  const [classicRunning, setClassicRunning] = useState(false);
  const [completedPomodoros, setCompletedPomodoros] = useState(0);

  const classicPhaseDuration = useMemo(() => {
    if (classicPhase === 'shortBreak') return Math.max(1, shortBreakMins) * 60;
    if (classicPhase === 'longBreak') return Math.max(1, longBreakMins) * 60;
    return Math.max(1, focusMins) * 60;
  }, [classicPhase, focusMins, shortBreakMins, longBreakMins]);

  // Keep refs to latest settings for interval callbacks
  const soundEnabledRef = useRef(soundEnabled);
  const warningSecondsRef = useRef(warningSeconds);
  const autoAdvanceRef = useRef(autoAdvance);
  const totalQuestionsRef = useRef(totalQuestions);
  const perQuestionDurationRef = useRef(perQuestionDuration);
  const currentQuestionRef = useRef(currentQuestion);

  useEffect(() => { soundEnabledRef.current = soundEnabled; }, [soundEnabled]);
  useEffect(() => { warningSecondsRef.current = warningSeconds; }, [warningSeconds]);
  useEffect(() => { autoAdvanceRef.current = autoAdvance; }, [autoAdvance]);
  useEffect(() => { totalQuestionsRef.current = totalQuestions; }, [totalQuestions]);
  useEffect(() => { perQuestionDurationRef.current = perQuestionDuration; }, [perQuestionDuration]);
  useEffect(() => { currentQuestionRef.current = currentQuestion; }, [currentQuestion]);

  // Sync drillTimeLeft when settings change while idle at question 1
  useEffect(() => {
    if (!drillRunning && !drillFinished && currentQuestion === 1 && drillElapsed === 0) {
      setDrillTimeLeft(perQuestionDuration);
    }
  }, [perQuestionDuration, drillRunning, drillFinished, currentQuestion, drillElapsed]);

  // Sync classicTimeLeft when settings change while paused
  useEffect(() => {
    if (!classicRunning) {
      setClassicTimeLeft(classicPhaseDuration);
    }
  }, [classicPhaseDuration, classicRunning]);

  // Drill timer interval
  useEffect(() => {
    if (!drillRunning) return undefined;

    const timer = setInterval(() => {
      setDrillElapsed((e) => e + 1);
      setDrillTimeLeft((prev) => {
        const next = prev - 1;
        const warn = warningSecondsRef.current;

        if (soundEnabledRef.current && warn > 0) {
          if (next === warn) {
            playWarningAlert();
          } else if (next > 0 && next < warn) {
            playCountdownTick();
          }
        }

        if (next <= 0) {
          const curQ = currentQuestionRef.current;
          const maxQ = totalQuestionsRef.current;

          if (curQ >= maxQ) {
            // All questions done!
            setDrillRunning(false);
            setDrillFinished(true);
            if (soundEnabledRef.current) playSessionCompleteSound();
            return 0;
          }

          if (soundEnabledRef.current) playPhaseEndChime();

          if (autoAdvanceRef.current) {
            setCurrentQuestion(curQ + 1);
            return perQuestionDurationRef.current;
          } else {
            setDrillRunning(false);
            return 0;
          }
        }

        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [drillRunning]);

  // Classic Pomodoro interval
  useEffect(() => {
    if (!classicRunning) return undefined;

    const timer = setInterval(() => {
      setClassicTimeLeft((prev) => {
        const next = prev - 1;
        const warn = warningSecondsRef.current;

        if (soundEnabledRef.current && warn > 0) {
          if (next === warn) {
            playWarningAlert();
          } else if (next > 0 && next < warn) {
            playCountdownTick();
          }
        }

        if (next <= 0) {
          setClassicRunning(false);
          if (soundEnabledRef.current) playSessionCompleteSound();
          if (classicPhase === 'focus') {
            setCompletedPomodoros((c) => c + 1);
          }
          return 0;
        }

        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [classicRunning, classicPhase]);

  // --- Handlers for Drill Mode ---
  const handleDrillStartPause = () => {
    unlockAudio();
    if (drillFinished) {
      handleDrillReset();
      setDrillRunning(true);
      return;
    }
    if (!drillRunning && drillTimeLeft <= 0) {
      // Advance to next question if paused at 0
      if (currentQuestion < totalQuestions) {
        setCurrentQuestion((q) => q + 1);
        setDrillTimeLeft(perQuestionDuration);
        setDrillRunning(true);
      }
      return;
    }
    setDrillRunning((r) => !r);
  };

  const handleDrillNextQuestion = () => {
    unlockAudio();
    if (drillFinished) return;
    if (currentQuestion >= totalQuestions) {
      setDrillRunning(false);
      setDrillFinished(true);
      setDrillTimeLeft(0);
      if (soundEnabled) playSessionCompleteSound();
      return;
    }
    setCurrentQuestion((q) => q + 1);
    setDrillTimeLeft(perQuestionDuration);
    if (soundEnabled) playPhaseEndChime();
  };

  const handleDrillReset = () => {
    setDrillRunning(false);
    setDrillFinished(false);
    setCurrentQuestion(1);
    setDrillTimeLeft(perQuestionDuration);
    setDrillElapsed(0);
  };

  // --- Handlers for Classic Mode ---
  const handleClassicStartPause = () => {
    unlockAudio();
    if (!classicRunning && classicTimeLeft <= 0) {
      setClassicTimeLeft(classicPhaseDuration);
    }
    setClassicRunning((r) => !r);
  };

  const handleClassicReset = () => {
    setClassicRunning(false);
    setClassicTimeLeft(classicPhaseDuration);
  };

  const handleSwitchClassicPhase = (phase) => {
    setClassicRunning(false);
    setClassicPhase(phase);
    if (phase === 'shortBreak') setClassicTimeLeft(Math.max(1, shortBreakMins) * 60);
    else if (phase === 'longBreak') setClassicTimeLeft(Math.max(1, longBreakMins) * 60);
    else setClassicTimeLeft(Math.max(1, focusMins) * 60);
  };

  const handleTestSound = () => {
    unlockAudio();
    playWarningAlert();
  };

  const handleSwitchMode = (nextMode) => {
    setDrillRunning(false);
    setClassicRunning(false);
    setMode(nextMode);
  };

  // Ring geometry
  const radius = 104;
  const circumference = 2 * Math.PI * radius;

  const activeTimeLeft = mode === 'drill' ? drillTimeLeft : classicTimeLeft;
  const activeDuration = mode === 'drill' ? perQuestionDuration : classicPhaseDuration;
  const activeRunning = mode === 'drill' ? drillRunning : classicRunning;
  const progressRatio = activeDuration > 0 ? Math.max(0, Math.min(1, activeTimeLeft / activeDuration)) : 0;
  const strokeDashoffset = circumference * (1 - progressRatio);
  const isWarning = activeRunning && warningSeconds > 0 && activeTimeLeft > 0 && activeTimeLeft <= warningSeconds;

  const totalDrillSeconds = totalQuestions * perQuestionDuration;
  const drillProgressPct = Math.min(
    100,
    Math.round(((drillFinished ? totalQuestions : currentQuestion - 1) / Math.max(1, totalQuestions)) * 100)
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-ink-charcoal)]">
            Pomodoro &amp; Timer Latihan
          </h1>
          <p className="text-sm text-[var(--color-slate-veil)] mt-1">
            Atur target jumlah soal, durasi per soal, dan pengingat suara sebelum waktu habis.
          </p>
        </div>

        {/* Audio controls */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              unlockAudio();
              setSoundEnabled((s) => !s);
            }}
            className={`qz-btn-utility px-3.5 py-2 text-sm inline-flex items-center gap-2 ${
              soundEnabled
                ? 'border-[var(--color-iris-bolt)] text-[var(--color-iris-bolt)] bg-[var(--color-lilac-wash)]/60'
                : 'text-[var(--color-slate-veil)]'
            }`}
          >
            <IconVolume className="w-4 h-4" />
            <span>{soundEnabled ? 'Suara Aktif' : 'Suara Bisu'}</span>
          </button>
          <button
            type="button"
            onClick={handleTestSound}
            className="qz-btn-utility px-3 py-2 text-sm"
            title="Putar contoh suara pengingat"
          >
            Tes Suara
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="inline-flex p-1 rounded-[10px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] shadow-[var(--shadow-sm)]">
        <button
          type="button"
          onClick={() => handleSwitchMode('drill')}
          className={`px-4 py-2 rounded-[8px] text-sm font-semibold transition-colors ${
            mode === 'drill'
              ? 'bg-[var(--color-iris-bolt)] text-white'
              : 'text-[var(--color-slate-veil)] hover:text-[var(--color-ink-charcoal)]'
          }`}
        >
          Latihan Soal (Pacer)
        </button>
        <button
          type="button"
          onClick={() => handleSwitchMode('classic')}
          className={`px-4 py-2 rounded-[8px] text-sm font-semibold transition-colors ${
            mode === 'classic'
              ? 'bg-[var(--color-iris-bolt)] text-white'
              : 'text-[var(--color-slate-veil)] hover:text-[var(--color-ink-charcoal)]'
          }`}
        >
          Pomodoro Klasik
        </button>
      </div>

      {/* Main Grid: Timer Card + Settings Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Timer Display */}
        <section className="lg:col-span-7 qz-card p-6 sm:p-8 flex flex-col items-center text-center">
          {mode === 'drill' ? (
            <>
              {/* Question Counter & Overall Progress */}
              <div className="w-full space-y-2 mb-6">
                <div className="flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-iris-bolt)] bg-[var(--color-lilac-wash)] px-3 py-1 rounded-full">
                    <IconClock className="w-4 h-4" />
                    {drillFinished
                      ? `Selesai ${totalQuestions} / ${totalQuestions} Soal`
                      : `Soal ${currentQuestion} dari ${totalQuestions}`}
                  </span>
                  <span className="text-[var(--color-slate-veil)] tabular-nums">
                    Total: {formatDurationLabel(totalDrillSeconds)}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[var(--color-chalk-canvas)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--color-iris-bolt)] transition-all duration-300"
                    style={{ width: `${drillProgressPct}%` }}
                  />
                </div>
              </div>
            </>
          ) : (
            /* Classic Pomodoro Phase Tabs */
            <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
              {[
                { id: 'focus', label: 'Fokus' },
                { id: 'shortBreak', label: 'Istirahat Pendek' },
                { id: 'longBreak', label: 'Istirahat Panjang' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSwitchClassicPhase(p.id)}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                    classicPhase === p.id
                      ? 'bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)] border border-[var(--color-iris-bolt)]/40'
                      : 'text-[var(--color-slate-veil)] hover:bg-[var(--color-chalk-canvas)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {/* Circular Countdown Ring */}
          <div className="relative w-60 h-60 flex items-center justify-center my-2">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="var(--color-mist-border)"
                strokeWidth="12"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke={
                  drillFinished && mode === 'drill'
                    ? 'var(--color-correct)'
                    : isWarning
                      ? 'var(--color-wrong)'
                      : 'var(--color-iris-bolt)'
                }
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-[stroke-dashoffset,stroke] duration-500 ease-linear"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className={`text-5xl sm:text-6xl font-bold tabular-nums tracking-tight ${
                  isWarning
                    ? 'text-[var(--color-wrong)] animate-pulse'
                    : drillFinished && mode === 'drill'
                      ? 'text-[var(--color-correct)]'
                      : 'text-[var(--color-ink-charcoal)]'
                }`}
              >
                {formatMMSS(activeTimeLeft)}
              </span>

              {isWarning ? (
                <span className="mt-2 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--color-wrong-bg)] text-[var(--color-wrong)]">
                  {activeTimeLeft} detik lagi!
                </span>
              ) : mode === 'drill' && drillFinished ? (
                <span className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--color-correct-bg)] text-[var(--color-correct)]">
                  <IconCheck className="w-3.5 h-3.5" />
                  Semua soal selesai!
                </span>
              ) : (
                <span className="mt-2 text-xs text-[var(--color-slate-veil)]">
                  {mode === 'drill'
                    ? `Target ${formatDurationLabel(perQuestionDuration)} / soal`
                    : `Sesi fokus selesai: ${completedPomodoros}`}
                </span>
              )}
            </div>
          </div>

          {/* Completion Summary Banner (Drill Mode) */}
          {mode === 'drill' && drillFinished && (
            <div className="w-full mt-4 p-4 rounded-[8px] bg-[var(--color-correct-bg)] border border-[var(--color-correct)]/30 text-left">
              <p className="text-sm font-semibold text-[var(--color-correct)]">
                Latihan selesai!
              </p>
              <p className="text-xs text-[var(--color-ink-charcoal)] mt-1">
                Kamu telah menyelesaikan <strong>{totalQuestions} soal</strong> dengan total waktu berjalan{' '}
                <strong className="tabular-nums">{formatDurationLabel(drillElapsed)}</strong>.
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-6 w-full">
            <button
              type="button"
              onClick={mode === 'drill' ? handleDrillStartPause : handleClassicStartPause}
              className="qz-btn-pill px-8 py-3 text-base min-w-[140px]"
            >
              {mode === 'drill'
                ? drillFinished
                  ? 'Ulangi Sesi'
                  : drillRunning
                    ? 'Jeda'
                    : drillElapsed > 0
                      ? 'Lanjutkan'
                      : 'Mulai'
                : classicRunning
                  ? 'Jeda'
                  : 'Mulai'}
            </button>

            {mode === 'drill' && !drillFinished && (
              <button
                type="button"
                onClick={handleDrillNextQuestion}
                className="qz-btn-pill-outline px-5 py-3 text-sm inline-flex items-center gap-1.5"
                title="Lanjut ke soal berikutnya sekarang"
              >
                <span>{currentQuestion >= totalQuestions ? 'Selesaikan' : 'Soal Berikutnya'}</span>
                <IconNext className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={mode === 'drill' ? handleDrillReset : handleClassicReset}
              className="qz-btn-utility px-4 py-3 text-sm inline-flex items-center gap-1.5"
              title="Reset timer"
            >
              <IconRefresh className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>
        </section>

        {/* Right: Settings Panel */}
        <aside className="lg:col-span-5 qz-card p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[var(--color-mist-border)] pb-3">
            <IconSliders className="w-4 h-4 text-[var(--color-iris-bolt)]" />
            <h2 className="text-base font-bold text-[var(--color-ink-charcoal)]">
              {mode === 'drill' ? 'Pengaturan Latihan Soal' : 'Pengaturan Pomodoro'}
            </h2>
          </div>

          {mode === 'drill' ? (
            <div className="space-y-4">
              {/* Jumlah Soal */}
              <div>
                <label htmlFor="pomo-questions" className="block text-sm font-semibold text-[var(--color-ink-charcoal)] mb-1.5">
                  Jumlah Soal
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="pomo-questions"
                    type="number"
                    min={1}
                    max={200}
                    disabled={drillRunning}
                    value={totalQuestions}
                    onChange={(e) => {
                      const val = Math.max(1, Math.min(200, Number(e.target.value) || 1));
                      setTotalQuestions(val);
                      if (currentQuestion > val) setCurrentQuestion(val);
                    }}
                    className="qz-input w-24 px-3 py-2 text-sm tabular-nums font-semibold"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {QUESTION_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        disabled={drillRunning}
                        onClick={() => {
                          setTotalQuestions(preset);
                          if (currentQuestion > preset) setCurrentQuestion(preset);
                        }}
                        className={`px-2.5 py-1.5 rounded-[4px] text-xs font-semibold border transition-colors ${
                          totalQuestions === preset
                            ? 'bg-[var(--color-lilac-wash)] border-[var(--color-iris-bolt)] text-[var(--color-iris-bolt)]'
                            : 'bg-[var(--color-paper-white)] border-[var(--color-mist-border)] text-[var(--color-slate-veil)] hover:border-[var(--color-control-border)]'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Waktu per Soal */}
              <div>
                <span className="block text-sm font-semibold text-[var(--color-ink-charcoal)] mb-1.5">
                  Waktu per Soal
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="pomo-mins" className="block text-xs text-[var(--color-slate-veil)] mb-1">
                      Menit
                    </label>
                    <input
                      id="pomo-mins"
                      type="number"
                      min={0}
                      max={60}
                      disabled={drillRunning}
                      value={minutesPerQuestion}
                      onChange={(e) => setMinutesPerQuestion(Math.max(0, Math.min(60, Number(e.target.value) || 0)))}
                      className="qz-input w-full px-3 py-2 text-sm tabular-nums font-semibold"
                    />
                  </div>
                  <div>
                    <label htmlFor="pomo-secs" className="block text-xs text-[var(--color-slate-veil)] mb-1">
                      Detik
                    </label>
                    <input
                      id="pomo-secs"
                      type="number"
                      min={0}
                      max={59}
                      disabled={drillRunning}
                      value={secondsPerQuestion}
                      onChange={(e) => setSecondsPerQuestion(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                      className="qz-input w-full px-3 py-2 text-sm tabular-nums font-semibold"
                    />
                  </div>
                </div>
                <p className="text-xs text-[var(--color-slate-veil)] mt-1.5">
                  Estimasi total: <strong className="text-[var(--color-ink-charcoal)]">{formatDurationLabel(totalDrillSeconds)}</strong>
                </p>
              </div>

              {/* Auto-advance */}
              <label className="flex items-start gap-2.5 pt-1">
                <input
                  type="checkbox"
                  checked={autoAdvance}
                  onChange={(e) => setAutoAdvance(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[var(--color-iris-bolt)]"
                />
                <span className="text-sm text-[var(--color-ink-charcoal)]">
                  Otomatis lanjut ke soal berikutnya saat waktu habis
                </span>
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="classic-focus" className="block text-xs font-semibold text-[var(--color-slate-veil)] mb-1">
                    Fokus (mnt)
                  </label>
                  <input
                    id="classic-focus"
                    type="number"
                    min={1}
                    max={120}
                    disabled={classicRunning}
                    value={focusMins}
                    onChange={(e) => setFocusMins(Math.max(1, Math.min(120, Number(e.target.value) || 1)))}
                    className="qz-input w-full px-3 py-2 text-sm tabular-nums font-semibold"
                  />
                </div>
                <div>
                  <label htmlFor="classic-short" className="block text-xs font-semibold text-[var(--color-slate-veil)] mb-1">
                    Pendek (mnt)
                  </label>
                  <input
                    id="classic-short"
                    type="number"
                    min={1}
                    max={30}
                    disabled={classicRunning}
                    value={shortBreakMins}
                    onChange={(e) => setShortBreakMins(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                    className="qz-input w-full px-3 py-2 text-sm tabular-nums font-semibold"
                  />
                </div>
                <div>
                  <label htmlFor="classic-long" className="block text-xs font-semibold text-[var(--color-slate-veil)] mb-1">
                    Panjang (mnt)
                  </label>
                  <input
                    id="classic-long"
                    type="number"
                    min={1}
                    max={60}
                    disabled={classicRunning}
                    value={longBreakMins}
                    onChange={(e) => setLongBreakMins(Math.max(1, Math.min(60, Number(e.target.value) || 1)))}
                    className="qz-input w-full px-3 py-2 text-sm tabular-nums font-semibold"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Shared Warning Sound Setting */}
          <div className="pt-4 border-t border-[var(--color-mist-border)]">
            <label htmlFor="pomo-warn" className="block text-sm font-semibold text-[var(--color-ink-charcoal)] mb-1.5">
              Pengingat Suara Sebelum Habis (detik)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="pomo-warn"
                type="number"
                min={0}
                max={30}
                value={warningSeconds}
                onChange={(e) => setWarningSeconds(Math.max(0, Math.min(30, Number(e.target.value) || 0)))}
                className="qz-input w-20 px-3 py-2 text-sm tabular-nums font-semibold"
              />
              <div className="flex flex-wrap gap-1.5">
                {WARNING_PRESETS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setWarningSeconds(sec)}
                    className={`px-2.5 py-1.5 rounded-[4px] text-xs font-semibold border transition-colors ${
                      warningSeconds === sec
                        ? 'bg-[var(--color-lilac-wash)] border-[var(--color-iris-bolt)] text-[var(--color-iris-bolt)]'
                        : 'bg-[var(--color-paper-white)] border-[var(--color-mist-border)] text-[var(--color-slate-veil)] hover:border-[var(--color-control-border)]'
                    }`}
                  >
                    {sec === 0 ? 'Mati' : `${sec} dtk`}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs text-[var(--color-slate-veil)] mt-1.5">
              {warningSeconds > 0
                ? `Bunyi peringatan akan berbunyi ${warningSeconds} detik sebelum waktu habis, diikuti hitungan mundur.`
                : 'Pengingat sebelum waktu habis dimatikan.'}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
