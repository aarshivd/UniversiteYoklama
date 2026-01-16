'use client';

import { motion } from 'framer-motion';
import {
  Calendar, Clock, Users, BookOpen, Building,
  ChevronLeft, ChevronRight, Eye, Beaker
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import type { SessionSummary } from '../types';
import { sessionStatusConfig, sessionTypeConfig } from '../types';

interface SessionTableProps {
  sessions: SessionSummary[];
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onViewDetail: (sessionId: number) => void;
  isLoading: boolean;
}

export default function SessionTable({
  sessions,
  currentPage,
  totalPages,
  onPageChange,
  onViewDetail,
  isLoading,
}: SessionTableProps) {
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
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="h-20 rounded-xl bg-white/5 border border-white/10 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="text-center py-12">
        <Calendar className="w-12 h-12 text-mtu-gray-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-white mb-2">Oturum Bulunamadı</h3>
        <p className="text-mtu-gray-400">
          Seçili kriterlere uygun oturum bulunmuyor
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

          return (
            <motion.div
              key={session.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
            >
              <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                {/* Course Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <Badge variant="outline" size="xs">
                      {session.courseCode}
                    </Badge>
                    <Badge
                      variant="soft"
                      size="xs"
                      className={typeConfig.bgColor}
                    >
                      <span className={typeConfig.color}>
                        {session.sessionType === 'Theoretical' ? (
                          <BookOpen className="w-3 h-3 inline mr-1" />
                        ) : (
                          <Beaker className="w-3 h-3 inline mr-1" />
                        )}
                        {typeConfig.label}
                      </span>
                    </Badge>
                    <Badge
                      variant="soft"
                      size="xs"
                      className={`${statusConfig.bgColor} ${statusConfig.borderColor}`}
                    >
                      <span className={statusConfig.color}>{statusConfig.label}</span>
                    </Badge>
                  </div>
                  <h4 className="font-semibold text-white truncate">
                    {session.courseName}
                  </h4>
                  <div className="flex items-center gap-3 mt-1 text-sm text-mtu-gray-400">
                    <div className="flex items-center gap-1">
                      <Building className="w-4 h-4" />
                      <span>{session.classroomName}</span>
                    </div>
                  </div>
                </div>

                {/* Date & Time */}
                <div className="flex items-center gap-4 lg:gap-6 flex-wrap">
                  <div className="text-sm">
                    <div className="flex items-center gap-1 text-mtu-gray-400 mb-1">
                      <Calendar className="w-4 h-4" />
                      <span>{formatDate(session.startTime)}</span>
                    </div>
                    <div className="flex items-center gap-1 text-mtu-gray-500">
                      <Clock className="w-4 h-4" />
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
                        <Users className="w-4 h-4" />
                      </div>
                      <p className="text-sm font-semibold text-white">
                        {session.presentCount}/{session.totalStudents}
                      </p>
                    </div>
                    <div
                      className={`
                        text-center px-3 py-1 rounded-lg
                        ${session.attendanceRate >= 70
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : session.attendanceRate >= 50
                            ? 'bg-amber-500/20 text-amber-400'
                            : 'bg-red-500/20 text-red-400'
                        }
                      `}
                    >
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
                  >
                    <Eye className="w-4 h-4 mr-1" />
                    Detay
                  </Button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          <p className="text-sm text-mtu-gray-400">
            Sayfa {currentPage} / {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="border-white/20 text-white hover:bg-white/10 disabled:opacity-50"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="border-white/20 text-white hover:bg-white/10 disabled:opacity-50"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
