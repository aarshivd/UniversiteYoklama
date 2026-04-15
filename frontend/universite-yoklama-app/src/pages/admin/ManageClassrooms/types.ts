import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════════
// MANAGE CLASSROOMS TYPES
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Derslik arayüzü
 */
export interface Classroom {
  id: number;
  name: string;
  buildingName: string;
  latitude: number;
  longitude: number;
  tolerance: number;
  isActive: boolean;
  createdDate?: string;
  createdBy?: string;
}

/**
 * Derslik filtreleri
 */
export interface ClassroomFilters {
  search: string;
  buildingName?: string;
  isActive?: boolean;
}

/**
 * Derslik form verisi
 */
export interface ClassroomFormData {
  name: string;
  buildingName: string;
  latitude: number;
  longitude: number;
  tolerance: number;
}

/**
 * Konum verisi
 */
export interface LocationData {
  latitude: number;
  longitude: number;
}

// ═══════════════════════════════════════════════════════════════════════════════
// ZOD SCHEMAS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Derslik şeması
 */
export const classroomSchema = z.object({
  name: z
    .string()
    .min(1, 'Derslik adı gereklidir')
    .max(50, 'Derslik adı en fazla 50 karakter olabilir'),
  buildingName: z
    .string()
    .min(1, 'Bina adı gereklidir')
    .max(100, 'Bina adı en fazla 100 karakter olabilir'),
  latitude: z
    .number()
    .min(-90, 'Enlem -90 ile 90 arasında olmalıdır')
    .max(90, 'Enlem -90 ile 90 arasında olmalıdır'),
  longitude: z
    .number()
    .min(-180, 'Boylam -180 ile 180 arasında olmalıdır')
    .max(180, 'Boylam -180 ile 180 arasında olmalıdır'),
  tolerance: z
    .number()
    .min(10, 'Tolerans en az 10 metre olmalıdır')
    .max(1000, 'Tolerans en fazla 1000 metre olabilir'),
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Durum seçenekleri
 */
export const STATUS_OPTIONS = [
  { value: 'all', label: 'Tümü' },
  { value: 'active', label: 'Aktif' },
  { value: 'inactive', label: 'Pasif' },
];

/**
 * Varsayılan tolerans değerleri
 */
export const TOLERANCE_PRESETS = [
  { value: 10, label: '10m - Çok Hassas' },
  { value: 25, label: '25m - Hassas' },
  { value: 50, label: '50m - Normal' },
  { value: 100, label: '100m - Geniş' },
  { value: 200, label: '200m - Çok Geniş' },
  { value: 500, label: '500m - Kampüs Geneli' },
  { value: 1000, label: '1000m - Maksimum' },
];

/**
 * MTÜ kampüs merkezi (varsayılan konum)
 */
export const DEFAULT_CENTER: LocationData = {
  latitude: 38.3561, // MTÜ Rektörlük Binası, Malatya
  longitude: 38.3096,
};
