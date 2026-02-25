'use client';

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
  const { user, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  if (!user) return null;

  const fullName = `${user.firstName} ${user.lastName}`;

  return (
    <div className="border-t border-mtu-gray-200 dark:border-white/10 p-3 shrink-0">
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            'w-full flex items-center gap-3 p-2 rounded-xl',
            'hover:bg-mtu-gray-100 dark:hover:bg-white/10 transition-colors',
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
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                  {getRoleLabel(user.userType)}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {!isCollapsed && (
            <ChevronUp
              className={cn(
                'h-4 w-4 text-mtu-gray-400 transition-transform',
                isOpen && 'rotate-180'
              )}
            />
          )}

          {/* Tooltip for collapsed state */}
          {isCollapsed && (
            <div className="absolute left-full ml-2 bottom-0 px-3 py-2 bg-white dark:bg-mtu-navy-800 text-mtu-navy-900 dark:text-white text-sm rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 whitespace-nowrap z-60 shadow-xl border border-mtu-gray-200 dark:border-transparent">
              <p className="font-medium">{fullName}</p>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{user.email}</p>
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
              className="absolute bottom-full left-0 right-0 mb-2 z-60 bg-white/85 backdrop-blur-xl dark:bg-mtu-navy-800/85 dark:backdrop-blur-xl rounded-xl border border-white/60 dark:border-white/10 overflow-hidden shadow-[0_12px_40px_rgba(38,47,89,0.1)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.3)]"
            >
              <div className="p-3 border-b border-mtu-gray-200 dark:border-white/10">
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 truncate">{user.email}</p>
                {user.departmentName && (
                  <p className="text-xs text-mtu-gray-400 dark:text-mtu-gray-500 truncate mt-1">
                    {user.departmentName}
                  </p>
                )}
              </div>

              <div className="p-1">
                <Link
                  to="/settings"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-mtu-gray-600 dark:text-mtu-gray-300 hover:bg-mtu-gray-100 dark:hover:bg-white/10 hover:text-mtu-navy-900 dark:hover:text-white transition-colors"
                >
                  <Settings className="h-4 w-4" />
                  <span className="text-sm">Ayarlar</span>
                </Link>

                <button
                  onClick={() => {
                    setIsOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="text-sm">Çıkış Yap</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
