// ════════════════════════════════════════════════════════════════════════════
// USE FACULTY DETAIL HOOK
// Fakülte detay bilgilerini getiren hook (AlfaAdmin için)
// ════════════════════════════════════════════════════════════════════════════

import { useQuery } from '@tanstack/react-query';
import { alfaAdminApi } from '@/services/api/alfaAdminApi';
import type { FacultyDetail } from '@/types/faculty.types';

/**
 * Fakülte detay bilgisini getiren hook
 *
 * AlfaAdmin yetkisi gerektirir.
 * GET /api/alfaadmin/faculties/{facultyId} endpoint'ini kullanır.
 *
 * @param facultyId - Fakülte ID'si
 * @param options - Query seçenekleri
 *
 * @example
 * ```tsx
 * const { facultyDetail, isLoading } = useFacultyDetail(1);
 *
 * if (facultyDetail) {
 *   console.log('Fakülte:', facultyDetail.name);
 *   console.log('Dekan:', facultyDetail.deanName);
 *   console.log('Öğrenci sayısı:', facultyDetail.studentCount);
 * }
 * ```
 */
export function useFacultyDetail(
  facultyId: number | undefined,
  options?: {
    enabled?: boolean;
  }
) {
  const query = useQuery({
    queryKey: ['alfaadmin', 'faculty', facultyId],
    queryFn: () => alfaAdminApi.getFacultyById(facultyId!),
    enabled: !!facultyId && (options?.enabled ?? true),
    staleTime: 5 * 60 * 1000, // 5 dakika
  });

  return {
    /** Fakülte detay bilgisi */
    facultyDetail: query.data as FacultyDetail | undefined,
    /** Yükleniyor durumu */
    isLoading: query.isLoading,
    /** Hata durumu */
    isError: query.isError,
    /** Hata mesajı */
    error: query.error,
    /** Veriyi yeniden getir */
    refetch: query.refetch,
  };
}

/**
 * Tüm fakültelerin detay listesini getiren hook
 *
 * AlfaAdmin yetkisi gerektirir.
 * GET /api/alfaadmin/faculties endpoint'ini kullanır.
 *
 * @example
 * ```tsx
 * const { faculties, isLoading } = useFacultiesDetail();
 *
 * faculties?.forEach(faculty => {
 *   console.log(`${faculty.name}: ${faculty.studentCount} öğrenci`);
 * });
 * ```
 */
export function useFacultiesDetail() {
  const query = useQuery({
    queryKey: ['alfaadmin', 'faculties'],
    queryFn: () => alfaAdminApi.getFaculties(),
    staleTime: 5 * 60 * 1000,
  });

  return {
    /** Fakülte detay listesi */
    faculties: query.data as FacultyDetail[] | undefined,
    /** Yükleniyor durumu */
    isLoading: query.isLoading,
    /** Hata durumu */
    isError: query.isError,
    /** Hata mesajı */
    error: query.error,
    /** Veriyi yeniden getir */
    refetch: query.refetch,
  };
}

export type UseFacultyDetailReturn = ReturnType<typeof useFacultyDetail>;
export type UseFacultiesDetailReturn = ReturnType<typeof useFacultiesDetail>;
