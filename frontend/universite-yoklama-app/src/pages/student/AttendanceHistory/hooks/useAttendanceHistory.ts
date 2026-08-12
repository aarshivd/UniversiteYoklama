import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { attendanceApi, coursesApi } from '@/services/api';
import { handleApiError } from '@/utils/errorHandler';
import type { StudentAttendance } from '@/types/attendance.types';
import type {
  AttendanceHistoryFilter,
  AttendanceStatsSummary,
  AttendanceStatus,
  MappedAttendanceRecord,
} from '../types';

interface UseAttendanceHistoryResult {
  records: MappedAttendanceRecord[];
  stats: AttendanceStatsSummary;
  courses: { code: string; name: string }[];
  filter: AttendanceHistoryFilter;
  setFilter: (filter: AttendanceHistoryFilter) => void;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}


function mapBackendStatus(record: StudentAttendance): AttendanceStatus {
  if (record.isExcused) return 'Excused';
  if (record.isPresent) return 'Present';

  const statusMap: Record<string, AttendanceStatus> = {
    'Katıldı': 'Present',
    'Present': 'Present',
    'Geçerli': 'Present',
    'Konum Geçersiz': 'Present',
    'Katılmadı': 'Absent',
    'Absent': 'Absent',
    'Devamsız': 'Absent',
    'Mazeretli': 'Excused',
    'Excused': 'Excused',
  };
  return statusMap[record.attendanceStatus] || 'Absent';
}

export function useAttendanceHistory(
  studentId: number | undefined,
  selectedSemesterId: number | null
): UseAttendanceHistoryResult {
  const [filter, setFilter] = useState<AttendanceHistoryFilter>({
    status: 'all',
  });

  const {
    data: rawRecords = [],
    isLoading: loadingRecords,
    error: recordsError,
    refetch,
  } = useQuery({
    queryKey: ['student-attendance-history', studentId, selectedSemesterId],
    queryFn: () => attendanceApi.getStudentHistory(studentId!, selectedSemesterId ?? undefined),
    enabled: !!studentId,
    staleTime: 30000,
  });

  const { data: rawCourses = [], isLoading: loadingCourses } = useQuery({
    queryKey: ['student-courses-for-filter', studentId],
    queryFn: () => coursesApi.getByStudent(studentId!),
    enabled: !!studentId,
    staleTime: 60000,
  });

  const records = useMemo<MappedAttendanceRecord[]>(() => {
    let items = rawRecords.map((record: StudentAttendance) => ({
      id: record.id,
      sessionId: record.sessionId,
      courseCode: record.courseCode,
      courseName: record.courseName,
      sessionDate: record.sessionDate,
      sessionType: record.sessionType,
      status: mapBackendStatus(record),
      timestamp: record.timestamp,
      distanceFromClassroom: record.distanceFromClassroom,
      isLocationValid: record.isLocationValid,
      ipAddress: record.ipAddress,
      userAgent: record.userAgent,
    }));

    if (filter.courseCode) {
      items = items.filter((item) => item.courseCode === filter.courseCode);
    }

    if (filter.status && filter.status !== 'all') {
      items = items.filter((item) => item.status === filter.status);
    }

    if (filter.startDate) {
      const start = new Date(filter.startDate);
      items = items.filter((item) => new Date(item.sessionDate) >= start);
    }

    if (filter.endDate) {
      const end = new Date(filter.endDate);
      items = items.filter((item) => new Date(item.sessionDate) <= end);
    }

    return items.sort(
      (a, b) =>
        new Date(b.sessionDate).getTime() - new Date(a.sessionDate).getTime()
    );
  }, [rawRecords, filter]);

  const stats = useMemo<AttendanceStatsSummary>(() => {
    const totalSessions = records.length;
    const presentCount = records.filter((r) => r.status === 'Present').length;
    const absentCount = records.filter((r) => r.status === 'Absent').length;
    const excusedCount = records.filter((r) => r.status === 'Excused').length;
    const attendanceRate =
      totalSessions > 0
        ? ((presentCount + excusedCount) / totalSessions) * 100
        : 0;

    return {
      totalSessions,
      presentCount,
      absentCount,
      excusedCount,
      attendanceRate,
    };
  }, [records]);

  const courses = useMemo(() => {
    const uniqueCourses = new Map<string, { code: string; name: string }>();

    rawRecords.forEach((record: StudentAttendance) => {
      if (record.courseCode && !uniqueCourses.has(record.courseCode)) {
        uniqueCourses.set(record.courseCode, {
          code: record.courseCode,
          name: record.courseName,
        });
      }
    });

    rawCourses.forEach((course) => {
      if (!uniqueCourses.has(course.courseCode)) {
        uniqueCourses.set(course.courseCode, {
          code: course.courseCode,
          name: course.courseName,
        });
      }
    });

    return Array.from(uniqueCourses.values());
  }, [rawRecords, rawCourses]);

  const error = recordsError
    ? handleApiError(recordsError, {
        showToast: false,
        defaultMessage: 'Yoklama geçmişi yüklenemedi',
      })
    : null;

  return {
    records,
    stats,
    courses,
    filter,
    setFilter,
    isLoading: loadingRecords || loadingCourses,
    error,
    refetch: () => {
      refetch();
    },
  };
}

