'use client';

import { Smartphone, ArrowRight, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Modal } from '@/components/organisms/Modal';
import { Button } from '@/components/atoms/Button';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// ════════════════════════════════════════════════════════════════════════════
// DEVICE CHANGE MODAL
// Oturum açık öğrenci için cihaz değişiklik talebi yönlendirme modal'ı.
// Talep oluşturma işlemi /device-change-request sayfasında 3 adımlı
// OTP doğrulamalı güvenli akış ile yapılır.
// ════════════════════════════════════════════════════════════════════════════

interface DeviceChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Kullanıcı email'i — talep sayfasına pre-fill için */
  email?: string;
}

export function DeviceChangeModal({ isOpen, onClose, email }: DeviceChangeModalProps) {
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();

  const handleNavigateToRequest = () => {
    onClose();
    navigate('/device-change-request', { state: { email } });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <div className="py-2">
        {/* Icon */}
        <div className="flex justify-center mb-4">
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { scale: 0 }}
            animate={reducedMotion ? { opacity: 1 } : { scale: 1 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 200, damping: 15 }
            }
            className="w-16 h-16 rounded-full bg-amber-500/20 flex items-center justify-center"
          >
            <Smartphone className="w-8 h-8 text-amber-500" aria-hidden="true" />
          </motion.div>
        </div>

        {/* Content */}
        <div className="text-center mb-6">
          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
            Cihaz Değişiklik Talebi
          </h3>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 leading-relaxed">
            Farklı bir cihazdan giriş yapabilmek için cihaz değişiklik talebi
            oluşturmanız gerekmektedir. Güvenliğiniz için e-posta doğrulaması
            yapılacaktır.
          </p>
        </div>

        {/* Info */}
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 mb-6">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-amber-700 dark:text-amber-300 text-xs leading-relaxed">
              Talep onaylandıktan sonra yeni cihazınızdan giriş yaparak biyometrik
              kaydınızı (parmak izi veya yüz tanıma) yeniden oluşturabilirsiniz.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <Button
            type="button"
            variant="primary"
            fullWidth
            onClick={handleNavigateToRequest}
            rightIcon={ArrowRight}
          >
            Talep Oluştur
          </Button>
          <Button
            type="button"
            variant="ghost"
            fullWidth
            onClick={onClose}
          >
            İptal
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export default DeviceChangeModal;
