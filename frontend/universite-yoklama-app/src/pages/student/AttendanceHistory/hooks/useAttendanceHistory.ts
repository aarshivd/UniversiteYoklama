import { useState, useEffect, useCallback, useMemo } from 'react';
import { attendanceApi, coursesApi } from '@/services/api';
import type { StudentAttendance } from '@/types/attendance.types';
import type { Course } from '@/types/course.types';
import type { AttendanceHistoryItem, AttendanceHistoryFilter, AttendanceStatsSummary, AttendanceStatus } from '../types';

interface UseAttendanceHistoryResult {
  records: AttendanceHistoryItem[];
  stats: AttendanceStatsSummary;
  courses: { id: number; name: string; code: string }[];
  filter: AttendanceHistoryFilter;
  setFilter: (filter: AttendanceHistoryFilter) => void;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useAttendanceHistory(studentId: number | undefined): UseAttendanceHistoryResult {
  const [rawRecords, setRawRecords] = useState<StudentAttendance[]>([]);
  const [rawCourses, setRawCourses] = useState<Course[]>([]);
  const [filter, setFilter] = useState<AttendanceHistoryFilter>({
    status: 'all',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!studentId) return;

    try {
      setIsLoading(true);
      setError(null);

      const [attendanceData, coursesData] = await Promise.all([
        attendanceApi.getStudentHistory(studentId),
        coursesApi.getByStudent(studentId).catch(() => [] as Course[]),
      ]);

      setRawRecords(attendanceData);
      setRawCourses(coursesData);
    } catch (err) {
      console.error('Error fetching attendance history:', err);
      setError('Yoklama ge\u00e7mi\u015fi y\u00fcklenemedi');
    } finally {
      setIsLoading(false);
    }
  }, [studentId]);

  // Transform and filter records
  const records = useMemo<AttendanceHistoryItem[]>(() => {
    let items = rawRecords.map(record => {
      // Determine status based on record fields
      let status: AttendanceStatus = 'Present';
      if (!record.isPresent) {
        status = record.isExcused ? 'Excused' : 'Absent';
      } else if (!record.isLocationValid) {
        status = 'Late'; // Treating invalid location as late
      }

      return {
        id: record.id,
        sessionId: record.sessionId,
        courseId: record.courseId,
        courseCode: record.courseCode || '',
        courseName: record.courseName || '',
        sessionDate: record.sessionDate,
        sessionType: record.sessionType || 'Theoretical',
        status,
        timestamp: record.timestamp,
        distanceFromClassroom: record.distanceFromClassroom,
        isLocationValid: record.isLocationValid,
      };
    });

    // Apply filters
    if (filter.courseId) {
      items = items.filter(item => item.courseId === filter.courseId);
    }

    if (filter.status && filter.status !== 'all') {
      items = items.filter(item => item.status === filter.status);
    }

    if (filter.startDate) {
      const start = new Date(filter.startDate);
      items = items.filter(item => new Date(item.sessionDate) >= start);
    }

    if (filter.endDate) {
      const end = new Date(filter.endDate);
      items = items.filter(item => new Date(item.sessionDate) <= end);
    }

    // Sort by date descending
    return items.sort((a, b) => new Date(b.sessionDate).getTime() - new Date(a.sessionDate).getTime());
  }, [rawRecords, filter]);

  // Calculate stats
  const stats = useMemo<AttendanceStatsSummary>(() => {
    const totalSessions = records.length;
    const presentCount = records.filter(r => r.status === 'Present').length;
    const absentCount = records.filter(r => r.status === 'Absent').length;
    const lateCount = records.filter(r => r.status === 'Late').length;
    const excusedCount = records.filter(r => r.status === 'Excused').length;
    const attendanceRate = totalSessions > 0
      ? ((presentCount + lateCount + excusedCount) / totalSessions) * 100
      : 0;

    return {
      totalSessions,
      presentCount,
      absentCount,
      lateCount,
      excusedCount,
      attendanceRate,
    };
  }, [records]);

  // Course list for filter dropdown
  const courses = useMemo(() => {
    return rawCourses.map(c => ({
      id: c.id,
      name: c.courseName,
      code: c.courseCode,
    }));
  }, [rawCourses]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    records,
    stats,
    courses,
    filter,
    setFilter,
    isLoading,
    error,
    refetch: fetchData,
  };
}
