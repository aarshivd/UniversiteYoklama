'use client';

import { motion } from 'framer-motion';
import { BookOpen, User, Users, AlertTriangle, Calendar } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { CircularProgress } from '@/components/atoms/ProgressBar';
import { RISK_THRESHOLDS } from '@/utils/chartHelpers';
import type { FacultyCourseAttendance } from '@/types/admin.types';

interface CoursePerformanceTableProps {
  readonly courses: FacultyCourseAttendance[];
  readonly isLoading: boolean;
}

export default function CoursePerformanceTable({
  courses,
  isLoading,
}: CoursePerformanceTableProps) {
  // Get badge variant based on attendance rate thresholds
  const getAttendanceBadgeVariant = (rate: number): 'success' | 'warning' | 'error' => {
    if (rate >= 85) return 'success';
    if (rate >= 70) return 'warning';
    return 'error';
  };

  // Map rate to progress color based on risk thresholds
  const getProgressColorFromRisk = (rate: number): 'success' | 'warning' | 'error' => {
    if (rate >= RISK_THRESHOLDS.SAFE) return 'success';
    if (rate >= RISK_THRESHOLDS.WARNING) return 'warning';
    return 'error';
  };

  // Format date for display
  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
    });
  };

  if (isLoading) {
    return (
      <GlassCard variant="strong" padding="none">
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      </GlassCard>
    );
  }

  if (courses.length === 0) {
    return (
      <GlassCard variant="strong" padding="lg">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <BookOpen className="w-12 h-12 text-mtu-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">Ders Bulunamadı</h3>
          <p className="text-mtu-gray-400">
            Seçilen filtrelere uygun ders bulunamadı.
          </p>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="strong" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-500/20">
            <BookOpen className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Ders Performansları</h3>
            <p className="text-sm text-mtu-gray-400">{courses.length} ders</p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10 bg-white/5">
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Ders
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Öğretmen
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Bölüm
              </th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Öğrenci
              </th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Oturum
              </th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Riskli
              </th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Son Oturum
              </th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Katılım
              </th>
            </tr>
          </thead>
          <tbody>
            {courses.map((course, index) => (
              <motion.tr
                key={course.courseId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.02 }}
                className="border-b border-white/5 hover:bg-white/5 transition-colors"
              >
                {/* Course Info */}
                <td className="py-4 px-4">
                  <div>
                    <p className="text-white font-medium">{course.courseName}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="default" size="sm">
                        {course.courseCode}
                      </Badge>
                      <Badge
                        variant={course.courseType === 'Theoretical' ? 'info' : 'warning'}
                        size="sm"
                      >
                        {course.courseType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
                      </Badge>
                    </div>
                  </div>
                </td>

                {/* Teacher */}
                <td className="py-4 px-4">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-mtu-gray-500" />
                    <span className="text-white">{course.teacherName || '-'}</span>
                  </div>
                </td>

                {/* Department */}
                <td className="py-4 px-4">
                  <span className="text-mtu-gray-300">{course.departmentName}</span>
                </td>

                {/* Student Count */}
                <td className="py-4 px-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Users className="w-4 h-4 text-mtu-gray-500" />
                    <span className="text-white">{course.studentCount}</span>
                  </div>
                </td>

                {/* Session Count */}
                <td className="py-4 px-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Calendar className="w-4 h-4 text-mtu-gray-500" />
                    <span className="text-white">{course.totalSessions}</span>
                  </div>
                </td>

                {/* Students at Risk */}
                <td className="py-4 px-4 text-center">
                  {course.studentsAtRisk > 0 ? (
                    <div className="flex items-center justify-center gap-1">
                      <AlertTriangle className="w-4 h-4 text-red-500" />
                      <span className="text-red-400 font-medium">
                        {course.studentsAtRisk}
                      </span>
                    </div>
                  ) : (
                    <span className="text-mtu-gray-500">-</span>
                  )}
                </td>

                {/* Last Session Date */}
                <td className="py-4 px-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Calendar className="w-3 h-3 text-mtu-gray-500" />
                    <span className="text-mtu-gray-300 text-sm">
                      {formatDate(course.lastSessionDate)}
                    </span>
                  </div>
                </td>

                {/* Attendance Rate */}
                <td className="py-4 px-4">
                  <div className="flex flex-col items-center gap-1">
                    <CircularProgress
                      value={course.attendanceRate}
                      size={40}
                      strokeWidth={4}
                      color={getProgressColorFromRisk(course.attendanceRate)}
                      showPercentage
                    />
                    <Badge
                      variant={getAttendanceBadgeVariant(course.attendanceRate)}
                      size="xs"
                    >
                      {course.attendanceRate >= 85 ? 'İyi' : course.attendanceRate >= 70 ? 'Orta' : 'Düşük'}
                    </Badge>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </GlassCard>
  );
}
