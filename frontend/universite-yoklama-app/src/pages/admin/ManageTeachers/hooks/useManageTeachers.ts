import { useQuery } from '@tanstack/react-query';
import { usersApi } from '@/services/api';
import type { TeacherFilters, Teacher } from '../types';

interface UseManageTeachersOptions extends TeacherFilters {
  page?: number;
  pageSize?: number;
}

export function useManageTeachers(options: UseManageTeachersOptions = { search: '' }) {
  const { search, isActive } = options;

  // Fetch teachers
  const {
    data: allTeachers = [],
    isLoading,
    error: teachersError,
    refetch,
  } = useQuery({
    queryKey: ['admin-teachers', { search, isActive }],
    queryFn: () => usersApi.getTeachers(),
    staleTime: 30000,
  });

  // Client-side filtering
  const teachers: Teacher[] = allTeachers.filter((teacher) => {
    // Search filter
    if (search) {
      const searchLower = search.toLowerCase();
      const matchesSearch =
        teacher.firstName?.toLowerCase().includes(searchLower) ||
        teacher.lastName?.toLowerCase().includes(searchLower) ||
        teacher.email?.toLowerCase().includes(searchLower);
      if (!matchesSearch) return false;
    }

    // Status filter
    if (isActive !== undefined && teacher.isActive !== isActive) {
      return false;
    }

    return true;
  });

  return {
    teachers,
    isLoading,
    error: teachersError ? 'Öğretmenler yüklenirken bir hata oluştu' : null,
    refetch,
  };
}
