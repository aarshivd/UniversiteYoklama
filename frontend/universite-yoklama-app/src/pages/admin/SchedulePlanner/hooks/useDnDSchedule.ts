import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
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
import { DAYS_OF_WEEK } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// STORAGE KEY
// ═══════════════════════════════════════════════════════════════════════════════

const getStorageKey = (userId: number | undefined) =>
  `dnd-schedule-planner-${userId || 'unknown'}`;

// ═══════════════════════════════════════════════════════════════════════════════
// HELPER: Zaman örtüşme kontrolü
// ═══════════════════════════════════════════════════════════════════════════════

function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

function timesOverlap(
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean {
  const s1 = timeToMinutes(start1);
  const e1 = timeToMinutes(end1);
  const s2 = timeToMinutes(start2);
  const e2 = timeToMinutes(end2);
  return s1 < e2 && s2 < e1;
}

function getDayLabel(day: number): string {
  return DAYS_OF_WEEK.find((d) => d.value === day)?.label || `Gün ${day}`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// PURE CONFLICT DETECTION (can be called outside hooks)
// ═══════════════════════════════════════════════════════════════════════════════

function detectConflictsFromSessions(
  sessions: ScheduledSession[],
  lockedCourseIds?: Set<string>
): LocalConflict[] {
  const conflicts: LocalConflict[] = [];

  for (let i = 0; i < sessions.length; i++) {
    for (let j = i + 1; j < sessions.length; j++) {
      const a = sessions[i];
      const b = sessions[j];

      // İki kilitli mevcut oturum arasında çakışma kontrolü yapma (DB'de zaten mevcut)
      if (lockedCourseIds?.has(a.courseTempId) && lockedCourseIds?.has(b.courseTempId))
        continue;

      if (a.dayOfWeek !== b.dayOfWeek) continue;
      if (!timesOverlap(a.startTime, a.endTime, b.startTime, b.endTime)) continue;

      if (a.teacherId === b.teacherId) {
        conflicts.push({
          type: 'teacher',
          session1Id: a.tempId,
          session2Id: b.tempId,
          message: `${a.teacherName}: ${a.courseCode} (${a.startTime}-${a.endTime}) ↔ ${b.courseCode} (${b.startTime}-${b.endTime}) — ${getDayLabel(a.dayOfWeek)}`,
        });
      }

      if (a.classroomId === b.classroomId && a.classroomId > 0) {
        conflicts.push({
          type: 'classroom',
          session1Id: a.tempId,
          session2Id: b.tempId,
          message: `${a.classroomName}: ${a.courseCode} (${a.startTime}-${a.endTime}) ↔ ${b.courseCode} (${b.startTime}-${b.endTime}) — ${getDayLabel(a.dayOfWeek)}`,
        });
      }
    }
  }

  return conflicts;
}

// ═══════════════════════════════════════════════════════════════════════════════
// HOOK
// ═══════════════════════════════════════════════════════════════════════════════

export function useDnDSchedule() {
  const { user } = useAuth();

  // ─── STATE ───────────────────────────────────────────────────────────────
  const [state, setState] = useState<DnDPlannerState>(() => {
    try {
      const stored = localStorage.getItem(getStorageKey(user?.id));
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          ...parsed,
          conflicts: detectConflictsFromSessions(parsed.scheduledSessions || []),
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
      unscheduledSessions: [],
      scheduledSessions: [],
      conflicts: [],
      validationResult: null,
      isValidating: false,
      isApplying: false,
      isDirty: false,
    };
  });

  // ─── PERSIST TO LOCAL STORAGE ────────────────────────────────────────────
  useEffect(() => {
    const { conflicts, validationResult, isValidating, isApplying, ...persistable } = state;
    try {
      localStorage.setItem(getStorageKey(user?.id), JSON.stringify(persistable));
    } catch {
      // ignore
    }
  }, [state, user?.id]);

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

          // Teorik oturumlar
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

          // Uygulama oturumlar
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

        toast.success(`${newCourses.length} mevcut ders yüklendi`);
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

        const scheduled: ScheduledSession = {
          ...session,
          dayOfWeek,
          startTime,
          endTime,
          classroomId,
          classroomName,
          buildingName,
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
      const conflicts: LocalConflict[] = [];
      const sessions = state.scheduledSessions.filter(
        (s) => s.tempId !== excludeSessionId
      );

      for (const s of sessions) {
        if (s.dayOfWeek !== dayOfWeek) continue;
        if (!timesOverlap(startTime, endTime, s.startTime, s.endTime)) continue;

        if (s.teacherId === teacherId) {
          conflicts.push({
            type: 'teacher',
            session1Id: 'preview',
            session2Id: s.tempId,
            message: `${s.teacherName}: ${s.courseCode} (${s.startTime}-${s.endTime}) — ${getDayLabel(dayOfWeek)}`,
          });
        }
        if (s.classroomId === classroomId && classroomId > 0) {
          conflicts.push({
            type: 'classroom',
            session1Id: 'preview',
            session2Id: s.tempId,
            message: `${s.classroomName}: ${s.courseCode} (${s.startTime}-${s.endTime}) — ${getDayLabel(dayOfWeek)}`,
          });
        }
      }

      return conflicts;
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

    // Mevcut oturum şablonlarının ID'lerini topla (self-conflict önleme)
    const excludeTemplateIds: number[] = [];

    const batchCourses: BatchDraftCourse[] = [];
    for (const [, { course, sessions }] of courseMap) {
      batchCourses.push({
        tempId: course.tempId,
        courseName: course.courseName,
        courseCode: course.courseCode,
        teacherId: course.teacherId,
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
      const message =
        error instanceof Error ? error.message : 'Doğrulama sırasında hata oluştu';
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
      const message =
        error instanceof Error ? error.message : 'Program uygulanırken hata oluştu';
      toast.error(message);
      return false;
    }
  }, [buildBatchRequest, user?.id]);

  // ─── CLEAR ALL ───────────────────────────────────────────────────────────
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
    try {
      localStorage.removeItem(getStorageKey(user?.id));
    } catch {
      // ignore
    }
  }, [user?.id]);

  // ─── COMPUTED ────────────────────────────────────────────────────────────
  const totalCourses = state.courses.length;
  const totalSessions = state.unscheduledSessions.length + state.scheduledSessions.length;
  const scheduledCount = state.scheduledSessions.length;
  const unscheduledCount = state.unscheduledSessions.length;
  const hasConflicts = state.conflicts.length > 0;

  // İlk yerleştirilen aynı ders+tür oturumunun dersliğini getir (auto-fill)
  const getDefaultClassroom = useCallback(
    (
      courseTempId: string,
      sessionType: string
    ): { classroomId: number; classroomName: string; buildingName: string } | null => {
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
    [state.scheduledSessions]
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
    // Semester
    setTargetSemester,
    // CRUD
    addCourse,
    removeCourse,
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
