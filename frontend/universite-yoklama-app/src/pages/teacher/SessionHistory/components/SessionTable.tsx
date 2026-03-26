'use client';

import { useTranslation } from '@/hooks/useTranslation';
import { motion } from 'framer-motion';
import {
  Calendar, Clock, Users, BookOpen, Building,
  ChevronLeft, ChevronRight, Beaker, GraduationCap
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { cn } from '@/utils/cn';
import type { SessionSummary } from '../types';
import { sessionStatusConfig, sessionTypeConfig, getAttendanceColor } from '../types';

interface SessionTableProps {
  readonly sessions: readonly SessionSummary[];
  readonly currentPage: number;
  readonly totalPages: number;
  readonly onPageChange: (page: number) => void;
  readonly onViewDetail: (sessionId: string) => void;
  readonly isLoading: boolean;
  readonly reducedMotion?: boolean;
}

// Badge variant mapping for session status
const statusBadgeVariant: Record<string, 'primary' | 'success' | 'error'> = {
  Active: 'primary',
  Completed: 'success',
  Cancelled: 'error',
};

// Badge variant mapping for session type
const typeBadgeVariant: Record<string, 'primary' | 'warning' | 'error'> = {
  Theoretical: 'primary',
  Practical: 'warning',
  Midterm: 'error',
  Final: 'error',
  Makeup: 'error',
};

export default function SessionTable({
  sessions,
  currentPage,
  totalPages,
  onPageChange,
  onViewDetail,
  isLoading,
  reducedMotion = false,
}: Readonly<SessionTableProps>) {
  const { t } = useTranslation();
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <output className="block space-y-3" aria-live="polite">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className={cn(
              'h-20 rounded-xl bg-mtu-navy-50/30 dark:bg-white/5 border border-mtu-navy-200/20 dark:border-white/10',
              !reducedMotion && 'animate-pulse'
            )}
          />
        ))}
      </output>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-mtu-turquoise-100/80 dark:bg-mtu-turquoise-500/10 flex items-center justify-center">
          <Calendar className="w-7 h-7 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
        </div>
        <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">{t('teacher.sessionNotFound')}</h3>
        <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
          {t('teacher.sessionNotFoundDesc')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Session List */}
      <div className="space-y-3">
        {sessions.map((session, index) => {
          const statusConfig = sessionStatusConfig[session.status];
          const typeConfig = sessionTypeConfig[session.sessionType];
          const attColor = getAttendanceColor(session.attendanceRate);

          return (
            <motion.article
              key={session.id}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
              className={cn(
                'p-4 rounded-xl glass-inner border-l-3 hover:shadow-md transition-all',
                attColor.border,
                attColor.bg,
              )}
              aria-label={`${session.courseName} - ${formatDate(session.startTime)}`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                {/* Course Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <Badge variant="outline" size="xs">
                      {session.courseCode}
                    </Badge>
                    <Badge
                      variant={typeBadgeVariant[session.sessionType] || 'primary'}
                      size="xs"
                    >
                      {['Midterm', 'Final', 'Makeup'].includes(session.sessionType) ? (
                        <GraduationCap className="w-3 h-3 inline mr-1" aria-hidden="true" />
                      ) : session.sessionType === 'Theoretical' ? (
                        <BookOpen className="w-3 h-3 inline mr-1" aria-hidden="true" />
                      ) : (
                        <Beaker className="w-3 h-3 inline mr-1" aria-hidden="true" />
                      )}
                      {typeConfig?.label || session.sessionType}
                    </Badge>
                    <Badge
                      variant={statusBadgeVariant[session.status]}
                      size="xs"
                      dot={session.status === 'Active'}
                      dotPulse={session.status === 'Active'}
                    >
                      {statusConfig.label}
                    </Badge>
                  </div>
                  <h4 className="font-semibold text-mtu-navy-900 dark:text-white truncate">
                    {session.courseName}
                  </h4>
                  <div className="flex items-center gap-3 mt-1 text-sm">
                    <div className="flex items-center gap-1.5">
                      <Building className="w-4 h-4 text-mtu-gold-500 dark:text-mtu-gold-400" aria-hidden="true" />
                      <span className="font-medium text-mtu-gold-600 dark:text-mtu-gold-400">{session.classroomName}</span>
                    </div>
                  </div>
                </div>

                {/* Date & Time */}
                <div className="flex items-center gap-4 lg:gap-6 flex-wrap">
                  <div className="text-sm">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Calendar className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" aria-hidden="true" />
                      <span className="font-medium text-mtu-navy-700 dark:text-mtu-navy-200">{formatDate(session.startTime)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" aria-hidden="true" />
                      <span className="font-medium text-mtu-turquoise-600 dark:text-mtu-turquoise-400">
                        {formatTime(session.startTime)}
                        {session.endTime && ` - ${formatTime(session.endTime)}`}
                      </span>
                    </div>
                  </div>

                  {/* Attendance Stats */}
                  <div className="flex items-center gap-3">
                    <div className="text-center">
                      <div className="flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-mtu-gold-500 dark:text-mtu-gold-400" aria-hidden="true" />
                      </div>
                      <p className="text-sm font-bold text-mtu-navy-700 dark:text-mtu-navy-200">
                        <span className="text-mtu-turquoise-600 dark:text-mtu-turquoise-400">{session.presentCount}</span>
                        <span className="text-mtu-gray-400">/</span>
                        <span className="text-mtu-navy-600 dark:text-mtu-navy-300">{session.totalStudents}</span>
                      </p>
                    </div>
                    <span className={cn(
                      'px-3 py-1 rounded-lg text-sm font-bold',
                      attColor.bg,
                      attColor.text,
                    )}>
                      %{session.attendanceRate.toFixed(0)}
                    </span>
                  </div>

                  {/* Actions */}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onViewDetail(session.id)}
                    className="text-mtu-turquoise-600 dark:text-mtu-turquoise-400 hover:bg-mtu-turquoise-50/60 dark:hover:bg-mtu-turquoise-500/10"
                    aria-label={`${session.courseName} ${t('teacher.detail')}`}
                  >
                    {t('teacher.detail')}
                  </Button>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <nav className="flex items-center justify-between pt-4 border-t border-mtu-navy-200/30 dark:border-white/10" aria-label={t('teacher.pagination')}>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400" aria-live="polite">
            {t('teacher.pageOf', { current: String(currentPage), total: String(totalPages) })}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="border-mtu-navy-200/50 dark:border-white/20 text-mtu-navy-700 dark:text-white hover:bg-mtu-navy-50/50 dark:hover:bg-white/10 disabled:opacity-50"
              aria-label={t('teacher.previousPage')}
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="border-mtu-navy-200/50 dark:border-white/20 text-mtu-navy-700 dark:text-white hover:bg-mtu-navy-50/50 dark:hover:bg-white/10 disabled:opacity-50"
              aria-label={t('teacher.nextPage')}
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
}
