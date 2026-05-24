'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, User, Calendar, BookOpen, Beaker, Zap, MessageSquare, GraduationCap, XCircle, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import type { StudentCalendarSession } from '../types';
import { DAYS_OF_WEEK } from '../types';

interface CalendarSessionModalProps {
  session: StudentCalendarSession | null;
  onClose: () => void;
}

function getDayLabel(dayOfWeek: number): string {
  return DAYS_OF_WEEK.find(d => d.value === dayOfWeek)?.label ?? '';
}

export default function CalendarSessionModal({ session, onClose }: Readonly<CalendarSessionModalProps>) {
  const { t } = useTranslation();
  useEffect(() => {
  
    if (!session) return;

    const handleEscape = (e: KeyboardEvent) => {
  
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [session, onClose]);

  if (!session) return null;

  const isExam = !!session.isExam || !!session.examType;
  const isTheoretical = !isExam && session.sessionType === 'Theoretical';
  const TypeIcon = isExam ? GraduationCap : isTheoretical ? BookOpen : Beaker;

  const headerGradient = isExam
    ? 'from-red-100/80 via-red-50/30 to-transparent border-b border-red-200/60 dark:from-red-500/30 dark:via-red-400/10 dark:to-transparent dark:border-red-500/25'
    : isTheoretical
      ? 'from-mtu-turquoise-100/80 via-mtu-turquoise-50/30 to-transparent border-b border-mtu-turquoise-200/60 dark:from-mtu-turquoise-500/30 dark:via-mtu-turquoise-400/10 dark:to-transparent dark:border-mtu-turquoise-500/25'
      : 'from-mtu-orange-100/80 via-mtu-orange-50/30 to-transparent border-b border-mtu-orange-200/60 dark:from-mtu-orange-500/30 dark:via-mtu-orange-400/10 dark:to-transparent dark:border-mtu-orange-500/25';

  const iconBg = isExam
    ? 'bg-red-100 border-red-200 dark:bg-red-500/25 dark:border-red-400/30'
    : isTheoretical
      ? 'bg-mtu-turquoise-100 border-mtu-turquoise-200 dark:bg-mtu-turquoise-500/25 dark:border-mtu-turquoise-400/30'
      : 'bg-mtu-orange-100 border-mtu-orange-200 dark:bg-mtu-orange-500/25 dark:border-mtu-orange-400/30';
  const iconColor = isExam
    ? 'text-red-600 dark:text-red-400'
    : isTheoretical
      ? 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400'
      : 'text-mtu-orange-600 dark:text-mtu-orange-400';
  const badgeClass = isExam
    ? 'border-red-400 text-red-700 bg-red-50 dark:border-red-500/60 dark:text-red-300 dark:bg-red-500/15'
    : isTheoretical
      ? 'border-mtu-turquoise-400 text-mtu-turquoise-700 bg-mtu-turquoise-50 dark:border-mtu-turquoise-500/60 dark:text-mtu-turquoise-300 dark:bg-mtu-turquoise-500/15'
      : 'border-mtu-orange-400 text-mtu-orange-700 bg-mtu-orange-50 dark:border-mtu-orange-500/60 dark:text-mtu-orange-300 dark:bg-mtu-orange-500/15';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 dark:bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-detail-title"
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 10 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md"
        >
          {}
          <div className="rounded-2xl overflow-hidden shadow-2xl ring-1 ring-mtu-navy-200/50 dark:ring-white/10 bg-white dark:bg-mtu-navy-900">

            {}
            <div className={`px-6 pt-6 pb-5 bg-gradient-to-r ${headerGradient}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  {}
                  <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 ${iconBg}`}>
                    <TypeIcon className={`w-7 h-7 ${iconColor}`} />
                  </div>

                  <div className="min-w-0">
                    {}
                    <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                      <Badge
                        variant="outline"
                        size="xs"
                        className="border-mtu-navy-300 text-mtu-navy-700 bg-mtu-navy-50 dark:border-mtu-navy-400/60 dark:text-mtu-navy-200 dark:bg-mtu-navy-700/50"
                      >
                        {session.courseCode}
                      </Badge>
                      <Badge
                        variant="outline"
                        size="xs"
                        className={`flex items-center gap-1 ${badgeClass}`}
                      >
                        <TypeIcon className="w-2.5 h-2.5" />
                        {isExam ? (session.examTypeLabel || session.examType || t('excuse.exam')) : isTheoretical ? t('courses.theoretical') : t('courses.practical')}
                      </Badge>
                      {session.isOneTime && (
                        <Badge variant="warning" size="xs" className="flex items-center gap-1">
                          <Zap className="w-2.5 h-2.5" />
                          {t('courses.oneTime')}
                        </Badge>
                      )}
                    </div>

                    {}
                    <h2 id="session-detail-title" className="text-lg font-bold text-mtu-navy-900 dark:text-white leading-snug">
                      {session.courseName}
                    </h2>
                  </div>
                </div>

                {}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t('common.close')}
                  className="p-1.5 rounded-lg text-mtu-gray-400 hover:text-mtu-navy-900 hover:bg-mtu-navy-100/60 dark:hover:text-white dark:hover:bg-white/10 transition-colors shrink-0 mt-0.5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {}
            <div className="p-6 space-y-3">
              {}
              <div className="flex items-center gap-3 p-3 rounded-xl bg-mtu-navy-50/60 border border-mtu-navy-100/50 dark:bg-white/5 dark:border-white/8">
                <div className="w-9 h-9 rounded-xl bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 flex items-center justify-center shrink-0">
                  <Calendar className="w-4.5 h-4.5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-mtu-gray-400 dark:text-mtu-gray-500 mb-0.5">{t('courses.dayAndTime')}</p>
                  <p className="text-sm font-semibold text-mtu-navy-900 dark:text-white">
                    {getDayLabel(session.dayOfWeek)}
                    <span className="text-mtu-gray-500 dark:text-mtu-gray-400 font-normal mx-1.5">·</span>
                    <span className="font-mono">{session.startTime.slice(0, 5)}</span>
                    <span className="text-mtu-gray-400 dark:text-mtu-gray-500 mx-1">–</span>
                    <span className="font-mono">{session.endTime.slice(0, 5)}</span>
                  </p>
                </div>
              </div>

              {}
              {session.classroomName && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-mtu-navy-50/60 border border-mtu-navy-100/50 dark:bg-white/5 dark:border-white/8">
                  <div className="w-9 h-9 rounded-xl bg-mtu-navy-100/70 dark:bg-mtu-navy-600/50 flex items-center justify-center shrink-0">
                    <MapPin className="w-4.5 h-4.5 text-mtu-navy-600 dark:text-mtu-navy-200" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-wide text-mtu-gray-400 dark:text-mtu-gray-500 mb-0.5">{t('exam.classroom')}</p>
                    <p className="text-sm font-semibold text-mtu-navy-900 dark:text-white truncate">
                      {session.classroomName}
                      {session.buildingName && (
                        <span className="text-mtu-gray-500 dark:text-mtu-gray-400 font-normal">
                          <span className="mx-1.5">·</span>{session.buildingName}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              )}

              {}
              <div className="flex items-center gap-3 p-3 rounded-xl bg-mtu-navy-50/60 border border-mtu-navy-100/50 dark:bg-white/5 dark:border-white/8">
                <div className="w-9 h-9 rounded-xl bg-mtu-gold-100 dark:bg-mtu-gold-500/20 flex items-center justify-center shrink-0">
                  <User className="w-4.5 h-4.5 text-mtu-gold-600 dark:text-mtu-gold-400" />
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-mtu-gray-400 dark:text-mtu-gray-500 mb-0.5">{t('courses.instructor')}</p>
                  <p className="text-sm font-semibold text-mtu-navy-900 dark:text-white">{session.teacherName}</p>
                </div>
              </div>

              {session.isCancelled && (
                <div className="px-4 py-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                  <p className="text-sm font-medium text-red-700 dark:text-red-300">{t('sessionOverride.badges.cancelled')}</p>
                </div>
              )}
              {session.hasOverride && !session.isCancelled && (
                <div className="px-4 py-3 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 space-y-1">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <p className="text-sm font-medium text-blue-700 dark:text-blue-300">{t('sessionOverride.badges.modified')}</p>
                  </div>
                  {session.overrideClassroomName && (
                    <p className="text-xs text-blue-600 dark:text-blue-400 ml-6">{t('sessionOverride.classroomChanged', { original: session.classroomName, override: session.overrideClassroomName })}</p>
                  )}
                  {session.overrideTeacherName && (
                    <p className="text-xs text-blue-600 dark:text-blue-400 ml-6">{t('sessionOverride.teacherChanged', { teacher: session.overrideTeacherName })}</p>
                  )}
                  {(session.overrideStartTime || session.overrideEndTime) && (
                    <p className="text-xs text-blue-600 dark:text-blue-400 ml-6">{t('sessionOverride.timeChanged', { from: `${session.startTime.slice(0,5)}-${session.endTime.slice(0,5)}`, to: `${(session.overrideStartTime ?? session.startTime).slice(0,5)}-${(session.overrideEndTime ?? session.endTime).slice(0,5)}` })}</p>
                  )}
                  {session.overrideNotes && (
                    <p className="text-xs italic text-blue-600 dark:text-blue-400 ml-6">{t('sessionOverride.labels.notes')}: {session.overrideNotes}</p>
                  )}
                </div>
              )}

              {}
              {session.notes && (
                <div className="p-3 rounded-xl bg-mtu-gold-50 border border-mtu-gold-200/60 dark:bg-mtu-gold-500/10 dark:border-mtu-gold-500/20">
                  <div className="flex items-center gap-2 mb-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-mtu-gold-600 dark:text-mtu-gold-400" />
                    <span className="text-[10px] uppercase tracking-wide text-mtu-gold-600 dark:text-mtu-gold-400">{t('courses.notes')}</span>
                  </div>
                  <p className="text-sm text-mtu-gold-800 dark:text-mtu-gold-200 whitespace-pre-wrap">{session.notes}</p>
                </div>
              )}
            </div>

          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

