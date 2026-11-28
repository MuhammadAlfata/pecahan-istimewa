import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import AuthForm from './components/AuthForm';
import DivisibilityMode from './components/DivisibilityMode';
import FractionsTopic from './components/FractionsTopic';
import LeaderboardView from './components/LeaderboardView';
import Modal from './components/Modal';
import PracticeMenu from './components/PracticeMenu';
import ReportView from './components/ReportView';
import Shell from './components/Shell';
import SpeedMath from './components/SpeedMath';
import { loginUser, registerUser } from './lib/api';
import { SmoothScrollProvider, useSmoothScroll } from './lib/motion';

function getInitialTabFromPath() {
  const path = window.location.pathname.toLowerCase();
  if (path.startsWith('/peringkat')) return 'peringkat';
  if (path.startsWith('/rapor') || path.includes('admin.html')) return 'rapor';
  if (path.startsWith('/guru')) return 'guru';
  return 'latihan';
}

function getPathForTab(tab) {
  if (tab === 'peringkat') return '/peringkat';
  if (tab === 'rapor') return '/rapor';
  if (tab === 'guru') return '/guru';
  return '/';
}

function StudioRoutes() {
  const { scrollToTop, prefersReducedMotion } = useSmoothScroll();
  const [activeTab, setActiveTab] = useState(getInitialTabFromPath);
  const [activeTopic, setActiveTopic] = useState(null); // null | 'fractions' | 'speedMath' | 'divisibility'
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('mathMasterUser');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [authModal, setAuthModal] = useState({ open: false, mode: 'login' });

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
    setUser(u);
    localStorage.setItem('mathMasterUser', JSON.stringify(u));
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

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('mathMasterUser');
  };

  const viewKey = activeTab === 'latihan' ? `latihan-${activeTopic || 'menu'}` : activeTab;

  const renderContent = () => {
    if (activeTab === 'peringkat') {
      return <LeaderboardView onStartPractice={() => handleSelectTab('latihan')} />;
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
      return <TeacherView />;
    }

    if (activeTopic === 'fractions') {
      return <FractionsTopic user={user} onBack={() => handleSelectTopic(null)} />;
    }
    if (activeTopic === 'speedMath') {
      return <SpeedMath user={user} onBack={() => handleSelectTopic(null)} />;
    }
    if (activeTopic === 'divisibility') {
      return <DivisibilityMode user={user} onBack={() => handleSelectTopic(null)} />;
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
    <SmoothScrollProvider>
      <StudioRoutes />
    </SmoothScrollProvider>
  );
}
