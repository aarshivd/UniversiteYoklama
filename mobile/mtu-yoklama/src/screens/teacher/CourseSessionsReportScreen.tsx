import React, { useMemo, useState } from 'react';
import {
  View, Text, ScrollView, RefreshControl, Pressable,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  BookOpen, Calendar, Clock, GraduationCap, ChevronRight, Users,
} from 'lucide-react-native';
import { ListScaffold } from '@components/scaffolds/ListScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { Badge } from '@components/ui/Badge';
import { useTheme } from '@theme/ThemeContext';
import { useCourseSessionsReport } from '@hooks/useTeacherReports';
import type { TeacherCourseSessionReport } from '@/types/teacher.types';

type TeacherStackParamList = {
  CourseSessionsReport: { courseId: number; courseName: string; courseCode: string };
  SessionAttendanceReport: { sessionId: number };
};
type Props = NativeStackScreenProps<TeacherStackParamList, 'CourseSessionsReport'>;
type Nav = NativeStackNavigationProp<TeacherStackParamList>;

type Filter = 'all' | 'completed' | 'exam';

export default function CourseSessionsReportScreen({ route }: Props) {
  const { courseId, courseName, courseCode } = route.params;
  const navigation = useNavigation<Nav>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, screenPadding, withOpacity } = useTheme();
  const { sessions, loading, refreshing, refresh } = useCourseSessionsReport(courseId);

  const [filter, setFilter] = useState<Filter>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return sessions;
    if (filter === 'exam') return sessions.filter((s) => s.sessionType === 'Exam' || !!s.examSessionId);
    return sessions.filter((s) => s.isCompleted);
  }, [sessions, filter]);

  const stats = useMemo(() => {
    const total = sessions.length;
    const completed = sessions.filter((s) => s.isCompleted).length;
    const enrolled = sessions[0]?.enrolledStudentsCount ?? 0;
    const avg = sessions.length === 0 ? 0
      : sessions.reduce((sum, s) => sum + (s.enrolledStudentsCount > 0
          ? (s.attendedStudentsCount / s.enrolledStudentsCount) * 100
          : 0), 0) / sessions.length;
    return { total, completed, enrolled, avg: Math.round(avg) };
  }, [sessions]);

  return (
    <ListScaffold
      title={t('teacher.courseSessions') ?? 'Ders Oturumları'}
      subtitle={`${courseCode} — ${courseName}`}
      filters={
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['all', 'completed', 'exam'] as Filter[]).map((f) => {
            const label = f === 'all' ? (t('common.all') ?? 'Tümü')
              : f === 'completed' ? (t('teacher.completedSessions') ?? 'Tamamlandı')
              : (t('teacher.examLabel') ?? 'Sınav');
            const isActive = filter === f;
            return (
              <Pressable
                key={f}
                onPress={() => setFilter(f)}
                style={{
                  paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
                  borderWidth: 1.5,
                  borderColor: isActive ? colors.input.focusBorder : colors.glass.border,
                  backgroundColor: isActive ? withOpacity(colors.input.focusBorder, 0.13) : 'transparent',
                }}
              >
                <Text style={{
                  fontSize: fs.small, fontWeight: fw.medium,
                  color: isActive ? colors.input.focusBorder : colors.text.tertiary,
                }}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      }
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: screenPadding, paddingBottom: 32, paddingTop: 4 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.input.focusBorder} />}
        showsVerticalScrollIndicator={false}
      >
        <GlassCard style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <StatItem label={t('teacher.totalSessions') ?? 'Toplam Oturum'} value={String(stats.total)} colors={colors} fs={fs} fw={fw} />
            <StatItem label={t('teacher.completedSessions') ?? 'Tamamlanan'} value={String(stats.completed)} colors={colors} fs={fs} fw={fw} />
            <StatItem label={t('teacher.studentsLabel') ?? 'Öğrenci'} value={String(stats.enrolled)} colors={colors} fs={fs} fw={fw} />
            <StatItem label={t('teacher.averageAttendance') ?? 'Ort. %'} value={`%${stats.avg}`} colors={colors} fs={fs} fw={fw} />
          </View>
        </GlassCard>

        {loading ? (
          <GlassCard><Text style={{ color: colors.text.tertiary, textAlign: 'center' }}>{t('common.loading')}</Text></GlassCard>
        ) : filtered.length === 0 ? (
          <GlassCard>
            <View style={{ alignItems: 'center', paddingVertical: 16, gap: 6 }}>
              <Calendar size={32} color={colors.text.tertiary} />
              <Text style={{ color: colors.text.tertiary }}>
                {t('teacher.noSessionsFound') ?? 'Oturum bulunamadı'}
              </Text>
            </View>
          </GlassCard>
        ) : (
          filtered.map((s) => (
            <SessionRow
              key={s.sessionId}
              session={s}
              colors={colors}
              fs={fs}
              fw={fw}
              withOpacity={withOpacity}
              t={t}
              onPress={() => navigation.navigate('SessionAttendanceReport', { sessionId: s.sessionId })}
            />
          ))
        )}
      </ScrollView>
    </ListScaffold>
  );
}

function StatItem({ label, value, colors, fs, fw }: {
  label: string; value: string;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
}) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={{ fontSize: fs.h3, fontWeight: fw.bold, color: colors.text.primary }}>{value}</Text>
      <Text style={{ fontSize: 11, color: colors.text.tertiary, marginTop: 2, textAlign: 'center' }}>{label}</Text>
    </View>
  );
}

function SessionRow({
  session, colors, fs, fw, withOpacity, t, onPress,
}: {
  session: TeacherCourseSessionReport;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
  withOpacity: ReturnType<typeof useTheme>['withOpacity'];
  t: (k: string) => string;
  onPress: () => void;
}) {
  const isExam = session.sessionType === 'Exam' || !!session.examSessionId;
  const accent = isExam ? colors.status.error.DEFAULT
    : session.sessionType === 'Practical' ? colors.status.warning.DEFAULT
    : colors.input.focusBorder;
  const rate = session.enrolledStudentsCount > 0
    ? Math.round((session.attendedStudentsCount / session.enrolledStudentsCount) * 100)
    : 0;
  const rateColor = rate >= 75 ? colors.status.success.DEFAULT
    : rate >= 50 ? colors.status.warning.DEFAULT
    : colors.status.error.DEFAULT;
  const dateLabel = new Date(session.sessionDate).toLocaleDateString('tr-TR', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
  const typeLabel = isExam ? (session.examTypeName ?? t('teacher.examLabel'))
    : session.sessionType === 'Practical' ? t('teacher.sessionTypePractical')
    : t('teacher.sessionTypeTheoretical');

  return (
    <GlassCard style={{ marginBottom: 8 }} onPress={onPress}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{
          width: 40, height: 40, borderRadius: 10,
          backgroundColor: withOpacity(accent, 0.13),
          alignItems: 'center', justifyContent: 'center',
        }}>
          {isExam ? <GraduationCap size={20} color={accent} /> : <BookOpen size={20} color={accent} />}
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontWeight: fw.semibold, color: colors.text.primary }} numberOfLines={1}>
              {dateLabel}
            </Text>
            <View style={{
              paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4,
              backgroundColor: withOpacity(accent, 0.15),
            }}>
              <Text style={{ fontSize: 10, color: accent, fontWeight: fw.bold }}>{typeLabel}</Text>
            </View>
            {!session.isCompleted && (
              <Badge text={t('teacher.liveLabel')} variant="success" size="sm" />
            )}
            {session.blockGroupId && session.blockSize && session.blockSize > 1 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: 6 }}>
                <View style={{ backgroundColor: '#8B5CF6', borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2, flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  <Text style={{ fontSize: 10, color: '#FFFFFF', fontWeight: '700' }}>BLOK · {session.blockSize}</Text>
                </View>
              </View>
            )}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <Clock size={11} color={colors.text.tertiary} />
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
              {session.startTime} – {session.endTime}
            </Text>
            {session.classroomName && (
              <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>· {session.classroomName}</Text>
            )}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <Users size={11} color={colors.text.tertiary} />
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
              {session.attendedStudentsCount}/{session.enrolledStudentsCount}
            </Text>
            <Text style={{ fontSize: fs.small, color: rateColor, fontWeight: fw.semibold, marginLeft: 6 }}>
              %{rate}
            </Text>
          </View>
        </View>
        <ChevronRight size={18} color={colors.text.tertiary} />
      </View>
    </GlassCard>
  );
}
