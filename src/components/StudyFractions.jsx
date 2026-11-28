import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion } from 'motion/react';
import { DENOMINATORS, FRACTIONS, formatTime } from '../data/mathData';
import { useSmoothScroll } from '../lib/motion';
import { IconBack, IconClock, IconNext, IconSliders, IconTable } from './Icons';
import Modal from './Modal';

export default function StudyFractions({ embedded = false, onBack }) {
  const { prefersReducedMotion } = useSmoothScroll();
  const [selectedDenoms, setSelectedDenoms] = useState(['all']);
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [activePanel, setActivePanel] = useState(null);
  const [durationMs, setDurationMs] = useState(null);
  const [displayTime, setDisplayTime] = useState('00:00');
  const [isTableOpen, setIsTableOpen] = useState(false);

  const touchStartX = useRef(null);
  const flipperRef = useRef(null);
  const slideWrapRef = useRef(null);

  const cards = useMemo(() => {
    if (selectedDenoms.includes('all')) return FRACTIONS;
    return FRACTIONS.filter((item) => selectedDenoms.includes(item.den));
  }, [selectedDenoms]);

  const safeIndex = cards.length ? ((cardIndex % cards.length) + cards.length) % cards.length : 0;
  const currentCard = cards[safeIndex] || FRACTIONS[0];
  const progressPct = cards.length ? Math.round(((safeIndex + 1) / cards.length) * 100) : 100;

  useEffect(() => {
    if (!flipperRef.current) return;
    gsap.to(flipperRef.current, {
      rotateY: isFlipped ? 180 : 0,
      duration: prefersReducedMotion ? 0.01 : 0.46,
      ease: 'expo.out',
    });
  }, [isFlipped, prefersReducedMotion]);

  useEffect(() => {
    const start = Date.now();
    const end = durationMs ? start + durationMs : null;
    setDisplayTime(end ? formatTime(durationMs) : '00:00');

    const interval = setInterval(() => {
      if (end) {
        const remaining = Math.max(0, end - Date.now());
        setDisplayTime(formatTime(remaining));
        if (remaining === 0) clearInterval(interval);
      } else {
        setDisplayTime(formatTime(Date.now() - start));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [durationMs]);

  const animateSlide = (dir) => {
    if (prefersReducedMotion || !slideWrapRef.current) return;
    gsap.fromTo(
      slideWrapRef.current,
      { x: dir * 20, opacity: 0.75 },
      { x: 0, opacity: 1, duration: 0.28, ease: 'power3.out', clearProps: 'transform' }
    );
  };

  const goPrev = () => {
    setIsFlipped(false);
    setCardIndex((prev) => (prev - 1 + cards.length) % cards.length);
    animateSlide(-1);
  };

  const goNext = () => {
    setIsFlipped(false);
    setCardIndex((prev) => (prev + 1) % cards.length);
    animateSlide(1);
  };

  const toggleDenom = (val) => {
    setIsFlipped(false);
    setCardIndex(0);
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

  const filterLabel = selectedDenoms.includes('all')
    ? 'Semua penyebut'
    : selectedDenoms.length <= 2
      ? `Penyebut ${[...selectedDenoms].sort((a, b) => Number(a) - Number(b)).join(', ')}`
      : `${selectedDenoms.length} penyebut`;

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
            {cards.length} kartu pecahan aktif
          </span>
        )}

        <div className="flex items-center gap-2">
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
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 w-full rounded-[200px] bg-[var(--color-mist-border)] overflow-hidden">
        <div
          className="h-full bg-[var(--color-iris-bolt)] transition-all duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <AnimatePresence mode="wait">
        {activePanel === 'timer' && (
          <motion.div
            key="timer-panel"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="qz-card p-5 space-y-3"
          >
            <p className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
              Pilih durasi belajar
            </p>
            <div className="flex flex-wrap gap-2">
              {[1, 10, 15, 30, 0].map((min) => {
                const active = (min === 0 && durationMs === null) || durationMs === min * 60000;
                return (
                  <button
                    key={min}
                    type="button"
                    onClick={() => {
                      setDurationMs(min > 0 ? min * 60000 : null);
                      setActivePanel(null);
                    }}
                    className={`min-h-[40px] px-4 text-xs sm:text-sm ${
                      active ? 'qz-btn-pill' : 'qz-btn-utility'
                    }`}
                  >
                    {min === 0 ? 'Tanpa batas' : `${min} menit`}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {activePanel === 'filter' && (
          <motion.div
            key="filter-panel"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="qz-card p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                Pilih penyebut pecahan
              </p>
              <span className="text-xs text-[var(--color-slate-veil)]">Bisa pilih banyak</span>
            </div>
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
              {DENOMINATORS.map((d) => {
                const active = selectedDenoms.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDenom(d)}
                    aria-pressed={active}
                    className={`min-h-[40px] px-4 text-xs sm:text-sm ${
                      active ? 'qz-btn-pill' : 'qz-btn-utility'
                    }`}
                  >
                    Penyebut {d}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quizlet Flashcard Stage */}
      <div
        ref={slideWrapRef}
        className="card-scene h-72 sm:h-88 w-full"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const diff = e.changedTouches[0].clientX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(diff) < 45) return;
          if (diff > 0) goPrev();
          else goNext();
        }}
      >
        <button
          type="button"
          onClick={() => setIsFlipped((f) => !f)}
          aria-pressed={isFlipped}
          aria-label={
            isFlipped
              ? `Hasil dari ${currentCard.fraction} adalah ${currentCard.decimalDisplay} atau ${currentCard.percentDisplay}. Ketuk untuk melihat pecahan.`
              : `Kartu pecahan ${currentCard.fraction}. Ketuk untuk melihat nilai desimal dan persen.`
          }
          className="w-full h-full text-left block rounded-[16px] focus-visible:outline-offset-4"
        >
          <div ref={flipperRef} className="card-flipper">
            <div className="card-face bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] rounded-[16px] shadow-[var(--shadow-md)] flex flex-col items-center justify-between p-6 sm:p-8">
              <div className="w-full flex items-center justify-between text-xs text-[var(--color-slate-veil)]">
                <span>Istilah (Pecahan)</span>
                <span>Penyebut {currentCard.den}</span>
              </div>

              <div className="font-math flex flex-col items-center leading-none">
                <span className="text-5xl sm:text-6xl font-bold text-[var(--color-ink-charcoal)] pb-2">
                  {currentCard.num}
                </span>
                <span
                  className="w-16 h-[3px] rounded-full bg-[var(--color-ink-charcoal)]"
                  aria-hidden="true"
                />
                <span className="text-5xl sm:text-6xl font-bold text-[var(--color-ink-charcoal)] pt-2">
                  {currentCard.den}
                </span>
              </div>

              <span className="text-xs text-[var(--color-slate-veil)]">
                Klik atau ketuk kartu untuk membalik
              </span>
            </div>

            <div className="card-face card-face-back bg-[var(--color-paper-white)] border-2 border-[var(--color-iris-bolt)] rounded-[16px] shadow-[var(--shadow-md)] flex flex-col items-center justify-between p-6 sm:p-8">
              <div className="w-full flex items-center justify-between text-xs text-[var(--color-iris-bolt)] font-semibold">
                <span>Definisi (Desimal &amp; Persen)</span>
                <span className="font-math">{currentCard.fraction}</span>
              </div>

              <div className="font-math text-center space-y-2">
                <p className="text-4xl sm:text-6xl font-bold text-[var(--color-ink-charcoal)]">
                  {currentCard.decimalDisplay}
                </p>
                <p className="text-2xl sm:text-3xl font-semibold text-[var(--color-iris-bolt)]">
                  {currentCard.percentDisplay}
                </p>
              </div>

              <span className="text-xs text-[var(--color-slate-veil)]">
                Ketuk lagi untuk kembali ke pecahan
              </span>
            </div>
          </div>
        </button>
      </div>

      {/* Circular Carousel Controls */}
      <div className="flex items-center justify-center gap-6 py-1">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Kartu sebelumnya"
          className="qz-circle-arrow"
        >
          <IconBack className="w-5 h-5" />
        </button>

        <span className="tabular-nums text-base font-semibold text-[var(--color-slate-veil)] min-w-[72px] text-center">
          {safeIndex + 1} / {cards.length}
        </span>

        <button
          type="button"
          onClick={goNext}
          aria-label="Kartu selanjutnya"
          className="qz-circle-arrow"
        >
          <IconNext className="w-5 h-5" />
        </button>
      </div>

      <div className="pt-2 flex justify-center">
        <button
          type="button"
          onClick={() => setIsTableOpen(true)}
          className="qz-btn-pill-outline min-h-[44px] px-6 py-2.5 text-sm inline-flex items-center gap-2"
        >
          <IconTable className="w-4 h-4" />
          <span>Lihat Tabel Semua Pecahan ({FRACTIONS.length})</span>
        </button>
      </div>

      <Modal
        isOpen={isTableOpen}
        onClose={() => setIsTableOpen(false)}
        title="Daftar Semua Istilah Pecahan"
      >
        <div className="overflow-x-auto -mx-6 -my-6">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[var(--color-chalk-canvas)] border-b border-[var(--color-mist-border)] text-xs font-semibold text-[var(--color-slate-veil)]">
                <th scope="col" className="py-3 px-6">Pecahan</th>
                <th scope="col" className="py-3 px-6">Desimal</th>
                <th scope="col" className="py-3 px-6">Persen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-mist-border)] font-math">
              {FRACTIONS.map((item) => (
                <tr key={item.fraction} className="hover:bg-[var(--color-chalk-canvas)]">
                  <td className="py-3.5 px-6 font-bold text-base text-[var(--color-ink-charcoal)]">
                    {item.fraction}
                  </td>
                  <td className="py-3.5 px-6 text-base text-[var(--color-deep-indigo)]">
                    {item.decimalDisplay}
                  </td>
                  <td className="py-3.5 px-6 font-semibold text-base text-[var(--color-iris-bolt)]">
                    {item.percentDisplay}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
}
