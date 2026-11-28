import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useSmoothScroll } from '../lib/motion';
import { IconClose } from './Icons';

export default function Modal({ isOpen, onClose, title, children, maxWidth = 'max-w-lg' }) {
  const closeBtnRef = useRef(null);
  const dialogRef = useRef(null);
  const { setScrollLocked, prefersReducedMotion } = useSmoothScroll();

  const onCloseRef = useRef(onClose);
  const setScrollLockedRef = useRef(setScrollLocked);
  onCloseRef.current = onClose;
  setScrollLockedRef.current = setScrollLocked;

  useEffect(() => {
    setScrollLockedRef.current(isOpen);
    if (!isOpen) return undefined;

    const prevActive = document.activeElement;
    const focusTimer = setTimeout(() => {
      const firstInput = dialogRef.current?.querySelector(
        'input:not([type="hidden"]):not(:disabled), textarea:not(:disabled), select:not(:disabled)'
      );
      if (firstInput) {
        firstInput.focus();
      } else {
        closeBtnRef.current?.focus();
      }
    }, 30);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      setScrollLockedRef.current(false);
      window.removeEventListener('keydown', handleKeyDown);
      if (prevActive && typeof prevActive.focus === 'function') {
        prevActive.focus();
      }
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.08 : 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#282e3e]/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseRef.current();
          }}
        >
          <motion.div
            ref={dialogRef}
            data-lenis-prevent
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.98 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.1 }
                : { duration: 0.25, ease: [0.16, 1, 0.3, 1] }
            }
            className={`w-full ${maxWidth} bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] rounded-t-[16px] sm:rounded-[8px] shadow-[var(--shadow-md)] flex flex-col max-h-[86dvh] overflow-hidden`}
          >
            <div className="px-6 py-4 border-b border-[var(--color-mist-border)] flex items-center justify-between gap-3">
              <h2
                id="modal-dialog-title"
                className="text-lg font-semibold text-[var(--color-ink-charcoal)]"
              >
                {title}
              </h2>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => onCloseRef.current()}
                aria-label="Tutup dialog"
                className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-[4px] text-[var(--color-slate-veil)] hover:text-[var(--color-ink-charcoal)] hover:bg-[var(--color-chalk-canvas)] transition-colors"
              >
                <IconClose className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
