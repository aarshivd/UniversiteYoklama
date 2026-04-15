'use client';


import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Globe } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { AuthNavigationBridge } from '@/components/auth/AuthNavigationBridge';
import { useTranslation } from '@/hooks/useTranslation';
import { LANGUAGES, type Language } from '@/i18n/types';
import { ActionMenu, ActionMenuTrigger, ActionMenuContent, ActionMenuItem } from '@/components/atoms/ActionMenu';
import { cn } from '@/utils/cn';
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
  const { t, language, setLanguage } = useTranslation();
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

      {/* Floating decorative orbs — soft, harmonious with gradient */}
      <div className="absolute -top-24 -left-24 w-80 h-80 bg-mtu-turquoise-200/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-mtu-navy-300/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-64 h-64 bg-mtu-gold-200/10 rounded-full blur-3xl pointer-events-none" />

      {/* Content */}
      <div className="relative min-h-screen flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="w-full max-w-lg"
        >
          {/* Logo — standalone above card */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.15, duration: 0.5, ease: 'easeOut' }}
            className="relative mx-auto w-32 h-32 mb-6"
          >
            <div className="absolute inset-0 bg-mtu-turquoise-500/8 rounded-full blur-xl pointer-events-none" />
            <img
              src={mtuLogo}
              alt={APP_CONFIG.UNIVERSITY_NAME}
              className="relative w-full h-full object-contain drop-shadow-2xl"
            />
          </motion.div>

          {/* Glass card */}
          <div className="glass-auth overflow-hidden relative">
            {/* Language Switcher — top left, subtle */}
            <div className="absolute top-3 left-3 z-10">
              <ActionMenu>
                <ActionMenuTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      'h-8 px-2.5 rounded-lg flex items-center gap-1.5',
                      'text-mtu-navy-500 hover:text-mtu-navy-700',
                      'hover:bg-mtu-navy-50/60',
                      'transition-colors text-sm font-semibold tracking-wider',
                      'border border-mtu-navy-200/25'
                    )}
                    title={LANGUAGES[language].nativeLabel}
                    aria-label={LANGUAGES[language].nativeLabel}
                  >
                    <Globe className="h-4 w-4" />
                    <span>{language.toUpperCase()}</span>
                  </button>
                </ActionMenuTrigger>
                <ActionMenuContent align="start" sideOffset={8}>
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
            </div>

            {/* Accent gradient line at top */}
            <div className="h-0.5 bg-gradient-to-r from-mtu-turquoise-400 via-mtu-gold-400 to-mtu-turquoise-400" />

            {/* Branding — university name + app title */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.4 }}
              className="px-8 pt-7 text-center"
            >
                <h1 className="text-xl font-bold text-mtu-navy-800 tracking-tight">
                  {t('auth.universityName')}
                </h1>
                <p className="text-sm font-semibold tracking-[0.2em] uppercase text-mtu-turquoise-600 mt-1.5">
                  {t('auth.appTitle')}
                </p>
                <div className="mt-5 h-px bg-gradient-to-r from-transparent via-mtu-turquoise-400/30 to-transparent" />
              </motion.div>

              {/* Form */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45, duration: 0.4 }}
                className="px-8 pb-8 pt-1"
              >
                <Outlet />
              </motion.div>
          </div>

          {/* Footer */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="text-center text-mtu-navy-500/50 text-sm mt-6"
          >
            © {APP_CONFIG.COPYRIGHT_YEAR} {t('auth.universityName')}
            <br />
            {t('app.copyright')}
          </motion.p>
        </motion.div>
      </div>
    </div>
  );
}
