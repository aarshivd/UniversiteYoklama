import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════════
// ZOD SCHEMAS (Önce schema'lar - z.infer için gerekli)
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
})
.refine((data) => data.password === data.confirmPassword, {
  message: 'Şifreler eşleşmiyor',
  path: ['confirmPassword'],
})
.refine((data) => data.facultyId && data.facultyId > 0, {
  message: 'Fakülte seçimi gereklidir',
  path: ['facultyId'],
})
.refine((data) => data.departmentId && data.departmentId > 0, {
  message: 'Bölüm seçimi gereklidir',
  path: ['departmentId'],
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
// TYPE DEFINITIONS (Zod schema'lardan türetilmiş tipler)
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Öğretmen oluşturma form verisi (Zod'dan çıkarılmış - validation sonrası)
 */
export type CreateTeacherFormData = z.infer<typeof createTeacherSchema>;

/**
 * Öğretmen güncelleme form verisi (Zod'dan çıkarılmış)
 */
export type UpdateTeacherFormData = z.infer<typeof updateTeacherSchema>;

/**
 * Öğretmen oluşturma form input (form state için - validation öncesi)
 * facultyId ve departmentId optional çünkü kullanıcı henüz seçmemiş olabilir
 */
export interface CreateTeacherFormInput {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  confirmPassword: string;
  facultyId?: number;
  departmentId?: number;
}

// ═══════════════════════════════════════════════════════════════════════════════
// ENTITY TYPES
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
