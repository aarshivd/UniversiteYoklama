// ═══════════════════════════════════════════════════════════════════════════════
// FACULTY TYPES - Fakülte & Bölüm Tipleri
// Backend: FacultyDTOs.cs, DepartmentDTOs.cs karşılığı
// ═══════════════════════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────────────────────
// FACULTY (Fakülte)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Fakülte bilgisi
 * Backend: FacultyDto
 */
export interface Faculty {
  id: number;
  name: string;
  code?: string;
  isActive: boolean;
  createdDate: string;
  departments?: Department[];
  departmentCount?: number;
}

/**
 * Fakülte detay bilgisi
 * Backend: FacultyDetailDto
 */
export interface FacultyDetail extends Faculty {
  deanId?: number;
  deanName?: string;
  deanEmail?: string;
  courseCount: number;
  studentCount: number;
  teacherCount: number;
  adminCount: number;
}

/**
 * Fakülte ile bölümleri
 * Backend: FacultyWithDepartmentsDto
 */
export interface FacultyWithDepartments {
  id: number;
  name: string;
  code?: string;
  departments: DepartmentSimple[];
}

/**
 * Fakülte oluşturma
 * Backend: CreateFacultyDto
 */
export interface CreateFacultyDto {
  name: string;
  code?: string;
}

/**
 * Fakülte güncelleme
 * Backend: UpdateFacultyDto
 */
export interface UpdateFacultyDto {
  name: string;
  code?: string;
  isActive?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// DEPARTMENT (Bölüm)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Bölüm bilgisi
 * Backend: DepartmentDto
 */
export interface Department {
  id: number;
  name: string;
  code?: string;
  facultyId: number;
  facultyName?: string;
  isActive: boolean;
  createdDate: string;
  courseCount: number;
}

/**
 * Basit bölüm bilgisi
 * Backend: DepartmentSimpleDto
 */
export interface DepartmentSimple {
  id: number;
  name: string;
  code?: string;
}

/**
 * Bölüm detay bilgisi
 * Backend: DepartmentDetailDto
 */
export interface DepartmentDetail extends Department {
  studentCount: number;
  teacherCount: number;
  adminName?: string;
  adminId?: number;
}

/**
 * Bölüm oluşturma
 * Backend: CreateDepartmentDto
 */
export interface CreateDepartmentDto {
  name: string;
  code?: string;
}

/**
 * Bölüm güncelleme
 * Backend: UpdateDepartmentDto
 */
export interface UpdateDepartmentDto {
  name: string;
  code?: string;
  isActive?: boolean;
}

/**
 * Bölüm kullanıcıları
 * Backend: DepartmentUsersDto
 */
export interface DepartmentUsers {
  departmentId: number;
  departmentName: string;
  facultyName: string;
  teacherCount: number;
  studentCount: number;
  adminCount: number;
  teachers: TeacherBasic[];
  students: StudentBasic[];
}

// ─────────────────────────────────────────────────────────────────────────────
// BASIC USER TYPES (Faculty context)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Temel öğretmen bilgisi
 * Backend: TeacherDto
 */
export interface TeacherBasic {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
  courseCount?: number;
}

/**
 * Temel öğrenci bilgisi
 * Backend: StudentDto
 */
export interface StudentBasic {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  studentNumber: string;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
  enrolledCourseCount?: number;
}

/**
 * Temel admin bilgisi
 * Backend: AdminDto
 */
export interface AdminBasic {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  facultyId?: number;
  facultyName?: string;
  departmentId?: number;
  departmentName?: string;
}
