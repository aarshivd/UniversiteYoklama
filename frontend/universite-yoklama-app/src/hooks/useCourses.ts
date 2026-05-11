import { useEffect, useCallback } from 'react';
import { useApi } from './useApi';
import { useAuth } from '@/contexts/AuthContext';
import { coursesApi } from '@/services/api';
import type { Course } from '@/types';



export interface UseCoursesReturn {

  courses: Course[];

  loading: boolean;

  error: Error | null;

  refetch: (...args: unknown[]) => Promise<Course[] | null>;
}



export const useCourses = (): UseCoursesReturn => {
  const { user } = useAuth();

  const getCoursesByRole = useCallback(() => {
    if (!user) return Promise.resolve([]);

    switch (user.userType) {
      case 'Admin':
        return coursesApi.getAll({ pageSize: 1000 }).then(r => r.items);
      case 'Teacher':
        return coursesApi.getByTeacher(user.id);
      case 'Student':
        return coursesApi.getByStudent(user.id);
      default:
        return Promise.resolve([]);
    }
  }, [user]);

  const {
    data: courses,
    loading,
    error,
    execute: fetchCourses,
  } = useApi<Course[]>(getCoursesByRole);

  useEffect(() => {
    if (user && ['Admin', 'Teacher', 'Student'].includes(user.userType)) {
      fetchCourses();
    }
  }, [user, fetchCourses]);

  return {
    courses: courses || [],
    loading,
    error,
    refetch: fetchCourses,
  };
};

