import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════════
// MANAGE STUDENTS TYPES
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Öğrenci arayüzü (genişletilmiş)
 */
export interface Student {
  id: number;
  email: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  studentNumber: string;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
  enrolledCourseCount?: number;
  isActive?: boolean;
  isEmailVerified?: boolean;
  createdDate?: string;
}

/**
 * Öğrenci filtreleri
 */
export interface StudentFilters {
  search: string;
  departmentId?: number;
  facultyId?: number;
  isActive?: boolean;
}

/**
 * Öğrenci oluşturma form verisi
 */
export interface CreateStudentFormData {
  email: string;
  firstName: string;
  lastName: string;
  studentNumber: string;
  password: string;
  confirmPassword: string;
  facultyId?: number;
  departmentId?: number;
}

/**
 * Öğrenci güncelleme form verisi
 */
export interface UpdateStudentFormData {
  email: string;
  firstName: string;
  lastName: string;
  studentNumber: string;
  facultyId?: number;
  departmentId?: number;
}

/**
 * Toplu import satırı
 */
export interface ImportRow {
  rowNumber: number;
  email: string;
  firstName: string;
  lastName: string;
  studentNumber: string;
  departmentName?: string;
  departmentId?: number;
  facultyId?: number;
  isValid: boolean;
  errors: string[];
}

/**
 * Import sonucu
 */
export interface ImportResult {
  totalRows: number;
  successCount: number;
  errorCount: number;
  errors: { row: number; message: string }[];
}

/**
 * Kayıtlı ders
 */
export interface EnrolledCourse {
  id: number;
  courseCode: string;
  courseName: string;
  teacherName: string;
  enrolledDate: string;
}

// ═══════════════════════════════════════════════════════════════════════════════
// ZOD SCHEMAS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Öğrenci oluşturma şeması
 */
export const createStudentSchema = z.object({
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
  studentNumber: z
    .string()
    .min(5, 'Öğrenci numarası en az 5 karakter olmalıdır')
    .max(20, 'Öğrenci numarası en fazla 20 karakter olabilir'),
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
 * Öğrenci güncelleme şeması
 */
export const updateStudentSchema = z.object({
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
  studentNumber: z
    .string()
    .min(5, 'Öğrenci numarası en az 5 karakter olmalıdır')
    .max(20, 'Öğrenci numarası en fazla 20 karakter olabilir'),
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

/**
 * Excel şablon sütunları
 */
export const EXCEL_TEMPLATE_COLUMNS = [
  'E-posta',
  'Ad',
  'Soyad',
  'Öğrenci No',
  'Bölüm Adı',
];
