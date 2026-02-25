// ═══════════════════════════════════════════════════════════════════════════════
// USE USER MANAGEMENT HOOK
// Unified data fetching: admins + promotable teachers + departments
// ═══════════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { superAdminApi } from '@/services/api';
import type { UserListItem } from '@/types/user.types';
import type { FacultyTeacher } from '@/types/admin.types';
import type { UnifiedUser, UserManagementFilters, CombinedStats, DepartmentOption } from '../types';

interface UseUserManagementOptions {
  filters: UserManagementFilters;
}

export function useUserManagement({ filters }: UseUserManagementOptions) {
  // Fetch admins
  const {
    data: adminsData,
    isLoading: adminsLoading,
    error: adminsError,
  } = useQuery({
    queryKey: ['superadmin', 'admins'],
    queryFn: () => superAdminApi.getUsers({ userType: 'Admin' }),
    staleTime: 30000,
  });

  // Fetch promotable teachers
  const {
    data: teachersData,
    isLoading: teachersLoading,
    error: teachersError,
  } = useQuery({
    queryKey: ['superadmin', 'promotable-teachers'],
    queryFn: () => superAdminApi.getPromotableTeachers(),
    staleTime: 30000,
  });

  // Fetch departments
  const {
    data: departmentsData,
    isLoading: departmentsLoading,
  } = useQuery({
    queryKey: ['superadmin', 'departments'],
    queryFn: () => superAdminApi.getDepartments(),
    staleTime: 60000,
  });

  // Normalize admins + teachers into UnifiedUser[]
  const allUsers = useMemo<UnifiedUser[]>(() => {
    const admins: UnifiedUser[] = (adminsData || []).map((a: UserListItem) => ({
      id: a.id,
      firstName: a.firstName,
      lastName: a.lastName,
      email: a.email,
      role: 'Admin' as const,
      departmentId: a.departmentId,
      departmentName: a.departmentName,
      facultyName: a.facultyName,
      isActive: a.isActive,
      isEmailVerified: a.isEmailVerified,
      createdDate: a.createdDate,
    }));

    const teachers: UnifiedUser[] = (teachersData || [])
      .filter((t: FacultyTeacher) => t.canPromoteToAdmin)
      .map((t: FacultyTeacher) => ({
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
      }));

    return [...admins, ...teachers];
  }, [adminsData, teachersData]);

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
          user.departmentName?.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Department filter
      if (filters.departmentId && user.departmentId !== filters.departmentId) {
        return false;
      }

      // Role filter
      if (filters.role && user.role !== filters.role) {
        return false;
      }

      // Status filter
      if (filters.isActive !== undefined && user.isActive !== filters.isActive) {
        return false;
      }

      return true;
    });
  }, [allUsers, filters]);

  // Compute stats
  const stats: CombinedStats = useMemo(() => {
    const admins = allUsers.filter((u) => u.role === 'Admin');
    const teachers = allUsers.filter((u) => u.role === 'Teacher');
    const deptWithoutAdvisor = departmentsData
      ? departmentsData.filter((d) => !d.adminId).length
      : 0;

    return {
      totalAdmins: admins.length,
      activeAdmins: admins.filter((a) => a.isActive).length,
      totalTeachers: teachers.length,
      promotableTeachers: teachers.filter((t) => t.canPromoteToAdmin).length,
      departmentsWithoutAdvisor: deptWithoutAdvisor,
    };
  }, [allUsers, departmentsData]);

  // Departments without advisor
  const availableDepartments: DepartmentOption[] = useMemo(() => {
    if (!departmentsData) return [];
    return departmentsData.map((d) => ({
      id: d.id,
      name: d.name,
      hasAdvisor: !!d.adminId,
    }));
  }, [departmentsData]);

  const departmentsWithoutAdvisor = useMemo(() => {
    return availableDepartments.filter((d) => !d.hasAdvisor);
  }, [availableDepartments]);

  return {
    users: filteredUsers,
    allUsers,
    departments: departmentsData || [],
    availableDepartments,
    departmentsWithoutAdvisor,
    stats,
    isLoading: adminsLoading || teachersLoading || departmentsLoading,
    error: adminsError || teachersError,
  };
}

export default useUserManagement;
