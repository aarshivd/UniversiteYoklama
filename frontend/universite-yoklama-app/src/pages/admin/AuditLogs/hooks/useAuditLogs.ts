'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { dashboardApi } from '@/services/api';
import type { AuditLog, AuditLogFilters, AuditLogSummary, ActivityType } from '../types';

interface UseAuditLogsOptions {
  filters: AuditLogFilters;
}

export function useAuditLogs({ filters }: UseAuditLogsOptions) {
  // Fetch recent activities
  const {
    data: rawActivities,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['audit-logs', filters],
    queryFn: () => dashboardApi.getRecentActivities(100), // Get more for filtering
    staleTime: 30 * 1000, // 30 seconds
  });

  // Transform to AuditLog format
  const auditLogs = useMemo<AuditLog[]>(() => {
    if (!rawActivities) return [];

    return rawActivities.map((activity) => ({
      id: activity.id,
      timestamp: activity.timestamp,
      activity: activity.activity,
      activityType: mapActivityType(activity.activityType),
      entityName: activity.entityName,
      entityId: activity.entityId,
    }));
  }, [rawActivities]);

  // Apply filters
  const filteredLogs = useMemo(() => {
    let logs = [...auditLogs];

    // Search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      logs = logs.filter(
        (log) =>
          log.activity.toLowerCase().includes(searchLower) ||
          log.entityName.toLowerCase().includes(searchLower) ||
          (log.userName && log.userName.toLowerCase().includes(searchLower))
      );
    }

    // Activity type filter
    if (filters.activityType) {
      logs = logs.filter((log) => log.activityType === filters.activityType);
    }

    // Date filters
    if (filters.startDate) {
      const startDate = new Date(filters.startDate);
      logs = logs.filter((log) => new Date(log.timestamp) >= startDate);
    }

    if (filters.endDate) {
      const endDate = new Date(filters.endDate);
      endDate.setHours(23, 59, 59, 999);
      logs = logs.filter((log) => new Date(log.timestamp) <= endDate);
    }

    // Sort by timestamp descending
    logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return logs;
  }, [auditLogs, filters]);

  // Calculate summary
  const summary = useMemo<AuditLogSummary>(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayLogs = auditLogs.filter((log) => new Date(log.timestamp) >= today);

    return {
      totalLogs: auditLogs.length,
      todayLogs: todayLogs.length,
      createCount: auditLogs.filter((log) => log.activityType === 'Create').length,
      updateCount: auditLogs.filter((log) => log.activityType === 'Update').length,
      deleteCount: auditLogs.filter((log) => log.activityType === 'Delete').length,
      loginCount: auditLogs.filter((log) => log.activityType === 'Login').length,
    };
  }, [auditLogs]);

  return {
    logs: filteredLogs,
    summary,
    isLoading,
    error,
    refetch,
  };
}

// Helper function to map activity type strings to our enum
function mapActivityType(type: string): ActivityType {
  const typeMap: Record<string, ActivityType> = {
    create: 'Create',
    update: 'Update',
    delete: 'Delete',
    login: 'Login',
    logout: 'Logout',
    attendance: 'Attendance',
    excuse: 'Excuse',
    devicechange: 'DeviceChange',
    rolechange: 'RoleChange',
    system: 'System',
  };

  const normalizedType = type.toLowerCase().replace(/[^a-z]/g, '');
  return typeMap[normalizedType] || 'System';
}
