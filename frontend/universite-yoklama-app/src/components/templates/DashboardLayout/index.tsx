'use client';


import { useEffect, useRef, useCallback } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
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
    <div className="min-h-screen bg-gradient-to-br from-mtu-gray-50 via-white to-mtu-turquoise-50/30 dark:from-mtu-navy-950 dark:via-mtu-navy-950 dark:to-mtu-navy-900 relative">
      {/* Ambient background shapes for glassmorphism depth */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute -top-[40%] -right-[20%] w-[800px] h-[800px] bg-mtu-turquoise-200/20 dark:bg-mtu-turquoise-500/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-[30%] -left-[15%] w-[600px] h-[600px] bg-mtu-gold-200/15 dark:bg-mtu-gold-500/3 rounded-full blur-3xl" />
        <div className="absolute top-[40%] right-[30%] w-[400px] h-[400px] bg-mtu-navy-200/10 dark:bg-mtu-navy-500/3 rounded-full blur-3xl" />
      </div>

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
        <div className="p-4 md:p-6">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      {isMobile && <MobileNav />}
    </div>
  );
}
