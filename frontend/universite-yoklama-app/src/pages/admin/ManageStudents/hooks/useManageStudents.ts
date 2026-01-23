import { useQuery } from '@tanstack/react-query';
import { usersApi, facultiesApi } from '@/services/api';
import type { StudentFilters, Student } from '../types';

interface UseManageStudentsOptions extends StudentFilters {
  page?: number;
  pageSize?: number;
}

export function useManageStudents(options: UseManageStudentsOptions = { search: '' }) {
  const { search, departmentId, facultyId, isActive } = options;

  // Fetch students
  const {
    data: allStudents = [],
    isLoading: loadingStudents,
    error: studentsError,
    refetch,
  } = useQuery({
    queryKey: ['admin-students', { search, departmentId, facultyId, isActive }],
    queryFn: () => usersApi.getStudents(),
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

    // Department filter
    if (departmentId && student.departmentId !== departmentId) {
      return false;
    }

    // Faculty filter
    if (facultyId && student.facultyId !== facultyId) {
      return false;
    }

    // Status filter
    if (isActive !== undefined && student.isActive !== isActive) {
      return false;
    }

    return true;
  });

  return {
    students,
    faculties,
    departments,
    isLoading: loadingStudents || loadingFaculties,
    loadingDepartments,
    error: studentsError ? 'Öğrenciler yüklenirken bir hata oluştu' : null,
    refetch,
  };
}
