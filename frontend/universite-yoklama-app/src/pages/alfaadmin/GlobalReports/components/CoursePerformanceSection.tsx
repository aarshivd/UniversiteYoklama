'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// COURSE PERFORMANCE SECTION — Top 5 / Bottom 5 with course type badges & color
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, BookOpen } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { CircularProgress } from '@/components/atoms/ProgressBar';
import { Badge } from '@/components/atoms/Badge';
import type { FacultyCourseAttendance } from '@/types/admin.types';

interface CoursePerformanceSectionProps {
  topCourses: FacultyCourseAttendance[];
  bottomCourses: FacultyCourseAttendance[];
  isLoading?: boolean;
}

const getProgressColor = (rate: number): 'success' | 'warning' | 'error' => {
  
  if (rate >= 80) return 'success';
  if (rate >= 60) return 'warning';
  return 'error';
};

const getCourseTypeBadge = (courseType?: string) => {
  
  if (!courseType) return null;
  const lower = courseType.toLowerCase();
  if (lower.includes('teorik') || lower === 'theoretical') {
    return <Badge variant="secondary" size="xs">Teorik</Badge>;
  }
  if (lower.includes('uygulama') || lower === 'practical') {
    return <Badge variant="primary" size="xs">Uygulamalı</Badge>;
  }
  if (lower.includes('ekders') || lower.includes('ek ders')) {
    return <Badge variant="warning" size="xs">Ek Ders</Badge>;
  }
  return <Badge variant="glass" size="xs">{courseType}</Badge>;
};

function CourseSkeleton() {
  return (
    <div className="flex items-center justify-between p-3 rounded-xl bg-mtu-navy-100/30 dark:bg-white/5 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-mtu-navy-100/50 dark:bg-white/10" />
        <div>
          <div className="h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded w-32 mb-1" />
          <div className="h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded w-24" />
        </div>
      </div>
      <div className="w-12 h-12 rounded-full bg-mtu-navy-100/50 dark:bg-white/10" />
    </div>
  );
}

export default function CoursePerformanceSection({
  topCourses,
  bottomCourses,
  isLoading,
}: CoursePerformanceSectionProps) {
  const renderCourseList = (
    courses: FacultyCourseAttendance[],
    type: 'top' | 'bottom'
  ) => {
  
    if (isLoading) {
      return (
        <div className="space-y-3">
          <CourseSkeleton />
          <CourseSkeleton />
          <CourseSkeleton />
        </div>
      );
    }

    if (courses.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <BookOpen className="w-10 h-10 text-mtu-gray-400 dark:text-mtu-gray-500 mb-3" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Yeterli ders verisi yok</p>
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {courses.map((course, index) => (
          <motion.div
            key={course.courseId}
            initial={{ opacity: 0, x: type === 'top' ? -10 : 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`flex items-center justify-between p-3 rounded-xl border transition-colors ${
              type === 'top'
                ? 'bg-mtu-turquoise-50/30 dark:bg-mtu-turquoise-500/5 border-mtu-turquoise-100/50 dark:border-mtu-turquoise-500/10 hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-turquoise-500/10'
                : 'bg-mtu-orange-50/30 dark:bg-mtu-orange-500/5 border-mtu-orange-100/50 dark:border-mtu-orange-500/10 hover:bg-mtu-orange-50/50 dark:hover:bg-mtu-orange-500/10'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {/* Rank number */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                type === 'top'
                  ? 'bg-gradient-to-br from-mtu-turquoise-400 to-mtu-turquoise-600 shadow-sm shadow-mtu-turquoise-500/30'
                  : 'bg-gradient-to-br from-mtu-orange-400 to-mtu-orange-600 shadow-sm shadow-mtu-orange-500/30'
              }`}>
                <span className="font-bold text-sm text-white">
                  {index + 1}
                </span>
              </div>

              {/* Course info */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-mtu-navy-900 dark:text-white font-medium truncate">
                    {course.courseName}
                  </p>
                  {getCourseTypeBadge(course.courseType)}
                </div>
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                  {course.courseCode} • {course.departmentName}
                </p>
              </div>
            </div>

            {/* Progress */}
            <div className="flex-shrink-0 ml-2">
              <CircularProgress
                value={course.attendanceRate}
                size={48}
                strokeWidth={4}
                color={getProgressColor(course.attendanceRate)}
                showPercentage
                textClassName="text-xs font-bold text-mtu-navy-900 dark:text-white"
              />
            </div>
          </motion.div>
        ))}
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Top Performers */}
      <GlassCard variant="colored" padding="md">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-gradient-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <TrendingUp className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">En İyi 5 Ders</h3>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">En yüksek katılım oranı</p>
          </div>
        </div>
        {renderCourseList(topCourses, 'top')}
      </GlassCard>

      {/* Bottom Performers */}
      <GlassCard variant="default" padding="md" className="border-l-4 border-l-mtu-orange-400">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-gradient-to-br from-mtu-orange-100 to-mtu-orange-50 dark:from-mtu-orange-500/20 dark:to-mtu-orange-400/10 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20">
            <TrendingDown className="w-5 h-5 text-mtu-orange-600 dark:text-mtu-orange-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Geliştirilmesi Gereken 5 Ders</h3>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">En düşük katılım oranı</p>
          </div>
        </div>
        {renderCourseList(bottomCourses, 'bottom')}
      </GlassCard>
    </div>
  );
}
