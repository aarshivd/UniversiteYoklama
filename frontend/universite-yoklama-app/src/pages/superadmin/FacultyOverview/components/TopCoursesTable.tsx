'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// TOP COURSES TABLE COMPONENT
// Shows top performing and lowest performing courses
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, TrendingUp, TrendingDown, Users, AlertTriangle } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import type { FacultyCourseAttendance } from '@/types/admin.types';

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
      <GlassCard variant="solid" padding="lg">
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <BookOpen className="w-12 h-12 text-mtu-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">Ders Bulunamadı</h3>
          <p className="text-mtu-gray-400">Henüz kayıtlı ders bulunmuyor.</p>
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
        return <Badge variant="success" size="sm">Uygulama</Badge>;
      case 'Mixed':
        return <Badge variant="warning" size="sm">Karma</Badge>;
      default:
        return <Badge variant="default" size="sm">{type}</Badge>;
    }
  };

  return (
    <GlassCard variant="solid" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-lg ${
                viewMode === 'top'
                  ? 'bg-emerald-500/20'
                  : 'bg-red-500/20'
              }`}
            >
              {viewMode === 'top' ? (
                <TrendingUp className="w-5 h-5 text-emerald-400" />
              ) : (
                <TrendingDown className="w-5 h-5 text-red-400" />
              )}
            </div>
            <div>
              <h3 className="text-white font-semibold">
                {viewMode === 'top' ? 'En Yüksek Katılımlı' : 'En Düşük Katılımlı'} Dersler
              </h3>
              <p className="text-sm text-mtu-gray-400">{courses.length} ders</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant={viewMode === 'top' ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('top')}
            >
              <TrendingUp className="w-4 h-4 mr-1" />
              En İyi
            </Button>
            <Button
              variant={viewMode === 'bottom' ? 'primary' : 'ghost'}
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
            <tr className="border-b border-white/10 bg-white/5">
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Ders
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Bölüm
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Öğretmen
              </th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Öğrenci
              </th>
              <th className="text-right py-3 px-4 text-sm font-medium text-mtu-gray-400">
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
                className="border-b border-white/5 hover:bg-white/5 transition-colors"
              >
                <td className="py-4 px-4">
                  <div>
                    <p className="text-white font-medium">
                      {course.courseCode}
                    </p>
                    <p className="text-sm text-mtu-gray-400 truncate max-w-[200px]">
                      {course.courseName}
                    </p>
                    <div className="mt-1">
                      {getCourseTypeBadge(course.courseType)}
                    </div>
                  </div>
                </td>
                <td className="py-4 px-4">
                  <p className="text-sm text-mtu-gray-300">
                    {course.departmentName}
                  </p>
                </td>
                <td className="py-4 px-4">
                  <p className="text-sm text-mtu-gray-300">
                    {course.teacherName}
                  </p>
                </td>
                <td className="py-4 px-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <Users className="w-4 h-4 text-mtu-gray-500" />
                    <span className="text-white">{course.studentCount}</span>
                    {course.studentsAtRisk > 0 && (
                      <span className="text-amber-400 text-xs ml-1">
                        ({course.studentsAtRisk})
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-4 px-4 text-right">
                  <span
                    className={`text-lg font-bold ${
                      course.attendanceRate >= 70
                        ? 'text-emerald-400'
                        : course.attendanceRate >= 50
                        ? 'text-amber-400'
                        : 'text-red-400'
                    }`}
                  >
                    %{course.attendanceRate.toFixed(1)}
                  </span>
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
    <GlassCard variant="solid" padding="none">
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center justify-between">
          <div className="h-6 w-40 bg-white/10 rounded animate-pulse" />
          <div className="flex gap-2">
            <div className="h-8 w-20 bg-white/10 rounded animate-pulse" />
            <div className="h-8 w-20 bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      </div>
      <div className="p-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="py-3 border-b border-white/5 last:border-0">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="h-4 w-32 bg-white/10 rounded animate-pulse" />
                <div className="h-3 w-48 bg-white/10 rounded animate-pulse" />
              </div>
              <div className="h-6 w-16 bg-white/10 rounded animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
