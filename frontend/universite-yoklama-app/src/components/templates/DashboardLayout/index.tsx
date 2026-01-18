'use client';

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

const pageTransition = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
  transition: { duration: 0.2 },
};

export function DashboardLayout() {
  const { isCollapsed } = useSidebar();
  const isMobile = useIsMobile();
  const location = useLocation();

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
        <AnimatePresence mode="wait">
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
