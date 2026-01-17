// ═══════════════════════════════════════════════════════════════════════════════
// USE MANAGE SUPERADMINS HOOK
// ═══════════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { alfaAdminApi } from '@/services/api';
import type { SuperAdminFilters, SuperAdminStats } from '../types';
import type { SuperAdminListItem } from '@/types/admin.types';

interface UseManageSuperAdminsOptions {
  filters: SuperAdminFilters;
}

export function useManageSuperAdmins({ filters }: UseManageSuperAdminsOptions) {
  const { data: superAdminsData, isLoading, error, refetch } = useQuery({
    queryKey: ['alfaadmin', 'superadmins'],
    queryFn: () => alfaAdminApi.getSuperAdmins(),
    staleTime: 30000,
  });

  const { data: promotableAdmins } = useQuery({
    queryKey: ['alfaadmin', 'promotable-admins'],
    queryFn: () => alfaAdminApi.getPromotableAdmins(),
    staleTime: 60000,
  });

  const { data: faculties } = useQuery({
    queryKey: ['alfaadmin', 'faculties'],
    queryFn: () => alfaAdminApi.getFaculties(),
    staleTime: 60000,
  });

  const filteredSuperAdmins = useMemo(() => {
    if (!superAdminsData) return [];
    return superAdminsData.filter((sa: SuperAdminListItem) => {
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch = sa.firstName.toLowerCase().includes(searchLower) ||
          sa.lastName.toLowerCase().includes(searchLower) ||
          sa.email.toLowerCase().includes(searchLower) ||
          sa.facultyName?.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }
      if (filters.hasFaculty !== undefined) {
        const hasFaculty = !!sa.facultyId;
        if (filters.hasFaculty !== hasFaculty) return false;
      }
      return true;
    });
  }, [superAdminsData, filters]);

  const stats: SuperAdminStats = useMemo(() => {
    if (!superAdminsData) return { total: 0, active: 0, withFaculty: 0 };
    return {
      total: superAdminsData.length,
      active: superAdminsData.filter((sa: SuperAdminListItem) => sa.isActive).length,
      withFaculty: superAdminsData.filter((sa: SuperAdminListItem) => sa.facultyId).length,
    };
  }, [superAdminsData]);

  const facultiesWithoutDean = useMemo(() => {
    if (!faculties) return [];
    return faculties.filter((f) => !f.deanId);
  }, [faculties]);

  return {
    superAdmins: filteredSuperAdmins,
    promotableAdmins: promotableAdmins || [],
    faculties: faculties || [],
    facultiesWithoutDean,
    stats,
    isLoading,
    error,
    refetch,
  };
}

export default useManageSuperAdmins;
