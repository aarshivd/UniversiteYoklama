'use client';


import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Calendar, Clock, MapPin, AlertCircle, CheckCircle, BookOpen, Beaker, TimerOff, GraduationCap } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cn } from '@/utils/cn';
import type { ExcusableAttendance } from '../types';
import { getCurrentDateFnsLocale } from '@/utils/date';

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

  const [filter, setFilter] = useState<'active' | 'expired' | 'all'>('active');

  // Split into active and expired groups
  const { activeSessions, expiredSessions } = useMemo(() => {
  
    const active: ExcusableAttendance[] = [];
    const expired: ExcusableAttendance[] = [];
    for (const session of sessions) {
      if (session.isExpired) {
        expired.push(session);
      } else {
        active.push(session);
      }
    }
    return { activeSessions: active, expiredSessions: expired };
  }, [sessions]);

  if (isLoading) {
    return (
      <div className="animate-pulse" role="status" aria-label="Oturumlar yükleniyor">
        <div className="h-12 bg-mtu-navy-100 dark:bg-white/10 rounded-xl" aria-hidden="true" />
        <span className="sr-only">{'Oturumlar yükleniyor...'}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        aria-live="assertive"
        className="p-4 rounded-xl bg-mtu-orange-50 dark:bg-mtu-orange-500/10 border border-mtu-orange-300 dark:border-mtu-orange-500/30 text-mtu-orange-700 dark:text-mtu-orange-400 text-sm flex items-center gap-2"
      >
        <AlertCircle className="w-4 h-4" aria-hidden="true" />
        {error}
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div role="status" className="p-6 rounded-xl bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-300 dark:border-mtu-turquoise-500/30 text-center">
        <div
          className="w-12 h-12 rounded-full bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 flex items-center justify-center mx-auto mb-3"
          aria-hidden="true"
        >
          <CheckCircle className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        </div>
        <p className="text-sm font-medium text-mtu-turquoise-700 dark:text-mtu-turquoise-400">
          {'Mazeret bildirebileceğiniz devamsızlık bulunmuyor'}
        </p>
        <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
          {'Tüm devamsızlıklarınız için mazeret bildirilmiş veya süre dolmuş'}
        </p>
      </div>
    );
  }

  const renderSession = (session: ExcusableAttendance, isExpiredSession: boolean) => {
  
    const isSelected = !isExpiredSession && session.attendanceRecordId === selectedId;
    const sessionDate = new Date(session.sessionDate);
    const deadlineDate = new Date(session.excuseDeadline);
    const isUrgent = !isExpiredSession && session.remainingDays <= 2;
    const isExam = !!session.isExam || !!session.examType;
    const isTheoretical = !isExam && (session.sessionType === 'Theoretical' || session.sessionType === 'Teorik');
    const sessionTypeLabel = isExam
      ? (session.examTypeName ? `${session.examTypeName} Sınavı` : 'Sınav')
      : (isTheoretical ? 'Teorik' : 'Uygulama');
    const TypeIcon = isExam ? GraduationCap : (isTheoretical ? BookOpen : Beaker);

    return (
      <motion.button
        key={session.attendanceRecordId}
        type="button"
        role={isExpiredSession ? undefined : 'radio'}
        aria-checked={isExpiredSession ? undefined : isSelected}
        aria-label={
          isExpiredSession
            ? `${session.courseName}, ${format(sessionDate, 'd MMMM yyyy', { locale: getCurrentDateFnsLocale() })}, ${sessionTypeLabel}, süresi dolmuş`
            : `${session.courseName}, ${format(sessionDate, 'd MMMM yyyy', { locale: getCurrentDateFnsLocale() })}, ${sessionTypeLabel}, ${session.remainingDays} gün kaldı`
        }
        aria-disabled={isExpiredSession || disabled}
        onClick={() => !isExpiredSession && !disabled && onSelect(session.attendanceRecordId)}
        disabled={isExpiredSession || disabled}
        whileHover={reducedMotion || isExpiredSession || disabled ? {} : { scale: 1.01 }}
        whileTap={reducedMotion || isExpiredSession || disabled ? {} : { scale: 0.99 }}
        className={cn(
          'w-full p-4 rounded-xl text-left transition-all duration-200',
          isExpiredSession
            ? 'bg-mtu-gray-50 dark:bg-white/5 border border-mtu-gray-200 dark:border-white/10 opacity-60 cursor-not-allowed'
            : isSelected
              ? 'bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/20 border-2 border-mtu-turquoise-400 dark:border-mtu-turquoise-500/50 ring-1 ring-mtu-turquoise-500/20'
              : 'bg-white/60 dark:bg-white/5 border border-mtu-gray-200 dark:border-white/10 hover:bg-mtu-turquoise-50/30 dark:hover:bg-white/10 hover:border-mtu-turquoise-300 dark:hover:border-white/20',
          !isExpiredSession && disabled && 'opacity-50 cursor-not-allowed',
          !isExpiredSession && !disabled && 'cursor-pointer'
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            {/* Course Info */}
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <Badge variant="outline" size="xs" className="border-mtu-navy-300 text-mtu-navy-700 dark:text-mtu-navy-200">
                {session.courseCode}
              </Badge>
              <Badge
                variant="outline"
                size="xs"
                className={cn(
                  'flex items-center gap-1',
                  isExam
                    ? 'border-red-400 text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-500/10'
                    : isTheoretical
                      ? 'border-mtu-turquoise-400 text-mtu-turquoise-700 dark:text-mtu-turquoise-400 bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10'
                      : 'border-mtu-orange-400 text-mtu-orange-700 dark:text-mtu-orange-400 bg-mtu-orange-50 dark:bg-mtu-orange-500/10'
                )}
              >
                <TypeIcon className="w-3 h-3" />
                {sessionTypeLabel}
              </Badge>
              {isExpiredSession && (
                <Badge variant="default" size="xs" className="bg-mtu-gray-200 dark:bg-mtu-gray-600 text-mtu-gray-600 dark:text-mtu-gray-300 flex items-center gap-1">
                  <TimerOff className="w-3 h-3" />
                  {'Süre dolmuş'}
                </Badge>
              )}
              {isUrgent && (
                <Badge
                  variant="error"
                  size="xs"
                  className={cn(!reducedMotion && 'animate-pulse')}
                >
                  {'Acil! '}{session.remainingDays}{' gün kaldı'}
                </Badge>
              )}
            </div>

            {/* Course Name */}
            <p className="text-sm font-semibold text-mtu-navy-900 dark:text-white truncate mb-2 m-0">{session.courseName}</p>

            {/* Session Details */}
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <time dateTime={sessionDate.toISOString()}>
                  {format(sessionDate, 'd MMMM yyyy, EEEE', { locale: getCurrentDateFnsLocale() })}
                </time>
              </div>
              <div className="flex items-center gap-2 text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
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
                <div className="flex items-center gap-2 text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {session.buildingName} - {session.classroomName}
                  </span>
                </div>
              )}
            </div>

            {/* Deadline */}
            {!isExpiredSession && (
              <div className={cn('mt-2 text-xs', isUrgent ? 'text-mtu-orange-600 dark:text-mtu-orange-400' : 'text-mtu-gray-500 dark:text-mtu-gray-500')}>
                {'Son başvuru: '}
                <time dateTime={deadlineDate.toISOString()}>
                  {format(deadlineDate, 'd MMMM yyyy', { locale: getCurrentDateFnsLocale() })}
                </time>
              </div>
            )}
          </div>

          {/* Selection Indicator */}
          {!isExpiredSession && (
            <div
              className={cn(
                'w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0',
                isSelected ? 'border-mtu-turquoise-400 bg-mtu-turquoise-500' : 'border-mtu-gray-400 dark:border-mtu-gray-500 bg-transparent'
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
          )}
        </div>
      </motion.button>
    );
  };

  const filterTabs: { value: 'active' | 'expired' | 'all'; label: string; count: number }[] = [
    { value: 'active', label: 'Aktif', count: activeSessions.length },
    { value: 'expired', label: 'Süresi Dolmuş', count: expiredSessions.length },
    { value: 'all', label: 'Tümü', count: sessions.length },
  ];

  return (
    <div className="space-y-3">
      <label id="session-selector-label" className="block text-sm font-medium text-mtu-gray-600 dark:text-mtu-gray-400">
        {'Devamsızlık Seçin'} <span className="text-mtu-orange-500">*</span>
      </label>

      {/* Filter Tabs */}
      <div className="flex gap-2" role="tablist" aria-label="Oturum filtresi">
        {filterTabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={filter === tab.value}
            onClick={() => setFilter(tab.value)}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 flex items-center gap-1.5',
              filter === tab.value
                ? 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-700 dark:text-mtu-turquoise-400 border border-mtu-turquoise-300 dark:border-mtu-turquoise-500/30'
                : 'bg-white/60 dark:bg-white/5 text-mtu-gray-600 dark:text-mtu-gray-400 border border-mtu-gray-200 dark:border-white/10 hover:bg-mtu-gray-50 dark:hover:bg-white/10'
            )}
          >
            {tab.label}
            <span className={cn(
              'text-[10px] px-1.5 py-0.5 rounded-full font-semibold',
              filter === tab.value
                ? 'bg-mtu-turquoise-200 dark:bg-mtu-turquoise-500/30 text-mtu-turquoise-800 dark:text-mtu-turquoise-300'
                : 'bg-mtu-gray-200 dark:bg-white/10 text-mtu-gray-600 dark:text-mtu-gray-400'
            )}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Active sessions empty info (shown only in active tab) */}
      {filter === 'active' && activeSessions.length === 0 && (
        <div className="p-4 rounded-xl bg-mtu-gold-50 dark:bg-mtu-gold-500/10 border border-mtu-gold-300 dark:border-mtu-gold-500/30 text-center">
          <p className="text-sm font-medium text-mtu-gold-700 dark:text-mtu-gold-400">
            {'Mazeret bildirilebilecek aktif devamsızlık bulunmuyor'}
          </p>
          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            {'Süresi dolmuş devamsızlıklarınızı görmek için "Süresi Dolmuş" sekmesine tıklayın'}
          </p>
        </div>
      )}

      {/* Active sessions (selectable) */}
      {(filter === 'active' || filter === 'all') && activeSessions.length > 0 && (
        <div
          role="radiogroup"
          aria-labelledby="session-selector-label"
          aria-required="true"
          className="space-y-2"
        >
          {activeSessions.map((session) => renderSession(session, false))}
        </div>
      )}

      {/* Separator in "all" view */}
      {filter === 'all' && activeSessions.length > 0 && expiredSessions.length > 0 && (
        <div className="flex items-center gap-2 text-xs text-mtu-gray-500 dark:text-mtu-gray-400 pt-2">
          <TimerOff className="w-3.5 h-3.5" />
          <span className="font-medium">{'Süresi Dolmuş'} ({expiredSessions.length})</span>
          <div className="flex-1 h-px bg-mtu-gray-200 dark:bg-white/10" />
        </div>
      )}

      {/* Expired sessions */}
      {(filter === 'expired' || filter === 'all') && expiredSessions.length > 0 && (
        <div className="space-y-2">
          {expiredSessions.map((session) => renderSession(session, true))}
        </div>
      )}

      {/* Expired empty info */}
      {filter === 'expired' && expiredSessions.length === 0 && (
        <div className="p-4 rounded-xl bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-300 dark:border-mtu-turquoise-500/30 text-center">
          <p className="text-sm font-medium text-mtu-turquoise-700 dark:text-mtu-turquoise-400">
            {'Süresi dolmuş devamsızlık bulunmuyor'}
          </p>
        </div>
      )}

      {selectedSession && (
        <motion.div
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-mtu-turquoise-600 dark:text-mtu-turquoise-400 flex items-center gap-1"
          role="status"
          aria-live="polite"
        >
          <CheckCircle className="w-3 h-3" aria-hidden="true" />
          {'Seçilen oturum: '}{selectedSession.courseName}{' - '}
          <time dateTime={new Date(selectedSession.sessionDate).toISOString()}>
            {format(new Date(selectedSession.sessionDate), 'd MMMM', { locale: getCurrentDateFnsLocale() })}
          </time>
        </motion.div>
      )}
    </div>
  );
}
