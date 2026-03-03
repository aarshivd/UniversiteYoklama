'use client';

import { motion, AnimatePresence } from 'framer-motion';

interface SidebarHeaderProps {
  isCollapsed: boolean;
}

export function SidebarHeader({ isCollapsed }: SidebarHeaderProps) {
  return (
    <div className="h-16 flex items-center justify-center border-b border-mtu-gold-300/30 dark:border-mtu-gold-500/15 px-4 flex-shrink-0">
      <AnimatePresence mode="wait">
        {isCollapsed ? (
          <motion.div
            key="icon"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.2 }}
            className="flex items-center justify-center"
          >
            <img
              src="/mtu-logo.png"
              alt="MTÜ"
              className="h-8 w-8 object-contain"
              onError={(e) => {
                // Fallback to text if image fails
                e.currentTarget.style.display = 'none';
                const fallback = e.currentTarget.nextElementSibling;
                if (fallback) {
                  fallback.classList.remove('hidden');
                }
              }}
            />
            <span className="hidden text-xl font-bold text-mtu-navy-900 dark:text-white">MTÜ</span>
          </motion.div>
        ) : (
          <motion.div
            key="full"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-3"
          >
            <img
              src="/mtu-logo.png"
              alt="Malatya Turgut Özal Üniversitesi"
              className="h-10 object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                const fallback = e.currentTarget.nextElementSibling;
                if (fallback) {
                  fallback.classList.remove('hidden');
                }
              }}
            />
            <div className="hidden flex-col">
              <span className="text-lg font-bold text-mtu-navy-900 dark:text-white">MTÜ</span>
              <span className="text-xs text-mtu-turquoise-600 dark:text-mtu-turquoise-400">Yoklama</span>
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-bold text-mtu-navy-900 dark:text-white">Yoklama Sistemi</span>
              <span className="text-xs text-mtu-gold-600 dark:text-mtu-gold-300/80">Malatya Turgut Özal Üniversitesi</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
