import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { coursesApi, absenceLimitsApi } from '@/services/api';
import { handleApiError } from '@/utils/errorHandler';
import type { StudentCourse, CourseStatus } from '../types';

interface UseStudentCoursesResult {
  courses: StudentCourse[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

function calculateStatus(attendanceRate: number, remainingAbsences?: number): CourseStatus {
  if (remainingAbsences !== undefined && remainingAbsences <= 0) return 'Critical';
  if (remainingAbsences !== undefined && remainingAbsences <= 1) return 'Warning';
  if (attendanceRate >= 90) return 'Excellent';
  if (attendanceRate >= 70) return 'Good';
  if (attendanceRate >= 50) return 'Warning';
  return 'Critical';
}

function getDayName(dayOfWeek: number): string {
  const days = ['', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  return days[dayOfWeek] || '';
}

export function useStudentCourses(studentId: number | undefined): UseStudentCoursesResult {
  // React Query - Courses
  const {
    data: rawCourses = [],
    isLoading: coursesLoading,
    error: coursesError,
    refetch,
  } = useQuery({
    queryKey: ['student-courses', studentId],
    queryFn: () => coursesApi.getByStudent(studentId!),
    enabled: !!studentId,
    staleTime: 30000,
  });

  // React Query - Absence Limits
  const { data: absenceLimits = [], isLoading: limitsLoading } = useQuery({
    queryKey: ['student-absences', studentId],
    queryFn: () => absenceLimitsApi.getMyAbsences(),
    enabled: !!studentId,
    staleTime: 30000,
  });

  // Transform courses with correct field names
  const courses = useMemo<StudentCourse[]>(() => {
    return rawCourses.map(course => {
      const courseLimit = absenceLimits.find(l => l.courseId === course.id);

      // Calculate totals from theoretical + practical sessions
      const totalSessions = (courseLimit?.theoreticalTotalSessions ?? 0) +
                            (courseLimit?.practicalTotalSessions ?? 0);
      const attendedSessions = (courseLimit?.theoreticalAttendedSessions ?? 0) +
                                (courseLimit?.practicalAttendedSessions ?? 0);
      const missedSessions = totalSessions - attendedSessions;
      const attendanceRate = totalSessions > 0 ? (attendedSessions / totalSessions) * 100 : 100;

      const theoreticalAbsences = courseLimit?.theoreticalAbsences ?? 0;
      const practicalAbsences = courseLimit?.practicalAbsences ?? 0;

      // Use correct field names from StudentAbsenceLimit
      const remainingAbsences = Math.min(
        (courseLimit?.theoreticalAbsenceLimit ?? 999) - theoreticalAbsences,
        (courseLimit?.practicalAbsenceLimit ?? 999) - practicalAbsences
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
        theoreticalAbsenceLimit: courseLimit?.theoreticalAbsenceLimit ?? null,
        practicalAbsenceLimit: courseLimit?.practicalAbsenceLimit ?? null,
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

  // Proper error handling
  const error = coursesError
    ? (handleApiError(coursesError, { showToast: false }) || 'Dersler yüklenemedi')
    : null;

  return {
    courses,
    isLoading: coursesLoading || limitsLoading,
    error,
    refetch: () => { refetch(); },
  };
}
