import { z } from 'zod';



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
})
.refine((data) => data.password === data.confirmPassword, {
  message: 'Şifreler eşleşmiyor',
  path: ['confirmPassword'],
});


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
});



export type CreateTeacherFormData = z.infer<typeof createTeacherSchema>;


export type UpdateTeacherFormData = z.infer<typeof updateTeacherSchema>;


export interface CreateTeacherFormInput {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  confirmPassword: string;
}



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


export interface TeacherFilters {
  search: string;
}


export interface AssignedCourse {
  id: number;
  courseCode: string;
  courseName: string;
  studentCount: number;
  sessionCount: number;
}


