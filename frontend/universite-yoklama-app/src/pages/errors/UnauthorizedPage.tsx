'use client';

import { Link } from 'react-router-dom';
import { motion, useReducedMotion, type Transition } from 'framer-motion';
import { ShieldX, Home, ArrowLeft, LogIn } from 'lucide-react';
import { Button, buttonVariants } from '@/components/atoms/Button';
import { useAuth } from '@/contexts/AuthContext';
import { getDashboardPath } from '@/utils/formatters';
import { cn } from '@/utils/cn';

export default function UnauthorizedPage() {
  const { user, isAuthenticated } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const dashboardPath = user ? getDashboardPath(user.userType) : '/';

  const transition: Transition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring', duration: 0.5 };

  return (
    <div
      className="text-center py-12"
      role="alert"
      aria-live="polite"
      aria-labelledby="error-title"
      aria-describedby="error-description"
    >
      {/* Icon */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { scale: 0.8, opacity: 0 }}
        animate={prefersReducedMotion ? { opacity: 1 } : { scale: 1, opacity: 1 }}
        transition={transition}
        className="mb-8"
      >
        <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-red-100 dark:bg-red-900/30">
          <ShieldX className="h-12 w-12 text-red-500" aria-hidden="true" />
        </div>
      </motion.div>

      {/* Message */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { y: 20, opacity: 0 }}
        animate={prefersReducedMotion ? { opacity: 1 } : { y: 0, opacity: 1 }}
        transition={prefersReducedMotion ? { duration: 0 } : { delay: 0.2 }}
      >
        <h1
          id="error-title"
          className="text-2xl font-bold text-mtu-navy-900 dark:text-white mb-2"
        >
          Erişim Reddedildi
        </h1>
        <p
          id="error-description"
          className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-8 max-w-md mx-auto"
        >
          Bu sayfaya erişim yetkiniz bulunmamaktadır. Yetkili bir hesapla giriş
          yapın veya yöneticinize başvurun.
        </p>
      </motion.div>

      {/* Actions */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { y: 20, opacity: 0 }}
        animate={prefersReducedMotion ? { opacity: 1 } : { y: 0, opacity: 1 }}
        transition={prefersReducedMotion ? { duration: 0 } : { delay: 0.3 }}
        className="flex items-center justify-center gap-4"
      >
        <Button variant="ghost" onClick={() => globalThis.history.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" aria-hidden="true" />
          Geri Dön
        </Button>

        {isAuthenticated ? (
          <Link to={dashboardPath} className={cn(buttonVariants({ variant: 'primary' }))}>
            <Home className="h-4 w-4 mr-2" aria-hidden="true" />
            Ana Sayfam
          </Link>
        ) : (
          <Link to="/login" className={cn(buttonVariants({ variant: 'primary' }))}>
            <LogIn className="h-4 w-4 mr-2" aria-hidden="true" />
            Giriş Yap
          </Link>
        )}
      </motion.div>
    </div>
  );
}
