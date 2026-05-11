import React, { useState } from 'react';
import {
  View, Text, ScrollView, RefreshControl, Pressable, TextInput,
  LayoutAnimation, UIManager, Platform,
} from 'react-native';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  BookOpen, ChevronRight, ChevronLeft,
  ChevronDown, ChevronUp, Search,
  Clock,
} from 'lucide-react-native';
import { ListScaffold } from '@components/scaffolds/ListScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { SegmentedControl } from '@components/ui/SegmentedControl';
import { useTheme } from '@theme/ThemeContext';
import { useTeacherCourses } from '@hooks/useTeacherCourses';
import { useTeacherWeeklySchedule } from '@hooks/useTeacherSchedule';
import type { TeacherCourseSummary, ExpandedSession } from '@/types/teacher.types';

type TeacherStackParamList = {
  CourseDetail: { courseId: number };
  CourseStudents: { courseId: number; courseName: string };
  LiveSession: { sessionId: number };
  SessionDetail: { sessionId: number };
};
type Nav = NativeStackNavigationProp<TeacherStackParamList>;

const DAY_KEY = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

function getDayLabel(t: (k: string) => string, dayOfWeek: number): string {
  return t(`days.short.${DAY_KEY[(dayOfWeek + 6) % 7]}`);
}

function formatTime(t: string): string {
  return t.slice(0, 5);
}

function courseTypeLabel(t: (k: string) => string, ct?: string): string {
  switch (ct) {
    case 'Both': return t('teacher.courseTypeBoth');
    case 'Theoretical': return t('teacher.courseTypeTheoretical');
    case 'Practical': return t('teacher.courseTypePractical');
    default: return ct ?? '';
  }
}

function formatTimeRange(startISO?: string, endISO?: string): string {
  if (!startISO || !endISO) return '';
  const fmt = (d: Date) => d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const s = new Date(startISO);
  const e = new Date(endISO);
  if (isNaN(s.getTime()) || isNaN(e.getTime())) return '';
  return `${fmt(s)} – ${fmt(e)}`;
}

export default function TeacherCoursesScreen() {
  const navigation = useNavigation<Nav>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, screenPadding, withOpacity } = useTheme();

  const [viewIndex, setViewIndex] = useState(0);
  const [search, setSearch] = useState('');
  const [weekOffset, setWeekOffset] = useState(0);
  const [expandedCourse, setExpandedCourse] = useState<number | null>(null);

  const { courses, loading, refreshing, refresh } = useTeacherCourses();
  const { schedule, loading: schedLoading, weekStartDate, weekEndDate } = useTeacherWeeklySchedule(weekOffset);

  const filteredCourses = courses.filter(
    (c) =>
      c.courseName.toLowerCase().includes(search.toLowerCase()) ||
      c.courseCode.toLowerCase().includes(search.toLowerCase()),
  );

  const weekLabel = weekOffset === 0
    ? t('teacher.thisWeek')
    : `${weekStartDate} – ${weekEndDate}`;

  const dayOfWeekOptions = schedule?.days.map((d) => ({
    dow: d.dayOfWeek,
    label: getDayLabel(t, d.dayOfWeek),
    dateLabel: d.dateLabel,
  })) ?? [];

  return (
    <ListScaffold
      title={t('teacher.coursesTab')}
      showBack={false}
      filters={
        <SegmentedControl
          segments={[t('teacher.listView'), t('teacher.scheduleView')]}
          selectedIndex={viewIndex}
          onChange={setViewIndex}
        />
      }
    >
      {viewIndex === 0 ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: screenPadding, paddingBottom: 32, paddingTop: 4 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.input.focusBorder} />
          }
          showsVerticalScrollIndicator={false}
        >
          <View style={{
            flexDirection: 'row', alignItems: 'center', gap: 10,
            backgroundColor: colors.glass.background,
            borderRadius: 12, borderWidth: 1, borderColor: colors.glass.border,
            paddingHorizontal: 12, marginBottom: 16,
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

          {loading ? (
            <GlassCard>
              <Text style={{ color: colors.text.tertiary, textAlign: 'center' }}>{t('common.loading')}</Text>
            </GlassCard>
          ) : filteredCourses.length === 0 ? (
            <GlassCard>
              <View style={{ alignItems: 'center', paddingVertical: 12, gap: 6 }}>
                <BookOpen size={32} color={colors.text.tertiary} />
                <Text style={{ color: colors.text.tertiary }}>
                  {search ? t('teacher.noCourseFound') : t('teacher.noCourseDesc')}
                </Text>
              </View>
            </GlassCard>
          ) : (
            filteredCourses.map((course, idx) => (
              <CourseAccordion
                key={`${course.courseId}-${idx}`}
                course={course}
                expanded={expandedCourse === course.courseId}
                onToggle={() => {
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setExpandedCourse(expandedCourse === course.courseId ? null : course.courseId);
                }}
                onDetail={() => navigation.navigate('CourseDetail', { courseId: course.courseId })}
                onStudents={() =>
                  navigation.navigate('CourseStudents', {
                    courseId: course.courseId,
                    courseName: course.courseName,
                  })
                }
                colors={colors}
                fs={fs}
                fw={fw}
                withOpacity={withOpacity}
                t={t}
              />
            ))
          )}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>
          <View style={{
            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
            paddingHorizontal: screenPadding, paddingVertical: 10,
          }}>
            <Pressable
              onPress={() => setWeekOffset((w) => w - 1)}
              hitSlop={8}
              style={{ padding: 8, borderRadius: 10, backgroundColor: colors.glass.backgroundMedium }}
            >
              <ChevronLeft size={20} color={colors.text.secondary} />
            </Pressable>
            <Pressable
              onPress={() => setWeekOffset(0)}
              hitSlop={8}
              style={{ alignItems: 'center', paddingHorizontal: 12 }}
            >
              <Text style={{ fontSize: fs.body, fontWeight: fw.semibold, color: colors.text.primary }}>
                {weekLabel}
              </Text>
              {weekOffset !== 0 && (
                <Text style={{ fontSize: 11, color: colors.input.focusBorder, marginTop: 2 }}>
                  {t('teacher.goToCurrentWeek')}
                </Text>
              )}
            </Pressable>
            <Pressable
              onPress={() => setWeekOffset((w) => w + 1)}
              hitSlop={8}
              style={{ padding: 8, borderRadius: 10, backgroundColor: colors.glass.backgroundMedium }}
            >
              <ChevronRight size={20} color={colors.text.secondary} />
            </Pressable>
          </View>

          {schedLoading ? (
            <GlassCard style={{ margin: screenPadding }}>
              <Text style={{ color: colors.text.tertiary, textAlign: 'center' }}>{t('common.loading')}</Text>
            </GlassCard>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flex: 1 }}
              contentContainerStyle={{ paddingHorizontal: screenPadding, paddingBottom: 16 }}
            >
              {dayOfWeekOptions.map(({ dow, label, dateLabel }) => {
                const dayData = schedule?.days.find((d) => d.dayOfWeek === dow);
                const sessions = dayData?.sessions ?? [];
                return (
                  <View
                    key={dow}
                    style={{
                      width: 140,
                      marginRight: 8,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: colors.glass.border,
                      backgroundColor: colors.glass.background,
                      padding: 8,
                    }}
                  >
                    <View style={{ alignItems: 'center', marginBottom: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: colors.glass.border }}>
                      <Text style={{ fontSize: fs.small, fontWeight: fw.bold, color: colors.text.primary }}>
                        {label}
                      </Text>
                      <Text style={{ fontSize: 10, color: colors.text.tertiary, marginTop: 2 }}>
                        {dateLabel}
                      </Text>
                    </View>
                    {sessions.length === 0 ? (
                      <Text style={{ fontSize: fs.small, color: colors.text.tertiary, textAlign: 'center', paddingVertical: 12, opacity: 0.5 }}>—</Text>
                    ) : (
                      <ScrollView style={{ maxHeight: 480 }} showsVerticalScrollIndicator={false}>
                        {sessions.map((session, i) => (
                          <CompactSessionCard
                            key={`${session.courseId}-${session.startDateTime ?? `idx${i}`}-${session.sessionType}`}
                            session={session}
                            colors={colors}
                            fs={fs}
                            fw={fw}
                            withOpacity={withOpacity}
                            t={t}
                            onPress={
                              session.activeAttendanceSessionId
                                ? () => navigation.navigate('LiveSession', { sessionId: session.activeAttendanceSessionId! })
                                : () => navigation.navigate('CourseDetail', { courseId: session.courseId })
                            }
                          />
                        ))}
                      </ScrollView>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>
      )}
    </ListScaffold>
  );
}

function CourseAccordion({
  course, expanded, onToggle, onDetail, onStudents, colors, fs, fw, withOpacity, t,
}: {
  course: TeacherCourseSummary;
  expanded: boolean;
  onToggle: () => void;
  onDetail: () => void;
  onStudents: () => void;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
  withOpacity: ReturnType<typeof useTheme>['withOpacity'];
  t: (k: string) => string;
}) {
  return (
    <View style={{ marginBottom: 10 }}>
      <GlassCard onPress={onToggle}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{
            width: 40, height: 40, borderRadius: 10,
            backgroundColor: withOpacity(colors.input.focusBorder, 0.13),
            alignItems: 'center', justifyContent: 'center',
          }}>
            <BookOpen size={20} color={colors.input.focusBorder} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: fw.semibold, color: colors.text.primary }} numberOfLines={1}>
              {course.courseCode} — {course.courseName}
            </Text>
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginTop: 2 }} numberOfLines={1}>
              {courseTypeLabel(t, course.courseType)}
            </Text>
          </View>
          {expanded ? (
            <ChevronUp size={18} color={colors.text.tertiary} />
          ) : (
            <ChevronDown size={18} color={colors.text.tertiary} />
          )}
        </View>

        {expanded && (
          <View style={{ marginTop: 12, gap: 8, borderTopWidth: 1, borderTopColor: colors.glass.border, paddingTop: 12 }}>
            {course.sessionTemplates.map((tmpl) => (
              <View key={tmpl.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Clock size={13} color={colors.text.tertiary} />
                <Text style={{ fontSize: fs.small, color: colors.text.tertiary, flex: 1 }}>
                  {getDayLabel(t, tmpl.dayOfWeek)} {formatTime(tmpl.startTime)}–{formatTime(tmpl.endTime)} · {tmpl.classroomName}
                </Text>
                <Text style={{
                  fontSize: 10, color: colors.text.tertiary,
                  backgroundColor: colors.glass.backgroundMedium,
                  paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4,
                }}>
                  {tmpl.sessionType === 'Theoretical'
                    ? t('teacher.sessionTypeTheoretical')
                    : t('teacher.sessionTypePractical')}
                </Text>
              </View>
            ))}

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <Pressable
                onPress={onStudents}
                style={{
                  flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center',
                  backgroundColor: colors.glass.backgroundMedium,
                  borderWidth: 1, borderColor: colors.glass.border,
                }}
              >
                <Text style={{ fontSize: fs.small, fontWeight: fw.semibold, color: colors.text.primary }}>
                  {t('teacher.courseStudentsTitle')}
                </Text>
              </Pressable>
              <Pressable
                onPress={onDetail}
                style={{
                  flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center',
                  backgroundColor: withOpacity(colors.input.focusBorder, 0.13),
                  borderWidth: 1, borderColor: withOpacity(colors.input.focusBorder, 0.27),
                }}
              >
                <Text style={{ fontSize: fs.small, fontWeight: fw.semibold, color: colors.input.focusBorder }}>
                  {t('teacher.detail')}
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </GlassCard>
    </View>
  );
}

function CompactSessionCard({
  session, colors, fs, fw, withOpacity, t, onPress,
}: {
  session: ExpandedSession;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
  withOpacity: ReturnType<typeof useTheme>['withOpacity'];
  t: (k: string) => string;
  onPress?: () => void;
}) {
  const isExam = session.sessionType === 'Exam';
  const isPractical = session.sessionType === 'Practical';
  const isOneTime = !session.isRecurring && !!session.singleSessionId;
  const isActive = !!session.activeAttendanceSessionId;

  // Web parity color coding
  const accentColor = isExam
    ? colors.status.error.DEFAULT       // kırmızı
    : isPractical
      ? colors.status.warning.DEFAULT   // turuncu
      : isOneTime
        ? colors.status.warning.dark     // altın benzeri
        : colors.input.focusBorder;      // turkuaz (Theoretical default)

  const timeText = formatTimeRange(session.startDateTime, session.endDateTime);

  return (
    <Pressable
      onPress={onPress}
      style={{
        marginBottom: 6,
        padding: 6,
        borderRadius: 8,
        borderLeftWidth: 3,
        borderLeftColor: accentColor,
        backgroundColor: withOpacity(accentColor, 0.1),
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: fw.bold, color: colors.text.primary }} numberOfLines={1}>
        {session.courseCode}
      </Text>
      {session.courseName ? (
        <Text style={{ fontSize: 9, color: colors.text.secondary, marginTop: 1 }} numberOfLines={1}>
          {session.courseName}
        </Text>
      ) : null}
      {timeText ? (
        <Text style={{ fontSize: 10, color: colors.text.tertiary, marginTop: 1 }} numberOfLines={1}>
          {timeText}
        </Text>
      ) : null}
      {session.classroomName ? (
        <Text style={{ fontSize: 10, color: colors.text.tertiary }} numberOfLines={1}>
          {session.classroomName}
        </Text>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 3, marginTop: 3 }}>
        {isActive && (
          <View style={{
            paddingHorizontal: 4, paddingVertical: 1, borderRadius: 3,
            backgroundColor: colors.status.success.light,
          }}>
            <Text style={{ fontSize: 9, color: colors.status.success.dark, fontWeight: fw.bold }}>
              {t('teacher.liveLabel')}
            </Text>
          </View>
        )}
        {isExam && (
          <View style={{
            paddingHorizontal: 4, paddingVertical: 1, borderRadius: 3,
            backgroundColor: colors.status.error.light,
          }}>
            <Text style={{ fontSize: 9, color: colors.status.error.dark, fontWeight: fw.bold }}>
              {session.examType ?? t('teacher.examLabel')}
            </Text>
          </View>
        )}
        {isOneTime && !isExam && (
          <View style={{
            paddingHorizontal: 4, paddingVertical: 1, borderRadius: 3,
            backgroundColor: colors.status.warning.light,
          }}>
            <Text style={{ fontSize: 9, color: colors.status.warning.dark, fontWeight: fw.bold }}>
              {t('teacher.oneTimeBadge')}
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}
