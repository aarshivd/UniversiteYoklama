'use client';

import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldX, Home, ArrowLeft, LogIn } from 'lucide-react';
import { Button, buttonVariants } from '@/components/atoms/Button';
import { useAuth } from '@/contexts/AuthContext';
import { getDashboardPath } from '@/utils/formatters';
import { cn } from '@/utils/cn';

export default function UnauthorizedPage() {
  const { user, isAuthenticated } = useAuth();

  const dashboardPath = user ? getDashboardPath(user.userType) : '/';

  return (
    <div className="text-center py-12">
      {/* Icon */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', duration: 0.5 }}
        className="mb-8"
      >
        <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-red-100 dark:bg-red-900/30">
          <ShieldX className="h-12 w-12 text-red-500" />
        </div>
      </motion.div>

      {/* Message */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white mb-2">
          Erişim Reddedildi
        </h1>
        <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-8 max-w-md mx-auto">
          Bu sayfaya erişim yetkiniz bulunmamaktadır. Yetkili bir hesapla giriş
          yapın veya yöneticinize başvurun.
        </p>
      </motion.div>

      {/* Actions */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="flex items-center justify-center gap-4"
      >
        <Button variant="ghost" onClick={() => window.history.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Geri Dön
        </Button>

        {isAuthenticated ? (
          <Link to={dashboardPath} className={cn(buttonVariants({ variant: 'primary' }))}>
            <Home className="h-4 w-4 mr-2" />
            Ana Sayfam
          </Link>
        ) : (
          <Link to="/login" className={cn(buttonVariants({ variant: 'primary' }))}>
            <LogIn className="h-4 w-4 mr-2" />
            Giriş Yap
          </Link>
        )}
      </motion.div>
    </div>
  );
}
