// ═══════════════════════════════════════════════════════════════════════════════
// DEVICE REQUESTS TYPES
// ═══════════════════════════════════════════════════════════════════════════════

import type { ReactNode } from 'react';
import type { DeviceChangeRequest, DeviceChangeRequestStatus, DeviceStats } from '@/types/device.types';

// Re-export for convenience
export type { DeviceChangeRequest, DeviceChangeRequestStatus, DeviceStats };

/**
 * Talep filtreleri
 */
export interface RequestFilters {
  search: string;
  status?: DeviceChangeRequestStatus;
  departmentId?: number;
}

/**
 * Stats kartı
 */
export interface StatsCardData {
  label: string;
  value: number;
  icon: ReactNode;
  color: 'turquoise' | 'gold' | 'success' | 'danger';
}

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Durum seçenekleri
 */
export const STATUS_OPTIONS = [
  { value: '', label: 'Tüm Durumlar' },
  { value: 'Pending', label: 'Beklemede' },
  { value: 'Approved', label: 'Onaylandı' },
  { value: 'Rejected', label: 'Reddedildi' },
];

/**
 * Durum renkleri
 */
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

/**
 * Durum etiketleri
 */
export const STATUS_LABELS = {
  Pending: 'Beklemede',
  Approved: 'Onaylandı',
  Rejected: 'Reddedildi',
};
