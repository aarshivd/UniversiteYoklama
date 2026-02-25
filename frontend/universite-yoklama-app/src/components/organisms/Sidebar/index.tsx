'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useAuth } from '@/contexts/AuthContext';
import { useSidebar } from '@/contexts/SidebarContext';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { getNavigationByRole } from '@/utils/navigation';
import { SidebarHeader } from './SidebarHeader';
import { SidebarNav } from './SidebarNav';
import type { UserRole } from '@/utils/constants';

export function Sidebar() {
  const { user } = useAuth();
  const { isCollapsed, isMobileOpen, toggleCollapsed, setMobileOpen, setHovered } =
    useSidebar();
  const isDesktop = useIsDesktop();

  // Show mobile drawer on all non-desktop screens (< 1024px)
  // This aligns with Header's hamburger menu visibility
  const showMobileDrawer = !isDesktop;

  if (!user) return null;

  const navigation = getNavigationByRole(user.userType as UserRole);

  // Mobile/Tablet Sidebar (Drawer) - Shows on all screens < 1024px
  if (showMobileDrawer) {
    return (
      <>
        {/* Backdrop */}
        <AnimatePresence>
          {isMobileOpen && (
            <motion.div
              key="sidebar-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-55 lg:hidden"
            />
          )}
        </AnimatePresence>

        {/* Drawer */}
        <motion.aside
          initial={{ x: '-100%' }}
          animate={{ x: isMobileOpen ? 0 : '-100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className={cn(
            'fixed left-0 top-0 bottom-0 w-[280px] z-56',
            'bg-white/85 backdrop-blur-2xl dark:bg-mtu-navy-900/90 dark:backdrop-blur-2xl',
            'border-r border-white/60 dark:border-white/10',
            'shadow-[8px_0_32px_rgba(38,47,89,0.08)] dark:shadow-[8px_0_32px_rgba(0,0,0,0.3)]',
            'flex flex-col lg:hidden'
          )}
        >
          {/* Close Button */}
          <button
            onClick={() => setMobileOpen(false)}
            className="absolute top-4 right-4 p-2 rounded-lg bg-mtu-gray-100 dark:bg-white/10 text-mtu-navy-900 dark:text-white hover:bg-mtu-gray-200 dark:hover:bg-white/20 transition-colors"
            aria-label="Menüyü kapat"
          >
            <X className="h-5 w-5" />
          </button>

          <SidebarHeader isCollapsed={false} />
          <SidebarNav sections={navigation} isCollapsed={false} />
        </motion.aside>
      </>
    );
  }

  // Desktop Sidebar
  return (
    <motion.aside
      initial={false}
      animate={{ width: isCollapsed ? 80 : 280 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        'fixed left-0 top-0 h-screen z-40',
        'bg-white/70 backdrop-blur-xl dark:bg-mtu-navy-900/80 dark:backdrop-blur-xl',
        'border-r border-white/60 dark:border-white/10',
        'shadow-[4px_0_24px_rgba(38,47,89,0.04)] dark:shadow-[4px_0_24px_rgba(0,0,0,0.2)]',
        'flex flex-col',
        'hidden lg:flex'
      )}
    >
      <SidebarHeader isCollapsed={isCollapsed} />
      <SidebarNav sections={navigation} isCollapsed={isCollapsed} />

      {/* Toggle Button */}
      <button
        onClick={toggleCollapsed}
        className={cn(
          'absolute -right-3 top-20',
          'w-6 h-6 rounded-full',
          'bg-white/90 backdrop-blur-sm dark:bg-mtu-navy-800/90 border border-white/80 dark:border-white/20',
          'flex items-center justify-center',
          'text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-700',
          'transition-colors shadow-lg'
        )}
        aria-label={isCollapsed ? 'Menüyü genişlet' : 'Menüyü daralt'}
      >
        {isCollapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
      </button>
    </motion.aside>
  );
}

// Export individual components for flexibility
export { SidebarHeader } from './SidebarHeader';
export { SidebarNav } from './SidebarNav';
