import { useQuery } from '@tanstack/react-query';
import { classroomsApi } from '@/services/api';
import type { ClassroomFilters, Classroom } from '../types';

interface UseManageClassroomsOptions extends ClassroomFilters {
  page?: number;
  pageSize?: number;
}

export function useManageClassrooms(options: UseManageClassroomsOptions = { search: '' }) {
  const { search, buildingName, isActive } = options;

  const {
    data: allClassrooms = [],
    isLoading,
    error: classroomsError,
    refetch,
  } = useQuery({
    queryKey: ['admin-classrooms', { search, buildingName, isActive }],
    queryFn: () => classroomsApi.getAll(),
    staleTime: 30000,
  });

  const buildingNames = [...new Set(allClassrooms.map((c: Classroom) => c.buildingName))];

  const classrooms: Classroom[] = allClassrooms.filter((classroom: Classroom) => {
    if (search) {
      const searchLower = search.toLowerCase();
      const matchesSearch =
        classroom.name.toLowerCase().includes(searchLower) ||
        classroom.buildingName.toLowerCase().includes(searchLower);
      if (!matchesSearch) return false;
    }

    if (buildingName && classroom.buildingName !== buildingName) {
      return false;
    }

    if (isActive !== undefined && classroom.isActive !== isActive) {
      return false;
    }

    return true;
  });

  return {
    classrooms,
    buildingNames,
    isLoading,
    error: classroomsError ? 'Derslikler yüklenirken bir hata oluştu' : null,
    refetch,
  };
}

