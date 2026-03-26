import { motion, AnimatePresence } from 'framer-motion';
import { Clock, LogIn, X, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/hooks/useTranslation';
import { cn } from '@/utils/cn';
import { useEffect, useState } from 'react';
import { TOKEN_CONFIG } from '@/utils/constants';

// ============================================================================
// SESSION EXPIRY WARNING MODAL COMPONENT
// ============================================================================
/**
 * Oturum sona erme uyarisi modali
 * Token suresi dolmadan 2 dakika once gosterilir
 */

export function SessionExpiryWarningModal() {
  const { t } = useTranslation();
  const { sessionExpiryWarning, dismissSessionWarning, extendSession, tokens } = useAuth();
  const [countdown, setCountdown] = useState<number>(0);

  // Geri sayim hesapla
  useEffect(() => {
  
    if (!sessionExpiryWarning || !tokens?.expiresAt) return;

    const updateCountdown = () => {
  
      const remaining = Math.max(0, Math.floor((tokens.expiresAt! - Date.now()) / 1000));
      setCountdown(remaining);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [sessionExpiryWarning, tokens?.expiresAt]);

  // Geri sayim formatla
  const formatCountdown = (seconds: number): string => {
  
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Uyari suresi (2 dakika = 120 saniye)
  const warningSeconds = TOKEN_CONFIG.WARNING_BEFORE_EXPIRY_MS / 1000;
  const progress = Math.min(100, ((warningSeconds - countdown) / warningSeconds) * 100);

  return (
    <AnimatePresence>
      {sessionExpiryWarning && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            aria-hidden="true"
          />

          {/* Modal */}
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="pointer-events-auto relative w-full max-w-md"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="session-expiry-title"
              aria-describedby="session-expiry-description"
            >
              {/* Glass Card */}
              <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-6 shadow-2xl">
                {/* Close button */}
                <button
                  onClick={dismissSessionWarning}
                  className="absolute top-4 right-4 text-white/40 hover:text-white/60 transition-colors focus:outline-none focus:ring-2 focus:ring-white/20 rounded-lg p-1"
                  aria-label={t('components.modal.closeAriaLabel')}
                >
                  <X className="w-5 h-5" />
                </button>

                {/* Icon */}
                <div className="flex justify-center mb-4">
                  <motion.div
                    className="relative w-16 h-16 rounded-full bg-amber-500/20 flex items-center justify-center backdrop-blur-sm"
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: 0.1, type: 'spring', stiffness: 200, damping: 15 }}
                  >
                    <Clock className="w-8 h-8 text-amber-500" />
                    {/* Progress ring */}
                    <svg
                      className="absolute inset-0 w-full h-full -rotate-90"
                      viewBox="0 0 64 64"
                    >
                      <circle
                        cx="32"
                        cy="32"
                        r="30"
                        stroke="currentColor"
                        strokeWidth="3"
                        fill="none"
                        className="text-white/10"
                      />
                      <circle
                        cx="32"
                        cy="32"
                        r="30"
                        stroke="currentColor"
                        strokeWidth="3"
                        fill="none"
                        strokeDasharray={`${2 * Math.PI * 30}`}
                        strokeDashoffset={`${2 * Math.PI * 30 * (1 - progress / 100)}`}
                        strokeLinecap="round"
                        className="text-amber-500 transition-all duration-1000"
                      />
                    </svg>
                  </motion.div>
                </div>

                {/* Content */}
                <div className="text-center mb-6">
                  <h3
                    id="session-expiry-title"
                    className="text-xl font-bold text-white mb-2"
                  >
                    {t('components.sessionExpiryWarning.title')}
                  </h3>
                  <p
                    id="session-expiry-description"
                    className="text-white/60 text-sm leading-relaxed mb-4"
                  >
                    {t('components.sessionExpiryWarning.description')}
                  </p>

                  {/* Countdown */}
                  <motion.div
                    className="text-4xl font-mono font-bold text-amber-400"
                    key={countdown}
                    initial={{ scale: 1.1 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.2 }}
                  >
                    {formatCountdown(countdown)}
                  </motion.div>
                  <p className="text-white/40 text-xs mt-1">{t('misc.timeRemaining')}</p>
                </div>

                {/* Actions */}
                <div className="space-y-3">
                  <motion.button
                    onClick={extendSession}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={cn(
                      'w-full py-3 rounded-xl font-medium text-white',
                      'bg-mtu-turquoise-500 hover:bg-mtu-turquoise-600',
                      'transition-all duration-200',
                      'flex items-center justify-center gap-2',
                      'focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-400 focus:ring-offset-2 focus:ring-offset-mtu-navy-900'
                    )}
                  >
                    <LogIn className="w-5 h-5" aria-hidden="true" />
                    {t('components.sessionExpiryWarning.loginButton')}
                  </motion.button>

                  <motion.button
                    onClick={dismissSessionWarning}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={cn(
                      'w-full py-3 rounded-xl font-medium',
                      'bg-white/5 hover:bg-white/10 text-white/80',
                      'border border-white/10 hover:border-white/20',
                      'transition-all duration-200',
                      'focus:outline-none focus:ring-2 focus:ring-white/20 focus:ring-offset-2 focus:ring-offset-mtu-navy-900'
                    )}
                  >
                    {t('components.sessionExpiryWarning.closeButton')}
                  </motion.button>
                </div>

                {/* Warning */}
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="mt-4 text-center text-amber-400/80 text-xs flex items-center justify-center gap-1"
                  role="alert"
                >
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  {t('auth.sessionExpired')}
                </motion.p>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

export default SessionExpiryWarningModal;
