'use client';

import { Menu, Sun, Moon, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/utils/cn';
import { useTheme } from '@/contexts/ThemeContext';
import { useSidebar } from '@/contexts/SidebarContext';
import { useIsMobile, useIsDesktop } from '@/hooks/useMediaQuery';
import { useTranslation } from '@/hooks/useTranslation';
import { LANGUAGES, type Language } from '@/i18n/types';
import { ActionMenu, ActionMenuTrigger, ActionMenuContent, ActionMenuItem } from '@/components/atoms/ActionMenu';
import { HeaderSearch } from './HeaderSearch';
import { HeaderNotifications } from './HeaderNotifications';
import { HeaderProfile } from './HeaderProfile';

export function Header() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { isCollapsed, setMobileOpen } = useSidebar();
  const { language, setLanguage } = useTranslation();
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

          {/* Modern Theme Switch Toggle (BTK Akademi style) */}
          <button
            type="button"
            onClick={toggleTheme}
            className={cn(
              'relative inline-flex h-8 w-16 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-500',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mtu-turquoise-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-mtu-navy-900',
              'shadow-[inset_0_2px_4px_rgba(0,0,0,0.1)]',
              resolvedTheme === 'dark' 
                ? 'bg-mtu-navy-800 border-[1px] border-mtu-navy-700' 
                : 'bg-gradient-to-r from-sky-100 to-blue-50 border-[1px] border-blue-200 shadow-blue-100/50'
            )}
            aria-label={resolvedTheme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
            title={resolvedTheme === 'dark' ? 'Açık Tema' : 'Koyu Tema'}
          >
            {/* Background Track Icons */}
            <span className="absolute left-2 flex h-full items-center justify-center pointer-events-none">
              <Sun className={cn("h-4 w-4 transition-all duration-300", resolvedTheme === 'dark' ? 'text-mtu-navy-400/70 scale-100 opacity-100' : 'scale-75 opacity-0 text-transparent')} />
            </span>
            <span className="absolute right-2 flex h-full items-center justify-center pointer-events-none">
              <Moon className={cn("h-4 w-4 transition-all duration-300", resolvedTheme === 'dark' ? 'scale-75 opacity-0 text-transparent' : 'text-blue-400/70 scale-100 opacity-100')} />
            </span>

            {/* Thumb Tracker Base */}
            <span
              className={cn(
                'absolute top-[3px] left-1 inline-flex h-6 w-6 transform items-center justify-center rounded-full bg-white shadow-md transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]',
                resolvedTheme === 'dark' 
                  ? 'translate-x-[32px] bg-mtu-navy-950 shadow-[0px_2px_4px_rgba(0,0,0,0.5)] border border-mtu-navy-700' 
                  : 'translate-x-0 border border-amber-200'
              )}
            >
              <AnimatePresence mode="wait">
                {resolvedTheme === 'dark' ? (
                  <motion.div
                    key="dark"
                    initial={{ opacity: 0, scale: 0.5, rotate: -45 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.5, rotate: 45 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Moon className="h-3.5 w-3.5 text-amber-200 drop-shadow-[0_0_2px_rgba(253,230,138,0.5)] fill-amber-200/20" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="light"
                    initial={{ opacity: 0, scale: 0.5, rotate: 45 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.5, rotate: -45 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Sun className="h-4 w-4 text-amber-500 fill-amber-500/20" />
                  </motion.div>
                )}
              </AnimatePresence>
            </span>
          </button>

          {/* Language Switcher Dropdown */}
          <ActionMenu>
            <ActionMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  'h-8 px-2.5 rounded-xl flex items-center gap-1.5',
                  'text-mtu-navy-600 dark:text-mtu-gray-300',
                  'hover:bg-mtu-turquoise-50 dark:hover:bg-white/10',
                  'transition-colors text-xs font-bold tracking-wide',
                  'border border-mtu-gold-200/25 dark:border-white/10'
                )}
                title={LANGUAGES[language].nativeLabel}
                aria-label={LANGUAGES[language].nativeLabel}
              >
                <Globe className="h-4 w-4" />
                <span>{language.toUpperCase()}</span>
              </button>
            </ActionMenuTrigger>
            <ActionMenuContent align="end" sideOffset={8}>
              {(Object.keys(LANGUAGES) as Language[]).map((lang) => (
                <ActionMenuItem key={lang} onClick={() => setLanguage(lang)}>
                  <span className="flex items-center gap-2 w-full">
                    <span className="text-base">{LANGUAGES[lang].flag}</span>
                    <span>{LANGUAGES[lang].nativeLabel}</span>
                    {lang === language && <span className="ml-auto text-mtu-turquoise-500">✓</span>}
                  </span>
                </ActionMenuItem>
              ))}
            </ActionMenuContent>
          </ActionMenu>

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
