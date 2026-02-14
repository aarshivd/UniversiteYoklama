import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X, Smartphone, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/utils/cn';

// ============================================================================
// DEVICE MISMATCH MODAL COMPONENT
// ============================================================================
/**
 * Cihaz uyuşmazlığı hatası için modal
 * Öğrenci farklı bir cihazdan giriş yaptığında gösterilir
 */

interface DeviceMismatchModalProps {
  /** Modal açık mı */
  isOpen: boolean;
  /** Modal kapama fonksiyonu */
  onClose: () => void;
  /** Cihaz değişiklik talebi gönderebilir mi */
  deviceChangeAllowed: boolean;
  /** Kullanıcının email'i (step 1 pre-fill için) */
  email?: string;
}

export function DeviceMismatchModal({
  isOpen,
  onClose,
  deviceChangeAllowed,
  email,
}: DeviceMismatchModalProps) {
  const navigate = useNavigate();

  /**
   * Cihaz değişiklik talebi sayfasına yönlendir (email ile)
   */
  const handleRequestChange = () => {
    onClose();
    navigate('/device-change-request', { state: { email } });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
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
              role="dialog"
              aria-modal="true"
              aria-labelledby="device-mismatch-title"
              aria-describedby="device-mismatch-description"
            >
              {/* Glass Card */}
              <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-6 shadow-2xl">
                {/* Close button */}
                <button
                  onClick={onClose}
                  className="absolute top-4 right-4 text-white/40 hover:text-white/60 transition-colors focus:outline-none focus:ring-2 focus:ring-white/20 rounded-lg p-1"
                  aria-label="Kapat"
                >
                  <X className="w-5 h-5" />
                </button>

                {/* Icon */}
                <div className="flex justify-center mb-4">
                  <motion.div
                    className="w-16 h-16 rounded-full bg-amber-500/20 flex items-center justify-center backdrop-blur-sm"
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: 0.1, type: 'spring', stiffness: 200, damping: 15 }}
                  >
                    <AlertTriangle className="w-8 h-8 text-amber-500" />
                  </motion.div>
                </div>

                {/* Content */}
                <div className="text-center mb-6">
                  <h3
                    id="device-mismatch-title"
                    className="text-xl font-bold text-white mb-2"
                  >
                    Farklı Cihaz Algılandı
                  </h3>
                  <p
                    id="device-mismatch-description"
                    className="text-white/60 text-sm leading-relaxed"
                  >
                    Bu cihaz daha önce kayıtlı cihazınızla eşleşmiyor. Yoklama sistemini
                    kullanabilmek için kayıtlı cihazınızdan giriş yapmanız veya cihaz
                    değişiklik talebinde bulunmanız gerekmektedir.
                  </p>
                </div>

                {/* Actions */}
                <div className="space-y-3">
                  {deviceChangeAllowed && (
                    <motion.button
                      onClick={handleRequestChange}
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
                      <Smartphone className="w-5 h-5" aria-hidden="true" />
                      Cihaz Değişiklik Talebi Gönder
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </motion.button>
                  )}

                  <motion.button
                    onClick={onClose}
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
                    Kapat
                  </motion.button>
                </div>

                {/* Warning message if request already exists */}
                {!deviceChangeAllowed && (
                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="mt-4 text-center text-amber-400/80 text-xs flex items-center justify-center gap-1"
                    role="alert"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    Zaten bekleyen bir cihaz değişiklik talebiniz bulunmaktadır.
                  </motion.p>
                )}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

export default DeviceMismatchModal;
