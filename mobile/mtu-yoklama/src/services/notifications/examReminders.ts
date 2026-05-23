import * as Notifications from 'expo-notifications';
import i18n from '@/i18n';
import type { ExamSession } from '@services/api/examApi';

const REMINDER_KIND = 'examReminder';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const TWO_HOURS_MS = 2 * HOUR_MS;

export async function ensureNotificationPermission(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status === 'granted') return true;
    const { status: req } = await Notifications.requestPermissionsAsync();
    return req === 'granted';
  } catch {
    return false;
  }
}

async function cancelExistingExamReminders(): Promise<void> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      const kind = (item.content?.data as { kind?: string } | undefined)?.kind;
      if (kind === REMINDER_KIND && item.identifier) {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }
  } catch (err) {
    console.warn('[examReminders] cancel failed', err);
  }
}

export async function scheduleExamReminders(exams: ExamSession[]): Promise<void> {
  const allowed = await ensureNotificationPermission();
  if (!allowed) return;

  await cancelExistingExamReminders();

  const now = Date.now();

  for (const exam of exams) {
    const examTimeMs = new Date(exam.startDateTime).getTime();
    if (!Number.isFinite(examTimeMs) || examTimeMs <= now) continue;

    const triggers = [
      { fireAt: examTimeMs - DAY_MS, label: 'dayBefore' },
      { fireAt: examTimeMs - TWO_HOURS_MS, label: 'twoHoursBefore' },
    ].filter((t) => t.fireAt > now + 60_000);

    const typeKey = `exam.${exam.examType.toLowerCase()}`;
    const typeLabel = i18n.t(typeKey, { defaultValue: exam.examTypeName });

    for (const trigger of triggers) {
      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: i18n.t('exam.reminderTitle'),
            body: i18n.t('exam.reminderBody', {
              type: typeLabel,
              courseCode: exam.courseCode,
              classroom: exam.classroomName,
            }),
            data: {
              kind: REMINDER_KIND,
              screen: 'ExamSchedule',
              examSessionId: exam.id,
              triggerLabel: trigger.label,
            },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(trigger.fireAt),
          },
        });
      } catch (err) {
        console.warn('[examReminders] schedule failed', err);
      }
    }
  }
}

export async function clearAllExamReminders(): Promise<void> {
  await cancelExistingExamReminders();
}
