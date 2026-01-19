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
  color: 'turquoise' | 'gold' | 'green' | 'red';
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

/**
 * Durum etiketleri
 */
export const STATUS_LABELS = {
  Pending: 'Beklemede',
  Approved: 'Onaylandı',
  Rejected: 'Reddedildi',
};
