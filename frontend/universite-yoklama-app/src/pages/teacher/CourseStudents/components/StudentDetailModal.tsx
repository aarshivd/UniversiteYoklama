'use client';

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, User, Mail, Building, TrendingUp, AlertTriangle,
  Calendar, BookOpen, Beaker, Check, X as XIcon
} from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { formatDate, formatSessionType } from '@/utils/formatters';
import type { StudentDetail, StudentAttendanceRecord } from '../types';
import { statusConfig } from '../types';

interface StudentDetailModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly student: StudentDetail | null;
  readonly isLoading: boolean;
}

const attendanceStatusConfig: Record<StudentAttendanceRecord['status'], { label: string; color: string; bgColor: string }> = {
  Present: { label: 'Mevcut', color: 'text-emerald-400', bgColor: 'bg-emerald-500/20' },
  Absent: { label: 'Yok', color: 'text-red-400', bgColor: 'bg-red-500/20' },
  Late: { label: 'Geç', color: 'text-amber-400', bgColor: 'bg-amber-500/20' },
  Excused: { label: 'İzinli', color: 'text-blue-400', bgColor: 'bg-blue-500/20' },
};

const sessionTypeConfig: Record<StudentAttendanceRecord['sessionType'], { color: string; bgColor: string }> = {
  Theoretical: { color: 'text-blue-400', bgColor: 'bg-blue-500/10' },
  Practical: { color: 'text-purple-400', bgColor: 'bg-purple-500/10' },
};

export default function StudentDetailModal({
  isOpen,
  onClose,
  student,
  isLoading,
}: StudentDetailModalProps) {
  // Memoize student status config to avoid recalculating on every render
  const studentStatusConfig = useMemo(() => {
    if (!student) return null;
    return statusConfig[student.status];
  }, [student]);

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
            className="fixed right-0 top-0 h-full w-full max-w-md bg-mtu-navy-800 border-l border-white/10 z-50 flex flex-col"
          >
            {isLoading || !student ? (
              <div className="flex-1 flex items-center justify-center">
                <Spinner size="lg" />
              </div>
            ) : (
              <>
                {/* Header */}
                <div className="p-4 border-b border-white/10">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${studentStatusConfig?.bgColor}`}>
                        <User className={`w-6 h-6 ${studentStatusConfig?.color}`} />
                      </div>
                      <div>
                        <h2 className="text-lg font-bold text-white">
                          {student.fullName}
                        </h2>
                        <p className="text-sm text-mtu-gray-400">
                          {student.studentNumber}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={onClose}
                      aria-label="Kapat"
                      title="Kapat"
                    >
                      <X className="w-5 h-5" />
                    </Button>
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-4 space-y-6">
                  {/* Status & Risk */}
                  <div className="flex items-center gap-3">
                    {studentStatusConfig && (
                      <Badge
                        variant="default"
                        size="sm"
                        className={`${studentStatusConfig.bgColor} ${studentStatusConfig.borderColor}`}
                      >
                        <span className={studentStatusConfig.color}>{studentStatusConfig.label}</span>
                      </Badge>
                    )}
                    {student.isAtRisk && (
                      <Badge variant="error" size="sm">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        Riskli Öğrenci
                      </Badge>
                    )}
                  </div>

                  {/* Contact Info */}
                  {(student.email || student.departmentName) && (
                    <div className="space-y-2">
                      {student.email && (
                        <div className="flex items-center gap-2 text-sm text-mtu-gray-400">
                          <Mail className="w-4 h-4" />
                          <span>{student.email}</span>
                        </div>
                      )}
                      {student.departmentName && (
                        <div className="flex items-center gap-2 text-sm text-mtu-gray-400">
                          <Building className="w-4 h-4" />
                          <span>{student.departmentName}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className={`p-4 rounded-xl ${studentStatusConfig?.bgColor} border ${studentStatusConfig?.borderColor}`}>
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingUp className={`w-5 h-5 ${studentStatusConfig?.color}`} />
                        <span className="text-sm text-mtu-gray-300">Katılım Oranı</span>
                      </div>
                      <p className={`text-2xl font-bold ${studentStatusConfig?.color}`}>
                        %{student.attendanceRate.toFixed(0)}
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                      <div className="flex items-center gap-2 mb-2">
                        <Calendar className="w-5 h-5 text-mtu-gray-400" />
                        <span className="text-sm text-mtu-gray-300">Oturumlar</span>
                      </div>
                      <p className="text-2xl font-bold text-white">
                        {student.attendedSessions}/{student.totalSessions}
                      </p>
                    </div>
                  </div>

                  {/* Absences Breakdown */}
                  <div>
                    <h3 className="text-sm font-semibold text-mtu-gray-300 mb-3">Devamsızlık Detayı</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30">
                        <div className="flex items-center gap-2 mb-1">
                          <BookOpen className="w-4 h-4 text-blue-400" />
                          <span className="text-xs text-blue-400">Teorik</span>
                        </div>
                        <p className="text-xl font-bold text-white">
                          {student.theoreticalAbsences}
                        </p>
                        <p className="text-xs text-mtu-gray-500">devamsızlık</p>
                      </div>
                      <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/30">
                        <div className="flex items-center gap-2 mb-1">
                          <Beaker className="w-4 h-4 text-purple-400" />
                          <span className="text-xs text-purple-400">Uygulama</span>
                        </div>
                        <p className="text-xl font-bold text-white">
                          {student.practicalAbsences}
                        </p>
                        <p className="text-xs text-mtu-gray-500">devamsızlık</p>
                      </div>
                    </div>
                  </div>

                  {/* Attendance History */}
                  <div>
                    <h3 className="text-sm font-semibold text-mtu-gray-300 mb-3">
                      Son Yoklama Geçmişi
                    </h3>
                    {isLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <Spinner size="md" />
                        <span className="ml-2 text-mtu-gray-400">Yoklama geçmişi yükleniyor...</span>
                      </div>
                    ) : student.attendanceHistory && student.attendanceHistory.length > 0 ? (
                      <div className="space-y-2">
                        {student.attendanceHistory.slice(0, 10).map((record) => {
                          const recConfig = attendanceStatusConfig[record.status];
                          const sessionConfig = sessionTypeConfig[record.sessionType];
                          return (
                            <div
                              key={record.sessionId}
                              className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/10"
                            >
                              <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${recConfig.bgColor}`}>
                                  {record.status === 'Present' || record.status === 'Late' ? (
                                    <Check className={`w-4 h-4 ${recConfig.color}`} />
                                  ) : (
                                    <XIcon className={`w-4 h-4 ${recConfig.color}`} />
                                  )}
                                </div>
                                <div>
                                  <p className="text-sm text-white">
                                    {formatDate(record.sessionDate)}
                                  </p>
                                  <Badge
                                    variant="default"
                                    size="xs"
                                    className={sessionConfig.bgColor}
                                  >
                                    <span className={sessionConfig.color}>
                                      {formatSessionType(record.sessionType)}
                                    </span>
                                  </Badge>
                                </div>
                              </div>
                              <Badge
                                variant="default"
                                size="xs"
                                className={recConfig.bgColor}
                              >
                                <span className={recConfig.color}>{recConfig.label}</span>
                              </Badge>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <Calendar className="w-10 h-10 text-mtu-gray-500 mx-auto mb-2" />
                        <p className="text-sm text-mtu-gray-400">Henüz yoklama kaydı bulunmuyor</p>
                      </div>
                    )}
                  </div>

                  {/* Status Description */}
                  {studentStatusConfig && (
                    <div className={`p-3 rounded-xl ${studentStatusConfig.bgColor} border ${studentStatusConfig.borderColor}`}>
                      <p className={`text-sm ${studentStatusConfig.color}`}>
                        {studentStatusConfig.description}
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
