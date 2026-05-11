import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, RefreshControl } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BarChart2, TrendingUp } from 'lucide-react-native';
import { ListScaffold } from '@components/scaffolds/ListScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { useTheme } from '@theme/ThemeContext';
import { useAuthStore } from '@store/authStore';
import { reportsApi } from '@services/api/reportsApi';
import type { StudentCourseReport } from '@services/api/reportsApi';

function riskColor(rate: number, colors: ReturnType<typeof useTheme>['colors']): string {
  if (rate >= 80) return colors.status.success.DEFAULT;
  if (rate >= 70) return colors.status.warning.DEFAULT;
  return colors.status.error.DEFAULT;
}

export default function MyReportsScreen() {
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, screenPadding } = useTheme();
  const { user } = useAuthStore();

  const [reports, setReports] = useState<StudentCourseReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      const data = await reportsApi.getStudentAllCoursesReport(user.id);
      setReports(data);
    } catch {
      // empty state
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  React.useEffect(() => { void load(); }, [load]);

  const onRefresh = () => { setRefreshing(true); void load(); };

  const overallRate = reports.length > 0
    ? Math.round(reports.reduce((sum, r) => sum + r.attendancePercentage, 0) / reports.length)
    : 0;

  const hero = reports.length > 0 ? (
    <GlassCard style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <TrendingUp size={32} color={colors.input.focusBorder} />
      <View>
        <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>{t('dashboard.attendanceRateTitle')}</Text>
        <Text style={{ fontSize: fs.h2, fontWeight: fw.bold, color: colors.input.focusBorder }}>%{overallRate}</Text>
      </View>
    </GlassCard>
  ) : undefined;

  return (
    <ListScaffold title={t('nav.reports')} hero={hero}>
      <FlatList
        data={reports}
        keyExtractor={(item) => String(item.courseId)}
        contentContainerStyle={{ paddingHorizontal: screenPadding, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.input.focusBorder} />}
        showsVerticalScrollIndicator={false}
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
          const color = riskColor(item.attendancePercentage, colors);
          const barWidth = `${Math.min(rate, 100)}%`;
          return (
            <GlassCard style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={{ fontWeight: fw.semibold, color: colors.text.primary }} numberOfLines={1}>
                    {item.courseCode} — {item.courseName}
                  </Text>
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
