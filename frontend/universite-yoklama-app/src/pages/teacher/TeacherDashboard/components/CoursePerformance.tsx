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
  if (rate >= 80) return 'text-emerald-400';
  if (rate >= 60) return 'text-amber-400';
  return 'text-red-400';
};

const getProgressColor = (rate: number): 'success' | 'warning' | 'error' => {
  if (rate >= 80) return 'success';
  if (rate >= 60) return 'warning';
  return 'error';
};

export default function CoursePerformance({
  courses,
  isLoading,
  reducedMotion = false,
}: Readonly<CoursePerformanceProps>) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <GlassCard variant="default" padding="md">
        <div aria-busy="true">
          <Skeleton variant="glass" height="20px" width="128px" className="mb-4 rounded" />
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} variant="glass" height="48px" className="rounded-lg" />
            ))}
          </div>
        </div>
      </GlassCard>
    );
  }

  if (courses.length === 0) {
    return (
      <GlassCard variant="default" padding="md">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-mtu-turquoise-400" aria-hidden="true" />
            <h3 className="font-semibold text-white">
              Ders Performansı
            </h3>
          </div>
        </div>
        <div className="py-6 text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-mtu-turquoise-500/10 flex items-center justify-center">
            <BookOpen className="w-6 h-6 text-mtu-turquoise-400" aria-hidden="true" />
          </div>
          <p className="text-sm text-mtu-gray-400">
            Henüz performans verisi yok
          </p>
        </div>
      </GlassCard>
    );
  }

  // Sort by attendance rate (ascending to show lowest first)
  const sortedCourses = [...courses].sort((a, b) => a.averageAttendance - b.averageAttendance);

  return (
    <GlassCard variant="default" padding="md">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-mtu-turquoise-400" aria-hidden="true" />
          <h3 className="font-semibold text-white">
            Ders Performansı
          </h3>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/teacher/reports')}
          className="text-mtu-gray-400 hover:text-white"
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
            className="group"
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2 min-w-0">
                <Badge variant="outline" size="xs">
                  {course.courseCode}
                </Badge>
                <span className="text-sm text-white truncate">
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
              color={getProgressColor(course.averageAttendance)}
              animated={!reducedMotion}
            />

            {/* Course Stats */}
            <div className="flex items-center gap-3 mt-1 text-xs text-mtu-gray-500">
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" aria-hidden="true" />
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
                  <span className="flex items-center gap-1 text-amber-400">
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
