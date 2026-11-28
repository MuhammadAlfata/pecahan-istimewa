import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SegmentedControl, useSmoothScroll } from '../lib/motion';
import { IconBack } from './Icons';
import QuizFractions from './QuizFractions';
import StudyFractions from './StudyFractions';

export default function FractionsTopic({ user, onBack }) {
  const { prefersReducedMotion } = useSmoothScroll();
  const [subMode, setSubMode] = useState('belajar'); // 'belajar' | 'latihan' | 'ujian'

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
            Pecahan Istimewa
          </h1>
        </div>

        <SegmentedControl
          ariaLabel="Mode pecahan istimewa"
          layoutId="fractions-topic-tabs"
          value={subMode}
          onChange={setSubMode}
          options={[
            { id: 'belajar', label: 'Belajar' },
            { id: 'ujian', label: 'Ujian' },
          ]}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={subMode}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          {subMode === 'belajar' ? (
            <StudyFractions embedded onBack={onBack} />
          ) : (
            <QuizFractions
              key={subMode}
              user={user}
              embedded
              examMode={true}
              onBack={onBack}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
