// ExcuseApprovals Page Types

// Mazeret durumu - Backend ExcuseStatus ile uyumlu
export type ExcuseStatus = 'Pending' | 'Approved' | 'Rejected';

// Excuse request
export interface ExcuseRequest {
  id: number;
  studentId: number;
  studentNumber: string;
  studentName: string;
  courseId: number;
  courseName: string;
  courseCode: string;
  sessionId: number;
  sessionDate: string;
  sessionType: 'Theoretical' | 'Practical';
  reason: string;
  documentPath?: string;
  documentName?: string;
  status: ExcuseStatus;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  rejectionReason?: string;
}

// Filters
export interface ExcuseFilters {
  status: ExcuseStatus | 'all';
  courseId: number | null;
  search: string;
  dateFrom: string | null;
  dateTo: string | null;
}

// Default filters
export const defaultFilters: ExcuseFilters = {
  status: 'Pending',
  courseId: null,
  search: '',
  dateFrom: null,
  dateTo: null,
};

// Stats summary
export interface ExcuseStatsSummary {
  totalExcuses: number;
  pending: number;
  approved: number;
  rejected: number;
}

// Review request
export interface ExcuseReviewRequest {
  status: 'Approved' | 'Rejected';
  rejectionReason?: string;
}

// Status config
export interface StatusConfig {
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
}

export const statusConfig: Record<ExcuseStatus, StatusConfig> = {
  Pending: {
    label: 'Bekliyor',
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/20',
    borderColor: 'border-amber-500/30',
  },
  Approved: {
    label: 'Onaylandı',
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/20',
    borderColor: 'border-emerald-500/30',
  },
  Rejected: {
    label: 'Reddedildi',
    color: 'text-red-400',
    bgColor: 'bg-red-500/20',
    borderColor: 'border-red-500/30',
  },
};

// Session type config
export const sessionTypeConfig = {
  Theoretical: {
    label: 'Teorik',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/20',
  },
  Practical: {
    label: 'Uygulama',
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/20',
  },
};
