import { getNow } from '@/utils/timeUtils';
import { useState, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { coursesApi, attendanceApi, reportsApi, examApi } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { handleApiError } from '@/utils/errorHandler';
import { getExamWeekInfo, type ExamWeekInfo } from '@/utils/examWeek';
import type { Semester } from '@/types/semester.types';
import { EXAM_TYPE_LABELS } from '@/types/exam.types';
import type { ExamSession } from '@/types/exam.types';
import type { Course } from '@/types/course.types';
import type {
  TeacherCourse,
  TeacherCourseStatus,
  TeacherCalendarSession,
  CourseFilters,
  CourseStatsSummary,
  FilterStatus,
} from '../types';

interface UseTeacherCoursesResult {
  readonly courses: readonly TeacherCourse[];
  readonly filteredCourses: readonly TeacherCourse[];
  readonly calendarSessions: readonly TeacherCalendarSession[];
  readonly exams: ExamSession[];
  readonly examCalendarSessions: readonly TeacherCalendarSession[];
  readonly examWeekInfo: ExamWeekInfo;
  readonly summary: CourseStatsSummary;
  readonly filters: CourseFilters;
  readonly setFilters: React.Dispatch<React.SetStateAction<CourseFilters>>;
  readonly setSearchQuery: (query: string) => void;
  readonly setStatusFilter: (status: FilterStatus) => void;
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly refetch: () => void;
}

const defaultFilters: CourseFilters = {
  search: '',
  status: 'all',
  courseType: 'all',
  sortBy: 'name',
  sortOrder: 'asc',
};

export function useTeacherCourses(teacherId: number | undefined, selectedSemesterId: number | null, selectedSemester: Semester | null): UseTeacherCoursesResult {
  const [filters, setFilters] = useState<CourseFilters>(defaultFilters);
  const { user } = useAuth();

  const {
    data: rawCourses = [],
    isLoading: coursesLoading,
    error: coursesError,
    refetch: refetchCourses,
  } = useQuery({
    queryKey: ['teacher-courses', teacherId, selectedSemesterId],
    queryFn: () => coursesApi.getByTeacher(teacherId!, selectedSemesterId ?? undefined),
    enabled: !!teacherId,
    staleTime: 30000,
  });

  const {
    data: courseStatuses = [],
    isLoading: statusLoading,
  } = useQuery({
    queryKey: ['teacher-courses-status', teacherId, selectedSemesterId],
    queryFn: () => attendanceApi.getTeacherCoursesStatus(teacherId!, selectedSemesterId ?? undefined),
    enabled: !!teacherId,
    staleTime: 30000,
  });

  const {
    data: courseReports = [],
  } = useQuery({
    queryKey: ['teacher-all-courses-report', teacherId],
    queryFn: () => reportsApi.getTeacherAllCoursesReport(teacherId!),
    enabled: !!teacherId,
    staleTime: 60000,
  });

  const courses = useMemo<TeacherCourse[]>(() => {
    return rawCourses.map((course: Course) => {
      const status = courseStatuses.find((s: TeacherCourseStatus) => s.courseId === course.id);
      const report = courseReports.find((r) => r.courseId === course.id);

      return {
        ...course,
        hasActiveSession: status?.hasActiveSession ?? false,
        activeSessionId: status?.activeSessionId,
        todaySessionCount: status?.todaySessionCount ?? 0,
        completedSessionCount: status?.completedSessionCount ?? 0,
        averageAttendance: report?.averageAttendanceRate ?? 0,
        riskStudentsCount: report?.studentsAtRisk ?? 0,
        totalSessionCount: course.totalSessionCount || report?.totalSessions || 0,
        lastSessionDate: undefined,
        nextSessionDate: undefined,
      };
    });
  }, [rawCourses, courseStatuses, courseReports]);

  const calendarSessions = useMemo<TeacherCalendarSession[]>(() => {
    const sessions: TeacherCalendarSession[] = [];

    courses.forEach((course) => {
      course.sessionTemplates?.forEach((item, index) => {
        sessions.push({
          id: `weekly-${course.id}-${index}`,
          courseId: course.id,
          courseCode: course.courseCode,
          courseName: course.courseName,
          studentCount: course.studentCount,
          classroomName: item.classroomName || '',
          buildingName: item.buildingName || '',
          dayOfWeek: item.dayOfWeek,
          startTime: item.startTime,
          endTime: item.endTime,
          sessionType: item.sessionType,
        });
      });

      course.singleSessions
        ?.filter((ss) => ss.isActive && !ss.isPast)
        .forEach((ss) => {
          const dayOfWeek = ss.dayOfWeek ?? new Date(ss.startDateTime).getDay();
          sessions.push({
            id: `single-${ss.id}`,
            courseId: course.id,
            courseCode: course.courseCode,
            courseName: course.courseName,
            studentCount: course.studentCount,
            classroomName: ss.classroomName || '',
            buildingName: ss.buildingName || '',
            dayOfWeek,
            startTime: ss.startTime || ss.startDateTime?.split('T')[1]?.slice(0, 5) || '',
            endTime: ss.endTime || ss.endDateTime?.split('T')[1]?.slice(0, 5) || '',
            sessionType: ss.sessionType,
            isOneTime: true,
            date: ss.date || ss.startDateTime?.split('T')[0],
            notes: ss.notes,
          });
        });
    });

    return sessions;
  }, [courses]);

  const {
    data: allExams = [],
    isLoading: examsLoading,
  } = useQuery({
    queryKey: ['teacher-exams', selectedSemesterId],
    queryFn: () => examApi.getExams(selectedSemesterId!),
    enabled: !!selectedSemesterId,
    staleTime: 30000,
  });

  const exams = useMemo(() => {
    if (!allExams.length) return [];
    return allExams.filter(exam => exam.teacherId === user?.id);
  }, [allExams, user?.id]);

  const examCalendarSessions = useMemo<TeacherCalendarSession[]>(() => {
    return exams.map(exam => {
      const examDate = new Date(exam.startDateTime);
      return {
        id: `exam-${exam.id}`,
        courseId: exam.courseId,
        courseCode: exam.courseCode,
        courseName: exam.courseName,
        studentCount: 0,
        classroomName: exam.classroomName || '',
        buildingName: exam.buildingName || '',
        dayOfWeek: examDate.getDay(),
        startTime: exam.startTime || exam.startDateTime?.split('T')[1]?.slice(0, 5) || '',
        endTime: exam.endTime || exam.endDateTime?.split('T')[1]?.slice(0, 5) || '',
        sessionType: 'Exam',
        isExam: true,
        examType: exam.examType,
        examTypeLabel: EXAM_TYPE_LABELS[exam.examType],
        isOneTime: true,
        date: exam.date || exam.startDateTime?.split('T')[0],
      };
    });
  }, [exams]);

  const examWeekInfo = useMemo<ExamWeekInfo>(() => {
    return getExamWeekInfo(getNow(), selectedSemester ?? undefined);
  }, [selectedSemester]);

  const filteredCourses = useMemo<TeacherCourse[]>(() => {
    let result = [...courses];

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      result = result.filter(
        (course) =>
          course.courseName.toLowerCase().includes(searchLower) ||
          course.courseCode.toLowerCase().includes(searchLower)
      );
    }

    if (filters.status === 'active') {
      result = result.filter((course) => course.isActive);
    } else if (filters.status === 'risk') {
      result = result.filter((course) => course.riskStudentsCount > 0);
    }

    if (filters.courseType !== 'all') {
      result = result.filter((course) => course.courseType === filters.courseType);
    }

    result.sort((a, b) => {
      let comparison = 0;

      switch (filters.sortBy) {
        case 'name':
          comparison = a.courseName.localeCompare(b.courseName);
          break;
        case 'code':
          comparison = a.courseCode.localeCompare(b.courseCode);
          break;
        case 'students':
          comparison = a.studentCount - b.studentCount;
          break;
        case 'attendance':
          comparison = a.averageAttendance - b.averageAttendance;
          break;
        default:
          comparison = 0;
      }

      return filters.sortOrder === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [courses, filters]);

  const summary = useMemo<CourseStatsSummary>(() => {
    const activeCourses = courses.filter((c) => c.isActive);
    const totalStudents = courses.reduce((sum, c) => sum + c.studentCount, 0);
    const coursesWithRisk = courses.filter((c) => c.riskStudentsCount > 0).length;
    const totalAttendance = courses.reduce((sum, c) => sum + c.averageAttendance, 0);
    const averageAttendance = courses.length > 0 ? totalAttendance / courses.length : 0;

    return {
      totalCourses: courses.length,
      totalStudents,
      activeCourses: activeCourses.length,
      coursesWithRisk,
      averageAttendance,
    };
  }, [courses]);

  const setSearchQuery = useCallback((query: string) => {
    setFilters((prev) => ({ ...prev, search: query }));
  }, []);

  const setStatusFilter = useCallback((status: FilterStatus) => {
    setFilters((prev) => ({ ...prev, status }));
  }, []);

  const error = coursesError
    ? handleApiError(coursesError, {
        showToast: false,
        defaultMessage: 'Dersler yüklenemedi',
      })
    : null;

  const isLoading = coursesLoading || statusLoading || examsLoading;

  return {
    courses,
    filteredCourses,
    calendarSessions,
    exams,
    examCalendarSessions,
    examWeekInfo,
    summary,
    filters,
    setFilters,
    setSearchQuery,
    setStatusFilter,
    isLoading,
    error,
    refetch: () => {
      refetchCourses();
    },
  };
}

