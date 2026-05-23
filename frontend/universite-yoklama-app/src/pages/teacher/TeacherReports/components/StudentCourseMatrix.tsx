'use client';

import { useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { useTranslation } from '@/hooks/useTranslation';
import type { CourseReportData } from '../types';

interface StudentCourseMatrixProps {
  courses: readonly CourseReportData[];
  isLoading?: boolean;
}

const getCellBg = (rate: number): string => {
  if (rate >= 80) return 'bg-mtu-turquoise-100/70 dark:bg-mtu-turquoise-500/20 border-mtu-turquoise-300/50 dark:border-mtu-turquoise-500/30';
  if (rate >= 60) return 'bg-mtu-gold-100/70 dark:bg-mtu-gold-500/20 border-mtu-gold-300/50 dark:border-mtu-gold-500/30';
  return 'bg-mtu-orange-100/70 dark:bg-mtu-orange-500/20 border-mtu-orange-300/50 dark:border-mtu-orange-500/30';
};

const getCellText = (rate: number): string => {
  if (rate >= 80) return 'text-mtu-turquoise-700 dark:text-mtu-turquoise-300';
  if (rate >= 60) return 'text-mtu-gold-700 dark:text-mtu-gold-300';
  return 'text-mtu-orange-700 dark:text-mtu-orange-300';
};

const getRiskText = (count: number): string => {
  if (count === 0) return 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400';
  if (count <= 2) return 'text-mtu-gold-600 dark:text-mtu-gold-400';
  return 'text-mtu-orange-600 dark:text-mtu-orange-400';
};

export default function StudentCourseMatrix({ courses, isLoading = false }: Readonly<StudentCourseMatrixProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-xl bg-mtu-navy-100/40 dark:bg-white/5 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (courses.length === 0) {
    return (
      <div className="text-center py-12 text-mtu-gray-500 dark:text-mtu-gray-400">
        {t('report.notFoundDesc')}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-6 text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-mtu-turquoise-200 dark:bg-mtu-turquoise-500/40 inline-block" />
          ≥80%
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-mtu-gold-200 dark:bg-mtu-gold-500/40 inline-block" />
          60–79%
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-mtu-orange-200 dark:bg-mtu-orange-500/40 inline-block" />
          &lt;60%
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {courses.map((course) => (
          <button
            key={course.courseId}
            type="button"
            onClick={() => navigate(`/teacher/reports/course/${course.courseId}`)}
            className={`
              relative p-3 rounded-xl border text-left transition-all duration-200
              hover:scale-[1.03] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500
              ${getCellBg(course.averageAttendanceRate)}
            `}
            aria-label={`${course.courseCode} — %${course.averageAttendanceRate.toFixed(0)} ${t('report.attendanceColumn')}`}
          >
            <p className="text-xs font-bold text-mtu-navy-900 dark:text-white truncate mb-0.5">
              {course.courseCode}
            </p>
            <p className="text-[10px] text-mtu-gray-600 dark:text-mtu-gray-300 truncate mb-2 leading-tight">
              {course.courseName}
            </p>
            <p className={`text-xl font-bold tabular-nums ${getCellText(course.averageAttendanceRate)}`}>
              %{course.averageAttendanceRate.toFixed(0)}
            </p>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-[10px] text-mtu-gray-500 dark:text-mtu-gray-400">
                {course.studentCount} {t('report.totalStudents')}
              </span>
              {course.studentsAtRisk > 0 && (
                <span className={`flex items-center gap-0.5 text-[10px] font-semibold ${getRiskText(course.studentsAtRisk)}`}>
                  <AlertTriangle className="w-2.5 h-2.5" />
                  {course.studentsAtRisk}
                </span>
              )}
            </div>

            {course.practicalSessions > 0 && (
              <div className="mt-1.5 grid grid-cols-2 gap-1">
                <div className="text-[9px] text-center">
                  <span className="text-mtu-gray-400">T</span>
                  <span className={`ml-0.5 font-semibold ${getCellText(course.theoreticalAttendanceRate)}`}>
                    %{course.theoreticalAttendanceRate.toFixed(0)}
                  </span>
                </div>
                <div className="text-[9px] text-center">
                  <span className="text-mtu-gray-400">U</span>
                  <span className={`ml-0.5 font-semibold ${getCellText(course.practicalAttendanceRate)}`}>
                    %{course.practicalAttendanceRate.toFixed(0)}
                  </span>
                </div>
              </div>
            )}
          </button>
        ))}
      </div>

      <GlassCard variant="light" padding="sm" className="border border-mtu-navy-100/30 dark:border-white/10">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-lg font-bold text-mtu-navy-900 dark:text-white">{courses.length}</p>
            <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('report.totalCourses')}</p>
          </div>
          <div>
            <p className="text-lg font-bold text-mtu-navy-900 dark:text-white">
              {courses.reduce((s, c) => s + c.studentCount, 0)}
            </p>
            <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('report.totalStudents')}</p>
          </div>
          <div>
            <p className="text-lg font-bold text-mtu-orange-600 dark:text-mtu-orange-400">
              {courses.reduce((s, c) => s + c.studentsAtRisk, 0)}
            </p>
            <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('report.studentsAtRisk')}</p>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
