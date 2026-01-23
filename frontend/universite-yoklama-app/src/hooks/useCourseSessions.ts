// ════════════════════════════════════════════════════════════════════════════
// USE COURSE SESSIONS HOOK
// Ders oturumlarını ders bilgisiyle birlikte getiren hook
// ════════════════════════════════════════════════════════════════════════════

import { useQuery } from '@tanstack/react-query';
import { scheduleApi } from '@/services/api/scheduleApi';
import { coursesApi } from '@/services/api/coursesApi';
import type { CourseSessionsResponse, ExpandedSession } from '@/types/schedule.types';

/**
 * Ders oturumlarını ders bilgisiyle birlikte getiren hook
 *
 * 2 endpoint'ten gelen bilgileri birleştirir:
 * - GET /api/schedule/course/{courseId}/sessions → oturumlar
 * - GET /api/courses/{courseId} → ders bilgisi
 *
 * @param courseId - Ders ID'si
 * @param options - Query seçenekleri
 *
 * @example
 * ```tsx
 * const { courseData, isLoading } = useCourseSessions(courseId);
 *
 * if (courseData) {
 *   console.log('Ders:', courseData.courseName);
 *   console.log('Oturum sayısı:', courseData.sessions.length);
 * }
 * ```
 */
export function useCourseSessions(
  courseId: number | undefined,
  options?: {
    enabled?: boolean;
  }
) {
  // Oturumları getir
  const sessionsQuery = useQuery({
    queryKey: ['schedule', 'course-sessions', courseId],
    queryFn: () => scheduleApi.getCourseSessions(courseId!),
    enabled: !!courseId && (options?.enabled ?? true),
    staleTime: 2 * 60 * 1000, // 2 dakika
  });

  // Ders bilgisini getir
  const courseQuery = useQuery({
    queryKey: ['course', courseId],
    queryFn: () => coursesApi.getById(courseId!),
    enabled: !!courseId && (options?.enabled ?? true),
    staleTime: 5 * 60 * 1000, // 5 dakika
  });

  const isLoading = sessionsQuery.isLoading || courseQuery.isLoading;
  const isError = sessionsQuery.isError || courseQuery.isError;

  // CourseSessionsResponse composite type oluştur
  const courseData: CourseSessionsResponse | null =
    !isLoading && sessionsQuery.data && courseQuery.data
      ? {
          courseId: courseQuery.data.id,
          courseName: courseQuery.data.courseName,
          sessions: sessionsQuery.data,
        }
      : null;

  // Tüm verileri yeniden getir
  const refetch = () => {
    sessionsQuery.refetch();
    courseQuery.refetch();
  };

  return {
    /** Birleştirilmiş ders oturumları */
    courseData,
    /** Sadece oturumlar */
    sessions: sessionsQuery.data as ExpandedSession[] | undefined,
    /** Yükleniyor durumu */
    isLoading,
    /** Hata durumu */
    isError,
    /** Tüm verileri yeniden getir */
    refetch,
    /** Ayrı query'ler (gelişmiş kullanım için) */
    queries: {
      sessions: sessionsQuery,
      course: courseQuery,
    },
  };
}

export type UseCourseSessionsReturn = ReturnType<typeof useCourseSessions>;
