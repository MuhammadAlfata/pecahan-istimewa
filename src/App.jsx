import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import AuthForm from './components/AuthForm';
import DivisibilityMode from './components/DivisibilityMode';
import DuelMode from './components/DuelMode';
import FractionsTopic from './components/FractionsTopic';
import LeaderboardView from './components/LeaderboardView';
import Modal from './components/Modal';
import PomodoroTool from './components/PomodoroTool';
import PracticeMenu from './components/PracticeMenu';
import ReportView from './components/ReportView';
import Shell from './components/Shell';
import SpecialNumbersMode from './components/SpecialNumbersMode';
import SpeedMath from './components/SpeedMath';
import { fetchAuthUser, loginUser, logoutUser, registerUser } from './lib/api';
import { LanguageProvider } from './lib/i18n';
import { SmoothScrollProvider, useSmoothScroll } from './lib/motion';
import { addActiveStudyMs } from './lib/studyTime';

const TeacherView = lazy(() => import('./components/TeacherView'));

function getInitialTabFromPath() {
  const path = window.location.pathname.toLowerCase();
  if (path.startsWith('/pomodoro')) return 'pomodoro';
  if (path.startsWith('/peringkat')) return 'peringkat';
  if (path.startsWith('/rapor') || path.includes('admin.html')) return 'rapor';
  if (path.startsWith('/guru')) return 'guru';
  return 'latihan';
}

function getPathForTab(tab) {
  if (tab === 'pomodoro') return '/pomodoro';
  if (tab === 'peringkat') return '/peringkat';
  if (tab === 'rapor') return '/rapor';
  if (tab === 'guru') return '/guru';
  return '/';
}

function StudioRoutes() {
  const { scrollToTop, prefersReducedMotion } = useSmoothScroll();
  const [activeTab, setActiveTab] = useState(getInitialTabFromPath);
  const [activeTopic, setActiveTopic] = useState(null); // null | 'fractions' | 'speedMath' | 'divisibility'
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState('');
  const authVersion = useRef(0);
  useEffect(() => {
    let active = true;
    const version = authVersion.current;
    fetchAuthUser().then(({ user: current }) => {
      if (active && version === authVersion.current) setUser(current);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const [authModal, setAuthModal] = useState({ open: false, mode: 'login' });

  // Catat durasi aktif belajar di aplikasi (hanya saat tab aktif/terlihat)
  useEffect(() => {
    const userId = user?._id || 'guest';
    let lastTick = Date.now();

    const flush = () => {
      const now = Date.now();
      const delta = now - lastTick;
      lastTick = now;
      if (document.visibilityState === 'visible' && delta > 0 && delta <= 60000) {
        addActiveStudyMs(userId, delta);
      }
    };

    const interval = setInterval(flush, 10000);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
      else lastTick = Date.now();
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('beforeunload', flush);

    return () => {
      flush();
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('beforeunload', flush);
    };
  }, [user?._id]);

  useEffect(() => {
    const onPopState = () => {
      setActiveTab(getInitialTabFromPath());
      setActiveTopic(null);
      scrollToTop();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [scrollToTop]);

  const handleSelectTab = (tab) => {
    setActiveTab(tab);
    setActiveTopic(null);
    const nextPath = getPathForTab(tab);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    scrollToTop();
  };

  const handleSelectTopic = (topicId) => {
    setActiveTopic(topicId);
    scrollToTop();
  };

  const saveAuthenticatedUser = (u) => {
    authVersion.current += 1;
    setUser(u);
    setAuthError('');
    setAuthModal((prev) => ({ ...prev, open: false }));
  };

  const handleLogin = async ({ username, password }) => {
    const data = await loginUser({ username, password });
    if (data.user) saveAuthenticatedUser(data.user);
  };

  const handleRegister = async ({ nama, username, password }) => {
    const data = await registerUser({ nama, username, password });
    if (data.user) saveAuthenticatedUser(data.user);
  };

  const handleLogout = async () => {
    setAuthError('');
    try {
      await logoutUser();
      authVersion.current += 1;
      setUser(null);
    } catch (error) {
      setAuthError(error.message);
    }
  };

  const openLogin = () => setAuthModal({ open: true, mode: 'login' });

  const viewKey = activeTab === 'latihan' ? `latihan-${activeTopic || 'menu'}` : activeTab;

  const renderContent = () => {
    if (activeTab === 'pomodoro') {
      return <PomodoroTool />;
    }
    if (activeTab === 'peringkat') {
      return <LeaderboardView user={user} onLogin={openLogin} onProfile={setUser} />;
    }
    if (activeTab === 'rapor') {
      return (
        <ReportView
          user={user}
          onOpenLogin={() => setAuthModal({ open: true, mode: 'login' })}
          onStartPractice={() => {
            handleSelectTab('latihan');
            setActiveTopic('fractions');
          }}
        />
      );
    }
    if (activeTab === 'guru') {
      return (
        <Suspense fallback={<p role="status">Memuat dashboard…</p>}>
          <TeacherView key={user?._id ?? 'visitor'} user={user} onLogin={openLogin} />
        </Suspense>
      );
    }

    if (activeTopic === 'duel') {
      return <DuelMode user={user} onBack={() => handleSelectTopic(null)} />;
    }
    if (activeTopic === 'specialNumbers') {
      return <SpecialNumbersMode user={user} onBack={() => handleSelectTopic(null)} />;
    }

    if (activeTopic) {
      const Topic = { fractions: FractionsTopic, speedMath: SpeedMath, divisibility: DivisibilityMode }[activeTopic];
      const category = activeTopic === 'speedMath' ? 'speed' : activeTopic;
      return (
        <div className="space-y-4">
          <div className="mx-auto flex max-w-2xl justify-end">
            <a href={`/peringkat?kategori=${category}`} className="qz-btn-utility px-4 py-2 text-sm">Ranked Challenge</a>
          </div>
          <Topic user={user} onBack={() => handleSelectTopic(null)} />
        </div>
      );
    }

    return (
      <PracticeMenu
        user={user}
        onOpenAuth={(mode = 'login') => setAuthModal({ open: true, mode })}
        onLogout={handleLogout}
        onSelectTopic={handleSelectTopic}
        onOpenReport={() => handleSelectTab('rapor')}
        onOpenLeaderboard={() => handleSelectTab('peringkat')}
      />
    );
  };

  return (
    <Shell
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      user={user}
      onLogout={handleLogout}
      onOpenLogin={() => setAuthModal({ open: true, mode: 'login' })}
    >
      {authError && <p role="alert" className="mb-4 text-sm text-[var(--color-wrong)]">{authError}</p>}
      <AnimatePresence mode="wait">
        <motion.div
          key={viewKey}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          {renderContent()}
        </motion.div>
      </AnimatePresence>

      <Modal
        isOpen={authModal.open}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        title="Akun Math Master"
        maxWidth="max-w-md"
      >
        <AuthForm
          key={authModal.mode}
          initialMode={authModal.mode}
          layoutId="modal-auth-tabs"
          onLogin={handleLogin}
          onRegister={handleRegister}
        />
      </Modal>
    </Shell>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <SmoothScrollProvider>
        <StudioRoutes />
      </SmoothScrollProvider>
    </LanguageProvider>
  );
}
