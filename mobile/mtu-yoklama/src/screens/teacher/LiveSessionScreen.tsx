import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  View, Text, ScrollView, Pressable, Alert, Platform, TextInput, Switch,
  useWindowDimensions,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  RefreshCw, Users, CheckCircle2, XCircle, Maximize2,
  Clock, Zap, Search, CheckSquare, Square, Layers, GraduationCap,
} from 'lucide-react-native';
import { LiveSessionScaffold } from '@components/scaffolds/LiveSessionScaffold';
import { GlassCard } from '@components/glass/GlassCard';
import { GlassButton } from '@components/glass/GlassButton';
import { GlassSheet } from '@components/glass/GlassSheet';
import { GlassFAB } from '@components/glass/GlassFAB';
import { SegmentedControl } from '@components/ui/SegmentedControl';
import { CountdownTimer } from '@components/ui/CountdownTimer';
import { Avatar } from '@components/ui/Avatar';
import { getStudentPhotoUri } from '@/utils/profilePhoto';
import { useTheme } from '@theme/ThemeContext';
import {
  useLiveSession,
  useRefreshQr,
  useFinalizeSession,
  useEndSession,
  useSetAutoRefresh,
  useAutoRefreshQrTimer,
} from '@hooks/useTeacherAttendance';
import { useBiometricStepUp } from '@hooks/useBiometricStepUp';
import QRCode from 'react-native-qrcode-svg';
import type { StudentAttendanceStatus } from '@/types/teacher.types';

type TeacherStackParamList = {
  TeacherTabs: undefined;
  LiveSession: { sessionId: number };
  FullscreenQR: { sessionId: number; sessionCode: string; qrCodeData: string; endTime: string };
};

type Props = NativeStackScreenProps<TeacherStackParamList, 'LiveSession'>;
type Nav = NativeStackNavigationProp<TeacherStackParamList>;

type StudentTab = 'all' | 'present' | 'absent';

export default function LiveSessionScreen({ route }: Props) {
  const { sessionId } = route.params;
  const navigation = useNavigation<Nav>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, withOpacity } = useTheme();
  const { width } = useWindowDimensions();

  const { liveData, loading } = useLiveSession(sessionId);
  const refreshQrMutation = useRefreshQr(sessionId);
  const setAutoRefreshMutation = useSetAutoRefresh(sessionId);
  const finalizeMutation = useFinalizeSession();
  const endMutation = useEndSession();
  const { requireBiometry } = useBiometricStepUp();

  // QR auto-refresh: backend state'ine göre 5sn'de bir mutate
  // SignalR sayesinde başka cihazda toggle değişirse anında reactive olur
  useAutoRefreshQrTimer(
    sessionId,
    liveData?.autoRefreshEnabled ?? false,
    liveData?.isActive ?? false,
  );

  const [activeTab, setActiveTab] = useState<StudentTab>('all');
  const [finalizeVisible, setFinalizeVisible] = useState(false);
  // Çıkış uyarısı kaldırıldı (kullanıcı isteği) — sheet artık kullanılmıyor.
  const [approvedIds, setApprovedIds] = useState<Set<number>>(new Set());
  const [manuallyRemoved, setManuallyRemoved] = useState<Set<number>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const previousAttendeeIdsRef = useRef<Set<number>>(new Set());

  // Web parite: scan eden öğrencileri otomatik onay listesine ekle.
  // Backend: scan başarılı olduğunda IsPresent=false ama CheckinTime SET edilir.
  // Bu yüzden "scan etti" göstergesi olarak `checkinTime != null` kullanırız;
  // teacher el ile çıkardıklarını (manuallyRemoved) tekrar ekleme.
  useEffect(() => {
    if (!liveData) return;
    setApprovedIds((prev) => {
      const next = new Set(prev);
      for (const s of liveData.students) {
        const scanned = !!s.checkinTime;
        if (scanned && !manuallyRemoved.has(s.studentId)) {
          next.add(s.studentId);
        }
      }
      return next;
    });
  }, [liveData?.students, manuallyRemoved]);

  // Web parite: yeni katılımcı toast'ı (ilk yüklemede atlanır)
  useEffect(() => {
    if (!liveData) return;
    const scannedIds = new Set(
      liveData.students.filter((s) => !!s.checkinTime).map((s) => s.studentId),
    );
    const prevIds = previousAttendeeIdsRef.current;
    if (prevIds.size > 0) {
      const newIds: number[] = [];
      for (const id of scannedIds) {
        if (!prevIds.has(id)) newIds.push(id);
      }
      if (newIds.length === 1) {
        const newStudent = liveData.students.find((s) => s.studentId === newIds[0]);
        if (newStudent) {
          Toast.show({
            type: 'success',
            text1: t('teacher.studentJoined', { name: newStudent.fullName }),
          });
        }
      } else if (newIds.length > 1) {
        Toast.show({
          type: 'success',
          text1: t('teacher.studentsJoined', { count: newIds.length }),
        });
      }
    }
    previousAttendeeIdsRef.current = scannedIds;
  }, [liveData?.students, t]);

  // Kullanıcı isteği: çıkış uyarısı KALDIRILDI. Geri tuşu doğrudan çıkar,
  // yoklama oturumu sunucuda aktif kalmaya devam eder (kullanıcı geri dönebilir).

  const handleRefreshQr = useCallback(() => {
    refreshQrMutation.mutate();
  }, [refreshQrMutation]);

  const handleOpenFullscreen = useCallback(() => {
    if (!liveData) return;
    navigation.navigate('FullscreenQR', {
      sessionId,
      sessionCode: liveData.sessionCode,
      qrCodeData: liveData.qrCodeData,
      endTime: liveData.endTime,
    });
  }, [liveData, navigation, sessionId]);

  const handleFinalize = useCallback(async () => {
    const ok = await requireBiometry();
    if (!ok) return;
    setFinalizeVisible(false);
    try {
      await finalizeMutation.mutateAsync({
        sessionId,
        dto: { verifiedStudentIds: Array.from(approvedIds) },
      });
      navigation.navigate('TeacherTabs');
    } catch {
      Alert.alert(t('common.error'), t('teacher.sessionFinalizeFailed'));
    }
  }, [requireBiometry, finalizeMutation, sessionId, approvedIds, navigation, t]);

  // Yoklamayı kaydetmeden iptal etmek için (finalize sheet içinden çağrılır).
  const handleDiscard = useCallback(async () => {
    setFinalizeVisible(false);
    try {
      await endMutation.mutateAsync(sessionId);
      navigation.navigate('TeacherTabs');
    } catch {
      Toast.show({ type: 'error', text1: t('teacher.sessionEndFailed') });
    }
  }, [endMutation, sessionId, navigation, t]);

  const toggleApprove = useCallback((studentId: number) => {
    setApprovedIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) {
        next.delete(studentId);
        setManuallyRemoved((prevRem) => {
          const remNext = new Set(prevRem);
          remNext.add(studentId);
          return remNext;
        });
      } else {
        next.add(studentId);
        setManuallyRemoved((prevRem) => {
          const remNext = new Set(prevRem);
          remNext.delete(studentId);
          return remNext;
        });
      }
      return next;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    if (!liveData) return;
    // QR scan etmiş tüm öğrencileri onayla (checkinTime != null)
    const allScannedIds = liveData.students.filter((s) => !!s.checkinTime).map((s) => s.studentId);
    setApprovedIds(new Set(allScannedIds));
    setManuallyRemoved(new Set());
  }, [liveData]);

  const handleDeselectAll = useCallback(() => {
    if (!liveData) return;
    const allIds = liveData.students.map((s) => s.studentId);
    setApprovedIds(new Set());
    setManuallyRemoved(new Set(allIds));
  }, [liveData]);

  // Web parite: oturum süresi geçmiş mi? (server-side timer yok; client çıkarsama yapar)
  const isExpired = useMemo(() => {
    if (!liveData?.endTime) return false;
    return new Date(liveData.endTime).getTime() <= Date.now();
  }, [liveData?.endTime, liveData?.students]);

  // Süre dolduğunda otomatik finalize sheet'i bir kere aç (teacher unutmasın)
  const expiredPromptShownRef = useRef(false);
  useEffect(() => {
    if (isExpired && !liveData?.isFinalized && !expiredPromptShownRef.current) {
      expiredPromptShownRef.current = true;
      Toast.show({
        type: 'info',
        text1: t('teacher.sessionTimeExpired'),
        text2: t('teacher.finalizePrompt'),
      });
      setFinalizeVisible(true);
    }
  }, [isExpired, liveData?.isFinalized, t]);

  const duplicateIpMap = useMemo<Map<string, number[]>>(() => {
    const map = new Map<string, number[]>();
    const all = liveData?.students ?? [];
    for (const s of all) {
      if (!s.ipAddress) continue;
      const arr = map.get(s.ipAddress) ?? [];
      arr.push(s.studentId);
      map.set(s.ipAddress, arr);
    }
    for (const [ip, ids] of map) {
      if (ids.length < 2) map.delete(ip);
    }
    return map;
  }, [liveData?.students]);

  const duplicateStudentIds = useMemo<Set<number>>(() => {
    const set = new Set<number>();
    for (const ids of duplicateIpMap.values()) {
      for (const id of ids) set.add(id);
    }
    return set;
  }, [duplicateIpMap]);

  // Scan eden = checkinTime dolu olan. (Backend `isPresent` finalize'a kadar false.)
  const filteredStudents: StudentAttendanceStatus[] = useMemo(() => {
    const all = (liveData?.students ?? []);
    // Tab filtresi öğretmenin onay durumu (approvedIds) bazlı — KPI ile tutarlı.
    const base = all.filter((s) => {
      const isApproved = approvedIds.has(s.studentId);
      if (activeTab === 'present') return isApproved;
      if (activeTab === 'absent') return !isApproved;
      return true;
    });
    const q = searchQuery.trim().toLowerCase();
    const filtered = q.length === 0
      ? base
      : base.filter((s) =>
          s.fullName.toLowerCase().includes(q) || s.studentNumber.includes(q),
        );
    // Sıralama: ÖNCE şüpheli IP (sticky-top), sonra onaylı+scan, onaylı manuel, diğer.
    return [...filtered].sort((a, b) => {
      const aDup = duplicateStudentIds.has(a.studentId);
      const bDup = duplicateStudentIds.has(b.studentId);
      if (aDup !== bDup) return aDup ? -1 : 1;
      const aApproved = approvedIds.has(a.studentId);
      const bApproved = approvedIds.has(b.studentId);
      if (aApproved !== bApproved) return aApproved ? -1 : 1;
      const aScan = a.checkinTime ? new Date(a.checkinTime).getTime() : Number.POSITIVE_INFINITY;
      const bScan = b.checkinTime ? new Date(b.checkinTime).getTime() : Number.POSITIVE_INFINITY;
      if (aScan !== bScan) return aScan - bScan;
      return a.fullName.localeCompare(b.fullName, 'tr');
    });
  }, [liveData?.students, activeTab, searchQuery, approvedIds, duplicateStudentIds]);

  // QR boyutu: kullanılabilir genişliğe göre ortalanır.
  // Daha küçük tutuyoruz ki sol/sağ eşit boşluk kalsın.
  const qrSize = Math.min(width - 140, 200);

  const liveLabel = (
    <View style={{
      paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6,
      backgroundColor: colors.status.error.light,
    }}>
      <Text style={{ color: colors.status.error.DEFAULT, fontSize: 11, fontWeight: fw.bold }}>
        {t('teacher.liveLabel')}
      </Text>
    </View>
  );

  if (loading && !liveData) {
    return (
      <LiveSessionScaffold title={t('common.loading')}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: colors.text.tertiary }}>{t('common.loading')}</Text>
        </View>
      </LiveSessionScaffold>
    );
  }

  if (!liveData) return null;

  const examTypeColor = (type?: string): string => {
    if (type === 'Midterm') return colors.status.info?.DEFAULT ?? colors.input.focusBorder;
    if (type === 'Final') return colors.status.error.DEFAULT;
    if (type === 'Makeup') return colors.status.warning.DEFAULT;
    return colors.input.focusBorder;
  };
  const isExamSession = !!liveData.examSessionId && !!liveData.examType;
  const examTypeKey = liveData.examType ? `exam.${liveData.examType.toLowerCase()}` : 'exam.midterm';

  return (
    <LiveSessionScaffold
      title={`${liveData.courseCode} — ${liveData.courseName}`}
      subtitle={liveData.classroomName}
      rightAction={{ icon: liveLabel, onPress: () => {}, label: t('teacher.liveLabel') }}
      footer={
        <View style={{
          paddingHorizontal: 16,
          paddingBottom: Platform.OS === 'ios' ? 30 : 16,
          paddingTop: 10,
          backgroundColor: `${colors.glass.backgroundMedium}EE`,
        }}>
          <GlassButton
            title={t('teacher.finalizeSession')}
            onPress={() => setFinalizeVisible(true)}
            variant="primary"
            size="md"
            icon={<Zap size={16} color="#FFF" />}
            fullWidth
          />
        </View>
      }
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* "Süre Doldu" banner KALDIRILDI (kullanıcı isteği — glass'ı bozuk görünüyordu).
            Timer kartı zaten süre doluyken kırmızı "Süre Doldu" gösteriyor; toast da çıkıyor. */}

        {isExamSession && (
          <GlassCard style={{
            marginBottom: 12,
            paddingVertical: 12,
            paddingHorizontal: 14,
            borderLeftWidth: 4,
            borderLeftColor: examTypeColor(liveData.examType),
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <GraduationCap size={20} color={examTypeColor(liveData.examType)} />
              <View style={{ flex: 1 }}>
                <Text style={{
                  fontSize: fs.body,
                  fontWeight: fw.bold,
                  color: examTypeColor(liveData.examType),
                }}>
                  {t('exam.attendance', { type: t(examTypeKey) })}
                </Text>
                <Text style={{
                  fontSize: fs.small,
                  color: colors.text.secondary,
                  marginTop: 2,
                }}>
                  {t(examTypeKey)} — {liveData.courseCode}
                </Text>
              </View>
            </View>
          </GlassCard>
        )}

        {liveData.blockGroupId && liveData.blockSize && liveData.blockSize > 1 && (
          <GlassCard style={{ marginBottom: 12, paddingVertical: 14, paddingHorizontal: 14, borderLeftWidth: 4, borderLeftColor: colors.input.focusBorder }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Layers size={18} color={colors.input.focusBorder} />
              <Text style={{ fontWeight: fw.bold, color: colors.text.primary, fontSize: fs.body }}>
                Blok Yoklama
              </Text>
              <View style={{
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 6,
                backgroundColor: colors.input.focusBorder,
              }}>
                <Text style={{ fontSize: 10, fontWeight: '700', color: '#FFFFFF' }}>
                  {liveData.blockSize} oturum
                </Text>
              </View>
            </View>
            <Text style={{ color: colors.text.secondary, fontSize: fs.small, lineHeight: 18 }}>
              Tek QR ile {liveData.blockSize} oturumun tamamı için yoklama alınacak. Sonuçlandırıldığında her oturum için ayrı kayıt oluşturulur.
            </Text>
            {liveData.blockMembers && liveData.blockMembers.length > 0 && (
              <View style={{ marginTop: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {liveData.blockMembers.map((m, idx) => {
                  const start = m.startTime?.split('T')[1]?.slice(0, 5) ?? '';
                  const end = m.endTime?.split('T')[1]?.slice(0, 5) ?? '';
                  return (
                    <View key={m.sessionId} style={{
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 6,
                      backgroundColor: colors.glass.backgroundMedium,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                    }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: colors.text.tertiary }}>{idx + 1}.</Text>
                      <Text style={{ fontSize: 11, color: colors.text.secondary }}>{start}–{end}</Text>
                      {m.isOwner && (
                        <View style={{ paddingHorizontal: 4, borderRadius: 4, backgroundColor: colors.status.success.light }}>
                          <Text style={{ fontSize: 9, fontWeight: '700', color: colors.status.success.dark }}>Aktif</Text>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </GlassCard>
        )}

        <GlassCard style={{ marginBottom: 12, alignItems: 'center', paddingVertical: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Clock size={16} color={colors.text.tertiary} />
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
              {t('teacher.minutesLeft')}
            </Text>
          </View>
          <CountdownTimer endTime={liveData.endTime} size="lg" />
        </GlassCard>

        <GlassCard style={{ marginBottom: 12, alignItems: 'center', paddingVertical: 12, gap: 12 }}>
          {/* Beyaz kutu QR'a TAM hug etmeli — explicit width/height ile aşağıdaki
              boş beyaz alan sorunu giderildi (kullanıcı isteği). */}
          <View style={{
            width: qrSize + 16,
            height: qrSize + 16,
            alignItems: 'center', justifyContent: 'center',
            backgroundColor: '#FFFFFF', borderRadius: 8,
            shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1, shadowRadius: 8, elevation: 4,
          }}>
            <QRCode
              value={liveData.qrCodeData}
              size={qrSize}
              color="#000000"
              backgroundColor="#FFFFFF"
            />
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <GlassButton
              title={t('teacher.refreshQrBtn')}
              onPress={handleRefreshQr}
              loading={refreshQrMutation.isPending}
              variant="secondary"
              size="sm"
              icon={<RefreshCw size={14} color={colors.text.primary} />}
            />
            <GlassButton
              title={t('teacher.fullscreenQr')}
              onPress={handleOpenFullscreen}
              variant="secondary"
              size="sm"
              icon={<Maximize2 size={14} color={colors.text.primary} />}
            />
          </View>

          {/* Auto-refresh toggle — manuel butonlardan sonra, opsiyonel
              Backend SignalR ile diğer cihazlara (web + mobil) anında broadcast yapar */}
          <Pressable
            onPress={() => setAutoRefreshMutation.mutate(!(liveData.autoRefreshEnabled ?? false))}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              width: '100%',
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor: liveData.autoRefreshEnabled
                ? 'rgba(18,167,205,0.12)'
                : withOpacity(colors.text.primary, 0.04),
              borderWidth: 1,
              borderColor: liveData.autoRefreshEnabled
                ? 'rgba(18,167,205,0.4)'
                : withOpacity(colors.text.primary, 0.08),
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <Zap
                size={16}
                color={liveData.autoRefreshEnabled ? '#12a7cd' : colors.text.tertiary}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: fs.body, fontWeight: fw.medium, color: colors.text.primary }}>
                  {t('teacher.autoRefreshLabel')}
                </Text>
                <Text style={{ fontSize: fs.micro, color: colors.text.tertiary }}>
                  {t('teacher.autoRefreshDescription')}
                </Text>
              </View>
            </View>
            <Switch
              value={liveData.autoRefreshEnabled ?? false}
              onValueChange={(v) => setAutoRefreshMutation.mutate(v)}
              disabled={setAutoRefreshMutation.isPending}
              trackColor={{ false: '#cbd5e1', true: '#12a7cd' }}
              thumbColor="#FFFFFF"
            />
          </Pressable>
        </GlassCard>

        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
          {/* Approved bazlı: öğretmenin niyetini yansıt (tikledikleri + scan eden tikliler) */}
          <GlassCard style={{ flex: 1, alignItems: 'center', paddingVertical: 14 }}>
            <Text style={{ fontSize: 26, fontWeight: fw.bold, color: colors.status.success.DEFAULT }}>
              {approvedIds.size}
            </Text>
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>{t('teacher.attendedLabel')}</Text>
          </GlassCard>
          <GlassCard style={{ flex: 1, alignItems: 'center', paddingVertical: 14 }}>
            <Text style={{ fontSize: 26, fontWeight: fw.bold, color: colors.status.error.DEFAULT }}>
              {Math.max(0, liveData.totalEnrolled - approvedIds.size)}
            </Text>
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>{t('teacher.notAttendedLabel')}</Text>
          </GlassCard>
          <GlassCard style={{ flex: 1, alignItems: 'center', paddingVertical: 14 }}>
            <Text style={{ fontSize: 26, fontWeight: fw.bold, color: colors.text.primary }}>
              {liveData.totalEnrolled}
            </Text>
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>{t('teacher.enrolledLabel')}</Text>
          </GlassCard>
        </View>

        <GlassCard style={{ marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={{ fontSize: fs.small, color: colors.text.secondary }}>{t('teacher.rateLabel')}</Text>
            <Text style={{ fontSize: fs.small, fontWeight: fw.semibold, color: colors.text.primary }}>
              %{Math.round(liveData.attendanceRate)}
            </Text>
          </View>
          <View style={{ height: 8, backgroundColor: colors.glass.backgroundMedium, borderRadius: 4, overflow: 'hidden' }}>
            <View style={{
              height: '100%',
              width: `${Math.min(100, liveData.attendanceRate)}%`,
              backgroundColor: liveData.attendanceRate >= 70
                ? colors.status.success.DEFAULT
                : liveData.attendanceRate >= 50
                  ? colors.status.warning.DEFAULT
                  : colors.status.error.DEFAULT,
              borderRadius: 4,
            }} />
          </View>
        </GlassCard>

        {duplicateIpMap.size > 0 && (
          <View
            style={{
              marginBottom: 10,
              padding: 12,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: withOpacity(colors.status.warning.DEFAULT, 0.5),
              backgroundColor: withOpacity(colors.status.warning.DEFAULT, 0.12),
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: 8,
            }}
          >
            <Text style={{ fontSize: 16 }}>⚠️</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: fs.small, fontWeight: fw.bold, color: colors.status.warning.DEFAULT }}>
                Şüpheli IP tespit edildi
              </Text>
              <Text style={{ fontSize: fs.micro, color: colors.text.secondary, marginTop: 2 }}>
                {duplicateStudentIds.size} öğrenci, {duplicateIpMap.size} farklı IP'de gruplandı. Aynı cihazdan giriş yapanlar listenin tepesine sabitlendi.
              </Text>
            </View>
          </View>
        )}

        <View style={{ marginBottom: 12 }}>
          <SegmentedControl
            segments={[
              t('teacher.allTab'),
              `${t('teacher.attendedLabel')} (${approvedIds.size})`,
              `${t('teacher.notAttendedLabel')} (${Math.max(0, liveData.totalEnrolled - approvedIds.size)})`,
            ]}
            selectedIndex={activeTab === 'all' ? 0 : activeTab === 'present' ? 1 : 2}
            onChange={(i) => setActiveTab(i === 0 ? 'all' : i === 1 ? 'present' : 'absent')}
          />
        </View>

        <View style={{
          flexDirection: 'row', alignItems: 'center', gap: 10,
          backgroundColor: colors.glass.background,
          borderRadius: 12, borderWidth: 1, borderColor: colors.glass.border,
          paddingHorizontal: 12, marginBottom: 8,
        }}>
          <Search size={16} color={colors.text.tertiary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t('teacher.searchStudentInList')}
            placeholderTextColor={colors.text.tertiary}
            style={{ flex: 1, height: 40, color: colors.text.primary, fontSize: fs.small }}
          />
        </View>

        {activeTab === 'present' && liveData.presentCount > 0 && (
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            <Pressable
              onPress={handleSelectAll}
              style={{
                flex: 1, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 8,
                borderWidth: 1, borderColor: withOpacity(colors.input.focusBorder, 0.3),
                backgroundColor: withOpacity(colors.input.focusBorder, 0.1),
                flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}
            >
              <CheckSquare size={14} color={colors.input.focusBorder} />
              <Text style={{ fontSize: fs.small, fontWeight: fw.medium, color: colors.input.focusBorder }}>
                {t('teacher.selectAll')}
              </Text>
            </Pressable>
            <Pressable
              onPress={handleDeselectAll}
              style={{
                flex: 1, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 8,
                borderWidth: 1, borderColor: colors.glass.border,
                backgroundColor: colors.glass.backgroundMedium,
                flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}
            >
              <Square size={14} color={colors.text.secondary} />
              <Text style={{ fontSize: fs.small, fontWeight: fw.medium, color: colors.text.secondary }}>
                {t('teacher.deselectAll')}
              </Text>
            </Pressable>
          </View>
        )}

        {filteredStudents.map((student) => (
          <StudentRow
            key={student.studentId}
            student={student}
            approved={approvedIds.has(student.studentId)}
            isDuplicateIp={duplicateStudentIds.has(student.studentId)}
            onToggle={() => toggleApprove(student.studentId)}
            colors={colors}
            fs={fs}
            fw={fw}
            withOpacity={withOpacity}
            t={t}
          />
        ))}
      </ScrollView>

      <View style={{
        position: 'absolute', bottom: 24, right: 0,
        alignItems: 'flex-end', gap: 12,
      }}>
        <GlassFAB
          icon={<RefreshCw size={22} color="#FFF" />}
          onPress={handleRefreshQr}
          accessibilityLabel={t('teacher.refreshQrBtn')}
        />
      </View>

      <GlassSheet
        visible={finalizeVisible}
        onClose={() => setFinalizeVisible(false)}
        title={t('teacher.finalizeTitle')}
        height={340}
      >
        <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 16 }}>
          <GlassCard>
            <View style={{ gap: 10 }}>
              {/* Sayılar approved bazlı (öğretmen niyeti) — 2 tikli ise 2 katılan göster. */}
              <StatRow
                icon={<CheckCircle2 size={18} color={colors.status.success.DEFAULT} />}
                label={t('teacher.attendedLabel')}
                value={`${approvedIds.size} ${t('teacher.studentsLabel')}`}
                colors={colors} fs={fs} fw={fw}
              />
              <StatRow
                icon={<XCircle size={18} color={colors.status.error.DEFAULT} />}
                label={t('teacher.notAttendedLabel')}
                value={`${Math.max(0, liveData.totalEnrolled - approvedIds.size)} ${t('teacher.studentsLabel')}`}
                colors={colors} fs={fs} fw={fw}
              />
              <StatRow
                icon={<Users size={18} color={colors.input.focusBorder} />}
                label={t('teacher.enrolledLabel')}
                value={`${liveData.totalEnrolled} ${t('teacher.studentsLabel')}`}
                colors={colors} fs={fs} fw={fw}
              />
            </View>
          </GlassCard>
          <Text style={{ fontSize: fs.small, color: colors.text.tertiary, textAlign: 'center' }}>
            {t('teacher.finalizeDesc', {
              present: approvedIds.size,
              absent: Math.max(0, liveData.totalEnrolled - approvedIds.size),
            })}
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <GlassButton
              title={t('teacher.continueAttendanceShort')}
              onPress={() => setFinalizeVisible(false)}
              variant="secondary"
              size="lg"
              style={{ flex: 1 }}
            />
            <GlassButton
              title={finalizeMutation.isPending
                ? t('teacher.updating')
                : t('teacher.confirmAndFinalize')}
              onPress={() => void handleFinalize()}
              loading={finalizeMutation.isPending}
              variant="primary"
              size="lg"
              icon={<Zap size={16} color="#FFF" />}
              style={{ flex: 1.4 }}
            />
          </View>
          <Pressable
            onPress={() => {
              setFinalizeVisible(false);
              setTimeout(() => {
                void handleDiscard();
              }, 200);
            }}
            disabled={endMutation.isPending}
            hitSlop={6}
            style={{ paddingVertical: 8, alignItems: 'center', marginTop: 4, opacity: endMutation.isPending ? 0.5 : 1 }}
          >
            <Text style={{
              fontSize: fs.small,
              color: colors.status.error.DEFAULT,
              fontWeight: fw.medium,
            }}>
              {t('teacher.discardSession')}
            </Text>
          </Pressable>
        </View>
      </GlassSheet>
    </LiveSessionScaffold>
  );
}

function StatRow({
  icon, label, value, colors, fs, fw,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {icon}
      <Text style={{ flex: 1, fontSize: fs.small, color: colors.text.secondary }}>{label}</Text>
      <Text style={{ fontSize: fs.small, fontWeight: fw.semibold, color: colors.text.primary }}>{value}</Text>
    </View>
  );
}

function StudentRow({
  student, approved, isDuplicateIp, onToggle, colors, fs, fw, withOpacity, t,
}: {
  student: StudentAttendanceStatus;
  approved: boolean;
  isDuplicateIp: boolean;
  onToggle: () => void;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
  withOpacity: ReturnType<typeof useTheme>['withOpacity'];
  t: (k: string) => string;
}) {
  // İkon: ÖĞRETMENİN niyeti (approved). Yeşil = onaylanacak, kırmızı = onaylanmayacak.
  // checkinTime sadece arka planda "scan etti mi" göstergesi (ek alt-yazı için kullanılır).
  const scanned = !!student.checkinTime;
  const statusColor = approved ? colors.status.success.DEFAULT : colors.status.error.DEFAULT;
  const warningColor = colors.status.warning.DEFAULT;

  return (
    <Pressable onPress={onToggle}>
      <GlassCard
        style={{
          marginBottom: 8,
          borderWidth: 1,
          borderColor: isDuplicateIp
            ? withOpacity(warningColor, 0.6)
            : approved
              ? withOpacity(colors.status.success.DEFAULT, 0.4)
              : 'transparent',
          backgroundColor: isDuplicateIp
            ? withOpacity(warningColor, 0.12)
            : approved
              ? withOpacity(colors.status.success.DEFAULT, 0.08)
              : undefined,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ position: 'relative' }}>
            <Avatar
              name={student.fullName}
              size="sm"
              imageUri={getStudentPhotoUri(student.studentId, student.profilePhotoUpdatedAt)}
            />
            <View style={{
              position: 'absolute', bottom: -2, right: -2,
              width: 16, height: 16, borderRadius: 8,
              backgroundColor: withOpacity(statusColor, 0.95),
              alignItems: 'center', justifyContent: 'center',
              borderWidth: 1.5, borderColor: colors.background.surface,
            }}>
              {approved
                ? <CheckCircle2 size={10} color="#fff" />
                : <XCircle size={10} color="#fff" />}
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <Text style={{ fontWeight: fw.medium, color: colors.text.primary }} numberOfLines={1}>
                {student.fullName}
              </Text>
              {scanned && (
                <View style={{
                  paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4,
                  backgroundColor: withOpacity(colors.input.focusBorder, 0.18),
                }}>
                  <Text style={{ fontSize: 10, color: colors.input.focusBorder, fontWeight: fw.bold }}>
                    QR
                  </Text>
                </View>
              )}
              {isDuplicateIp && (
                <View style={{
                  paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4,
                  backgroundColor: withOpacity(warningColor, 0.2),
                  flexDirection: 'row', alignItems: 'center', gap: 3,
                }}>
                  <Text style={{ fontSize: 10, color: warningColor, fontWeight: fw.bold }}>
                    ⚠ Şüpheli IP
                  </Text>
                </View>
              )}
            </View>
            <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>
              {student.studentNumber}
              {student.checkinTime ? ` · ${new Date(student.checkinTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}` : ''}
            </Text>
            {student.ipAddress && (
              <Text style={{ fontSize: 10, color: colors.text.tertiary, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', marginTop: 1 }} numberOfLines={1}>
                IP: {student.ipAddress}
              </Text>
            )}
          </View>
          <Pressable
            onPress={onToggle}
            style={{
              width: 28, height: 28, borderRadius: 6,
              borderWidth: 2,
              borderColor: approved ? colors.input.focusBorder : colors.glass.border,
              backgroundColor: approved ? withOpacity(colors.input.focusBorder, 0.2) : 'transparent',
              alignItems: 'center', justifyContent: 'center',
            }}
            hitSlop={8}
            accessibilityRole="checkbox"
            accessibilityLabel={t('teacher.verifyStudent')}
          >
            {approved && <CheckCircle2 size={14} color={colors.input.focusBorder} />}
          </Pressable>
        </View>
      </GlassCard>
    </Pressable>
  );
}
