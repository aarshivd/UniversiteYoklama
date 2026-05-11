export type ExamType = 'Midterm' | 'Final' | 'Makeup';

export const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  Midterm: 'Vize',
  Final: 'Final',
  Makeup: 'Bütünleme',
};

export const EXAM_TYPES: { value: ExamType; label: string }[] = [
  { value: 'Midterm', label: 'Vize' },
  { value: 'Final', label: 'Final' },
  { value: 'Makeup', label: 'Bütünleme' },
];

export interface ExamSession {
  id: number;
  courseId: number;
  courseName: string;
  courseCode: string;
  classroomId: number;
  classroomName: string;
  buildingName: string;
  semesterId: number;
  teacherId?: number;
  teacherName?: string;
  courseTeacherId?: number;
  examType: ExamType;
  examTypeName: string;
  startDateTime: string;
  endDateTime: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  notes?: string;
  isActive: boolean;
  hasActiveAttendance?: boolean;
  activeAttendanceSessionId?: number;
  hasFinalizedAttendance?: boolean;
}

export interface ExamSessionListItem {
  id: number;
  courseName: string;
  courseCode: string;
  classroomName: string;
  teacherName?: string;
  examType: ExamType;
  examTypeName: string;
  startDateTime: string;
  endDateTime: string;
  dateFormatted: string;
  timeRange: string;
  isActive: boolean;
}

export interface CreateExamSessionDto {
  courseId: number;
  classroomId: number;
  semesterId: number;
  teacherId?: number;
  examType: ExamType;
  startDateTime: string;
  endDateTime: string;
  notes?: string;
}

export interface UpdateExamSessionDto {
  classroomId: number;
  teacherId?: number;
  startDateTime: string;
  endDateTime: string;
}

export interface ExamBatchValidationRequest {
  semesterId: number;
  examType: ExamType;
  exams: ExamBatchDraft[];
  excludeExamIds?: number[];
}

export interface ExamBatchDraft {
  tempId: string;
  originalExamId?: number;
  courseId: number;
  classroomId: number;
  teacherId?: number;
  startDateTime: string;
  endDateTime: string;
  notes?: string;
}

export interface ExamBatchValidationResult {
  isValid: boolean;
  totalExams: number;
  conflictCount: number;
  conflicts: ExamBatchConflict[];
}

export interface ExamBatchConflict {
  conflictType: string;
  severity: string;
  message: string;
  exam1TempId: string;
  exam1CourseName: string;
  exam2TempId?: string;
  exam2CourseName?: string;
  resourceName: string;
}

export interface ExamBatchApplyResult {
  success: boolean;
  examsCreated: number;
  examsUpdated: number;
  errorMessage?: string;
}

export interface CourseExamStatus {
  courseId: number;
  courseName: string;
  courseCode: string;
  teacherName?: string;
  midtermExam?: ExamSession;
  finalExam?: ExamSession;
  makeupExam?: ExamSession;
}

