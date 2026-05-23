import React, { useCallback } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  Bell, Clock, Zap,
} from 'lucide-react-native';
import { DashboardScaffold } from '@components/scaffolds/DashboardScaffold';
import { PageHero } from '@components/layout/PageHero';
import { SessionCard } from '@components/cards/SessionCard';
import { StudentRow } from '@components/cards/StudentRow';
import { SectionHeader } from '@components/ui/SectionHeader';
import { Tag } from '@components/ui/Tag';
import { GlassCard } from '@components/glass/GlassCard';
import { GlassListItem } from '@components/glass/GlassListItem';
import { Badge } from '@components/ui/Badge';
import { useTheme } from '@theme/ThemeContext';
import { useAuthStore } from '@store/authStore';
import { useTeacherDashboard } from '@hooks/useTeacherDashboard';
import { useUpcomingExams, useStartExamSession } from '@hooks/useTeacherAttendance';
import { useNotifications } from '@hooks/useNotifications';
import type {
  TeacherTodaySchedule, TeacherActiveSession, UpcomingExamSession,
} from '@/types/teacher.types';

type TeacherStackParamList = {
  TeacherTabs: undefined;
  LiveSession: { sessionId: number };
  SessionHistory: undefined;
  CourseDetail: { courseId: number };
  CourseStudents: { courseId: number; courseName: string };
  Notifications: undefined;
  Settings: undefined;
  TeacherReports: undefined;
  StartAttendance: undefined;
};

type Nav = NativeStackNavigationProp<TeacherStackParamList>;

function getGreeting(t: (k: string) => string): string {
  const h = new Date().getHours();
  if (h < 12) return t('teacher.goodMorning');
  if (h < 18) return t('teacher.goodDay');
  if (h < 21) return t('teacher.goodEvening');
  return t('teacher.goodNight');
}

export default function TeacherHomeScreen() {
  const navigation = useNavigation<Nav>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, withOpacity } = useTheme();
  const { user } = useAuthStore();
  const { dashboard, loading, refreshing, refresh } = useTeacherDashboard();
  const { exams: upcomingExams } = useUpcomingExams();
  const startExamMutation = useStartExamSession();
  const { unreadCount } = useNotifications();

  const stats = dashboard?.statistics;

  const todayExams = React.useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    return upcomingExams.filter((e) => {
      const start = new Date(e.startDateTime);
      return start >= today && start < tomorrow;
    });
  }, [upcomingExams]);

  const handleStartExam = useCallback(async (exam: UpcomingExamSession) => {
    if (exam.hasActiveSession && exam.activeSessionId) {
      navigation.navigate('LiveSession', { sessionId: exam.activeSessionId });
      return;
    }
    try {
      const result = await startExamMutation.mutateAsync({
        examSessionId: exam.examSessionId,
        durationMinutes: exam.durationMinutes || 60,
      });
      navigation.navigate('LiveSession', { sessionId: result.id });
    } catch {
      // alert/toast handled by upstream
    }
  }, [navigation, startExamMutation]);

  const handleScheduleItemPress = useCallback((item: TeacherTodaySchedule) => {
    if (item.hasActiveSession && item.activeSessionId) {
      navigation.navigate('LiveSession', { sessionId: item.activeSessionId });
    } else {
      navigation.navigate('StartAttendance' as never);
    }
  }, [navigation]);

  const handleActiveSessionPress = useCallback((session: TeacherActiveSession) => {
    navigation.navigate('LiveSession', { sessionId: session.sessionId });
  }, [navigation]);

  const hero = (
    <PageHero
      greeting={getGreeting(t)}
      title={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`}
      rightSlot={
        <View style={{ position: 'relative' }}>
          <Pressable
            onPress={() => navigation.navigate('Notifications')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('notifications.title')}
            style={{ padding: 10 }}
          >
            <Bell size={24} color={colors.text.secondary} />
          </Pressable>
          {unreadCount > 0 && (
            <View
              style={{
                position: 'absolute',
                top: 4,
                right: 4,
                minWidth: 16,
                height: 16,
                borderRadius: 8,
                backgroundColor: colors.status.error.DEFAULT,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 3,
              }}
            >
              <Text style={{ color: '#FFF', fontSize: 10, fontWeight: '700' }}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </Text>
            </View>
          )}
        </View>
      }
    />
  );

  return (
    <DashboardScaffold hero={hero} refreshing={refreshing} onRefresh={refresh}>
      {/* Üstteki "prominent banner" KALDIRILDI (kullanıcı isteği — duplicate görünüm).
          KPI grid de kaldırılmıştı. Home odak: Aktif Oturum + Bugünkü Program. */}

      {(dashboard?.activeSessions?.length ?? 0) > 0 && (
        <View>
          <SectionHeader
            title={t('teacher.activeSession')}
            icon={<Badge text={t('teacher.liveLabel')} variant="error" />}
          />
          {dashboard!.activeSessions.map((session) => (
            <SessionCard
              key={session.sessionId}
              courseCode={session.courseCode}
              courseName={session.courseName}
              classroom={session.classroomName}
              startTime={session.startTime.slice(0, 5)}
              endTime={session.endTime.slice(0, 5)}
              status="live"
              // Devam Et butonu KALDIRILDI — tüm kart tıklanabilir
              onPress={() => handleActiveSessionPress(session)}
            />
          ))}
        </View>
      )}

      {(() => {
        // Bugünkü programı kategorize et:
        // - past:    bitiş zamanı geçmiş, hâlâ aktif yoklama oturumu YOK
        // - active:  şu an aktif (yoklama başlamış veya canStart 30dk pencere içinde)
        // - upcoming: ileriki saatte
        const items = dashboard?.todaySchedule ?? [];
        const now = new Date();
        const parseHHmm = (hhmm: string): Date => {
          const [h = 0, m = 0] = hhmm.slice(0, 5).split(':').map(Number);
          const d = new Date(now);
          d.setHours(h, m, 0, 0);
          return d;
        };
        type Bucket = 'past' | 'active' | 'upcoming';
        const categorized = items.map((item) => {
          const start = parseHHmm(item.startTime);
          const end = parseHHmm(item.endTime);
          let bucket: Bucket;
          if (item.hasActiveSession) bucket = 'active';
          else if (now > end) bucket = 'past';
          else if (now >= new Date(start.getTime() - 30 * 60_000) && now <= end) bucket = 'active';
          else bucket = 'upcoming';
          return { item, bucket, start, end };
        });
        // Sıralama: active → upcoming → past
        const order: Record<Bucket, number> = { active: 0, upcoming: 1, past: 2 };
        const sorted = [...categorized].sort((a, b) => {
          if (a.bucket !== b.bucket) return order[a.bucket] - order[b.bucket];
          return a.start.getTime() - b.start.getTime();
        });

        return (
          <View>
            <SectionHeader title={t('teacher.todaySchedule')} />
            {loading ? (
              <GlassCard style={{ marginBottom: 10 }}>
                <Text style={{ color: colors.text.tertiary, textAlign: 'center' }}>
                  {t('common.loading')}
                </Text>
              </GlassCard>
            ) : sorted.length === 0 ? (
              <GlassCard style={{ marginBottom: 16 }}>
                <Text style={{ color: colors.text.tertiary, textAlign: 'center' }}>
                  {t('teacher.noTodaySessions')}
                </Text>
              </GlassCard>
            ) : (
              sorted.map(({ item, bucket }) => {
                const status = bucket === 'active' && item.hasActiveSession ? 'live'
                  : bucket === 'active' ? 'upcoming'
                  : bucket === 'upcoming' ? 'upcoming'
                  : 'past';
                const ctaLabel = bucket === 'active' && item.hasActiveSession
                  ? t('teacher.continueSession')
                  : bucket === 'active'
                  ? t('teacher.startSessionBtn')
                  : bucket === 'upcoming'
                  ? t('teacher.notStartedYet')
                  : t('teacher.sessionCompleted');
                const isInteractive = bucket === 'active';
                return (
                  <SessionCard
                    key={`${item.courseId}-${item.startTime}`}
                    courseCode={item.courseCode}
                    courseName={item.courseName}
                    classroom={item.classroomName}
                    startTime={item.startTime.slice(0, 5)}
                    endTime={item.endTime.slice(0, 5)}
                    status={status as 'live' | 'upcoming' | 'past'}
                    ctaLabel={ctaLabel}
                    onCtaPress={isInteractive ? () => handleScheduleItemPress(item) : undefined}
                    onPress={isInteractive ? () => handleScheduleItemPress(item) : undefined}
                  />
                );
              })
            )}
          </View>
        );
      })()}

      {todayExams.length > 0 && (
        <View>
          <SectionHeader
            title={t('teacher.todayExams')}
            icon={<Badge text={String(todayExams.length)} variant="error" />}
          />
          {todayExams.map((exam) => {
            const start = new Date(exam.startDateTime);
            const end = new Date(exam.endDateTime);
            const startStr = start.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
            const endStr = end.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
            const status = exam.hasActiveSession ? 'live' : exam.isReady ? 'live' : 'upcoming';
            const ctaLabel = exam.hasActiveSession
              ? t('teacher.continueSession')
              : exam.isReady ? t('teacher.startNow') : t('teacher.examLabel');
            return (
              <SessionCard
                key={`exam-${exam.examSessionId}`}
                courseCode={`${exam.courseCode} · ${exam.examTypeName}`}
                courseName={exam.courseName}
                classroom={exam.classroomName ?? ''}
                startTime={startStr}
                endTime={endStr}
                status={status}
                ctaLabel={ctaLabel}
                onCtaPress={() => exam.isReady || exam.hasActiveSession ? handleStartExam(exam) : undefined}
                onPress={() => exam.isReady || exam.hasActiveSession ? handleStartExam(exam) : undefined}
              />
            );
          })}
        </View>
      )}

      {(dashboard?.riskStudents?.length ?? 0) > 0 && (
        <View>
          <SectionHeader
            title={t('teacher.riskStudentsTitle')}
            icon={<Badge text={String(dashboard!.riskStudents.length)} variant="warning" />}
            actionLabel={t('teacher.viewAll')}
            onAction={() => navigation.navigate('TeacherReports' as never)}
          />
          {dashboard!.riskStudents.slice(0, 5).map((student) => (
            <StudentRow
              key={`${student.studentId}-${student.courseId}`}
              fullName={student.fullName}
              studentNumber={`${student.courseCode} · %${Math.round(student.attendanceRate)}`}
              rightSlot={
                <Tag
                  label={student.riskLevel === 'Critical' ? t('teacher.failedLabel') : t('teacher.riskyLabel')}
                  tone={student.riskLevel === 'Critical' ? 'danger' : 'warning'}
                />
              }
            />
          ))}
        </View>
      )}

      {(() => {
        const activities = (dashboard?.recentActivities ?? []).filter(
          (a) => !/^(LOGIN|LOGOUT|TOKEN|WEBAUTHN|DPOP|AUTH)/i.test(a.actionType ?? ''),
        );
        if (activities.length === 0) return null;
        return (
        <View>
          <SectionHeader title={t('teacher.recentActivities')} />
          {activities.slice(0, 5).map((activity) => (
            <GlassListItem
              key={activity.id}
              title={activity.description}
              subtitle={new Date(activity.timestamp).toLocaleString('tr-TR', {
                day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
              })}
              left={
                <View style={{
                  width: 32, height: 32, borderRadius: 8,
                  backgroundColor: colors.glass.backgroundMedium,
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  <Clock size={16} color={colors.text.tertiary} />
                </View>
              }
              style={{ marginBottom: 8 }}
            />
          ))}
        </View>
        );
      })()}
    </DashboardScaffold>
  );
}

