import React, { useState, useCallback, useMemo } from 'react';
import {
  View, Text, ScrollView, RefreshControl, Pressable, Alert, TextInput,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  QrCode, Clock, BookOpen, Zap, Calendar,
  AlertCircle, Play, Layers,
} from 'lucide-react-native';
import { useFeatureFlagsStore } from '@store/featureFlagsStore';
import { ListScaffold } from '@components/scaffolds/ListScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { GlassButton } from '@components/glass/GlassButton';
import { GlassSheet } from '@components/glass/GlassSheet';
import { SectionHeader } from '@components/ui/SectionHeader';
import { useTheme } from '@theme/ThemeContext';
import {
  useUpcomingSessions,
  useUpcomingExams,
  useStartSession,
  useStartExamSession,
  useStartBlockSession,
} from '@hooks/useTeacherAttendance';
import { useBiometricStepUp } from '@hooks/useBiometricStepUp';
import type { UpcomingSession, UpcomingExamSession } from '@/types/teacher.types';
import { GraduationCap } from 'lucide-react-native';

type TeacherStackParamList = {
  TeacherTabs: undefined;
  LiveSession: { sessionId: number };
};
type Nav = NativeStackNavigationProp<TeacherStackParamList>;

const QUICK_DURATIONS = [15, 30, 45, 60];

function parseHHmmToMinutes(hhmm: string): number {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function getSessionDurationMinutes(s: UpcomingSession): number {
  // Backend `durationMinutes` doluysa onu kullan; aksi halde startTime/endTime farkını hesapla.
  if (s.durationMinutes && s.durationMinutes > 0) return s.durationMinutes;
  if (s.startTime && s.endTime) {
    const diff = parseHHmmToMinutes(s.endTime) - parseHHmmToMinutes(s.startTime);
    return diff > 0 ? diff : 60;
  }
  return 60;
}

function formatCountdown(minutes: number): string {
  if (minutes <= 0) return '00:00';
  const totalMinutes = Math.max(0, Math.floor(minutes));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h > 0) return `${h}s ${m}dk`;
  return `${m}dk`;
}


export default function StartAttendanceScreen() {
  const navigation = useNavigation<Nav>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, screenPadding, withOpacity } = useTheme();
  const { sessions, loading, refreshing, refresh } = useUpcomingSessions();
  const { exams, refresh: refreshExams } = useUpcomingExams();
  const startMutation = useStartSession();
  const startExamMutation = useStartExamSession();
  const { requireBiometry } = useBiometricStepUp();

  const [selectedSession, setSelectedSession] = useState<UpcomingSession | null>(null);
  const [selectedExam, setSelectedExam] = useState<UpcomingExamSession | null>(null);
  const [duration, setDuration] = useState(60);
  const [customDurationInput, setCustomDurationInput] = useState('');
  const [sheetVisible, setSheetVisible] = useState(false);

  const blockFeatureEnabled = useFeatureFlagsStore((s) => s.blockAttendance);
  const startBlockMutation = useStartBlockSession();
  const [selectionMode, setSelectionMode] = useState<'single' | 'block'>('single');
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<Set<number>>(new Set());
  const [blockSheetVisible, setBlockSheetVisible] = useState(false);
  const [blockDuration, setBlockDuration] = useState(90);

  // Seçilen oturumun ders süresi (dakika cinsinden)
  const lessonDurationMinutes = useMemo(() => {
    if (selectedSession) return getSessionDurationMinutes(selectedSession);
    if (selectedExam) {
      const ms = new Date(selectedExam.endDateTime).getTime() - new Date(selectedExam.startDateTime).getTime();
      return Math.max(5, Math.round(ms / 60000));
    }
    return 60;
  }, [selectedSession, selectedExam]);

  // Web parite: finalize edilmiş oturumları hiç gösterme — backend zaten engelliyor
  // ama UI proaktif filtre ile teacher'a "yanıltıcı" kart sunmaz.
  const visibleSessions = sessions.filter((s) => !s.isFinalized);
  const readySessions = visibleSessions.filter((s) => s.canStart && !s.hasActiveSession);
  const upcomingSessions = visibleSessions.filter((s) => !s.canStart && !s.hasActiveSession);
  const activeSessions = visibleSessions.filter((s) => s.hasActiveSession);

  const readyExams = exams.filter((e) => e.isReady && !e.hasActiveSession);
  const upcomingExams = exams.filter((e) => !e.isReady && !e.hasActiveSession);
  const activeExams = exams.filter((e) => e.hasActiveSession);

  const handleStartPress = useCallback((session: UpcomingSession) => {
    setSelectedSession(session);
    setSelectedExam(null);
    setDuration(getSessionDurationMinutes(session));
    setCustomDurationInput('');
    setSheetVisible(true);
  }, []);

  const selectedBlockSessions = useMemo(
    () => visibleSessions.filter((s) => selectedTemplateIds.has(s.sessionTemplateId)),
    [visibleSessions, selectedTemplateIds]
  );

  const firstBlockSelected = selectedBlockSessions[0];

  const computeBlockDisabled = (s: UpcomingSession): string | null => {
    if (s.isFinalized) return 'Tamamlandı';
    if (s.hasActiveSession) return 'Aktif';
    if (!s.canStart) return 'Henüz başlamadı';
    if (firstBlockSelected) {
      if (s.courseId !== firstBlockSelected.courseId) return 'Farklı ders';
      if ((s as any).classroomName !== (firstBlockSelected as any).classroomName) return 'Farklı sınıf';
    }
    return null;
  };

  const handleToggleBlockSelection = (templateId: number) => {
    setSelectedTemplateIds((prev) => {
      const next = new Set(prev);
      if (next.has(templateId)) next.delete(templateId);
      else next.add(templateId);
      return next;
    });
  };

  const toggleBlockMode = () => {
    setSelectionMode((mode) => (mode === 'block' ? 'single' : 'block'));
    setSelectedTemplateIds(new Set());
  };

  const handleBlockStartPress = () => {
    const totalMinutes = selectedBlockSessions.reduce(
      (acc, s) => acc + getSessionDurationMinutes(s),
      0
    );
    setBlockDuration(totalMinutes || 90);
    setBlockSheetVisible(true);
  };

  const handleConfirmBlockStart = async () => {
    const ok = await requireBiometry('block_start', { strict: true });
    if (!ok) return;

    setBlockSheetVisible(false);
    try {
      const ids = selectedBlockSessions.map((s) => s.sessionTemplateId);
      const result = await startBlockMutation.mutateAsync({
        sessionTemplateIds: ids,
        durationMinutes: blockDuration,
      });
      setSelectedTemplateIds(new Set());
      setSelectionMode('single');
      navigation.navigate('LiveSession', { sessionId: result.id });
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'Blok yoklama başlatılamadı';
      Alert.alert(t('common.error'), msg);
    }
  };

  const handleStartExamPress = useCallback((exam: UpcomingExamSession) => {
    setSelectedExam(exam);
    setSelectedSession(null);
    const examMs = new Date(exam.endDateTime).getTime() - new Date(exam.startDateTime).getTime();
    setDuration(Math.max(5, Math.round(examMs / 60000)) || 60);
    setCustomDurationInput('');
    setSheetVisible(true);
  }, []);

  const handleRefreshAll = useCallback(() => {
    refresh();
    refreshExams();
  }, [refresh, refreshExams]);

  const handleConfirmStart = useCallback(async () => {
    setSheetVisible(false);
    try {
      if (selectedExam) {
        const result = await startExamMutation.mutateAsync({
          examSessionId: selectedExam.examSessionId,
          durationMinutes: duration,
        });
        navigation.navigate('LiveSession', { sessionId: result.id });
        return;
      }
      if (!selectedSession) return;
      const result = await startMutation.mutateAsync({
        sessionTemplateId: selectedSession.sessionTemplateId,
        durationMinutes: duration,
      });
      navigation.navigate('LiveSession', { sessionId: result.id });
    } catch {
      Alert.alert(t('common.error'), t('teacher.sessionStartFailed'));
    }
  }, [selectedSession, selectedExam, duration, startMutation, startExamMutation, navigation, t]);

  return (
    <ListScaffold title={t('teacher.attendanceTab')} showBack={false}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: screenPadding, paddingVertical: 16, paddingBottom: 80 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefreshAll} tintColor={colors.input.focusBorder} />
        }
        showsVerticalScrollIndicator={false}
      >
        {blockFeatureEnabled && (
          <Pressable
            onPress={toggleBlockMode}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              alignSelf: 'flex-end',
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 10,
              backgroundColor: selectionMode === 'block' ? colors.input.focusBorder : colors.glass.backgroundMedium,
              marginBottom: 12,
            }}
          >
            <Layers size={14} color={selectionMode === 'block' ? '#FFFFFF' : colors.text.secondary} />
            <Text style={{
              fontSize: fs.small,
              fontWeight: '600',
              color: selectionMode === 'block' ? '#FFFFFF' : colors.text.secondary,
            }}>
              {selectionMode === 'block' ? 'Blok Modu Açık' : 'Blok Yoklama'}
            </Text>
          </Pressable>
        )}

        {activeSessions.length > 0 && (
          <View style={{ marginBottom: 4 }}>
            <SectionHeader title={t('teacher.activeSession')} />
            {activeSessions.map((s) => (
              <GlassCard
                key={s.sessionTemplateId}
                onPress={() => navigation.navigate('LiveSession', { sessionId: s.activeSessionId! })}
                style={{
                  marginBottom: 10,
                  borderWidth: 1.5,
                  borderColor: colors.status.success.DEFAULT,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{
                    width: 36, height: 36, borderRadius: 10,
                    backgroundColor: colors.status.success.light,
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Zap size={18} color={colors.status.success.DEFAULT} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: fw.semibold, color: colors.text.primary }}>
                      {s.courseCode} — {s.courseName}
                    </Text>
                    <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
                      {s.classroomName}
                    </Text>
                  </View>
                  <GlassButton
                    title={t('teacher.continueSession')}
                    onPress={() => navigation.navigate('LiveSession', { sessionId: s.activeSessionId! })}
                    variant="success"
                    size="sm"
                  />
                </View>
              </GlassCard>
            ))}
          </View>
        )}

        {/* "Hazır" bölümü: aktif oturum varsa veya başka bir aktif sınav varsa
            "Hazır oturum yok" boş card'ı gösterme (kullanıcı isteği). */}
        {(readySessions.length > 0 || (activeSessions.length === 0 && activeExams.length === 0)) && (
        <View style={{ marginBottom: 4 }}>
          <SectionHeader title={t('teacher.readyNow')} />
          {loading ? (
            <GlassCard style={{ marginBottom: 10 }}>
              <Text style={{ color: colors.text.tertiary, textAlign: 'center' }}>{t('common.loading')}</Text>
            </GlassCard>
          ) : readySessions.length === 0 ? (
            <GlassCard style={{ marginBottom: 16 }}>
              <View style={{ alignItems: 'center', paddingVertical: 8, gap: 6 }}>
                <AlertCircle size={28} color={colors.text.tertiary} />
                <Text style={{ color: colors.text.tertiary, textAlign: 'center' }}>
                  {t('teacher.noReadySessions')}
                </Text>
                <Text style={{ color: colors.text.tertiary, textAlign: 'center', fontSize: fs.small }}>
                  {t('teacher.noReadySessionsDesc')}
                </Text>
              </View>
            </GlassCard>
          ) : (
            readySessions.map((s) => (
              <SessionRow
                key={s.sessionTemplateId}
                session={s}
                colors={colors}
                fs={fs}
                fw={fw}
                t={t}
                onStart={() => handleStartPress(s)}
                isReady
                selectable={selectionMode === 'block'}
                selected={selectedTemplateIds.has(s.sessionTemplateId)}
                disabledReason={selectionMode === 'block' ? computeBlockDisabled(s) : null}
                onToggle={() => handleToggleBlockSelection(s.sessionTemplateId)}
              />
            ))
          )}
        </View>
        )}

        {upcomingSessions.length > 0 && (
          <View>
            <SectionHeader title={t('teacher.upcomingSessions')} />
            {upcomingSessions.map((s) => (
              <SessionRow
                key={s.sessionTemplateId}
                session={s}
                colors={colors}
                fs={fs}
                fw={fw}
                t={t}
                onStart={() => handleStartPress(s)}
                isReady={false}
              />
            ))}
          </View>
        )}

        {activeExams.length > 0 && (
          <View style={{ marginTop: 4 }}>
            <SectionHeader title={t('teacher.activeExams') ?? 'Aktif Sınav'} />
            {activeExams.map((e) => (
              <ExamRow
                key={`exam-${e.examSessionId}`}
                exam={e}
                colors={colors}
                fs={fs}
                fw={fw}
                t={t}
                onStart={() => navigation.navigate('LiveSession', { sessionId: e.activeSessionId! })}
                state="active"
              />
            ))}
          </View>
        )}

        {readyExams.length > 0 && (
          <View style={{ marginTop: 4 }}>
            <SectionHeader title={t('teacher.readyExams') ?? 'Başlatılabilir Sınavlar'} />
            {readyExams.map((e) => (
              <ExamRow
                key={`exam-${e.examSessionId}`}
                exam={e}
                colors={colors}
                fs={fs}
                fw={fw}
                t={t}
                onStart={() => handleStartExamPress(e)}
                state="ready"
              />
            ))}
          </View>
        )}

        {upcomingExams.length > 0 && (
          <View style={{ marginTop: 4 }}>
            <SectionHeader title={t('teacher.upcomingExams') ?? 'Yaklaşan Sınavlar'} />
            {upcomingExams.map((e) => (
              <ExamRow
                key={`exam-${e.examSessionId}`}
                exam={e}
                colors={colors}
                fs={fs}
                fw={fw}
                t={t}
                onStart={() => handleStartExamPress(e)}
                state="upcoming"
              />
            ))}
          </View>
        )}
      </ScrollView>

      <GlassSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        title={t('teacher.durationPickerTitle')}
        height={500}
      >
        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          {selectedSession && (
            <GlassCard style={{ marginBottom: 16 }}>
              <Text style={{ fontWeight: fw.semibold, color: colors.text.primary }}>
                {selectedSession.courseCode} — {selectedSession.courseName}
              </Text>
              <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginTop: 2 }}>
                {selectedSession.classroomName} · {selectedSession.startTime} – {selectedSession.endTime}
              </Text>
            </GlassCard>
          )}
          {selectedExam && (
            <GlassCard style={{ marginBottom: 16 }}>
              <Text style={{ fontWeight: fw.semibold, color: colors.text.primary }}>
                {selectedExam.courseCode} — {selectedExam.examTypeName}
              </Text>
              <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginTop: 2 }}>
                {selectedExam.classroomName} · {new Date(selectedExam.startDateTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} – {new Date(selectedExam.endDateTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </GlassCard>
          )}

          <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginBottom: 10 }}>
            {t('teacher.durationLabel')}
          </Text>

          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
            {QUICK_DURATIONS.map((d) => (
              <Pressable
                key={d}
                onPress={() => { setDuration(d); setCustomDurationInput(''); }}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  borderRadius: 10,
                  borderWidth: 1.5,
                  borderColor: duration === d && customDurationInput === '' ? colors.input.focusBorder : colors.glass.border,
                  backgroundColor: duration === d && customDurationInput === '' ? withOpacity(colors.input.focusBorder, 0.13) : 'transparent',
                }}
              >
                <Text style={{
                  fontSize: fs.body,
                  fontWeight: fw.semibold,
                  color: duration === d && customDurationInput === '' ? colors.input.focusBorder : colors.text.secondary,
                }}>
                  {d} {t('teacher.minLabel')}
                </Text>
              </Pressable>
            ))}
            <Pressable
              onPress={() => { setDuration(lessonDurationMinutes); setCustomDurationInput(''); }}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: 10,
                borderWidth: 1.5,
                borderColor: duration === lessonDurationMinutes && customDurationInput === '' ? colors.input.focusBorder : colors.glass.border,
                backgroundColor: duration === lessonDurationMinutes && customDurationInput === '' ? withOpacity(colors.input.focusBorder, 0.13) : 'transparent',
              }}
            >
              <Text style={{
                fontSize: fs.body,
                fontWeight: fw.semibold,
                color: duration === lessonDurationMinutes && customDurationInput === '' ? colors.input.focusBorder : colors.text.secondary,
              }}>
                {t('teacher.lessonDurationOption', { minutes: lessonDurationMinutes })}
              </Text>
            </Pressable>
          </View>

          <View style={{
            flexDirection: 'row', alignItems: 'center', gap: 10,
            backgroundColor: colors.glass.background,
            borderRadius: 10, borderWidth: 1.5,
            borderColor: customDurationInput !== '' ? colors.input.focusBorder : colors.glass.border,
            paddingHorizontal: 12, marginBottom: 16,
          }}>
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
              {t('teacher.customDurationLabel')}
            </Text>
            <TextInput
              value={customDurationInput}
              onChangeText={(txt: string) => {
                const cleaned = txt.replace(/[^0-9]/g, '');
                setCustomDurationInput(cleaned);
                const n = parseInt(cleaned, 10);
                if (!isNaN(n) && n > 0 && n <= 600) {
                  setDuration(n);
                }
              }}
              placeholder="60"
              placeholderTextColor={colors.text.tertiary}
              keyboardType="number-pad"
              maxLength={3}
              style={{
                flex: 1,
                height: 40,
                color: colors.text.primary,
                fontSize: fs.body,
                fontWeight: fw.semibold,
                textAlign: 'right',
              }}
            />
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
              {t('teacher.minLabel')}
            </Text>
          </View>

          <Text style={{
            textAlign: 'center', color: colors.text.tertiary, fontSize: fs.small, marginBottom: 16,
          }}>
            {t('teacher.durationLabel')}: {duration} {t('teacher.minLabel')}
          </Text>

          <GlassButton
            title={startMutation.isPending ? t('teacher.updating') : t('teacher.startNow')}
            onPress={() => void handleConfirmStart()}
            loading={startMutation.isPending}
            fullWidth
            size="lg"
            icon={<Play size={18} color="#FFF" />}
          />
        </View>
      </GlassSheet>

      {selectionMode === 'block' && selectedTemplateIds.size > 0 && (
        <View style={{
          position: 'absolute',
          bottom: 16,
          left: 16,
          right: 16,
          backgroundColor: colors.glass.backgroundIntense,
          borderRadius: 16,
          padding: 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          borderWidth: 1.5,
          borderColor: colors.input.focusBorder,
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: 8,
        }}>
          <Layers size={18} color={colors.input.focusBorder} />
          <Text style={{
            flex: 1,
            color: colors.text.primary,
            fontSize: fs.body,
            fontWeight: '600',
          }}>
            {selectedTemplateIds.size} oturum seçildi
          </Text>
          <GlassButton
            title={selectedTemplateIds.size < 2 ? 'En az 2 seç' : 'Bloku Başlat'}
            onPress={handleBlockStartPress}
            variant="primary"
            size="sm"
            disabled={selectedTemplateIds.size < 2}
          />
        </View>
      )}

      <GlassSheet
        visible={blockSheetVisible}
        onClose={() => setBlockSheetVisible(false)}
        title="Blok Yoklama Başlat"
        height={460}
      >
        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          <GlassCard style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Layers size={18} color={colors.input.focusBorder} />
              <Text style={{ fontWeight: fw.semibold, color: colors.text.primary }}>
                {selectedBlockSessions.length} oturum birleştirilecek
              </Text>
            </View>
            {firstBlockSelected && (
              <Text style={{ color: colors.text.secondary, fontSize: fs.small }}>
                {firstBlockSelected.courseCode} — {firstBlockSelected.courseName}
              </Text>
            )}
            <View style={{ marginTop: 10, gap: 4 }}>
              {selectedBlockSessions
                .sort((a, b) => a.startTime.localeCompare(b.startTime))
                .map((s, idx) => (
                  <Text key={s.sessionTemplateId} style={{ fontSize: fs.small, color: colors.text.tertiary }}>
                    {idx + 1}. {s.startTime} – {s.endTime}
                  </Text>
                ))}
            </View>
          </GlassCard>

          <Text style={{ color: colors.text.primary, fontWeight: '600', marginBottom: 8 }}>
            Yoklama Süresi (dakika)
          </Text>
          <TextInput
            value={blockDuration.toString()}
            onChangeText={(txt) => setBlockDuration(Number(txt) || 0)}
            keyboardType="number-pad"
            style={{
              backgroundColor: colors.glass.backgroundMedium,
              borderRadius: 10,
              paddingHorizontal: 12,
              paddingVertical: 10,
              color: colors.text.primary,
              borderWidth: 1,
              borderColor: colors.glass.border,
              marginBottom: 16,
            }}
          />

          <GlassButton
            title={startBlockMutation.isPending ? 'Başlatılıyor...' : `${selectedBlockSessions.length} Oturum İçin Başlat`}
            onPress={handleConfirmBlockStart}
            variant="primary"
            size="lg"
            disabled={startBlockMutation.isPending || blockDuration < 5 || blockDuration > 480}
            icon={<Play size={18} color="#FFF" />}
          />
        </View>
      </GlassSheet>
    </ListScaffold>
  );
}

function SessionRow({
  session, colors, fs, fw, t, onStart, isReady,
  selectable, selected, disabledReason, onToggle,
}: {
  session: UpcomingSession;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
  t: (k: string) => string;
  onStart: () => void;
  isReady: boolean;
  selectable?: boolean;
  selected?: boolean;
  disabledReason?: string | null;
  onToggle?: () => void;
}) {
  const accentColor = isReady ? colors.status.success.DEFAULT : colors.input.focusBorder;

  return (
    <GlassCard
      style={{
        marginBottom: 10,
        borderWidth: isReady ? 1.5 : 1,
        borderColor: isReady ? `${colors.status.success.DEFAULT}88` : colors.glass.border,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{
          width: 40, height: 40, borderRadius: 10,
          backgroundColor: isReady ? colors.status.success.light : colors.glass.backgroundMedium,
          alignItems: 'center', justifyContent: 'center',
        }}>
          <BookOpen size={20} color={accentColor} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: fw.semibold, color: colors.text.primary }} numberOfLines={1}>
            {session.courseCode} — {session.courseName}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
            <Clock size={11} color={colors.text.tertiary} />
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
              {session.startTime} – {session.endTime}
            </Text>
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
              · {session.classroomName}
            </Text>
          </View>
          {!isReady && session.minutesUntilStart > 0 && (
            <Text style={{ fontSize: fs.small, color: accentColor, marginTop: 2 }}>
              {t('teacher.startsIn')} {formatCountdown(session.minutesUntilStart)}
            </Text>
          )}
        </View>
        {selectable ? (
          <Pressable
            onPress={onToggle}
            disabled={!!disabledReason}
            style={{
              paddingHorizontal: 10,
              paddingVertical: 8,
              borderRadius: 10,
              backgroundColor: selected
                ? colors.input.focusBorder
                : disabledReason
                  ? colors.glass.backgroundMedium
                  : colors.glass.backgroundMedium,
              borderWidth: selected ? 0 : 1,
              borderColor: colors.glass.border,
              opacity: disabledReason ? 0.5 : 1,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <View style={{
              width: 16,
              height: 16,
              borderRadius: 4,
              borderWidth: 1.5,
              borderColor: selected ? '#FFFFFF' : colors.text.tertiary,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: selected ? '#FFFFFF' : 'transparent',
            }}>
              {selected && <Text style={{ fontSize: 10, color: colors.input.focusBorder, fontWeight: '700' }}>✓</Text>}
            </View>
            <Text style={{
              fontSize: fs.small,
              fontWeight: '600',
              color: selected ? '#FFFFFF' : colors.text.secondary,
            }}>
              {disabledReason ?? (selected ? 'Seçildi' : 'Seç')}
            </Text>
          </Pressable>
        ) : isReady ? (
          <GlassButton
            title={t('teacher.startNow')}
            onPress={onStart}
            variant="primary"
            size="sm"
            icon={<Play size={14} color="#FFF" />}
          />
        ) : (
          <View style={{ alignItems: 'center' }}>
            <Calendar size={18} color={colors.text.tertiary} />
          </View>
        )}
      </View>
    </GlassCard>
  );
}

function ExamRow({
  exam, colors, fs, fw, t, onStart, state,
}: {
  exam: UpcomingExamSession;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
  t: (k: string) => string;
  onStart: () => void;
  state: 'active' | 'ready' | 'upcoming';
}) {
  const accentColor =
    state === 'active' ? colors.status.success.DEFAULT
    : state === 'ready' ? colors.status.error.DEFAULT
    : colors.status.error.DEFAULT;
  const borderEmphasis = state !== 'upcoming';
  const examDate = new Date(exam.startDateTime);
  const examEnd = new Date(exam.endDateTime);
  const dateLabel = examDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  const timeLabel = `${examDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} – ${examEnd.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`;

  return (
    <GlassCard
      style={{
        marginBottom: 10,
        borderWidth: borderEmphasis ? 1.5 : 1,
        borderColor: borderEmphasis ? `${accentColor}88` : colors.glass.border,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{
          width: 40, height: 40, borderRadius: 10,
          backgroundColor: state === 'active' ? colors.status.success.light : colors.status.error.light,
          alignItems: 'center', justifyContent: 'center',
        }}>
          <GraduationCap size={20} color={accentColor} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
            <Text style={{ fontWeight: fw.semibold, color: colors.text.primary, flex: 1 }} numberOfLines={1}>
              {exam.courseCode} — {exam.courseName}
            </Text>
            <View style={{
              paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4,
              backgroundColor: colors.status.error.light,
            }}>
              <Text style={{ fontSize: 10, fontWeight: fw.bold, color: colors.status.error.dark }}>
                {exam.examTypeName}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Clock size={11} color={colors.text.tertiary} />
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
              {dateLabel} · {timeLabel}
            </Text>
            {exam.classroomName ? (
              <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
                · {exam.classroomName}
              </Text>
            ) : null}
          </View>
          {state === 'upcoming' && exam.minutesUntilStart > 0 && (
            <Text style={{ fontSize: fs.small, color: accentColor, marginTop: 2 }}>
              {t('teacher.startsIn')} {formatCountdown(exam.minutesUntilStart)}
            </Text>
          )}
        </View>
        {state === 'active' ? (
          <GlassButton
            title={t('teacher.continueSession')}
            onPress={onStart}
            variant="success"
            size="sm"
          />
        ) : state === 'ready' ? (
          <GlassButton
            title={t('teacher.startNow')}
            onPress={onStart}
            variant="primary"
            size="sm"
            icon={<Play size={14} color="#FFF" />}
          />
        ) : (
          <View style={{ alignItems: 'center' }}>
            <Calendar size={18} color={colors.text.tertiary} />
          </View>
        )}
      </View>
    </GlassCard>
  );
}
