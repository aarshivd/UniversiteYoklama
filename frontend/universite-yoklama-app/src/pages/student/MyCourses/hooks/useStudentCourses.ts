import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { coursesApi, examApi } from '@/services/api';
import { useCurrentSemester } from '@/hooks/useSemesters';
import { handleApiError } from '@/utils/errorHandler';
import { getExamWeekInfo, type ExamWeekInfo } from '@/utils/examWeek';
import { EXAM_TYPE_LABELS } from '@/types/exam.types';
import type { ExamSession } from '@/types/exam.types';
import type { StudentCourse, StudentCalendarSession } from '../types';

interface UseStudentCoursesResult {
  courses: StudentCourse[];
  calendarSessions: StudentCalendarSession[];
  exams: ExamSession[];
  examCalendarSessions: StudentCalendarSession[];
  examWeekInfo: ExamWeekInfo;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

function getDayName(dayOfWeek: number): string {
  const days = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  return days[dayOfWeek] || '';
}

function getDayShortName(dayOfWeek: number): string {
  const days = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  return days[dayOfWeek] || '';
}

export function useStudentCourses(studentId: number | undefined): UseStudentCoursesResult {
  const { currentSemester } = useCurrentSemester();

  const {
    data: rawCourses = [],
    isLoading: coursesLoading,
    error: coursesError,
    refetch: refetchCourses,
  } = useQuery({
    queryKey: ['student-courses', studentId],
    queryFn: () => coursesApi.getByStudent(studentId!),
    enabled: !!studentId,
    staleTime: 30000,
  });

  const {
    data: allExams = [],
    isLoading: examsLoading,
  } = useQuery({
    queryKey: ['student-exams', currentSemester?.id],
    queryFn: () => examApi.getExams(currentSemester!.id),
    enabled: !!currentSemester?.id,
    staleTime: 30000,
  });

  const courses = useMemo<StudentCourse[]>(() => {
    const mapped = rawCourses.map(course => {
      const templates = course.sessionTemplates || [];

      // Build schedule summary (unique days, sorted Mon-Sat-Sun)
      const daySet = new Set(templates.map(t => t.dayOfWeek));
      const sortedDays = [...daySet].sort((a, b) => {
        const aOrder = a === 0 ? 7 : a;
        const bOrder = b === 0 ? 7 : b;
        return aOrder - bOrder;
      });
      const scheduleSummary = sortedDays.map(d => getDayShortName(d)).join(', ');

      return {
        courseId: course.id,
        courseCode: course.courseCode,
        courseName: course.courseName,
        courseType: course.courseType,
        teacherId: course.teacherId,
        teacherName: course.teacherName || '',
        departmentName: course.departmentName,
        totalSessionCount: templates.length,
        scheduleSummary,
        schedule: templates.map(template => ({
          dayOfWeek: template.dayOfWeek,
          dayName: getDayName(template.dayOfWeek),
          startTime: template.startTime,
          endTime: template.endTime,
          classroomName: template.classroomName || '',
          buildingName: template.buildingName || '',
          sessionType: template.sessionType,
        })),
        singleSessions: course.singleSessions || [],
      };
    });

    // Sort chronologically by earliest schedule day/time
    mapped.sort((a, b) => {
      const aFirst = a.schedule?.[0];
      const bFirst = b.schedule?.[0];
      if (!aFirst) return 1;
      if (!bFirst) return -1;
      const aDow = aFirst.dayOfWeek === 0 ? 7 : aFirst.dayOfWeek;
      const bDow = bFirst.dayOfWeek === 0 ? 7 : bFirst.dayOfWeek;
      if (aDow !== bDow) return aDow - bDow;
      return aFirst.startTime.localeCompare(bFirst.startTime);
    });

    return mapped;
  }, [rawCourses]);

  // Filter exams to student's enrolled courses
  const exams = useMemo(() => {
    if (!allExams.length || !courses.length) return [];
    const courseIds = new Set(courses.map(c => c.courseId));
    return allExams.filter(exam => courseIds.has(exam.courseId));
  }, [allExams, courses]);

  // Build calendar sessions from courses
  const calendarSessions = useMemo<StudentCalendarSession[]>(() => {
    const sessions: StudentCalendarSession[] = [];
    courses.forEach(course => {
      // Weekly template sessions
      course.schedule?.forEach((item, index) => {
        sessions.push({
          id: `weekly-${course.courseId}-${index}`,
          courseId: course.courseId,
          courseCode: course.courseCode,
          courseName: course.courseName,
          teacherName: course.teacherName,
          classroomName: item.classroomName,
          buildingName: item.buildingName,
          dayOfWeek: item.dayOfWeek,
          startTime: item.startTime,
          endTime: item.endTime,
          sessionType: item.sessionType,
        });
      });
      // Single sessions (non-past only)
      course.singleSessions?.filter(ss => ss.isActive && !ss.isPast).forEach(ss => {
        const dayOfWeek = ss.dayOfWeek ?? new Date(ss.startDateTime).getDay();
        sessions.push({
          id: `single-${ss.id}`,
          courseId: course.courseId,
          courseCode: course.courseCode,
          courseName: course.courseName,
          teacherName: course.teacherName,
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

  // Build exam calendar sessions
  const examCalendarSessions = useMemo<StudentCalendarSession[]>(() => {
    return exams.map(exam => {
      const examDate = new Date(exam.startDateTime);
      return {
        id: `exam-${exam.id}`,
        courseId: exam.courseId,
        courseCode: exam.courseCode,
        courseName: exam.courseName,
        teacherName: exam.teacherName || '',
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

  // Exam week info for today
  const examWeekInfo = useMemo<ExamWeekInfo>(() => {
    return getExamWeekInfo(new Date(), currentSemester);
  }, [currentSemester]);

  const error = coursesError
    ? (handleApiError(coursesError, { showToast: false }) || 'Dersler yüklenemedi')
    : null;

  return {
    courses,
    calendarSessions,
    exams,
    examCalendarSessions,
    examWeekInfo,
    isLoading: coursesLoading || examsLoading,
    error,
    refetch: () => { refetchCourses(); },
  };
}
