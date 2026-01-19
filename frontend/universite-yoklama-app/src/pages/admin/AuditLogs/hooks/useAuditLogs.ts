'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { devicesApi } from '@/services/api';
import type { DeviceAuditLog, DeviceAuditLogFilter } from '@/types/device.types';
import type { AuditLogFilters, AuditLogSummary, PaginationState } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// HOOK OPTIONS & RETURN TYPES
// ═══════════════════════════════════════════════════════════════════════════════

interface UseAuditLogsOptions {
  filters: AuditLogFilters;
  page: number;
  pageSize: number;
}

interface UseAuditLogsReturn {
  logs: DeviceAuditLog[];
  summary: AuditLogSummary;
  pagination: PaginationState;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN HOOK
// ═══════════════════════════════════════════════════════════════════════════════

export function useAuditLogs({ filters, page, pageSize }: UseAuditLogsOptions): UseAuditLogsReturn {
  // Build API filter object
  const apiFilter = useMemo<DeviceAuditLogFilter>(() => ({
    userId: filters.userId,
    departmentId: filters.departmentId,
    facultyId: filters.facultyId,
    action: filters.action,
    startDate: filters.startDate,
    endDate: filters.endDate,
    isSuccess: filters.isSuccess,
    searchTerm: filters.searchTerm || undefined,
    page,
    pageSize,
  }), [filters, page, pageSize]);

  // Fetch audit logs from correct API endpoint
  const {
    data: logs = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['audit-logs', apiFilter],
    queryFn: () => devicesApi.admin.getAuditLogs(apiFilter),
    staleTime: 30 * 1000, // 30 seconds
  });

  // Calculate summary from fetched logs
  const summary = useMemo<AuditLogSummary>(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayLogs = logs.filter((log) => new Date(log.createdAt) >= today);

    return {
      totalLogs: logs.length,
      todayLogs: todayLogs.length,
      successCount: logs.filter((log) => log.isSuccess).length,
      failureCount: logs.filter((log) => !log.isSuccess).length,
      deviceRegistrations: logs.filter((log) => log.action === 'DEVICE_REGISTERED').length,
      loginAttempts: logs.filter((log) =>
        log.action === 'LOGIN_SUCCESS' || log.action === 'LOGIN_FAILED'
      ).length,
    };
  }, [logs]);

  // Pagination state
  const pagination = useMemo<PaginationState>(() => ({
    page,
    pageSize,
    totalCount: logs.length, // Backend ideally should return actual total
  }), [page, pageSize, logs.length]);

  // Wrap refetch to return void
  const handleRefetch = () => {
    void refetch();
  };

  return {
    logs,
    summary,
    pagination,
    isLoading,
    error: error ? 'Denetim kayıtları yüklenirken bir hata oluştu' : null,
    refetch: handleRefetch,
  };
}
