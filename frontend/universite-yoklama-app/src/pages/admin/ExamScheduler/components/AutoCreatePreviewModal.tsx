'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '@/hooks/useTranslation';
import { Sparkles, X, AlertTriangle, Info, Loader2 } from 'lucide-react';
import { examApi } from '@/services/api';
import type { CourseExamStatus } from '@/types/exam.types';

interface AutoCreatePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  semesterId: number;
  semesterName?: string;
  onConfirm: () => Promise<void>;
  isCreating: boolean;
}

type MissingExamCount = {
  midterm: number;
  final: number;
  makeup: number;
};

export default function AutoCreatePreviewModal({
  isOpen,
  onClose,
  semesterId,
  semesterName,
  onConfirm,
  isCreating,
}: AutoCreatePreviewModalProps) {
  const { t } = useTranslation();
  const [statuses, setStatuses] = useState<CourseExamStatus[] | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setStatuses(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setIsFetching(true);
    setError(null);

    examApi
      .getCourseExamStatuses(semesterId)
      .then((data) => {
        if (!cancelled) setStatuses(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'fetch failed');
      })
      .finally(() => {
        if (!cancelled) setIsFetching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, semesterId]);

  const missing: MissingExamCount = useMemo(() => {
    if (!statuses) return { midterm: 0, final: 0, makeup: 0 };
    return statuses.reduce(
      (acc, s) => ({
        midterm: acc.midterm + (s.midtermExam ? 0 : 1),
        final: acc.final + (s.finalExam ? 0 : 1),
        makeup: acc.makeup + (s.makeupExam ? 0 : 1),
      }),
      { midterm: 0, final: 0, makeup: 0 },
    );
  }, [statuses]);

  const eligibleCourseCount = useMemo(() => {
    if (!statuses) return 0;
    return statuses.filter(
      (s) => !s.midtermExam || !s.finalExam || !s.makeupExam,
    ).length;
  }, [statuses]);

  const totalMissing = missing.midterm + missing.final + missing.makeup;

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 24 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 24 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-mtu-navy-900 shadow-2xl border border-mtu-navy-100 dark:border-mtu-navy-700 overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-mtu-turquoise-500 via-mtu-navy-600 to-mtu-orange-500 text-white">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-white/15 backdrop-blur-sm border border-white/20">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold leading-tight">
                  {t('exam.autoCreatePreviewTitle')}
                </h2>
                <p className="text-xs text-white/80 mt-0.5">
                  {t('exam.autoCreatePreviewSubtitle')}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              disabled={isCreating}
              className="p-1.5 rounded-lg hover:bg-white/15 transition disabled:opacity-50"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-4">
            {isFetching ? (
              <div className="flex flex-col items-center justify-center py-8 gap-3 text-mtu-gray-500">
                <Loader2 className="w-8 h-8 animate-spin" />
                <p className="text-sm">{t('common.loading')}</p>
              </div>
            ) : error ? (
              <div className="flex items-start gap-3 p-4 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <p className="text-sm">{error}</p>
              </div>
            ) : totalMissing === 0 ? (
              <div className="flex items-start gap-3 p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300">
                <Info className="w-5 h-5 shrink-0 mt-0.5" />
                <p className="text-sm font-medium">
                  {t('exam.autoCreatePreviewNoMissing')}
                </p>
              </div>
            ) : (
              <>
                <p className="text-sm font-semibold text-mtu-navy-800 dark:text-mtu-gray-200">
                  {t('exam.autoCreatePreviewSummary', {
                    eligible: eligibleCourseCount,
                    semester: semesterName ?? '-',
                  })}
                </p>

                <div className="grid grid-cols-3 gap-3">
                  <div className="flex flex-col items-center p-3 rounded-lg bg-mtu-turquoise-50 dark:bg-mtu-turquoise-950/30 border border-mtu-turquoise-200 dark:border-mtu-turquoise-700">
                    <span className="text-xl font-bold text-mtu-turquoise-700 dark:text-mtu-turquoise-300">
                      {missing.midterm}
                    </span>
                    <span className="text-[11px] font-medium text-mtu-turquoise-700 dark:text-mtu-turquoise-300 text-center mt-1">
                      {t('exam.autoCreatePreviewMidterm')}
                    </span>
                  </div>
                  <div className="flex flex-col items-center p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-700">
                    <span className="text-xl font-bold text-red-700 dark:text-red-300">
                      {missing.final}
                    </span>
                    <span className="text-[11px] font-medium text-red-700 dark:text-red-300 text-center mt-1">
                      {t('exam.autoCreatePreviewFinal')}
                    </span>
                  </div>
                  <div className="flex flex-col items-center p-3 rounded-lg bg-mtu-orange-50 dark:bg-mtu-orange-950/30 border border-mtu-orange-200 dark:border-mtu-orange-700">
                    <span className="text-xl font-bold text-mtu-orange-700 dark:text-mtu-orange-300">
                      {missing.makeup}
                    </span>
                    <span className="text-[11px] font-medium text-mtu-orange-700 dark:text-mtu-orange-300 text-center mt-1">
                      {t('exam.autoCreatePreviewMakeup')}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-mtu-navy-100 dark:border-mtu-navy-700">
                  <div className="flex items-start gap-2 text-xs text-mtu-gray-600 dark:text-mtu-gray-400">
                    <Info className="w-4 h-4 shrink-0 mt-0.5 text-mtu-turquoise-500" />
                    <span>{t('exam.autoCreatePreviewNoteHour')}</span>
                  </div>
                  <div className="flex items-start gap-2 text-xs text-mtu-gray-600 dark:text-mtu-gray-400">
                    <Info className="w-4 h-4 shrink-0 mt-0.5 text-mtu-turquoise-500" />
                    <span>{t('exam.autoCreatePreviewNoteSkipExisting')}</span>
                  </div>
                  <div className="flex items-start gap-2 text-xs text-mtu-gray-600 dark:text-mtu-gray-400">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-mtu-gold-500" />
                    <span>{t('exam.autoCreatePreviewNoteSemesterRange')}</span>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 px-6 py-4 bg-mtu-navy-50/60 dark:bg-mtu-navy-800/60 border-t border-mtu-navy-100 dark:border-mtu-navy-700">
            <button
              onClick={onClose}
              disabled={isCreating}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-mtu-navy-700 dark:text-mtu-gray-300 hover:bg-mtu-navy-100 dark:hover:bg-mtu-navy-700 transition disabled:opacity-50"
            >
              {t('exam.autoCreatePreviewCancel')}
            </button>
            <button
              onClick={onConfirm}
              disabled={isCreating || isFetching || totalMissing === 0 || !!error}
              className="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-bold text-white bg-gradient-to-r from-mtu-turquoise-500 to-mtu-navy-600 shadow-md shadow-mtu-turquoise-500/30 hover:shadow-lg hover:from-mtu-turquoise-600 hover:to-mtu-navy-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t('exam.autoCreatePreviewCreating')}
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {t('exam.autoCreatePreviewConfirm')}
                </>
              )}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
