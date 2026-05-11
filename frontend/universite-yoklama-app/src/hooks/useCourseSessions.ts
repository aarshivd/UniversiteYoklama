
import { useQuery } from '@tanstack/react-query';
import { scheduleApi } from '@/services/api/scheduleApi';
import { coursesApi } from '@/services/api/coursesApi';
import type { CourseSessionsResponse, ExpandedSession } from '@/types/schedule.types';


export function useCourseSessions(
  courseId: number | undefined,
  options?: {
    enabled?: boolean;
  }
) {
  const sessionsQuery = useQuery({
    queryKey: ['schedule', 'course-sessions', courseId],
    queryFn: () => scheduleApi.getCourseSessions(courseId!),
    enabled: !!courseId && (options?.enabled ?? true),
    staleTime: 2 * 60 * 1000,
  });

  const courseQuery = useQuery({
    queryKey: ['course', courseId],
    queryFn: () => coursesApi.getById(courseId!),
    enabled: !!courseId && (options?.enabled ?? true),
    staleTime: 5 * 60 * 1000,
  });

  const isLoading = sessionsQuery.isLoading || courseQuery.isLoading;
  const isError = sessionsQuery.isError || courseQuery.isError;

  const courseData: CourseSessionsResponse | null =
    !isLoading && sessionsQuery.data && courseQuery.data
      ? {
          courseId: courseQuery.data.id,
          courseName: courseQuery.data.courseName,
          sessions: sessionsQuery.data,
        }
      : null;

  const refetch = () => {
    sessionsQuery.refetch();
    courseQuery.refetch();
  };

  return {

    courseData,

    sessions: sessionsQuery.data as ExpandedSession[] | undefined,

    isLoading,

    isError,

    refetch,

    queries: {
      sessions: sessionsQuery,
      course: courseQuery,
    },
  };
}

export type UseCourseSessionsReturn = ReturnType<typeof useCourseSessions>;

