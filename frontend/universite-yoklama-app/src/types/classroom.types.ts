// ═══════════════════════════════════════════════════════════════════════════════
// CLASSROOM TYPES - Derslik Tipleri
// Backend: ClassroomDTOs.cs karşılığı
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Derslik bilgisi
 * Backend: ClassroomDto
 */
export interface Classroom {
  id: number;
  name: string;
  buildingName: string;
  latitude: number;
  longitude: number;
  tolerance: number; // Metre cinsinden konum toleransı
  isActive: boolean;
  createdDate: string;
  createdBy: string;
}

/**
 * Derslik oluşturma
 * Backend: CreateClassroomDto
 */
export interface CreateClassroomDto {
  name: string;
  buildingName: string;
  latitude: number;  // -90 to 90
  longitude: number; // -180 to 180
  tolerance: number; // 10-500 metre
}

/**
 * Derslik güncelleme
 * Backend: UpdateClassroomDto
 */
export interface UpdateClassroomDto {
  name: string;
  buildingName: string;
  latitude: number;
  longitude: number;
  tolerance: number;
}

/**
 * Derslik listesi özet
 */
export interface ClassroomListItem {
  id: number;
  name: string;
  buildingName: string;
  isActive: boolean;
}

/**
 * Derslik kullanım bilgisi
 * Backend: ClassroomUsageDto
 */
export interface ClassroomUsage {
  classroomId: number;
  classroomName: string;
  buildingName: string;
  totalSessions: number;
  activeSessionsCount: number;
  usageRate: number;
}
