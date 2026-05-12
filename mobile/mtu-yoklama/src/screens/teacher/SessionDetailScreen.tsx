import React from 'react';
import { View, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, XCircle, Clock, Users, BookOpen } from 'lucide-react-native';
import { DetailScaffold } from '@components/scaffolds/DetailScaffold';
import { KpiGrid } from '@components/layout/KpiGrid';
import { KpiTile } from '@components/cards/KpiTile';
import { GlassCard } from '@components/glass/GlassCard';
import { Badge } from '@components/ui/Badge';
import { Spinner } from '@components/ui/Spinner';
import { useTheme } from '@theme/ThemeContext';
import { useSessionDetail } from '@hooks/useSessionHistory';
import { AttendanceStatus } from '@/types/teacher.types';
import type { SessionDetailRecord } from '@/types/teacher.types';

type TeacherStackParamList = {
  SessionDetail: { sessionId: number };
};
type Props = NativeStackScreenProps<TeacherStackParamList, 'SessionDetail'>;

export default function SessionDetailScreen({ route }: Props) {
  const { sessionId } = route.params;
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, withOpacity } = useTheme();

  const { detail, loading } = useSessionDetail(sessionId);

  const session = detail?.session;
  const records = detail?.records ?? [];

  const statusText = (status: AttendanceStatus): { label: string; variant: 'success' | 'error' | 'warning' | 'neutral' | 'info' } => {
    switch (status) {
      case AttendanceStatus.PresentOnTime: return { label: t('teacher.presentOnTime'), variant: 'success' };
      case AttendanceStatus.PresentLate: return { label: t('teacher.presentLate'), variant: 'warning' };
      case AttendanceStatus.PresentTooLate: return { label: t('teacher.presentTooLate'), variant: 'warning' };
      case AttendanceStatus.Absent: return { label: t('teacher.absent'), variant: 'error' };
      case AttendanceStatus.Excused: return { label: t('teacher.excused'), variant: 'info' };
      default: return { label: t('teacher.pending'), variant: 'neutral' };
    }
  };

  if (loading || !session) {
    return (
      <DetailScaffold title={t('teacher.sessionDetailTitle')}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
          <Spinner />
        </View>
      </DetailScaffold>
    );
  }

  return (
    <DetailScaffold
      title={t('teacher.sessionDetailTitle')}
      subtitle={`${session.courseCode} · ${new Date(session.sessionDate).toLocaleDateString('tr-TR')}`}
    >
      <GlassCard style={{ marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <BookOpen size={20} color={colors.input.focusBorder} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: fw.semibold, color: colors.text.primary }}>
              {session.courseCode} — {session.courseName}
            </Text>
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
              {session.classroomName}
            </Text>
          </View>
          {session.isFinalized
            ? <Badge text={t('teacher.finalizedStatus')} variant="success" size="sm" />
            : session.isActive
              ? <Badge text={t('teacher.active')} variant="error" size="sm" />
              : <Badge text={t('teacher.completed')} variant="neutral" size="sm" />}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Clock size={13} color={colors.text.tertiary} />
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
            {session.startTime.slice(0, 5)} – {session.endTime.slice(0, 5)}
          </Text>
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
            · {new Date(session.sessionDate).toLocaleDateString('tr-TR', {
              weekday: 'long', day: 'numeric', month: 'long',
            })}
          </Text>
        </View>
      </GlassCard>

      <KpiGrid columns={3}>
        <KpiTile
          icon={<CheckCircle2 size={16} color={colors.status.success.DEFAULT} />}
          label={t('teacher.presentLabel')}
          value={session.presentCount}
          tone="success"
        />
        <KpiTile
          icon={<XCircle size={16} color={colors.status.error.DEFAULT} />}
          label={t('teacher.absentLabel')}
          value={session.absentCount}
          tone="danger"
        />
        <KpiTile
          icon={<Users size={16} color={colors.input.focusBorder} />}
          label={t('teacher.rateLabel')}
          value={`%${Math.round(session.attendanceRate)}`}
          tone="info"
        />
      </KpiGrid>

      <Text style={{ fontSize: fs.body, fontWeight: fw.semibold, color: colors.text.primary, marginBottom: 10 }}>
        {t('teacher.attendanceList')} ({records.length})
      </Text>

      {records.map((record) => {
        const { label, variant } = statusText(record.status);
        const isPresent = record.isPresent;
        return (
          <GlassCard key={record.studentId} style={{ marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{
                width: 36, height: 36, borderRadius: 18,
                backgroundColor: isPresent
                  ? withOpacity(colors.status.success.DEFAULT, 0.13)
                  : withOpacity(colors.status.error.DEFAULT, 0.13),
                alignItems: 'center', justifyContent: 'center',
              }}>
                {isPresent
                  ? <CheckCircle2 size={18} color={colors.status.success.DEFAULT} />
                  : <XCircle size={18} color={colors.status.error.DEFAULT} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: fw.medium, color: colors.text.primary }}>
                  {record.fullName}
                </Text>
                <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
                  {record.studentNumber}
                  {record.checkinTime
                    ? ` · ${new Date(record.checkinTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`
                    : ''}
                </Text>
                {record.ipAddress && (
                  <Text style={{ fontSize: 10, color: colors.text.tertiary, fontFamily: 'monospace', marginTop: 1 }} numberOfLines={1}>
                    IP: {record.ipAddress}
                  </Text>
                )}
              </View>
              <Badge text={label} variant={variant} size="sm" />
            </View>
          </GlassCard>
        );
      })}
    </DetailScaffold>
  );
}
