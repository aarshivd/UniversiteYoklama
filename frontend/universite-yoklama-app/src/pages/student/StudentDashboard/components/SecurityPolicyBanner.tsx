import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { InfoBanner } from '@/components/molecules/InfoBanner';

const DISMISS_KEY = 'mtu-security-policy-v2-dismissed';

export default function SecurityPolicyBanner() {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    setDismissed(localStorage.getItem(DISMISS_KEY) === 'true');
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem(DISMISS_KEY, 'true');
  };

  return (
    <AnimatePresence>
      {!dismissed && (
        <motion.div
          key="security-policy-banner"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          <InfoBanner
            variant="warning"
            title="Güvenlik Politikası Güncellendi"
            dismissible
            onDismiss={handleDismiss}
          >
            <span>
              Yoklama sistemimiz artık <strong>donanım destekli cihaz anahtarı</strong> gerektirmektedir.
              Eski veya yazılım tabanlı anahtar kullanan cihazlar erişimde sorun yaşayabilir.
              Sorun yaşarsanız{' '}
              <Link
                to="/device-change-request"
                className="font-semibold underline underline-offset-2 hover:no-underline transition-all"
              >
                cihaz değişiklik talebi
                <ArrowRight className="inline w-3 h-3 ml-0.5 align-middle" aria-hidden="true" />
              </Link>{' '}
              oluşturun veya <strong>it@mtu.edu.tr</strong> adresine başvurun.
            </span>
          </InfoBanner>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
