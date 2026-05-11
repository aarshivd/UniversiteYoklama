import { useState, useCallback, useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { examApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { useAuth } from '@/contexts/AuthContext';
import type {
  DraftExam,
  ScheduledExam,
  ExamLocalConflict,
  ExamPlannerState,
  ExamDateRange,
} from '../types';
import type {
  ExamType,
  ExamBatchValidationRequest,
  ExamBatchValidationResult,
  ExamBatchApplyResult,
  ExamBatchDraft,
  CourseExamStatus,
} from '@/types/exam.types';
import { detectExamConflicts, checkExamDropConflicts } from '../utils/examConflictDetection';


const getStorageKey = (userId: number | undefined, examType: ExamType) =>
  `dnd-exam-planner-${userId || 'unknown'}-${examType}`;


export const EXAM_TIME_SLOTS = Array.from({ length: 25 }, (_, i) => {
  const hour = Math.floor(i / 2) + 8;
  const minute = (i % 2) * 30;
  return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
});


export interface ExamDay {
  date: string;
  label: string;
  shortLabel: string;
  dayOfWeek: number;
}

export function generateExamDays(dateRange: ExamDateRange): ExamDay[] {
  const days: ExamDay[] = [];
  const start = new Date(dateRange.startDate);
  const end = new Date(dateRange.endDate);
  const dayNames = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

  const current = new Date(start);
  while (current <= end) {
    const dateStr = current.toISOString().split('T')[0]!;
    const dayOfWeek = current.getDay();
    days.push({
      date: dateStr,
      label: `${current.getDate()} ${current.toLocaleDateString('tr-TR', { month: 'short' })} ${dayNames[dayOfWeek]}`,
      shortLabel: `${current.getDate().toString().padStart(2, '0')}/${(current.getMonth() + 1).toString().padStart(2, '0')}`,
      dayOfWeek,
    });
    current.setDate(current.getDate() + 1);
  }

  return days;
}


export function useExamDnDSchedule(
  semesterId: number | undefined,
  examType: ExamType,
  examDateRange: ExamDateRange | null
) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [isEditMode, setIsEditMode] = useState(() => {
    try {
      const stored = localStorage.getItem(getStorageKey(user?.id, examType));
      if (stored) {
        const parsed = JSON.parse(stored);
        return !!parsed.isEditMode;
      }
    } catch {  }
    return false;
  });

  const [state, setState] = useState<ExamPlannerState>(() => {
    try {
      const stored = localStorage.getItem(getStorageKey(user?.id, examType));
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.isEditMode && parsed.draftExams?.length > 0) {
          return {
            targetSemesterId: parsed.targetSemesterId || null,
            activeExamType: examType,
            courseExamStatuses: [],
            draftExams: parsed.draftExams || [],
            scheduledExams: parsed.scheduledExams || [],
            conflicts: parsed.conflicts || [],
            validationResult: null,
            isValidating: false,
            isApplying: false,
            isDirty: parsed.isDirty || false,
          };
        }
      }
    } catch {  }
    return {
      targetSemesterId: semesterId || null,
      activeExamType: examType,
      courseExamStatuses: [],
      draftExams: [],
      scheduledExams: [],
      conflicts: [],
      validationResult: null,
      isValidating: false,
      isApplying: false,
      isDirty: false,
    };
  });

  useEffect(() => {
    setState((prev) => ({
      ...prev,
      targetSemesterId: semesterId || null,
      activeExamType: examType,
    }));
  }, [semesterId, examType]);

  useEffect(() => {
    try {
      if (!state.targetSemesterId) {
        localStorage.removeItem(getStorageKey(user?.id, examType));
        return;
      }
      if (isEditMode) {
        const { validationResult, isValidating, isApplying, courseExamStatuses, ...persistable } = state;
        localStorage.setItem(
          getStorageKey(user?.id, examType),
          JSON.stringify({ ...persistable, isEditMode: true })
        );
      } else {
        localStorage.setItem(
          getStorageKey(user?.id, examType),
          JSON.stringify({ targetSemesterId: state.targetSemesterId })
        );
      }
    } catch {  }
  }, [state, isEditMode, user?.id, examType]);

  const {
    data: courseStatuses = [],
    isLoading: isLoadingStatuses,
  } = useQuery({
    queryKey: ['course-exam-statuses-dnd', semesterId],
    queryFn: () => examApi.getCourseExamStatuses(semesterId!),
    enabled: !!semesterId,
    staleTime: 30_000,
  });

  const [isLoadingExisting, setIsLoadingExisting] = useState(false);

  const loadExamsFromApi = useCallback(
    (sid: number, eType: ExamType, showToast: boolean) => {
      setIsLoadingExisting(true);

      return examApi
        .getExams(sid, eType)
        .then((exams) => {
          if (!exams || exams.length === 0) {
            setIsLoadingExisting(false);
            setState((prev) => ({
              ...prev,
              draftExams: [],
              scheduledExams: [],
              conflicts: [],
              isDirty: false,
              validationResult: null,
            }));
            return;
          }

          const scheduledExams: ScheduledExam[] = exams.map((exam) => ({
            tempId: `existing-${exam.id}`,
            courseId: exam.courseId,
            courseName: exam.courseName,
            courseCode: exam.courseCode,
            teacherId: exam.teacherId,
            teacherName: exam.teacherName,
            classroomId: exam.classroomId,
            classroomName: exam.classroomName,
            buildingName: exam.buildingName,
            startDateTime: exam.startDateTime,
            endDateTime: exam.endDateTime,
            notes: exam.notes,
            isScheduled: true as const,
            originalExamId: exam.id,
          }));

          setState((prev) => ({
            ...prev,
            draftExams: [],
            scheduledExams,
            conflicts: detectExamConflicts(scheduledExams, new Set()),
            isDirty: false,
            validationResult: null,
          }));

          if (showToast) {
            toast.success(`${scheduledExams.length} mevcut sınav yüklendi`);
          }
        })
        .catch((error: unknown) => {
          const message =
            error instanceof Error ? error.message : 'Mevcut sınavlar yüklenemedi';
          toast.error(message);
        })
        .finally(() => {
          setIsLoadingExisting(false);
        });
    },
    []
  );

  useEffect(() => {
    if (!semesterId) return;
    if (isEditMode && (state.draftExams.length > 0 || state.scheduledExams.length > 0)) return;

    let cancelled = false;
    loadExamsFromApi(semesterId, examType, false).then(() => {
      if (cancelled) return;
    });

    return () => { cancelled = true; };
  }, [semesterId, examType]);

  useEffect(() => {
    if (courseStatuses.length === 0 || isLoadingExisting || isEditMode) return;

    const existingCourseIds = new Set([
      ...state.draftExams.map((d) => d.courseId),
      ...state.scheduledExams.map((s) => s.courseId),
    ]);

    const newDrafts: DraftExam[] = courseStatuses
      .filter((cs) => {
        if (existingCourseIds.has(cs.courseId)) return false;
        const existingExam =
          examType === 'Midterm' ? cs.midtermExam :
          examType === 'Final' ? cs.finalExam :
          cs.makeupExam;
        return !existingExam;
      })
      .map((cs) => ({
        tempId: crypto.randomUUID(),
        courseId: cs.courseId,
        courseName: cs.courseName,
        courseCode: cs.courseCode,
        teacherId: undefined,
        teacherName: cs.teacherName,
        isScheduled: false as const,
      }));

    if (newDrafts.length > 0) {
      setState((prev) => {
        const currentIds = new Set([
          ...prev.draftExams.map((d) => d.courseId),
          ...prev.scheduledExams.map((s) => s.courseId),
        ]);
        const filtered = newDrafts.filter((d) => !currentIds.has(d.courseId));
        if (filtered.length === 0) return prev;
        return {
          ...prev,
          draftExams: [...prev.draftExams, ...filtered],
        };
      });
    }
  }, [courseStatuses, examType, isLoadingExisting, isEditMode]);

  const detectConflicts = useCallback(
    (exams: ScheduledExam[]): ExamLocalConflict[] =>
      detectExamConflicts(exams, new Set()),
    []
  );

  const addExamsFromCourses = useCallback(
    (courses: CourseExamStatus[]) => {
      setState((prev) => {
        const existingCourseIds = new Set([
          ...prev.draftExams.map((d) => d.courseId),
          ...prev.scheduledExams.map((s) => s.courseId),
        ]);

        const newDrafts: DraftExam[] = [];

        for (const course of courses) {
          if (existingCourseIds.has(course.courseId)) continue;

          const existingExam =
            examType === 'Midterm' ? course.midtermExam :
            examType === 'Final' ? course.finalExam :
            course.makeupExam;

          if (existingExam) continue;

          newDrafts.push({
            tempId: crypto.randomUUID(),
            courseId: course.courseId,
            courseName: course.courseName,
            courseCode: course.courseCode,
            teacherId: undefined,
            teacherName: course.teacherName,
            isScheduled: false,
          });
        }

        if (newDrafts.length === 0) {
          toast.info('Eklenecek yeni sınav bulunamadı');
          return prev;
        }

        toast.success(`${newDrafts.length} ders sınavı eklendi`);

        return {
          ...prev,
          draftExams: [...prev.draftExams, ...newDrafts],
          isDirty: true,
          validationResult: null,
        };
      });
    },
    [examType]
  );

  const removeDraftExam = useCallback((tempId: string) => {
    setState((prev) => ({
      ...prev,
      draftExams: prev.draftExams.filter((d) => d.tempId !== tempId),
      isDirty: true,
      validationResult: null,
    }));
  }, []);

  const removeScheduledExam = useCallback((tempId: string) => {
    setState((prev) => {
      const exam = prev.scheduledExams.find((e) => e.tempId === tempId);
      if (!exam) return prev;

      const newScheduled = prev.scheduledExams.filter((e) => e.tempId !== tempId);

      return {
        ...prev,
        scheduledExams: newScheduled,
        conflicts: detectExamConflicts(
          newScheduled,
          new Set()
        ),
        isDirty: true,
        validationResult: null,
      };
    });
  }, []);


  const scheduleExam = useCallback(
    (
      examTempId: string,
      date: string,
      startTime: string,
      endTime: string,
      classroomId: number,
      classroomName: string,
      buildingName: string,
      teacherId?: number,
      teacherName?: string
    ) => {
      setState((prev) => {
        const draft = prev.draftExams.find((d) => d.tempId === examTempId);
        if (!draft) return prev;

        const startDateTime = `${date}T${startTime}:00`;
        const endDateTime = `${date}T${endTime}:00`;

        const scheduled: ScheduledExam = {
          ...draft,
          classroomId,
          classroomName,
          buildingName,
          startDateTime,
          endDateTime,
          isScheduled: true as const,
          ...(teacherId && { teacherId }),
          ...(teacherName && { teacherName }),
        };

        const newScheduled = [...prev.scheduledExams, scheduled];

        return {
          ...prev,
          draftExams: prev.draftExams.filter((d) => d.tempId !== examTempId),
          scheduledExams: newScheduled,
          conflicts: detectConflicts(newScheduled),
          isDirty: true,
          validationResult: null,
        };
      });
    },
    [detectConflicts]
  );

  const unscheduleExam = useCallback(
    (examTempId: string) => {
      setState((prev) => {
        const exam = prev.scheduledExams.find((e) => e.tempId === examTempId);
        if (!exam) return prev;

        const draft: DraftExam = {
          tempId: exam.tempId,
          courseId: exam.courseId,
          courseName: exam.courseName,
          courseCode: exam.courseCode,
          teacherId: exam.teacherId,
          teacherName: exam.teacherName,
          notes: exam.notes,
          isScheduled: false,
          originalExamId: exam.originalExamId,
        };

        const newScheduled = prev.scheduledExams.filter((e) => e.tempId !== examTempId);

        return {
          ...prev,
          draftExams: [...prev.draftExams, draft],
          scheduledExams: newScheduled,
          conflicts: detectConflicts(newScheduled),
          isDirty: true,
          validationResult: null,
        };
      });
    },
    [detectConflicts]
  );

  const moveExam = useCallback(
    (
      examTempId: string,
      date: string,
      startTime: string,
      endTime: string,
      classroomId: number,
      classroomName: string,
      buildingName: string,
      teacherId?: number,
      teacherName?: string
    ) => {
      setState((prev) => {
        const exam = prev.scheduledExams.find((e) => e.tempId === examTempId);
        if (!exam) return prev;

        const startDateTime = `${date}T${startTime}:00`;
        const endDateTime = `${date}T${endTime}:00`;

        const newScheduled = prev.scheduledExams.map((e) =>
          e.tempId === examTempId
            ? { ...e, startDateTime, endDateTime, classroomId, classroomName, buildingName, ...(teacherId && { teacherId }), ...(teacherName && { teacherName }) }
            : e
        );

        return {
          ...prev,
          scheduledExams: newScheduled,
          conflicts: detectConflicts(newScheduled),
          isDirty: true,
          validationResult: null,
        };
      });
    },
    [detectConflicts]
  );

  const checkDropConflicts = useCallback(
    (
      teacherId: number | undefined,
      classroomId: number,
      startDateTime: string,
      endDateTime: string,
      excludeExamId?: string
    ): ExamLocalConflict[] => {
      return checkExamDropConflicts(
        state.scheduledExams,
        teacherId,
        classroomId,
        startDateTime,
        endDateTime,
        excludeExamId
      );
    },
    [state.scheduledExams]
  );

  const buildBatchRequest = useCallback((): ExamBatchValidationRequest | null => {
    if (!state.targetSemesterId) return null;

    const actionableExams = state.scheduledExams;
    if (actionableExams.length === 0) return null;

    const excludeExamIds: number[] = [];
    const batchExams: ExamBatchDraft[] = actionableExams.map((e) => {
      if (e.originalExamId) {
        excludeExamIds.push(e.originalExamId);
      }
      return {
        tempId: e.tempId,
        originalExamId: e.originalExamId,
        courseId: e.courseId,
        classroomId: e.classroomId,
        teacherId: e.teacherId,
        startDateTime: e.startDateTime,
        endDateTime: e.endDateTime,
        notes: e.notes,
      };
    });

    return {
      semesterId: state.targetSemesterId,
      examType: state.activeExamType,
      exams: batchExams,
      excludeExamIds: excludeExamIds.length > 0 ? excludeExamIds : undefined,
    };
  }, [state.targetSemesterId, state.activeExamType, state.scheduledExams]);

  const validateBatch = useCallback(async (): Promise<ExamBatchValidationResult | null> => {
    const request = buildBatchRequest();
    if (!request) {
      toast.warning('Doğrulanacak sınav bulunamadı. Yeni sınav ekleyin veya mevcut bir sınavın kilidini açın.');
      return null;
    }

    setState((prev) => ({ ...prev, isValidating: true }));

    try {
      const result = await examApi.validateBatch(request);
      setState((prev) => ({
        ...prev,
        validationResult: result,
        isValidating: false,
      }));

      if (result.isValid) {
        toast.success('Doğrulama başarılı! Çakışma bulunamadı.');
      } else {
        toast.warning(`${result.conflictCount} çakışma bulundu. Detayları inceleyin.`);
      }

      return result;
    } catch (error: unknown) {
      setState((prev) => ({ ...prev, isValidating: false }));
      const message =
        error instanceof Error ? error.message : 'Doğrulama sırasında hata oluştu';
      toast.error(message);
      return null;
    }
  }, [buildBatchRequest]);

  const applyBatch = useCallback(async (): Promise<boolean> => {
    const request = buildBatchRequest();
    if (!request) {
      toast.warning('Uygulanacak sınav bulunamadı.');
      return false;
    }

    setState((prev) => ({ ...prev, isApplying: true }));

    try {
      const result: ExamBatchApplyResult = await examApi.applyBatch(request);

      if (result.success) {
        const parts: string[] = [];
        if (result.examsCreated > 0) parts.push(`${result.examsCreated} sınav oluşturuldu`);
        if (result.examsUpdated > 0) parts.push(`${result.examsUpdated} sınav güncellendi`);
        toast.success(parts.join(', ') + '!');

        setState((prev) => ({
          ...prev,
          draftExams: [],
          scheduledExams: [],
          conflicts: [],
          validationResult: null,
          isValidating: false,
          isApplying: false,
          isDirty: false,
        }));

        setIsEditMode(false);

        try {
          localStorage.removeItem(getStorageKey(user?.id, examType));
        } catch {  }

        queryClient.invalidateQueries({ queryKey: ['course-exam-statuses-dnd', semesterId] });

        if (semesterId) {
          loadExamsFromApi(semesterId, examType, false);
        }

        return true;
      } else {
        toast.error(result.errorMessage || 'Sınav programı uygulanırken hata oluştu');
        setState((prev) => ({ ...prev, isApplying: false }));
        return false;
      }
    } catch (error: unknown) {
      setState((prev) => ({ ...prev, isApplying: false }));
      let message = 'Sınav programı uygulanırken hata oluştu';
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosErr = error as { response?: { data?: { message?: string } } };
        if (axiosErr.response?.data?.message) {
          message = axiosErr.response.data.message;
        }
      } else if (error instanceof Error) {
        message = error.message;
      }
      toast.error(message);
      return false;
    }
  }, [buildBatchRequest, user?.id, examType, semesterId, loadExamsFromApi, queryClient]);

  const enterEditMode = useCallback(() => {
    setIsEditMode(true);
    toast.info('Düzenleme modu aktif');
  }, []);

  const exitEditMode = useCallback(
    (discard: boolean) => {
      setIsEditMode(false);
      if (discard) {
        setState((prev) => ({
          ...prev,
          draftExams: [],
          scheduledExams: [],
          conflicts: [],
          validationResult: null,
          isDirty: false,
        }));
        if (semesterId) {
          loadExamsFromApi(semesterId, examType, false);
        }
        toast.info('Değişiklikler iptal edildi');
      }
    },
    [semesterId, examType, loadExamsFromApi]
  );

  const clearAll = useCallback(() => {
    setState((prev) => ({
      ...prev,
      draftExams: [],
      scheduledExams: [],
      conflicts: [],
      validationResult: null,
      isValidating: false,
      isApplying: false,
      isDirty: false,
    }));
    setIsEditMode(false);
    try {
      localStorage.removeItem(getStorageKey(user?.id, examType));
    } catch {  }
  }, [user?.id, examType]);



  const examDays = useMemo(() => {
    if (!examDateRange) return [];
    return generateExamDays(examDateRange);
  }, [examDateRange]);

  const totalExams = state.draftExams.length + state.scheduledExams.length;
  const scheduledCount = state.scheduledExams.length;
  const unscheduledCount = state.draftExams.length;
  const hasConflicts = state.conflicts.length > 0;
  const hasActionableExams = state.scheduledExams.length > 0 || state.draftExams.length > 0;

  const availableCourses = useMemo(() => {
    const scheduledCourseIds = new Set([
      ...state.draftExams.map((d) => d.courseId),
      ...state.scheduledExams.map((s) => s.courseId),
    ]);
    return courseStatuses.filter((cs) => {
      if (scheduledCourseIds.has(cs.courseId)) return false;
      const existingExam =
        examType === 'Midterm' ? cs.midtermExam :
        examType === 'Final' ? cs.finalExam :
        cs.makeupExam;
      return !existingExam;
    });
  }, [courseStatuses, state.draftExams, state.scheduledExams, examType]);

  return {
    state,
    courseStatuses,
    isLoadingStatuses,
    isLoadingExisting,
    isEditMode,
    examDays,
    enterEditMode,
    exitEditMode,
    addExamsFromCourses,
    removeDraftExam,
    removeScheduledExam,
    scheduleExam,
    unscheduleExam,
    moveExam,
    checkDropConflicts,
    validateBatch,
    applyBatch,
    clearAll,
    totalExams,
    scheduledCount,
    unscheduledCount,
    hasConflicts,
    hasActionableExams,
    availableCourses,
  };
}

export default useExamDnDSchedule;

