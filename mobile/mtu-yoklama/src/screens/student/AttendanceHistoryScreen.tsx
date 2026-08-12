import React, { useCallback, useState } from 'react';
import { View, Text, RefreshControl } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, XCircle, Clock, Network, MapPin } from 'lucide-react-native';
import { ListScaffold } from '@components/scaffolds/ListScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { FilterChipRow } from '@components/ui/FilterChipRow';
import { useTheme } from '@theme/ThemeContext';
import { useAuthStore } from '@store/authStore';
import { useCurrentSemester } from '@hooks/useCurrentSemester';
import { useMyAbsences } from '@hooks/useMyAbsences';
import { attendanceApi } from '@services/api/attendanceApi';
import type { StudentAttendance } from '@services/api/attendanceApi';

type FilterState = 'all' | 'present' | 'absent' | 'excused';

export default function AttendanceHistoryScreen() {
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, screenPadding } = useTheme();
  const { user } = useAuthStore();
  const { currentSemester } = useCurrentSemester();
  const { data: absences = [] } = useMyAbsences();

  const [records, setRecords] = useState<StudentAttendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterState>('all');

  const topRisk = React.useMemo(() => {
    const failed = absences.find((a) => a.isFailedByAbsence);
    if (failed) return { kind: 'failed' as const, item: failed };
    const warning = absences.find((a) => a.overallRiskLevel === 'Warning' || a.overallRiskLevel === 'Critical');
    if (warning) return { kind: 'warning' as const, item: warning };
    return null;
  }, [absences]);

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      const data = await attendanceApi.getStudentHistory(user.id, currentSemester?.id ?? null);
      setRecords(data);
    } catch {
      // show empty state
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id, currentSemester?.id]);

  React.useEffect(() => { void load(); }, [load]);

  const onRefresh = () => { setRefreshing(true); void load(); };

  const filtered = records.filter((r) => {
    if (filter === 'all') return true;
    if (filter === 'present') return r.isPresent && !r.isExcused;
    if (filter === 'absent') return !r.isPresent && !r.isExcused;
    if (filter === 'excused') return r.isExcused;
    return true;
  });

  const totalPresent = records.filter((r) => r.isPresent).length;
  const rate = records.length > 0 ? Math.round((totalPresent / records.length) * 100) : 0;

  const FILTER_OPTIONS: { value: FilterState; label: string }[] = [
    { value: 'all', label: t('common.all') },
    { value: 'present', label: t('attendance.attendance') },
    { value: 'absent', label: t('attendance.attendanceFailed') },
    { value: 'excused', label: t('excuse.excused') },
  ];

  const hero = (
    <View style={{ gap: 8 }}>
      <GlassCard style={{ flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 12 }}>
        <View style={{ alignItems: 'center' }}>
          <Text style={{ fontSize: fs.h2, fontWeight: fw.bold, color: colors.input.focusBorder }}>%{rate}</Text>
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>{t('attendance.attendanceRate')}</Text>
        </View>
        <View style={{ width: 1, backgroundColor: colors.input.border }} />
        <View style={{ alignItems: 'center' }}>
          <Text style={{ fontSize: fs.h2, fontWeight: fw.bold, color: colors.status.success.DEFAULT }}>{totalPresent}</Text>
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>{t('attendance.attendanceReceived')}</Text>
        </View>
        <View style={{ width: 1, backgroundColor: colors.input.border }} />
        <View style={{ alignItems: 'center' }}>
          <Text style={{ fontSize: fs.h2, fontWeight: fw.bold, color: colors.status.error.DEFAULT }}>
            {records.filter((r) => !r.isPresent && !r.isExcused).length}
          </Text>
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>{t('attendance.attendanceFailed')}</Text>
        </View>
      </GlassCard>
      {topRisk && (
        <GlassCard style={{
          borderColor: topRisk.kind === 'failed' ? colors.status.error.DEFAULT : colors.status.warning.DEFAULT,
          borderWidth: 1,
        }}>
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
          }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: fs.small, fontWeight: fw.bold, color: topRisk.kind === 'failed' ? colors.status.error.DEFAULT : colors.status.warning.DEFAULT }}>
                {topRisk.kind === 'failed' ? t('absence.failed') : t('absence.lastChance')}
              </Text>
              <Text style={{ fontSize: fs.small, color: colors.text.primary, marginTop: 2 }} numberOfLines={1}>
                {topRisk.item.courseCode} — {topRisk.item.courseName}
              </Text>
            </View>
            {topRisk.item.theoreticalAbsenceLimit != null && (
              <Text style={{ fontSize: fs.small, color: colors.text.tertiary, fontFamily: 'monospace' }}>
                {topRisk.item.theoreticalAbsences}/{topRisk.item.theoreticalAbsenceLimit}
              </Text>
            )}
          </View>
        </GlassCard>
      )}
    </View>
  );

  return (
    <ListScaffold
      title={t('courses.attendanceHistory')}
      hero={hero}
      filters={
        <FilterChipRow
          options={FILTER_OPTIONS}
          selected={filter}
          onChange={setFilter}
        />
      }
    >
      <FlashList
        data={filtered}
        keyExtractor={(item, i) => `${item.sessionId}-${i}`}
        contentContainerStyle={{ paddingHorizontal: screenPadding, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.input.focusBorder} />}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 40 }}>
            <Text style={{ color: colors.text.tertiary }}>
              {loading ? t('common.loading') : t('common.noData')}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <GlassCard style={{ marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {item.isExcused
              ? <Clock size={20} color={colors.status.warning.DEFAULT} />
              : item.isPresent
                ? <CheckCircle2 size={20} color={colors.status.success.DEFAULT} />
                : <XCircle size={20} color={colors.status.error.DEFAULT} />}
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text.primary, fontWeight: fw.medium }} numberOfLines={1}>
                {item.courseCode} — {item.courseName}
              </Text>
              <Text style={{ color: colors.text.tertiary, fontSize: fs.small }}>
                {new Date(item.sessionDate).toLocaleDateString('tr-TR')} · {item.sessionType}
              </Text>
              {item.checkinTime && (
                <Text style={{ color: colors.text.tertiary, fontSize: fs.small }}>
                  {new Date(item.checkinTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                </Text>
              )}
              {item.classroomName && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                  <MapPin size={10} color={colors.text.tertiary} />
                  <Text style={{ color: colors.text.tertiary, fontSize: 10 }} numberOfLines={1}>
                    {item.classroomName}{item.buildingName ? ` · ${item.buildingName}` : ''}
                  </Text>
                </View>
              )}
              {item.ipAddress && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                  <Network size={10} color={colors.text.tertiary} />
                  <Text style={{ color: colors.text.tertiary, fontSize: 10, fontFamily: 'monospace' }} numberOfLines={1}>
                    {item.ipAddress}
                  </Text>
                </View>
              )}
            </View>
            <View style={{
              paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
              backgroundColor: item.isExcused
                ? colors.status.warning.light
                : item.isPresent
                  ? colors.status.success.light
                  : colors.status.error.light,
            }}>
              <Text style={{
                fontSize: fs.small, fontWeight: fw.semibold,
                color: item.isExcused
                  ? colors.status.warning.dark
                  : item.isPresent
                    ? colors.status.success.dark
                    : colors.status.error.dark,
              }}>
                {item.isExcused
                  ? t('excuse.excused')
                  : item.isPresent
                    ? t('attendance.attendanceReceived')
                    : t('attendance.attendanceFailed')}
              </Text>
            </View>
          </GlassCard>
        )}
      />
    </ListScaffold>
  );
}
