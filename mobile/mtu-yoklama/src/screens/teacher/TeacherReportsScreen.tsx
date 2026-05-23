import React, { useMemo, useState } from 'react';
import {
  View, Text, Pressable, Modal, ScrollView, TextInput, Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle, ChevronRight, History, BookOpen, X, Search, Filter, Users, Share2,
} from 'lucide-react-native';
import { DashboardScaffold } from '@components/scaffolds/DashboardScaffold';
import { PageHero } from '@components/layout/PageHero';
import { SectionHeader } from '@components/ui/SectionHeader';
import { GlassCard } from '@components/glass/GlassCard';
import { GlassListItem } from '@components/glass/GlassListItem';
import { Avatar } from '@components/ui/Avatar';
import { useTheme } from '@theme/ThemeContext';
import { useTeacherReports, useRiskSummary } from '@hooks/useTeacherReports';
import { useTeacherCourses } from '@hooks/useTeacherCourses';
import type {
  ReportFilter, ReportPeriod, TeacherCourseReport, TeacherRiskStudent,
} from '@/types/teacher.types';
import { Config } from '@constants/config';
import { shareReportPdf } from '@services/reports/reportShareService';
import { useAuthStore } from '@store/authStore';

type TeacherStackParamList = {
  SessionHistory: undefined;
  CourseDetail: { courseId: number };
  CourseStudents: { courseId: number; courseName: string };
  CourseSessionsReport: { courseId: number; courseName: string; courseCode: string };
  SessionAttendanceReport: { sessionId: number };
};
type Nav = NativeStackNavigationProp<TeacherStackParamList>;

const PERIODS: { value: ReportPeriod; labelKey: string }[] = [
  { value: 'week', labelKey: 'teacher.periodWeek' },
  { value: 'month', labelKey: 'teacher.periodMonth' },
  { value: 'semester', labelKey: 'teacher.periodSemester' },
];

type ListMode = 'risky' | 'failed' | null;

export default function TeacherReportsScreen() {
  const navigation = useNavigation<Nav>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, withOpacity } = useTheme();
  const { user } = useAuthStore();

  const [period, setPeriod] = useState<ReportPeriod>('month');
  const filter: ReportFilter = { period };

  const { courseReports, loading, refreshing, refresh } = useTeacherReports(filter);
  const { riskSummary } = useRiskSummary(filter);
  const { courses } = useTeacherCourses();

  const [listMode, setListMode] = useState<ListMode>(null);
  const [listCourseFilter, setListCourseFilter] = useState<number | null>(null);
  const [sharing, setSharing] = useState(false);

  const handleSharePdf = async () => {
    if (!user?.id) return;
    setSharing(true);
    try {
      const endpoint = `${Config.API_BASE_URL}/reports/teacher/${user.id}/courses/export?format=pdf`;
      await shareReportPdf(endpoint, `ogretmen-rapor-${user.id}.pdf`);
    } catch {
      Alert.alert(t('common.error'), t('common.retry'));
    } finally {
      setSharing(false);
    }
  };

  const riskyCount = riskSummary?.warningCount ?? 0;
  const failedCount = riskSummary?.criticalCount ?? 0;

  // Sıralanmış ders listesi: yüzdelik düşükten yukarı (en problematik üstte)
  const sortedCourses = useMemo(() => {
    return [...courseReports].sort((a, b) => (a.attendanceRate ?? 0) - (b.attendanceRate ?? 0));
  }, [courseReports]);

  const hero = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <PageHero title={t('teacher.reportsTitle')} />
      <Pressable
        onPress={handleSharePdf}
        disabled={sharing}
        hitSlop={12}
        style={{
          width: 36, height: 36, borderRadius: 10,
          backgroundColor: withOpacity(colors.input.focusBorder, 0.13),
          alignItems: 'center', justifyContent: 'center',
        }}
      >
        <Share2 size={18} color={colors.input.focusBorder} />
      </Pressable>
    </View>
  );

  return (
    <>
    <DashboardScaffold hero={hero} refreshing={refreshing} onRefresh={refresh}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {PERIODS.map(({ value, labelKey }) => {
          const isActive = period === value;
          return (
            <Pressable
              key={value}
              onPress={() => setPeriod(value)}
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
                {t(labelKey)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Risk + Failed büyük tıklanabilir kartlar (kullanıcı isteği — KPI grid yerine) */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <ActionCard
          icon={<AlertTriangle size={22} color={colors.status.warning.DEFAULT} />}
          title={t('teacher.riskyLabel')}
          subtitle={t('teacher.riskyCardSubtitle')}
          count={riskyCount}
          accent={colors.status.warning.DEFAULT}
          accentLight={colors.status.warning.light}
          onPress={() => { setListCourseFilter(null); setListMode('risky'); }}
          colors={colors} fs={fs} fw={fw} withOpacity={withOpacity}
        />
        <ActionCard
          icon={<AlertTriangle size={22} color={colors.status.error.DEFAULT} />}
          title={t('teacher.failedLabel')}
          subtitle={t('teacher.failedCardSubtitle')}
          count={failedCount}
          accent={colors.status.error.DEFAULT}
          accentLight={colors.status.error.light}
          onPress={() => { setListCourseFilter(null); setListMode('failed'); }}
          colors={colors} fs={fs} fw={fw} withOpacity={withOpacity}
        />
      </View>

      <GlassCard onPress={() => navigation.navigate('SessionHistory')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{
            width: 36, height: 36, borderRadius: 10,
            backgroundColor: withOpacity(colors.input.focusBorder, 0.13),
            alignItems: 'center', justifyContent: 'center',
          }}>
            <History size={18} color={colors.input.focusBorder} />
          </View>
          <Text style={{ flex: 1, fontWeight: fw.semibold, color: colors.text.primary }}>
            {t('teacher.sessionHistoryTitle')}
          </Text>
          <ChevronRight size={18} color={colors.text.tertiary} />
        </View>
      </GlassCard>

      {/* Ders Karşılaştırması yerine: gerçek veritabanından sıralı ders listesi */}
      {sortedCourses.length > 0 && (
        <View>
          <SectionHeader title={t('teacher.coursesPerformanceTitle')} />
          {sortedCourses.map((report) => (
            <CourseRow
              key={report.courseId}
              report={report}
              colors={colors}
              fs={fs}
              fw={fw}
              t={t}
              withOpacity={withOpacity}
              onPress={() => navigation.navigate('CourseSessionsReport', {
                courseId: report.courseId,
                courseName: report.courseName,
                courseCode: report.courseCode,
              })}
            />
          ))}
        </View>
      )}

      {loading && courseReports.length === 0 && (
        <GlassCard>
          <Text style={{ color: colors.text.tertiary, textAlign: 'center' }}>{t('common.loading')}</Text>
        </GlassCard>
      )}
      {!loading && courseReports.length === 0 && (
        <GlassCard>
          <Text style={{ color: colors.text.tertiary, textAlign: 'center' }}>{t('teacher.noDataAvailable')}</Text>
        </GlassCard>
      )}
    </DashboardScaffold>

    <Modal
      visible={listMode !== null}
      animationType="slide"
      onRequestClose={() => setListMode(null)}
      presentationStyle="pageSheet"
    >
      {listMode && (
        <RiskListModal
          mode={listMode}
          courseFilter={listCourseFilter}
          onCourseFilterChange={setListCourseFilter}
          courses={courses.map((c) => ({ id: c.courseId, code: c.courseCode, name: c.courseName }))}
          riskyStudents={riskSummary?.riskyStudents ?? []}
          onClose={() => setListMode(null)}
          onStudentPress={(s) => {
            setListMode(null);
            navigation.navigate('CourseStudents', {
              courseId: s.courseId,
              courseName: s.courseName,
            });
          }}
        />
      )}
    </Modal>
    </>
  );
}

function ActionCard({
  icon, title, subtitle, count, accent, onPress, colors, fs, fw, withOpacity,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  count: number;
  accent: string;
  accentLight: string;
  onPress: () => void;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
  withOpacity: ReturnType<typeof useTheme>['withOpacity'];
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        padding: 14,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.glass.border,
        backgroundColor: colors.glass.background,
        // Sol kenarda ince accent çubuk — temayla uyumlu glass + accent vurgusu.
        borderLeftWidth: 4,
        borderLeftColor: accent,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{
          width: 36, height: 36, borderRadius: 10,
          backgroundColor: withOpacity(accent, 0.13),
          alignItems: 'center', justifyContent: 'center',
        }}>
          {icon}
        </View>
        <Text style={{ fontSize: 30, fontWeight: fw.bold, color: accent }}>
          {count}
        </Text>
      </View>
      <Text style={{ fontWeight: fw.bold, color: colors.text.primary, marginTop: 10, fontSize: fs.body }}>
        {title}
      </Text>
      <Text style={{ fontSize: 11, color: colors.text.tertiary, marginTop: 3 }} numberOfLines={2}>
        {subtitle}
      </Text>
    </Pressable>
  );
}

function CourseRow({
  report, colors, fs, fw, t, withOpacity, onPress,
}: {
  report: TeacherCourseReport;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
  t: (k: string) => string;
  withOpacity: ReturnType<typeof useTheme>['withOpacity'];
  onPress: () => void;
}) {
  const rate = Math.min(100, Math.max(0, report.attendanceRate ?? 0));
  const barColor =
    rate >= 75 ? colors.status.success.DEFAULT :
    rate >= 60 ? colors.status.warning.DEFAULT :
    colors.status.error.DEFAULT;

  return (
    <GlassCard onPress={onPress} style={{ marginBottom: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{
          width: 40, height: 40, borderRadius: 12,
          backgroundColor: withOpacity(barColor, 0.13),
          alignItems: 'center', justifyContent: 'center',
        }}>
          <BookOpen size={20} color={barColor} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontWeight: fw.semibold, color: colors.text.primary, flex: 1 }} numberOfLines={1}>
              {report.courseCode} — {report.courseName}
            </Text>
            <Text style={{ fontSize: fs.body, fontWeight: fw.bold, color: barColor }}>
              %{Math.round(rate)}
            </Text>
          </View>
          <View style={{ height: 5, backgroundColor: colors.glass.backgroundMedium, borderRadius: 3, overflow: 'hidden', marginTop: 6 }}>
            <View style={{
              height: '100%', width: `${rate}%`,
              backgroundColor: barColor, borderRadius: 3,
            }} />
          </View>
          <Text style={{ fontSize: 11, color: colors.text.tertiary, marginTop: 4 }}>
            {report.totalSessions ?? 0} {t('teacher.sessionsLabel')}
            {' · '}
            {report.enrolledStudents ?? 0} {t('teacher.studentsLabel')}
            {report.atRiskCount > 0 ? ` · ${report.atRiskCount} ${t('teacher.atRisk')}` : ''}
          </Text>
        </View>
        <ChevronRight size={18} color={colors.text.tertiary} />
      </View>
    </GlassCard>
  );
}

function RiskListModal({
  mode, courseFilter, onCourseFilterChange, courses, riskyStudents, onClose, onStudentPress,
}: {
  mode: 'risky' | 'failed';
  courseFilter: number | null;
  onCourseFilterChange: (id: number | null) => void;
  courses: { id: number; code: string; name: string }[];
  riskyStudents: TeacherRiskStudent[];
  onClose: () => void;
  onStudentPress: (student: TeacherRiskStudent) => void;
}) {
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, withOpacity } = useTheme();
  const [search, setSearch] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);

  const accent = mode === 'risky' ? colors.status.warning.DEFAULT : colors.status.error.DEFAULT;
  const title = mode === 'risky' ? t('teacher.riskyStudentsListTitle') : t('teacher.failedStudentsListTitle');

  const filtered = useMemo(() => {
    const target = mode === 'risky' ? 'Warning' : 'Critical';
    let list = riskyStudents.filter((s) => s.riskLevel === target);
    if (courseFilter != null) list = list.filter((s) => s.courseId === courseFilter);
    const q = search.trim().toLowerCase();
    if (q.length > 0) {
      list = list.filter((s) =>
        s.fullName.toLowerCase().includes(q) || s.studentNumber.includes(q),
      );
    }
    return list;
  }, [riskyStudents, mode, courseFilter, search]);

  const courseFilterLabel = useMemo(() => {
    return courseFilter
      ? courses.find((c) => c.id === courseFilter)?.code ?? t('teacher.allCoursesFilter')
      : t('teacher.allCoursesFilter');
  }, [courseFilter, courses, t]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background.surface }}>
      {/* Header */}
      <View style={{
        paddingTop: 50, paddingBottom: 12, paddingHorizontal: 16,
        flexDirection: 'row', alignItems: 'center', gap: 10,
        borderBottomWidth: 1, borderBottomColor: colors.glass.border,
      }}>
        <Pressable onPress={onClose} hitSlop={12} style={{ padding: 6 }}>
          <X size={22} color={colors.text.primary} />
        </Pressable>
        <Text style={{ flex: 1, fontSize: fs.h3, fontWeight: fw.bold, color: colors.text.primary }} numberOfLines={1}>
          {title}
        </Text>
        <View style={{
          paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
          backgroundColor: accent + '22',
        }}>
          <Text style={{ fontSize: fs.small, fontWeight: fw.bold, color: accent }}>
            {filtered.length}
          </Text>
        </View>
      </View>

      {/* Filter bar */}
      <View style={{ paddingHorizontal: 16, paddingTop: 12, gap: 8 }}>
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
            style={{ flex: 1, height: 42, color: colors.text.primary, fontSize: fs.body }}
          />
        </View>
        <Pressable
          onPress={() => setFilterOpen(true)}
          style={{
            flexDirection: 'row', alignItems: 'center', gap: 8,
            paddingHorizontal: 12, paddingVertical: 10,
            borderRadius: 10, borderWidth: 1, borderColor: colors.glass.border,
            backgroundColor: courseFilter ? withOpacity(colors.input.focusBorder, 0.13) : 'transparent',
          }}
        >
          <Filter size={14} color={courseFilter ? colors.input.focusBorder : colors.text.secondary} />
          <Text style={{ flex: 1, fontSize: fs.small, color: courseFilter ? colors.input.focusBorder : colors.text.secondary, fontWeight: fw.medium }}>
            {t('teacher.courseFilterLabel')}: {courseFilterLabel}
          </Text>
          {courseFilter != null && (
            <Pressable onPress={(e) => { e.stopPropagation?.(); onCourseFilterChange(null); }} hitSlop={6}>
              <X size={14} color={colors.input.focusBorder} />
            </Pressable>
          )}
        </Pressable>
      </View>

      {/* List */}
      <ScrollView
        style={{ flex: 1, marginTop: 12 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
      >
        {filtered.length === 0 ? (
          <GlassCard>
            <View style={{ alignItems: 'center', paddingVertical: 24, gap: 6 }}>
              <Users size={32} color={colors.text.tertiary} />
              <Text style={{ color: colors.text.tertiary }}>{t('teacher.noStudentsFound')}</Text>
            </View>
          </GlassCard>
        ) : (
          filtered.map((student) => (
            <GlassListItem
              key={`${student.studentId}-${student.courseId}`}
              title={student.fullName}
              subtitle={`${student.courseCode} · ${student.currentAbsences ?? 0}/${student.absenceLimit ?? 0} ${t('teacher.absenceLabel')} · %${Math.round(student.attendanceRate ?? 0)}`}
              left={<Avatar name={student.fullName} size="sm" />}
              right={
                <View style={{
                  paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6,
                  backgroundColor: accent + '22',
                }}>
                  <Text style={{ fontSize: 10, color: accent, fontWeight: fw.bold }}>
                    {mode === 'risky' ? t('teacher.riskyLabel') : t('teacher.failedLabel')}
                  </Text>
                </View>
              }
              onPress={() => onStudentPress(student)}
              style={{ marginBottom: 8 }}
            />
          ))
        )}
      </ScrollView>

      {/* Course filter picker modal */}
      <Modal
        visible={filterOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setFilterOpen(false)}
      >
        <Pressable
          onPress={() => setFilterOpen(false)}
          style={{
            flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'flex-end',
          }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation?.()}
            style={{
              backgroundColor: colors.background.surface,
              paddingTop: 16, paddingBottom: 32,
              borderTopLeftRadius: 20, borderTopRightRadius: 20,
              maxHeight: '70%',
            }}
          >
            <View style={{ alignItems: 'center', paddingBottom: 12 }}>
              <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.glass.border }} />
            </View>
            <Text style={{
              fontSize: fs.body, fontWeight: fw.bold, color: colors.text.primary,
              paddingHorizontal: 16, paddingBottom: 12,
            }}>
              {t('teacher.courseFilterLabel')}
            </Text>
            <ScrollView style={{ paddingHorizontal: 16 }}>
              <Pressable
                onPress={() => { onCourseFilterChange(null); setFilterOpen(false); }}
                style={{
                  paddingVertical: 12, paddingHorizontal: 14,
                  borderRadius: 10, marginBottom: 6,
                  backgroundColor: courseFilter == null ? withOpacity(colors.input.focusBorder, 0.13) : 'transparent',
                  borderWidth: 1,
                  borderColor: courseFilter == null ? colors.input.focusBorder : colors.glass.border,
                }}
              >
                <Text style={{
                  color: courseFilter == null ? colors.input.focusBorder : colors.text.primary,
                  fontWeight: fw.medium,
                }}>
                  {t('teacher.allCoursesFilter')}
                </Text>
              </Pressable>
              {courses.map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => { onCourseFilterChange(c.id); setFilterOpen(false); }}
                  style={{
                    paddingVertical: 12, paddingHorizontal: 14,
                    borderRadius: 10, marginBottom: 6,
                    backgroundColor: courseFilter === c.id ? withOpacity(colors.input.focusBorder, 0.13) : 'transparent',
                    borderWidth: 1,
                    borderColor: courseFilter === c.id ? colors.input.focusBorder : colors.glass.border,
                  }}
                >
                  <Text style={{
                    color: courseFilter === c.id ? colors.input.focusBorder : colors.text.primary,
                    fontWeight: fw.medium,
                  }}>
                    {c.code} — {c.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
