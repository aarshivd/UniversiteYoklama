'use client';

import { useMemo } from 'react';
import { BookOpen, Calendar, Clock, Users } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { Label } from '@/components/atoms/Label';
import { Select, type SelectOption } from '@/components/atoms/Select';
import type { CourseWithSchedule } from '../types';

interface CourseSelectorProps {
  readonly courses: readonly CourseWithSchedule[];
  readonly selectedCourseId: number;
  readonly onCourseChange: (courseId: number) => void;
  readonly isLoading: boolean;
  readonly error?: string;
}

export default function CourseSelector({
  courses,
  selectedCourseId,
  onCourseChange,
  isLoading,
  error,
}: Readonly<CourseSelectorProps>) {
  const selectedCourse = courses.find(c => c.id === selectedCourseId);

  // Convert courses to SelectOption format with grouping
  const courseOptions: SelectOption[] = useMemo(() => {
    return courses.map(course => ({
      value: course.id,
      label: `${course.courseCode} - ${course.courseName}${course.todaySession ? ` (${course.todaySession.startTime})` : ''}`,
      group: course.isToday ? 'Bugünkü Dersler' : 'Diğer Dersler',
      icon: BookOpen,
    }));
  }, [courses]);

  const handleChange = (value: string | number) => {
    onCourseChange(Number(value));
  };

  return (
    <div className="space-y-3">
      <Label htmlFor="course-selector" required className="text-mtu-navy-700 dark:text-mtu-gray-300">
        Ders Seçimi
      </Label>

      {isLoading ? (
        <div className="h-14 rounded-xl bg-mtu-navy-50/30 dark:bg-white/5 border border-mtu-navy-200/30 dark:border-white/10 animate-pulse" aria-busy="true" />
      ) : (
        <Select
          id="course-selector"
          options={courseOptions}
          value={selectedCourseId || undefined}
          onChange={handleChange}
          placeholder="Ders seçiniz..."
          variant="default"
          size="xl"
          error={error}
          searchable={courses.length > 5}
        />
      )}

      {/* Selected course info — Turquoise tinted */}
      {selectedCourse && (
        <div className="p-4 rounded-xl glass-inner bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/10 border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 flex items-center justify-center flex-shrink-0">
              <BookOpen className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <Badge variant="outline" size="xs">
                  {selectedCourse.courseCode}
                </Badge>
                {selectedCourse.isToday && (
                  <Badge variant="success" size="xs">
                    <Calendar className="w-3 h-3 mr-1" aria-hidden="true" />
                    Bugün
                  </Badge>
                )}
              </div>
              <h4 className="font-semibold text-mtu-navy-900 dark:text-white truncate">
                {selectedCourse.courseName}
              </h4>

              <div className="flex items-center gap-4 mt-2 text-sm">
                <div className="flex items-center gap-1.5">
                  <span className="p-0.5 rounded bg-mtu-turquoise-100/60 dark:bg-mtu-turquoise-500/10">
                    <Users className="w-3.5 h-3.5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
                  </span>
                  <span className="text-mtu-gray-600 dark:text-mtu-gray-400">{selectedCourse.studentCount || 0} öğrenci</span>
                </div>

                {selectedCourse.todaySession && (
                  <div className="flex items-center gap-1.5">
                    <span className="p-0.5 rounded bg-mtu-gold-100/60 dark:bg-mtu-gold-500/10">
                      <Clock className="w-3.5 h-3.5 text-mtu-gold-600 dark:text-mtu-gold-400" aria-hidden="true" />
                    </span>
                    <span className="text-mtu-gray-600 dark:text-mtu-gray-400">
                      {selectedCourse.todaySession.startTime} - {selectedCourse.todaySession.endTime}
                    </span>
                  </div>
                )}
              </div>

              {selectedCourse.todaySession && (
                <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400">
                  ✓ Derslik ve oturum tipi otomatik doldurulacak
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {courses.length === 0 && !isLoading && (
        <p className="text-sm text-mtu-gray-500 text-center py-4">
          Kayıtlı ders bulunamadı
        </p>
      )}
    </div>
  );
}
