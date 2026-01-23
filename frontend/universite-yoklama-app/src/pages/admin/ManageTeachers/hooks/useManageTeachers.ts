import { useQuery } from '@tanstack/react-query';
import { usersApi, facultiesApi } from '@/services/api';
import type { TeacherFilters, Teacher } from '../types';

interface UseManageTeachersOptions extends TeacherFilters {
  page?: number;
  pageSize?: number;
}

export function useManageTeachers(options: UseManageTeachersOptions = { search: '' }) {
  const { search, departmentId, facultyId, isActive } = options;

  // Fetch teachers
  const {
    data: allTeachers = [],
    isLoading: loadingTeachers,
    error: teachersError,
    refetch,
  } = useQuery({
    queryKey: ['admin-teachers', { search, departmentId, facultyId, isActive }],
    queryFn: () => usersApi.getTeachers(),
    staleTime: 30000,
  });

  // Fetch faculties for filter
  const { data: faculties = [], isLoading: loadingFaculties } = useQuery({
    queryKey: ['faculties'],
    queryFn: () => facultiesApi.getAll(),
    staleTime: 60000,
  });

  // Fetch departments for filter
  const { data: departments = [], isLoading: loadingDepartments } = useQuery({
    queryKey: ['departments', facultyId],
    queryFn: () => facultyId ? facultiesApi.getDepartments(facultyId) : Promise.resolve([]),
    enabled: !!facultyId,
    staleTime: 60000,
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

    // Department filter
    if (departmentId && teacher.departmentId !== departmentId) {
      return false;
    }

    // Faculty filter
    if (facultyId && teacher.facultyId !== facultyId) {
      return false;
    }

    // Status filter
    if (isActive !== undefined && teacher.isActive !== isActive) {
      return false;
    }

    return true;
  });

  return {
    teachers,
    faculties,
    departments,
    isLoading: loadingTeachers || loadingFaculties,
    loadingDepartments,
    error: teachersError ? 'Öğretmenler yüklenirken bir hata oluştu' : null,
    refetch,
  };
}
