// ═══════════════════════════════════════════════════════════════════════════════
// USE PROMOTE TEACHERS HOOK
// Data fetching and state management for teacher promotion
// ═══════════════════════════════════════════════════════════════════════════════

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { superAdminApi } from '@/services/api';
import type { TeacherFilters, PromotionStats, DepartmentOption } from '../types';
import type { FacultyTeacher } from '@/types/admin.types';

interface UsePromoteTeachersOptions {
  filters: TeacherFilters;
}

export function usePromoteTeachers({ filters }: UsePromoteTeachersOptions) {
  // Fetch promotable teachers
  const {
    data: teachersData,
    isLoading: teachersLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['superadmin', 'promotable-teachers'],
    queryFn: () => superAdminApi.getPromotableTeachers(),
    staleTime: 30000,
  });

  // Fetch departments
  const { data: departmentsData, isLoading: departmentsLoading } = useQuery({
    queryKey: ['superadmin', 'departments'],
    queryFn: () => superAdminApi.getDepartments(),
    staleTime: 60000,
  });

  // Filter teachers
  const filteredTeachers = useMemo(() => {
    if (!teachersData) return [];

    return teachersData.filter((teacher: FacultyTeacher) => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch =
          teacher.firstName.toLowerCase().includes(searchLower) ||
          teacher.lastName.toLowerCase().includes(searchLower) ||
          teacher.email.toLowerCase().includes(searchLower) ||
          teacher.departmentName?.toLowerCase().includes(searchLower);

        if (!matchesSearch) return false;
      }

      // Department filter
      if (filters.departmentId && teacher.departmentId !== filters.departmentId) {
        return false;
      }

      // Only show promotable teachers
      if (!teacher.canPromoteToAdmin) {
        return false;
      }

      return true;
    });
  }, [teachersData, filters]);

  // Get departments without advisor (for promotion target)
  const availableDepartments: DepartmentOption[] = useMemo(() => {
    if (!departmentsData) return [];

    return departmentsData.map((d) => ({
      id: d.id,
      name: d.name,
      hasAdvisor: !!d.adminId,
    }));
  }, [departmentsData]);

  // Departments without advisor
  const departmentsWithoutAdvisor = useMemo(() => {
    return availableDepartments.filter((d) => !d.hasAdvisor);
  }, [availableDepartments]);

  // Calculate stats
  const stats: PromotionStats = useMemo(() => {
    if (!teachersData) {
      return { totalPromotable: 0, byDepartment: {} };
    }

    const promotable = teachersData.filter((t: FacultyTeacher) => t.canPromoteToAdmin);
    const byDepartment: { [departmentId: number]: number } = {};

    promotable.forEach((teacher: FacultyTeacher) => {
      if (teacher.departmentId) {
        byDepartment[teacher.departmentId] = (byDepartment[teacher.departmentId] || 0) + 1;
      }
    });

    return {
      totalPromotable: promotable.length,
      byDepartment,
    };
  }, [teachersData]);

  return {
    teachers: filteredTeachers,
    departments: departmentsData || [],
    availableDepartments,
    departmentsWithoutAdvisor,
    stats,
    isLoading: teachersLoading || departmentsLoading,
    error,
    refetch,
  };
}

export default usePromoteTeachers;
