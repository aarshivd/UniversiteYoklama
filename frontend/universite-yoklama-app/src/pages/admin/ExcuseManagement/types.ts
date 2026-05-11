
import type { Excuse, ExcuseStatus, ExcuseSummary } from '@/types/excuse.types';

export type { Excuse, ExcuseStatus, ExcuseSummary };


export interface ExcuseFilters {
  search: string;
  status?: ExcuseStatus;
  courseId?: number;
  startDate?: string;
  endDate?: string;
}



export const STATUS_OPTIONS = [
  { value: '', label: 'Tüm Durumlar' },
  { value: 'Pending', label: 'Beklemede' },
  { value: 'Approved', label: 'Onaylandı' },
  { value: 'Rejected', label: 'Reddedildi' },
];


export const STATUS_COLORS = {
  Pending: {
    bg: 'bg-yellow-500/20',
    text: 'text-yellow-400',
    border: 'border-yellow-500/50',
  },
  Approved: {
    bg: 'bg-green-500/20',
    text: 'text-green-400',
    border: 'border-green-500/50',
  },
  Rejected: {
    bg: 'bg-red-500/20',
    text: 'text-red-400',
    border: 'border-red-500/50',
  },
};


export const STATUS_LABELS = {
  Pending: 'Beklemede',
  Approved: 'Onaylandı',
  Rejected: 'Reddedildi',
};

