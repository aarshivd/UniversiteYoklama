// MyExcuses Page Types

export type ExcuseStatus = 'Pending' | 'Approved' | 'Rejected';
export type FilterStatus = 'all' | 'Pending' | 'Approved' | 'Rejected';

export interface StudentExcuse {
  id: number;
  attendanceRecordId: number;
  courseCode: string;
  courseName: string;
  sessionDate: string;
  sessionType: string;
  isExam: boolean;
  examType?: string;
  examTypeName?: string;
  reason: string;
  files: import('@/types/excuse.types').ExcuseFile[];
  status: ExcuseStatus;
  submittedAt: string;
  reviewedAt: string | null;
  reviewedBy: string | null;
  rejectionReason: string | null;
}

export interface ExcuseStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}
