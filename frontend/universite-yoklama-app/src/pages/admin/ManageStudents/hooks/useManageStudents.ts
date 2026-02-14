import { useQuery } from '@tanstack/react-query';
import { usersApi } from '@/services/api';
import type { StudentFilters, Student } from '../types';

interface UseManageStudentsOptions extends StudentFilters {
  page?: number;
  pageSize?: number;
}

export function useManageStudents(options: UseManageStudentsOptions = { search: '' }) {
  const { search, isActive } = options;

  // Fetch students
  const {
    data: allStudents = [],
    isLoading,
    error: studentsError,
    refetch,
  } = useQuery({
    queryKey: ['admin-students', { search, isActive }],
    queryFn: () => usersApi.getStudents(),
    staleTime: 30000,
  });

  // Client-side filtering
  const students: Student[] = allStudents.filter((student) => {
    // Search filter
    if (search) {
      const searchLower = search.toLowerCase();
      const matchesSearch =
        student.firstName?.toLowerCase().includes(searchLower) ||
        student.lastName?.toLowerCase().includes(searchLower) ||
        student.studentNumber.toLowerCase().includes(searchLower) ||
        student.email.toLowerCase().includes(searchLower);
      if (!matchesSearch) return false;
    }

    // Status filter
    if (isActive !== undefined && student.isActive !== isActive) {
      return false;
    }

    return true;
  });

  return {
    students,
    isLoading,
    error: studentsError ? 'Öğrenciler yüklenirken bir hata oluştu' : null,
    refetch,
  };
}
