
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
  const {
    data: adminsData,
    isLoading: adminsLoading,
    error: adminsError,
  } = useQuery({
    queryKey: ['superadmin', 'admins'],
    queryFn: () => superAdminApi.getUsers({ userType: 'Admin' }),
    staleTime: 30000,
  });

  const {
    data: teachersData,
    isLoading: teachersLoading,
    error: teachersError,
  } = useQuery({
    queryKey: ['superadmin', 'promotable-teachers'],
    queryFn: () => superAdminApi.getPromotableTeachers(),
    staleTime: 30000,
  });

  const {
    data: departmentsData,
    isLoading: departmentsLoading,
  } = useQuery({
    queryKey: ['superadmin', 'departments'],
    queryFn: () => superAdminApi.getDepartments(),
    staleTime: 60000,
  });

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

  const filteredUsers = useMemo(() => {
    return allUsers.filter((user) => {
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch =
          user.firstName.toLowerCase().includes(searchLower) ||
          user.lastName.toLowerCase().includes(searchLower) ||
          user.email.toLowerCase().includes(searchLower) ||
          user.departmentName?.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      if (filters.departmentId && user.departmentId !== filters.departmentId) {
        return false;
      }

      if (filters.role && user.role !== filters.role) {
        return false;
      }

      if (filters.isActive !== undefined && user.isActive !== filters.isActive) {
        return false;
      }

      return true;
    });
  }, [allUsers, filters]);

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

