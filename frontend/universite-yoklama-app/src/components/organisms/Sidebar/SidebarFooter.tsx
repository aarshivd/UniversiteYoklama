'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, Settings, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';
import { useAuth } from '@/contexts/AuthContext';
import { Avatar } from '@/components/atoms/Avatar';

import { getRoleLabel } from '@/utils/formatters';

interface SidebarFooterProps {
  isCollapsed: boolean;
}

export function SidebarFooter({ isCollapsed }: SidebarFooterProps) {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  if (!user) return null;

  const fullName = `${user.firstName} ${user.lastName}`;

  return (
    <div className="border-t border-mtu-gold-300/30 dark:border-mtu-gold-500/15 p-3 shrink-0">
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            'w-full flex items-center gap-3 p-2 rounded-xl',
            'hover:bg-mtu-navy-100/50 dark:hover:bg-white/10 transition-colors',
            'group'
          )}
        >
          <Avatar name={fullName} size="sm" />

          <AnimatePresence>
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                className="flex-1 min-w-0 text-left"
              >
                <p className="text-sm font-medium text-mtu-navy-900 dark:text-white truncate">
                  {fullName}
                </p>
                <p className="text-xs text-mtu-gold-600 dark:text-mtu-gold-400/70 truncate">
                  {getRoleLabel(user.userType)}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {!isCollapsed && (
            <ChevronUp
              className={cn(
                'h-4 w-4 text-mtu-navy-400 dark:text-mtu-gray-400 transition-transform',
                isOpen && 'rotate-180'
              )}
            />
          )}

          {/* Tooltip for collapsed state */}
          {isCollapsed && (
            <div className="absolute left-full ml-2 bottom-0 px-3 py-2 bg-white border-mtu-navy-200/50 text-mtu-navy-900 dark:bg-mtu-navy-700 dark:text-white dark:border-mtu-navy-600 text-sm rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 whitespace-nowrap z-60 shadow-lg border">
              <p className="font-medium">{fullName}</p>
              <p className="text-xs text-mtu-navy-400 dark:text-mtu-gray-400">{user.email}</p>
            </div>
          )}
        </button>

        {/* Dropdown Menu */}
        <AnimatePresence>
          {isOpen && !isCollapsed && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="absolute bottom-full left-0 right-0 mb-2 z-60 bg-white/95 backdrop-blur-2xl rounded-xl border border-mtu-navy-200/40 overflow-hidden shadow-[0_12px_40px_rgba(38,47,89,0.12)] dark:bg-mtu-navy-600/95 dark:backdrop-blur-2xl dark:border-mtu-turquoise-400/15 dark:shadow-[0_12px_40px_rgba(38,47,89,0.3)]"
            >
              <div className="p-3 border-b border-mtu-gold-200/30 dark:border-mtu-gold-500/10">
                <p className="text-xs text-mtu-navy-400 dark:text-mtu-gray-400 truncate">{user.email}</p>
                {user.departmentName && (
                  <p className="text-xs text-mtu-navy-300 dark:text-mtu-gray-500 truncate mt-1">
                    {user.departmentName}
                  </p>
                )}
              </div>

              <div className="p-1">
                <Link
                  to="/settings"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-mtu-navy-600 hover:bg-mtu-turquoise-50 hover:text-mtu-turquoise-700 dark:text-mtu-gray-300 dark:hover:bg-mtu-turquoise-500/10 dark:hover:text-mtu-turquoise-300 transition-colors"
                >
                  <Settings className="h-4 w-4" />
                  <span className="text-sm">{t('nav.settings')}</span>
                </Link>

                <button
                  onClick={() => {
                    setIsOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-300 dark:hover:bg-red-500/15 dark:hover:text-red-200 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="text-sm">{t('auth.logout')}</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
