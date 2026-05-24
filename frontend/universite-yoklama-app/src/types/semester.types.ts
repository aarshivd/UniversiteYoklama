

// F1 fix: Backend ile aligned enum (Faz 1 B1)
export enum Term {
  Fall = 1,
  Spring = 2,
}

export enum SemesterStatus {
  Planned = 1,
  Active = 2,
  Completed = 3,
  Archived = 4,
}

export enum InstructionType {
  Regular = 1,
  Intensive = 2,
}

// Backward-compat type alias — frontend componentleri tedrici geçişte string status kullanabilir.
// Yeni kod SemesterStatus enum kullanır.
export type SemesterStatusString = 'Aktif' | 'Gelecek' | 'Geçmiş';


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
  status: SemesterStatusString;  // backward-compat — yeni kod statusEnum kullansın
  createdDate: string;
  departmentId: number;
  departmentName?: string;
  midtermStartDate?: string;
  midtermEndDate?: string;
  finalStartDate?: string;
  finalEndDate?: string;
  makeupStartDate?: string;
  makeupEndDate?: string;

  // F1 fix: yoklama-odaklı yeni alanlar (Faz 1 B5)
  term: Term;
  statusEnum: SemesterStatus;
  instructionType: InstructionType;
  teachingWeeks: number;
  attendanceThresholdTheory: number;
  attendanceThresholdPractice: number;
  semesterBreakStart?: string | null;
  semesterBreakEnd?: string | null;
  updatedAt?: string | null;
}


export interface SemesterListItem {
  id: number;
  semesterCode: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  status: SemesterStatusString;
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

  term: Term;
  statusEnum: SemesterStatus;
  teachingWeeks: number;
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

  // F1 fix: yoklama-odaklı yeni alanlar
  term?: Term;
  instructionType?: InstructionType;
  teachingWeeks?: number;
  attendanceThresholdTheory?: number;
  attendanceThresholdPractice?: number;
  semesterBreakStart?: string;
  semesterBreakEnd?: string;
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

  term?: Term;
  instructionType?: InstructionType;
  teachingWeeks?: number;
  attendanceThresholdTheory?: number;
  attendanceThresholdPractice?: number;
  semesterBreakStart?: string;
  semesterBreakEnd?: string;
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
  term?: Term;
  status?: SemesterStatus;
}


// F8 fix: cascade delete impact preview
export interface CascadeImpact {
  courseCount: number;
  enrollmentCount: number;
  attendanceSessionCount: number;
  examSessionCount: number;
}

export interface SemesterDetail extends Semester {
  enrolledStudentCount: number;
  activeCourseCount: number;
  activeExamSessionCount: number;
  attendanceSessionCount: number;
  cascadeImpact?: CascadeImpact;
}
