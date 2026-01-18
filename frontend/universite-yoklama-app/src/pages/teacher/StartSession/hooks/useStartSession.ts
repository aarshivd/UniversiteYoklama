import { useState, useEffect, useCallback, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { coursesApi, classroomsApi, attendanceApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import type { Course } from '@/types/course.types';
import type { Classroom } from '@/types/classroom.types';
import {
  startSessionSchema,
  defaultFormValues,
  type StartSessionFormData,
  type CourseWithSchedule,
} from '../types';

interface UseStartSessionResult {
  // Form
  form: ReturnType<typeof useForm<StartSessionFormData>>;

  // Data
  courses: CourseWithSchedule[];
  classrooms: Classroom[];
  selectedCourse: CourseWithSchedule | null;
  selectedClassroom: Classroom | null;

  // Loading states
  isLoadingCourses: boolean;
  isLoadingClassrooms: boolean;
  isSubmitting: boolean;

  // Error
  error: string | null;

  // Actions
  handleSubmit: (data: StartSessionFormData) => Promise<void>;
  handleCourseChange: (courseId: number) => void;
  handleClassroomChange: (classroomId: number) => void;

  // Modal
  isConfirmModalOpen: boolean;
  setIsConfirmModalOpen: (open: boolean) => void;
  pendingFormData: StartSessionFormData | null;
  confirmAndSubmit: () => Promise<void>;
}

export function useStartSession(teacherId: number | undefined): UseStartSessionResult {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // State
  const [courses, setCourses] = useState<Course[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [isLoadingCourses, setIsLoadingCourses] = useState(true);
  const [isLoadingClassrooms, setIsLoadingClassrooms] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [pendingFormData, setPendingFormData] = useState<StartSessionFormData | null>(null);

  // Form setup
  const form = useForm<StartSessionFormData>({
    resolver: zodResolver(startSessionSchema),
    defaultValues: defaultFormValues,
  });

  const watchedCourseId = form.watch('courseId');
  const watchedClassroomId = form.watch('classroomId');

  // Get today's day of week (0 = Sunday, 1 = Monday, etc.)
  const today = new Date().getDay();

  // Enrich courses with today's schedule info
  const coursesWithSchedule = useMemo<CourseWithSchedule[]>(() => {
    return courses.map(course => {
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
  }, [courses, today]);

  // Selected course
  const selectedCourse = useMemo(() => {
    return coursesWithSchedule.find(c => c.id === watchedCourseId) || null;
  }, [coursesWithSchedule, watchedCourseId]);

  // Selected classroom
  const selectedClassroom = useMemo(() => {
    return classrooms.find(c => c.id === watchedClassroomId) || null;
  }, [classrooms, watchedClassroomId]);

  // Fetch courses
  const fetchCourses = useCallback(async () => {
    if (!teacherId) return;

    try {
      setIsLoadingCourses(true);
      setError(null);
      const data = await coursesApi.getByTeacher(teacherId);
      setCourses(data);
    } catch (err) {
      console.error('Error fetching courses:', err);
      setError('Dersler yüklenemedi');
    } finally {
      setIsLoadingCourses(false);
    }
  }, [teacherId]);

  // Fetch classrooms
  const fetchClassrooms = useCallback(async () => {
    try {
      setIsLoadingClassrooms(true);
      const data = await classroomsApi.getAll();
      setClassrooms(data);
    } catch (err) {
      console.error('Error fetching classrooms:', err);
      setError('Derslikler yüklenemedi');
    } finally {
      setIsLoadingClassrooms(false);
    }
  }, []);

  // Initial data fetch
  useEffect(() => {
    fetchCourses();
    fetchClassrooms();
  }, [fetchCourses, fetchClassrooms]);

  // Handle URL params (pre-select course and classroom)
  useEffect(() => {
    const courseIdParam = searchParams.get('courseId');
    const classroomIdParam = searchParams.get('classroomId');

    if (courseIdParam) {
      const courseId = parseInt(courseIdParam, 10);
      if (!isNaN(courseId)) {
        form.setValue('courseId', courseId);
      }
    }

    if (classroomIdParam) {
      const classroomId = parseInt(classroomIdParam, 10);
      if (!isNaN(classroomId)) {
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
  const handleSubmit = useCallback(async (data: StartSessionFormData) => {
    setPendingFormData(data);
    setIsConfirmModalOpen(true);
  }, []);

  // Confirm and actually submit
  const confirmAndSubmit = useCallback(async () => {
    if (!pendingFormData) return;

    try {
      setIsSubmitting(true);
      setError(null);

      const response = await attendanceApi.startSession({
        courseId: pendingFormData.courseId,
        classroomId: pendingFormData.classroomId,
        validityDurationMinutes: pendingFormData.validityDuration,
      });

      toast.success('Yoklama oturumu başlatıldı!');
      setIsConfirmModalOpen(false);

      // Navigate to active session page
      navigate(`/teacher/active-session/${response.id}`);
    } catch (err: any) {
      console.error('Error starting session:', err);
      const message = err.response?.data?.message || 'Oturum başlatılamadı';
      setError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }, [pendingFormData, navigate]);

  return {
    form,
    courses: coursesWithSchedule,
    classrooms,
    selectedCourse,
    selectedClassroom,
    isLoadingCourses,
    isLoadingClassrooms,
    isSubmitting,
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
