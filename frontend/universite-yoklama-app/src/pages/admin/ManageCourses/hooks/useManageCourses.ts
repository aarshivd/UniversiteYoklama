import { useState, useEffect, useCallback, useMemo } from 'react';
import { coursesApi, usersApi, classroomsApi } from '@/services/api';
import type { Course, Teacher, Classroom, CourseFiltersState } from '../types';

export function useManageCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<CourseFiltersState>({
    search: '',
    teacherId: null,
    courseType: null,
    isActive: null,
  });

  // Fetch all data
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [coursesData, teachersData, classroomsData] = await Promise.all([
        coursesApi.getAll(),
        usersApi.getTeachers(),
        classroomsApi.getAll(),
      ]);

      setCourses(coursesData);
      setTeachers(teachersData);
      setClassrooms(classroomsData);
    } catch (err: any) {
      console.error('ManageCourses fetch error:', err);
      setError(err.response?.data?.message || 'Veriler yüklenemedi');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Filtered courses
  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch =
          course.courseName.toLowerCase().includes(searchLower) ||
          course.courseCode.toLowerCase().includes(searchLower) ||
          course.teacherName.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Teacher filter
      if (filters.teacherId && course.teacherId !== filters.teacherId) {
        return false;
      }

      // Course type filter
      if (filters.courseType && course.courseType !== filters.courseType) {
        return false;
      }

      // Active filter
      if (filters.isActive !== null && course.isActive !== filters.isActive) {
        return false;
      }

      return true;
    });
  }, [courses, filters]);

  // Statistics
  const stats = useMemo(
    () => ({
      total: courses.length,
      active: courses.filter((c) => c.isActive).length,
      theoretical: courses.filter((c) => c.courseType === 'Theoretical').length,
      practical: courses.filter((c) => c.courseType === 'Practical').length,
      both: courses.filter((c) => c.courseType === 'Both').length,
    }),
    [courses]
  );

  return {
    courses: filteredCourses,
    allCourses: courses,
    teachers,
    classrooms,
    filters,
    setFilters,
    stats,
    isLoading,
    error,
    refetch: fetchData,
  };
}
