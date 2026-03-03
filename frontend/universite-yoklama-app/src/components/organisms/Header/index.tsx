'use client';

import { Menu, Sun, Moon } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useTheme } from '@/contexts/ThemeContext';
import { useSidebar } from '@/contexts/SidebarContext';
import { useIsMobile, useIsDesktop } from '@/hooks/useMediaQuery';
import { HeaderSearch } from './HeaderSearch';
import { HeaderNotifications } from './HeaderNotifications';
import { HeaderProfile } from './HeaderProfile';

export function Header() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { isCollapsed, setMobileOpen } = useSidebar();
  const isMobile = useIsMobile();
  const isDesktop = useIsDesktop();

  // Show mobile menu on all non-desktop screens (< 1024px)
  // This aligns with sidebar's lg:hidden breakpoint
  const showMobileMenu = !isDesktop;

  return (
    <header
      className={cn(
        'fixed top-0 right-0 h-16 z-50',
        'bg-gradient-to-r from-white/90 via-mtu-gold-50/20 to-mtu-navy-50/60 dark:from-mtu-navy-900/90 dark:via-mtu-navy-900/90 dark:to-mtu-navy-950/90',
        'backdrop-blur-2xl saturate-150 border-b border-mtu-gold-200/25 dark:border-white/10',
        'shadow-[0_2px_16px_rgba(38,47,89,0.08)] dark:shadow-[0_2px_16px_rgba(0,0,0,0.2)]',
        'transition-all duration-300',
        // Dynamic left margin based on sidebar state (use showMobileMenu for lg breakpoint alignment)
        showMobileMenu ? 'left-0' : isCollapsed ? 'left-20' : 'left-[280px]'
      )}
    >
      <div className="h-full px-4 md:px-6 flex items-center justify-between gap-4">
        {/* Left Section */}
        <div className="flex items-center gap-4 flex-1 min-w-0">
          {/* Mobile Menu Button - Show on all non-desktop screens (< 1024px) */}
          {showMobileMenu && (
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className={cn(
                'p-2 rounded-xl',
                'text-mtu-navy-600 dark:text-mtu-gray-300',
                'hover:bg-mtu-turquoise-50 hover:text-mtu-turquoise-600 dark:hover:bg-white/10',
                'transition-colors'
              )}
              aria-label="Menüyü aç"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}

          {/* Search - Hidden on mobile */}
          <div className="hidden sm:block flex-1 max-w-md">
            <HeaderSearch />
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-2">
          {/* Mobile Search Button - Visible only on mobile */}
          {isMobile && (
            <button
              type="button"
              onClick={() => {
                // TODO: Open mobile search modal
                console.log('Open mobile search');
              }}
              className={cn(
                'p-2 rounded-xl',
                'text-mtu-gray-600 dark:text-mtu-gray-300',
                'hover:bg-mtu-gray-100 dark:hover:bg-white/10',
                'transition-colors'
              )}
              aria-label="Ara"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </button>
          )}

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className={cn(
              'p-2 rounded-xl',
              'text-mtu-navy-600 dark:text-mtu-gray-300',
              'hover:bg-mtu-navy-50 hover:text-mtu-navy-700 dark:hover:bg-white/10',
              'transition-colors'
            )}
            aria-label={resolvedTheme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
            title={resolvedTheme === 'dark' ? 'Açık Tema' : 'Koyu Tema'}
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </button>

          {/* Notifications */}
          <HeaderNotifications />

          {/* Profile */}
          <HeaderProfile />
        </div>
      </div>
    </header>
  );
}

// Export sub-components for flexibility
export { HeaderSearch } from './HeaderSearch';
export { HeaderNotifications } from './HeaderNotifications';
export { HeaderProfile } from './HeaderProfile';
