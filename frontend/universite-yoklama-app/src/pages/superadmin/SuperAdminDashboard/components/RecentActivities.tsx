'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// RECENT ACTIVITIES COMPONENT
// Shows recent sessions with course type differentiation and risk badges
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { Activity, Clock, BookOpen, FlaskConical, AlertTriangle } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { formatRelativeTime } from '@/utils/formatters';
import type { FacultyCourseAttendance } from '../types';
import { COURSE_TYPE_COLORS } from '../types';

// Text color class based on attendance rate (dual-theme)
const getRiskTextClass = (rate: number): string => {
  
  if (rate >= 70) return 'text-emerald-600 dark:text-emerald-400';
  if (rate >= 50) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
};

// Number badge class based on attendance rate
const getRiskNumberClass = (rate: number): string => {
  
  if (rate >= 70) return 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-500/20';
  if (rate >= 50) return 'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-200/50 dark:border-amber-500/20';
  return 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-200/50 dark:border-red-500/20';
};

interface RecentActivitiesProps {
  courses: FacultyCourseAttendance[] | undefined;
  isLoading?: boolean;
}

export default function RecentActivities({
  courses,
  isLoading,
}: RecentActivitiesProps) {
  if (isLoading || !courses) {
    return <RecentActivitiesSkeleton />;
  }

  // Show recent course activities based on lastSessionDate
  const recentCourses = [...courses]
    .filter((c) => c.lastSessionDate)
    .sort((a, b) => {
  
      const dateA = new Date(a.lastSessionDate || 0).getTime();
      const dateB = new Date(b.lastSessionDate || 0).getTime();
      return dateB - dateA;
    })
    .slice(0, 6);

  return (
    <GlassCard variant="light" padding="none" className="overflow-hidden border-l-4 border-l-mtu-turquoise-500">
      {/* Header */}
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <Activity className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Son Oturumlar</h3>
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">En son gerçekleşen ders oturumları</p>
          </div>
        </div>
      </div>

      {/* Activity List */}
      {recentCourses.length === 0 ? (
        <div className="p-8 text-center">
          <Activity className="w-12 h-12 text-mtu-gray-400 dark:text-mtu-gray-500 mx-auto mb-3" />
          <h4 className="text-mtu-navy-900 dark:text-white font-medium mb-1">Aktivite Yok</h4>
          <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
            Henüz kayıtlı oturum bulunmuyor.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-mtu-gray-100 dark:divide-white/5 max-h-[350px] overflow-y-auto">
          {recentCourses.map((course, index) => {
  
            // Course type config
            const isTheoretical = course.courseType === 'Theoretical';
            const courseTypeConfig = isTheoretical
              ? COURSE_TYPE_COLORS.Theoretical
              : COURSE_TYPE_COLORS.Practical;
            const CourseIcon = isTheoretical ? BookOpen : FlaskConical;

            return (
              <motion.div
                key={course.courseId}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`p-4 transition-colors ${
                  index % 2 === 1 ? 'bg-mtu-turquoise-50/15 dark:bg-white/[0.02]' : ''
                } hover:bg-mtu-turquoise-50/30 dark:hover:bg-white/5 ${
                  isTheoretical
                    ? 'border-l-2 border-l-mtu-navy-400/50'
                    : 'border-l-2 border-l-mtu-turquoise-400/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Row number — attendance-color-coded */}
                  <span className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5 ${getRiskNumberClass(course.attendanceRate)}`}>
                    {index + 1}
                  </span>
                  {/* Course type icon — navy for theoretical, turquoise for practical */}
                  <div className={`p-2 rounded-lg flex-shrink-0 ${courseTypeConfig.iconBg}`}>
                    <CourseIcon className={`w-4 h-4 ${courseTypeConfig.iconColor}`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-mtu-navy-900 dark:text-white font-medium truncate">
                            {course.courseCode} - {course.courseName}
                          </p>
                          {/* Course type badge */}
                          <Badge variant={courseTypeConfig.badge} size="xs">
                            {courseTypeConfig.label}
                          </Badge>
                          {/* Risk student count badge */}
                          {course.studentsAtRisk > 0 && (
                            <Badge variant="warning" size="xs">
                              <AlertTriangle className="w-3 h-3 mr-0.5" />
                              {course.studentsAtRisk}
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400 truncate">
                          {course.teacherName} • {course.departmentName}
                        </p>
                      </div>
                      <span
                        className={`text-base font-bold flex-shrink-0 ml-2 ${getRiskTextClass(course.attendanceRate)}`}
                      >
                        %{course.attendanceRate.toFixed(0)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 mt-2 text-xs text-mtu-gray-500 flex-wrap">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {course.lastSessionDate
                          ? formatRelativeTime(course.lastSessionDate)
                          : 'Bilinmiyor'}
                      </span>
                      <span>•</span>
                      <span>{course.studentCount} öğrenci</span>
                      <span>•</span>
                      <span>{course.totalSessions} oturum</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
}

function RecentActivitiesSkeleton() {
  return (
    <GlassCard variant="light" padding="none" className="border-l-4 border-l-mtu-turquoise-500">
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
          <div className="space-y-1">
            <div className="w-32 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
            <div className="w-48 h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      </div>
      <div className="divide-y divide-mtu-gray-100 dark:divide-white/5">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="p-4">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
              <div className="w-8 h-8 rounded-lg bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="w-3/4 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
                <div className="w-1/2 h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
