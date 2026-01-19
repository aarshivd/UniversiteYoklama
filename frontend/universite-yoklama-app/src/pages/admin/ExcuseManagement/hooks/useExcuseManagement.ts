import { useQuery } from '@tanstack/react-query';
import { excusesApi, coursesApi } from '@/services/api';
import type { ExcuseFilters, Excuse } from '../types';

export function useExcuseManagement(filters: ExcuseFilters = { search: '' }) {
  const { search, status, courseId, startDate, endDate } = filters;

  // Fetch excuses
  const {
    data: allExcuses = [],
    isLoading: loadingExcuses,
    error: excusesError,
    refetch,
  } = useQuery({
    queryKey: ['admin-excuses', { status, courseId, startDate, endDate }],
    queryFn: () => excusesApi.getAll({ status, courseId, startDate, endDate }),
    staleTime: 30000,
  });

  // Fetch courses for filter
  const { data: courses = [], isLoading: loadingCourses } = useQuery({
    queryKey: ['all-courses-excuse'],
    queryFn: () => coursesApi.getAll(),
    staleTime: 60000,
  });

  // Fetch summary from backend
  const {
    data: summary = { totalCount: 0, pendingCount: 0, approvedCount: 0, rejectedCount: 0 },
    isLoading: loadingSummary,
  } = useQuery({
    queryKey: ['excuse-summary'],
    queryFn: () => excusesApi.getSummary(),
    staleTime: 30000,
  });

  // Client-side filtering for search
  const excuses: Excuse[] = search
    ? allExcuses.filter((e: Excuse) => {
        const searchLower = search.toLowerCase();
        return (
          e.studentName?.toLowerCase().includes(searchLower) ||
          e.studentNumber?.toLowerCase().includes(searchLower) ||
          e.courseName?.toLowerCase().includes(searchLower) ||
          e.courseCode?.toLowerCase().includes(searchLower)
        );
      })
    : allExcuses;

  return {
    excuses,
    courses,
    summary,
    isLoading: loadingExcuses || loadingCourses || loadingSummary,
    error: excusesError ? 'Mazeretler yüklenirken bir hata oluştu' : null,
    refetch,
  };
}
