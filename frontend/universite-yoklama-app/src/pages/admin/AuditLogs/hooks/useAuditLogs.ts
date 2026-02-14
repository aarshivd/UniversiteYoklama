'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { auditLogsApi } from '@/services/api/auditLogsApi';
import type { AuditLogApiFilter } from '@/services/api/auditLogsApi';
import type { DeviceAuditLog } from '@/types/device.types';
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
// EMPTY SUMMARY
// ═══════════════════════════════════════════════════════════════════════════════

const EMPTY_SUMMARY: AuditLogSummary = {
  totalLogs: 0,
  todayLogs: 0,
  successCount: 0,
  failureCount: 0,
  deviceActions: 0,
  courseActions: 0,
  attendanceActions: 0,
  userActions: 0,
};

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN HOOK
// ═══════════════════════════════════════════════════════════════════════════════

export function useAuditLogs({ filters, page, pageSize }: UseAuditLogsOptions): UseAuditLogsReturn {
  // Build API filter object
  const apiFilter = useMemo<AuditLogApiFilter>(() => ({
    userId: filters.userId,
    departmentId: filters.departmentId,
    facultyId: filters.facultyId,
    action: filters.action,
    category: filters.category,
    startDate: filters.startDate,
    endDate: filters.endDate,
    isSuccess: filters.isSuccess,
    searchTerm: filters.searchTerm || undefined,
    page,
    pageSize,
  }), [filters, page, pageSize]);

  // Fetch audit logs from new API endpoint
  const {
    data: logsData,
    isLoading: logsLoading,
    error: logsError,
    refetch: refetchLogs,
  } = useQuery({
    queryKey: ['audit-logs', apiFilter],
    queryFn: () => auditLogsApi.getLogs(apiFilter),
    staleTime: 30 * 1000,
  });

  // Fetch summary from backend
  const {
    data: summaryData,
    isLoading: summaryLoading,
  } = useQuery({
    queryKey: ['audit-logs-summary', filters.startDate, filters.endDate],
    queryFn: () => auditLogsApi.getSummary(filters.startDate, filters.endDate),
    staleTime: 60 * 1000,
  });

  const logs = logsData?.logs ?? [];
  const totalCount = logsData?.totalCount ?? 0;

  // Pagination state from backend
  const pagination = useMemo<PaginationState>(() => ({
    page,
    pageSize,
    totalCount,
  }), [page, pageSize, totalCount]);

  // Wrap refetch to return void
  const handleRefetch = () => {
    void refetchLogs();
  };

  return {
    logs,
    summary: summaryData ?? EMPTY_SUMMARY,
    pagination,
    isLoading: logsLoading || summaryLoading,
    error: logsError ? 'Denetim kayıtları yüklenirken bir hata oluştu' : null,
    refetch: handleRefetch,
  };
}
