'use client';

import { motion, AnimatePresence } from 'framer-motion';
import {
  X, User, Mail, Building, TrendingUp, AlertTriangle,
  Calendar, BookOpen, Beaker, Check, X as XIcon
} from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import type { StudentDetail } from '../types';
import { statusConfig } from '../types';

interface StudentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: StudentDetail | null;
  isLoading: boolean;
}

const attendanceStatusConfig = {
  Present: { label: 'Mevcut', color: 'text-emerald-400', bgColor: 'bg-emerald-500/20' },
  Absent: { label: 'Yok', color: 'text-red-400', bgColor: 'bg-red-500/20' },
  Late: { label: 'Geç', color: 'text-amber-400', bgColor: 'bg-amber-500/20' },
  Excused: { label: 'İzinli', color: 'text-blue-400', bgColor: 'bg-blue-500/20' },
};

export default function StudentDetailModal({
  isOpen,
  onClose,
  student,
  isLoading,
}: StudentDetailModalProps) {
  if (!student && !isLoading) return null;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const config = student ? statusConfig[student.status] : null;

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
            {isLoading ? (
              <div className="flex-1 flex items-center justify-center">
                <Spinner size="lg" />
              </div>
            ) : student ? (
              <>
                {/* Header */}
                <div className="p-4 border-b border-white/10">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${config?.bgColor}`}>
                        <User className={`w-6 h-6 ${config?.color}`} />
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
                    <button
                      onClick={onClose}
                      className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                    >
                      <X className="w-5 h-5 text-mtu-gray-400" />
                    </button>
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-4 space-y-6">
                  {/* Status & Risk */}
                  <div className="flex items-center gap-3">
                    {config && (
                      <Badge
                        variant="soft"
                        size="sm"
                        className={`${config.bgColor} ${config.borderColor}`}
                      >
                        <span className={config.color}>{config.label}</span>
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
                    <div className={`p-4 rounded-xl ${config?.bgColor} border ${config?.borderColor}`}>
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingUp className={`w-5 h-5 ${config?.color}`} />
                        <span className="text-sm text-mtu-gray-300">Katılım Oranı</span>
                      </div>
                      <p className={`text-2xl font-bold ${config?.color}`}>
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
                  {student.attendanceHistory && student.attendanceHistory.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-mtu-gray-300 mb-3">
                        Son Yoklama Geçmişi
                      </h3>
                      <div className="space-y-2">
                        {student.attendanceHistory.slice(0, 10).map((record, idx) => {
                          const recConfig = attendanceStatusConfig[record.status];
                          return (
                            <div
                              key={idx}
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
                                    variant="soft"
                                    size="xs"
                                    className={record.sessionType === 'Theoretical'
                                      ? 'bg-blue-500/10'
                                      : 'bg-purple-500/10'
                                    }
                                  >
                                    <span className={record.sessionType === 'Theoretical'
                                      ? 'text-blue-400'
                                      : 'text-purple-400'
                                    }>
                                      {record.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
                                    </span>
                                  </Badge>
                                </div>
                              </div>
                              <Badge
                                variant="soft"
                                size="xs"
                                className={recConfig.bgColor}
                              >
                                <span className={recConfig.color}>{recConfig.label}</span>
                              </Badge>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Status Description */}
                  {config && (
                    <div className={`p-3 rounded-xl ${config.bgColor} border ${config.borderColor}`}>
                      <p className={`text-sm ${config.color}`}>
                        {config.description}
                      </p>
                    </div>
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
