import { useState, useEffect, useCallback, useMemo } from 'react';
import { coursesApi, absenceLimitsApi } from '@/services/api';
import type { Course } from '@/types/course.types';
import type { StudentAbsenceLimit } from '@/types/admin.types';
import type { StudentCourse, CourseStatus } from '../types';

interface UseStudentCoursesResult {
  courses: StudentCourse[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

function calculateStatus(attendanceRate: number, remainingAbsences?: number): CourseStatus {
  if (remainingAbsences !== undefined && remainingAbsences <= 0) {
    return 'Critical';
  }
  if (remainingAbsences !== undefined && remainingAbsences <= 1) {
    return 'Warning';
  }
  if (attendanceRate >= 90) return 'Excellent';
  if (attendanceRate >= 70) return 'Good';
  if (attendanceRate >= 50) return 'Warning';
  return 'Critical';
}

export function useStudentCourses(studentId: number | undefined): UseStudentCoursesResult {
  const [rawCourses, setRawCourses] = useState<Course[]>([]);
  const [absenceLimits, setAbsenceLimits] = useState<StudentAbsenceLimit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!studentId) return;

    try {
      setIsLoading(true);
      setError(null);

      const [coursesData, limitsData] = await Promise.all([
        coursesApi.getByStudent(studentId),
        absenceLimitsApi.getMyAbsences().catch(() => [] as StudentAbsenceLimit[]),
      ]);

      setRawCourses(coursesData);
      setAbsenceLimits(limitsData);
    } catch (err) {
      console.error('Error fetching student courses:', err);
      setError('Dersler y\u00fcklenemedi');
    } finally {
      setIsLoading(false);
    }
  }, [studentId]);

  // Transform courses with absence data
  const courses = useMemo<StudentCourse[]>(() => {
    return rawCourses.map(course => {
      // Find absence limits for this course
      const courseLimit = absenceLimits.find(l => l.courseId === course.id);

      const totalSessions = courseLimit?.totalSessions ?? 0;
      const attendedSessions = courseLimit?.attendedSessions ?? 0;
      const missedSessions = totalSessions - attendedSessions;
      const attendanceRate = totalSessions > 0 ? (attendedSessions / totalSessions) * 100 : 100;

      const theoreticalAbsences = courseLimit?.theoreticalAbsences ?? 0;
      const practicalAbsences = courseLimit?.practicalAbsences ?? 0;
      const remainingAbsences = Math.min(
        (courseLimit?.theoreticalLimit ?? 999) - theoreticalAbsences,
        (courseLimit?.practicalLimit ?? 999) - practicalAbsences
      );

      return {
        courseId: course.id,
        courseCode: course.courseCode,
        courseName: course.courseName,
        courseType: course.courseType,
        teacherId: course.teacherId,
        teacherName: course.teacherName || '',
        departmentName: course.departmentName,
        totalSessions,
        attendedSessions,
        missedSessions,
        attendanceRate,
        status: calculateStatus(attendanceRate, remainingAbsences < 999 ? remainingAbsences : undefined),
        theoreticalAbsenceLimit: courseLimit?.theoreticalLimit ?? null,
        practicalAbsenceLimit: courseLimit?.practicalLimit ?? null,
        theoreticalAbsences,
        practicalAbsences,
        schedule: course.sessionTemplates?.map(template => ({
          dayOfWeek: template.dayOfWeek,
          dayName: getDayName(template.dayOfWeek),
          startTime: template.startTime,
          endTime: template.endTime,
          classroomName: template.classroomName || '',
          sessionType: template.sessionType,
        })),
      };
    });
  }, [rawCourses, absenceLimits]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    courses,
    isLoading,
    error,
    refetch: fetchData,
  };
}

function getDayName(dayOfWeek: number): string {
  const days = ['', 'Pazartesi', 'Sal\u0131', '\u00c7ar\u015famba', 'Per\u015fembe', 'Cuma', 'Cumartesi', 'Pazar'];
  return days[dayOfWeek] || '';
}
