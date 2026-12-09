import { motion } from 'motion/react';
import { useSmoothScroll } from '../lib/motion';
import { IconClock, IconPractice, IconRank, IconReport, IconTeacher } from './Icons';

const NAV_ITEMS = [
  { id: 'latihan', label: 'Latihan', icon: IconPractice },
  { id: 'pomodoro', label: 'Pomodoro', icon: IconClock },
  { id: 'peringkat', label: 'Peringkat', icon: IconRank },
  { id: 'rapor', label: 'Rapor', icon: IconReport },
  { id: 'guru', label: 'Guru', icon: IconTeacher },
];

export default function Shell({ activeTab, onSelectTab, user, onLogout, onOpenLogin, children }) {
  const { prefersReducedMotion } = useSmoothScroll();

  const spring = prefersReducedMotion
    ? { duration: 0.01 }
    : { type: 'spring', stiffness: 460, damping: 36 };

  return (
    <div className="min-h-dvh bg-[var(--color-chalk-canvas)] text-[var(--color-ink-charcoal)] flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-[200px] focus:bg-[var(--color-iris-bolt)] focus:text-white focus:font-semibold"
      >
        Lewati ke konten utama
      </a>

      {/* Quizlet Top Navigation Bar (#ffffff, height 56px, subtle shadow, centered 1200px) */}
      <header className="sticky top-0 z-30 h-14 bg-[var(--color-paper-white)] shadow-[var(--shadow-md)] border-b border-[var(--color-mist-border)]/60">
        <div className="max-w-[1200px] h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectTab('latihan')}
            className="min-h-[44px] inline-flex items-center gap-2.5 text-left"
          >
            <img
              src="/favicon.ico"
              alt=""
              aria-hidden="true"
              className="w-8 h-8 rounded-[8px] object-contain shrink-0"
            />
            <span className="text-lg sm:text-xl font-bold tracking-tight text-[var(--color-iris-bolt)]">
              Math Master
            </span>
          </button>

          {/* Desktop Center Nav Tabs */}
          <nav className="hidden md:flex items-center h-full gap-1" aria-label="Navigasi utama">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-full px-4 inline-flex items-center gap-2 text-sm transition-colors ${isActive
                      ? 'font-semibold text-[var(--color-iris-bolt)]'
                      : 'font-normal text-[var(--color-ink-charcoal)] hover:text-[var(--color-iris-bolt)]'
                    }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="desktop-top-underline"
                      transition={spring}
                      className="absolute bottom-0 inset-x-2 h-[3px] rounded-t-full bg-[var(--color-iris-bolt)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right User / Auth Action */}
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <span className="hidden sm:inline-block text-sm text-[var(--color-slate-veil)] max-w-[150px] truncate">
                  Halo, <strong className="font-semibold text-[var(--color-ink-charcoal)]">{user.nama}</strong>
                </span>
                <button
                  type="button"
                  onClick={onLogout}
                  className="min-h-[40px] px-3 text-sm font-normal text-[var(--color-iris-bolt)] hover:underline"
                >
                  Keluar
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="qz-btn-pill min-h-[40px] px-5 py-2 text-sm"
              >
                Masuk
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Rail (max-w 1200px, bottom padding for mobile nav) */}
      <main
        id="main-content"
        className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 pt-6 pb-24 md:py-8"
      >
        {children}
      </main>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Navigasi bawah"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--color-paper-white)] border-t border-[var(--color-mist-border)] shadow-[var(--shadow-md)] pb-[env(safe-area-inset-bottom)]"
      >
          <ul className="grid grid-cols-5 h-16 px-1.5 py-1.5 gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <li key={item.id} className="h-full">
                  <button
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full h-full rounded-[8px] flex flex-col items-center justify-center gap-0.5 text-xs relative z-0 transition-colors ${isActive
                        ? 'text-[var(--color-iris-bolt)] font-semibold'
                        : 'text-[var(--color-slate-veil)] font-normal hover:text-[var(--color-ink-charcoal)]'
                      }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="mobile-bottom-pill"
                        transition={spring}
                        className="absolute inset-0 rounded-[8px] bg-[var(--color-lilac-wash)] -z-10"
                        aria-hidden="true"
                      />
                    )}
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
      </nav>
    </div>
  );
}
