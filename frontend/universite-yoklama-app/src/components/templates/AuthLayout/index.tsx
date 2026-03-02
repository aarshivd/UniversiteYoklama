'use client';

import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { AuthNavigationBridge } from '@/components/auth/AuthNavigationBridge';
import { getDashboardPath } from '@/utils/formatters';
import { APP_CONFIG } from '@/utils/constants';

// MTU Logo import
import mtuLogo from '@/assets/images/mtu-logo.png';

interface LocationState {
  from?: {
    pathname: string;
  };
}

export function AuthLayout() {
  const { isAuthenticated, user, isLoading } = useAuth();
  const location = useLocation();

  // Redirect authenticated users to dashboard
  if (!isLoading && isAuthenticated && user) {
    const state = location.state as LocationState | null;
    const from = state?.from?.pathname;
    const redirectTo = from || getDashboardPath(user.userType);
    return <Navigate to={redirectTo} replace />;
  }

  return (
    <div className="min-h-screen bg-auth-gradient relative overflow-x-hidden overflow-y-auto">
      {/* Auth Navigation Bridge */}
      <AuthNavigationBridge />

      {/* Content */}
      <div className="relative min-h-screen flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="w-full max-w-md"
        >
          {/* Logo Section */}
          <div className="text-center mb-8">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="relative mx-auto w-32 h-32 md:w-40 md:h-40"
            >
              {/* Subtle glow behind logo */}
              <div className="absolute inset-0 bg-mtu-turquoise-500/8 rounded-full blur-xl" />
              <img
                src={mtuLogo}
                alt={APP_CONFIG.UNIVERSITY_NAME}
                className="relative w-full h-full object-contain drop-shadow-2xl"
              />
            </motion.div>
            <motion.p
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-mtu-navy-400 mt-4 text-sm font-medium tracking-wide"
            >
              {APP_CONFIG.APP_DESCRIPTION}
            </motion.p>
          </div>

          {/* Form Card */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="glass-auth p-6 md:p-8"
          >
            <Outlet />
          </motion.div>

          {/* Footer */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="text-center text-mtu-gray-400 text-sm mt-6"
          >
            © {APP_CONFIG.COPYRIGHT_YEAR} {APP_CONFIG.UNIVERSITY_NAME}
            <br />
            Tüm hakları saklıdır.
          </motion.p>
        </motion.div>
      </div>
    </div>
  );
}
