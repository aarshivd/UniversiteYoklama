import { useState, useEffect, useCallback, useMemo } from 'react';
import { coursesApi } from '@/services/api';
import type { Course } from '@/types/course.types';
import type { TeacherCourse, CourseFilters, CourseStatsSummary, FilterStatus } from '../types';

interface UseTeacherCoursesResult {
  courses: TeacherCourse[];
  filteredCourses: TeacherCourse[];
  summary: CourseStatsSummary;
  filters: CourseFilters;
  setFilters: React.Dispatch<React.SetStateAction<CourseFilters>>;
  setSearchQuery: (query: string) => void;
  setStatusFilter: (status: FilterStatus) => void;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const defaultFilters: CourseFilters = {
  search: '',
  status: 'all',
  courseType: 'all',
  sortBy: 'name',
  sortOrder: 'asc',
};

export function useTeacherCourses(teacherId: number | undefined): UseTeacherCoursesResult {
  const [rawCourses, setRawCourses] = useState<Course[]>([]);
  const [filters, setFilters] = useState<CourseFilters>(defaultFilters);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCourses = useCallback(async () => {
    if (!teacherId) return;

    try {
      setIsLoading(true);
      setError(null);

      const coursesData = await coursesApi.getByTeacher(teacherId);
      setRawCourses(coursesData);
    } catch (err) {
      console.error('Error fetching teacher courses:', err);
      setError('Dersler yüklenemedi');
    } finally {
      setIsLoading(false);
    }
  }, [teacherId]);

  // Transform raw courses to TeacherCourse with additional properties
  const courses = useMemo<TeacherCourse[]>(() => {
    return rawCourses.map(course => ({
      ...course,
      averageAttendance: 0, // Would need separate API call
      riskStudentsCount: 0, // Would need separate API call
      lastSessionDate: undefined,
      nextSessionDate: undefined,
    }));
  }, [rawCourses]);

  // Apply filters and sorting
  const filteredCourses = useMemo<TeacherCourse[]>(() => {
    let result = [...courses];

    // Search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      result = result.filter(course =>
        course.courseName.toLowerCase().includes(searchLower) ||
        course.courseCode.toLowerCase().includes(searchLower)
      );
    }

    // Status filter
    if (filters.status === 'active') {
      result = result.filter(course => course.isActive);
    } else if (filters.status === 'risk') {
      result = result.filter(course => (course.riskStudentsCount || 0) > 0);
    }

    // Course type filter
    if (filters.courseType !== 'all') {
      result = result.filter(course => course.courseType === filters.courseType);
    }

    // Sorting
    result.sort((a, b) => {
      let comparison = 0;

      switch (filters.sortBy) {
        case 'name':
          comparison = a.courseName.localeCompare(b.courseName);
          break;
        case 'code':
          comparison = a.courseCode.localeCompare(b.courseCode);
          break;
        case 'students':
          comparison = a.studentCount - b.studentCount;
          break;
        case 'attendance':
          comparison = (a.averageAttendance || 0) - (b.averageAttendance || 0);
          break;
        default:
          comparison = 0;
      }

      return filters.sortOrder === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [courses, filters]);

  // Calculate summary
  const summary = useMemo<CourseStatsSummary>(() => {
    const activeCourses = courses.filter(c => c.isActive);
    const totalStudents = courses.reduce((sum, c) => sum + c.studentCount, 0);
    const coursesWithRisk = courses.filter(c => (c.riskStudentsCount || 0) > 0).length;
    const totalAttendance = courses.reduce((sum, c) => sum + (c.averageAttendance || 0), 0);
    const averageAttendance = courses.length > 0 ? totalAttendance / courses.length : 0;

    return {
      totalCourses: courses.length,
      totalStudents,
      activeCourses: activeCourses.length,
      coursesWithRisk,
      averageAttendance,
    };
  }, [courses]);

  // Helper functions
  const setSearchQuery = useCallback((query: string) => {
    setFilters(prev => ({ ...prev, search: query }));
  }, []);

  const setStatusFilter = useCallback((status: FilterStatus) => {
    setFilters(prev => ({ ...prev, status }));
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  return {
    courses,
    filteredCourses,
    summary,
    filters,
    setFilters,
    setSearchQuery,
    setStatusFilter,
    isLoading,
    error,
    refetch: fetchCourses,
  };
}
