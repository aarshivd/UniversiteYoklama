'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reportsApi, attendanceApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { handleApiError } from '@/utils/errorHandler';
import { useCurrentSemester } from '@/hooks/useSemesters';
import type { AdminBulkUpdateAttendanceDto } from '@/types/attendance.types';
import type { ReportFilter } from '@/types/report.types';

export function useAttendanceManagement() {
  const queryClient = useQueryClient();
  const [selectedSemesterId, setSelectedSemesterId] = useState<number | undefined>(undefined);

  // Aktif dönemi otomatik seç
  const { currentSemester } = useCurrentSemester();

  useEffect(() => {
    if (currentSemester && !selectedSemesterId) {
      setSelectedSemesterId(currentSemester.id);
    }
  }, [currentSemester, selectedSemesterId]);

  // Build filter from semester
  const filter = useMemo((): ReportFilter | undefined => {
    if (!selectedSemesterId) return undefined;
    return { semesterId: selectedSemesterId };
  }, [selectedSemesterId]);

  // Fetch courses overview
  const {
    data: coursesOverview = [],
    isLoading: coursesLoading,
    refetch: refetchCourses,
  } = useQuery({
    queryKey: ['admin-courses-overview', selectedSemesterId],
    queryFn: () => reportsApi.getAdminCoursesOverview(filter),
    staleTime: 60 * 1000,
  });

  // Bulk update mutation
  const bulkUpdateMutation = useMutation({
    mutationFn: (dto: AdminBulkUpdateAttendanceDto) =>
      attendanceApi.adminBulkUpdateStatus(dto),
    onSuccess: (result, variables) => {
      toast.success(`${result.updatedCount} yoklama kaydı güncellendi.`);

      if (result.errors.length > 0) {
        toast.warning(`${result.failedCount} kayıt güncellenemedi.`);
      }

      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['admin-session-details', variables.sessionId] });
      queryClient.invalidateQueries({ queryKey: ['admin-course-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-courses-overview'] });
    },
    onError: (error) => {
      handleApiError(error, {
        showToast: true,
        defaultMessage: 'Yoklama güncelleme sırasında bir hata oluştu.',
      });
    },
  });

  const bulkUpdate = useCallback(
    (dto: AdminBulkUpdateAttendanceDto) => bulkUpdateMutation.mutateAsync(dto),
    [bulkUpdateMutation]
  );

  return {
    coursesOverview,
    coursesLoading,
    refetchCourses,
    selectedSemesterId,
    setSelectedSemesterId,
    bulkUpdate,
    isUpdating: bulkUpdateMutation.isPending,
  };
}
