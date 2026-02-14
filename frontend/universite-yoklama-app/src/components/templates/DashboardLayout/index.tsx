'use client';

import { useEffect, useRef, useCallback } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/utils/cn';
import { Sidebar } from '@/components/organisms/Sidebar';
import { Header } from '@/components/organisms/Header';
import { MobileNav } from '@/components/organisms/MobileNav';
import { AuthNavigationBridge } from '@/components/auth/AuthNavigationBridge';
import { SidebarRouteSync } from '@/components/layout/SidebarRouteSync';
import { useSidebar } from '@/contexts/SidebarContext';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { useAuth } from '@/contexts/AuthContext';
import { STORAGE_KEYS, TOKEN_CONFIG } from '@/utils/constants';

const pageTransition = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.15 },
};

export function DashboardLayout() {
  const { isCollapsed } = useSidebar();
  const isMobile = useIsMobile();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  // Sayfa geçişinde scroll'u en üste sıfırla
  // behavior: 'instant' → CSS scroll-behavior: smooth'u override eder
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  // ── Activity-based session tracking ────────────────────────────────────
  // Kullanıcı aktif olduğu sürece TOKEN_EXPIRES_AT'ı ileriye taşı
  // Böylece AuthContext.checkSessionExpiry sadece gerçek inaktivitede tetiklenir
  const throttleRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleActivity = useCallback(() => {
    if (!isAuthenticated) return;
    if (throttleRef.current) return; // Throttle: 30 saniyede bir güncelle

    throttleRef.current = setTimeout(() => {
      throttleRef.current = null;
    }, 30_000);

    const newExpiresAt = Date.now() + TOKEN_CONFIG.INACTIVITY_TIMEOUT_MS;
    localStorage.setItem(STORAGE_KEYS.TOKEN_EXPIRES_AT, String(newExpiresAt));
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const events = ['mousedown', 'mousemove', 'keypress', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach((event) => window.addEventListener(event, handleActivity, { passive: true }));

    return () => {
      events.forEach((event) => window.removeEventListener(event, handleActivity));
      if (throttleRef.current) {
        clearTimeout(throttleRef.current);
        throttleRef.current = null;
      }
    };
  }, [isAuthenticated, handleActivity]);

  return (
    <div className="min-h-screen bg-mtu-gray-50 dark:bg-mtu-navy-950">
      {/* Auth Navigation Bridge */}
      <AuthNavigationBridge />

      {/* Route change listener for mobile sidebar */}
      <SidebarRouteSync />

      {/* Sidebar */}
      <Sidebar />

      {/* Header */}
      <Header />

      {/* Main Content */}
      <main
        className={cn(
          'pt-16 min-h-screen transition-all duration-300',
          // Adjust for sidebar
          isMobile ? 'pl-0' : isCollapsed ? 'pl-20' : 'pl-[280px]',
          // Add bottom padding for mobile nav
          isMobile && 'pb-20'
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            initial="initial"
            animate="animate"
            exit="exit"
            variants={pageTransition}
            className="p-4 md:p-6"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile Bottom Navigation */}
      {isMobile && <MobileNav />}
    </div>
  );
}
