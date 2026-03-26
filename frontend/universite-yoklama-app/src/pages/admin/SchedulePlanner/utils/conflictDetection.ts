import type { DraftCourse, LocalConflict, ScheduledSession } from '../types';
import { DAYS_OF_WEEK } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// SHARED CONFLICT DETECTION UTILITIES
// ═══════════════════════════════════════════════════════════════════════════════

function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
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

export function getDayLabel(day: number): string {
  return DAYS_OF_WEEK.find((d) => d.value === day)?.label || `Gün ${day}`;
}

/**
 * Detect conflicts among ScheduledSession[] (used by DnD view).
 * Optionally skip conflicts between two locked courses (already in DB).
 */
export function detectConflictsFromSessions(
  sessions: ScheduledSession[],
  lockedCourseIds?: Set<string>
): LocalConflict[] {
  const conflicts: LocalConflict[] = [];

  for (let i = 0; i < sessions.length; i++) {
    for (let j = i + 1; j < sessions.length; j++) {
      const a = sessions[i]!;
      const b = sessions[j]!;

      if (lockedCourseIds?.has(a.courseTempId) && lockedCourseIds?.has(b.courseTempId))
        continue;

      if (a.dayOfWeek !== b.dayOfWeek) continue;
      if (!timesOverlap(a.startTime, a.endTime, b.startTime, b.endTime)) continue;

      if (a.teacherId === b.teacherId && a.teacherId > 0) {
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

/**
 * Flat session representation for list-view conflict detection.
 */
interface FlatSession {
  tempId: string;
  courseTempId: string;
  courseCode: string;
  teacherId: number;
  teacherName: string;
  classroomId: number;
  classroomName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  sessionType: string;
}

/**
 * Detect conflicts among DraftCourse[] (used by list view).
 * Converts embedded sessionTemplates to flat array, then checks pairwise.
 * Optionally skip locked courses (already in DB).
 */
export function detectConflictsFromTemplates(
  courses: DraftCourse[],
  lockedCourseIds?: Set<string>
): LocalConflict[] {
  const flat: FlatSession[] = [];

  for (const course of courses) {
    for (const st of course.sessionTemplates) {
      flat.push({
        tempId: st.tempId,
        courseTempId: course.tempId,
        courseCode: course.courseCode,
        teacherId: course.teacherId,
        teacherName: course.teacherName,
        classroomId: st.classroomId,
        classroomName: st.classroomName,
        dayOfWeek: st.dayOfWeek,
        startTime: st.startTime,
        endTime: st.endTime,
        sessionType: st.sessionType,
      });
    }
  }

  const conflicts: LocalConflict[] = [];

  for (let i = 0; i < flat.length; i++) {
    for (let j = i + 1; j < flat.length; j++) {
      const a = flat[i]!;
      const b = flat[j]!;

      // Skip conflicts between two locked courses
      if (lockedCourseIds?.has(a.courseTempId) && lockedCourseIds?.has(b.courseTempId))
        continue;

      if (a.dayOfWeek !== b.dayOfWeek) continue;
      if (!timesOverlap(a.startTime, a.endTime, b.startTime, b.endTime)) continue;

      if (a.teacherId === b.teacherId && a.teacherId > 0) {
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

/**
 * Check drop conflicts for DnD preview.
 */
export function checkDropConflictsUtil(
  sessions: ScheduledSession[],
  teacherId: number,
  classroomId: number,
  dayOfWeek: number,
  startTime: string,
  endTime: string,
  excludeSessionId?: string
): LocalConflict[] {
  const conflicts: LocalConflict[] = [];
  const filtered = sessions.filter((s) => s.tempId !== excludeSessionId);

  for (const s of filtered) {
    if (s.dayOfWeek !== dayOfWeek) continue;
    if (!timesOverlap(startTime, endTime, s.startTime, s.endTime)) continue;

    if (s.teacherId === teacherId && teacherId > 0) {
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
}
