// ═══════════════════════════════════════════════════════════════════════════════
// USE MANAGE ADMINS HOOK
// Data fetching and state management for admin management
// ═══════════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { superAdminApi } from '@/services/api';
import type { AdminFilters, AdminStats } from '../types';
import type { UserListItem } from '@/types/user.types';

interface UseManageAdminsOptions {
  filters: AdminFilters;
}

export function useManageAdmins({ filters }: UseManageAdminsOptions) {
  // Fetch admins
  const {
    data: adminsData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['superadmin', 'admins'],
    queryFn: () => superAdminApi.getUsers({ userType: 'Admin' }),
    staleTime: 30000,
  });

  // Fetch departments for filter
  const { data: departments } = useQuery({
    queryKey: ['superadmin', 'departments'],
    queryFn: () => superAdminApi.getDepartments(),
    staleTime: 60000,
  });

  // Filter admins
  const filteredAdmins = useMemo(() => {
    if (!adminsData) return [];

    return adminsData.filter((admin: UserListItem) => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch =
          admin.firstName.toLowerCase().includes(searchLower) ||
          admin.lastName.toLowerCase().includes(searchLower) ||
          admin.email.toLowerCase().includes(searchLower) ||
          admin.departmentName?.toLowerCase().includes(searchLower);

        if (!matchesSearch) return false;
      }

      // Department filter
      if (filters.departmentId && admin.departmentId !== filters.departmentId) {
        return false;
      }

      // Status filter
      if (filters.isActive !== undefined && admin.isActive !== filters.isActive) {
        return false;
      }

      return true;
    });
  }, [adminsData, filters]);

  // Calculate stats
  const stats: AdminStats = useMemo(() => {
    if (!adminsData) {
      return { total: 0, active: 0, inactive: 0, withDepartment: 0 };
    }

    return {
      total: adminsData.length,
      active: adminsData.filter((a: UserListItem) => a.isActive).length,
      inactive: adminsData.filter((a: UserListItem) => !a.isActive).length,
      withDepartment: adminsData.filter((a: UserListItem) => a.departmentId).length,
    };
  }, [adminsData]);

  return {
    admins: filteredAdmins,
    departments: departments || [],
    stats,
    isLoading,
    error,
    refetch,
  };
}

export default useManageAdmins;
