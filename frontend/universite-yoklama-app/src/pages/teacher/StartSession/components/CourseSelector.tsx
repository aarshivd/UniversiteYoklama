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
      <Label htmlFor="course-selector" required className="text-mtu-gray-300">
        Ders Seçimi
      </Label>

      {isLoading ? (
        <div className="h-14 rounded-xl bg-white/5 border border-white/10 animate-pulse" aria-busy="true" />
      ) : (
        <Select
          id="course-selector"
          options={courseOptions}
          value={selectedCourseId || undefined}
          onChange={handleChange}
          placeholder="Ders seçiniz..."
          variant="glass"
          size="xl"
          error={error}
          searchable={courses.length > 5}
        />
      )}

      {/* Selected course info */}
      {selectedCourse && (
        <div className="p-4 rounded-xl bg-mtu-turquoise-500/10 border border-mtu-turquoise-500/30">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-mtu-turquoise-500/20 flex items-center justify-center flex-shrink-0">
              <BookOpen className="w-5 h-5 text-mtu-turquoise-400" aria-hidden="true" />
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
              <h4 className="font-semibold text-white truncate">
                {selectedCourse.courseName}
              </h4>

              <div className="flex items-center gap-4 mt-2 text-sm text-mtu-gray-400">
                <div className="flex items-center gap-1">
                  <Users className="w-4 h-4" aria-hidden="true" />
                  <span>{selectedCourse.studentCount || 0} öğrenci</span>
                </div>

                {selectedCourse.todaySession && (
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {selectedCourse.todaySession.startTime} - {selectedCourse.todaySession.endTime}
                    </span>
                  </div>
                )}
              </div>

              {selectedCourse.todaySession && (
                <p className="mt-2 text-xs text-mtu-turquoise-400">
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
