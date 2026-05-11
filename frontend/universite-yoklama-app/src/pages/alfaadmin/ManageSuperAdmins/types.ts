
import { z } from 'zod';


export type AlfaUserRole = 'SuperAdmin' | 'Admin' | 'Teacher';

export interface AlfaUnifiedUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: AlfaUserRole;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
  isActive: boolean;
  promotedDate?: string;
  promotedByName?: string;
  courseCount?: number;
  canPromoteToSuperAdmin?: boolean;
  canPromoteToAdmin?: boolean;
}


export interface AlfaUserFilters {
  search: string;
  role?: AlfaUserRole;
  facultyId?: number;
  isActive?: boolean;
}

export const defaultFilters: AlfaUserFilters = {
  search: '',
  role: undefined,
  facultyId: undefined,
  isActive: undefined,
};


export interface AlfaUserStats {
  totalSuperAdmins: number;
  totalAdmins: number;
  totalTeachers: number;
  activeSuperAdmins: number;
  promotableAdmins: number;
  facultiesWithoutDean: number;
}


export const ROLE_CONFIG: Record<AlfaUserRole, { labelKey: string; variant: 'warning' | 'info' | 'secondary'; color: string }> = {
  SuperAdmin: {
    labelKey: 'alfaAdmin.userManagement.roleDean',
    variant: 'warning',
    color: 'gold',
  },
  Admin: {
    labelKey: 'alfaAdmin.userManagement.roleAdmin',
    variant: 'info',
    color: 'navy',
  },
  Teacher: {
    labelKey: 'alfaAdmin.userManagement.roleTeacher',
    variant: 'secondary',
    color: 'turquoise',
  },
};


export const STATUS_CONFIG = {
  active: {
    labelKey: 'alfaAdmin.userManagement.statusActive',
    variant: 'success' as const,
  },
  inactive: {
    labelKey: 'alfaAdmin.userManagement.statusInactive',
    variant: 'error' as const,
  },
} as const;


export const promoteToDeanSchema = z.object({
  facultyId: z.number({
    message: 'Fakülte seçimi zorunludur',
  }).min(1, 'Fakülte seçimi zorunludur'),
});

export type PromoteToDeanFormData = z.infer<typeof promoteToDeanSchema>;



export const reassignDeanSchema = z.object({
  newFacultyId: z.number({
    message: 'Hedef fakülte seçimi zorunludur',
  }).min(1, 'Hedef fakülte seçimi zorunludur'),
});

export type ReassignDeanFormData = z.infer<typeof reassignDeanSchema>;


export const promoteToAdminSchema = z.object({
  departmentId: z.number({
    message: 'Hedef bölüm seçimi zorunludur',
  }).min(1, 'Hedef bölüm seçimi zorunludur'),
});

export type PromoteToAdminFormData = z.infer<typeof promoteToAdminSchema>;

