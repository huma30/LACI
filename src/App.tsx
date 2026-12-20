import React, { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AdminLoginPage } from './components/admin/AdminLoginPage';
import { AdminPanelLayout } from './components/admin/AdminPanelLayout';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { SplashScreen } from './components/common/SplashScreen';
import { PosLayout } from './components/pos/PosLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { canAccessAdminPanel } from './utils/authHelpers';

const AppRouter: React.FC = () => {
  const {
    isLoading,
    isAuthReady,
    isLoginOpen,
    pendingVerificationEmail,
    adminProfile,
    currentUser,
    isFreeAccess,
  } = useAuth();
  const [activeView, setActiveView] = useState<'POS' | 'ADMIN'>('POS');
  const [showIntroSplash, setShowIntroSplash] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return false;
    }
    return true;
  });

  useEffect(() => {
    if (!showIntroSplash) return;
    const timer = window.setTimeout(() => {
      setShowIntroSplash(false);
    }, 1850);
    return () => window.clearTimeout(timer);
  }, [showIntroSplash]);

  const isAuthenticatedStaff = Boolean(
    currentUser && currentUser.emailVerified && adminProfile?.isActive
  );
  const canUseApp = isAuthenticatedStaff || isFreeAccess;
  const canOpenAdmin = canAccessAdminPanel(adminProfile, isFreeAccess);

  useEffect(() => {
    if (!canOpenAdmin && activeView === 'ADMIN') {
      setActiveView('POS');
    }
  }, [canOpenAdmin, activeView]);

  const showingSplash = isLoading || !isAuthReady || showIntroSplash;
  const showingLogin = !canUseApp || isLoginOpen || Boolean(pendingVerificationEmail);

  const activeScreenKey = showingLogin
    ? 'view-login'
    : activeView === 'ADMIN' && canOpenAdmin
      ? 'view-admin'
      : 'view-pos';

  return (
    <div className="min-h-dvh w-full bg-[#0A0A0C] text-[#F5F5F7] relative">
      <AnimatePresence>
        {showingSplash && (
          <motion.div
            key="view-splash-overlay"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[100] bg-[#0A0A0C]"
          >
            <SplashScreen />
          </motion.div>
        )}
      </AnimatePresence>

      {!showingSplash && (
        <motion.div
          key={activeScreenKey}
          initial={{ opacity: 0.92, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="min-h-dvh bg-[#0A0A0C]"
        >
          {showingLogin ? (
            <AdminLoginPage />
          ) : activeView === 'ADMIN' && canOpenAdmin ? (
            <AdminPanelLayout onBackToPos={() => setActiveView('POS')} />
          ) : (
            <PosLayout onOpenAdmin={canOpenAdmin ? () => setActiveView('ADMIN') : undefined} />
          )}
        </motion.div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
