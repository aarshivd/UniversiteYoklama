'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// TOP COURSES TABLE COMPONENT
// Glassmorphism table with row numbering, colorful badges, dual-theme
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Users, AlertTriangle, BookOpen } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { CircularProgress } from '@/components/atoms/ProgressBar';
import type { FacultyCourseAttendance } from '@/types/admin.types';

/** Map attendance rate to CircularProgress color */
const getProgressColor = (rate: number): 'success' | 'warning' | 'error' => {
  
  if (rate >= 70) return 'success';
  if (rate >= 50) return 'warning';
  return 'error';
};

/** Map rate to badge variant */
const getAttendanceBadgeVariant = (rate: number): 'success' | 'warning' | 'error' => {
  
  if (rate >= 85) return 'success';
  if (rate >= 70) return 'warning';
  return 'error';
};

interface TopCoursesTableProps {
  courses: FacultyCourseAttendance[] | undefined;
  isLoading?: boolean;
}

type ViewMode = 'top' | 'bottom';

export default function TopCoursesTable({
  courses,
  isLoading,
}: TopCoursesTableProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('top');

  if (isLoading || !courses) {
    return <TopCoursesTableSkeleton />;
  }

  if (courses.length === 0) {
    return (
      <GlassCard variant="light" padding="lg">
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <BookOpen className="w-12 h-12 text-mtu-gray-400 dark:text-mtu-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-mtu-navy-900 dark:text-white mb-2">Ders Bulunamadı</h3>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Henüz kayıtlı ders bulunmuyor.</p>
        </div>
      </GlassCard>
    );
  }

  const sortedCourses = [...courses].sort((a, b) =>
    viewMode === 'top'
      ? b.attendanceRate - a.attendanceRate
      : a.attendanceRate - b.attendanceRate
  );

  const displayCourses = sortedCourses.slice(0, 5);

  const getCourseTypeBadge = (type: string) => {
  
    switch (type) {
      case 'Theoretical':
        return <Badge variant="info" size="sm">Teorik</Badge>;
      case 'Practical':
        return <Badge variant="danger" size="sm">Uygulama</Badge>;
      case 'Mixed':
        return <Badge variant="warning" size="sm">Karma</Badge>;
      default:
        return <Badge variant="default" size="sm">{type}</Badge>;
    }
  };

  return (
    <GlassCard variant="light" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-lg ${
                viewMode === 'top'
                  ? 'bg-linear-to-br from-emerald-100 to-emerald-50 dark:from-emerald-500/20 dark:to-emerald-400/10 border border-emerald-200/50 dark:border-emerald-500/20'
                  : 'bg-linear-to-br from-orange-100 to-orange-50 dark:from-orange-500/20 dark:to-orange-400/10 border border-orange-200/50 dark:border-orange-500/20'
              }`}
            >
              {viewMode === 'top' ? (
                <TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <TrendingDown className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              )}
            </div>
            <div>
              <h3 className="text-mtu-navy-900 dark:text-white font-semibold">
                {viewMode === 'top' ? 'En Yüksek Katılımlı' : 'En Düşük Katılımlı'} Dersler
              </h3>
              <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">{courses.length} ders</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant={viewMode === 'top' ? 'turquoise' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('top')}
            >
              <TrendingUp className="w-4 h-4 mr-1" />
              En İyi
            </Button>
            <Button
              variant={viewMode === 'bottom' ? 'danger' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('bottom')}
            >
              <TrendingDown className="w-4 h-4 mr-1" />
              En Düşük
            </Button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-mtu-gray-100 dark:border-white/10 bg-mtu-navy-50/30 dark:bg-white/5">
              <th className="text-center py-3 px-3 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400 w-12">
                #
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
                Ders
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
                Bölüm
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
                Öğretmen
              </th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
                Öğrenci
              </th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
                Katılım
              </th>
            </tr>
          </thead>
          <tbody>
            {displayCourses.map((course, index) => (
              <motion.tr
                key={course.courseId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="border-b border-mtu-gray-100/50 dark:border-white/5 hover:bg-mtu-turquoise-50/30 dark:hover:bg-white/5 transition-colors"
              >
                {/* Row Number */}
                <td className="py-4 px-3 text-center">
                  <span className="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center mx-auto bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-700 dark:text-mtu-turquoise-300">
                    {index + 1}
                  </span>
                </td>

                {/* Course Info */}
                <td className="py-4 px-4">
                  <div>
                    <p className="text-mtu-navy-900 dark:text-white font-medium truncate max-w-[200px]">
                      {course.courseName}
                    </p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge variant="secondary" size="sm">
                        {course.courseCode}
                      </Badge>
                      {getCourseTypeBadge(course.courseType)}
                    </div>
                  </div>
                </td>

                {/* Department */}
                <td className="py-4 px-4">
                  <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300">
                    {course.departmentName}
                  </p>
                </td>

                {/* Teacher */}
                <td className="py-4 px-4">
                  <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300">
                    {course.teacherName}
                  </p>
                </td>

                {/* Student Count + Risk */}
                <td className="py-4 px-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Users className="w-4 h-4 text-mtu-gray-400 dark:text-mtu-gray-500" />
                    <span className="text-mtu-navy-900 dark:text-white">{course.studentCount}</span>
                    {course.studentsAtRisk > 0 && (
                      <Badge variant="danger" size="xs" className="ml-1">
                        <AlertTriangle className="w-3 h-3" />
                        {course.studentsAtRisk}
                      </Badge>
                    )}
                  </div>
                </td>

                {/* Attendance Rate */}
                <td className="py-4 px-4">
                  <div className="flex flex-col items-center gap-1 min-w-[60px]">
                    <CircularProgress
                      value={course.attendanceRate}
                      size={36}
                      strokeWidth={4}
                      color={getProgressColor(course.attendanceRate)}
                      showPercentage
                      textClassName="text-[10px] font-bold text-mtu-navy-900 dark:text-white"
                    />
                    <Badge
                      variant={getAttendanceBadgeVariant(course.attendanceRate)}
                      size="xs"
                    >
                      {course.attendanceRate >= 85 ? 'İyi' : course.attendanceRate >= 50 ? 'Orta' : 'Düşük'}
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

function TopCoursesTableSkeleton() {
  return (
    <GlassCard variant="light" padding="none">
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
            <div className="space-y-1">
              <div className="h-5 w-40 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
              <div className="h-3 w-16 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="h-8 w-20 bg-mtu-navy-100/50 dark:bg-white/10 rounded-lg animate-pulse" />
            <div className="h-8 w-20 bg-mtu-navy-100/50 dark:bg-white/10 rounded-lg animate-pulse" />
          </div>
        </div>
      </div>
      <div className="p-4 space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <div className="w-7 h-7 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="w-3/4 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
              <div className="flex gap-2">
                <div className="w-16 h-5 bg-mtu-navy-100/50 dark:bg-white/10 rounded-full animate-pulse" />
                <div className="w-12 h-5 bg-mtu-navy-100/50 dark:bg-white/10 rounded-full animate-pulse" />
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse flex-shrink-0" />
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
