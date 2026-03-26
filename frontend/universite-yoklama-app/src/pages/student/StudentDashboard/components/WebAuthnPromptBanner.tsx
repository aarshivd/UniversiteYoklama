import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Fingerprint, X, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { webAuthnApi } from '@/services/api/webAuthnApi';
import { useWebAuthn } from '@/hooks/useWebAuthn';

const DISMISS_KEY = 'webauthn-prompt-dismissed';

export default function WebAuthnPromptBanner() {
  const [dismissed, setDismissed] = useState(true);
  const { isSupported } = useWebAuthn();

  const { data: credentials, isLoading } = useQuery({
    queryKey: ['webauthn-credentials'],
    queryFn: () => webAuthnApi.getCredentials(),
    enabled: isSupported,
  });

  useEffect(() => {
  
    const wasDismissed = localStorage.getItem(DISMISS_KEY);
    setDismissed(wasDismissed === 'true');
  }, []);

  const handleDismiss = () => {
  
    setDismissed(true);
    localStorage.setItem(DISMISS_KEY, 'true');
  };

  // Don't render if: dismissed, loading, not supported, or already has credentials
  if (dismissed || isLoading || !isSupported) return null;
  if (credentials?.credentials && credentials.credentials.length > 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="relative overflow-hidden rounded-xl border border-mtu-turquoise-200 dark:border-mtu-turquoise-800/50 bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/20 p-4"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-mtu-turquoise-100 dark:bg-mtu-turquoise-800/30 flex items-center justify-center shrink-0">
            <Fingerprint className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-mtu-navy-900 dark:text-white text-sm">
              Biyometrik Doğrulama Ekleyin
            </h3>
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400 mt-0.5">
              Parmak izi veya yüz tanıma ile yoklama güvenliğinizi artırın.
            </p>
            <Link
              to="/settings"
              className="inline-flex items-center gap-1 text-sm font-medium text-mtu-turquoise-600 dark:text-mtu-turquoise-400 hover:text-mtu-turquoise-700 dark:hover:text-mtu-turquoise-300 mt-2 transition-colors"
            >
              Ayarlardan ekle
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <button
            onClick={handleDismiss}
            className="p-1 rounded-md text-mtu-gray-400 hover:text-mtu-gray-600 dark:hover:text-mtu-gray-300 hover:bg-mtu-gray-100 dark:hover:bg-mtu-navy-700 transition-colors shrink-0"
            aria-label="Bildirimi kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
