

export enum AcademicUnitType {
  Fakulte = 1,
  Yuksekokul = 2,
  MeslekYuksekokulu = 3,
  Enstitu = 4,
}


export interface Faculty {
  id: number;
  name: string;
  code?: string;
  isActive: boolean;
  type: AcademicUnitType;
  createdDate: string;
  departments?: Department[];
  departmentCount?: number;
}


export interface FacultyDetail extends Faculty {
  deanId?: number;
  deanName?: string;
  deanEmail?: string;
  courseCount: number;
  studentCount: number;
  teacherCount: number;
  adminCount: number;
}


export interface FacultyWithDepartments {
  id: number;
  name: string;
  code?: string;
  type: AcademicUnitType;
  departments: DepartmentSimple[];
}


export interface CreateFacultyDto {
  name: string;
  code?: string;
  type: AcademicUnitType;
}


export interface UpdateFacultyDto {
  name: string;
  code?: string;
  isActive?: boolean;
  type: AcademicUnitType;
}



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


export interface DepartmentSimple {
  id: number;
  name: string;
  code?: string;
}


export interface DepartmentDetail extends Department {
  studentCount: number;
  teacherCount: number;
  adminName?: string;
  adminId?: number;
}


export interface CreateDepartmentDto {
  name: string;
  code?: string;
}


export interface UpdateDepartmentDto {
  name: string;
  code?: string;
  isActive?: boolean;
}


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
