// ═══════════════════════════════════════════════════════════════════════════════
// USE MANAGE FACULTIES HOOK
// Data fetching and state management for faculty management
// ═══════════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { alfaAdminApi } from '@/services/api';
import type { FacultyFilters, FacultyStats } from '../types';
import type { FacultyDetail } from '@/types/faculty.types';

interface UseManageFacultiesOptions {
  filters: FacultyFilters;
}

export function useManageFaculties({ filters }: UseManageFacultiesOptions) {
  // Fetch faculties
  const {
    data: facultiesData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['alfaadmin', 'faculties'],
    queryFn: () => alfaAdminApi.getFaculties(),
    staleTime: 30000,
  });

  // Fetch promotable admins for dean assignment
  const { data: promotableAdmins } = useQuery({
    queryKey: ['alfaadmin', 'promotable-admins'],
    queryFn: () => alfaAdminApi.getPromotableAdmins(),
    staleTime: 60000,
  });

  // Filter faculties
  const filteredFaculties = useMemo(() => {
    if (!facultiesData) return [];

    return facultiesData.filter((faculty: FacultyDetail) => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch =
          faculty.name.toLowerCase().includes(searchLower) ||
          faculty.code?.toLowerCase().includes(searchLower);

        if (!matchesSearch) return false;
      }

      // Dean filter
      if (filters.hasDean !== undefined) {
        const hasDean = !!faculty.deanId;
        if (filters.hasDean !== hasDean) return false;
      }

      return true;
    });
  }, [facultiesData, filters]);

  // Calculate stats
  const stats: FacultyStats = useMemo(() => {
    if (!facultiesData) {
      return { total: 0, withDean: 0, withoutDean: 0 };
    }

    return {
      total: facultiesData.length,
      withDean: facultiesData.filter((f: FacultyDetail) => f.deanId).length,
      withoutDean: facultiesData.filter((f: FacultyDetail) => !f.deanId).length,
    };
  }, [facultiesData]);

  return {
    faculties: filteredFaculties,
    promotableAdmins: promotableAdmins || [],
    stats,
    isLoading,
    error,
    refetch,
  };
}

export default useManageFaculties;
