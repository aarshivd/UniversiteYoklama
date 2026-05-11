
import type {
  StudentDeviceOverview,
  StudentDeviceGroup,
  StudentDeviceItem,
  DeviceStats,
} from '@/types/device.types';

export type { StudentDeviceOverview, StudentDeviceGroup, StudentDeviceItem, DeviceStats };


export interface DeviceManagementFilters {
  search: string;
  hasDevice?: boolean;
  departmentId?: number;
  page: number;
  pageSize: number;
}


export const DEVICE_STATUS_OPTIONS = [
  { value: '', label: 'Tüm Durumlar' },
  { value: 'true', label: 'Cihaz Kayıtlı' },
  { value: 'false', label: 'Cihaz Kayıtsız' },
];


export const CREDENTIAL_STATUS = {
  active: {
    label: 'Aktif',
    bg: 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20',
    text: 'text-mtu-turquoise-700 dark:text-mtu-turquoise-400',
    border: 'border-mtu-turquoise-300 dark:border-mtu-turquoise-500/50',
  },
  inactive: {
    label: 'Kayıtsız',
    bg: 'bg-mtu-gray-100 dark:bg-mtu-gray-500/20',
    text: 'text-mtu-gray-600 dark:text-mtu-gray-400',
    border: 'border-mtu-gray-300 dark:border-mtu-gray-500/50',
  },
};

