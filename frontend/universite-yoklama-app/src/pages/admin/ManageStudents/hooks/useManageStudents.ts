import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { usersApi } from '@/services/api';
import type { StudentFilters, Student } from '../types';

interface UseManageStudentsOptions extends StudentFilters {
  page?: number;
  pageSize?: number;
}

export function useManageStudents(options: UseManageStudentsOptions = { search: '' }) {
  const { search, page = 1, pageSize = 20 } = options;

  const {
    data,
    isLoading,
    error: studentsError,
    refetch,
  } = useQuery({
    queryKey: ['admin-students', { search, page, pageSize }],
    queryFn: () => usersApi.getStudents({ page, pageSize, search: search || undefined }),
    staleTime: 30000,
    placeholderData: keepPreviousData,
  });

  const students: Student[] = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 0;

  return {
    students,
    totalCount,
    totalPages,
    isLoading,
    error: studentsError ? 'Öğrenciler yüklenirken bir hata oluştu' : null,
    refetch,
  };
}

