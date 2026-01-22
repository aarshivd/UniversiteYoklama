'use client';

import { useState, useId } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  X, AlertTriangle, StopCircle, UserX, Users,
  Check, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { useScrollLock } from '@/hooks/useScrollLock';
import type { EndSessionModalProps } from '../types';

export default function EndSessionModal({
  isOpen,
  onClose,
  onConfirm,
  presentCount,
  absentCount,
  isEnding,
}: EndSessionModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const [markAbsent, setMarkAbsent] = useState(true);
  const titleId = useId();
  const descId = useId();

  // Focus trap and scroll lock using shared hooks
  const focusTrapRef = useFocusTrap<HTMLDivElement>({
    enabled: isOpen && !isEnding,
    initialFocus: 'first',
    returnFocus: true,
    onEscape: isEnding ? undefined : onClose,
  });

  useScrollLock(isOpen);

  // Motion variants
  const backdropVariants = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } };

  const modalVariants = prefersReducedMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, scale: 0.95, y: 20 },
        animate: { opacity: 1, scale: 1, y: 0 },
        exit: { opacity: 0, scale: 0.95, y: 20 },
      };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={backdropVariants.initial}
            animate={backdropVariants.animate}
            exit={backdropVariants.exit}
            onClick={isEnding ? undefined : onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            aria-hidden="true"
          />

          {/* Modal */}
          <motion.div
            ref={focusTrapRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            initial={modalVariants.initial}
            animate={modalVariants.animate}
            exit={modalVariants.exit}
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 max-w-md mx-auto bg-mtu-navy-800 rounded-2xl shadow-xl z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <h3 id={titleId} className="text-lg font-bold text-white">Oturumu Sonlandır</h3>
              <button
                type="button"
                onClick={onClose}
                disabled={isEnding}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                aria-label="Modalı kapat"
              >
                <X className="w-5 h-5 text-mtu-gray-400" aria-hidden="true" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-4">
              {/* Warning */}
              <div
                id={descId}
                className="flex items-start gap-3 p-3 rounded-xl bg-red-500/10 border border-red-500/30"
                role="alert"
              >
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-sm">
                  <p className="font-medium text-red-400">Dikkat!</p>
                  <p className="text-mtu-gray-300 mt-1">
                    Bu işlem geri alınamaz. Oturum sonlandırıldıktan sonra yeni katılım kabul edilmez.
                  </p>
                </div>
              </div>

              {/* Summary */}
              <div className="grid grid-cols-2 gap-3" aria-label="Katılım özeti">
                <div
                  className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center"
                  aria-label={`${presentCount} öğrenci katılım yaptı`}
                >
                  <Users className="w-6 h-6 text-emerald-400 mx-auto mb-2" aria-hidden="true" />
                  <p className="text-2xl font-bold text-emerald-400">{presentCount}</p>
                  <p className="text-xs text-emerald-400/70">Katılım Yapan</p>
                </div>

                <div
                  className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-center"
                  aria-label={`${absentCount} öğrenci katılım yapmadı`}
                >
                  <UserX className="w-6 h-6 text-red-400 mx-auto mb-2" aria-hidden="true" />
                  <p className="text-2xl font-bold text-red-400">{absentCount}</p>
                  <p className="text-xs text-red-400/70">Katılım Yapmayan</p>
                </div>
              </div>

              {/* Mark absent option */}
              {absentCount > 0 && (
                <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <div className="pt-0.5 relative">
                      <input
                        type="checkbox"
                        checked={markAbsent}
                        onChange={(e) => setMarkAbsent(e.target.checked)}
                        className="sr-only peer"
                        aria-label="Katılmayan öğrencileri devamsız olarak işaretle"
                      />
                      <div
                        className={`
                          w-5 h-5 rounded border-2 flex items-center justify-center transition-all
                          ${markAbsent
                            ? 'bg-mtu-turquoise-500 border-mtu-turquoise-500'
                            : 'border-white/30 peer-hover:border-white/50 peer-focus:border-white/70 peer-focus:ring-2 peer-focus:ring-mtu-turquoise-500/50'
                          }
                        `}
                      >
                        {markAbsent && <Check className="w-3 h-3 text-white" aria-hidden="true" />}
                      </div>
                    </div>
                    <div>
                      <p className="font-medium text-white">
                        Katılmayan öğrencileri devamsız olarak işaretle
                      </p>
                      <p className="text-xs text-mtu-gray-400 mt-1">
                        {absentCount} öğrenci devamsız olarak kaydedilecek
                      </p>
                    </div>
                  </label>
                </div>
              )}

              {absentCount === 0 && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center">
                  <Check className="w-6 h-6 text-emerald-400 mx-auto mb-2" aria-hidden="true" />
                  <p className="text-emerald-400 font-medium">
                    Tüm öğrenciler katılım yaptı!
                  </p>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 p-4 border-t border-white/10 bg-white/5">
              <Button
                variant="ghost"
                className="flex-1 text-mtu-gray-400"
                onClick={onClose}
                disabled={isEnding}
                aria-label="İptal et ve modalı kapat"
              >
                İptal
              </Button>
              <Button
                variant="ghost"
                className="flex-1 text-red-400 hover:bg-red-500/10"
                onClick={() => onConfirm(markAbsent)}
                disabled={isEnding}
                aria-label={isEnding ? 'Oturum sonlandırılıyor' : 'Oturumu sonlandır'}
                aria-busy={isEnding}
              >
                {isEnding ? (
                  <>
                    <RefreshCw
                      className={`w-4 h-4 mr-2 ${prefersReducedMotion ? '' : 'animate-spin'}`}
                      aria-hidden="true"
                    />
                    Sonlandırılıyor...
                  </>
                ) : (
                  <>
                    <StopCircle className="w-4 h-4 mr-2" aria-hidden="true" />
                    Sonlandır
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
