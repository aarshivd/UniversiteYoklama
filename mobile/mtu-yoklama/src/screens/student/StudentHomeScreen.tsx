import React, { useCallback, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { QrCode, BookOpen, AlertTriangle, Clock, CheckCircle2, Bell, TrendingUp, Hourglass, Layers, GraduationCap, XCircle } from 'lucide-react-native';
import { DashboardScaffold } from '@components/scaffolds/DashboardScaffold';
import { PageHero } from '@components/layout/PageHero';
import { KpiGrid } from '@components/layout/KpiGrid';
import { KpiTile } from '@components/cards/KpiTile';
import { SectionHeader } from '@components/ui/SectionHeader';
import { GlassCard } from '@components/glass/GlassCard';
import { GlassButton } from '@components/glass/GlassButton';
import { useTheme } from '@theme/ThemeContext';
import { useAuthStore } from '@store/authStore';
import { dashboardApi } from '@services/api/dashboardApi';
import { notificationsApi } from '@services/api/notificationsApi';
import { attendanceApi } from '@services/api/attendanceApi';
import type { PendingAttendance } from '@services/api/attendanceApi';
import type { StudentDashboard, TodayStudentSchedule, StudentRisk } from '@services/api/dashboardApi';
import { useMyAbsences } from '@hooks/useMyAbsences';
import { useUpcomingExamsStudent } from '@hooks/useUpcomingExamsStudent';
import { useNotificationPermission } from '@hooks/useNotificationPermission';
import { scheduleExamReminders } from '@services/notifications/examReminders';
import { RiskBanner } from '@components/banners/RiskBanner';
import { useCurrentSemester } from '@hooks/useCurrentSemester';

type StudentStackParamList = {
  StudentTabs: undefined;
  Notifications: undefined;
  MyExcuses: undefined;
  SubmitExcuse: undefined;
  MyReports: undefined;
  Settings: undefined;
  DeviceChangeRequest: undefined;
  ExamSchedule: undefined;
};

type StudentTabList = {
  Home: undefined;
  Courses: undefined;
  Scanner: undefined;
  History: undefined;
  Profile: undefined;
};
type Nav = BottomTabNavigationProp<StudentTabList, 'Home'> & NativeStackNavigationProp<StudentStackParamList>;

function getGreeting(t: (k: string) => string): string {
  const h = new Date().getHours();
  if (h < 12) return t('dashboard.greeting');
  if (h < 18) return t('dashboard.goodDay');
  if (h < 21) return t('dashboard.goodEvening');
  return t('dashboard.goodNight');
}

export default function StudentHomeScreen() {
  const navigation = useNavigation<Nav>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, spacing } = useTheme();
  const { user } = useAuthStore();
  const { currentSemester } = useCurrentSemester();

  const [dashboard, setDashboard] = useState<StudentDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pendingAttendance, setPendingAttendance] = useState<PendingAttendance | null>(null);

  const { data: absences = [] } = useMyAbsences();
  const failedCourses = absences.filter((a) => a.isFailedByAbsence);
  const warningCourses = absences.filter(
    (a) =>
      !a.isFailedByAbsence &&
      (a.overallRiskLevel === 'Critical' || a.overallRiskLevel === 'Warning'),
  );

  const { next: nextExam, futureExams } = useUpcomingExamsStudent(24);
  const { status: notifPermissionStatus, openSettings: openNotifSettings } = useNotificationPermission();

  React.useEffect(() => {
    if (futureExams.length > 0) {
      void scheduleExamReminders(futureExams);
    }
  }, [futureExams]);

  const examTypeLabelKey = (type?: string) => {
    if (!type) return 'exam.midterm';
    return `exam.${type.toLowerCase()}`;
  };

  const formatExamTime = (isoStr: string): string => {
    const d = new Date(isoStr);
    return `${d.toLocaleDateString(undefined, { weekday: 'short', day: '2-digit', month: 'short' })} · ${d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;
  };

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      const [data, count, pending] = await Promise.all([
        dashboardApi.getStudentDashboard(user.id, currentSemester?.id),
        notificationsApi.getUnreadCount().catch(() => 0),
        attendanceApi.getPendingAttendance(user.id).catch(() => null),
      ]);
      setDashboard(data);
      setUnreadCount(count as number);
      setPendingAttendance(pending);
    } catch {
      // show empty state
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id, currentSemester?.id]);

  React.useEffect(() => { void load(); }, [load]);

  // Web parite: Pending attendance varken 15 saniyede bir polling — öğretmen
  // sonuçlandırınca veya süre dolunca banner kaybolur.
  React.useEffect(() => {
    if (!user?.id) return;
    const interval = setInterval(() => {
      void attendanceApi.getPendingAttendance(user.id)
        .then((p) => setPendingAttendance(p))
        .catch(() => { /* silent */ });
    }, 15_000);
    return () => clearInterval(interval);
  }, [user?.id]);

  const onRefresh = () => { setRefreshing(true); void load(); };

  const stats = dashboard?.statistics;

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
    <DashboardScaffold hero={hero} refreshing={refreshing} onRefresh={onRefresh}>
      <KpiGrid columns={3}>
        <KpiTile
          icon={<TrendingUp size={18} color={colors.input.focusBorder} />}
          label={t('dashboard.attendanceRateTitle')}
          value={loading ? '—' : `%${Math.round(stats?.overallAttendanceRate ?? 0)}`}
          tone="info"
        />
        <KpiTile
          icon={<BookOpen size={18} color={colors.text.secondary} />}
          label={t('courses.myCourses')}
          value={loading ? '—' : stats?.totalCourses ?? 0}
          tone="neutral"
        />
        <KpiTile
          icon={<AlertTriangle size={18} color={(stats?.coursesAtRisk ?? 0) > 0 ? colors.status.warning.DEFAULT : colors.status.success.DEFAULT} />}
          label={t('dashboard.riskyCoursesTitle')}
          value={loading ? '—' : stats?.coursesAtRisk ?? 0}
          tone={(stats?.coursesAtRisk ?? 0) > 0 ? 'warning' : 'success'}
        />
      </KpiGrid>

      <GlassButton
        title={t('courses.qrScan')}
        onPress={() => navigation.navigate('Scanner')}
        variant="accent"
        fullWidth
        size="lg"
        icon={<QrCode size={22} color="#FFFFFF" />}
      />

      {pendingAttendance && (
        <GlassCard
          style={{
            borderWidth: 1.5,
            borderColor: colors.status.warning.DEFAULT,
            backgroundColor: colors.status.warning.light,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{
              width: 40, height: 40, borderRadius: 12,
              backgroundColor: colors.status.warning.DEFAULT,
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Hourglass size={20} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: fw.semibold, color: colors.text.primary }} numberOfLines={1}>
                {t('attendance.waitingForFinalization')}
              </Text>
              <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginTop: 2 }} numberOfLines={1}>
                {pendingAttendance.courseCode} — {pendingAttendance.courseName}
              </Text>
              <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginTop: 1 }} numberOfLines={1}>
                {pendingAttendance.classroomName}
                {pendingAttendance.isLocationValid === false && pendingAttendance.distanceFromClassroom != null
                  ? ` · ${Math.round(pendingAttendance.distanceFromClassroom)}m`
                  : ''}
              </Text>
            </View>
          </View>
        </GlassCard>
      )}

      <View>
        <SectionHeader title={t('dashboard.todayCoursesTitle')} />
        {loading ? (
          <GlassCard>
            <Text style={{ color: colors.text.tertiary, textAlign: 'center' }}>{t('common.loading')}</Text>
          </GlassCard>
        ) : !dashboard?.todaySchedule.length ? (
          <GlassCard>
            <Text style={{ color: colors.text.tertiary, textAlign: 'center' }}>{t('dashboard.noSessionsToday')}</Text>
          </GlassCard>
        ) : (
          dashboard.todaySchedule.map((item: TodayStudentSchedule) => (
            <ScheduleItem
              key={`${item.courseId}-${item.startTime}`}
              item={item}
              colors={colors}
              fs={fs}
              fw={fw}
              onQrPress={() => navigation.navigate('Scanner')}
              t={t}
            />
          ))
        )}
      </View>

      {notifPermissionStatus === 'denied' && (
        <RiskBanner
          severity="warning"
          title={t('exam.permissionDeniedTitle')}
          message={t('exam.permissionDeniedBody')}
          actionLabel={t('exam.openSettings')}
          onAction={openNotifSettings}
        />
      )}

      {nextExam && (
        <RiskBanner
          severity="warning"
          title={t('exam.upcomingBannerTitle')}
          message={t('exam.upcomingBannerBody', {
            courseCode: nextExam.courseCode,
            type: t(examTypeLabelKey(nextExam.examType)),
            time: formatExamTime(nextExam.startDateTime),
            classroom: nextExam.classroomName,
          })}
          actionLabel={t('exam.viewDetails')}
          onAction={() => navigation.navigate('ExamSchedule')}
        />
      )}

      {failedCourses.length > 0 && (
        <RiskBanner
          severity="danger"
          title={t('absence.failedBannerTitle')}
          message={t('absence.failedBannerBody', { count: failedCourses.length })}
          actionLabel={t('absence.viewDetails')}
          onAction={() => navigation.navigate('History')}
        />
      )}
      {failedCourses.length === 0 && warningCourses.length > 0 && (
        <RiskBanner
          severity="warning"
          title={t('absence.warningBannerTitle')}
          message={t('absence.warningBannerBody', { count: warningCourses.length })}
          actionLabel={t('absence.viewDetails')}
          onAction={() => navigation.navigate('History')}
        />
      )}

      {(dashboard?.riskCourses?.length ?? 0) > 0 && (
        <View>
          <SectionHeader title={t('dashboard.riskyCoursesTitle')} />
          {dashboard!.riskCourses.map((risk: StudentRisk) => (
            <RiskItem key={`${risk.courseId}-${risk.riskType}`} risk={risk} colors={colors} fs={fs} spacing={spacing} />
          ))}
        </View>
      )}

      {(dashboard?.recentAttendances?.length ?? 0) > 0 && (
        <View>
          <SectionHeader
            title={t('attendance.attendanceList')}
            actionLabel={t('dashboard.viewAll')}
            onAction={() => navigation.navigate('History')}
          />
          {dashboard!.recentAttendances.slice(0, 5).map((rec, i) => (
            <GlassCard key={`${rec.sessionId}-${i}`} style={{ marginBottom: spacing.xs, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              {rec.isPresent
                ? <CheckCircle2 size={20} color={colors.status.success.DEFAULT} />
                : <AlertTriangle size={20} color={colors.status.error.DEFAULT} />}
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text.primary, fontWeight: fw.medium }} numberOfLines={1}>
                  {rec.courseCode} — {rec.courseName}
                </Text>
                <Text style={{ color: colors.text.tertiary, fontSize: fs.small }}>
                  {new Date(rec.sessionDate).toLocaleDateString('tr-TR')}
                </Text>
              </View>
            </GlassCard>
          ))}
        </View>
      )}
    </DashboardScaffold>
  );
}

function ScheduleItem({
  item, colors, fs, fw, onQrPress, t,
}: {
  item: TodayStudentSchedule;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
  onQrPress: () => void;
  t: (k: string, opts?: Record<string, unknown>) => string;
}) {
  const canQr = item.hasActiveSession && !item.alreadyAttended && !item.isCancelled;
  return (
    <GlassCard style={{ marginBottom: 12, flexDirection: 'column', gap: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{
          width: 40, height: 40, borderRadius: 12,
          backgroundColor: item.isCancelled ? colors.status.error.light : item.hasActiveSession ? colors.status.success.light : colors.glass.backgroundMedium,
          alignItems: 'center', justifyContent: 'center',
        }}>
          <BookOpen size={20} color={item.isCancelled ? colors.status.error.DEFAULT : item.hasActiveSession ? colors.status.success.DEFAULT : colors.text.tertiary} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontWeight: fw.semibold, color: item.isCancelled ? colors.status.error.DEFAULT : colors.text.primary, flexShrink: 1 }} numberOfLines={1}>
              {item.courseCode} — {item.courseName}
            </Text>
            {item.isCancelled && (
              <View style={{ paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4, backgroundColor: colors.status.error.DEFAULT }}>
                <Text style={{ fontSize: 9, fontWeight: '700', color: '#FFFFFF' }}>{t('session.cancelled')}</Text>
              </View>
            )}
            {item.blockSize && item.blockSize > 1 && !item.isCancelled && (
              <View style={{
                flexDirection: 'row', alignItems: 'center', gap: 3,
                paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6,
                backgroundColor: colors.input.focusBorder,
              }}>
                <Layers size={10} color="#FFFFFF" />
                <Text style={{ fontSize: 10, fontWeight: '700', color: '#FFFFFF' }}>
                  BLOK · {item.blockSize}
                </Text>
              </View>
            )}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
            <Clock size={12} color={colors.text.tertiary} />
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>{item.startTime} – {item.endTime}</Text>
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary, flex: 1 }} numberOfLines={1}>· {item.classroomName}{item.buildingName ? ` · ${item.buildingName}` : ''}</Text>
          </View>
        </View>
        {canQr && (
          <Pressable
            onPress={onQrPress}
            style={{ padding: 8, borderRadius: 8, backgroundColor: colors.input.focusBorder }}
            hitSlop={4}
            accessibilityRole="button"
          >
            <QrCode size={16} color="#FFFFFF" />
          </Pressable>
        )}
      </View>

      {item.isCancelled && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6, paddingHorizontal: 4 }}>
          <XCircle size={12} color={colors.status.error.DEFAULT} />
          <Text style={{ fontSize: 11, color: colors.status.error.DEFAULT }}>{t('session.cancelledBanner')}</Text>
        </View>
      )}
      {item.hasOverride && !item.isCancelled && item.overrideClassroomName && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6, paddingHorizontal: 4 }}>
          <AlertTriangle size={11} color={colors.status.warning.DEFAULT} />
          <Text style={{ fontSize: 11, fontWeight: fw.medium, color: colors.status.warning.DEFAULT }} numberOfLines={1}>
            {t('classroom.overridden')}: {item.classroomName} → {item.overrideClassroomName}
          </Text>
        </View>
      )}
      {item.hasOverride && !item.isCancelled && item.overrideTeacherName && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, paddingHorizontal: 4 }}>
          <AlertTriangle size={11} color={colors.status.warning.DEFAULT} />
          <Text style={{ fontSize: 11, color: colors.status.warning.DEFAULT }} numberOfLines={1}>
            {t('session.teacherChanged', { teacher: item.overrideTeacherName })}
          </Text>
        </View>
      )}
      {item.hasOverride && !item.isCancelled && (item.overrideStartTime || item.overrideEndTime) && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, paddingHorizontal: 4 }}>
          <AlertTriangle size={11} color={colors.status.warning.DEFAULT} />
          <Text style={{ fontSize: 11, color: colors.status.warning.DEFAULT }}>
            {t('session.timeChanged', {
              from: `${item.startTime}-${item.endTime}`,
              to: `${(item.overrideStartTime ?? item.startTime)}-${(item.overrideEndTime ?? item.endTime)}`,
            })}
          </Text>
        </View>
      )}
      {item.overrideNotes && !item.isCancelled && (
        <Text style={{ fontSize: 11, color: colors.text.tertiary, marginTop: 4, paddingHorizontal: 4, fontStyle: 'italic' }}>
          {t('session.notes', { notes: item.overrideNotes })}
        </Text>
      )}
      {item.blockSize && item.blockSize > 1 && !item.isCancelled && (
        <Text style={{ fontSize: 11, color: colors.text.tertiary, marginTop: 4, paddingHorizontal: 4, fontStyle: 'italic' }}>
          {t('session.blockCountedAs', { count: item.blockSize })}
        </Text>
      )}
    </GlassCard>
  );
}

function RiskItem({
  risk, colors, fs, spacing,
}: {
  risk: StudentRisk;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  spacing: ReturnType<typeof useTheme>['spacing'];
}) {
  const isWarning = risk.riskLevel === 'Warning';
  return (
    <GlassCard style={{ marginBottom: spacing.xs, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <AlertTriangle size={20} color={isWarning ? colors.status.warning.DEFAULT : colors.status.error.DEFAULT} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text.primary, fontWeight: '600' }}>{risk.courseCode}</Text>
        <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
          {risk.currentAbsences}/{risk.absenceLimit} ({risk.riskType})
        </Text>
      </View>
      <View style={{
        paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
        backgroundColor: isWarning ? colors.status.warning.light : colors.status.error.light,
      }}>
        <Text style={{ fontSize: fs.small, color: isWarning ? colors.status.warning.dark : colors.status.error.dark, fontWeight: '600' }}>
          {risk.riskLevel}
        </Text>
      </View>
    </GlassCard>
  );
}
