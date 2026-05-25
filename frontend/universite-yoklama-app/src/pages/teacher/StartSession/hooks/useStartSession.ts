import { getNow } from '@/utils/timeUtils';
import { useState, useCallback, useMemo, useEffect } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { coursesApi, classroomsApi, attendanceApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { handleApiError } from '@/utils/errorHandler';
import type { Classroom } from '@/types/classroom.types';
import {
  startSessionSchema,
  defaultFormValues,
  type StartSessionFormData,
  type CourseWithSchedule,
} from '../types';

interface UseStartSessionResult {
  readonly form: UseFormReturn<StartSessionFormData>;

  readonly courses: readonly CourseWithSchedule[];
  readonly classrooms: readonly Classroom[];
  readonly selectedCourse: CourseWithSchedule | null;
  readonly selectedClassroom: Classroom | null;

  readonly isLoadingCourses: boolean;
  readonly isLoadingClassrooms: boolean;
  readonly isSubmitting: boolean;

  readonly error: string | null;

  readonly handleSubmit: (data: StartSessionFormData) => void;
  readonly handleCourseChange: (courseId: number) => void;
  readonly handleClassroomChange: (classroomId: number) => void;

  readonly isConfirmModalOpen: boolean;
  readonly setIsConfirmModalOpen: (open: boolean) => void;
  readonly pendingFormData: StartSessionFormData | null;
  readonly confirmAndSubmit: () => void;
}

export function useStartSession(teacherId: number | undefined): UseStartSessionResult {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [pendingFormData, setPendingFormData] = useState<StartSessionFormData | null>(null);

  const form = useForm<StartSessionFormData>({
    resolver: zodResolver(startSessionSchema) as any,
    defaultValues: defaultFormValues,
  });

  const watchedCourseId = form.watch('courseId');
  const watchedClassroomId = form.watch('classroomId');

  const today = getNow().getDay();

  const {
    data: rawCourses = [],
    isLoading: isLoadingCourses,
    error: coursesError,
  } = useQuery({
    queryKey: ['teacher-courses', teacherId],
    queryFn: () => coursesApi.getByTeacher(teacherId!),
    enabled: !!teacherId,
    staleTime: 60000,
  });

  const {
    data: classrooms = [],
    isLoading: isLoadingClassrooms,
    error: classroomsError,
  } = useQuery({
    queryKey: ['classrooms'],
    queryFn: () => classroomsApi.getAll(),
    staleTime: 300000,
  });

  const startSessionMutation = useMutation({
    mutationFn: (dto: { courseId: number; classroomId: number; validityDurationMinutes: number }) =>
      attendanceApi.startSession(dto),
    onSuccess: (session) => {
      toast.success('Yoklama oturumu başlatıldı!');
      setIsConfirmModalOpen(false);
      navigate(`/teacher/active-session/${session.id}`);
    },
    onError: (err) => {
      handleApiError(err, { defaultMessage: 'Oturum başlatılamadı' });
    },
  });

  const coursesWithSchedule = useMemo<CourseWithSchedule[]>(() => {
    return rawCourses.map(course => {
      const todaySession = course.sessionTemplates?.find(
        session => session.dayOfWeek === today
      );
      return {
        ...course,
        todaySession,
        isToday: !!todaySession,
      };
    }).sort((a, b) => {
      if (a.isToday && !b.isToday) return -1;
      if (!a.isToday && b.isToday) return 1;
      return a.courseName.localeCompare(b.courseName);
    });
  }, [rawCourses, today]);

  const error = useMemo(() => {
    if (coursesError) {
      return handleApiError(coursesError, { showToast: false, defaultMessage: 'Dersler yüklenemedi' });
    }
    if (classroomsError) {
      return handleApiError(classroomsError, { showToast: false, defaultMessage: 'Derslikler yüklenemedi' });
    }
    return null;
  }, [coursesError, classroomsError]);

  const selectedCourse = useMemo(() => {
    return coursesWithSchedule.find(c => c.id === watchedCourseId) || null;
  }, [coursesWithSchedule, watchedCourseId]);

  const selectedClassroom = useMemo(() => {
    return classrooms.find(c => c.id === watchedClassroomId) || null;
  }, [classrooms, watchedClassroomId]);

  useEffect(() => {
    const courseIdParam = searchParams.get('courseId');
    const classroomIdParam = searchParams.get('classroomId');

    if (courseIdParam) {
      const courseId = Number.parseInt(courseIdParam, 10);
      if (!Number.isNaN(courseId)) {
        form.setValue('courseId', courseId);
      }
    }

    if (classroomIdParam) {
      const classroomId = Number.parseInt(classroomIdParam, 10);
      if (!Number.isNaN(classroomId)) {
        form.setValue('classroomId', classroomId);
      }
    }
  }, [searchParams, form]);

  const handleCourseChange = useCallback((courseId: number) => {
    form.setValue('courseId', courseId);

    const course = coursesWithSchedule.find(c => c.id === courseId);
    if (course?.todaySession?.classroomId) {
      form.setValue('classroomId', course.todaySession.classroomId);

      if (course.todaySession.sessionType) {
        form.setValue('sessionType', course.todaySession.sessionType as 'Theoretical' | 'Practical');
      }
    }
  }, [form, coursesWithSchedule]);

  const handleClassroomChange = useCallback((classroomId: number) => {
    form.setValue('classroomId', classroomId);
  }, [form]);

  const handleSubmit = useCallback((data: StartSessionFormData) => {
    setPendingFormData(data);
    setIsConfirmModalOpen(true);
  }, []);

  const confirmAndSubmit = useCallback(() => {
    if (!pendingFormData) return;

    startSessionMutation.mutate({
      courseId: pendingFormData.courseId,
      classroomId: pendingFormData.classroomId,
      validityDurationMinutes: pendingFormData.validityDuration,
    });
  }, [pendingFormData, startSessionMutation]);

  return {
    form: form as unknown as UseFormReturn<StartSessionFormData>,
    courses: coursesWithSchedule,
    classrooms,
    selectedCourse,
    selectedClassroom,
    isLoadingCourses,
    isLoadingClassrooms,
    isSubmitting: startSessionMutation.isPending,
    error,
    handleSubmit,
    handleCourseChange,
    handleClassroomChange,
    isConfirmModalOpen,
    setIsConfirmModalOpen,
    pendingFormData,
    confirmAndSubmit,
  };
}

