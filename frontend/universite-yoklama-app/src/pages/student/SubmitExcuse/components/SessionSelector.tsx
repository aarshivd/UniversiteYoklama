'use client';

import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { Calendar, Clock, MapPin, AlertCircle, CheckCircle } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/cn';
import type { ExcusableAttendance } from '../types';

interface SessionSelectorProps {
  readonly sessions: readonly ExcusableAttendance[];
  readonly selectedId: number | null;
  readonly onSelect: (id: number) => void;
  readonly isLoading?: boolean;
  readonly error?: string | null;
  readonly disabled?: boolean;
}

export default function SessionSelector({
  sessions,
  selectedId,
  onSelect,
  isLoading,
  error,
  disabled,
}: Readonly<SessionSelectorProps>) {
  const reducedMotion = usePrefersReducedMotion();
  const selectedSession = sessions.find((s) => s.attendanceRecordId === selectedId);

  if (isLoading) {
    return (
      <div className="animate-pulse" role="status" aria-label="Oturumlar yükleniyor">
        <div className="h-12 bg-white/10 rounded-xl" aria-hidden="true" />
        <span className="sr-only">Oturumlar yükleniyor...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        aria-live="assertive"
        className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-2"
      >
        <AlertCircle className="w-4 h-4" aria-hidden="true" />
        {error}
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div role="status" className="p-6 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center">
        <div
          className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-3"
          aria-hidden="true"
        >
          <CheckCircle className="w-6 h-6 text-emerald-400" />
        </div>
        <p className="text-sm font-medium text-emerald-400">Mazeret bildirebileceğiniz devamsızlık bulunmuyor</p>
        <p className="text-xs text-mtu-gray-400 mt-1">
          Tüm devamsızlıklarınız için mazeret bildirilmiş veya süre dolmuş
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <label id="session-selector-label" className="block text-sm font-medium text-mtu-gray-300">
        Devamsızlık Seçin <span className="text-red-400">*</span>
      </label>

      <div
        role="radiogroup"
        aria-labelledby="session-selector-label"
        aria-required="true"
        className="space-y-2"
      >
        {sessions.map((session) => {
          const isSelected = session.attendanceRecordId === selectedId;
          const sessionDate = new Date(session.sessionDate);
          const deadlineDate = new Date(session.excuseDeadline);
          const isUrgent = session.remainingDays <= 2;
          const formattedDate = format(sessionDate, 'd MMMM yyyy', { locale: tr });
          const sessionTypeLabel = session.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama';

          return (
            <motion.button
              key={session.attendanceRecordId}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={`${session.courseName}, ${formattedDate}, ${sessionTypeLabel}, ${session.remainingDays} gün kaldı`}
              onClick={() => !disabled && onSelect(session.attendanceRecordId)}
              disabled={disabled}
              whileHover={reducedMotion || disabled ? {} : { scale: 1.01 }}
              whileTap={reducedMotion || disabled ? {} : { scale: 0.99 }}
              className={cn(
                'w-full p-4 rounded-xl text-left transition-all duration-200',
                isSelected
                  ? 'bg-mtu-turquoise-500/20 border-2 border-mtu-turquoise-500/50 ring-1 ring-mtu-turquoise-500/20'
                  : 'bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20',
                disabled && 'opacity-50 cursor-not-allowed',
                !disabled && 'cursor-pointer'
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  {/* Course Info */}
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" size="xs">
                      {session.courseCode}
                    </Badge>
                    <Badge variant="default" size="xs">
                      {sessionTypeLabel}
                    </Badge>
                    {isUrgent && (
                      <Badge
                        variant="error"
                        size="xs"
                        className={cn(!reducedMotion && 'animate-pulse')}
                      >
                        Acil! {session.remainingDays} gün kaldı
                      </Badge>
                    )}
                  </div>

                  {/* Course Name */}
                  <p className="text-sm font-semibold text-white truncate mb-2 m-0">{session.courseName}</p>

                  {/* Session Details */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-mtu-gray-400">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      <time dateTime={sessionDate.toISOString()}>
                        {format(sessionDate, 'd MMMM yyyy, EEEE', { locale: tr })}
                      </time>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-mtu-gray-400">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      <time dateTime={`T${session.sessionStartTime}`}>
                        {session.sessionStartTime?.slice(0, 5)}
                      </time>
                      {' - '}
                      <time dateTime={`T${session.sessionEndTime}`}>
                        {session.sessionEndTime?.slice(0, 5)}
                      </time>
                    </div>
                    {session.classroomName && (
                      <div className="flex items-center gap-2 text-xs text-mtu-gray-400">
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {session.buildingName} - {session.classroomName}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Deadline */}
                  <div className={cn('mt-2 text-xs', isUrgent ? 'text-amber-400' : 'text-mtu-gray-500')}>
                    Son başvuru:{' '}
                    <time dateTime={deadlineDate.toISOString()}>
                      {format(deadlineDate, 'd MMMM yyyy', { locale: tr })}
                    </time>
                  </div>
                </div>

                {/* Selection Indicator */}
                <div
                  className={cn(
                    'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0',
                    isSelected ? 'border-mtu-turquoise-400 bg-mtu-turquoise-500' : 'border-mtu-gray-500 bg-transparent'
                  )}
                  aria-hidden="true"
                >
                  {isSelected && (
                    <motion.div
                      initial={reducedMotion ? { scale: 1 } : { scale: 0 }}
                      animate={{ scale: 1 }}
                      className="w-2 h-2 rounded-full bg-white"
                    />
                  )}
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {selectedSession && (
        <motion.div
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-mtu-turquoise-400 flex items-center gap-1"
          role="status"
          aria-live="polite"
        >
          <CheckCircle className="w-3 h-3" aria-hidden="true" />
          Seçilen oturum: {selectedSession.courseName} -{' '}
          <time dateTime={new Date(selectedSession.sessionDate).toISOString()}>
            {format(new Date(selectedSession.sessionDate), 'd MMMM', { locale: tr })}
          </time>
        </motion.div>
      )}
    </div>
  );
}
