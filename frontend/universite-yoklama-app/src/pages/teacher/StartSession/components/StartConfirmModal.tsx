'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Play, BookOpen, Building, Clock, Users,
  MapPin, RefreshCw, AlertTriangle, Beaker
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import type { StartSessionFormData, CourseWithSchedule } from '../types';
import type { Classroom } from '@/types/classroom.types';
import { sessionTypeConfig } from '../types';
import { cn } from '@/utils/cn';

interface StartConfirmModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onConfirm: () => void;
  readonly formData: StartSessionFormData | null;
  readonly course: CourseWithSchedule | null;
  readonly classroom: Classroom | null;
  readonly isSubmitting: boolean;
  readonly reducedMotion?: boolean;
}

export default function StartConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  formData,
  course,
  classroom,
  isSubmitting,
  reducedMotion = false,
}: Readonly<StartConfirmModalProps>) {
  // Keyboard escape handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isSubmitting) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!formData || !course || !classroom) return null;

  const typeConfig = sessionTypeConfig[formData.sessionType];
  const Icon = formData.sessionType === 'Theoretical' ? BookOpen : Beaker;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reducedMotion ? { duration: 0 } : undefined}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            aria-hidden="true"
          />

          {/* Modal */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 20 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 20 }}
            transition={reducedMotion ? { duration: 0 } : undefined}
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 max-w-md mx-auto bg-mtu-navy-800 rounded-2xl shadow-xl z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <h3 id="confirm-modal-title" className="text-lg font-bold text-white">
                Yoklama Başlat
              </h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClose}
                disabled={isSubmitting}
                aria-label="Kapat"
                leftIcon={X}
                className="p-2"
              >
                <span className="sr-only">Kapat</span>
              </Button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-4">
              {/* Warning */}
              <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
                <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-sm">
                  <p className="font-medium text-amber-400">Dikkat!</p>
                  <p className="text-mtu-gray-300 mt-1">
                    Yoklama başlatıldıktan sonra öğrenciler QR kodu tarayarak katılım yapabilir.
                    Oturum süre dolana kadar veya manuel sonlandırılana kadar aktif kalır.
                  </p>
                </div>
              </div>

              {/* Summary */}
              <div className="space-y-3">
                {/* Course */}
                <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="w-10 h-10 rounded-lg bg-mtu-turquoise-500/20 flex items-center justify-center">
                    <BookOpen className="w-5 h-5 text-mtu-turquoise-400" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-mtu-gray-400">Ders</p>
                    <p className="font-semibold text-white truncate">
                      {course.courseCode} - {course.courseName}
                    </p>
                  </div>
                </div>

                {/* Classroom */}
                <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
                    <Building className="w-5 h-5 text-mtu-gray-400" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-mtu-gray-400">Derslik</p>
                    <p className="font-semibold text-white truncate">
                      {classroom.name}
                      {classroom.buildingName && ` (${classroom.buildingName})`}
                    </p>
                  </div>
                </div>

                {/* Session details grid */}
                <div className="grid grid-cols-2 gap-3">
                  {/* Session type */}
                  <div className={cn('p-3 rounded-xl border', typeConfig.bgColor, typeConfig.borderColor)}>
                    <div className="flex items-center gap-2 mb-1">
                      <Icon className={cn('w-4 h-4', typeConfig.color)} aria-hidden="true" />
                      <span className="text-xs text-mtu-gray-400">Oturum Tipi</span>
                    </div>
                    <p className={cn('font-semibold', typeConfig.color)}>
                      {typeConfig.label}
                    </p>
                  </div>

                  {/* Duration */}
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="w-4 h-4 text-mtu-gray-400" aria-hidden="true" />
                      <span className="text-xs text-mtu-gray-400">Süre</span>
                    </div>
                    <p className="font-semibold text-white">
                      {formData.validityDuration} dakika
                    </p>
                  </div>

                  {/* Students */}
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex items-center gap-2 mb-1">
                      <Users className="w-4 h-4 text-mtu-gray-400" aria-hidden="true" />
                      <span className="text-xs text-mtu-gray-400">Öğrenci</span>
                    </div>
                    <p className="font-semibold text-white">
                      {course.studentCount || 0} kişi
                    </p>
                  </div>

                  {/* Location */}
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin className="w-4 h-4 text-mtu-gray-400" aria-hidden="true" />
                      <span className="text-xs text-mtu-gray-400">Konum</span>
                    </div>
                    <p className={`font-semibold ${formData.locationRequired ? 'text-emerald-400' : 'text-mtu-gray-400'}`}>
                      {formData.locationRequired ? `${formData.maxDistance}m içi` : 'Kapalı'}
                    </p>
                  </div>
                </div>

                {/* QR Refresh info */}
                <div className="flex items-center gap-2 text-sm text-mtu-gray-400">
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>QR kod her {formData.qrRefreshInterval} saniyede yenilenecek</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 p-4 border-t border-white/10 bg-white/5">
              <Button
                variant="ghost"
                className="flex-1 text-mtu-gray-400"
                onClick={onClose}
                disabled={isSubmitting}
              >
                İptal
              </Button>
              <Button
                variant="turquoise"
                className="flex-1"
                onClick={onConfirm}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw
                      className={cn('w-4 h-4 mr-2', !reducedMotion && 'animate-spin')}
                      aria-hidden="true"
                    />
                    Başlatılıyor...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" aria-hidden="true" />
                    Başlat
                  </>
                )}
              </Button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
