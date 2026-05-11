import React from 'react';
import { View, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  User, Mail, LogOut, Settings, Bell, ChevronRight,
  AlertTriangle, BarChart3, ListChecks,
} from 'lucide-react-native';
import { DashboardScaffold } from '@components/scaffolds/DashboardScaffold';
import { PageHero } from '@components/layout/PageHero';
import { KpiGrid } from '@components/layout/KpiGrid';
import { KpiTile } from '@components/cards/KpiTile';
import { GlassCard } from '@components/glass/GlassCard';
import { GlassListItem } from '@components/glass/GlassListItem';
import { GlassButton } from '@components/glass/GlassButton';
import { useTheme } from '@theme/ThemeContext';
import { useAuthStore } from '@store/authStore';
import { useTeacherDashboard } from '@hooks/useTeacherDashboard';
import { useRiskSummary } from '@hooks/useTeacherReports';

type TeacherStackParamList = {
  Notifications: undefined;
  Settings: undefined;
  SessionHistory: undefined;
};
type Nav = NativeStackNavigationProp<TeacherStackParamList>;

export default function TeacherProfileScreen() {
  const navigation = useNavigation<Nav>();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw } = useTheme();
  const { user, logout } = useAuthStore();
  const { dashboard } = useTeacherDashboard();
  const stats = dashboard?.statistics;
  const { riskSummary } = useRiskSummary();
  const failedCount = riskSummary?.criticalCount ?? 0;
  const riskyCount = riskSummary?.warningCount ?? 0;

  // Kullanıcı isteği: çıkış bildirimi olmasın → tek tıklamayla çıkış.
  const handleLogout = () => {
    void logout();
  };

  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`;

  const hero = (
    <PageHero
      title={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`}
      subtitle={t('teacher.teacherRole')}
      leftSlot={
        <View style={{
          width: 56, height: 56, borderRadius: 28,
          backgroundColor: colors.input.focusBorder,
          alignItems: 'center', justifyContent: 'center',
        }}>
          <Text style={{ color: '#FFF', fontSize: fs.h3, fontWeight: fw.bold }}>
            {initials}
          </Text>
        </View>
      }
    />
  );

  return (
    <DashboardScaffold hero={hero}>
      {stats && (
        <KpiGrid columns={2}>
          {/* Toplam Ders/Öğrenci kaldırıldı (kullanıcı isteği) — yerine Riskli + Kalan eklendi. */}
          <KpiTile
            icon={<AlertTriangle size={16} color={colors.status.error.DEFAULT} />}
            label={t('teacher.failedLabel')}
            value={failedCount}
            tone="danger"
          />
          <KpiTile
            icon={<AlertTriangle size={16} color={colors.status.warning.DEFAULT} />}
            label={t('teacher.riskyLabel')}
            value={riskyCount}
            tone="warning"
          />
          <KpiTile
            icon={<BarChart3 size={16} color={colors.status.warning.DEFAULT} />}
            label={t('teacher.averageAttendance')}
            value={`%${Math.round(stats.averageAttendanceRate)}`}
            tone="warning"
          />
          {/* 2. Riskli card kaldırıldı (kullanıcı isteği) → Toplam Oturum (gerçek DB).
              Backend `TotalCompletedSessionsAllTime` sonuçlandırılmış ders+sınav oturumları. */}
          <KpiTile
            icon={<ListChecks size={16} color={colors.input.focusBorder} />}
            label={t('teacher.totalCompletedSessions')}
            value={stats.totalCompletedSessionsAllTime ?? 0}
            tone="info"
          />
        </KpiGrid>
      )}

      <GlassCard style={{ gap: 0 }}>
        {user?.firstName && (
          <View style={{
            flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10,
            borderBottomWidth: 1, borderBottomColor: colors.glass.border,
          }}>
            <User size={16} color={colors.text.tertiary} />
            <Text style={{ color: colors.text.tertiary, flex: 1, fontSize: fs.small }}>
              {t('common.fullName')}
            </Text>
            <Text style={{ color: colors.text.primary, fontWeight: fw.medium }}>
              {user.firstName} {user.lastName}
            </Text>
          </View>
        )}
        {user?.email && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}>
            <Mail size={16} color={colors.text.tertiary} />
            <Text style={{ color: colors.text.tertiary, flex: 1, fontSize: fs.small }}>
              {t('auth.email')}
            </Text>
            <Text style={{ color: colors.text.primary, fontWeight: fw.medium }} numberOfLines={1}>
              {user.email}
            </Text>
          </View>
        )}
      </GlassCard>

      <View style={{ gap: 8 }}>
        <GlassListItem
          title={t('nav.notifications')}
          left={<Bell size={18} color={colors.input.focusBorder} />}
          right={<ChevronRight size={16} color={colors.text.tertiary} />}
          onPress={() => navigation.navigate('Notifications')}
        />
        <GlassListItem
          title={t('nav.settings')}
          left={<Settings size={18} color={colors.text.secondary} />}
          right={<ChevronRight size={16} color={colors.text.tertiary} />}
          onPress={() => navigation.navigate('Settings')}
        />
        <GlassListItem
          title={t('teacher.sessionHistoryTitle')}
          left={<BarChart3 size={18} color={colors.text.secondary} />}
          right={<ChevronRight size={16} color={colors.text.tertiary} />}
          onPress={() => navigation.navigate('SessionHistory')}
        />
      </View>

      <GlassButton
        title={t('auth.logout')}
        onPress={handleLogout}
        variant="danger"
        fullWidth
        icon={<LogOut size={18} color="#FFF" />}
      />
    </DashboardScaffold>
  );
}
