'use client';


import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, BookOpen, Building, Calendar, Clock, Users,
  UserCheck, UserX, Search, Beaker
} from 'lucide-react';
import { Avatar } from '@/components/atoms/Avatar';
import { Badge } from '@/components/atoms/Badge';
import { Input } from '@/components/atoms/Input';
import { Spinner } from '@/components/atoms/Spinner';
import { cn } from '@/utils/cn';
import { getStudentPhotoSrc } from '@/utils/profilePhoto';
import type { SessionDetail, AttendanceStatus } from '../types';
import { sessionStatusConfig, sessionTypeConfig, getAttendanceColor, attendanceStatusConfig } from '../types';

interface SessionDetailModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly session: SessionDetail | null;
  readonly isLoading: boolean;
  readonly reducedMotion?: boolean;
}

const attendanceBadgeVariant: Record<string, 'primary' | 'error' | 'warning' | 'secondary'> = {
  Present: 'primary',
  Absent: 'error',
  Excused: 'secondary',
};

const statusBadgeVariant: Record<string, 'primary' | 'success' | 'error'> = {
  Active: 'primary',
  Completed: 'success',
  Cancelled: 'error',
};

const typeBadgeVariant: Record<string, 'primary' | 'warning'> = {
  Theoretical: 'primary',
  Practical: 'warning',
};

const formatDate = (dateString: string) => {
  
  const date = new Date(dateString);
  return date.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'long',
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

export default function SessionDetailModal({
  isOpen,
  onClose,
  session,
  isLoading,
  reducedMotion = false,
}: Readonly<SessionDetailModalProps>) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | AttendanceStatus>('all');

  useEffect(() => {
  
    const handleKeyDown = (e: KeyboardEvent) => {
  
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredRecords = session?.records.filter(record => {
  
    const matchesSearch =
      record.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      record.studentNumber.includes(searchQuery);
    const matchesStatus = filterStatus === 'all' || record.status === filterStatus;
    return matchesSearch && matchesStatus;
  }) ?? [];

  if (!session && !isLoading) return null;

  const renderLoadingContent = () => (
    <output className="flex-1 flex items-center justify-center" aria-live="polite">
      <Spinner size="lg" aria-hidden="true" />
    </output>
  );

  const renderSessionContent = () => {
  
    if (!session) return null;

    const typeConfig = sessionTypeConfig[session.sessionType];
    const attColor = getAttendanceColor(session.attendanceRate);

    return (
      <>
        {}
        <div className="p-4 border-b border-mtu-navy-200/30 dark:border-white/10">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <Badge variant="outline" size="xs">
                  {session.courseCode}
                </Badge>
                {typeConfig && (
                  <Badge variant={typeBadgeVariant[session.sessionType]} size="xs">
                    {session.sessionType === 'Theoretical' ? (
                      <BookOpen className="w-3 h-3 inline mr-1" aria-hidden="true" />
                    ) : (
                      <Beaker className="w-3 h-3 inline mr-1" aria-hidden="true" />
                    )}
                    {typeConfig.label}
                  </Badge>
                )}
                <Badge
                  variant={statusBadgeVariant[session.status]}
                  size="xs"
                  dot={session.status === 'Active'}
                  dotPulse={session.status === 'Active'}
                >
                  {sessionStatusConfig[session.status].label}
                </Badge>
              </div>
              <h2 id="session-detail-title" className="text-lg font-bold text-mtu-navy-900 dark:text-white truncate">
                {session.courseName}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-mtu-navy-100/60 dark:hover:bg-white/10 transition-colors"
              aria-label="Paneli kapat"
            >
              <X className="w-5 h-5 text-mtu-gray-500 dark:text-mtu-gray-400" aria-hidden="true" />
            </button>
          </div>
        </div>

        {}
        <div className="p-4 border-b border-mtu-navy-200/30 dark:border-white/10 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-2 text-sm">
              <Building className="w-4 h-4 text-mtu-gold-500 dark:text-mtu-gold-400" aria-hidden="true" />
              <span className="font-medium text-mtu-gold-600 dark:text-mtu-gold-400">{session.classroomName}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" aria-hidden="true" />
              <span className="font-medium text-mtu-navy-700 dark:text-mtu-navy-200">{formatDate(session.startTime)}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" aria-hidden="true" />
              <span className="font-medium text-mtu-turquoise-600 dark:text-mtu-turquoise-400">
                {formatTime(session.startTime)}
                {session.endTime && ` - ${formatTime(session.endTime)}`}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Users className="w-4 h-4 text-mtu-orange-500 dark:text-mtu-orange-400" aria-hidden="true" />
              <span className="font-medium text-mtu-orange-600 dark:text-mtu-orange-400">{session.presentCount}/{session.totalStudents} katılım</span>
            </div>
          </div>

          {}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2 rounded-lg glass-inner bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20 text-center">
              <UserCheck className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 mx-auto mb-1" aria-hidden="true" />
              <p className="text-lg font-bold text-mtu-turquoise-600 dark:text-mtu-turquoise-400">{session.presentCount}</p>
              <p className="text-xs text-mtu-turquoise-500 dark:text-mtu-turquoise-400/70">Katıldı</p>
            </div>
            <div className="p-2 rounded-lg glass-inner bg-mtu-orange-50/40 dark:bg-mtu-orange-500/10 border border-mtu-orange-200/30 dark:border-mtu-orange-500/20 text-center">
              <UserX className="w-4 h-4 text-mtu-orange-600 dark:text-mtu-orange-400 mx-auto mb-1" aria-hidden="true" />
              <p className="text-lg font-bold text-mtu-orange-600 dark:text-mtu-orange-400">{session.absentCount}</p>
              <p className="text-xs text-mtu-orange-500 dark:text-mtu-orange-400/70">Katılmadı</p>
            </div>
            <div className={cn(
              'p-2 rounded-lg glass-inner border text-center',
              attColor.bg,
              session.attendanceRate >= 70
                ? 'border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20'
                : session.attendanceRate >= 50
                  ? 'border-mtu-gold-200/30 dark:border-mtu-gold-500/20'
                  : 'border-mtu-orange-200/30 dark:border-mtu-orange-500/20'
            )}>
              <p className={cn('text-lg font-bold', attColor.text)}>
                %{session.attendanceRate.toFixed(0)}
              </p>
              <p className={cn('text-xs', attColor.text, 'opacity-70')}>
                Katılım Oranı
              </p>
            </div>
          </div>
        </div>

        {}
        <div className="p-4 border-b border-mtu-navy-200/30 dark:border-white/10 space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 dark:text-mtu-gray-500" aria-hidden="true" />
              <Input
                type="text"
                placeholder="İsim veya numara ile ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-9 bg-mtu-navy-50/50 dark:bg-white/5 border-mtu-navy-200/50 dark:border-white/10 text-mtu-navy-900 dark:text-white"
                aria-label="Öğrenci ara"
              />
            </div>
          </div>

          {}
          <div className="flex gap-1 p-1 bg-mtu-navy-50/50 dark:bg-white/5 rounded-lg">
            {(['all', 'Present', 'Absent', 'Excused'] as const).map((status) => {
  
              const isSelected = filterStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  aria-current={isSelected ? 'true' : undefined}
                  onClick={() => setFilterStatus(status)}
                  className={cn(
                    'flex-1 px-2 py-1 rounded text-xs font-medium transition-all',
                    isSelected
                      ? 'bg-mtu-turquoise-100/60 text-mtu-turquoise-700 dark:bg-mtu-turquoise-500/20 dark:text-mtu-turquoise-400'
                      : 'text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white'
                  )}
                >
                  {status === 'all' ? 'Tümü' : attendanceStatusConfig[status].label}
                </button>
              );
            })}
          </div>
        </div>

        {}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filteredRecords.length === 0 ? (
            <div className="text-center py-8 text-mtu-gray-500 dark:text-mtu-gray-400">
              Kayıt bulunamadı
            </div>
          ) : (
            filteredRecords.map((record) => {
  
              const recConfig = attendanceStatusConfig[record.status];
              return (
                <div
                  key={record.studentId}
                  className={cn(
                    'flex items-center gap-3 p-3 rounded-lg glass-inner border-l-3',
                    recConfig.borderColor,
                    recConfig.bgColor,
                  )}
                >
                  <div className="relative shrink-0">
                    <Avatar
                      src={getStudentPhotoSrc(record.studentId, record.profilePhotoUpdatedAt)}
                      name={record.fullName}
                      size="sm"
                    />
                    <span className={cn(
                      'absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full ring-2 ring-white dark:ring-mtu-navy-800 flex items-center justify-center',
                      recConfig.bgColor
                    )} aria-hidden="true">
                      {record.status === 'Present' ? (
                        <UserCheck className={cn('w-2.5 h-2.5', recConfig.color)} />
                      ) : (
                        <UserX className={cn('w-2.5 h-2.5', recConfig.color)} />
                      )}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-mtu-navy-900 dark:text-white truncate">
                      {record.fullName}
                    </p>
                    <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                      {record.studentNumber}
                    </p>
                    {record.ipAddress && (
                      <p
                        className="text-[10px] text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5 font-mono"
                        title={record.userAgent ?? undefined}
                      >
                        IP: {record.ipAddress}
                      </p>
                    )}
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      <Badge
                        variant={attendanceBadgeVariant[record.status]}
                        size="xs"
                      >
                        {recConfig.label}
                      </Badge>
                      {record.markSource === 'Manual' && (
                        <span title={record.markedByName ? `Manuel işaretleyen: ${record.markedByName}` : 'Sınıfta öğretmen tarafından manuel işaretlendi'}>
                          <Badge variant="warning" size="xs">
                            Manuel
                          </Badge>
                        </span>
                      )}
                      {record.isLocationValid === false && record.status !== 'Present' && (
                        <span title="QR taradı ama sınıf dışındaydı">
                          <Badge variant="error" size="xs">
                            Sınıf Dışı
                          </Badge>
                        </span>
                      )}
                    </div>
                    {record.attendanceTime && (
                      <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
                        {formatTime(record.attendanceTime)}
                      </p>
                    )}
                    {record.markSource === 'Manual' && record.markedByName && (
                      <p className="text-[10px] text-mtu-gold-600 dark:text-mtu-gold-400 mt-0.5 italic">
                        Onay: {record.markedByName}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </>
    );
  };

  const renderModalContent = () => {
  
    if (isLoading) {
      return renderLoadingContent();
    }
    return renderSessionContent();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reducedMotion ? { duration: 0 } : undefined}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            aria-hidden="true"
          />

          {}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="session-detail-title"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: '100%' }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: '100%' }}
            transition={reducedMotion ? { duration: 0 } : { type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-full max-w-lg bg-white/95 dark:bg-mtu-navy-800/95 backdrop-blur-xl border-l border-mtu-navy-200/30 dark:border-white/10 z-50 flex flex-col"
          >
            {renderModalContent()}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

