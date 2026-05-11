import React from 'react';
import { View, Text, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { Mail, Hash, GraduationCap, Building2, LogOut, Settings as SettingsIcon, ChevronRight } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import { DashboardScaffold } from '@components/scaffolds/DashboardScaffold';
import { PageHero } from '@components/layout/PageHero';
import { GlassCard } from '@components/glass/GlassCard';
import { GlassButton } from '@components/glass/GlassButton';
import { useTheme } from '@theme/ThemeContext';
import { useAuthStore } from '@store/authStore';
import { authApi } from '@services/api/authApi';
import { useBiometricStepUp } from '@hooks/useBiometricStepUp';

function InfoRow({ icon, label, value, colors, fs }: {
  icon: React.ReactNode;
  label: string;
  value?: string;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
}) {
  if (!value) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.input.border }}>
      {icon}
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: fs.small, color: colors.text.tertiary }}>{label}</Text>
        <Text style={{ color: colors.text.primary, marginTop: 2 }}>{value}</Text>
      </View>
    </View>
  );
}

export default function StudentProfileScreen() {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const { colors, fontSize: fs, fontWeight: fw, spacing } = useTheme();
  const { user, logout } = useAuthStore();
  const { requireBiometry } = useBiometricStepUp();

  const handleLogout = async () => {
    const ok = await requireBiometry('logout', { strict: false });
    if (!ok) return;

    try {
      await authApi.logout();
    } catch {
      // ignore API error, logout locally anyway
    }
    await logout();
    Toast.show({ type: 'success', text1: t('auth.logoutSuccess') });
  };

  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`;

  const hero = (
    <PageHero
      title={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`}
      subtitle={t(`roles.${user?.userType ?? 'Student'}`) || user?.userType}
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
      <GlassCard>
        <InfoRow
          icon={<Mail size={18} color={colors.text.tertiary} />}
          label={t('auth.email')}
          value={user?.email}
          colors={colors}
          fs={fs}
        />
        <InfoRow
          icon={<Hash size={18} color={colors.text.tertiary} />}
          label={t('auth.studentNumberLabel')}
          value={user?.studentNumber}
          colors={colors}
          fs={fs}
        />
        <InfoRow
          icon={<GraduationCap size={18} color={colors.text.tertiary} />}
          label={t('auth.department')}
          value={user?.departmentName}
          colors={colors}
          fs={fs}
        />
        <InfoRow
          icon={<Building2 size={18} color={colors.text.tertiary} />}
          label={t('auth.faculty')}
          value={user?.facultyName}
          colors={colors}
          fs={fs}
        />
      </GlassCard>

      {/* Profil ekranı = "kim olduğum" görüntüleme + tek aksiyon (Ayarlar / Çıkış).
          Cihaz/güvenlik/talep işlemleri Ayarlar altına toplandı (duplicate UX kaldırıldı). */}
      <View style={{ gap: spacing.sm }}>
        <ProfileMenuItem
          icon={<SettingsIcon size={18} color={colors.text.tertiary} />}
          label={t('nav.settings')}
          onPress={() => (navigation as any).navigate('Settings')}
          colors={colors}
          fs={fs}
          fw={fw}
        />
      </View>

      <View style={{ alignItems: 'center' }}>
        <Image
          source={require('@assets/images/mtu-logo.png')}
          style={{ width: 56, height: 56 }}
          resizeMode="contain"
        />
        <Text style={{ fontSize: fs.small, color: colors.text.tertiary, marginTop: 6 }}>
          Malatya Turgut Özal Üniversitesi
        </Text>
      </View>

      <GlassButton
        title={t('auth.logout')}
        onPress={handleLogout}
        variant="secondary"
        fullWidth
        icon={<LogOut size={18} color={colors.text.primary} />}
      />
    </DashboardScaffold>
  );
}

function ProfileMenuItem({
  icon, label, onPress, colors, fs, fw, accent,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  colors: ReturnType<typeof useTheme>['colors'];
  fs: ReturnType<typeof useTheme>['fontSize'];
  fw: ReturnType<typeof useTheme>['fontWeight'];
  accent?: boolean;
}) {
  return (
    <GlassCard onPress={onPress}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {icon}
        <Text style={{
          flex: 1,
          color: accent ? colors.input.focusBorder : colors.text.primary,
          fontWeight: fw.medium,
          fontSize: fs.body,
        }}>
          {label}
        </Text>
        <ChevronRight size={16} color={colors.text.tertiary} />
      </View>
    </GlassCard>
  );
}
