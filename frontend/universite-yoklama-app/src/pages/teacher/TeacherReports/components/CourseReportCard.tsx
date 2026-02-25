'use client';

import { motion } from 'framer-motion';
import {
  BookOpen, Users, Calendar, TrendingUp, TrendingDown, Minus,
  AlertTriangle, Beaker, Eye
} from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { ProgressBar } from '@/components/atoms/ProgressBar';
import { cn } from '@/utils/cn';
import type { CourseReportData } from '../types';
import { trendConfig } from '../types';

interface CourseReportCardProps {
  readonly course: CourseReportData;
  readonly index: number;
  readonly reducedMotion?: boolean;
  readonly onCourseClick?: (courseId: number) => void;
}

const trendIcons = {
  up: TrendingUp,
  down: TrendingDown,
  stable: Minus,
} as const;

const getAttendanceColor = (rate: number) => {
  if (rate >= 70) return 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400';
  if (rate >= 50) return 'text-mtu-gold-600 dark:text-mtu-gold-400';
  return 'text-mtu-orange-600 dark:text-mtu-orange-400';
};

const getBorderColor = (rate: number) => {
  if (rate >= 70) return 'border-l-mtu-turquoise-400';
  if (rate >= 50) return 'border-l-mtu-gold-400';
  return 'border-l-mtu-orange-400';
};

const getBgColor = (rate: number) => {
  if (rate >= 70) return 'bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/5';
  if (rate >= 50) return 'bg-mtu-gold-50/40 dark:bg-mtu-gold-500/5';
  return 'bg-mtu-orange-50/40 dark:bg-mtu-orange-500/5';
};

const getProgressColor = (rate: number): 'success' | 'turquoise' | 'warning' | 'error' => {
  if (rate >= 80) return 'success';
  if (rate >= 60) return 'turquoise';
  if (rate >= 40) return 'warning';
  return 'error';
};

export default function CourseReportCard({
  course,
  index,
  reducedMotion = false,
  onCourseClick,
}: Readonly<CourseReportCardProps>) {
  const trend = trendConfig[course.trend];
  const TrendIcon = trendIcons[trend.icon];

  return (
    <motion.div
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
      onClick={() => onCourseClick?.(course.courseId)}
      className={cn(
        'p-4 rounded-xl glass-inner border-l-3 hover:shadow-md transition-all',
        getBorderColor(course.averageAttendanceRate),
        getBgColor(course.averageAttendanceRate),
        onCourseClick && 'cursor-pointer',
      )}
    >
      <div className="flex flex-col lg:flex-row lg:items-start gap-4">
        {/* Course Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <Badge variant="outline" size="xs">
              {course.courseCode}
            </Badge>
            <Badge
              variant="glass"
              size="xs"
              className={trend.bgColor}
            >
              <TrendIcon className={cn('w-3 h-3 mr-1', trend.color)} aria-hidden="true" />
              <span className={trend.color}>{trend.label}</span>
            </Badge>
            {course.studentsAtRisk > 0 && (
              <Badge variant="warning" size="xs">
                <AlertTriangle className="w-3 h-3 mr-1" aria-hidden="true" />
                {course.studentsAtRisk} riskli
              </Badge>
            )}
          </div>
          <h4 className="font-semibold text-mtu-navy-900 dark:text-white truncate mb-3">
            {course.courseName}
          </h4>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="flex items-center gap-2 text-sm">
              <Users className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" aria-hidden="true" />
              <span className="text-mtu-navy-600 dark:text-mtu-navy-300">{course.studentCount} öğrenci</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4 text-mtu-gold-500 dark:text-mtu-gold-400" aria-hidden="true" />
              <span className="text-mtu-gold-600 dark:text-mtu-gold-400">{course.totalSessions} oturum</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <BookOpen className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" aria-hidden="true" />
              <span className="text-mtu-turquoise-600 dark:text-mtu-turquoise-400">T: {course.theoreticalSessions}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Beaker className="w-4 h-4 text-mtu-orange-500 dark:text-mtu-orange-400" aria-hidden="true" />
              <span className="text-mtu-orange-600 dark:text-mtu-orange-400">U: {course.practicalSessions}</span>
            </div>
          </div>
        </div>

        {/* Attendance Rates */}
        <div className="lg:w-64 space-y-3">
          {/* Overall Rate */}
          <div className="text-center p-3 rounded-xl glass-inner">
            <div className="flex items-center justify-center gap-2 mb-1">
              <TrendingUp
                className={cn('w-4 h-4', getAttendanceColor(course.averageAttendanceRate))}
                aria-hidden="true"
              />
              <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Genel Katılım</span>
            </div>
            <p className={cn('text-2xl font-bold', getAttendanceColor(course.averageAttendanceRate))}>
              %{course.averageAttendanceRate.toFixed(0)}
            </p>
          </div>

          {/* Theoretical/Practical Rates */}
          <div className="grid grid-cols-2 gap-2">
            <div className="text-center p-2 rounded-lg bg-mtu-turquoise-50/60 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
              <p className="text-xs text-mtu-turquoise-600 dark:text-mtu-turquoise-400 mb-1">Teorik</p>
              <p className="text-lg font-bold text-mtu-turquoise-600 dark:text-mtu-turquoise-400">
                %{course.theoreticalAttendanceRate.toFixed(0)}
              </p>
            </div>
            <div className="text-center p-2 rounded-lg bg-mtu-orange-50/60 dark:bg-mtu-orange-500/10 border border-mtu-orange-200/30 dark:border-mtu-orange-500/20">
              <p className="text-xs text-mtu-orange-600 dark:text-mtu-orange-400 mb-1">Uygulama</p>
              <p className="text-lg font-bold text-mtu-orange-600 dark:text-mtu-orange-400">
                %{course.practicalAttendanceRate.toFixed(0)}
              </p>
            </div>
          </div>
        </div>

        {/* View Detail Icon */}
        {onCourseClick && (
          <div className="hidden lg:flex items-center">
            <Eye className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Progress Bar */}
      <div className="mt-4">
        <ProgressBar
          value={course.averageAttendanceRate}
          max={100}
          variant="glass"
          size="xs"
          color={getProgressColor(course.averageAttendanceRate)}
          animated={!reducedMotion}
        />
      </div>
    </motion.div>
  );
}
