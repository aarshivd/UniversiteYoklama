
import { useQuery } from '@tanstack/react-query';
import { alfaAdminApi } from '@/services/api/alfaAdminApi';
import type { FacultyDetail } from '@/types/faculty.types';


export function useFacultyDetail(
  facultyId: number | undefined,
  options?: {
    enabled?: boolean;
  }
) {
  const query = useQuery({
    queryKey: ['alfaadmin', 'faculty', facultyId],
    queryFn: () => alfaAdminApi.getFacultyById(facultyId!),
    enabled: !!facultyId && (options?.enabled ?? true),
    staleTime: 5 * 60 * 1000,
  });

  return {

    facultyDetail: query.data as FacultyDetail | undefined,

    isLoading: query.isLoading,

    isError: query.isError,

    error: query.error,

    refetch: query.refetch,
  };
}


export function useFacultiesDetail() {
  const query = useQuery({
    queryKey: ['alfaadmin', 'faculties'],
    queryFn: () => alfaAdminApi.getFaculties(),
    staleTime: 5 * 60 * 1000,
  });

  return {

    faculties: query.data as FacultyDetail[] | undefined,

    isLoading: query.isLoading,

    isError: query.isError,

    error: query.error,

    refetch: query.refetch,
  };
}

export type UseFacultyDetailReturn = ReturnType<typeof useFacultyDetail>;
export type UseFacultiesDetailReturn = ReturnType<typeof useFacultiesDetail>;

