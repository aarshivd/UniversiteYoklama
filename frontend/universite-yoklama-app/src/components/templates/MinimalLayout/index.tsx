'use client';


import { Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import { APP_CONFIG } from '@/utils/constants';

export function MinimalLayout() {
  return (
    <div className="min-h-screen bg-mtu-gray-50 dark:bg-mtu-navy-950 flex flex-col">
      {/* Header */}
      <header className="h-16 border-b border-mtu-gray-200 dark:border-white/10 bg-white/80 dark:bg-mtu-navy-900/80 backdrop-blur-lg">
        <div className="h-full max-w-7xl mx-auto px-4 flex items-center">
          <img
            src="/mtu-logo.png"
            alt={APP_CONFIG.UNIVERSITY_NAME}
            className="h-8"
            onError={(e) => {
  
              e.currentTarget.style.display = 'none';
            }}
          />
          <span className="ml-3 font-bold text-mtu-navy-900 dark:text-white">
            {APP_CONFIG.APP_NAME}
          </span>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-lg"
        >
          <Outlet />
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
        © {APP_CONFIG.COPYRIGHT_YEAR} {APP_CONFIG.UNIVERSITY_NAME}
      </footer>
    </div>
  );
}
