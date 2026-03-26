import type { ScheduledExam, ExamLocalConflict } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// EXAM CONFLICT DETECTION UTILITIES
// ═══════════════════════════════════════════════════════════════════════════════

function parseDateTime(dateTimeStr: string): number {
  return new Date(dateTimeStr).getTime();
}

function dateTimesOverlap(
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean {
  const s1 = parseDateTime(start1);
  const e1 = parseDateTime(end1);
  const s2 = parseDateTime(start2);
  const e2 = parseDateTime(end2);
  return s1 < e2 && s2 < e1;
}

function formatDateTimeLabel(dt: string): string {
  try {
    const d = new Date(dt);
    const day = d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
    const time = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    return `${day} ${time}`;
  } catch {
    return dt;
  }
}

/**
 * Detect conflicts among ScheduledExam[].
 * Optionally skip conflicts between two locked exams (already in DB).
 */
export function detectExamConflicts(
  exams: ScheduledExam[],
  lockedExamIds?: Set<string>
): ExamLocalConflict[] {
  const conflicts: ExamLocalConflict[] = [];

  for (let i = 0; i < exams.length; i++) {
    for (let j = i + 1; j < exams.length; j++) {
      const a = exams[i]!;
      const b = exams[j]!;

      // Skip conflicts between two locked exams
      if (lockedExamIds?.has(a.tempId) && lockedExamIds?.has(b.tempId)) continue;

      if (!dateTimesOverlap(a.startDateTime, a.endDateTime, b.startDateTime, b.endDateTime))
        continue;

      // Teacher conflict
      if (a.teacherId && b.teacherId && a.teacherId === b.teacherId) {
        conflicts.push({
          type: 'teacher',
          exam1Id: a.tempId,
          exam2Id: b.tempId,
          message: `${a.teacherName || 'Öğretmen'}: ${a.courseCode} (${formatDateTimeLabel(a.startDateTime)}) ↔ ${b.courseCode} (${formatDateTimeLabel(b.startDateTime)})`,
        });
      }

      // Classroom conflict
      if (a.classroomId && b.classroomId && a.classroomId === b.classroomId) {
        conflicts.push({
          type: 'classroom',
          exam1Id: a.tempId,
          exam2Id: b.tempId,
          message: `${a.classroomName}: ${a.courseCode} (${formatDateTimeLabel(a.startDateTime)}) ↔ ${b.courseCode} (${formatDateTimeLabel(b.startDateTime)})`,
        });
      }
    }
  }

  return conflicts;
}

/**
 * Check drop conflicts for DnD preview (before placing).
 */
export function checkExamDropConflicts(
  exams: ScheduledExam[],
  teacherId: number | undefined,
  classroomId: number,
  startDateTime: string,
  endDateTime: string,
  excludeExamId?: string
): ExamLocalConflict[] {
  const conflicts: ExamLocalConflict[] = [];
  const filtered = exams.filter((e) => e.tempId !== excludeExamId);

  for (const e of filtered) {
    if (!dateTimesOverlap(startDateTime, endDateTime, e.startDateTime, e.endDateTime))
      continue;

    if (teacherId && e.teacherId && e.teacherId === teacherId) {
      conflicts.push({
        type: 'teacher',
        exam1Id: 'preview',
        exam2Id: e.tempId,
        message: `${e.teacherName || 'Öğretmen'}: ${e.courseCode} (${formatDateTimeLabel(e.startDateTime)})`,
      });
    }

    if (classroomId && e.classroomId && e.classroomId === classroomId) {
      conflicts.push({
        type: 'classroom',
        exam1Id: 'preview',
        exam2Id: e.tempId,
        message: `${e.classroomName}: ${e.courseCode} (${formatDateTimeLabel(e.startDateTime)})`,
      });
    }
  }

  return conflicts;
}
