'use client';

import { motion } from 'framer-motion';
import {
  Calendar, Clock, Users, BookOpen, Building,
  ChevronLeft, ChevronRight, Eye, Beaker
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { cn } from '@/utils/cn';
import type { SessionSummary } from '../types';
import { sessionStatusConfig, sessionTypeConfig } from '../types';

interface SessionTableProps {
  readonly sessions: readonly SessionSummary[];
  readonly currentPage: number;
  readonly totalPages: number;
  readonly onPageChange: (page: number) => void;
  readonly onViewDetail: (sessionId: string) => void;
  readonly isLoading: boolean;
  readonly reducedMotion?: boolean;
}

export default function SessionTable({
  sessions,
  currentPage,
  totalPages,
  onPageChange,
  onViewDetail,
  isLoading,
  reducedMotion = false,
}: Readonly<SessionTableProps>) {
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
              'h-20 rounded-xl bg-white/5 border border-white/10',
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
        <Calendar className="w-12 h-12 text-mtu-gray-500 mx-auto mb-4" aria-hidden="true" />
        <h3 className="text-lg font-semibold text-white mb-2">Oturum Bulunamadı</h3>
        <p className="text-mtu-gray-400">
          Seçili kriterlere uygun oturum bulunmuyor
        </p>
      </div>
    );
  }

  // Helper function to get attendance rate color classes
  const getAttendanceRateClasses = (rate: number): string => {
    if (rate >= 70) return 'bg-emerald-500/20 text-emerald-400';
    if (rate >= 50) return 'bg-amber-500/20 text-amber-400';
    return 'bg-red-500/20 text-red-400';
  };

  return (
    <div className="space-y-4">
      {/* Session List */}
      <div className="space-y-3">
        {sessions.map((session, index) => {
          const statusConfig = sessionStatusConfig[session.status];
          const typeConfig = sessionTypeConfig[session.sessionType];

          return (
            <motion.article
              key={session.id}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
              className="p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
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
                      variant="default"
                      size="xs"
                      className={typeConfig.bgColor}
                    >
                      <span className={typeConfig.color}>
                        {session.sessionType === 'Theoretical' ? (
                          <BookOpen className="w-3 h-3 inline mr-1" aria-hidden="true" />
                        ) : (
                          <Beaker className="w-3 h-3 inline mr-1" aria-hidden="true" />
                        )}
                        {typeConfig.label}
                      </span>
                    </Badge>
                    <Badge
                      variant="default"
                      size="xs"
                      className={cn(statusConfig.bgColor, statusConfig.borderColor)}
                    >
                      <span className={statusConfig.color}>{statusConfig.label}</span>
                    </Badge>
                  </div>
                  <h4 className="font-semibold text-white truncate">
                    {session.courseName}
                  </h4>
                  <div className="flex items-center gap-3 mt-1 text-sm text-mtu-gray-400">
                    <div className="flex items-center gap-1">
                      <Building className="w-4 h-4" aria-hidden="true" />
                      <span>{session.classroomName}</span>
                    </div>
                  </div>
                </div>

                {/* Date & Time */}
                <div className="flex items-center gap-4 lg:gap-6 flex-wrap">
                  <div className="text-sm">
                    <div className="flex items-center gap-1 text-mtu-gray-400 mb-1">
                      <Calendar className="w-4 h-4" aria-hidden="true" />
                      <span>{formatDate(session.startTime)}</span>
                    </div>
                    <div className="flex items-center gap-1 text-mtu-gray-500">
                      <Clock className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {formatTime(session.startTime)}
                        {session.endTime && ` - ${formatTime(session.endTime)}`}
                      </span>
                    </div>
                  </div>

                  {/* Attendance Stats */}
                  <div className="flex items-center gap-3">
                    <div className="text-center">
                      <div className="flex items-center gap-1 text-mtu-gray-400">
                        <Users className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <p className="text-sm font-semibold text-white">
                        {session.presentCount}/{session.totalStudents}
                      </p>
                    </div>
                    <div className={cn('text-center px-3 py-1 rounded-lg', getAttendanceRateClasses(session.attendanceRate))}>
                      <p className="text-sm font-bold">
                        %{session.attendanceRate.toFixed(0)}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onViewDetail(session.id)}
                    className="text-mtu-turquoise-400 hover:bg-mtu-turquoise-500/10"
                    aria-label={`${session.courseName} oturumunun detaylarını gör`}
                  >
                    <Eye className="w-4 h-4 mr-1" aria-hidden="true" />
                    Detay
                  </Button>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <nav className="flex items-center justify-between pt-4 border-t border-white/10" aria-label="Sayfalama">
          <p className="text-sm text-mtu-gray-400" aria-live="polite">
            Sayfa {currentPage} / {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="border-white/20 text-white hover:bg-white/10 disabled:opacity-50"
              aria-label="Önceki sayfa"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="border-white/20 text-white hover:bg-white/10 disabled:opacity-50"
              aria-label="Sonraki sayfa"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
}
