

export type ExcuseStatus = 'Pending' | 'Approved' | 'Rejected';



export interface ExcuseFile {
  id: number;
  contentType: string;
  originalFileName: string;
  fileSize: number;
  uploadedAt: string;
}

export interface CreateExcuseDto {
  attendanceRecordId: number;
  reason: string;
  fileIds?: number[];
}


export interface ReviewExcuseDto {
  isApproved: boolean;
  adminResponse?: string;
}



export interface Excuse {
  id: number;
  studentId: number;
  studentName?: string;
  studentNumber?: string;
  attendanceRecordId: number;

  sessionId: number;
  courseName?: string;
  courseCode?: string;
  teacherName?: string;
  sessionType?: string;

  isExam: boolean;
  examType?: string;
  examTypeName?: string;

  sessionDate: string;
  sessionStartTime: string;
  sessionEndTime: string;
  classroomName?: string;
  buildingName?: string;

  isPresent: boolean;
  isLocationValid: boolean;
  distanceFromClassroom?: number;
  attendanceStatus?: string;
  attendanceFailureReason?: string;

  reason?: string;
  files: ExcuseFile[];
  status?: ExcuseStatus;
  submittedAt: string;

  reviewedBy?: number;
  reviewerName?: string;
  reviewedAt?: string;
  adminResponse?: string;
  isExcused: boolean;

  excuseDeadline?: string;
  isExpired: boolean;
}


export interface ExcusableAttendance {
  attendanceRecordId: number;
  sessionId: number;

  courseName?: string;
  courseCode?: string;
  teacherName?: string;
  sessionType?: string;

  isExam: boolean;
  examType?: string;
  examTypeName?: string;

  sessionDate: string;
  sessionStartTime: string;
  sessionEndTime: string;
  classroomName?: string;
  buildingName?: string;

  isPresent: boolean;
  isLocationValid: boolean;
  isExcused: boolean;
  distanceFromClassroom?: number;
  attendanceFailureReason?: string;

  hasExcuse: boolean;
  excuseId?: number;
  excuseStatus?: ExcuseStatus;

  excuseDeadline: string;
  remainingDays: number;
  isExpired: boolean;
}


export interface ExcuseSummary {
  totalCount: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
}



export interface ExcuseFilter {
  status?: ExcuseStatus;
  courseId?: number;
  studentId?: number;
  startDate?: string;
  endDate?: string;
}


export interface BulkExcuseDto {
  excuseIds: number[];
  rejectionReason?: string;
}

