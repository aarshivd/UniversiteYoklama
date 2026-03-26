'use client';

import { motion } from 'framer-motion';
import { CalendarDays, MapPin, Users, Clock } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Skeleton } from '@/components/atoms/Skeleton';
import { cn } from '@/utils/cn';
import type { TeacherUpcomingCourse } from '@/types/dashboard.types';

const dayColorCycle = [
  { badge: 'primary' as const, border: 'border-l-mtu-turquoise-400', bg: 'bg-mtu-turquoise-50/30 dark:bg-mtu-turquoise-500/5' },
  { badge: 'warning' as const, border: 'border-l-mtu-gold-400', bg: 'bg-mtu-gold-50/30 dark:bg-mtu-gold-500/5' },
  { badge: 'secondary' as const, border: 'border-l-mtu-navy-400', bg: 'bg-mtu-navy-50/30 dark:bg-mtu-navy-500/5' },
];

interface UpcomingCoursesProps {
  readonly courses: readonly TeacherUpcomingCourse[];
  readonly isLoading?: boolean;
  readonly reducedMotion?: boolean;
}

export default function UpcomingCourses({
  courses,
  isLoading,
  reducedMotion = false,
}: Readonly<UpcomingCoursesProps>) {
  if (isLoading) {
    return (
      <GlassCard variant="light" padding="md" shadow="sm" className="h-full">
        <div aria-busy="true">
          <Skeleton variant="card" height="20px" width="150px" className="mb-4 rounded" />
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} variant="card" height="56px" className="rounded-lg" />
            ))}
          </div>
        </div>
      </GlassCard>
    );
  }

  // Group courses by day
  const groupedByDay = courses.reduce<Record<string, TeacherUpcomingCourse[]>>((acc, course) => {
    const key = course.dayName;
    if (!acc[key]) acc[key] = [];
    acc[key].push(course);
    return acc;
  }, {});

  const dayEntries = Object.entries(groupedByDay);

  return (
    <GlassCard variant="light" padding="md" shadow="sm" className="h-full">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <CalendarDays className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
        </div>
        <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">Yaklaşan Dersler</h3>
        {courses.length > 0 && (
          <Badge variant="default" size="xs">{courses.length}</Badge>
        )}
      </div>

      {courses.length === 0 ? (
        <div className="py-6 text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-mtu-turquoise-100/80 dark:bg-mtu-turquoise-500/10 flex items-center justify-center">
            <CalendarDays className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
          </div>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Yaklaşan ders yok</p>
        </div>
      ) : (
        <div className="space-y-4">
          {dayEntries.map(([dayName, dayCourses], dayIndex) => (
            <motion.div
              key={dayName}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: dayIndex * 0.1 }}
            >
              {/* Day header */}
              <div className="flex items-center gap-2 mb-2">
                <Badge variant={dayColorCycle[dayIndex % dayColorCycle.length]!.badge} size="xs">{dayName}</Badge>
                <div className="flex-1 h-px bg-mtu-navy-200/30 dark:bg-white/10" />
              </div>

              {/* Day's courses */}
              <div className="space-y-2">
                {dayCourses.map((course) => {
                  const colors = dayColorCycle[dayIndex % dayColorCycle.length];
                  return (
                  <div
                    key={`${course.courseId}-${course.dayOfWeek}-${course.startTime}`}
                    className={cn("p-3 rounded-xl glass-inner border-l-3", colors!.border, colors!.bg)}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge variant="outline" size="xs">{course.courseCode}</Badge>
                        <span className="text-sm font-medium text-mtu-navy-900 dark:text-white truncate">{course.courseName}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-mtu-gray-600 dark:text-mtu-gray-500">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" aria-hidden="true" />
                        {course.startTime.slice(0, 5)} - {course.endTime.slice(0, 5)}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-mtu-orange-500 dark:text-mtu-orange-400" aria-hidden="true" />
                        {course.classroomName}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3 text-mtu-navy-500 dark:text-mtu-navy-400" aria-hidden="true" />
                        {course.studentCount}
                      </span>
                    </div>
                  </div>
                  );
                })}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </GlassCard>
  );
}
