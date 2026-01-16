import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════════
// MANAGE TEACHERS TYPES
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Öğretmen arayüzü (genişletilmiş)
 */
export interface Teacher {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
  courseCount?: number;
  isActive?: boolean;
  isEmailVerified?: boolean;
  createdDate?: string;
}

/**
 * Öğretmen filtreleri
 */
export interface TeacherFilters {
  search: string;
  departmentId?: number;
  facultyId?: number;
  isActive?: boolean;
}

/**
 * Öğretmen oluşturma form verisi
 */
export interface CreateTeacherFormData {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  confirmPassword: string;
  facultyId?: number;
  departmentId?: number;
}

/**
 * Öğretmen güncelleme form verisi
 */
export interface UpdateTeacherFormData {
  email: string;
  firstName: string;
  lastName: string;
  facultyId?: number;
  departmentId?: number;
}

/**
 * Atanmış ders
 */
export interface AssignedCourse {
  id: number;
  courseCode: string;
  courseName: string;
  studentCount: number;
  sessionCount: number;
}

// ═══════════════════════════════════════════════════════════════════════════════
// ZOD SCHEMAS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Öğretmen oluşturma şeması
 */
export const createTeacherSchema = z.object({
  email: z
    .string()
    .min(1, 'E-posta gereklidir')
    .email('Geçerli bir e-posta giriniz'),
  firstName: z
    .string()
    .min(2, 'Ad en az 2 karakter olmalıdır')
    .max(50, 'Ad en fazla 50 karakter olabilir'),
  lastName: z
    .string()
    .min(2, 'Soyad en az 2 karakter olmalıdır')
    .max(50, 'Soyad en fazla 50 karakter olabilir'),
  password: z
    .string()
    .min(6, 'Şifre en az 6 karakter olmalıdır')
    .max(50, 'Şifre en fazla 50 karakter olabilir'),
  confirmPassword: z.string(),
  facultyId: z.number().optional(),
  departmentId: z.number().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Şifreler eşleşmiyor',
  path: ['confirmPassword'],
});

/**
 * Öğretmen güncelleme şeması
 */
export const updateTeacherSchema = z.object({
  email: z
    .string()
    .min(1, 'E-posta gereklidir')
    .email('Geçerli bir e-posta giriniz'),
  firstName: z
    .string()
    .min(2, 'Ad en az 2 karakter olmalıdır')
    .max(50, 'Ad en fazla 50 karakter olabilir'),
  lastName: z
    .string()
    .min(2, 'Soyad en az 2 karakter olmalıdır')
    .max(50, 'Soyad en fazla 50 karakter olabilir'),
  facultyId: z.number().optional(),
  departmentId: z.number().optional(),
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Durum seçenekleri
 */
export const STATUS_OPTIONS = [
  { value: 'all', label: 'Tümü' },
  { value: 'active', label: 'Aktif' },
  { value: 'inactive', label: 'Pasif' },
];
