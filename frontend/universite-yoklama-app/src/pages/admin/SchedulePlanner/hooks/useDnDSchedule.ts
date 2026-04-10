import { useState, useCallback, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { semestersApi, scheduleApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { useAuth } from '@/contexts/AuthContext';
import type {
  DnDDraftCourse,
  DnDPlannerState,
  UnscheduledSession,
  ScheduledSession,
  LocalConflict,
  BatchValidationResult,
  BatchValidationRequest,
  BatchDraftCourse,
  BatchDraftSession,
  BatchApplyResult,
  CourseTemplate,
} from '../types';
import { detectConflictsFromSessions, checkDropConflictsUtil } from '../utils/conflictDetection';

// ═══════════════════════════════════════════════════════════════════════════════
// STORAGE KEY
// ═══════════════════════════════════════════════════════════════════════════════

const getStorageKey = (userId: number | undefined) =>
  `dnd-schedule-planner-${userId || 'unknown'}`;

// ═══════════════════════════════════════════════════════════════════════════════
// HOOK
// ═══════════════════════════════════════════════════════════════════════════════

export function useDnDSchedule() {
  const { user } = useAuth();

  // ─── STATE ───────────────────────────────────────────────────────────────
  const [isEditMode, setIsEditMode] = useState(() => {
    try {
      const stored = localStorage.getItem(getStorageKey(user?.id));
      if (stored) {
        const parsed = JSON.parse(stored);
        return !!parsed.isEditMode;
      }
    } catch { /* ignore */ }
    return false;
  });

  const [state, setState] = useState<DnDPlannerState>(() => {
    try {
      const stored = localStorage.getItem(getStorageKey(user?.id));
      if (stored) {
        const parsed = JSON.parse(stored);
        // Edit modda bırakılmış draft varsa geri yükle
        if (parsed.isEditMode && parsed.courses?.length > 0) {
          return {
            targetSemesterId: parsed.targetSemesterId || null,
            courses: parsed.courses || [],
            unscheduledSessions: parsed.unscheduledSessions || [],
            scheduledSessions: parsed.scheduledSessions || [],
            conflicts: parsed.conflicts || [],
            validationResult: null,
            isValidating: false,
            isApplying: false,
            isDirty: parsed.isDirty || false,
          };
        }
        return {
          targetSemesterId: parsed.targetSemesterId || null,
          courses: [],
          unscheduledSessions: [],
          scheduledSessions: [],
          conflicts: [],
          validationResult: null,
          isValidating: false,
          isApplying: false,
          isDirty: false,
        };
      }
    } catch {
      // ignore
    }
    return {
      targetSemesterId: null,
      courses: [],
      unscheduledSessions: [],
      scheduledSessions: [],
      conflicts: [],
      validationResult: null,
      isValidating: false,
      isApplying: false,
      isDirty: false,
    };
  });

  // ─── PERSIST TO LOCAL STORAGE ──────────────────────────────────────────
  useEffect(() => {
    try {
      if (!state.targetSemesterId) {
        localStorage.removeItem(getStorageKey(user?.id));
        return;
      }
      if (isEditMode) {
        // Edit mode: save full draft
        const { validationResult, isValidating, isApplying, ...persistable } = state;
        localStorage.setItem(getStorageKey(user?.id), JSON.stringify({ ...persistable, isEditMode: true }));
      } else {
        // View mode: save only semester ID
        localStorage.setItem(getStorageKey(user?.id), JSON.stringify({ targetSemesterId: state.targetSemesterId }));
      }
    } catch {
      // ignore
    }
  }, [state, isEditMode, user?.id]);

  // ─── SEMESTERS ───────────────────────────────────────────────────────────
  const { data: semesters = [] } = useQuery({
    queryKey: ['planner-semesters'],
    queryFn: () => semestersApi.getAll(),
    staleTime: 10 * 60 * 1000,
  });

  const setTargetSemester = useCallback((id: number | null) => {
    setState({
      targetSemesterId: id,
      courses: [],
      unscheduledSessions: [],
      scheduledSessions: [],
      conflicts: [],
      validationResult: null,
      isValidating: false,
      isApplying: false,
      isDirty: false,
    });
  }, []);

  // ─── AUTO-LOAD EXISTING COURSES ON SEMESTER CHANGE ─────────────────────
  const [isLoadingExisting, setIsLoadingExisting] = useState(false);

  const loadCoursesFromApi = useCallback((semesterId: number, showToast: boolean) => {
    setIsLoadingExisting(true);

    return semestersApi
      .getCourseTemplates(semesterId)
      .then((result) => {
        if (!result.courses || result.courses.length === 0) {
          setIsLoadingExisting(false);
          return;
        }

        const newCourses: DnDDraftCourse[] = [];
        const newScheduledSessions: ScheduledSession[] = [];

        result.courses.forEach((ct: CourseTemplate) => {
          const courseTempId = `existing-${ct.originalCourseId}`;

          const theoreticalTemplates = ct.sessionTemplates.filter(
            (st) => st.sessionType === 'Theoretical'
          );
          const practicalTemplates = ct.sessionTemplates.filter(
            (st) => st.sessionType === 'Practical'
          );

          newCourses.push({
            tempId: courseTempId,
            courseName: ct.courseName,
            courseCode: ct.courseCode,
            teacherId: ct.teacherId,
            teacherName: ct.teacherName,
            theoreticalSessionCount: theoreticalTemplates.length,
            practicalSessionCount: practicalTemplates.length,
            theoreticalAbsenceLimit: ct.theoreticalAbsenceLimit,
            practicalAbsenceLimit: ct.practicalAbsenceLimit,
            theoreticalAbsenceLimitPercentage: ct.theoreticalAbsenceLimitPercentage,
            practicalAbsenceLimitPercentage: ct.practicalAbsenceLimitPercentage,
            isExisting: true,
            originalCourseId: ct.originalCourseId,
            isLocked: true,
          });

          theoreticalTemplates.forEach((st, idx) => {
            newScheduledSessions.push({
              tempId: `existing-st-${st.originalTemplateId}`,
              courseTempId,
              courseName: ct.courseName,
              courseCode: ct.courseCode,
              teacherId: ct.teacherId,
              teacherName: ct.teacherName,
              sessionType: 'Theoretical',
              sessionIndex: idx + 1,
              dayOfWeek: st.dayOfWeek,
              startTime: st.startTime,
              endTime: st.endTime,
              classroomId: st.classroomId,
              classroomName: st.classroomName,
              buildingName: st.buildingName,
              isExisting: true,
              originalTemplateId: st.originalTemplateId,
            });
          });

          practicalTemplates.forEach((st, idx) => {
            newScheduledSessions.push({
              tempId: `existing-st-${st.originalTemplateId}`,
              courseTempId,
              courseName: ct.courseName,
              courseCode: ct.courseCode,
              teacherId: ct.teacherId,
              teacherName: ct.teacherName,
              sessionType: 'Practical',
              sessionIndex: idx + 1,
              dayOfWeek: st.dayOfWeek,
              startTime: st.startTime,
              endTime: st.endTime,
              classroomId: st.classroomId,
              classroomName: st.classroomName,
              buildingName: st.buildingName,
              isExisting: true,
              originalTemplateId: st.originalTemplateId,
            });
          });
        });

        setState((prev) => ({
          ...prev,
          courses: newCourses,
          unscheduledSessions: [],
          scheduledSessions: newScheduledSessions,
          conflicts: detectConflictsFromSessions(newScheduledSessions),
          isDirty: false,
          validationResult: null,
        }));

        if (showToast) {
          toast.success(`${newCourses.length} mevcut ders yüklendi`);
        }
      })
      .catch((error: unknown) => {
        const message =
          error instanceof Error ? error.message : 'Mevcut dersler yüklenemedi';
        toast.error(message);
      })
      .finally(() => {
        setIsLoadingExisting(false);
      });
  }, []);

  useEffect(() => {
    const semesterId = state.targetSemesterId;
    if (!semesterId) return;
    // Edit modda ve zaten kurslar varsa (draft geri yüklendi) API'den yükleme
    if (isEditMode && state.courses.length > 0) return;

    let cancelled = false;
    // View modda toast gösterme
    loadCoursesFromApi(semesterId, false).then(() => {
      if (cancelled) return;
    });

    return () => { cancelled = true; };
  }, [state.targetSemesterId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── LOCKED COURSE IDS (computed) ────────────────────────────────────────
  const lockedCourseIds = useMemo(
    () => new Set(state.courses.filter((c) => c.isLocked).map((c) => c.tempId)),
    [state.courses]
  );

  // ─── CONFLICT DETECTION (CLIENT-SIDE) ────────────────────────────────────
  const detectConflicts = useCallback(
    (sessions: ScheduledSession[]): LocalConflict[] =>
      detectConflictsFromSessions(sessions, lockedCourseIds),
    [lockedCourseIds]
  );

  // ─── COURSE CRUD ─────────────────────────────────────────────────────────
  const addCourse = useCallback(
    (course: DnDDraftCourse) => {
      const newCourse: DnDDraftCourse = {
        ...course,
        isExisting: false,
        isLocked: false,
      };

      // Oturumları oluştur
      const newSessions: UnscheduledSession[] = [];

      for (let i = 1; i <= course.theoreticalSessionCount; i++) {
        newSessions.push({
          tempId: crypto.randomUUID(),
          courseTempId: course.tempId,
          courseName: course.courseName,
          courseCode: course.courseCode,
          teacherId: course.teacherId,
          teacherName: course.teacherName,
          sessionType: 'Theoretical',
          sessionIndex: i,
          isExisting: false,
        });
      }

      for (let i = 1; i <= course.practicalSessionCount; i++) {
        newSessions.push({
          tempId: crypto.randomUUID(),
          courseTempId: course.tempId,
          courseName: course.courseName,
          courseCode: course.courseCode,
          teacherId: course.teacherId,
          teacherName: course.teacherName,
          sessionType: 'Practical',
          sessionIndex: i,
          isExisting: false,
        });
      }

      setState((prev) => ({
        ...prev,
        courses: [...prev.courses, newCourse],
        unscheduledSessions: [...prev.unscheduledSessions, ...newSessions],
        isDirty: true,
        validationResult: null,
      }));
    },
    []
  );

  const removeCourse = useCallback((tempId: string) => {
    setState((prev) => {
      const course = prev.courses.find((c) => c.tempId === tempId);
      if (course?.isLocked) return prev; // Kilitli ders silinemez

      const newScheduled = prev.scheduledSessions.filter(
        (s) => s.courseTempId !== tempId
      );
      return {
        ...prev,
        courses: prev.courses.filter((c) => c.tempId !== tempId),
        unscheduledSessions: prev.unscheduledSessions.filter(
          (s) => s.courseTempId !== tempId
        ),
        scheduledSessions: newScheduled,
        conflicts: detectConflictsFromSessions(newScheduled,
          new Set(prev.courses.filter((c) => c.isLocked && c.tempId !== tempId).map((c) => c.tempId))
        ),
        isDirty: true,
        validationResult: null,
      };
    });
  }, []);

  const removeSession = useCallback((courseTempId: string, sessionTempId: string) => {
    setState((prev) => {
      const course = prev.courses.find((c) => c.tempId === courseTempId);
      if (course?.isLocked) return prev;

      // Find the session to determine its type
      const session = [...prev.unscheduledSessions, ...prev.scheduledSessions]
        .find((s) => s.tempId === sessionTempId);

      const newUnscheduled = prev.unscheduledSessions.filter(
        (s) => s.tempId !== sessionTempId
      );
      const newScheduled = prev.scheduledSessions.filter(
        (s) => s.tempId !== sessionTempId
      );

      // Decrement the session count on the course
      const updatedCourses = session
        ? prev.courses.map((c) =>
            c.tempId === courseTempId
              ? {
                  ...c,
                  ...(session.sessionType === 'Theoretical'
                    ? { theoreticalSessionCount: Math.max(0, c.theoreticalSessionCount - 1) }
                    : { practicalSessionCount: Math.max(0, c.practicalSessionCount - 1) }),
                }
              : c
          )
        : prev.courses;

      return {
        ...prev,
        courses: updatedCourses,
        unscheduledSessions: newUnscheduled,
        scheduledSessions: newScheduled,
        conflicts: detectConflictsFromSessions(
          newScheduled,
          new Set(updatedCourses.filter((c) => c.isLocked).map((c) => c.tempId))
        ),
        isDirty: true,
        validationResult: null,
      };
    });
  }, []);

  // Mevcut derse yeni oturum ekle (DnD palette'ten)
  const addSessionToCourse = useCallback(
    (courseTempId: string, sessionType: 'Theoretical' | 'Practical') => {
      setState((prev) => {
        const course = prev.courses.find((c) => c.tempId === courseTempId);
        if (!course || course.isLocked) return prev;

        // Mevcut oturum sayısını hesapla (unscheduled + scheduled)
        const existingCount = [
          ...prev.unscheduledSessions,
          ...prev.scheduledSessions,
        ].filter(
          (s) => s.courseTempId === courseTempId && s.sessionType === sessionType
        ).length;

        const newSession = {
          tempId: crypto.randomUUID(),
          courseTempId,
          courseName: course.courseName,
          courseCode: course.courseCode,
          teacherId: course.teacherId,
          teacherName: course.teacherName,
          sessionType,
          sessionIndex: existingCount + 1,
          isExisting: false,
        };

        // Increment the session count on the course
        const updatedCourses = prev.courses.map((c) =>
          c.tempId === courseTempId
            ? {
                ...c,
                ...(sessionType === 'Theoretical'
                  ? { theoreticalSessionCount: c.theoreticalSessionCount + 1 }
                  : { practicalSessionCount: c.practicalSessionCount + 1 }),
              }
            : c
        );

        return {
          ...prev,
          courses: updatedCourses,
          unscheduledSessions: [...prev.unscheduledSessions, newSession],
          isDirty: true,
          validationResult: null,
        };
      });
    },
    []
  );

  const toggleCourseLock = useCallback((courseTempId: string) => {
    setState((prev) => {
      const newCourses = prev.courses.map((c) =>
        c.tempId === courseTempId ? { ...c, isLocked: !c.isLocked } : c
      );
      const newLockedIds = new Set(
        newCourses.filter((c) => c.isLocked).map((c) => c.tempId)
      );
      return {
        ...prev,
        courses: newCourses,
        conflicts: detectConflictsFromSessions(prev.scheduledSessions, newLockedIds),
        isDirty: true,
        validationResult: null,
      };
    });
  }, []);

  // ─── UPDATE COURSE (name, code, teacher, absence limits) ────────────────
  const updateCourse = useCallback(
    (courseTempId: string, updates: Partial<DnDDraftCourse>) => {
      setState((prev) => {
        const course = prev.courses.find((c) => c.tempId === courseTempId);
        if (!course || course.isLocked) return prev;

        const newCourses = prev.courses.map((c) =>
          c.tempId === courseTempId ? { ...c, ...updates } : c
        );

        // Propagate name/code/teacher changes to sessions
        const propagate = (s: { courseTempId: string; courseName: string; courseCode: string; teacherId: number; teacherName: string }) => {
          if (s.courseTempId !== courseTempId) return s;
          return {
            ...s,
            ...(updates.courseName !== undefined && { courseName: updates.courseName }),
            ...(updates.courseCode !== undefined && { courseCode: updates.courseCode }),
            ...(updates.teacherId !== undefined && { teacherId: updates.teacherId }),
            ...(updates.teacherName !== undefined && { teacherName: updates.teacherName }),
          };
        };

        const newUnscheduled = prev.unscheduledSessions.map(propagate) as UnscheduledSession[];

        // Also propagate classroom changes to scheduled sessions
        const updatedCourse = { ...course, ...updates };
        const newScheduled = (prev.scheduledSessions.map(propagate) as ScheduledSession[]).map((s) => {
          if (s.courseTempId !== courseTempId) return s;
          if (s.sessionType === 'Theoretical' && updates.theoreticalClassroomId !== undefined) {
            return {
              ...s,
              classroomId: updatedCourse.theoreticalClassroomId ?? s.classroomId,
              classroomName: updatedCourse.theoreticalClassroomName ?? s.classroomName,
              buildingName: updatedCourse.theoreticalBuildingName ?? s.buildingName,
            };
          }
          if (s.sessionType === 'Practical' && updates.practicalClassroomId !== undefined) {
            return {
              ...s,
              classroomId: updatedCourse.practicalClassroomId ?? s.classroomId,
              classroomName: updatedCourse.practicalClassroomName ?? s.classroomName,
              buildingName: updatedCourse.practicalBuildingName ?? s.buildingName,
            };
          }
          return s;
        });

        return {
          ...prev,
          courses: newCourses,
          unscheduledSessions: newUnscheduled,
          scheduledSessions: newScheduled,
          conflicts: detectConflictsFromSessions(
            newScheduled,
            new Set(newCourses.filter((c) => c.isLocked).map((c) => c.tempId))
          ),
          isDirty: true,
          validationResult: null,
        };
      });
    },
    []
  );

  // ─── SESSION SCHEDULING ──────────────────────────────────────────────────
  const scheduleSession = useCallback(
    (
      sessionTempId: string,
      dayOfWeek: number,
      startTime: string,
      endTime: string,
      classroomId: number,
      classroomName: string,
      buildingName: string
    ) => {
      setState((prev) => {
        // Önce unscheduled'dan bul
        const session = prev.unscheduledSessions.find(
          (s) => s.tempId === sessionTempId
        );
        if (!session) return prev;

        // Auto-fill classroom from course if not provided
        let resolvedClassroomId = classroomId;
        let resolvedClassroomName = classroomName;
        let resolvedBuildingName = buildingName;

        if (!resolvedClassroomId) {
          const course = prev.courses.find((c) => c.tempId === session.courseTempId);
          if (course) {
            if (session.sessionType === 'Theoretical' && course.theoreticalClassroomId) {
              resolvedClassroomId = course.theoreticalClassroomId;
              resolvedClassroomName = course.theoreticalClassroomName ?? '';
              resolvedBuildingName = course.theoreticalBuildingName ?? '';
            } else if (session.sessionType === 'Practical' && course.practicalClassroomId) {
              resolvedClassroomId = course.practicalClassroomId;
              resolvedClassroomName = course.practicalClassroomName ?? '';
              resolvedBuildingName = course.practicalBuildingName ?? '';
            }
          }
        }

        const scheduled: ScheduledSession = {
          ...session,
          dayOfWeek,
          startTime,
          endTime,
          classroomId: resolvedClassroomId,
          classroomName: resolvedClassroomName,
          buildingName: resolvedBuildingName,
        };

        const newScheduled = [...prev.scheduledSessions, scheduled];

        return {
          ...prev,
          unscheduledSessions: prev.unscheduledSessions.filter(
            (s) => s.tempId !== sessionTempId
          ),
          scheduledSessions: newScheduled,
          conflicts: detectConflicts(newScheduled),
          isDirty: true,
          validationResult: null,
        };
      });
    },
    [detectConflicts]
  );

  const unscheduleSession = useCallback(
    (sessionTempId: string) => {
      setState((prev) => {
        const session = prev.scheduledSessions.find(
          (s) => s.tempId === sessionTempId
        );
        if (!session) return prev;

        // Kilitli ders oturumu çıkarılamaz
        const course = prev.courses.find((c) => c.tempId === session.courseTempId);
        if (course?.isLocked) return prev;

        const unscheduled: UnscheduledSession = {
          tempId: session.tempId,
          courseTempId: session.courseTempId,
          courseName: session.courseName,
          courseCode: session.courseCode,
          teacherId: session.teacherId,
          teacherName: session.teacherName,
          sessionType: session.sessionType,
          sessionIndex: session.sessionIndex,
          isExisting: session.isExisting,
          originalTemplateId: session.originalTemplateId,
        };

        const newScheduled = prev.scheduledSessions.filter(
          (s) => s.tempId !== sessionTempId
        );

        return {
          ...prev,
          unscheduledSessions: [...prev.unscheduledSessions, unscheduled],
          scheduledSessions: newScheduled,
          conflicts: detectConflicts(newScheduled),
          isDirty: true,
          validationResult: null,
        };
      });
    },
    [detectConflicts]
  );

  const moveSession = useCallback(
    (
      sessionTempId: string,
      dayOfWeek: number,
      startTime: string,
      endTime: string,
      classroomId: number,
      classroomName: string,
      buildingName: string
    ) => {
      setState((prev) => {
        // Kilitli ders oturumu taşınamaz
        const session = prev.scheduledSessions.find((s) => s.tempId === sessionTempId);
        if (!session) return prev;
        const course = prev.courses.find((c) => c.tempId === session.courseTempId);
        if (course?.isLocked) return prev;

        const newScheduled = prev.scheduledSessions.map((s) =>
          s.tempId === sessionTempId
            ? { ...s, dayOfWeek, startTime, endTime, classroomId, classroomName, buildingName }
            : s
        );

        return {
          ...prev,
          scheduledSessions: newScheduled,
          conflicts: detectConflicts(newScheduled),
          isDirty: true,
          validationResult: null,
        };
      });
    },
    [detectConflicts]
  );

  // ─── CHECK CONFLICT FOR PREVIEW (before placing) ────────────────────────
  const checkDropConflicts = useCallback(
    (
      teacherId: number,
      classroomId: number,
      dayOfWeek: number,
      startTime: string,
      endTime: string,
      excludeSessionId?: string
    ): LocalConflict[] => {
      return checkDropConflictsUtil(
        state.scheduledSessions,
        teacherId,
        classroomId,
        dayOfWeek,
        startTime,
        endTime,
        excludeSessionId
      );
    },
    [state.scheduledSessions]
  );

  // ─── BATCH VALIDATION ────────────────────────────────────────────────────
  const buildBatchRequest = useCallback((): BatchValidationRequest | null => {
    if (!state.targetSemesterId || state.scheduledSessions.length === 0) return null;

    // Kilitli mevcut dersleri atla — sadece yeni ve kilidi açılmış dersleri dahil et
    const actionableCourseIds = new Set(
      state.courses
        .filter((c) => !c.isLocked)
        .map((c) => c.tempId)
    );

    // Kursları ve oturumlarını grupla
    const courseMap = new Map<string, { course: DnDDraftCourse; sessions: ScheduledSession[] }>();

    for (const session of state.scheduledSessions) {
      if (!actionableCourseIds.has(session.courseTempId)) continue;
      const course = state.courses.find((c) => c.tempId === session.courseTempId);
      if (!course) continue;

      if (!courseMap.has(session.courseTempId)) {
        courseMap.set(session.courseTempId, { course, sessions: [] });
      }
      courseMap.get(session.courseTempId)!.sessions.push(session);
    }

    if (courseMap.size === 0) return null;

    // Öğretmen atanmamış dersleri kontrol et
    for (const [, { course }] of courseMap) {
      if (!course.teacherId) {
        toast.error(`"${course.courseCode}" dersine öğretmen atanmamış. Lütfen önce öğretmen atayın.`);
        return null;
      }
    }

    // Mevcut oturum şablonlarının ID'lerini topla (self-conflict önleme)
    const excludeTemplateIds: number[] = [];

    const batchCourses: BatchDraftCourse[] = [];
    for (const [, { course, sessions }] of courseMap) {
      batchCourses.push({
        tempId: course.tempId,
        courseName: course.courseName,
        courseCode: course.courseCode,
        teacherId: course.teacherId || 0,
        originalCourseId: course.originalCourseId,
        theoreticalAbsenceLimit: course.theoreticalAbsenceLimit,
        practicalAbsenceLimit: course.practicalAbsenceLimit,
        theoreticalAbsenceLimitPercentage: course.theoreticalAbsenceLimitPercentage,
        practicalAbsenceLimitPercentage: course.practicalAbsenceLimitPercentage,
        sessionTemplates: sessions.map((s): BatchDraftSession => {
          if (s.originalTemplateId) {
            excludeTemplateIds.push(s.originalTemplateId);
          }
          return {
            tempId: s.tempId,
            sessionType: s.sessionType,
            dayOfWeek: s.dayOfWeek,
            classroomId: s.classroomId,
            startTime: s.startTime,
            endTime: s.endTime,
            originalTemplateId: s.originalTemplateId,
          };
        }),
      });
    }

    return {
      targetSemesterId: state.targetSemesterId,
      courses: batchCourses,
      excludeTemplateIds: excludeTemplateIds.length > 0 ? excludeTemplateIds : undefined,
    };
  }, [state.targetSemesterId, state.courses, state.scheduledSessions]);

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
    } catch (error: unknown) {
      setState((prev) => ({ ...prev, isValidating: false }));
      let message = 'Doğrulama sırasında hata oluştu';
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosErr = error as any;
        message = axiosErr.response?.data?.error || axiosErr.response?.data?.message || message;
      } else if (error instanceof Error) {
        message = error.message;
      }
      toast.error(message);
      return null;
    }
  }, [buildBatchRequest]);

  // ─── BATCH APPLY ─────────────────────────────────────────────────────────
  const applyBatch = useCallback(async (): Promise<boolean> => {
    const request = buildBatchRequest();
    if (!request) {
      toast.warning('Uygulanacak ders bulunamadı. Yeni ders ekleyin veya mevcut bir dersin kilidini açın.');
      return false;
    }

    // Frontend time range validation (06:00-22:00)
    const minTime = 6 * 60; // 06:00
    const maxTime = 22 * 60; // 22:00
    for (const course of request.courses) {
      for (const st of course.sessionTemplates) {
        const [sh = 0, sm = 0] = st.startTime.split(':').map(Number);
        const [eh = 0, em = 0] = st.endTime.split(':').map(Number);
        const startMin = sh * 60 + sm;
        const endMin = eh * 60 + em;
        if (startMin < minTime || endMin > maxTime) {
          toast.error(`"${course.courseCode}" dersinin oturum saati geçersiz: ${st.startTime} - ${st.endTime}. Saatler 06:00-22:00 aralığında olmalıdır.`);
          return false;
        }
      }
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

        setState({
          targetSemesterId: null,
          courses: [],
          unscheduledSessions: [],
          scheduledSessions: [],
          conflicts: [],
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

        return true;
      } else {
        toast.error(result.errorMessage || 'Program uygulanırken hata oluştu');
        setState((prev) => ({ ...prev, isApplying: false }));
        return false;
      }
    } catch (error: unknown) {
      setState((prev) => ({ ...prev, isApplying: false }));
      let message = 'Program uygulanırken hata oluştu';
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosErr = error as any;
        message = axiosErr.response?.data?.error || axiosErr.response?.data?.message || message;
      } else if (error instanceof Error) {
        message = error.message;
      }
      toast.error(message);
      return false;
    }
  }, [buildBatchRequest, user?.id]);

  // ─── EDIT MODE ──────────────────────────────────────────────────────────
  const enterEditMode = useCallback(() => {
    setIsEditMode(true);
    toast.info('Düzenleme modu aktif');
  }, []);

  const exitEditMode = useCallback((discard: boolean) => {
    setIsEditMode(false);
    if (discard) {
      // Discard changes — reload from API
      const semesterId = state.targetSemesterId;
      setState((prev) => ({
        ...prev,
        courses: [],
        unscheduledSessions: [],
        scheduledSessions: [],
        conflicts: [],
        validationResult: null,
        isDirty: false,
      }));
      if (semesterId) {
        loadCoursesFromApi(semesterId, false);
      }
      toast.info('Değişiklikler iptal edildi');
    }
  }, [state.targetSemesterId, loadCoursesFromApi]);

  // ─── CLEAR ALL / UNLOCKED ─────────────────────────────────────────────
  const clearAll = useCallback(() => {
    setState({
      targetSemesterId: null,
      courses: [],
      unscheduledSessions: [],
      scheduledSessions: [],
      conflicts: [],
      validationResult: null,
      isValidating: false,
      isApplying: false,
      isDirty: false,
    });
    setIsEditMode(false);
    try {
      localStorage.removeItem(getStorageKey(user?.id));
    } catch {
      // ignore
    }
  }, [user?.id]);

  const clearUnlocked = useCallback(() => {
    setState((prev) => {
      const lockedIds = new Set(prev.courses.filter(c => c.isLocked).map(c => c.tempId));
      const newScheduled = prev.scheduledSessions.filter(s => lockedIds.has(s.courseTempId));
      return {
        ...prev,
        courses: prev.courses.filter(c => c.isLocked),
        unscheduledSessions: prev.unscheduledSessions.filter(s => lockedIds.has(s.courseTempId)),
        scheduledSessions: newScheduled,
        conflicts: detectConflictsFromSessions(newScheduled, lockedIds),
        isDirty: true,
        validationResult: null,
      };
    });
  }, []);

  // ─── COMPUTED ────────────────────────────────────────────────────────────
  const totalCourses = state.courses.length;
  const totalSessions = state.unscheduledSessions.length + state.scheduledSessions.length;
  const scheduledCount = state.scheduledSessions.length;
  const unscheduledCount = state.unscheduledSessions.length;
  const hasConflicts = state.conflicts.length > 0;

  // Ders düzeyinde veya önceki oturumdan derslik bilgisini getir (auto-fill)
  const getDefaultClassroom = useCallback(
    (
      courseTempId: string,
      sessionType: string
    ): { classroomId: number; classroomName: string; buildingName: string } | null => {
      // Priority 1: Course-level classroom setting
      const course = state.courses.find((c) => c.tempId === courseTempId);
      if (course) {
        if (sessionType === 'Theoretical' && course.theoreticalClassroomId && course.theoreticalClassroomId > 0) {
          return {
            classroomId: course.theoreticalClassroomId,
            classroomName: course.theoreticalClassroomName || '',
            buildingName: course.theoreticalBuildingName || '',
          };
        }
        if (sessionType === 'Practical' && course.practicalClassroomId && course.practicalClassroomId > 0) {
          return {
            classroomId: course.practicalClassroomId,
            classroomName: course.practicalClassroomName || '',
            buildingName: course.practicalBuildingName || '',
          };
        }
      }

      // Priority 2: Fallback to already-scheduled session
      const match = state.scheduledSessions.find(
        (s) =>
          s.courseTempId === courseTempId &&
          s.sessionType === sessionType &&
          s.classroomId > 0
      );
      if (!match) return null;
      return {
        classroomId: match.classroomId,
        classroomName: match.classroomName,
        buildingName: match.buildingName,
      };
    },
    [state.courses, state.scheduledSessions]
  );

  // Kursları unscheduled oturumlarıyla grupla (palette için)
  const courseSessionGroups = useMemo(() => {
    return state.courses.map((course) => ({
      course,
      unscheduled: state.unscheduledSessions.filter(
        (s) => s.courseTempId === course.tempId
      ),
      scheduled: state.scheduledSessions.filter(
        (s) => s.courseTempId === course.tempId
      ),
    }));
  }, [state.courses, state.unscheduledSessions, state.scheduledSessions]);

  // ─── RETURN ──────────────────────────────────────────────────────────────
  return {
    state,
    semesters,
    isLoadingExisting,
    isEditMode,
    // Semester
    setTargetSemester,
    // Edit mode
    enterEditMode,
    exitEditMode,
    // CRUD
    addCourse,
    updateCourse,
    removeCourse,
    removeSession,
    addSessionToCourse,
    toggleCourseLock,
    lockedCourseIds,
    // Session scheduling
    scheduleSession,
    unscheduleSession,
    moveSession,
    // Conflict
    checkDropConflicts,
    getDefaultClassroom,
    // Validation & Apply
    validateBatch,
    applyBatch,
    // Reset
    clearAll,
    clearUnlocked,
    // Computed
    totalCourses,
    totalSessions,
    scheduledCount,
    unscheduledCount,
    hasConflicts,
    courseSessionGroups,
  };
}

export default useDnDSchedule;
