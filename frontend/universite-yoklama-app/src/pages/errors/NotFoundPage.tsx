'use client';

import { Link } from 'react-router-dom';
import { motion, useReducedMotion, type Transition } from 'framer-motion';
import { Home, ArrowLeft, Search } from 'lucide-react';
import { Button, buttonVariants } from '@/components/atoms/Button';
import { cn } from '@/utils/cn';

export default function NotFoundPage() {
  const prefersReducedMotion = useReducedMotion();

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
      {/* 404 Illustration */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { scale: 0.8, opacity: 0 }}
        animate={prefersReducedMotion ? { opacity: 1 } : { scale: 1, opacity: 1 }}
        transition={transition}
        className="mb-8"
      >
        <div className="relative inline-block">
          <span className="text-[150px] font-black text-mtu-gray-200 dark:text-mtu-navy-800 select-none">
            404
          </span>
          <Search
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-20 w-20 text-mtu-turquoise-500"
            aria-hidden="true"
          />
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
          Sayfa Bulunamadı
        </h1>
        <p
          id="error-description"
          className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-8 max-w-md mx-auto"
        >
          Aradığınız sayfa mevcut değil veya taşınmış olabilir. Lütfen adresi
          kontrol edin veya ana sayfaya dönün.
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
        <Link to="/" className={cn(buttonVariants({ variant: 'primary' }))}>
          <Home className="h-4 w-4 mr-2" aria-hidden="true" />
          Ana Sayfa
        </Link>
      </motion.div>
    </div>
  );
}
