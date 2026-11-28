import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import Lenis from 'lenis';
import { motion, useReducedMotion } from 'motion/react';

const SmoothScrollContext = createContext({
  scrollToTop: () => window.scrollTo({ top: 0, behavior: 'auto' }),
  setScrollLocked: () => {},
  prefersReducedMotion: false,
});

export function SmoothScrollProvider({ children }) {
  const prefersReduced = useReducedMotion();
  const lenisRef = useRef(null);

  useEffect(() => {
    if (prefersReduced) {
      lenisRef.current = null;
      return undefined;
    }

    const lenis = new Lenis({
      duration: 1.0,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
    });
    lenisRef.current = lenis;

    const update = (time) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(update);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [prefersReduced]);

  const scrollToTop = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const setScrollLocked = useCallback((locked) => {
    if (!lenisRef.current) return;
    if (locked) lenisRef.current.stop();
    else lenisRef.current.start();
  }, []);

  const value = useMemo(
    () => ({
      scrollToTop,
      setScrollLocked,
      prefersReducedMotion: Boolean(prefersReduced),
    }),
    [scrollToTop, setScrollLocked, prefersReduced]
  );

  return (
    <SmoothScrollContext.Provider value={value}>
      {children}
    </SmoothScrollContext.Provider>
  );
}

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}

export function AnimatedNumber({ value, suffix = '', className = '' }) {
  const { prefersReducedMotion } = useSmoothScroll();
  const [display, setDisplay] = useState(value);
  const objRef = useRef({ val: Number(value) || 0 });

  useEffect(() => {
    const target = Number(value) || 0;
    if (prefersReducedMotion) {
      objRef.current.val = target;
      setDisplay(target);
      return undefined;
    }

    const tween = gsap.to(objRef.current, {
      val: target,
      duration: 0.45,
      ease: 'power3.out',
      onUpdate: () => {
        setDisplay(Math.round(objRef.current.val));
      },
    });

    return () => tween.kill();
  }, [value, prefersReducedMotion]);

  return (
    <span className={`tabular-nums ${className}`}>
      {display}
      {suffix}
    </span>
  );
}

export function SegmentedControl({ options, value, onChange, layoutId, ariaLabel }) {
  const { prefersReducedMotion } = useSmoothScroll();

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex flex-wrap p-1 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] gap-1"
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={`relative min-h-[40px] px-3.5 py-1.5 rounded-[4px] text-xs sm:text-sm font-semibold transition-colors z-0 ${
              active
                ? 'text-white'
                : 'text-[var(--color-slate-veil)] hover:text-[var(--color-ink-charcoal)]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={
                  prefersReducedMotion
                    ? { duration: 0.01 }
                    : { type: 'spring', stiffness: 460, damping: 34 }
                }
                className="absolute inset-0 rounded-[4px] bg-[var(--color-iris-bolt)] -z-10"
                aria-hidden="true"
              />
            )}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
