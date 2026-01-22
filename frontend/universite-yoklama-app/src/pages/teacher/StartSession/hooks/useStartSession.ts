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
  // Form
  readonly form: UseFormReturn<StartSessionFormData>;

  // Data
  readonly courses: readonly CourseWithSchedule[];
  readonly classrooms: readonly Classroom[];
  readonly selectedCourse: CourseWithSchedule | null;
  readonly selectedClassroom: Classroom | null;

  // Loading states
  readonly isLoadingCourses: boolean;
  readonly isLoadingClassrooms: boolean;
  readonly isSubmitting: boolean;

  // Error
  readonly error: string | null;

  // Actions
  readonly handleSubmit: (data: StartSessionFormData) => void;
  readonly handleCourseChange: (courseId: number) => void;
  readonly handleClassroomChange: (classroomId: number) => void;

  // Modal
  readonly isConfirmModalOpen: boolean;
  readonly setIsConfirmModalOpen: (open: boolean) => void;
  readonly pendingFormData: StartSessionFormData | null;
  readonly confirmAndSubmit: () => void;
}

export function useStartSession(teacherId: number | undefined): UseStartSessionResult {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Modal state
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [pendingFormData, setPendingFormData] = useState<StartSessionFormData | null>(null);

  // Form setup
  const form = useForm<StartSessionFormData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(startSessionSchema) as any,
    defaultValues: defaultFormValues,
  });

  const watchedCourseId = form.watch('courseId');
  const watchedClassroomId = form.watch('classroomId');

  // Get today's day of week (0 = Sunday, 1 = Monday, etc.)
  const today = new Date().getDay();

  // React Query - Courses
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

  // React Query - Classrooms
  const {
    data: classrooms = [],
    isLoading: isLoadingClassrooms,
    error: classroomsError,
  } = useQuery({
    queryKey: ['classrooms'],
    queryFn: () => classroomsApi.getAll(),
    staleTime: 300000,
  });

  // Mutation for starting session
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

  // Enrich courses with today's schedule info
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
      // Today's courses first
      if (a.isToday && !b.isToday) return -1;
      if (!a.isToday && b.isToday) return 1;
      return a.courseName.localeCompare(b.courseName);
    });
  }, [rawCourses, today]);

  // Error handling with handleApiError
  const error = useMemo(() => {
    if (coursesError) {
      return handleApiError(coursesError, { showToast: false, defaultMessage: 'Dersler yüklenemedi' });
    }
    if (classroomsError) {
      return handleApiError(classroomsError, { showToast: false, defaultMessage: 'Derslikler yüklenemedi' });
    }
    return null;
  }, [coursesError, classroomsError]);

  // Selected course
  const selectedCourse = useMemo(() => {
    return coursesWithSchedule.find(c => c.id === watchedCourseId) || null;
  }, [coursesWithSchedule, watchedCourseId]);

  // Selected classroom
  const selectedClassroom = useMemo(() => {
    return classrooms.find(c => c.id === watchedClassroomId) || null;
  }, [classrooms, watchedClassroomId]);

  // Handle URL params (pre-select course and classroom)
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

  // Auto-fill classroom when course is selected (from schedule)
  const handleCourseChange = useCallback((courseId: number) => {
    form.setValue('courseId', courseId);

    const course = coursesWithSchedule.find(c => c.id === courseId);
    if (course?.todaySession?.classroomId) {
      form.setValue('classroomId', course.todaySession.classroomId);

      // Also set session type from schedule
      if (course.todaySession.sessionType) {
        form.setValue('sessionType', course.todaySession.sessionType as 'Theoretical' | 'Practical');
      }
    }
  }, [form, coursesWithSchedule]);

  // Handle classroom change
  const handleClassroomChange = useCallback((classroomId: number) => {
    form.setValue('classroomId', classroomId);
  }, [form]);

  // Handle form submission (opens confirm modal)
  const handleSubmit = useCallback((data: StartSessionFormData) => {
    setPendingFormData(data);
    setIsConfirmModalOpen(true);
  }, []);

  // Confirm and actually submit using mutation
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
