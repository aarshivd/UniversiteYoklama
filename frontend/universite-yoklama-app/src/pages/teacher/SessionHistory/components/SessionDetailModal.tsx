'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, BookOpen, Building, Calendar, Clock, Users,
  UserCheck, UserX, Search, Download, Beaker
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Input } from '@/components/atoms/Input';
import { Spinner } from '@/components/atoms/Spinner';
import type { SessionDetail, SessionRecord, AttendanceStatus } from '../types';
import { sessionStatusConfig, sessionTypeConfig } from '../types';

interface SessionDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: SessionDetail | null;
  isLoading: boolean;
}

const statusConfig: Record<AttendanceStatus, { label: string; color: string; bgColor: string }> = {
  Present: { label: 'Mevcut', color: 'text-emerald-400', bgColor: 'bg-emerald-500/20' },
  Absent: { label: 'Yok', color: 'text-red-400', bgColor: 'bg-red-500/20' },
  Late: { label: 'Geç', color: 'text-amber-400', bgColor: 'bg-amber-500/20' },
  Excused: { label: 'İzinli', color: 'text-blue-400', bgColor: 'bg-blue-500/20' },
};

export default function SessionDetailModal({
  isOpen,
  onClose,
  session,
  isLoading,
}: SessionDetailModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | AttendanceStatus>('all');

  if (!session && !isLoading) return null;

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

  // Filter records
  const filteredRecords = session?.records.filter(record => {
    const matchesSearch =
      record.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      record.studentNumber.includes(searchQuery);
    const matchesStatus = filterStatus === 'all' || record.status === filterStatus;
    return matchesSearch && matchesStatus;
  }) || [];

  // Export to CSV
  const exportToCSV = () => {
    if (!session) return;

    const headers = ['Öğrenci No', 'Ad Soyad', 'Durum', 'Katılım Zamanı'];
    const rows = session.records.map(r => [
      r.studentNumber,
      r.fullName,
      statusConfig[r.status]?.label || r.status,
      r.attendanceTime ? formatTime(r.attendanceTime) : '-',
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${session.courseCode}_${formatDate(session.startTime)}_yoklama.csv`;
    link.click();
  };

  const typeConfig = session ? sessionTypeConfig[session.sessionType] : null;
  const sesStatusConfig = session ? sessionStatusConfig[session.status] : null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-full max-w-lg bg-mtu-navy-800 border-l border-white/10 z-50 flex flex-col"
          >
            {isLoading ? (
              <div className="flex-1 flex items-center justify-center">
                <Spinner size="lg" />
              </div>
            ) : session ? (
              <>
                {/* Header */}
                <div className="p-4 border-b border-white/10">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <Badge variant="outline" size="xs">
                          {session.courseCode}
                        </Badge>
                        {typeConfig && (
                          <Badge variant="soft" size="xs" className={typeConfig.bgColor}>
                            <span className={typeConfig.color}>
                              {session.sessionType === 'Theoretical' ? (
                                <BookOpen className="w-3 h-3 inline mr-1" />
                              ) : (
                                <Beaker className="w-3 h-3 inline mr-1" />
                              )}
                              {typeConfig.label}
                            </span>
                          </Badge>
                        )}
                        {sesStatusConfig && (
                          <Badge variant="soft" size="xs" className={sesStatusConfig.bgColor}>
                            <span className={sesStatusConfig.color}>{sesStatusConfig.label}</span>
                          </Badge>
                        )}
                      </div>
                      <h2 className="text-lg font-bold text-white truncate">
                        {session.courseName}
                      </h2>
                    </div>
                    <button
                      onClick={onClose}
                      className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                    >
                      <X className="w-5 h-5 text-mtu-gray-400" />
                    </button>
                  </div>
                </div>

                {/* Session Info */}
                <div className="p-4 border-b border-white/10 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-center gap-2 text-sm text-mtu-gray-400">
                      <Building className="w-4 h-4" />
                      <span>{session.classroomName}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-mtu-gray-400">
                      <Calendar className="w-4 h-4" />
                      <span>{formatDate(session.startTime)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-mtu-gray-400">
                      <Clock className="w-4 h-4" />
                      <span>
                        {formatTime(session.startTime)}
                        {session.endTime && ` - ${formatTime(session.endTime)}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-mtu-gray-400">
                      <Users className="w-4 h-4" />
                      <span>{session.presentCount}/{session.totalStudents} katılım</span>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-2 rounded-lg bg-emerald-500/10 text-center">
                      <UserCheck className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                      <p className="text-lg font-bold text-emerald-400">{session.presentCount}</p>
                      <p className="text-xs text-emerald-400/70">Katıldı</p>
                    </div>
                    <div className="p-2 rounded-lg bg-red-500/10 text-center">
                      <UserX className="w-4 h-4 text-red-400 mx-auto mb-1" />
                      <p className="text-lg font-bold text-red-400">{session.absentCount}</p>
                      <p className="text-xs text-red-400/70">Katılmadı</p>
                    </div>
                    <div className={`
                      p-2 rounded-lg text-center
                      ${session.attendanceRate >= 70 ? 'bg-emerald-500/10' : 'bg-amber-500/10'}
                    `}>
                      <p className={`text-lg font-bold ${session.attendanceRate >= 70 ? 'text-emerald-400' : 'text-amber-400'}`}>
                        %{session.attendanceRate.toFixed(0)}
                      </p>
                      <p className={`text-xs ${session.attendanceRate >= 70 ? 'text-emerald-400/70' : 'text-amber-400/70'}`}>
                        Katılım Oranı
                      </p>
                    </div>
                  </div>
                </div>

                {/* Filters */}
                <div className="p-4 border-b border-white/10 space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
                      <Input
                        type="text"
                        placeholder="İsim veya numara ile ara..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10 h-9 bg-white/5 border-white/10 text-white"
                      />
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={exportToCSV}
                      className="border-white/20 text-white hover:bg-white/10"
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Status filter tabs */}
                  <div className="flex gap-1 p-1 bg-white/5 rounded-lg">
                    {(['all', 'Present', 'Absent', 'Late', 'Excused'] as const).map((status) => (
                      <button
                        key={status}
                        onClick={() => setFilterStatus(status)}
                        className={`
                          flex-1 px-2 py-1 rounded text-xs font-medium transition-all
                          ${filterStatus === status
                            ? 'bg-mtu-turquoise-500/20 text-mtu-turquoise-400'
                            : 'text-mtu-gray-400 hover:text-white'
                          }
                        `}
                      >
                        {status === 'all' ? 'Tümü' : statusConfig[status].label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Records List */}
                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                  {filteredRecords.length === 0 ? (
                    <div className="text-center py-8 text-mtu-gray-500">
                      Kayıt bulunamadı
                    </div>
                  ) : (
                    filteredRecords.map((record) => {
                      const recStatusConfig = statusConfig[record.status];
                      return (
                        <div
                          key={record.studentId}
                          className="flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/10"
                        >
                          <div className={`
                            w-8 h-8 rounded-full flex items-center justify-center
                            ${recStatusConfig.bgColor}
                          `}>
                            {record.status === 'Present' || record.status === 'Late' ? (
                              <UserCheck className={`w-4 h-4 ${recStatusConfig.color}`} />
                            ) : (
                              <UserX className={`w-4 h-4 ${recStatusConfig.color}`} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-white truncate">
                              {record.fullName}
                            </p>
                            <p className="text-xs text-mtu-gray-400">
                              {record.studentNumber}
                            </p>
                          </div>
                          <div className="text-right">
                            <Badge
                              variant="soft"
                              size="xs"
                              className={recStatusConfig.bgColor}
                            >
                              <span className={recStatusConfig.color}>
                                {recStatusConfig.label}
                              </span>
                            </Badge>
                            {record.attendanceTime && (
                              <p className="text-xs text-mtu-gray-500 mt-1">
                                {formatTime(record.attendanceTime)}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            ) : null}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
