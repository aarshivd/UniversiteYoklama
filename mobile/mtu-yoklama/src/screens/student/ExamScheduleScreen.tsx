import React, { useMemo, useState } from 'react';
import { View, Text, RefreshControl } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useTranslation } from 'react-i18next';
import { GraduationCap, Calendar, MapPin, Clock } from 'lucide-react-native';
import { ListScaffold } from '@components/scaffolds/ListScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { FilterChipRow } from '@components/ui/FilterChipRow';
import { useTheme } from '@theme/ThemeContext';
import { useCurrentSemester } from '@hooks/useCurrentSemester';
import { useExams } from '@hooks/useExams';
import type { ExamType, ExamSession } from '@services/api/examApi';

type FilterState = 'all' | 'Midterm' | 'Final' | 'Makeup';

export default function ExamScheduleScreen() {
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, screenPadding } = useTheme();
  const { currentSemester, loading: semesterLoading } = useCurrentSemester();

  const [filter, setFilter] = useState<FilterState>('all');
  const examTypeParam: ExamType | undefined = filter === 'all' ? undefined : filter;

  const { data: exams = [], isLoading, isFetching, refetch } = useExams(
    currentSemester?.id,
    examTypeParam,
  );

  const loading = semesterLoading || isLoading;
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const sortedExams = useMemo(
    () =>
      [...exams].sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime()),
    [exams],
  );

  const upcomingCount = useMemo(() => {
    const now = Date.now();
    return exams.filter((e) => new Date(e.startDateTime).getTime() >= now).length;
  }, [exams]);

  const FILTER_OPTIONS: { value: FilterState; label: string }[] = [
    { value: 'all', label: t('common.all') },
    { value: 'Midterm', label: t('exam.midterm') },
    { value: 'Final', label: t('exam.final') },
    { value: 'Makeup', label: t('exam.makeup') },
  ];

  const examTypeColor = (type: ExamType) => {
    if (type === 'Midterm') return colors.status.info?.DEFAULT ?? colors.input.focusBorder;
    if (type === 'Final') return colors.status.error.DEFAULT;
    return colors.status.warning.DEFAULT;
  };

  const hero = (
    <GlassCard style={{ flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 12 }}>
      <View style={{ alignItems: 'center' }}>
        <Text style={{ fontSize: fs.h2, fontWeight: fw.bold, color: colors.input.focusBorder }}>{exams.length}</Text>
        <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>{t('exam.totalExams')}</Text>
      </View>
      <View style={{ width: 1, backgroundColor: colors.input.border }} />
      <View style={{ alignItems: 'center' }}>
        <Text style={{ fontSize: fs.h2, fontWeight: fw.bold, color: colors.status.warning.DEFAULT }}>{upcomingCount}</Text>
        <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>{t('exam.upcoming')}</Text>
      </View>
      <View style={{ width: 1, backgroundColor: colors.input.border }} />
      <View style={{ alignItems: 'center' }}>
        <Text style={{ fontSize: fs.h2, fontWeight: fw.bold, color: colors.text.primary }} numberOfLines={1}>
          {currentSemester?.semesterCode ?? '-'}
        </Text>
        <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>{t('exam.semester')}</Text>
      </View>
    </GlassCard>
  );

  const renderItem = ({ item }: { item: ExamSession }) => {
    const typeColor = examTypeColor(item.examType);
    const examDate = new Date(item.startDateTime);
    const isPast = examDate.getTime() < Date.now();

    return (
      <GlassCard style={{ marginBottom: 10, padding: 14, opacity: isPast ? 0.6 : 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <View style={{
            paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
            backgroundColor: typeColor + '22',
          }}>
            <Text style={{ fontSize: fs.small, fontWeight: fw.semibold, color: typeColor }}>
              {item.examTypeName}
            </Text>
          </View>
          <Text style={{ flex: 1, color: colors.text.primary, fontWeight: fw.medium }} numberOfLines={1}>
            {item.courseCode} — {item.courseName}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
          <Calendar size={14} color={colors.text.tertiary} />
          <Text style={{ color: colors.text.secondary, fontSize: fs.small }}>
            {examDate.toLocaleDateString('tr-TR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
          <Clock size={14} color={colors.text.tertiary} />
          <Text style={{ color: colors.text.secondary, fontSize: fs.small }}>
            {item.startTime} - {item.endTime} ({item.durationMinutes} {t('exam.minutes')})
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <MapPin size={14} color={colors.text.tertiary} />
          <Text style={{ color: colors.text.secondary, fontSize: fs.small }} numberOfLines={1}>
            {item.classroomName}{item.buildingName ? ` — ${item.buildingName}` : ''}
          </Text>
        </View>

        {item.notes && (
          <Text style={{ color: colors.text.tertiary, fontSize: fs.small, marginTop: 6, fontStyle: 'italic' }}>
            {item.notes}
          </Text>
        )}
      </GlassCard>
    );
  };

  return (
    <ListScaffold
      title={t('exam.examSchedule')}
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
        data={sortedExams}
        keyExtractor={(item) => `exam-${item.id}`}
        contentContainerStyle={{ paddingHorizontal: screenPadding, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing || isFetching} onRefresh={onRefresh} tintColor={colors.input.focusBorder} />}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 40, gap: 12 }}>
            <GraduationCap size={48} color={colors.text.tertiary} />
            <Text style={{ color: colors.text.tertiary }}>
              {loading ? t('common.loading') : t('exam.noExams')}
            </Text>
          </View>
        }
        renderItem={renderItem}
      />
    </ListScaffold>
  );
}
