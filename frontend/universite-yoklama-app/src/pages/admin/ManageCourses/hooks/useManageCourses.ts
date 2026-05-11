import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { coursesApi, usersApi, classroomsApi } from '@/services/api';
import { useCurrentSemester } from '@/hooks/useSemesters';
import type { Course, Teacher, Classroom, CourseFiltersState } from '../types';

export function useManageCourses(semesterIdOverride?: number | null) {
  const [filters, setFilters] = useState<CourseFiltersState>({
    search: '',
    teacherId: null,
    courseType: null,
  });
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const { currentSemester } = useCurrentSemester();
  const effectiveSemesterId = semesterIdOverride ?? currentSemester?.id;

  const {
    data: coursesPage,
    isLoading: isLoadingCourses,
    error: coursesError,
    refetch,
  } = useQuery({
    queryKey: ['admin-courses', { search: filters.search, page, pageSize, semesterId: effectiveSemesterId }],
    queryFn: () => coursesApi.getAll({
      page,
      pageSize,
      search: filters.search || undefined,
      semesterId: effectiveSemesterId ?? undefined,
    }),
    staleTime: 30000,
    placeholderData: (prev) => prev,
  });

  const { data: teachersPage } = useQuery({
    queryKey: ['admin-teachers-dropdown'],
    queryFn: () => usersApi.getTeachers({ page: 1, pageSize: 1000 }),
    staleTime: 60000,
  });

  const { data: classrooms = [] } = useQuery({
    queryKey: ['classrooms'],
    queryFn: () => classroomsApi.getAll(),
    staleTime: 60000,
  });

  const allItems: Course[] = coursesPage?.items ?? [];
  const teachers: Teacher[] = teachersPage?.items ?? [];
  const totalCount = coursesPage?.totalCount ?? 0;
  const totalPages = coursesPage?.totalPages ?? 0;

  const courses: Course[] = useMemo(() => {
    return allItems.filter((course) => {
      if (filters.teacherId && course.teacherId !== filters.teacherId) return false;
      if (filters.courseType && course.courseType !== filters.courseType) return false;
      return true;
    });
  }, [allItems, filters.teacherId, filters.courseType]);

  const handleSetFilters = (newFilters: CourseFiltersState) => {
    if (newFilters.search !== filters.search) setPage(1);
    setFilters(newFilters);
  };

  return {
    courses,
    allCourses: allItems,
    teachers,
    classrooms: classrooms as Classroom[],
    filters,
    setFilters: handleSetFilters,
    page,
    setPage,
    pageSize,
    totalCount,
    totalPages,
    isLoading: isLoadingCourses,
    error: coursesError ? 'Dersler yüklenemedi' : null,
    refetch,
  };
}

