import React, { useCallback, useMemo, useState } from 'react';
import {
  View, Text, FlatList, RefreshControl, Pressable, Alert, ScrollView,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart2, TrendingUp, Share2, AlertTriangle, Calendar,
} from 'lucide-react-native';
import { ListScaffold } from '@components/scaffolds/ListScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { useTheme } from '@theme/ThemeContext';
import { useAuthStore } from '@store/authStore';
import { reportsApi } from '@services/api/reportsApi';
import type { StudentCourseReport } from '@services/api/reportsApi';
import { semestersApi } from '@services/api/semestersApi';
import type { Semester } from '@services/api/semestersApi';
import { useCurrentSemester } from '@hooks/useCurrentSemester';
import { Config } from '@constants/config';
import { shareReportPdf } from '@services/reports/reportShareService';

type FilterMode = 'all' | 'risky' | 'good';

function attendanceColor(rate: number, colors: ReturnType<typeof useTheme>['colors']): string {
  if (rate >= 80) return colors.status.success.DEFAULT;
  if (rate >= 60) return colors.status.warning.DEFAULT;
  return colors.status.error.DEFAULT;
}

export default function MyReportsScreen() {
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, screenPadding, withOpacity } = useTheme();
  const { user } = useAuthStore();

  const [reports, setReports] = useState<StudentCourseReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [sharing, setSharing] = useState(false);
  const [selectedSemesterId, setSelectedSemesterId] = useState<number | undefined>(undefined);

  const { currentSemester } = useCurrentSemester();

  const { data: semesters = [] } = useQuery<Semester[]>({
    queryKey: ['semesters-all'],
    queryFn: () => semestersApi.getAll(),
    staleTime: 10 * 60_000,
  });

  const activeSemesterId = selectedSemesterId ?? currentSemester?.id;

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      const data = await reportsApi.getStudentAllCoursesReport(user.id, activeSemesterId);
      setReports(data);
    } catch {
      // empty state
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id, activeSemesterId]);

  React.useEffect(() => { void load(); }, [load]);

  const onRefresh = () => { setRefreshing(true); void load(); };

  const handleSharePdf = async () => {
    if (!user?.id) return;
    setSharing(true);
    try {
      const qs = activeSemesterId ? `?semesterId=${activeSemesterId}&format=pdf` : '?format=pdf';
      const endpoint = `${Config.API_BASE_URL}/reports/student/${user.id}/export${qs}`;
      await shareReportPdf(endpoint, `rapor-${user.id}.pdf`);
    } catch {
      Alert.alert(t('common.error'), t('common.retry'));
    } finally {
      setSharing(false);
    }
  };

  const riskyReports = useMemo(
    () => reports.filter((r) => r.riskLevel === 'Aştı' || r.riskLevel === 'Kritik'),
    [reports],
  );

  const filteredReports = useMemo(() => {
    if (filter === 'risky') return reports.filter((r) => r.attendancePercentage < 70);
    if (filter === 'good') return reports.filter((r) => r.attendancePercentage >= 80);
    return reports;
  }, [reports, filter]);

  const overallRate = reports.length > 0
    ? Math.round(reports.reduce((sum, r) => sum + r.attendancePercentage, 0) / reports.length)
    : 0;

  const hero = reports.length > 0 ? (
    <GlassCard style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <TrendingUp size={32} color={colors.input.focusBorder} />
      <View>
        <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
          {t('dashboard.attendanceRateTitle')}
        </Text>
        <Text style={{ fontSize: fs.h2, fontWeight: fw.bold, color: colors.input.focusBorder }}>
          %{overallRate}
        </Text>
      </View>
    </GlassCard>
  ) : undefined;

  const filterChips: { value: FilterMode; label: string }[] = [
    { value: 'all', label: t('teacher.allCoursesFilter') ?? 'Tümü' },
    { value: 'risky', label: t('teacher.riskyLabel') ?? 'Riskli' },
    { value: 'good', label: t('attendance.present') ?? 'İyi' },
  ];

  const semesterPills = useMemo(() => {
    const sorted = [...semesters].sort((a, b) => b.id - a.id).slice(0, 6);
    return sorted;
  }, [semesters]);

  return (
    <ListScaffold
      title={t('nav.reports')}
      rightAction={{
        icon: <Share2 size={20} color={sharing ? colors.text.tertiary : colors.input.focusBorder} />,
        onPress: handleSharePdf,
        label: t('common.share'),
      }}
      hero={hero}
      filters={
        <View style={{ gap: 10 }}>
          {semesterPills.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Calendar size={14} color={colors.text.tertiary} />
                {semesterPills.map((sem) => {
                  const isActive = (activeSemesterId ?? -1) === sem.id;
                  return (
                    <Pressable
                      key={sem.id}
                      onPress={() => setSelectedSemesterId(sem.id === activeSemesterId ? undefined : sem.id)}
                      style={{
                        paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
                        borderWidth: 1.5,
                        borderColor: isActive ? colors.input.focusBorder : colors.glass.border,
                        backgroundColor: isActive ? withOpacity(colors.input.focusBorder, 0.13) : 'transparent',
                      }}
                    >
                      <Text style={{
                        fontSize: fs.small, fontWeight: isActive ? fw.semibold : fw.regular,
                        color: isActive ? colors.input.focusBorder : colors.text.tertiary,
                      }}>
                        {sem.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          )}

          <View style={{ flexDirection: 'row', gap: 8 }}>
            {filterChips.map((chip) => {
              const isActive = filter === chip.value;
              return (
                <Pressable
                  key={chip.value}
                  onPress={() => setFilter(chip.value)}
                  style={{
                    flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center',
                    borderWidth: 1.5,
                    borderColor: isActive ? colors.input.focusBorder : colors.glass.border,
                    backgroundColor: isActive ? withOpacity(colors.input.focusBorder, 0.13) : 'transparent',
                  }}
                >
                  <Text style={{
                    fontSize: fs.small, fontWeight: fw.medium,
                    color: isActive ? colors.input.focusBorder : colors.text.tertiary,
                  }}>
                    {chip.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      }
    >
      <FlatList
        data={filteredReports}
        keyExtractor={(item) => String(item.courseId)}
        contentContainerStyle={{ paddingHorizontal: screenPadding, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.input.focusBorder} />}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={riskyReports.length > 0 ? (
          <GlassCard style={{
            marginBottom: 12,
            borderColor: colors.status.error.DEFAULT,
            borderWidth: 1,
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: 10,
          }}>
            <AlertTriangle size={20} color={colors.status.error.DEFAULT} style={{ marginTop: 1 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: fw.semibold, color: colors.status.error.DEFAULT, fontSize: fs.body }}>
                {t('report.studentMyReports.absenceLimitExceeded')}
              </Text>
              <Text style={{ fontSize: fs.small, color: colors.text.secondary, marginTop: 4 }}>
                {riskyReports.map((r) => r.courseCode).join(', ')}
              </Text>
            </View>
          </GlassCard>
        ) : undefined}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 60 }}>
            <BarChart2 size={48} color={colors.text.tertiary} />
            <Text style={{ color: colors.text.tertiary, marginTop: 12 }}>
              {loading ? t('common.loading') : t('common.noData')}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const rate = Math.round(item.attendancePercentage);
          const color = attendanceColor(item.attendancePercentage, colors);
          const barWidth = `${Math.min(rate, 100)}%`;
          const isAtRisk = item.riskLevel === 'Aştı' || item.riskLevel === 'Kritik';
          return (
            <GlassCard style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ fontWeight: fw.semibold, color: colors.text.primary }} numberOfLines={1}>
                      {item.courseCode} — {item.courseName}
                    </Text>
                    {isAtRisk && (
                      <AlertTriangle size={12} color={colors.status.error.DEFAULT} />
                    )}
                  </View>
                  <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginTop: 2 }}>
                    {item.teacherName}
                  </Text>
                </View>
                <Text style={{ fontSize: fs.h3, fontWeight: fw.bold, color }}>%{rate}</Text>
              </View>

              <View style={{ marginTop: 10, height: 6, borderRadius: 3, backgroundColor: colors.glass.backgroundMedium }}>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: color, width: barWidth as any }} />
              </View>

              <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
                <Text style={{ fontSize: fs.small, color: colors.status.success.DEFAULT }}>
                  ✓ {item.attendedSessions} {t('attendance.attendanceReceived')}
                </Text>
                <Text style={{ fontSize: fs.small, color: colors.status.error.DEFAULT }}>
                  ✗ {item.missedSessions} {t('attendance.attendanceFailed')}
                </Text>
              </View>
            </GlassCard>
          );
        }}
      />
    </ListScaffold>
  );
}
