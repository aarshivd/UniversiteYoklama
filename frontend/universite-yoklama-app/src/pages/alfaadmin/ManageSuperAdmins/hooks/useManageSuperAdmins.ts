// ═══════════════════════════════════════════════════════════════════════════════
// USE MANAGE USERS HOOK (AlfaAdmin)
// Unified data fetching: superadmins + admins + teachers + faculties
// ═══════════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { alfaAdminApi } from '@/services/api';
import type { SuperAdminListItem, FacultyAdmin, FacultyTeacher } from '@/types/admin.types';
import type { AlfaUnifiedUser, AlfaUserFilters, AlfaUserStats } from '../types';

interface UseManageSuperAdminsOptions {
  filters: AlfaUserFilters;
}

export function useManageSuperAdmins({ filters }: UseManageSuperAdminsOptions) {
  // Fetch SuperAdmins
  const {
    data: superAdminsData,
    isLoading: superAdminsLoading,
    error: superAdminsError,
  } = useQuery({
    queryKey: ['alfaadmin', 'superadmins'],
    queryFn: () => alfaAdminApi.getSuperAdmins(),
    staleTime: 30000,
  });

  // Fetch Admins
  const {
    data: adminsData,
    isLoading: adminsLoading,
    error: adminsError,
  } = useQuery({
    queryKey: ['alfaadmin', 'admins'],
    queryFn: () => alfaAdminApi.getAdmins(),
    staleTime: 30000,
  });

  // Fetch Teachers
  const {
    data: teachersData,
    isLoading: teachersLoading,
    error: teachersError,
  } = useQuery({
    queryKey: ['alfaadmin', 'teachers'],
    queryFn: () => alfaAdminApi.getTeachers(),
    staleTime: 30000,
  });

  // Fetch Promotable Admins (admins that can become SuperAdmin/Dean)
  const { data: promotableAdminsData } = useQuery({
    queryKey: ['alfaadmin', 'promotable-admins'],
    queryFn: () => alfaAdminApi.getPromotableAdmins(),
    staleTime: 60000,
  });

  // Fetch Faculties
  const { data: facultiesData } = useQuery({
    queryKey: ['alfaadmin', 'faculties'],
    queryFn: () => alfaAdminApi.getFaculties(),
    staleTime: 60000,
  });

  // Set of promotable admin IDs for quick lookup
  const promotableAdminIds = useMemo(() => {
    if (!promotableAdminsData) return new Set<number>();
    return new Set(promotableAdminsData.map((a) => a.id));
  }, [promotableAdminsData]);

  // Normalize all into AlfaUnifiedUser[]
  const allUsers = useMemo<AlfaUnifiedUser[]>(() => {
    const superAdmins: AlfaUnifiedUser[] = (superAdminsData || []).map((sa: SuperAdminListItem) => ({
      id: sa.id,
      firstName: sa.firstName,
      lastName: sa.lastName,
      email: sa.email,
      role: 'SuperAdmin' as const,
      facultyId: sa.facultyId,
      facultyName: sa.facultyName,
      isActive: sa.isActive,
      promotedDate: sa.promotedDate,
      promotedByName: sa.promotedByName,
    }));

    const admins: AlfaUnifiedUser[] = (adminsData || []).map((a: FacultyAdmin) => ({
      id: a.id,
      firstName: a.firstName,
      lastName: a.lastName,
      email: a.email,
      role: 'Admin' as const,
      departmentId: a.departmentId,
      departmentName: a.departmentName,
      isActive: a.isActive,
      promotedDate: a.promotedDate,
      promotedByName: a.promotedByName,
      canPromoteToSuperAdmin: promotableAdminIds.has(a.id),
    }));

    const teachers: AlfaUnifiedUser[] = (teachersData || []).map((t: FacultyTeacher) => ({
      id: t.id,
      firstName: t.firstName,
      lastName: t.lastName,
      email: t.email,
      role: 'Teacher' as const,
      departmentId: t.departmentId,
      departmentName: t.departmentName,
      isActive: t.isActive,
      courseCount: t.courseCount,
      canPromoteToAdmin: t.canPromoteToAdmin,
      canPromoteToSuperAdmin: promotableAdminIds.has(t.id),
    }));

    return [...superAdmins, ...admins, ...teachers];
  }, [superAdminsData, adminsData, teachersData, promotableAdminIds]);

  // Apply filters
  const filteredUsers = useMemo(() => {
    return allUsers.filter((user) => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch =
          user.firstName.toLowerCase().includes(searchLower) ||
          user.lastName.toLowerCase().includes(searchLower) ||
          user.email.toLowerCase().includes(searchLower) ||
          user.facultyName?.toLowerCase().includes(searchLower) ||
          user.departmentName?.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Role filter
      if (filters.role && user.role !== filters.role) return false;

      // Faculty filter (SuperAdmins have facultyId, others match via department's faculty)
      if (filters.facultyId) {
        if (user.role === 'SuperAdmin') {
          if (user.facultyId !== filters.facultyId) return false;
        }
        // For admins/teachers, skip faculty filter since they don't have direct facultyId
        // in the current data model (they have departmentId)
      }

      // Status filter
      if (filters.isActive !== undefined && user.isActive !== filters.isActive) return false;

      return true;
    });
  }, [allUsers, filters]);

  // Faculties without dean
  const facultiesWithoutDean = useMemo(() => {
    if (!facultiesData) return [];
    return facultiesData.filter((f) => !f.deanId);
  }, [facultiesData]);

  // Compute stats
  const stats: AlfaUserStats = useMemo(() => {
    const superAdmins = allUsers.filter((u) => u.role === 'SuperAdmin');
    const admins = allUsers.filter((u) => u.role === 'Admin');
    const teachers = allUsers.filter((u) => u.role === 'Teacher');

    return {
      totalSuperAdmins: superAdmins.length,
      totalAdmins: admins.length,
      totalTeachers: teachers.length,
      activeSuperAdmins: superAdmins.filter((sa) => sa.isActive).length,
      promotableAdmins: admins.filter((a) => a.canPromoteToSuperAdmin).length,
      facultiesWithoutDean: facultiesWithoutDean.length,
    };
  }, [allUsers, facultiesWithoutDean]);

  return {
    users: filteredUsers,
    allUsers,
    faculties: facultiesData || [],
    facultiesWithoutDean,
    promotableAdmins: promotableAdminsData || [],
    stats,
    isLoading: superAdminsLoading || adminsLoading || teachersLoading,
    error: superAdminsError || adminsError || teachersError,
  };
}

export default useManageSuperAdmins;
