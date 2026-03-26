'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, BookOpen, Building, Clock, Users,
  MapPin, RefreshCw, AlertTriangle, Beaker, Loader2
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
  const { t } = useTranslation();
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
  const isTheoretical = formData.sessionType === 'Theoretical';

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
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 max-w-md mx-auto bg-white dark:bg-mtu-navy-800 rounded-2xl shadow-xl z-50 overflow-hidden"
          >
            {/* Header — no close button */}
            <div className="flex items-center gap-3 p-4 border-b border-mtu-gray-100 dark:border-white/10">
              <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
                <Play className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
              </div>
              <h3 id="confirm-modal-title" className="text-lg font-bold text-mtu-navy-900 dark:text-white">
                Yoklama Başlat
              </h3>
            </div>

            {/* Content */}
            <div className="p-4 space-y-4">
              {/* Warning — Gold tinted */}
              <div className="flex items-start gap-3 p-3 rounded-xl bg-mtu-gold-50/60 dark:bg-mtu-gold-500/10 border border-mtu-gold-200 dark:border-mtu-gold-500/30">
                <AlertTriangle className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-sm">
                  <p className="font-medium text-mtu-gold-700 dark:text-mtu-gold-400">Dikkat!</p>
                  <p className="text-mtu-gray-600 dark:text-mtu-gray-300 mt-1">
                    Yoklama başlatıldıktan sonra öğrenciler QR kodu tarayarak katılım yapabilir.
                    Oturum süre dolana kadar veya manuel sonlandırılana kadar aktif kalır.
                  </p>
                </div>
              </div>

              {/* Summary */}
              <div className="space-y-3">
                {/* Course — Turquoise tinted */}
                <div className="flex items-center gap-3 p-3 rounded-xl glass-inner bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/10 border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
                  <div className="w-10 h-10 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 flex items-center justify-center flex-shrink-0">
                    <BookOpen className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-mtu-turquoise-600/70 dark:text-mtu-turquoise-400/70">{t('courses.title')}</p>
                    <p className="font-semibold text-mtu-navy-900 dark:text-white truncate">
                      {course.courseCode} - {course.courseName}
                    </p>
                  </div>
                </div>

                {/* Classroom — Navy tinted */}
                <div className="flex items-center gap-3 p-3 rounded-xl glass-inner bg-mtu-navy-50/30 dark:bg-mtu-navy-500/10 border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
                  <div className="w-10 h-10 rounded-lg bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20 flex items-center justify-center flex-shrink-0">
                    <Building className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-300" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-mtu-navy-500/70 dark:text-mtu-navy-300/70">{t('exam.classroom')}</p>
                    <p className="font-semibold text-mtu-navy-900 dark:text-white truncate">
                      {classroom.name}
                      {classroom.buildingName && ` (${classroom.buildingName})`}
                    </p>
                  </div>
                </div>

                {/* Session details grid — each card different color */}
                <div className="grid grid-cols-2 gap-3">
                  {/* Session type — Turquoise or Orange tinted */}
                  <div className={cn(
                    'p-3 rounded-xl glass-inner border',
                    isTheoretical
                      ? 'bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/10 border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20'
                      : 'bg-mtu-orange-50/40 dark:bg-mtu-orange-500/10 border-mtu-orange-200/50 dark:border-mtu-orange-500/20'
                  )}>
                    <div className="flex items-center gap-2 mb-1">
                      <Icon className={cn('w-4 h-4', typeConfig.color)} aria-hidden="true" />
                      <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Oturum Tipi</span>
                    </div>
                    <p className={cn('font-semibold', typeConfig.color)}>
                      {typeConfig.label}
                    </p>
                  </div>

                  {/* Duration — Gold tinted */}
                  <div className="p-3 rounded-xl glass-inner bg-mtu-gold-50/40 dark:bg-mtu-gold-500/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" aria-hidden="true" />
                      <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Süre</span>
                    </div>
                    <p className="font-semibold text-mtu-gold-700 dark:text-mtu-gold-400">
                      {formData.validityDuration} dakika
                    </p>
                  </div>

                  {/* Students — Turquoise tinted */}
                  <div className="p-3 rounded-xl glass-inner bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
                    <div className="flex items-center gap-2 mb-1">
                      <Users className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
                      <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.students')}</span>
                    </div>
                    <p className="font-semibold text-mtu-turquoise-700 dark:text-mtu-turquoise-400">
                      {course.studentCount || 0} kişi
                    </p>
                  </div>

                  {/* Location — Emerald if active, Orange if disabled */}
                  <div className={cn(
                    'p-3 rounded-xl glass-inner border',
                    formData.locationRequired
                      ? 'bg-emerald-50/40 dark:bg-emerald-500/10 border-emerald-200/50 dark:border-emerald-500/20'
                      : 'bg-mtu-orange-50/40 dark:bg-mtu-orange-500/10 border-mtu-orange-200/50 dark:border-mtu-orange-500/20'
                  )}>
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin className={cn(
                        'w-4 h-4',
                        formData.locationRequired
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-mtu-orange-600 dark:text-mtu-orange-400'
                      )} aria-hidden="true" />
                      <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.location')}</span>
                    </div>
                    <p className={cn(
                      'font-semibold',
                      formData.locationRequired
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-mtu-orange-600 dark:text-mtu-orange-400'
                    )}>
                      {formData.locationRequired ? `${formData.maxDistance}m içi` : 'Kapalı'}
                    </p>
                  </div>
                </div>

                {/* QR Refresh info — turquoise accent */}
                <div className="flex items-center gap-2 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                  <RefreshCw className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" aria-hidden="true" />
                  <span>QR kod her <strong className="text-mtu-turquoise-600 dark:text-mtu-turquoise-400">{formData.qrRefreshInterval}</strong> saniyede yenilenecek</span>
                </div>
              </div>
            </div>

            {/* Actions — no X button */}
            <div className="flex gap-3 p-4 border-t border-mtu-gray-100 dark:border-white/10 bg-mtu-navy-50/20 dark:bg-white/5">
              <Button
                variant="ghost"
                className="flex-1"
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
                    <Loader2
                      className={cn('w-4 h-4 mr-2', !reducedMotion && 'animate-spin')}
                      aria-hidden="true"
                    />
                    Başlatılıyor...
                  </>
                ) : (
                  <>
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
