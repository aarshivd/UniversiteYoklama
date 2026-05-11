
import type { ReactNode } from 'react';
import type { DeviceChangeRequest, DeviceChangeRequestStatus, DeviceStats } from '@/types/device.types';

export type { DeviceChangeRequest, DeviceChangeRequestStatus, DeviceStats };


export interface RequestFilters {
  search: string;
  status?: DeviceChangeRequestStatus;
  departmentId?: number;
}


export interface StatsCardData {
  label: string;
  value: number;
  icon: ReactNode;
  color: 'turquoise' | 'gold' | 'success' | 'danger';
}




export const STATUS_COLORS = {
  Pending: {
    bg: 'bg-mtu-gold-100 dark:bg-mtu-gold-500/20',
    text: 'text-mtu-gold-700 dark:text-mtu-gold-400',
    border: 'border-mtu-gold-300 dark:border-mtu-gold-500/50',
  },
  Approved: {
    bg: 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20',
    text: 'text-mtu-turquoise-700 dark:text-mtu-turquoise-400',
    border: 'border-mtu-turquoise-300 dark:border-mtu-turquoise-500/50',
  },
  Rejected: {
    bg: 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20',
    text: 'text-mtu-orange-700 dark:text-mtu-orange-400',
    border: 'border-mtu-orange-300 dark:border-mtu-orange-500/50',
  },
};


export const STATUS_LABELS = {
  Pending: 'admin.pendingStatus',
  Approved: 'admin.approvedStatus',
  Rejected: 'admin.rejectedStatus',
};

