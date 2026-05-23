import React, { useState } from 'react';
import {
  View, Text, ScrollView, RefreshControl, Pressable, TextInput,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Search, Users, AlertTriangle, CheckCircle, BookOpen, Clock } from 'lucide-react-native';
import { ListScaffold } from '@components/scaffolds/ListScaffold';
import { KpiGrid } from '@components/layout/KpiGrid';
import { KpiTile } from '@components/cards/KpiTile';
import { GlassCard } from '@components/glass/GlassCard';
import { Badge } from '@components/ui/Badge';
import { Avatar } from '@components/ui/Avatar';
import { useTheme } from '@theme/ThemeContext';
import { useCourseStudents } from '@hooks/useTeacherCourses';
import type { CourseStudent } from '@/types/teacher.types';
import { getStudentPhotoUri } from '@/utils/profilePhoto';

type TeacherStackParamList = {
  CourseStudents: { courseId: number; courseName: string };
};
type Props = NativeStackScreenProps<TeacherStackParamList, 'CourseStudents'>;

type Filter = 'all' | 'risky' | 'failed';

function statusLabel(t: (k: string) => string, status: string): string {
  switch (status) {
    case 'Excellent': return t('teacher.excellentStatus');
    case 'Good': return t('teacher.goodStatus');
    case 'Warning': return t('teacher.warningStatus');
    case 'Critical': return t('teacher.criticalStatus');
    default: return status;
  }
}

export default function CourseStudentsScreen({ route }: Props) {
  const { courseId, courseName } = route.params;
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, screenPadding, withOpacity } = useTheme();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const { students, loading, refreshing, error, refresh } = useCourseStudents(courseId);

  const filtered = students.filter((s) => {
    const matchSearch =
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.studentNumber.includes(search);
    const matchFilter =
      filter === 'all' ? true :
      filter === 'failed' ? s.status === 'Critical' :
      // 'risky' = 1 hak kalan (Warning) — Kaldı (Critical) hariç
      s.status === 'Warning';
    return matchSearch && matchFilter;
  });

  const excellent = students.filter((s) => s.status === 'Excellent').length;
  const good = students.filter((s) => s.status === 'Good').length;
  const warning = students.filter((s) => s.status === 'Warning').length;
  const critical = students.filter((s) => s.status === 'Critical').length;

  return (
    <ListScaffold
      title={t('teacher.courseStudentsTitle')}
      subtitle={`${courseName} · ${students.length} ${t('teacher.studentsLabel')}`}
      hero={!loading && students.length > 0 ? (
        <KpiGrid columns={2}>
          <KpiTile icon={<CheckCircle size={16} color="#10b981" />} label={t('teacher.excellentStatus')} value={excellent} tone="success" />
          <KpiTile icon={<BookOpen size={16} color="#3b82f6" />} label={t('teacher.goodStatus')} value={good} tone="info" />
          <KpiTile icon={<Clock size={16} color="#f59e0b" />} label={t('teacher.warningStatus')} value={warning} tone="warning" />
          <KpiTile icon={<AlertTriangle size={16} color="#ef4444" />} label={t('teacher.criticalStatus')} value={critical} tone="danger" />
        </KpiGrid>
      ) : undefined}
      filters={
        <View style={{ gap: 8 }}>
          <View style={{
            flexDirection: 'row', alignItems: 'center', gap: 10,
            backgroundColor: colors.glass.background,
            borderRadius: 12, borderWidth: 1, borderColor: colors.glass.border,
            paddingHorizontal: 12,
          }}>
            <Search size={16} color={colors.text.tertiary} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={t('teacher.searchStudents')}
              placeholderTextColor={colors.text.tertiary}
              style={{ flex: 1, height: 44, color: colors.text.primary, fontSize: fs.body }}
            />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['all', 'risky', 'failed'] as Filter[]).map((f) => {
                const label = f === 'all' ? t('teacher.allStudents')
                  : f === 'risky' ? t('teacher.riskyLabel')
                  : t('teacher.failedLabel');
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
          </ScrollView>
        </View>
      }
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: screenPadding, paddingBottom: 32, paddingTop: 4 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.input.focusBorder} />
        }
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <GlassCard>
            <Text style={{ color: colors.text.tertiary, textAlign: 'center' }}>{t('common.loading')}</Text>
          </GlassCard>
        ) : error ? (
          <GlassCard>
            <View style={{ alignItems: 'center', paddingVertical: 16, gap: 6 }}>
              <AlertTriangle size={32} color={colors.status.error.DEFAULT} />
              <Text style={{ color: colors.status.error.DEFAULT, fontWeight: fw.semibold }}>
                {t('common.error')}
              </Text>
              <Text style={{ color: colors.text.tertiary, fontSize: fs.small, textAlign: 'center' }}>
                {(error as Error).message ?? t('teacher.noDataAvailable')}
              </Text>
            </View>
          </GlassCard>
        ) : filtered.length === 0 ? (
          <GlassCard>
            <View style={{ alignItems: 'center', paddingVertical: 16, gap: 6 }}>
              <Users size={32} color={colors.text.tertiary} />
              <Text style={{ color: colors.text.tertiary }}>{t('teacher.noStudentsFound')}</Text>
            </View>
          </GlassCard>
        ) : (
          filtered.map((student) => (
            <StudentCard
              key={student.studentId}
              student={student}
              colors={colors}
              fs={fs}
              fw={fw}
              withOpacity={withOpacity}
              t={t}
            />
          ))
        )}
      </ScrollView>
    </ListScaffold>
  );
}

function StudentCard({
  student, colors, fs, fw, withOpacity, t,
}: {
  student: CourseStudent;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
  withOpacity: ReturnType<typeof useTheme>['withOpacity'];
  t: (k: string) => string;
}) {
  const rateColor =
    student.status === 'Excellent' ? colors.status.success.DEFAULT :
    student.status === 'Good' ? colors.input.focusBorder :
    student.status === 'Warning' ? colors.status.warning.DEFAULT :
    colors.status.error.DEFAULT;

  // Riskli/Kaldı semantik:
  //  - Critical = devamsızlık limitini geçti  → "Kaldı" (kırmızı)
  //  - Warning  = 1 hak kaldı                  → "Riskli" (turuncu)
  //  - aksi halde Türkçe Excellent/Good
  const isFailed = student.status === 'Critical';
  const isRisky = student.status === 'Warning';
  const badgeText = isFailed ? t('teacher.failedLabel')
    : isRisky ? t('teacher.riskyLabel')
    : statusLabel(t, student.status);
  const badgeVariant = isFailed ? 'error'
    : isRisky ? 'warning'
    : student.status === 'Excellent' ? 'success'
    : 'info';

  return (
    <GlassCard style={{ marginBottom: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Avatar
          name={student.fullName}
          size="sm"
          imageUri={getStudentPhotoUri(student.studentId, student.profilePhotoUpdatedAt)}
        />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: fw.medium, color: colors.text.primary }}>
            {student.fullName}
          </Text>
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
            {student.studentNumber}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Text style={{ fontSize: fs.body, fontWeight: fw.bold, color: rateColor }}>
            %{Math.round(student.attendanceRate ?? 0)}
          </Text>
          <Badge text={badgeText} variant={badgeVariant} size="sm" />
        </View>
      </View>

      <View style={{
        flexDirection: 'row', gap: 16, marginTop: 10,
        paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.glass.border,
      }}>
        <AbsenceItem label={t('teacher.theoreticalLabel')} absences={student.theoreticalAbsences} colors={colors} fs={fs} />
        <AbsenceItem label={t('teacher.practicalLabel')} absences={student.practicalAbsences} colors={colors} fs={fs} />
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Text style={{ fontSize: 11, color: colors.text.tertiary }}>
            {student.attendedSessions ?? 0}/{student.totalSessions ?? 0} {t('teacher.sessionsLabel')}
          </Text>
        </View>
      </View>
    </GlassCard>
  );
}

function AbsenceItem({
  label, absences, colors, fs,
}: {
  label: string;
  absences: number;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
}) {
  const color = absences > 2 ? colors.status.error.DEFAULT
    : absences > 0 ? colors.status.warning.DEFAULT
    : colors.text.tertiary;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <AlertTriangle size={11} color={color} />
      <Text style={{ fontSize: 11, color }}>
        {label}: {absences}
      </Text>
    </View>
  );
}
