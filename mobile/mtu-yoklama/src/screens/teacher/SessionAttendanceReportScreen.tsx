import React, { useMemo, useState } from 'react';
import {
  View, Text, ScrollView, RefreshControl, Pressable, TextInput,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  Search, CheckCircle2, XCircle, AlertTriangle, MapPin, Clock, Users, FileText, Share2,
} from 'lucide-react-native';
import { ListScaffold } from '@components/scaffolds/ListScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { KpiGrid } from '@components/layout/KpiGrid';
import { KpiTile } from '@components/cards/KpiTile';
import { Avatar } from '@components/ui/Avatar';
import { Badge } from '@components/ui/Badge';
import { useTheme } from '@theme/ThemeContext';
import { useSessionAttendanceReport } from '@hooks/useTeacherReports';
import type { SessionStudentAttendanceItem } from '@/types/teacher.types';
import { getStudentPhotoUri } from '@/utils/profilePhoto';
import { shareSessionCsv } from '@services/reports/reportShareService';

type TeacherStackParamList = {
  SessionAttendanceReport: { sessionId: number };
};
type Props = NativeStackScreenProps<TeacherStackParamList, 'SessionAttendanceReport'>;

type Filter = 'all' | 'present' | 'absent' | 'excused';

function formatTime(iso?: string): string {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '-';
  }
}

export default function SessionAttendanceReportScreen({ route }: Props) {
  const { sessionId } = route.params;
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, screenPadding, withOpacity } = useTheme();
  const { report, loading, refreshing, refresh } = useSessionAttendanceReport(sessionId);

  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [sharing, setSharing] = useState(false);

  const handleShare = async () => {
    if (!report || sharing) return;
    setSharing(true);
    try {
      const date = report.sessionDate
        ? new Date(report.sessionDate).toLocaleDateString('tr-TR').replace(/\./g, '-')
        : `oturum-${sessionId}`;
      await shareSessionCsv(report, `${report.courseCode ?? 'ders'}-${date}.csv`);
    } finally {
      setSharing(false);
    }
  };

  const items: SessionStudentAttendanceItem[] = useMemo(() => {
    return report?.studentsAttendance ?? [];
  }, [report]);

  const counts = useMemo(() => {
  // Backend Türkçe label gönderiyor: "Katıldı" | "Mazeretli" | "Sınıf Dışında" | "Katılmadı"
  // Olası eski/İngilizce değerleri de tolere et (forwards-compat).
  const isAttended = (s: SessionStudentAttendanceItem) =>
    s.attendanceStatus === 'Katıldı' || s.attendanceStatus === 'Sınıf Dışında' ||
    s.attendanceStatus === 'Attended' || (s.isPresent === true);
  const isExcused = (s: SessionStudentAttendanceItem) =>
    s.attendanceStatus === 'Mazeretli' || s.attendanceStatus === 'Excused';
  const isNotAttended = (s: SessionStudentAttendanceItem) =>
    !isAttended(s) && !isExcused(s);

    const present = items.filter(isAttended).length;
    const excused = items.filter(isExcused).length;
    const absent = items.filter(isNotAttended).length;
    const invalid = items.filter((s) => isAttended(s) && s.isValidLocation === false).length;
    return { present, excused, absent, invalid };
  }, [items]);

  const filtered = useMemo(() => {
    const isAttended = (s: SessionStudentAttendanceItem) =>
      s.attendanceStatus === 'Katıldı' || s.attendanceStatus === 'Sınıf Dışında' ||
      s.attendanceStatus === 'Attended' || (s.isPresent === true);
    const isExcused = (s: SessionStudentAttendanceItem) =>
      s.attendanceStatus === 'Mazeretli' || s.attendanceStatus === 'Excused';
    const isNotAttended = (s: SessionStudentAttendanceItem) =>
      !isAttended(s) && !isExcused(s);

    const q = search.toLowerCase().trim();
    return items.filter((s) => {
      const matchSearch = q.length === 0
        || s.studentName.toLowerCase().includes(q)
        || s.studentNumber.includes(q);
      const matchFilter =
        filter === 'all' ? true
        : filter === 'present' ? isAttended(s)
        : filter === 'excused' ? isExcused(s)
        : isNotAttended(s);
      return matchSearch && matchFilter;
    });
  }, [items, search, filter]);

  const sessionDateLabel = report?.sessionDate
    ? new Date(report.sessionDate).toLocaleDateString('tr-TR', {
        day: 'numeric', month: 'short', year: 'numeric',
      })
    : '';
  const totalEnrolled = report?.totalEnrolled ?? 0;
  const totalPresent = report?.totalPresent ?? counts.present;
  const totalAbsent = report?.totalAbsent ?? counts.absent;
  const attendanceRate = report?.attendanceRate ?? 0;

  return (
    <ListScaffold
      title={t('teacher.sessionDetail') ?? 'Oturum Detayı'}
      subtitle={report ? `${report.courseCode} — ${sessionDateLabel}` : ''}
      rightAction={report ? {
        icon: <Share2 size={18} color={sharing ? colors.text.tertiary : colors.input.focusBorder} />,
        onPress: handleShare,
        label: t('common.share') ?? 'Paylaş',
      } : undefined}
      hero={!loading && report ? (
        <KpiGrid columns={2}>
          <KpiTile icon={<Users size={16} color={colors.input.focusBorder} />} label={t('teacher.enrolledLabel') ?? 'Kayıtlı'} value={totalEnrolled} tone="info" />
          <KpiTile icon={<CheckCircle2 size={16} color={colors.status.success.DEFAULT} />} label={t('teacher.attendedLabel')} value={totalPresent} tone="success" />
          <KpiTile icon={<XCircle size={16} color={colors.status.error.DEFAULT} />} label={t('teacher.notAttendedLabel')} value={totalAbsent} tone="danger" />
          <KpiTile icon={<AlertTriangle size={16} color={colors.status.warning.DEFAULT} />} label={t('teacher.averageAttendance') ?? 'Katılım'} value={`%${Math.round(attendanceRate)}`} tone="warning" />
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
              {(['all', 'present', 'absent', 'excused'] as Filter[]).map((f) => {
                const label = f === 'all' ? (t('teacher.allStudents') ?? 'Tümü')
                  : f === 'present' ? t('teacher.attendedLabel')
                  : f === 'absent' ? t('teacher.notAttendedLabel')
                  : (t('teacher.excusedLabel') ?? 'Mazeretli');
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
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.input.focusBorder} />}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <GlassCard><Text style={{ color: colors.text.tertiary, textAlign: 'center' }}>{t('common.loading')}</Text></GlassCard>
        ) : !report ? (
          <GlassCard>
            <View style={{ alignItems: 'center', paddingVertical: 16, gap: 6 }}>
              <AlertTriangle size={28} color={colors.text.tertiary} />
              <Text style={{ color: colors.text.tertiary }}>{t('teacher.noDataAvailable') ?? 'Veri yok'}</Text>
            </View>
          </GlassCard>
        ) : filtered.length === 0 ? (
          <GlassCard>
            <View style={{ alignItems: 'center', paddingVertical: 16, gap: 6 }}>
              <Users size={28} color={colors.text.tertiary} />
              <Text style={{ color: colors.text.tertiary }}>
                {t('teacher.noStudentsFound') ?? 'Öğrenci bulunamadı'}
              </Text>
            </View>
          </GlassCard>
        ) : (
          filtered.map((s) => (
            <StudentRow
              key={s.studentId}
              student={s}
              colors={colors}
              fs={fs}
              fw={fw}
              t={t}
            />
          ))
        )}
      </ScrollView>
    </ListScaffold>
  );
}

function StudentRow({
  student, colors, fs, fw, t,
}: {
  student: SessionStudentAttendanceItem;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
  t: (k: string) => string;
}) {
  // Backend Türkçe label gönderiyor; eski/İngilizce de tolere et.
  const status = student.attendanceStatus ?? '';
  const isExcused = status === 'Mazeretli' || status === 'Excused';
  const invalidLoc = status === 'Sınıf Dışında' || (student.isPresent === true && student.isValidLocation === false);
  const isPresent = !isExcused && (
    status === 'Katıldı' || status === 'Attended' || invalidLoc || student.isPresent === true
  );
  const badgeText = isPresent
    ? (invalidLoc ? (t('attendance.outsideClass') ?? 'Sınıf Dışı') : t('teacher.attendedLabel'))
    : isExcused ? (t('teacher.excusedLabel') ?? 'Mazeretli')
    : t('teacher.notAttendedLabel');
  const badgeVariant = isPresent
    ? (invalidLoc ? 'warning' : 'success')
    : isExcused ? 'info'
    : 'error';

  return (
    <GlassCard style={{ marginBottom: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Avatar
          name={student.studentName}
          size="sm"
          imageUri={getStudentPhotoUri(student.studentId, student.profilePhotoUpdatedAt)}
        />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontWeight: fw.medium, color: colors.text.primary }} numberOfLines={1}>
              {student.studentName}
            </Text>
            {student.isAtRiskInCourse && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                <AlertTriangle size={11} color={colors.status.warning.DEFAULT} />
                <Text style={{ fontSize: 10, color: colors.status.warning.DEFAULT }}>
                  {student.totalAbsencesInCourse}
                </Text>
              </View>
            )}
          </View>
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginTop: 2 }}>
            {student.studentNumber}
          </Text>
          {student.checkinTime && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
              <Clock size={11} color={colors.text.tertiary} />
              <Text style={{ fontSize: 11, color: colors.text.tertiary }}>
                {formatTime(student.checkinTime)}
              </Text>
              {student.distanceFromClassroom != null && student.isPresent && (
                <>
                  <MapPin size={11} color={invalidLoc ? colors.status.warning.DEFAULT : colors.text.tertiary} style={{ marginLeft: 6 }} />
                  <Text style={{ fontSize: 11, color: invalidLoc ? colors.status.warning.DEFAULT : colors.text.tertiary }}>
                    {student.distanceFromClassroom < 1000
                      ? `${Math.round(student.distanceFromClassroom)}m`
                      : `${(student.distanceFromClassroom / 1000).toFixed(1)}km`}
                  </Text>
                </>
              )}
            </View>
          )}
          {student.ipAddress && (
            <Text style={{ fontSize: 10, color: colors.text.tertiary, fontFamily: 'monospace', marginTop: 2 }} numberOfLines={1}>
              IP: {student.ipAddress}
            </Text>
          )}
          {!isPresent && student.notAttendedReason && (
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 4, marginTop: 4 }}>
              <FileText size={11} color={colors.text.tertiary} style={{ marginTop: 2 }} />
              <Text style={{
                fontSize: 11,
                color: colors.text.tertiary,
                flex: 1,
                fontStyle: 'italic',
              }} numberOfLines={2}>
                {student.notAttendedReason}
              </Text>
            </View>
          )}
        </View>
        <Badge text={badgeText} variant={badgeVariant} size="sm" />
      </View>
    </GlassCard>
  );
}
