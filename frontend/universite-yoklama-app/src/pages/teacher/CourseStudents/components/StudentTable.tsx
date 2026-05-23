'use client';

import { motion } from 'framer-motion';
import { User, AlertTriangle, Eye, TrendingUp, Clock } from 'lucide-react';
import { Avatar } from '@/components/atoms/Avatar';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { getStudentPhotoSrc } from '@/utils/profilePhoto';
import type { CourseStudent } from '../types';
import { statusConfig } from '../types';

interface StudentTableProps {
  students: CourseStudent[];
  onViewDetail: (studentId: number) => void;
  isLoading: boolean;
}

export default function StudentTable({
  students,
  onViewDetail,
  isLoading,
}: StudentTableProps) {
  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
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

  if (students.length === 0) {
    return (
      <div className="text-center py-12">
        <User className="w-12 h-12 text-mtu-gray-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-white mb-2">Öğrenci Bulunamadı</h3>
        <p className="text-mtu-gray-400">
          Seçili kriterlere uygun öğrenci bulunmuyor
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {students.map((student, index) => {
        const config = statusConfig[student.status];

        return (
          <motion.div
            key={student.studentId}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.03 }}
            className={`
              p-4 rounded-xl border transition-colors
              ${student.isAtRisk
                ? 'bg-red-500/5 border-red-500/30 hover:bg-red-500/10'
                : 'bg-white/5 border-white/10 hover:bg-white/10'
              }
            `}
          >
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              {}
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <Avatar
                  src={getStudentPhotoSrc(student.studentId, student.profilePhotoUpdatedAt)}
                  name={student.fullName}
                  size="md"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-semibold text-white truncate">
                      {student.fullName}
                    </h4>
                    {student.isAtRisk && (
                      <Badge variant="error" size="xs">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        Risk
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-mtu-gray-400">
                    {student.studentNumber}
                    {student.departmentName && ` • ${student.departmentName}`}
                  </p>
                </div>
              </div>

              {}
              <div className="grid grid-cols-3 sm:flex sm:items-center sm:gap-6 sm:flex-wrap gap-3">
                {}
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-mtu-gray-400 text-xs mb-1">
                    <TrendingUp className="w-3 h-3" />
                    <span>Katılım</span>
                  </div>
                  <p className={`text-base sm:text-lg font-bold ${config.color}`}>
                    %{student.attendanceRate.toFixed(0)}
                  </p>
                </div>

                {}
                <div className="text-center">
                  <div className="text-xs text-mtu-gray-400 mb-1">Oturum</div>
                  <p className="text-base sm:text-lg font-bold text-white">
                    {student.attendedSessions}/{student.totalSessions}
                  </p>
                </div>

                {}
                <div className="text-center">
                  <div className="text-xs text-mtu-gray-400 mb-1">Devamsızlık</div>
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-sm text-blue-400" title="Teorik">
                      T:{student.theoreticalAbsences}
                    </span>
                    <span className="text-sm text-purple-400" title="Uygulama">
                      U:{student.practicalAbsences}
                    </span>
                  </div>
                </div>

                {}
                <Badge
                  variant="default"
                  size="sm"
                  className={`${config.bgColor} ${config.borderColor} hidden sm:flex`}
                >
                  <span className={config.color}>{config.label}</span>
                </Badge>

                {}
                {student.lastAttendance && (
                  <div className="text-center hidden lg:block">
                    <div className="flex items-center gap-1 text-mtu-gray-400 text-xs mb-1">
                      <Clock className="w-3 h-3" />
                      <span>Son</span>
                    </div>
                    <p className="text-sm text-mtu-gray-300">
                      {formatDate(student.lastAttendance)}
                    </p>
                  </div>
                )}

                {}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onViewDetail(student.studentId)}
                  className="text-mtu-turquoise-400 hover:bg-mtu-turquoise-500/10 col-span-3 sm:col-span-1 w-full sm:w-auto"
                >
                  <Eye className="w-4 h-4 mr-1" />
                  <span className="sm:hidden">Detay</span>
                </Button>
              </div>
            </div>

            {}
            <div className="mt-3">
              <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    student.attendanceRate >= 90 ? 'bg-emerald-500' :
                    student.attendanceRate >= 70 ? 'bg-blue-500' :
                    student.attendanceRate >= 50 ? 'bg-amber-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${Math.min(student.attendanceRate, 100)}%` }}
                />
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

