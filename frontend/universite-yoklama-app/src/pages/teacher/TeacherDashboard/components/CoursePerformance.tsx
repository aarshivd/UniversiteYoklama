'use client';


import { motion } from 'framer-motion';
import { TrendingUp, ChevronRight, BookOpen, Users, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Skeleton } from '@/components/atoms/Skeleton';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { cn } from '@/utils/cn';
import type { CoursePerformanceItem } from '../types';

interface CoursePerformanceProps {
  readonly courses: readonly CoursePerformanceItem[];
  readonly isLoading?: boolean;
  readonly reducedMotion?: boolean;
}

const getPerformanceColor = (rate: number): string => {
  
  if (rate >= 80) return 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400';
  if (rate >= 60) return 'text-mtu-gold-600 dark:text-mtu-gold-400';
  return 'text-mtu-orange-600 dark:text-mtu-orange-400';
};

// Tüm göstergelerde altın→turkuaz→lacivert gradyanı kullan
const getProgressColor = (): 'gradient' => 'gradient';

export default function CoursePerformance({
  courses,
  isLoading,
  reducedMotion = false,
}: Readonly<CoursePerformanceProps>) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <GlassCard variant="light" padding="md" shadow="sm" className="h-full">
        <div aria-busy="true">
          <Skeleton variant="card" height="20px" width="128px" className="mb-4 rounded" />
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} variant="card" height="48px" className="rounded-lg" />
            ))}
          </div>
        </div>
      </GlassCard>
    );
  }

  if (courses.length === 0) {
    return (
      <GlassCard variant="light" padding="md" shadow="sm" className="h-full">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
              <TrendingUp className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">
              Ders Performansı
            </h3>
          </div>
        </div>
        <div className="py-6 text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-mtu-turquoise-100/80 dark:bg-mtu-turquoise-500/10 flex items-center justify-center">
            <BookOpen className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
          </div>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
            Henüz performans verisi yok
          </p>
        </div>
      </GlassCard>
    );
  }

  // Sort by attendance rate (ascending to show lowest first)
  const sortedCourses = [...courses].sort((a, b) => a.averageAttendance - b.averageAttendance);

  return (
    <GlassCard variant="light" padding="md" shadow="sm" className="h-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <TrendingUp className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">
            Ders Performansı
          </h3>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/teacher/reports')}
          className="text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white"
        >
          Detay
          <ChevronRight className="w-4 h-4 ml-1" aria-hidden="true" />
        </Button>
      </div>

      <div className="space-y-3">
        {sortedCourses.slice(0, 4).map((course, index) => (
          <motion.div
            key={course.courseId}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
            className={cn(
              "p-3 rounded-xl glass-inner border-l-3",
              course.averageAttendance >= 80
                ? 'border-l-mtu-turquoise-400 bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/5'
                : course.averageAttendance >= 60
                  ? 'border-l-mtu-gold-400 bg-mtu-gold-50/40 dark:bg-mtu-gold-500/5'
                  : 'border-l-mtu-orange-400 bg-mtu-orange-50/40 dark:bg-mtu-orange-500/5'
            )}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2 min-w-0">
                <Badge variant="outline" size="xs">
                  {course.courseCode}
                </Badge>
                <span className="text-sm font-medium text-mtu-navy-900 dark:text-white truncate">
                  {course.courseName}
                </span>
              </div>
              <span className={cn('text-sm font-semibold', getPerformanceColor(course.averageAttendance))}>
                %{course.averageAttendance.toFixed(0)}
              </span>
            </div>

            {/* Progress Bar */}
            <ProgressBar
              value={course.averageAttendance}
              max={100}
              variant="glass"
              size="sm"
              color={getProgressColor()}
              animated={!reducedMotion}
            />

            {/* Course Stats */}
            <div className="flex items-center gap-3 mt-1 text-xs text-mtu-gray-600 dark:text-mtu-gray-500">
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" aria-hidden="true" />
                {course.studentCount}
              </span>
              <span aria-hidden="true">•</span>
              <span>{course.totalSessions} oturum</span>
              {course.classroomName && (
                <>
                  <span aria-hidden="true">•</span>
                  <span>{course.classroomName}</span>
                </>
              )}
              {course.riskStudentsCount > 0 && (
                <>
                  <span aria-hidden="true">•</span>
                  <span className="flex items-center gap-1 text-mtu-gold-600 dark:text-mtu-gold-400">
                    <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                    {course.riskStudentsCount} riskli
                  </span>
                </>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </GlassCard>
  );
}
