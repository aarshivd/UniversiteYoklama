import React from 'react';
import { View, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { BookOpen, Users, TrendingUp, AlertTriangle, Clock } from 'lucide-react-native';
import { DetailScaffold } from '@components/scaffolds/DetailScaffold';
import { KpiGrid } from '@components/layout/KpiGrid';
import { KpiTile } from '@components/cards/KpiTile';
import { GlassCard } from '@components/glass/GlassCard';
import { GlassButton } from '@components/glass/GlassButton';
import { BottomCtaBar } from '@components/layout/BottomCtaBar';
import { Spinner } from '@components/ui/Spinner';
import { useTheme } from '@theme/ThemeContext';
import { useTeacherCourseDetail } from '@hooks/useTeacherCourses';

type TeacherStackParamList = {
  CourseDetail: { courseId: number };
  CourseStudents: { courseId: number; courseName: string };
};
type Props = NativeStackScreenProps<TeacherStackParamList, 'CourseDetail'>;

const DAY_KEY = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

function getDayLabel(t: (k: string) => string, dayOfWeek: number): string {
  return t(`days.short.${DAY_KEY[(dayOfWeek + 6) % 7]}`);
}

export default function CourseDetailScreen({ route }: Props) {
  const { courseId } = route.params;
  const navigation = useNavigation<NativeStackNavigationProp<TeacherStackParamList>>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw } = useTheme();

  const { course, loading } = useTeacherCourseDetail(courseId);

  const rateColor = !course ? colors.text.primary
    : course.attendanceRate >= 75 ? colors.status.success.DEFAULT
    : course.attendanceRate >= 60 ? colors.status.warning.DEFAULT
    : colors.status.error.DEFAULT;

  if (loading || !course) {
    return (
      <DetailScaffold title={t('teacher.courseDetailTitle')}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
          <Spinner />
        </View>
      </DetailScaffold>
    );
  }

  const bottomCta = (
    <BottomCtaBar>
      <GlassButton
        title={`${t('teacher.courseStudentsTitle')} (${course.enrolledStudents})`}
        onPress={() =>
          navigation.navigate('CourseStudents', {
            courseId: course.courseId,
            courseName: course.courseName,
          })
        }
        variant="primary"
        fullWidth
        size="lg"
        icon={<Users size={18} color="#FFF" />}
      />
    </BottomCtaBar>
  );

  return (
    <DetailScaffold title={t('teacher.courseDetailTitle')} subtitle={course.courseCode} bottomCta={bottomCta}>
      <GlassCard style={{ marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <View style={{
            width: 44, height: 44, borderRadius: 12,
            backgroundColor: colors.glass.backgroundMedium,
            alignItems: 'center', justifyContent: 'center',
          }}>
            <BookOpen size={22} color={colors.input.focusBorder} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: fs.body, fontWeight: fw.bold, color: colors.text.primary }} numberOfLines={2}>
              {course.courseName}
            </Text>
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
              {course.courseCode} · {course.courseType}
            </Text>
          </View>
        </View>
        {course.departmentName && (
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
            {course.departmentName}
          </Text>
        )}
      </GlassCard>

      <KpiGrid columns={2}>
        <KpiTile
          icon={<Users size={16} color={colors.status.success.DEFAULT} />}
          label={t('teacher.enrolledLabel')}
          value={course.enrolledStudents}
          tone="success"
        />
        <KpiTile
          icon={<Clock size={16} color={colors.input.focusBorder} />}
          label={t('teacher.sessionsLabel')}
          value={course.totalSessions}
          tone="info"
        />
        <KpiTile
          icon={<TrendingUp size={16} color={rateColor} />}
          label={t('teacher.rateLabel')}
          value={`%${Math.round(course.attendanceRate)}`}
          tone="neutral"
        />
        <KpiTile
          icon={<AlertTriangle size={16} color={colors.status.warning.DEFAULT} />}
          label={t('teacher.atRisk')}
          value={course.atRiskCount}
          tone="warning"
        />
      </KpiGrid>

      {(course.theoreticalAbsenceLimit || course.practicalAbsenceLimit) && (
        <GlassCard style={{ marginBottom: 16 }}>
          <Text style={{ fontWeight: fw.semibold, color: colors.text.primary, marginBottom: 8 }}>
            {t('teacher.absenceLimits')}
          </Text>
          {course.theoreticalAbsenceLimit != null && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={{ color: colors.text.secondary, fontSize: fs.small }}>
                {t('teacher.theoreticalLabel')}
              </Text>
              <Text style={{ color: colors.text.primary, fontSize: fs.small, fontWeight: fw.medium }}>
                {course.theoreticalAbsenceLimit} {t('teacher.sessionsLabel')}
              </Text>
            </View>
          )}
          {course.practicalAbsenceLimit != null && (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: colors.text.secondary, fontSize: fs.small }}>
                {t('teacher.practicalLabel')}
              </Text>
              <Text style={{ color: colors.text.primary, fontSize: fs.small, fontWeight: fw.medium }}>
                {course.practicalAbsenceLimit} {t('teacher.sessionsLabel')}
              </Text>
            </View>
          )}
        </GlassCard>
      )}

      {course.sessionTemplates.length > 0 && (
        <View style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: fs.body, fontWeight: fw.semibold, color: colors.text.primary, marginBottom: 10 }}>
            {t('teacher.weeklySchedule')}
          </Text>
          {course.sessionTemplates.map((tmpl) => (
            <GlassCard key={tmpl.id} style={{ marginBottom: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{
                  width: 36, height: 36, borderRadius: 10,
                  backgroundColor: colors.glass.backgroundMedium,
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  <Clock size={16} color={colors.text.tertiary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: fw.medium, color: colors.text.primary }}>
                    {getDayLabel(t, tmpl.dayOfWeek)} · {tmpl.startTime.slice(0, 5)} – {tmpl.endTime.slice(0, 5)}
                  </Text>
                  <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
                    {tmpl.classroomName}{tmpl.buildingName ? ` · ${tmpl.buildingName}` : ''}
                  </Text>
                </View>
                <View style={{
                  paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6,
                  backgroundColor: colors.glass.backgroundMedium,
                }}>
                  <Text style={{ fontSize: 11, color: colors.text.tertiary }}>
                    {tmpl.sessionType === 'Theoretical' ? t('teacher.theoreticalLabel') : t('teacher.practicalLabel')}
                  </Text>
                </View>
              </View>
            </GlassCard>
          ))}
        </View>
      )}

    </DetailScaffold>
  );
}
