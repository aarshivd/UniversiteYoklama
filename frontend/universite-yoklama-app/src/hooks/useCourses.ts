import { useEffect, useCallback } from 'react';
import { useApi } from './useApi';
import { useAuth } from '@/contexts/AuthContext';
import { coursesApi } from '@/services/api';
import type { Course } from '@/types';

// ============================================================================
// TYPES
// ============================================================================

/**
 * Return type for useCourses hook
 */
export interface UseCoursesReturn {
  /** List of courses based on user role */
  courses: Course[];
  /** Loading state */
  loading: boolean;
  /** Error object if any */
  error: Error | null;
  /** Function to refetch courses */
  refetch: (...args: unknown[]) => Promise<Course[] | null>;
}

// ============================================================================
// USE COURSES HOOK
// ============================================================================

/**
 * Custom hook to fetch courses based on user role
 * - Admin: All courses
 * - Teacher: Only their assigned courses
 * - Student: Only enrolled courses
 *
 * @returns Courses data and loading state
 * @example
 * ```tsx
 * const { courses, loading, error, refetch } = useCourses();
 *
 * if (loading) return <Spinner />;
 * if (error) return <Error message={error} />;
 *
 * return (
 *   <CourseList courses={courses} onRefresh={refetch} />
 * );
 * ```
 */
export const useCourses = (): UseCoursesReturn => {
  const { user } = useAuth();

  // API çağrısını kullanıcı türüne göre belirle
  const getCoursesByRole = useCallback(() => {
    if (!user) return Promise.resolve([]);

    switch (user.userType) {
      case 'Admin':
        // Admin tüm dersleri görebilir
        return coursesApi.getAll({ pageSize: 1000 }).then(r => r.items);
      case 'Teacher':
        // Öğretmen sadece kendi derslerini görebilir
        return coursesApi.getByTeacher(user.id);
      case 'Student':
        // Öğrenci sadece kayıtlı olduğu dersleri görebilir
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
