import React, { useCallback, useMemo, useState } from 'react';
import {
  View, Text, FlatList, RefreshControl, ScrollView, Pressable,
  LayoutAnimation, Platform, UIManager,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { BookOpen, Clock, User as UserIcon, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, AlertTriangle, XCircle, CalendarDays, MapPin } from 'lucide-react-native';
import { ListScaffold } from '@components/scaffolds/ListScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { SegmentedControl } from '@components/ui/SegmentedControl';
import { useTheme } from '@theme/ThemeContext';
import { useAuthStore } from '@store/authStore';
import { coursesApi } from '@services/api/coursesApi';
import type { Course } from '@services/api/coursesApi';
import { useStudentWeeklySchedule } from '@hooks/useStudentSchedule';
import { useMyAbsences } from '@hooks/useMyAbsences';
import type { StudentAbsenceLimit } from '@services/api/absenceLimitsApi';
import type { ExpandedSession } from '@/types/teacher.types';
import { useCurrentSemester } from '@hooks/useCurrentSemester';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const DAY_KEY = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

function getDayLabel(t: (k: string) => string, dayOfWeek: number): string {
  return t(`days.short.${DAY_KEY[(dayOfWeek + 6) % 7]}`);
}

function formatTimeRange(startISO?: string, endISO?: string): string {
  if (!startISO || !endISO) return '';
  const fmt = (d: Date) => d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const s = new Date(startISO);
  const e = new Date(endISO);
  if (isNaN(s.getTime()) || isNaN(e.getTime())) return '';
  return `${fmt(s)} – ${fmt(e)}`;
}

export default function MyCoursesScreen() {
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, screenPadding, withOpacity } = useTheme();
  const { user } = useAuthStore();
  const { currentSemester } = useCurrentSemester();

  const [viewIndex, setViewIndex] = useState(0);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);
  const [expandedCourseId, setExpandedCourseId] = useState<number | null>(null);

  const toggleExpand = useCallback((courseId: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedCourseId((prev) => (prev === courseId ? null : courseId));
  }, []);

  const { schedule, loading: schedLoading, weekStartDate, weekEndDate } = useStudentWeeklySchedule(weekOffset);

  const { data: absences = [] } = useMyAbsences();
  const absenceByCourseId = useMemo(() => {
    const map = new Map<number, StudentAbsenceLimit>();
    for (const a of absences) map.set(a.courseId, a);
    return map;
  }, [absences]);

  const load = useCallback(async () => {
    if (!user?.id) return;
    try {
      const data = await coursesApi.getByStudent(user.id, currentSemester?.id);
      setCourses(data);
    } catch {
      // empty
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id, currentSemester?.id]);

  React.useEffect(() => { void load(); }, [load]);

  const onRefresh = () => { setRefreshing(true); void load(); };

  const weekLabel = weekOffset === 0 ? t('teacher.thisWeek') : `${weekStartDate} – ${weekEndDate}`;

  const dayOfWeekOptions = schedule?.days.map((d) => ({
    dow: d.dayOfWeek,
    label: getDayLabel(t, d.dayOfWeek),
    dateLabel: d.dateLabel,
  })) ?? [];

  return (
    <ListScaffold
      title={t('courses.myCourses')}
      filters={
        <SegmentedControl
          segments={[t('teacher.listView'), t('teacher.scheduleView')]}
          selectedIndex={viewIndex}
          onChange={setViewIndex}
        />
      }
    >
      {viewIndex === 0 ? (
        <FlatList
          data={courses}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingHorizontal: screenPadding, paddingVertical: 12, paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.input.focusBorder} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 60 }}>
              <BookOpen size={48} color={colors.text.tertiary} />
              <Text style={{ color: colors.text.tertiary, marginTop: 12 }}>
                {loading ? t('common.loading') : t('common.noData')}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const theoreticalTemplate = item.sessionTemplates?.find((s) => s.sessionType === 'Theoretical');
            const practicalTemplate = item.sessionTemplates?.find((s) => s.sessionType === 'Practical');
            const absence = absenceByCourseId.get(item.id);
            const showFailed = absence?.isFailedByAbsence === true;
            const showWarning = !showFailed && (
              absence?.overallRiskLevel === 'Warning' ||
              absence?.overallRiskLevel === 'Critical'
            );
            const isExpanded = expandedCourseId === item.id;
            const allTemplates = item.sessionTemplates ?? [];
            return (
              <GlassCard style={{ marginBottom: 12 }}>
                <Pressable
                  onPress={() => toggleExpand(item.id)}
                  accessibilityRole="button"
                  style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}
                >
                  <View style={{
                    width: 42, height: 42, borderRadius: 10,
                    backgroundColor: withOpacity(colors.input.focusBorder, 0.13),
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                    <BookOpen size={22} color={colors.input.focusBorder} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: fw.semibold, color: colors.text.primary, fontSize: fs.body }} numberOfLines={2}>
                      {item.courseName}
                    </Text>
                    <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginTop: 2 }}>
                      {item.courseCode} · {item.courseType}
                    </Text>
                  </View>
                  {showFailed && (
                    <View style={{
                      flexDirection: 'row', alignItems: 'center', gap: 3,
                      paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
                      backgroundColor: withOpacity(colors.status.error.DEFAULT, 0.12),
                    }}>
                      <XCircle size={12} color={colors.status.error.DEFAULT} />
                      <Text style={{ fontSize: 11, fontWeight: fw.bold, color: colors.status.error.DEFAULT }}>
                        {t('absence.failed')}
                      </Text>
                    </View>
                  )}
                  {showWarning && (
                    <View style={{
                      flexDirection: 'row', alignItems: 'center', gap: 3,
                      paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
                      backgroundColor: withOpacity(colors.status.warning.DEFAULT, 0.12),
                    }}>
                      <AlertTriangle size={12} color={colors.status.warning.DEFAULT} />
                      <Text style={{ fontSize: 11, fontWeight: fw.bold, color: colors.status.warning.DEFAULT }}>
                        {t('absence.lastChance')}
                      </Text>
                    </View>
                  )}
                  {isExpanded
                    ? <ChevronUp size={18} color={colors.text.tertiary} />
                    : <ChevronDown size={18} color={colors.text.tertiary} />}
                </Pressable>
                {absence && (absence.theoreticalRemainingAbsences != null || absence.practicalRemainingAbsences != null) && (
                  <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
                    {absence.theoreticalRemainingAbsences != null && (
                      <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
                        {t('absence.theoretical')}: {absence.theoreticalAbsences}/{absence.theoreticalAbsences + absence.theoreticalRemainingAbsences}
                      </Text>
                    )}
                    {absence.practicalRemainingAbsences != null && (
                      <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
                        {t('absence.practical')}: {absence.practicalAbsences}/{absence.practicalAbsences + absence.practicalRemainingAbsences}
                      </Text>
                    )}
                  </View>
                )}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
                  <UserIcon size={14} color={colors.text.tertiary} />
                  <Text style={{ fontSize: fs.small, color: colors.text.tertiary, flex: 1 }} numberOfLines={1}>
                    {item.teacherName}{item.departmentName ? ` · ${item.departmentName}` : ''}
                  </Text>
                </View>

                {!isExpanded && (theoreticalTemplate || practicalTemplate) && (
                  <View style={{ marginTop: 8, gap: 4 }}>
                    {theoreticalTemplate && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Clock size={14} color={colors.text.tertiary} />
                        <Text style={{ fontSize: fs.small, color: colors.text.tertiary, flex: 1 }} numberOfLines={1}>
                          {t('courses.theoretical')}: {getDayLabel(t, theoreticalTemplate.dayOfWeek)} {theoreticalTemplate.startTime}–{theoreticalTemplate.endTime} · {theoreticalTemplate.classroomName}{theoreticalTemplate.buildingName ? ` · ${theoreticalTemplate.buildingName}` : ''}
                        </Text>
                      </View>
                    )}
                    {practicalTemplate && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Clock size={14} color={colors.text.tertiary} />
                        <Text style={{ fontSize: fs.small, color: colors.text.tertiary, flex: 1 }} numberOfLines={1}>
                          {t('courses.practical')}: {getDayLabel(t, practicalTemplate.dayOfWeek)} {practicalTemplate.startTime}–{practicalTemplate.endTime} · {practicalTemplate.classroomName}{practicalTemplate.buildingName ? ` · ${practicalTemplate.buildingName}` : ''}
                        </Text>
                      </View>
                    )}
                  </View>
                )}

                {isExpanded && (
                  <View style={{
                    marginTop: 10, paddingTop: 10,
                    borderTopWidth: 1, borderTopColor: colors.glass.border, gap: 10,
                  }}>
                    <View style={{ gap: 4 }}>
                      <Text style={{ fontSize: fs.small, fontWeight: fw.bold, color: colors.text.secondary }}>
                        {t('courses.allSessions')}
                      </Text>
                      {allTemplates.length === 0 ? (
                        <Text style={{ fontSize: fs.small, color: colors.text.tertiary, fontStyle: 'italic' }}>
                          {t('courses.noTemplates')}
                        </Text>
                      ) : (
                        allTemplates.map((st) => (
                          <View key={st.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Clock size={13} color={colors.text.tertiary} />
                            <Text style={{ fontSize: fs.small, color: colors.text.tertiary, flex: 1 }} numberOfLines={1}>
                              {st.sessionType === 'Theoretical' ? t('courses.theoretical') : t('courses.practical')}: {getDayLabel(t, st.dayOfWeek)} {st.startTime}–{st.endTime} · {st.classroomName}{st.buildingName ? ` · ${st.buildingName}` : ''}
                            </Text>
                          </View>
                        ))
                      )}
                    </View>

                    {absence && (absence.theoreticalRemainingAbsences != null || absence.practicalRemainingAbsences != null) && (
                      <View style={{ gap: 4 }}>
                        <Text style={{ fontSize: fs.small, fontWeight: fw.bold, color: colors.text.secondary }}>
                          {t('courses.absenceDetail')}
                        </Text>
                        {absence.theoreticalRemainingAbsences != null && (
                          <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
                            {t('courses.theoretical')} — {t('courses.attendance')}: {absence.theoreticalAttendedSessions}/{absence.theoreticalTotalSessions} · {t('courses.absenceCount')}: {absence.theoreticalAbsences} · {t('courses.remainingRight')}: {absence.theoreticalRemainingAbsences}
                            {item.theoreticalAbsenceLimitPercentage != null ? ` · ${t('courses.percentageLimitShort', { percent: item.theoreticalAbsenceLimitPercentage })}` : ''}
                          </Text>
                        )}
                        {absence.practicalRemainingAbsences != null && (
                          <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
                            {t('courses.practical')} — {t('courses.attendance')}: {absence.practicalAttendedSessions}/{absence.practicalTotalSessions} · {t('courses.absenceCount')}: {absence.practicalAbsences} · {t('courses.remainingRight')}: {absence.practicalRemainingAbsences}
                            {item.practicalAbsenceLimitPercentage != null ? ` · ${t('courses.percentageLimitShort', { percent: item.practicalAbsenceLimitPercentage })}` : ''}
                          </Text>
                        )}
                      </View>
                    )}

                    {item.semesterName && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <CalendarDays size={13} color={colors.text.tertiary} />
                        <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
                          {t('courses.semester')}: {item.semesterName}
                        </Text>
                      </View>
                    )}
                  </View>
                )}
              </GlassCard>
            );
          }}
        />
      ) : (
        <View style={{ flex: 1 }}>
          <View style={{
            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
            paddingHorizontal: screenPadding, paddingVertical: 10,
          }}>
            <Pressable onPress={() => setWeekOffset((w) => w - 1)} hitSlop={8}
              style={{ padding: 8, borderRadius: 10, backgroundColor: colors.glass.backgroundMedium }}>
              <ChevronLeft size={20} color={colors.text.secondary} />
            </Pressable>
            <Pressable onPress={() => setWeekOffset(0)} hitSlop={8} style={{ alignItems: 'center', paddingHorizontal: 12 }}>
              <Text style={{ fontSize: fs.body, fontWeight: fw.semibold, color: colors.text.primary }}>
                {weekLabel}
              </Text>
              {weekOffset !== 0 && (
                <Text style={{ fontSize: 11, color: colors.input.focusBorder, marginTop: 2 }}>
                  {t('teacher.goToCurrentWeek')}
                </Text>
              )}
            </Pressable>
            <Pressable onPress={() => setWeekOffset((w) => w + 1)} hitSlop={8}
              style={{ padding: 8, borderRadius: 10, backgroundColor: colors.glass.backgroundMedium }}>
              <ChevronRight size={20} color={colors.text.secondary} />
            </Pressable>
          </View>
          {schedLoading ? (
            <GlassCard style={{ margin: screenPadding }}>
              <Text style={{ color: colors.text.tertiary, textAlign: 'center' }}>{t('common.loading')}</Text>
            </GlassCard>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}
              style={{ flex: 1 }}
              contentContainerStyle={{ paddingHorizontal: screenPadding, paddingBottom: 16 }}>
              {dayOfWeekOptions.map(({ dow, label, dateLabel }) => {
                const dayData = schedule?.days.find((d) => d.dayOfWeek === dow);
                const sessions = dayData?.sessions ?? [];
                return (
                  <View key={dow}
                    style={{
                      width: 140, marginRight: 8, borderRadius: 12,
                      borderWidth: 1, borderColor: colors.glass.border,
                      backgroundColor: colors.glass.background, padding: 8,
                    }}>
                    <View style={{ alignItems: 'center', marginBottom: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: colors.glass.border }}>
                      <Text style={{ fontSize: fs.small, fontWeight: fw.bold, color: colors.text.primary }}>{label}</Text>
                      <Text style={{ fontSize: 10, color: colors.text.tertiary, marginTop: 2 }}>{dateLabel}</Text>
                    </View>
                    {sessions.length === 0 ? (
                      <Text style={{ fontSize: fs.small, color: colors.text.tertiary, textAlign: 'center', paddingVertical: 12, opacity: 0.5 }}>—</Text>
                    ) : (
                      <ScrollView style={{ maxHeight: 480 }} showsVerticalScrollIndicator={false}>
                        {sessions.map((s, i) => (
                          <SessionCell key={`${s.courseId}-${s.startDateTime ?? `idx${i}`}-${s.sessionType}`}
                            session={s} courses={courses} colors={colors} fw={fw} withOpacity={withOpacity} />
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

function SessionCell({ session, courses, colors, fw, withOpacity }: {
  session: ExpandedSession;
  courses: Course[];
  colors: ReturnType<typeof useTheme>['colors'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
  withOpacity: ReturnType<typeof useTheme>['withOpacity'];
}) {
  const isExam = session.sessionType === 'Exam';
  const isPractical = session.sessionType === 'Practical';
  const accent = session.isCancelled
    ? colors.status.error.DEFAULT
    : isExam
      ? colors.status.error.DEFAULT
      : isPractical
        ? colors.status.warning.DEFAULT
        : colors.input.focusBorder;
  const timeText = formatTimeRange(session.startDateTime, session.endDateTime);
  
  const course = courses.find((c) => c.id === session.courseId);
  const teacherName = session.overrideTeacherName ?? course?.teacherName;

  return (
    <View style={{
      marginBottom: 6, padding: 8, borderRadius: 10,
      borderLeftWidth: 3, borderLeftColor: accent,
      backgroundColor: withOpacity(accent, 0.1),
      opacity: session.isCancelled ? 0.7 : 1,
    }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 4 }}>
        <Text style={{ fontSize: 12, fontWeight: fw.bold, color: session.isCancelled ? colors.status.error.DEFAULT : colors.text.primary, flex: 1 }} numberOfLines={1}>
          {session.courseCode}
        </Text>
        {session.isCancelled && <XCircle size={12} color={colors.status.error.DEFAULT} />}
        {session.hasOverride && !session.isCancelled && <AlertTriangle size={12} color={colors.status.warning.DEFAULT} />}
      </View>
      {session.courseName ? (
        <Text style={{ fontSize: 10, color: colors.text.secondary, marginTop: 2 }} numberOfLines={2}>
          {session.courseName}
        </Text>
      ) : null}
      
      {teacherName ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
          <UserIcon size={10} color={colors.text.tertiary} />
          <Text style={{ fontSize: 10, color: colors.text.tertiary, flex: 1 }} numberOfLines={1}>
            {teacherName}
          </Text>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
        {timeText ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Clock size={10} color={colors.text.tertiary} />
            <Text style={{ fontSize: 10, color: colors.text.tertiary }} numberOfLines={1}>
              {timeText}
            </Text>
          </View>
        ) : null}
        {session.classroomName ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 }}>
            <MapPin size={10} color={colors.text.tertiary} />
            <Text style={{ fontSize: 10, color: colors.text.tertiary, flex: 1 }} numberOfLines={1}>
              {session.overrideClassroomName ?? session.classroomName}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
