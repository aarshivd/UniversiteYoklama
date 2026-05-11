import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@store/authStore';
import { teacherCoursesApi } from '@services/api/teacherCoursesApi';

export function useTeacherCourses() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['teacher-courses', user?.id],
    queryFn: () => teacherCoursesApi.getByTeacher(user!.id),
    enabled: !!user?.id && user.userType === 'Teacher',
    staleTime: 60_000,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['teacher-courses', user?.id] });

  return {
    courses: query.data ?? [],
    loading: query.isLoading,
    refreshing: query.isFetching && !query.isLoading,
    error: query.error,
    refresh,
  };
}

export function useTeacherCourseDetail(courseId: number | null) {
  const query = useQuery({
    queryKey: ['teacher-course-detail', courseId],
    queryFn: () => teacherCoursesApi.getCourseDetail(courseId!),
    enabled: !!courseId,
    staleTime: 60_000,
  });

  return {
    course: query.data ?? null,
    loading: query.isLoading,
    error: query.error,
  };
}

export function useCourseStudents(courseId: number | null) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['course-students', courseId],
    queryFn: () => teacherCoursesApi.getCourseStudents(courseId!),
    enabled: !!courseId,
    staleTime: 60_000,
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['course-students', courseId] });

  return {
    students: query.data ?? [],
    loading: query.isLoading,
    refreshing: query.isFetching && !query.isLoading,
    error: query.error,
    refresh,
  };
}
