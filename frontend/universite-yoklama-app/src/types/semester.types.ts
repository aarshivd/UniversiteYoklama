

export type SemesterStatus = 'Aktif' | 'Gelecek' | 'Geçmiş';


export interface Semester {
  id: number;
  semesterCode: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  academicYear: string;
  isActive: boolean;
  courseCount: number;
  totalWeeks: number;
  status: SemesterStatus;
  createdDate: string;
  departmentId: number;
  departmentName?: string;
  midtermStartDate?: string;
  midtermEndDate?: string;
  finalStartDate?: string;
  finalEndDate?: string;
  makeupStartDate?: string;
  makeupEndDate?: string;
}


export interface SemesterListItem {
  id: number;
  semesterCode: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  status: SemesterStatus;
  courseCount: number;
  totalWeeks: number;
  departmentId: number;
  departmentName?: string;
  midtermStartDate?: string;
  midtermEndDate?: string;
  finalStartDate?: string;
  finalEndDate?: string;
  makeupStartDate?: string;
  makeupEndDate?: string;
}


export interface CreateSemesterDto {
  name: string;
  startDate: string;
  endDate: string;
  isCurrent?: boolean;
  semesterCode?: string;
  academicYear?: string;
  midtermStartDate?: string;
  midtermEndDate?: string;
  finalStartDate?: string;
  finalEndDate?: string;
  makeupStartDate?: string;
  makeupEndDate?: string;
}


export interface UpdateSemesterDto {
  name: string;
  startDate: string;
  endDate: string;
  semesterCode?: string;
  academicYear?: string;
  midtermStartDate?: string;
  midtermEndDate?: string;
  finalStartDate?: string;
  finalEndDate?: string;
  makeupStartDate?: string;
  makeupEndDate?: string;
}


export interface AssignCoursesToSemesterDto {
  semesterId: number;
  courseIds: number[];
}


export interface SemesterCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  teacherName: string;
  studentCount: number;
  sessionCount: number;
  isActive: boolean;
  assignedDate: string;
}


export interface SemesterAssignmentResult {
  totalRequested: number;
  successCount: number;
  alreadyAssignedCount: number;
  failedCount: number;
  messages: string[];
}


export interface SemesterFilter {
  semesterId?: number;
  isCurrent?: boolean;
  academicYear?: string;
  isActive?: boolean;
}

