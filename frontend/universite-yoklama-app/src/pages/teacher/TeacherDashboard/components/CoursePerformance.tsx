'use client';

import { motion } from 'framer-motion';
import { TrendingUp, ChevronRight, BookOpen, Users, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import type { CoursePerformanceItem } from '../types';

interface CoursePerformanceProps {
  courses: CoursePerformanceItem[];
  isLoading?: boolean;
}

const getPerformanceColor = (rate: number): string => {
  if (rate >= 80) return 'text-emerald-400';
  if (rate >= 60) return 'text-amber-400';
  return 'text-red-400';
};

const getPerformanceBgColor = (rate: number): string => {
  if (rate >= 80) return 'bg-emerald-500';
  if (rate >= 60) return 'bg-amber-500';
  return 'bg-red-500';
};

export default function CoursePerformance({ courses, isLoading }: CoursePerformanceProps) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <GlassCard variant="default" padding="md">
        <div className="animate-pulse">
          <div className="h-5 w-32 bg-white/10 rounded mb-4" />
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-12 bg-white/10 rounded-lg" />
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
            <TrendingUp className="w-5 h-5 text-mtu-turquoise-400" />
            <h3 className="font-semibold text-white">
              Ders Performansı
            </h3>
          </div>
        </div>
        <div className="py-6 text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-mtu-turquoise-500/10 flex items-center justify-center">
            <BookOpen className="w-6 h-6 text-mtu-turquoise-400" />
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
          <TrendingUp className="w-5 h-5 text-mtu-turquoise-400" />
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
          <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      </div>

      <div className="space-y-3">
        {sortedCourses.slice(0, 4).map((course, index) => (
          <motion.div
            key={course.courseId}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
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
              <span className={`text-sm font-semibold ${getPerformanceColor(course.averageAttendance)}`}>
                %{course.averageAttendance.toFixed(0)}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(course.averageAttendance, 100)}%` }}
                transition={{ duration: 0.8, ease: 'easeOut', delay: index * 0.1 }}
                className={`h-full rounded-full ${getPerformanceBgColor(course.averageAttendance)}`}
              />
            </div>

            {/* Course Stats */}
            <div className="flex items-center gap-3 mt-1 text-xs text-mtu-gray-500">
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" />
                {course.studentCount}
              </span>
              <span>•</span>
              <span>{course.totalSessions} oturum</span>
              {course.riskStudentsCount > 0 && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-amber-400">
                    <AlertTriangle className="w-3 h-3" />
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
