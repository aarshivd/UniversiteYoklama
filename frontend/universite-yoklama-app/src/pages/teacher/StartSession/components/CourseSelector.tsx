'use client';

import { BookOpen, Calendar, Clock, Users, ChevronDown } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import type { CourseWithSchedule } from '../types';

interface CourseSelectorProps {
  courses: CourseWithSchedule[];
  selectedCourseId: number;
  onCourseChange: (courseId: number) => void;
  isLoading: boolean;
  error?: string;
}

export default function CourseSelector({
  courses,
  selectedCourseId,
  onCourseChange,
  isLoading,
  error,
}: CourseSelectorProps) {
  const selectedCourse = courses.find(c => c.id === selectedCourseId);

  // Split courses into today and other
  const todayCourses = courses.filter(c => c.isToday);
  const otherCourses = courses.filter(c => !c.isToday);

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-mtu-gray-300">
        Ders Seçimi <span className="text-red-400">*</span>
      </label>

      {isLoading ? (
        <div className="h-14 rounded-xl bg-white/5 border border-white/10 animate-pulse" />
      ) : (
        <div className="relative">
          <select
            value={selectedCourseId || ''}
            onChange={(e) => onCourseChange(parseInt(e.target.value, 10))}
            className={`
              w-full h-14 px-4 pr-10 rounded-xl
              bg-white/5 border text-white
              appearance-none cursor-pointer
              transition-all duration-200
              focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50
              ${error ? 'border-red-500/50' : 'border-white/10 hover:border-white/20'}
              ${!selectedCourseId ? 'text-mtu-gray-500' : ''}
            `}
          >
            <option value="" disabled className="bg-mtu-navy-800">
              Ders seçiniz...
            </option>

            {todayCourses.length > 0 && (
              <optgroup label="📅 Bugünkü Dersler" className="bg-mtu-navy-800">
                {todayCourses.map(course => (
                  <option key={course.id} value={course.id} className="bg-mtu-navy-800 py-2">
                    {course.courseCode} - {course.courseName}
                    {course.todaySession && ` (${course.todaySession.startTime})`}
                  </option>
                ))}
              </optgroup>
            )}

            {otherCourses.length > 0 && (
              <optgroup label="📚 Diğer Dersler" className="bg-mtu-navy-800">
                {otherCourses.map(course => (
                  <option key={course.id} value={course.id} className="bg-mtu-navy-800 py-2">
                    {course.courseCode} - {course.courseName}
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-mtu-gray-400 pointer-events-none" />
        </div>
      )}

      {error && (
        <p className="text-sm text-red-400">{error}</p>
      )}

      {/* Selected course info */}
      {selectedCourse && (
        <div className="p-4 rounded-xl bg-mtu-turquoise-500/10 border border-mtu-turquoise-500/30">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-mtu-turquoise-500/20 flex items-center justify-center flex-shrink-0">
              <BookOpen className="w-5 h-5 text-mtu-turquoise-400" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <Badge variant="outline" size="xs">
                  {selectedCourse.courseCode}
                </Badge>
                {selectedCourse.isToday && (
                  <Badge variant="success" size="xs">
                    <Calendar className="w-3 h-3 mr-1" />
                    Bugün
                  </Badge>
                )}
              </div>
              <h4 className="font-semibold text-white truncate">
                {selectedCourse.courseName}
              </h4>

              <div className="flex items-center gap-4 mt-2 text-sm text-mtu-gray-400">
                <div className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  <span>{selectedCourse.studentCount || 0} öğrenci</span>
                </div>

                {selectedCourse.todaySession && (
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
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
