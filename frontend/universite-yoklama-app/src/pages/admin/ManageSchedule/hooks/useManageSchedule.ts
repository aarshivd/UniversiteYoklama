import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { coursesApi, classroomsApi, usersApi, sessionOverridesApi } from '@/services/api';
import { examApi } from '@/services/api/examApi';
import type { SessionOverrideListItem } from '@/services/api/sessionOverridesApi';
import type { Course, SessionTemplate, SingleSession, SessionType } from '@/types/course.types';
import type { ScheduleFilters, CalendarSession } from '../types';
import { useCurrentSemester } from '@/hooks/useSemesters';
import { isWeekExamWeek, type ExamWeekInfo } from '@/utils/examWeek';
import { EXAM_TYPE_LABELS } from '@/types/exam.types';
import { formatTime } from '@/utils/formatters';
import type { ExamType } from '@/types/exam.types';
import { getDay, parseISO, addDays, isWithinInterval, format, startOfWeek } from 'date-fns';

const NO_EXAM_WEEK: ExamWeekInfo = { isExamWeek: false, examType: null, examTypeLabel: null };

export function useManageSchedule(filters: ScheduleFilters = {}, weekStartDate?: Date) {
  const { courseId, teacherId, classroomId, sessionType } = filters;

  const { currentSemester } = useCurrentSemester();

  const { data: coursesPage, isLoading: loadingCourses, error: coursesError, refetch: refetchCourses } = useQuery({
    queryKey: ['all-courses-schedule'],
    queryFn: () => coursesApi.getAll({ pageSize: 1000 }),
    staleTime: 60000,
  });
  const courses = coursesPage?.items ?? [];

  const { data: classrooms = [], isLoading: loadingClassrooms, error: classroomsError } = useQuery({
    queryKey: ['all-classrooms-schedule'],
    queryFn: () => classroomsApi.getAll(),
    staleTime: 60000,
  });

  const { data: teachers = [], isLoading: loadingTeachers, error: teachersError } = useQuery({
    queryKey: ['all-teachers-schedule'],
    queryFn: async () => {
      const res = await usersApi.getTeachers({ pageSize: 1000 });
      return res.items;
    },
    staleTime: 60000,
  });

  const weekEnd = weekStartDate ? addDays(weekStartDate, 6) : undefined;
  const startDateStr = weekStartDate ? format(weekStartDate, 'yyyy-MM-dd') : undefined;
  const endDateStr = weekEnd ? format(weekEnd, 'yyyy-MM-dd') : undefined;

  const { data: overrides = [], isLoading: loadingOverrides, error: overridesError, refetch: refetchOverrides } = useQuery({
    queryKey: ['session-overrides', startDateStr, endDateStr],
    queryFn: () => sessionOverridesApi.getAll({
      startDate: startDateStr,
      endDate: endDateStr,
      isActive: true,
    }),
    enabled: !!weekStartDate,
    staleTime: 30000,
  });

  const { data: examSessions = [], isLoading: loadingExams, error: examsError } = useQuery({
    queryKey: ['schedule-exam-sessions', currentSemester?.id],
    queryFn: () => examApi.getExams(currentSemester!.id),
    enabled: !!currentSemester?.id,
    staleTime: 60000,
  });

  const examWeekInfo = useMemo<ExamWeekInfo>(() => {
    if (!weekStartDate) return NO_EXAM_WEEK;
    const end = addDays(weekStartDate, 6);
    return isWeekExamWeek(weekStartDate, end, currentSemester);
  }, [weekStartDate?.getTime(), currentSemester?.id]);

  const isWeekWithinSemester = useMemo(() => {
    if (!currentSemester?.startDate || !currentSemester?.endDate || !weekStartDate) return false;
    const semStartWeek = startOfWeek(new Date(currentSemester.startDate), { weekStartsOn: 1 });
    const semEndWeek = startOfWeek(new Date(currentSemester.endDate), { weekStartsOn: 1 });
    return weekStartDate >= semStartWeek && weekStartDate <= semEndWeek;
  }, [currentSemester?.id, weekStartDate?.getTime()]);

  const calendarSessions: CalendarSession[] = !isWeekWithinSemester ? [] : courses.flatMap((course: Course) => {
    const sessions: CalendarSession[] = [];

    const templates: SessionTemplate[] = course.sessionTemplates || [];
    templates.forEach((t: SessionTemplate) => {
      const matchingOverride = overrides.find(
        (o: SessionOverrideListItem) => o.sessionTemplateId === t.id
      );

      if (matchingOverride) {
        const overrideClassroomId = matchingOverride.overrideClassroomId ?? t.classroomId;
        const overrideClassroom = classrooms.find((c) => c.id === overrideClassroomId);

        sessions.push({
          id: `template_${t.id || Math.random()}`,
          templateId: t.id,
          courseId: course.id,
          courseCode: course.courseCode,
          courseName: course.courseName,
          teacherId: matchingOverride.overrideTeacherId ?? course.teacherId,
          teacherName: matchingOverride.overrideTeacherId
            ? (teachers.find((te) => te.id === matchingOverride.overrideTeacherId)?.fullName || course.teacherName)
            : course.teacherName,
          classroomId: overrideClassroomId,
          classroomName: overrideClassroom?.name || t.classroomName || '',
          buildingName: overrideClassroom?.buildingName || t.buildingName || '',
          dayOfWeek: t.dayOfWeek,
          startTime: matchingOverride.overrideStartTime || t.startTime,
          endTime: matchingOverride.overrideEndTime || t.endTime,
          sessionType: t.sessionType,
          isOneTime: false,
          hasOverride: true,
          overrideId: matchingOverride.id,
          isCancelled: matchingOverride.isCancelled,
        });
      } else {
        sessions.push({
          id: `template_${t.id || Math.random()}`,
          templateId: t.id,
          courseId: course.id,
          courseCode: course.courseCode,
          courseName: course.courseName,
          teacherId: course.teacherId,
          teacherName: course.teacherName,
          classroomId: t.classroomId,
          classroomName: t.classroomName || classrooms.find((c) => c.id === t.classroomId)?.name || '',
          buildingName: t.buildingName || classrooms.find((c) => c.id === t.classroomId)?.buildingName || '',
          dayOfWeek: t.dayOfWeek,
          startTime: t.startTime,
          endTime: t.endTime,
          sessionType: t.sessionType,
          isOneTime: false,
        });
      }
    });

    const singleSessions: SingleSession[] = course.singleSessions || [];
    singleSessions.forEach((s: SingleSession) => {
      const sessionDate = s.startDateTime.split('T')[0];
      const dayOfWeek = getDay(parseISO(s.startDateTime));

      if (weekStartDate && weekEnd) {
        const sDate = parseISO(sessionDate ?? '');
        if (!isWithinInterval(sDate, { start: weekStartDate, end: weekEnd })) {
          return;
        }
      }

      const startTime = s.startDateTime.split('T')[1]?.slice(0, 5) || '00:00';
      const endTime = s.endDateTime.split('T')[1]?.slice(0, 5) || '00:00';

      sessions.push({
        id: `single_${s.id}`,
        singleSessionId: s.id,
        courseId: course.id,
        courseCode: course.courseCode,
        courseName: course.courseName,
        teacherId: s.teacherId || course.teacherId,
        teacherName: s.teacherName || course.teacherName || '',
        classroomId: s.classroomId,
        classroomName: s.classroomName || '',
        buildingName: s.buildingName || '',
        dayOfWeek,
        startTime,
        endTime,
        sessionType: s.sessionType,
        isOneTime: true,
        date: sessionDate,
        notes: s.notes,
      });
    });

    return sessions;
  });

  const examCalendarSessions: CalendarSession[] = examSessions
    .filter((exam) => {
      if (!weekStartDate || !weekEnd) return false;
      const examDate = parseISO(exam.startDateTime);
      return isWithinInterval(examDate, { start: weekStartDate, end: weekEnd });
    })
    .map((exam) => ({
      id: `exam_${exam.id}`,
      examSessionId: exam.id,
      courseId: exam.courseId,
      courseCode: exam.courseCode,
      courseName: exam.courseName,
      teacherId: exam.teacherId,
      teacherName: exam.teacherName,
      classroomId: exam.classroomId,
      classroomName: exam.classroomName,
      buildingName: exam.buildingName,
      dayOfWeek: getDay(parseISO(exam.startDateTime)),
      startTime: formatTime(exam.startDateTime) || exam.startTime || '',
      endTime: formatTime(exam.endDateTime) || exam.endTime || '',
      sessionType: 'Theoretical' as SessionType,
      isExam: true,
      examType: exam.examType as ExamType,
      examTypeName: EXAM_TYPE_LABELS[exam.examType as ExamType],
    }));

  const allSessions = examWeekInfo.isExamWeek
    ? examCalendarSessions
    : calendarSessions;

  const filteredSessions = allSessions.filter((session) => {
    if (courseId && session.courseId !== courseId) return false;
    if (teacherId && session.teacherId !== teacherId) return false;
    if (classroomId && session.classroomId !== classroomId) return false;
    if (sessionType && !session.isExam && session.sessionType !== sessionType) return false;
    return true;
  });

  const error = coursesError?.message || classroomsError?.message || teachersError?.message || overridesError?.message || examsError?.message || null;

  const refetch = async () => {
    await Promise.all([refetchCourses(), refetchOverrides()]);
  };

  return {
    sessions: filteredSessions,
    courses,
    classrooms,
    teachers,
    isLoading: loadingCourses || loadingClassrooms || loadingTeachers || loadingOverrides || loadingExams,
    error,
    refetch,
    examWeekInfo,
  };
}

