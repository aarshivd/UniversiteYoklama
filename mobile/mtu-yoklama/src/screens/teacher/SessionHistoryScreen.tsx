import React, { useState } from 'react';
import {
  View, Text, ScrollView, RefreshControl, Pressable,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { History, ChevronRight, Clock, BookOpen } from 'lucide-react-native';
import { ListScaffold } from '@components/scaffolds/ListScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { Badge } from '@components/ui/Badge';
import { useTheme } from '@theme/ThemeContext';
import { useTeacherCourses } from '@hooks/useTeacherCourses';
import { useSessionHistory } from '@hooks/useSessionHistory';
import type { SessionHistoryFilters, TeacherSessionHistoryItem } from '@/types/teacher.types';

type TeacherStackParamList = {
  SessionDetail: { sessionId: number };
};
type Nav = NativeStackNavigationProp<TeacherStackParamList>;

const STATUS_OPTIONS = ['all', 'active', 'completed', 'finalized'] as const;

export default function SessionHistoryScreen() {
  const navigation = useNavigation<Nav>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, screenPadding, withOpacity } = useTheme();

  const [filters, setFilters] = useState<SessionHistoryFilters>({});
  const [page, setPage] = useState(1);

  const { result, loading, refreshing, refresh } = useSessionHistory(filters, page);
  const { courses } = useTeacherCourses();

  const [selectedCourse, setSelectedCourse] = useState<number | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  const applyFilters = (courseId: number | null, status: string) => {
    setSelectedCourse(courseId);
    setSelectedStatus(status);
    setPage(1);
    setFilters({
      courseId,
      status: status as SessionHistoryFilters['status'],
    });
  };

  return (
    <ListScaffold
      title={t('teacher.sessionHistoryTitle')}
      subtitle={`${result.totalCount} ${t('teacher.sessionsLabel')}`}
      filters={
        <View style={{ gap: 8 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {STATUS_OPTIONS.map((s) => {
                const isActive = selectedStatus === s;
                const label = s === 'all' ? t('teacher.allStatuses')
                  : s === 'active' ? t('teacher.active')
                  : s === 'completed' ? t('teacher.completed')
                  : t('teacher.finalizedStatus');
                return (
                  <Pressable
                    key={s}
                    onPress={() => applyFilters(selectedCourse, s)}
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

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => applyFilters(null, selectedStatus)}
                style={{
                  paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
                  borderWidth: 1,
                  borderColor: !selectedCourse ? colors.input.focusBorder : colors.glass.border,
                  backgroundColor: !selectedCourse ? withOpacity(colors.input.focusBorder, 0.13) : 'transparent',
                }}
              >
                <Text style={{
                  fontSize: fs.small,
                  color: !selectedCourse ? colors.input.focusBorder : colors.text.tertiary,
                }}>
                  {t('teacher.allCoursesOption')}
                </Text>
              </Pressable>
              {courses.map((c, ci) => (
                <Pressable
                  key={`${c.courseId ?? 'x'}-${ci}`}
                  onPress={() => applyFilters(c.courseId, selectedStatus)}
                  style={{
                    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
                    borderWidth: 1,
                    borderColor: selectedCourse === c.courseId ? colors.input.focusBorder : colors.glass.border,
                    backgroundColor: selectedCourse === c.courseId ? withOpacity(colors.input.focusBorder, 0.13) : 'transparent',
                  }}
                >
                  <Text style={{
                    fontSize: fs.small,
                    color: selectedCourse === c.courseId ? colors.input.focusBorder : colors.text.tertiary,
                  }}>
                    {c.courseCode}
                  </Text>
                </Pressable>
              ))}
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
        ) : result.items.length === 0 ? (
          <GlassCard>
            <View style={{ alignItems: 'center', paddingVertical: 20, gap: 8 }}>
              <History size={36} color={colors.text.tertiary} />
              <Text style={{ color: colors.text.primary, fontWeight: fw.semibold }}>
                {t('teacher.emptyHistory')}
              </Text>
              <Text style={{ color: colors.text.tertiary, textAlign: 'center', fontSize: fs.small }}>
                {t('teacher.emptyHistoryDesc')}
              </Text>
            </View>
          </GlassCard>
        ) : (
          <>
            {result.items.map((item, idx) => (
              <SessionHistoryRow
                key={`${item.sessionId}-${idx}`}
                item={item}
                colors={colors}
                fs={fs}
                fw={fw}
                t={t}
                onPress={() => navigation.navigate('SessionDetail', { sessionId: item.sessionId })}
              />
            ))}

            {result.totalPages > 1 && (
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 16 }}>
                <Pressable
                  onPress={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  style={{
                    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10,
                    backgroundColor: colors.glass.backgroundMedium,
                    opacity: page === 1 ? 0.4 : 1,
                  }}
                >
                  <Text style={{ color: colors.text.primary, fontWeight: fw.medium }}>
                    {t('teacher.previousPage')}
                  </Text>
                </Pressable>
                <View style={{
                  paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10,
                  backgroundColor: colors.glass.background,
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  <Text style={{ color: colors.text.tertiary, fontSize: fs.small }}>
                    {page} / {result.totalPages}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setPage((p) => Math.min(result.totalPages, p + 1))}
                  disabled={page === result.totalPages}
                  style={{
                    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10,
                    backgroundColor: colors.glass.backgroundMedium,
                    opacity: page === result.totalPages ? 0.4 : 1,
                  }}
                >
                  <Text style={{ color: colors.text.primary, fontWeight: fw.medium }}>
                    {t('teacher.nextPage')}
                  </Text>
                </Pressable>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </ListScaffold>
  );
}

function SessionHistoryRow({
  item, colors, fs, fw, t, onPress,
}: {
  item: TeacherSessionHistoryItem;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
  t: (k: string) => string;
  onPress: () => void;
}) {
  const rate = item.attendanceRate ?? 0;
  const rateColor =
    rate >= 75 ? colors.status.success.DEFAULT :
    rate >= 50 ? colors.status.warning.DEFAULT :
    colors.status.error.DEFAULT;

  const statusBadge = item.isFinalized
    ? <Badge text={t('teacher.finalizedStatus')} variant="success" size="sm" />
    : item.isActive
      ? <Badge text={t('teacher.active')} variant="error" size="sm" />
      : <Badge text={t('teacher.completed')} variant="neutral" size="sm" />;

  return (
    <GlassCard style={{ marginBottom: 10 }} onPress={onPress}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{
          width: 40, height: 40, borderRadius: 10,
          backgroundColor: colors.glass.backgroundMedium,
          alignItems: 'center', justifyContent: 'center',
        }}>
          <BookOpen size={20} color={colors.text.tertiary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: fw.semibold, color: colors.text.primary }} numberOfLines={1}>
            {item.courseCode} — {item.courseName}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
            <Clock size={11} color={colors.text.tertiary} />
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
              {new Date(item.sessionDate).toLocaleDateString('tr-TR')} · {item.startTime.slice(0, 5)}
            </Text>
            <Text style={{ fontSize: fs.small, color: rateColor, fontWeight: fw.semibold }}>
              · %{Math.round(rate)}
            </Text>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          {statusBadge}
          <ChevronRight size={16} color={colors.text.tertiary} />
        </View>
      </View>
    </GlassCard>
  );
}
