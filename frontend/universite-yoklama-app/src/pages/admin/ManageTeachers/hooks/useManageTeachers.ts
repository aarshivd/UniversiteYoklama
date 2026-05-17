import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { usersApi } from '@/services/api';
import type { TeacherFilters, Teacher } from '../types';

interface UseManageTeachersOptions extends TeacherFilters {
  page?: number;
  pageSize?: number;
}

export function useManageTeachers(options: UseManageTeachersOptions = { search: '' }) {
  const { search, page = 1, pageSize = 20 } = options;

  const {
    data,
    isLoading,
    error: teachersError,
    refetch,
  } = useQuery({
    queryKey: ['admin-teachers', { search, page, pageSize }],
    queryFn: () => usersApi.getTeachers({ page, pageSize, search: search || undefined }),
    staleTime: 30000,
    placeholderData: keepPreviousData,
  });

  const teachers: Teacher[] = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? 0;

  return {
    teachers,
    totalCount,
    totalPages,
    isLoading,
    error: teachersError ? 'Öğretmenler yüklenirken bir hata oluştu' : null,
    refetch,
  };
}

