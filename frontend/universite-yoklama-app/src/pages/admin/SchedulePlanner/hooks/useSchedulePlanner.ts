import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { semestersApi, scheduleApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { useAuth } from '@/contexts/AuthContext';
import type {
  DraftCourse,
  DraftSessionTemplate,
  PlannerState,
  BatchValidationResult,
  BatchValidationRequest,
  BatchDraftCourse,
  BatchDraftSession,
  BatchApplyResult,
  CourseTemplate,
} from '../types';
import { DAYS_OF_WEEK } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// LOCAL STORAGE KEY
// ═══════════════════════════════════════════════════════════════════════════════

const getStorageKey = (userId: number | undefined) =>
  `schedule-planner-draft-${userId || 'unknown'}`;

// ═══════════════════════════════════════════════════════════════════════════════
// HOOK
// ═══════════════════════════════════════════════════════════════════════════════

export function useSchedulePlanner() {
  const { user } = useAuth();

  // ─────────────────────────────────────────────────────────────────────────────
  // STATE
  // ─────────────────────────────────────────────────────────────────────────────

  const [state, setState] = useState<PlannerState>(() => {
    // localStorage'dan geri yükle
    try {
      const stored = localStorage.getItem(getStorageKey(user?.id));
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          ...parsed,
          validationResult: null,
          isValidating: false,
          isApplying: false,
        };
      }
    } catch {
      // ignore
    }
    return {
      targetSemesterId: null,
      courses: [],
      conflictCheckEnabled: true,
      validationResult: null,
      isValidating: false,
      isApplying: false,
      isDirty: false,
    };
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // PERSIST TO LOCAL STORAGE
  // ─────────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    const { validationResult, isValidating, isApplying, ...persistable } = state;
    try {
      localStorage.setItem(getStorageKey(user?.id), JSON.stringify(persistable));
    } catch {
      // ignore storage errors
    }
  }, [state, user?.id]);

  // ─────────────────────────────────────────────────────────────────────────────
  // FETCH SEMESTERS
  // ─────────────────────────────────────────────────────────────────────────────

  const { data: semesters = [] } = useQuery({
    queryKey: ['planner-semesters'],
    queryFn: () => semestersApi.getAll(),
    staleTime: 10 * 60 * 1000,
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // SEMESTER ACTIONS
  // ─────────────────────────────────────────────────────────────────────────────

  const setTargetSemester = useCallback((id: number | null) => {
    setState({
      targetSemesterId: id,
      courses: [],
      conflictCheckEnabled: true,
      validationResult: null,
      isValidating: false,
      isApplying: false,
      isDirty: false,
    });
  }, []);

  // ─────────────────────────────────────────────────────────────────────────────
  // AUTO-LOAD EXISTING COURSES ON SEMESTER CHANGE
  // ─────────────────────────────────────────────────────────────────────────────

  const [isLoadingExisting, setIsLoadingExisting] = useState(false);
  const initialLoadSkipped = useRef(false);

  useEffect(() => {
    // İlk render'da localStorage'dan gelen veriler varsa atla
    if (!initialLoadSkipped.current) {
      initialLoadSkipped.current = true;
      if (state.courses.length > 0) return;
    }

    const semesterId = state.targetSemesterId;
    if (!semesterId || state.courses.length > 0 || state.isDirty) return;

    let cancelled = false;
    setIsLoadingExisting(true);

    semestersApi
      .getCourseTemplates(semesterId)
      .then((result) => {
        if (cancelled) return;
        if (!result.courses || result.courses.length === 0) {
          setIsLoadingExisting(false);
          return;
        }

        const newDraftCourses: DraftCourse[] = result.courses.map(
          (course: CourseTemplate) => ({
            tempId: `existing-${course.originalCourseId}`,
            courseName: course.courseName,
            courseCode: course.courseCode,
            teacherId: course.teacherId,
            teacherName: course.teacherName,
            theoreticalAbsenceLimit: course.theoreticalAbsenceLimit,
            practicalAbsenceLimit: course.practicalAbsenceLimit,
            theoreticalAbsenceLimitPercentage: course.theoreticalAbsenceLimitPercentage,
            practicalAbsenceLimitPercentage: course.practicalAbsenceLimitPercentage,
            isExisting: true,
            originalCourseId: course.originalCourseId,
            isLocked: true,
            sessionTemplates: course.sessionTemplates.map((st) => ({
              tempId: `existing-st-${st.originalTemplateId}`,
              sessionType: st.sessionType as 'Theoretical' | 'Practical',
              dayOfWeek: st.dayOfWeek,
              classroomId: st.classroomId,
              classroomName: st.classroomName,
              buildingName: st.buildingName,
              startTime: st.startTime,
              endTime: st.endTime,
              isExisting: true,
              originalTemplateId: st.originalTemplateId,
            })),
          })
        );

        setState((prev) => ({
          ...prev,
          courses: newDraftCourses,
          isDirty: false,
          validationResult: null,
        }));

        toast.success(`${newDraftCourses.length} mevcut ders yüklendi`);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message =
          error instanceof Error ? error.message : 'Mevcut dersler yüklenemedi';
        toast.error(message);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingExisting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [state.targetSemesterId, state.courses.length, state.isDirty]);

  // ─────────────────────────────────────────────────────────────────────────────
  // IMPORT FROM SEMESTER
  // ─────────────────────────────────────────────────────────────────────────────

  const [isImporting, setIsImporting] = useState(false);

  const importFromSemester = useCallback(
    async (semesterId: number, selectedCourseIds?: number[]) => {
      setIsImporting(true);
      try {
        const templates = await semestersApi.getCourseTemplates(semesterId);

        let coursesToImport = templates.courses;
        if (selectedCourseIds && selectedCourseIds.length > 0) {
          coursesToImport = coursesToImport.filter((c) =>
            selectedCourseIds.includes(c.originalCourseId)
          );
        }

        const newDraftCourses: DraftCourse[] = coursesToImport.map(
          (course: CourseTemplate) => ({
            tempId: crypto.randomUUID(),
            courseName: course.courseName,
            courseCode: course.courseCode,
            teacherId: course.teacherId,
            teacherName: course.teacherName,
            theoreticalAbsenceLimit: course.theoreticalAbsenceLimit,
            practicalAbsenceLimit: course.practicalAbsenceLimit,
            theoreticalAbsenceLimitPercentage: course.theoreticalAbsenceLimitPercentage,
            practicalAbsenceLimitPercentage: course.practicalAbsenceLimitPercentage,
            sessionTemplates: course.sessionTemplates.map((st) => ({
              tempId: crypto.randomUUID(),
              sessionType: st.sessionType as 'Theoretical' | 'Practical',
              dayOfWeek: st.dayOfWeek,
              classroomId: st.classroomId,
              classroomName: st.classroomName,
              buildingName: st.buildingName,
              startTime: st.startTime,
              endTime: st.endTime,
            })),
          })
        );

        setState((prev) => ({
          ...prev,
          courses: [...prev.courses, ...newDraftCourses],
          isDirty: true,
          validationResult: null,
        }));

        toast.success(`${newDraftCourses.length} ders içe aktarıldı`);
      } catch (error: any) {
        toast.error(
          error.response?.data?.error || 'Ders şablonları yüklenemedi'
        );
      } finally {
        setIsImporting(false);
      }
    },
    []
  );

  // ─────────────────────────────────────────────────────────────────────────────
  // COURSE CRUD (local state)
  // ─────────────────────────────────────────────────────────────────────────────

  const addCourse = useCallback((course: DraftCourse) => {
    const newCourse: DraftCourse = {
      ...course,
      isExisting: false,
      isLocked: false,
      sessionTemplates: course.sessionTemplates.map((st) => ({
        ...st,
        isExisting: false,
      })),
    };
    setState((prev) => ({
      ...prev,
      courses: [...prev.courses, newCourse],
      isDirty: true,
      validationResult: null,
    }));
  }, []);

  const updateCourse = useCallback(
    (tempId: string, updates: Partial<DraftCourse>) => {
      setState((prev) => {
        const course = prev.courses.find((c) => c.tempId === tempId);
        if (course?.isLocked) return prev; // Kilitli ders güncellenemez
        return {
          ...prev,
          courses: prev.courses.map((c) =>
            c.tempId === tempId ? { ...c, ...updates } : c
          ),
          isDirty: true,
          validationResult: null,
        };
      });
    },
    []
  );

  const removeCourse = useCallback((tempId: string) => {
    setState((prev) => {
      const course = prev.courses.find((c) => c.tempId === tempId);
      if (course?.isLocked) return prev; // Kilitli ders silinemez
      return {
        ...prev,
        courses: prev.courses.filter((c) => c.tempId !== tempId),
        isDirty: true,
        validationResult: null,
      };
    });
  }, []);

  const toggleCourseLock = useCallback((courseTempId: string) => {
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.tempId === courseTempId ? { ...c, isLocked: !c.isLocked } : c
      ),
      isDirty: true,
      validationResult: null,
    }));
  }, []);

  // ─────────────────────────────────────────────────────────────────────────────
  // SESSION TEMPLATE CRUD (local state)
  // ─────────────────────────────────────────────────────────────────────────────

  const addSessionTemplate = useCallback(
    (courseTempId: string, template: DraftSessionTemplate) => {
      setState((prev) => {
        const course = prev.courses.find((c) => c.tempId === courseTempId);
        if (course?.isLocked) return prev;
        return {
          ...prev,
          courses: prev.courses.map((c) =>
            c.tempId === courseTempId
              ? {
                  ...c,
                  sessionTemplates: [...c.sessionTemplates, { ...template, isExisting: false }],
                }
              : c
          ),
          isDirty: true,
          validationResult: null,
        };
      });
    },
    []
  );

  const updateSessionTemplate = useCallback(
    (
      courseTempId: string,
      templateTempId: string,
      updates: Partial<DraftSessionTemplate>
    ) => {
      setState((prev) => {
        const course = prev.courses.find((c) => c.tempId === courseTempId);
        if (course?.isLocked) return prev;
        return {
          ...prev,
          courses: prev.courses.map((c) =>
            c.tempId === courseTempId
              ? {
                  ...c,
                  sessionTemplates: c.sessionTemplates.map((st) =>
                    st.tempId === templateTempId ? { ...st, ...updates } : st
                  ),
                }
              : c
          ),
          isDirty: true,
          validationResult: null,
        };
      });
    },
    []
  );

  const removeSessionTemplate = useCallback(
    (courseTempId: string, templateTempId: string) => {
      setState((prev) => {
        const course = prev.courses.find((c) => c.tempId === courseTempId);
        if (course?.isLocked) return prev;
        return {
          ...prev,
          courses: prev.courses.map((c) =>
            c.tempId === courseTempId
              ? {
                  ...c,
                  sessionTemplates: c.sessionTemplates.filter(
                    (st) => st.tempId !== templateTempId
                  ),
                }
              : c
          ),
          isDirty: true,
          validationResult: null,
        };
      });
    },
    []
  );

  // ─────────────────────────────────────────────────────────────────────────────
  // CONFLICT CHECK TOGGLE
  // ─────────────────────────────────────────────────────────────────────────────

  const toggleConflictCheck = useCallback(() => {
    setState((prev) => ({
      ...prev,
      conflictCheckEnabled: !prev.conflictCheckEnabled,
    }));
  }, []);

  // ─────────────────────────────────────────────────────────────────────────────
  // BATCH VALIDATION
  // ─────────────────────────────────────────────────────────────────────────────

  const buildBatchRequest = useCallback((): BatchValidationRequest | null => {
    if (!state.targetSemesterId || state.courses.length === 0) return null;

    // Kilitli dersleri atla — sadece yeni ve kilidi açılmış dersleri dahil et
    const actionableCourses = state.courses.filter((c) => !c.isLocked);
    if (actionableCourses.length === 0) return null;

    const excludeTemplateIds: number[] = [];

    const batchCourses = actionableCourses.map(
      (c): BatchDraftCourse => ({
        tempId: c.tempId,
        courseName: c.courseName,
        courseCode: c.courseCode,
        teacherId: c.teacherId,
        originalCourseId: c.originalCourseId,
        theoreticalAbsenceLimit: c.theoreticalAbsenceLimit,
        practicalAbsenceLimit: c.practicalAbsenceLimit,
        theoreticalAbsenceLimitPercentage: c.theoreticalAbsenceLimitPercentage,
        practicalAbsenceLimitPercentage: c.practicalAbsenceLimitPercentage,
        sessionTemplates: c.sessionTemplates.map((st): BatchDraftSession => {
          if (st.originalTemplateId) {
            excludeTemplateIds.push(st.originalTemplateId);
          }
          return {
            tempId: st.tempId,
            sessionType: st.sessionType,
            dayOfWeek: st.dayOfWeek,
            classroomId: st.classroomId,
            startTime: st.startTime,
            endTime: st.endTime,
            originalTemplateId: st.originalTemplateId,
          };
        }),
      })
    );

    return {
      targetSemesterId: state.targetSemesterId,
      courses: batchCourses,
      excludeTemplateIds: excludeTemplateIds.length > 0 ? excludeTemplateIds : undefined,
    };
  }, [state.targetSemesterId, state.courses]);

  const validateBatch = useCallback(async (): Promise<BatchValidationResult | null> => {
    const request = buildBatchRequest();
    if (!request) {
      toast.warning('Doğrulanacak ders bulunamadı. Yeni ders ekleyin veya mevcut bir dersin kilidini açın.');
      return null;
    }

    setState((prev) => ({ ...prev, isValidating: true }));

    try {
      const result = await scheduleApi.validateBatch(request);
      setState((prev) => ({
        ...prev,
        validationResult: result,
        isValidating: false,
      }));

      if (result.isValid) {
        toast.success('Doğrulama başarılı! Çakışma bulunamadı.');
      } else {
        toast.warning(
          `${result.conflictCount} çakışma bulundu. Detayları inceleyin.`
        );
      }

      return result;
    } catch (error: any) {
      setState((prev) => ({ ...prev, isValidating: false }));
      toast.error(
        error.response?.data?.error || 'Doğrulama sırasında hata oluştu'
      );
      return null;
    }
  }, [buildBatchRequest]);

  // ─────────────────────────────────────────────────────────────────────────────
  // BATCH APPLY
  // ─────────────────────────────────────────────────────────────────────────────

  const applyBatch = useCallback(async (): Promise<boolean> => {
    const request = buildBatchRequest();
    if (!request) {
      toast.warning('Uygulanacak ders bulunamadı. Yeni ders ekleyin veya mevcut bir dersin kilidini açın.');
      return false;
    }

    setState((prev) => ({ ...prev, isApplying: true }));

    try {
      const result: BatchApplyResult = await scheduleApi.applyBatch(request);

      if (result.success) {
        const parts: string[] = [];
        if (result.coursesCreated > 0) parts.push(`${result.coursesCreated} yeni ders`);
        if (result.coursesUpdated > 0) parts.push(`${result.coursesUpdated} ders güncellendi`);
        parts.push(`${result.sessionsCreated} oturum oluşturuldu`);
        toast.success(parts.join(', ') + '!');

        // Başarılı - state'i temizle
        setState({
          targetSemesterId: null,
          courses: [],
          conflictCheckEnabled: true,
          validationResult: null,
          isValidating: false,
          isApplying: false,
          isDirty: false,
        });

        // localStorage'ı temizle
        try {
          localStorage.removeItem(getStorageKey(user?.id));
        } catch {
          // ignore
        }

        return true;
      } else {
        toast.error(result.errorMessage || 'Program uygulanırken hata oluştu');
        setState((prev) => ({ ...prev, isApplying: false }));
        return false;
      }
    } catch (error: any) {
      setState((prev) => ({ ...prev, isApplying: false }));
      toast.error(
        error.response?.data?.error || 'Program uygulanırken hata oluştu'
      );
      return false;
    }
  }, [buildBatchRequest, user?.id]);

  // ─────────────────────────────────────────────────────────────────────────────
  // CLEAR ALL
  // ─────────────────────────────────────────────────────────────────────────────

  const clearAll = useCallback(() => {
    setState({
      targetSemesterId: null,
      courses: [],
      conflictCheckEnabled: true,
      validationResult: null,
      isValidating: false,
      isApplying: false,
      isDirty: false,
    });
    try {
      localStorage.removeItem(getStorageKey(user?.id));
    } catch {
      // ignore
    }
  }, [user?.id]);

  // ─────────────────────────────────────────────────────────────────────────────
  // COMPUTED VALUES
  // ─────────────────────────────────────────────────────────────────────────────

  const totalCourses = state.courses.length;
  const totalSessions = useMemo(
    () => state.courses.reduce((sum, c) => sum + c.sessionTemplates.length, 0),
    [state.courses]
  );

  // ─────────────────────────────────────────────────────────────────────────────
  // RETURN
  // ─────────────────────────────────────────────────────────────────────────────

  return {
    state,
    semesters,
    isImporting,
    isLoadingExisting,
    // Semester
    setTargetSemester,
    // Import
    importFromSemester,
    // CRUD
    addCourse,
    updateCourse,
    removeCourse,
    toggleCourseLock,
    addSessionTemplate,
    updateSessionTemplate,
    removeSessionTemplate,
    // Control
    toggleConflictCheck,
    // Validation & Apply
    validateBatch,
    applyBatch,
    // Reset
    clearAll,
    // Stats
    totalCourses,
    totalSessions,
  };
}

export default useSchedulePlanner;
