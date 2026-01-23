// ═══════════════════════════════════════════════════════════════════════════════
// MANAGE DEPARTMENTS HOOK
// ═══════════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { superAdminApi } from '@/services/api';
import type { DepartmentFilters } from '../types';
import type { DepartmentDetail } from '@/types/faculty.types';

interface UseManageDepartmentsOptions {
  filters: DepartmentFilters;
}

// Return type interface using DepartmentDetail type
interface UseManageDepartmentsReturn {
  departments: DepartmentDetail[];
  allDepartments: DepartmentDetail[];
  stats: {
    total: number;
    active: number;
    inactive: number;
    withAdvisor: number;
    withoutAdvisor: number;
  };
  isLoading: boolean;
  error: string | undefined;
  refetch: () => void;
}

export function useManageDepartments({ filters }: UseManageDepartmentsOptions): UseManageDepartmentsReturn {
  // Fetch departments
  const {
    data: departments,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['superadmin', 'departments'],
    queryFn: () => superAdminApi.getDepartments(),
    staleTime: 30000,
  });

  // Client-side filtering
  const filteredDepartments = useMemo(() => {
    if (!departments) return [];

    return departments.filter((dept) => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch =
          dept.name.toLowerCase().includes(searchLower) ||
          dept.code?.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Active status filter
      if (filters.isActive !== undefined) {
        if (dept.isActive !== filters.isActive) return false;
      }

      return true;
    });
  }, [departments, filters]);

  // Stats
  const stats = useMemo(() => {
    if (!departments) {
      return {
        total: 0,
        active: 0,
        inactive: 0,
        withAdvisor: 0,
        withoutAdvisor: 0,
      };
    }

    return {
      total: departments.length,
      active: departments.filter((d) => d.isActive).length,
      inactive: departments.filter((d) => !d.isActive).length,
      withAdvisor: 0, // Would need additional field from API
      withoutAdvisor: 0, // Would need additional field from API
    };
  }, [departments]);

  return {
    departments: filteredDepartments,
    allDepartments: departments || [],
    stats,
    isLoading,
    error: error?.message,
    refetch,
  };
}
