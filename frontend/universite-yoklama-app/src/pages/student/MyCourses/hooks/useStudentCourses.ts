import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { coursesApi } from '@/services/api';
import { handleApiError } from '@/utils/errorHandler';
import type { StudentCourse, StudentCalendarSession } from '../types';

interface UseStudentCoursesResult {
  courses: StudentCourse[];
  calendarSessions: StudentCalendarSession[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

function getDayName(dayOfWeek: number): string {
  const days = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  return days[dayOfWeek] || '';
}

function getDayShortName(dayOfWeek: number): string {
  const days = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  return days[dayOfWeek] || '';
}

export function useStudentCourses(studentId: number | undefined): UseStudentCoursesResult {
  const {
    data: rawCourses = [],
    isLoading,
    error: coursesError,
    refetch,
  } = useQuery({
    queryKey: ['student-courses', studentId],
    queryFn: () => coursesApi.getByStudent(studentId!),
    enabled: !!studentId,
    staleTime: 30000,
  });

  const courses = useMemo<StudentCourse[]>(() => {
    return rawCourses.map(course => {
      const templates = course.sessionTemplates || [];

      // Build schedule summary (unique days, sorted Mon-Sat-Sun)
      const daySet = new Set(templates.map(t => t.dayOfWeek));
      const sortedDays = [...daySet].sort((a, b) => {
        const aOrder = a === 0 ? 7 : a;
        const bOrder = b === 0 ? 7 : b;
        return aOrder - bOrder;
      });
      const scheduleSummary = sortedDays.map(d => getDayShortName(d)).join(', ');

      return {
        courseId: course.id,
        courseCode: course.courseCode,
        courseName: course.courseName,
        courseType: course.courseType,
        teacherId: course.teacherId,
        teacherName: course.teacherName || '',
        departmentName: course.departmentName,
        totalSessionCount: templates.length,
        scheduleSummary,
        schedule: templates.map(template => ({
          dayOfWeek: template.dayOfWeek,
          dayName: getDayName(template.dayOfWeek),
          startTime: template.startTime,
          endTime: template.endTime,
          classroomName: template.classroomName || '',
          buildingName: template.buildingName || '',
          sessionType: template.sessionType,
        })),
        singleSessions: course.singleSessions || [],
      };
    });
  }, [rawCourses]);

  // Build calendar sessions from courses
  const calendarSessions = useMemo<StudentCalendarSession[]>(() => {
    const sessions: StudentCalendarSession[] = [];
    courses.forEach(course => {
      // Weekly template sessions
      course.schedule?.forEach((item, index) => {
        sessions.push({
          id: `weekly-${course.courseId}-${index}`,
          courseId: course.courseId,
          courseCode: course.courseCode,
          courseName: course.courseName,
          teacherName: course.teacherName,
          classroomName: item.classroomName,
          buildingName: item.buildingName,
          dayOfWeek: item.dayOfWeek,
          startTime: item.startTime,
          endTime: item.endTime,
          sessionType: item.sessionType,
        });
      });
      // Single sessions (non-past only)
      course.singleSessions?.filter(ss => ss.isActive && !ss.isPast).forEach(ss => {
        const dayOfWeek = ss.dayOfWeek ?? new Date(ss.startDateTime).getDay();
        sessions.push({
          id: `single-${ss.id}`,
          courseId: course.courseId,
          courseCode: course.courseCode,
          courseName: course.courseName,
          teacherName: course.teacherName,
          classroomName: ss.classroomName || '',
          buildingName: ss.buildingName || '',
          dayOfWeek,
          startTime: ss.startTime || ss.startDateTime?.split('T')[1]?.slice(0, 5) || '',
          endTime: ss.endTime || ss.endDateTime?.split('T')[1]?.slice(0, 5) || '',
          sessionType: ss.sessionType,
          isOneTime: true,
          date: ss.date || ss.startDateTime?.split('T')[0],
          notes: ss.notes,
        });
      });
    });
    return sessions;
  }, [courses]);

  const error = coursesError
    ? (handleApiError(coursesError, { showToast: false }) || 'Dersler yüklenemedi')
    : null;

  return {
    courses,
    calendarSessions,
    isLoading,
    error,
    refetch: () => { refetch(); },
  };
}
