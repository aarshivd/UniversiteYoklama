import { useQuery } from '@tanstack/react-query';
import { coursesApi, classroomsApi, usersApi } from '@/services/api';
import type { Course, SessionTemplate } from '@/types/course.types';
import type { ScheduleFilters, CalendarSession } from '../types';

export function useManageSchedule(filters: ScheduleFilters = {}) {
  const { courseId, teacherId, classroomId, sessionType } = filters;

  // Fetch courses for filter and form
  const { data: courses = [], isLoading: loadingCourses, error: coursesError, refetch: refetchCourses } = useQuery({
    queryKey: ['all-courses-schedule'],
    queryFn: () => coursesApi.getAll(),
    staleTime: 60000,
  });

  // Fetch classrooms for filter and form
  const { data: classrooms = [], isLoading: loadingClassrooms, error: classroomsError } = useQuery({
    queryKey: ['all-classrooms-schedule'],
    queryFn: () => classroomsApi.getAll(),
    staleTime: 60000,
  });

  // Fetch teachers for filter
  const { data: teachers = [], isLoading: loadingTeachers, error: teachersError } = useQuery({
    queryKey: ['all-teachers-schedule'],
    queryFn: () => usersApi.getTeachers(),
    staleTime: 60000,
  });

  // Build calendar sessions from courses' session templates
  const calendarSessions: CalendarSession[] = courses.flatMap((course: Course) => {
    const templates: SessionTemplate[] = course.sessionTemplates || [];
    return templates.map((t: SessionTemplate) => ({
      id: `template_${t.id || Math.random()}`,
      templateId: t.id,
      courseId: course.id,
      courseCode: course.courseCode,
      courseName: course.courseName,
      teacherId: course.teacherId,
      teacherName: course.teacherName,
      classroomId: t.classroomId,
      classroomName: t.classroomName || classrooms.find((c) => c.id === t.classroomId)?.name || '',
      buildingName: t.buildingName || classrooms.find((c) => c.id === t.classroomId)?.buildingName || '',
      dayOfWeek: t.dayOfWeek,
      startTime: t.startTime,
      endTime: t.endTime,
      sessionType: t.sessionType,
    }));
  });

  // Apply filters
  const filteredSessions = calendarSessions.filter((session) => {
    if (courseId && session.courseId !== courseId) return false;
    if (teacherId && session.teacherId !== teacherId) return false;
    if (classroomId && session.classroomId !== classroomId) return false;
    if (sessionType && session.sessionType !== sessionType) return false;
    return true;
  });

  // Combine errors
  const error = coursesError?.message || classroomsError?.message || teachersError?.message || null;

  // Combined refetch function
  const refetch = async () => {
    await refetchCourses();
  };

  return {
    sessions: filteredSessions,
    courses,
    classrooms,
    teachers,
    isLoading: loadingCourses || loadingClassrooms || loadingTeachers,
    error,
    refetch,
  };
}
